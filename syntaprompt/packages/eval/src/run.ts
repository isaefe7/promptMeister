import { compile, parsePrompt, type CompiledMessage, type LLMClient } from '@syntaprompt/compiler';
import { countTokens } from '@syntaprompt/compiler/tokens';
import type { CompressionLevel } from '@syntaprompt/core';
import { runChecks } from './checks.js';
import { judgePair } from './judge.js';
import type { ChatModel } from './models.js';
import type { ArmId, ArmRun, ArmSummary, EvalReport, EvalTask, JudgeResult, TaskResult } from './types.js';

export interface RunOptions {
  model: ChatModel;
  /** Pairwise judge; without it only rule checks run. */
  judge?: LLMClient;
  /** Compile target profile for the compiled arms (default generic). */
  target?: string;
  arms?: ArmId[];
  repeats?: number;
  maxTokens?: number;
  onProgress?: (message: string) => void;
}

/** The messages each arm sends for a task. */
export function armMessages(task: EvalTask, arm: ArmId, target: string): CompiledMessage[] {
  if (arm === 'raw') return [{ role: 'user', content: task.raw }];
  const ir = parsePrompt(task.raw, { lang: task.lang }).ir;
  const compression = arm === 'compiled' ? 'none' : (arm.split('+')[1] as CompressionLevel);
  return compile(ir, target, { compression }).messages;
}

export async function runEval(tasks: EvalTask[], o: RunOptions): Promise<EvalReport> {
  const target = o.target ?? 'generic';
  const arms: ArmId[] = o.arms ?? ['raw', 'compiled'];
  if (!arms.includes('raw')) arms.unshift('raw');
  const repeats = o.repeats ?? 1;
  const startedAt = new Date().toISOString();
  const results: TaskResult[] = [];

  for (const task of tasks) {
    const runs: ArmRun[] = [];
    for (const arm of arms) {
      const messages = armMessages(task, arm, target);
      const inputTokens = countTokens(messages.map((m) => m.content).join('\n\n')).tokens;
      for (let repeat = 0; repeat < repeats; repeat++) {
        o.onProgress?.(`${task.id} ${arm} #${repeat + 1}`);
        try {
          const output = await o.model.generate(messages, { maxTokens: o.maxTokens ?? 1024 });
          const { results: checks, score } = runChecks(output, task.checks);
          runs.push({ arm, repeat, inputTokens, output, checks, score });
        } catch (err) {
          runs.push({ arm, repeat, inputTokens, output: '', checks: [], score: 0, error: err instanceof Error ? err.message : String(err) });
        }
      }
    }

    const judgements: JudgeResult[] = [];
    if (o.judge) {
      for (const arm of arms.filter((a) => a !== 'raw')) {
        for (let repeat = 0; repeat < repeats; repeat++) {
          const base = runs.find((r) => r.arm === 'raw' && r.repeat === repeat);
          const challenger = runs.find((r) => r.arm === arm && r.repeat === repeat);
          if (!base || !challenger || base.error || challenger.error) continue;
          o.onProgress?.(`${task.id} judge ${arm} vs raw #${repeat + 1}`);
          try {
            const j = await judgePair(o.judge, task, base.output, challenger.output);
            judgements.push({ arm, repeat, ...j });
          } catch (err) {
            o.onProgress?.(`judge failed: ${err instanceof Error ? err.message : String(err)}`);
          }
        }
      }
    }
    results.push({ task, runs, judgements });
  }

  return {
    model: o.model.name,
    ...(o.judge ? { judge: o.judge.name } : {}),
    target,
    repeats,
    startedAt,
    tasks: results,
    summary: summarize(results, arms),
  };
}

export function summarize(results: TaskResult[], arms: ArmId[]): ArmSummary[] {
  const mean = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 1000) / 1000 : 0);
  return arms.map((arm) => {
    const runs = results.flatMap((t) => t.runs.filter((r) => r.arm === arm));
    const verdicts = results.flatMap((t) => t.judgements.filter((j) => j.arm === arm).map((j) => j.verdict));
    return {
      arm,
      meanScore: mean(runs.map((r) => r.score)),
      allPassRate: mean(runs.map((r) => (!r.error && r.checks.every((c) => c.passed) ? 1 : 0))),
      meanInputTokens: mean(runs.map((r) => r.inputTokens)),
      errors: runs.filter((r) => r.error).length,
      ...(arm !== 'raw' && verdicts.length
        ? {
            wins: verdicts.filter((v) => v === 'win').length,
            losses: verdicts.filter((v) => v === 'loss').length,
            ties: verdicts.filter((v) => v === 'tie').length,
          }
        : {}),
    };
  });
}
