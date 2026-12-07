import { describe, expect, it } from 'vitest';
import { parseYaml } from '@astrojs/internal-helpers/yaml';
import { evidenceSchema, type Evidence } from '../../src/lib/prompt-evidence.ts';
import { assertNoSecrets, evidencePath, serializeEvidence } from './evidence-file.ts';

function evidence(outputs: string[]): Evidence {
  return evidenceSchema.parse({
    prompt: 'problemi-adim-adim-coz',
    locale: 'tr',
    provider: 'ollama',
    model: 'llama3.1:8b',
    version: '2026-12-07',
    date: '2026-12-07',
    parameters: { temperature: 0.7, max_output_tokens: 4096 },
    promptSha256: 'c'.repeat(64),
    input: 'Rol\n\n  girintili satır\n',
    runs: outputs.map((output) => ({ output, inputTokens: 3, outputTokens: 4, finishReason: 'stop', latencyMs: 9 })),
    verdict: 'pending',
  });
}

describe('evidencePath', () => {
  const base = { locale: 'tr' as const, prompt: 'problemi-adim-adim-coz', date: new Date('2026-12-07'), provider: 'ollama' as const, model: 'llama3.1:8b' };

  it('builds <root>/<locale>/<prompt>/<date>-<provider>-<model>.yaml', () => {
    expect(evidencePath('root', base, () => false)).toBe('root/tr/problemi-adim-adim-coz/2026-12-07-ollama-llama3-1-8b.yaml');
  });

  it('never overwrites: adds -2, -3 for the same day and model', () => {
    const taken = new Set([
      'root/tr/problemi-adim-adim-coz/2026-12-07-ollama-llama3-1-8b.yaml',
      'root/tr/problemi-adim-adim-coz/2026-12-07-ollama-llama3-1-8b-2.yaml',
    ]);
    expect(evidencePath('root', base, (path) => taken.has(path))).toBe('root/tr/problemi-adim-adim-coz/2026-12-07-ollama-llama3-1-8b-3.yaml');
  });
});

describe('serializeEvidence', () => {
  it('round-trips outputs exactly through the parser Astro uses', () => {
    const outputs = ['  leading\n\nİı🙂 trailing\n', '', 'no newline', 'line: with colon # hash', '\n\nstarts blank', 'ends with spaces   ', '2026-12-07', '2026-12-07T10:00:00Z', 'yes', '1.0', 'null', '~'];
    const original = evidence([...outputs]);
    const back = evidenceSchema.parse(parseYaml(serializeEvidence(original)));
    expect(back).toEqual(original);
  });
});

describe('assertNoSecrets', () => {
  it('refuses text containing a key value', () => {
    expect(() => assertNoSecrets('x sk-abc y', ['sk-abc'])).toThrow('API key');
  });

  it('ignores empty secrets', () => {
    expect(() => assertNoSecrets('x', ['', 'sk-abc'])).not.toThrow();
  });
});
