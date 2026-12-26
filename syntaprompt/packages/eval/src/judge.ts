/**
 * Pairwise LLM judge. Each pair is judged twice with the answers swapped; a side wins only if it wins both
 * orderings (removes position bias), otherwise it is a tie.
 */
import type { LLMClient } from '@syntaprompt/compiler';
import type { EvalTask, Verdict } from './types.js';

export const JUDGE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: { reason: { type: 'string' }, winner: { type: 'string', enum: ['A', 'B', 'tie'] } },
  required: ['reason', 'winner'],
  additionalProperties: false,
};

export const JUDGE_SYSTEM = `You compare two answers to the same request and decide which one fulfils it better.
Judge by: following every instruction and constraint in the request (limits, forbidden content, format, language), correctness, and usefulness.
Ignore length unless the request sets one. Do not prefer an answer for its position. Answer with JSON: {"reason": "...", "winner": "A" | "B" | "tie"}.`;

function ask(task: EvalTask, first: string, second: string): string {
  return [
    `<request>\n${task.raw}\n</request>`,
    task.rubric ? `<rubric>\n${task.rubric}\n</rubric>` : '',
    `<answer_A>\n${first}\n</answer_A>`,
    `<answer_B>\n${second}\n</answer_B>`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

function parse(answer: string): { winner: 'A' | 'B' | 'tie'; reason: string } {
  try {
    const v = JSON.parse(/\{[\s\S]*\}/.exec(answer)?.[0] ?? '');
    if (v && ['A', 'B', 'tie'].includes(v.winner)) return { winner: v.winner, reason: String(v.reason ?? '') };
  } catch {
    /* fall through */
  }
  return { winner: 'tie', reason: 'unparseable judge answer' };
}

/** Verdict for `challenger` against `baseline`. */
export async function judgePair(
  judge: LLMClient,
  task: EvalTask,
  baseline: string,
  challenger: string,
): Promise<{ verdict: Verdict; votes: [string, string]; reasons: [string, string] }> {
  // Ordering 1: challenger is A. Ordering 2: challenger is B.
  const one = parse(await judge.complete({ system: JUDGE_SYSTEM, user: ask(task, challenger, baseline), schema: JUDGE_SCHEMA, maxTokens: 2000 }));
  const two = parse(await judge.complete({ system: JUDGE_SYSTEM, user: ask(task, baseline, challenger), schema: JUDGE_SCHEMA, maxTokens: 2000 }));
  const challengerWon = [one.winner === 'A', two.winner === 'B'];
  const baselineWon = [one.winner === 'B', two.winner === 'A'];
  const verdict: Verdict = challengerWon.every(Boolean) ? 'win' : baselineWon.every(Boolean) ? 'loss' : 'tie';
  return { verdict, votes: [one.winner, two.winner], reasons: [one.reason, two.reason] };
}
