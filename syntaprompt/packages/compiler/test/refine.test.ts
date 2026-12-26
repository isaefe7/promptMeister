import { readFileSync } from 'node:fs';
import { check } from '@syntaprompt/core';
import { describe, expect, it, vi } from 'vitest';
import {
  anthropicClient,
  LLMRefusalError,
  openAICompatibleClient,
  refinePrompt,
  STRUCTURE_SCHEMA,
  type LLMClient,
} from '../src/index.js';

const VERBOSE = readFileSync(new URL('./fixtures/en-verbose.txt', import.meta.url), 'utf8');
const fake = (answer: string | (() => never)): LLMClient & { calls: number } => {
  const c = {
    name: 'fake',
    calls: 0,
    async complete() {
      c.calls++;
      return typeof answer === 'string' ? answer : answer();
    },
  };
  return c;
};

const GOOD = {
  role: 'act as a very experienced marketing copywriter.',
  goal: 'write a product description for our new coffee grinder called "GrindPro 3000"?',
  context: null,
  constraints: [
    { level: 'MUST', text: 'It is important to mention that the grinder has 40 grind settings.' },
    { level: 'SHOULD', text: 'In order to appeal to a large number of customers, the tone should basically be friendly and actually a bit playful.' },
    { level: 'MUST', text: 'do not mention the price under any circumstances.' },
    { level: 'MUST', text: 'The description should be no more than 120 words.' },
  ],
  examples: [],
  output: null,
  steps: [],
};

describe('refinePrompt', () => {
  it('keeps the rule-based result when it is confident enough', async () => {
    const client = fake(JSON.stringify(GOOD));
    const r = await refinePrompt(VERBOSE, { client, threshold: 0.1 });
    expect(r.engine).toBe('rules');
    expect(client.calls).toBe(0);
  });

  it('accepts a faithful LLM answer and fixes what the rules misplaced', async () => {
    const r = await refinePrompt(VERBOSE, { client: fake(JSON.stringify(GOOD)), force: true });
    expect(r.rules.ir.shared.context).toContain('40 grind settings'); // rules put it in context
    expect(r.engine).toBe('llm');
    expect(r.warnings).toEqual([]);
    expect(r.ir.shared.constraints[0]).toEqual({ level: 'MUST', text: 'It is important to mention that the grinder has 40 grind settings.' });
    expect(r.ir.shared.context).toBeUndefined();
    expect(r.ir.meta.source?.compiler).toBe('syntaprompt-llm-parser/0.1');
    expect(r.fidelity!.coverage).toBeGreaterThan(0.85);
    expect(r.confidence).toBeGreaterThan(0.8);
    expect(check(r.upm).ok).toBe(true);
  });

  it('accepts JSON wrapped in a code fence', async () => {
    const r = await refinePrompt(VERBOSE, { client: fake('Here you go:\n```json\n' + JSON.stringify(GOOD) + '\n```'), force: true });
    expect(r.engine).toBe('llm');
  });

  it.each([
    ['invented content', { ...GOOD, goal: 'Write an award winning description that mentions our discount campaign and free shipping worldwide.' }, /precision/],
    ['a single typo', { ...GOOD, role: 'act as a very experienced marketing copywritter.' }, /words not in the prompt: copywritter/],
    ['a lost number', { ...GOOD, constraints: GOOD.constraints.slice(1) }, /lost number 40/],
    ['a lost negation', { ...GOOD, constraints: [...GOOD.constraints.slice(0, 2), { level: 'MUST', text: 'mention the price under any circumstances.' }, GOOD.constraints[3]] }, /negation/],
    ['dropped sentences', { ...GOOD, constraints: [GOOD.constraints[0]] }, /coverage|lost number/],
    ['no goal', { ...GOOD, goal: null }, /no goal/],
  ])('rejects an answer with %s', async (_label, answer, why) => {
    const r = await refinePrompt(VERBOSE, { client: fake(JSON.stringify(answer)), force: true });
    expect(r.engine).toBe('rules');
    expect(r.warnings[0]).toMatch(why);
    expect(r.upm).toBe(r.rules.upm);
  });

  it('rejects a lost variable', async () => {
    const raw = 'Write a short bio for [person name]. Keep it under 50 words.';
    const r = await refinePrompt(raw, { client: fake(JSON.stringify({ ...GOOD, role: null, goal: 'Write a short bio.', constraints: [{ level: 'MUST', text: 'Keep it under 50 words.' }] })), force: true });
    expect(r.warnings[0]).toMatch(/lost \{\{person_name\}\}/);
  });

  it('falls back on invalid JSON, errors and refusals', async () => {
    expect((await refinePrompt(VERBOSE, { client: fake('no json here'), force: true })).warnings[0]).toMatch(/not valid JSON/);
    const down = await refinePrompt(VERBOSE, { client: fake(() => { throw new Error('ECONNREFUSED'); }), force: true });
    expect(down.warnings[0]).toMatch(/LLM parser unavailable \(ECONNREFUSED\)/);
    const refused = await refinePrompt(VERBOSE, { client: fake(() => { throw new LLMRefusalError(); }), force: true });
    expect(refused.warnings[0]).toMatch(/the model declined/);
  });

  it('builds workflows from steps', async () => {
    const raw = 'First analyze the sales data in {{data}}. Then write a short report for the board.';
    const answer = {
      role: null, goal: null, context: null, constraints: [], examples: [], output: null,
      steps: [
        { role: null, goal: 'analyze the sales data in {{data}}.', context: null, constraints: [], examples: [], output: null },
        { role: null, goal: 'write a short report for the board.', context: null, constraints: [], examples: [], output: null },
      ],
    };
    const r = await refinePrompt(raw, { client: fake(JSON.stringify(answer)), force: true });
    expect(r.engine).toBe('llm');
    expect(r.ir.steps.map((s) => [s.id, s.needs])).toEqual([['step-1', []], ['step-2', ['step-1']]]);
    expect(r.ir.steps[1]!.context).toContain('{{steps.step-1.output}}');
    expect(r.diagnostics).toEqual([]);
  });
});

