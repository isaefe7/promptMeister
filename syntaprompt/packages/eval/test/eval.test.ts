import { fileURLToPath } from 'node:url';
import { check } from '@syntaprompt/core';
import { compile, parsePrompt, type LLMClient } from '@syntaprompt/compiler';
import { describe, expect, it } from 'vitest';
import { armMessages, extractJson, loadTasks, runCheck, runEval, toMarkdown, type ChatModel, type EvalTask } from '../src/index.js';

const TASKS_DIR = fileURLToPath(new URL('../../../evals/tasks/', import.meta.url));
const tasks = loadTasks(TASKS_DIR);

describe('checks', () => {
  it('counts words, lines and bullets', () => {
    expect(runCheck('one two three', { type: 'max_words', value: 3 }).passed).toBe(true);
    expect(runCheck('one two three four', { type: 'max_words', value: 3 })).toMatchObject({ passed: false, detail: '4 words' });
    expect(runCheck('a\n\nb\nc', { type: 'max_lines', value: 2 }).passed).toBe(false);
    expect(runCheck('Intro\n- a\n* b\n1. c\n2) d', { type: 'bullets', min: 4, max: 4 }).passed).toBe(true);
  });

  it('matches forbidden and required patterns, with optional flags', () => {
    expect(runCheck('The price is $5', { type: 'forbidden', pattern: '\\$' })).toMatchObject({ passed: false, detail: 'found "$"' });
    expect(runCheck('x\nTom: book venue', { type: 'required', pattern: '^Tom:', flags: 'imu' }).passed).toBe(true);
    expect(runCheck('x\nTom: book venue', { type: 'required', pattern: '^Tom:' }).passed).toBe(false);
  });

  it('extracts JSON from fences or surrounding prose and validates schemas', () => {
    expect(extractJson('Here:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('Sure! [1,2] done')).toEqual([1, 2]);
    expect(extractJson('nope')).toBeUndefined();
    const schema = { type: 'object', required: ['a'], properties: { a: { type: 'integer' } } };
    expect(runCheck('{"a": 1}', { type: 'json_schema', schema }).passed).toBe(true);
    expect(runCheck('{"a": "x"}', { type: 'json_schema', schema }).passed).toBe(false);
  });

  it('checks language and labels', () => {
    expect(runCheck('Bu metni kısaca özetledim ve önemli noktaları listeledim.', { type: 'language', value: 'tr' }).passed).toBe(true);
    expect(runCheck('**Olumsuz.**', { type: 'one_of', values: ['olumlu', 'olumsuz', 'nötr'] }).passed).toBe(true);
    expect(runCheck('Bence olumsuz', { type: 'one_of', values: ['olumlu', 'olumsuz'] }).passed).toBe(false);
  });
});

describe('task set', () => {
  it('loads 10 tasks in both languages with compiling regexes', () => {
    expect(tasks).toHaveLength(10);
    expect(new Set(tasks.map((t) => t.lang))).toEqual(new Set(['tr', 'en']));
    for (const t of tasks) for (const c of t.checks) expect(() => runCheck('', c)).not.toThrow();
  });

  it('every task compiles to a valid .upm and message list', () => {
    for (const t of tasks) {
      const parsed = parsePrompt(t.raw, { lang: t.lang });
      expect(check(parsed.upm).ok, t.id).toBe(true);
      expect(compile(parsed.ir, 'generic').messages.length).toBeGreaterThan(0);
    }
  });

  it('builds arm messages', () => {
    const t = tasks.find((x) => x.id === 'en-product-description')!;
    expect(armMessages(t, 'raw', 'claude')).toEqual([{ role: 'user', content: t.raw }]);
    expect(armMessages(t, 'compiled', 'claude').map((m) => m.role)).toEqual(['system', 'user']);
    const plain = armMessages(t, 'compiled', 'generic')[0]!.content;
    const small = armMessages(t, 'compiled+aggressive', 'generic')[0]!.content;
    expect(small.length).toBeLessThan(plain.length);
  });
});

describe('runEval', () => {
  const task: EvalTask = {
    id: 'demo', lang: 'en', kind: 'demo',
    raw: 'Please write a haiku about autumn. Never use the word "leaf". Keep it under 20 words.',
    checks: [{ type: 'max_words', value: 20 }, { type: 'forbidden', pattern: '\\bleaf\\b' }],
  };
  // Obeys constraints only when they arrive as a structured "## Constraints" section.
  const model: ChatModel = {
    name: 'fake-model',
    async generate(messages) {
      const text = messages.map((m) => m.content).join('\n');
      return text.includes('## Constraints') ? 'Red maple whispers / cool wind on the quiet lake / autumn settles in' : 'A leaf falls slowly, a leaf on the ground, autumn leaf.';
    },
  };
  // Prefers the answer without "leaf" in either position.
  const judge: LLMClient = {
    name: 'fake-judge',
    async complete({ user }) {
      const a = /<answer_A>\n([\s\S]*?)\n<\/answer_A>/.exec(user)![1]!;
      return JSON.stringify({ reason: 'constraint', winner: a.includes('leaf') ? 'B' : 'A' });
    },
  };

  it('scores arms, judges both orderings and summarizes', async () => {
    const r = await runEval([task], { model, judge, arms: ['raw', 'compiled'], repeats: 2 });
    const [raw, compiled] = r.summary;
    expect(raw).toMatchObject({ arm: 'raw', meanScore: 0.5, allPassRate: 0, errors: 0 });
    expect(compiled).toMatchObject({ arm: 'compiled', meanScore: 1, allPassRate: 1, wins: 2, losses: 0, ties: 0 });
    expect(r.tasks[0]!.judgements[0]!.votes).toEqual(['A', 'B']);
    expect(compiled!.meanInputTokens).toBeGreaterThan(0);
    const md = toMarkdown(r);
    expect(md).toContain('| compiled | 100% | 100% |');
    expect(md).toContain('demo · raw #1: forbidden: \\bleaf\\b (found "leaf")');
  });

  it('records model errors and turns position-dependent judges into ties', async () => {
    const failing: ChatModel = { name: 'down', generate: async () => { throw new Error('boom'); } };
    const r1 = await runEval([task], { model: failing, arms: ['raw'] });
    expect(r1.summary[0]).toMatchObject({ errors: 1, meanScore: 0 });
    const alwaysA: LLMClient = { name: 'biased', complete: async () => '{"reason":"first","winner":"A"}' };
    const r2 = await runEval([task], { model, judge: alwaysA, arms: ['compiled'] });
    expect(r2.summary.map((s) => s.arm)).toEqual(['raw', 'compiled']);
    expect(r2.summary[1]).toMatchObject({ wins: 0, losses: 0, ties: 1 });
  });
});
