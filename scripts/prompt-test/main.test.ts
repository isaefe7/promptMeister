import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import tr from '../../src/i18n/tr/common.ts';
import { evidenceSchema } from '../../src/lib/prompt-evidence.ts';
import { buildTestInput, sha256Hex, type CardData } from '../../src/lib/prompt-input.ts';
import { main, type MainIo } from './main.ts';
import type { RunResult } from './providers.ts';

const card: CardData = {
  role: 'Rol',
  context: 'Konu: {{konu}}',
  instructions: ['Yaz.'],
  examples: [],
  constraints: [],
  outputFormat: 'Liste',
  variables: [{ name: 'konu', example: 'Deniz' }],
};
const prompt = buildTestInput(card, tr.prompt.labels);

function io(overrides: Partial<MainIo> = {}) {
  const out: string[] = [];
  const writes: { path: string; content: string }[] = [];
  const calls: string[] = [];
  const value: MainIo = {
    env: { OPENAI_API_KEY: 'sk-secret' },
    stdout: (text) => out.push(text),
    confirm: async () => true,
    now: () => new Date('2026-12-07T10:00:00Z'),
    root: 'tests-root',
    exists: () => false,
    write: (path, content) => writes.push({ path, content }),
    readCard: (_locale, key) => (key === 'deneme' ? card : undefined),
    labels: () => tr.prompt.labels,
    call: async (_provider, _model, sent): Promise<RunResult> => {
      calls.push(sent);
      return { output: 'Çıktı', version: 'm-2026', inputTokens: 5, outputTokens: 6, finishReason: 'stop', latencyMs: 7 };
    },
    sleep: async () => {},
    ...overrides,
  };
  return { value, out, writes, calls, text: () => out.join('\n') };
}

const argv = ['deneme', '--model', 'openai:m'];

describe('main', () => {
  it('stops before any call when the key is missing, naming only the variable', async () => {
    const t = io({ env: {} });
    expect(await main(argv, t.value)).toBe(1);
    expect(t.text()).toContain('OPENAI_API_KEY');
    expect(t.calls).toEqual([]);
  });

  it('prints the prompt and the call count on a dry run without calling or writing', async () => {
    const t = io();
    expect(await main([...argv, '--dry-run'], t.value)).toBe(0);
    expect(t.text()).toContain(prompt);
    expect(t.text()).toContain('API calls: 3');
    expect(t.calls).toEqual([]);
    expect(t.writes).toEqual([]);
  });

  it('allows a dry run without any key', async () => {
    const t = io({ env: {} });
    expect(await main([...argv, '--dry-run'], t.value)).toBe(0);
    expect(t.text()).toContain(prompt);
  });

  it('does nothing when the run is not confirmed', async () => {
    const t = io({ confirm: async () => false });
    expect(await main(argv, t.value)).toBe(1);
    expect(t.calls).toEqual([]);
  });

  it('skips the question with --yes', async () => {
    let asked = false;
    const t = io({ confirm: async () => ((asked = true), false) });
    expect(await main([...argv, '--yes'], t.value)).toBe(0);
    expect(asked).toBe(false);
  });

  it('writes one pending evidence file for the exact prompt', async () => {
    const t = io();
    expect(await main(argv, t.value)).toBe(0);
    expect(t.calls).toEqual([prompt, prompt, prompt]);
    expect(t.writes).toHaveLength(1);
    expect(t.writes[0].path).toBe('tests-root/tr/deneme/2026-12-07-openai-m.yaml');
    const evidence = evidenceSchema.parse(parse(t.writes[0].content));
    expect(evidence).toMatchObject({ verdict: 'pending', prompt: 'deneme', locale: 'tr', version: 'm-2026', input: prompt });
    expect(evidence.promptSha256).toBe(await sha256Hex(prompt));
    expect(evidence.runs).toHaveLength(3);
    expect(t.text()).toContain('verdict');
  });

  it('refuses to write when an output contains the key', async () => {
    const t = io({
      call: async () => ({ output: 'leak sk-secret', version: 'v', inputTokens: 1, outputTokens: 1, finishReason: 'stop', latencyMs: 1 }),
    });
    expect(await main(argv, t.value)).toBe(1);
    expect(t.writes).toEqual([]);
    expect(t.text()).not.toContain('sk-secret');
  });

  it('reports an unknown prompt key', async () => {
    const t = io();
    expect(await main(['yok', '--model', 'openai:m'], t.value)).toBe(1);
    expect(t.text()).toContain('yok');
    expect(t.text()).not.toContain('sk-secret');
  });

  it('reports bad arguments with the usage line', async () => {
    const t = io();
    expect(await main(['deneme'], t.value)).toBe(1);
    expect(t.text()).toContain('Usage');
  });

  it('writes nothing when a run fails', async () => {
    const t = io({
      call: async () => {
        throw new Error('HTTP 401: unauthorised');
      },
    });
    expect(await main(argv, t.value)).toBe(1);
    expect(t.writes).toEqual([]);
    expect(t.text()).toContain('401');
  });
});