describe('clients', () => {
  it('openAICompatibleClient sends a schema-constrained chat request', async () => {
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      expect(body.model).toBe('qwen2.5:7b');
      expect(body.temperature).toBe(0);
      expect(body.messages.map((m: { role: string }) => m.role)).toEqual(['system', 'user']);
      expect(body.response_format.json_schema.schema).toEqual(STRUCTURE_SCHEMA);
      expect((init.headers as Record<string, string>).authorization).toBe('Bearer k');
      return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }));
    });
    const c = openAICompatibleClient({ baseUrl: 'http://localhost:11434/v1/', model: 'qwen2.5:7b', apiKey: 'k', fetch: fetch as unknown as typeof globalThis.fetch });
    expect(await c.complete({ system: 's', user: 'u', schema: STRUCTURE_SCHEMA })).toBe('{"ok":true}');
    expect(fetch.mock.calls[0]![0]).toBe('http://localhost:11434/v1/chat/completions');
  });

  it('anthropicClient uses structured outputs, low effort and refusal fallbacks', async () => {
    const create = vi.fn(async (_params: Record<string, unknown>) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{"a":1}' }] }));
    const sdk = { beta: { messages: { create } } } as never;
    const c = anthropicClient({ client: sdk });
    expect(c.name).toBe('anthropic:claude-opus-5-5');
    expect(await c.complete({ system: 's', user: 'u', schema: STRUCTURE_SCHEMA })).toBe('{"a":1}');
    const params = create.mock.calls[0]![0];
    expect(params).toMatchObject({
      model: 'claude-opus-5-5',
      system: 's',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: STRUCTURE_SCHEMA } },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    expect(params).not.toHaveProperty('tool_choice');
    create.mockResolvedValueOnce({ stop_reason: 'refusal', content: [] });
    await expect(c.complete({ system: 's', user: 'u', schema: {} })).rejects.toBeInstanceOf(LLMRefusalError);
  });
});

const LLM_URL = process.env.SYNTAPROMPT_LLM_URL;
describe.skipIf(!LLM_URL)('real OpenAI-compatible LLM', () => {
  it.each(['en-verbose', 'tr-email', 'tr-workflow'])('%s: result is always a valid .upm', async (name) => {
    const raw = readFileSync(new URL(`./fixtures/${name}.txt`, import.meta.url), 'utf8');
    const client = openAICompatibleClient({
      baseUrl: LLM_URL!,
      model: process.env.SYNTAPROMPT_LLM_MODEL ?? 'local',
      responseFormat: (process.env.SYNTAPROMPT_LLM_FORMAT as 'none') ?? 'json_schema',
      timeoutMs: 600_000,
    });
    const r = await refinePrompt(raw, { client, force: true });
    console.log(`[${name}] engine=${r.engine} fidelity=${JSON.stringify(r.fidelity)} ${r.warnings.join(' ')}\n` + r.upm.split('\n').filter((l) => !l.startsWith('# ')).join('\n'));
    expect(check(r.upm).ok).toBe(true);
  }, 900_000);
});

describe('fidelity details', () => {
  it('does not count step numbers as lost numbers', async () => {
    const { measureFidelity } = await import('../src/index.js');
    const f = measureFidelity('Adım 1: Veriyi analiz et.\nAdım 2: Rapor yaz, 3 sayfa.', [{ goal: 'Veriyi analiz et. Rapor yaz, 3 sayfa.', constraints: [], examples: [], extra: [] }], 0.85, 0.9);
    expect(f.problems).toEqual([]);
  });
});
