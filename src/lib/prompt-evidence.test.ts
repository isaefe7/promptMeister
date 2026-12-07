import { describe, expect, it } from 'vitest';
import {
  countsAsTested,
  evidenceSchema,
  findOrphans,
  lastTestDateOf,
  pendingIds,
  selectRecords,
  type Evidence,
} from './prompt-evidence.ts';

const HASH = 'a'.repeat(64);
const OTHER = 'b'.repeat(64);

function record(overrides: Partial<Evidence> = {}): Evidence {
  return evidenceSchema.parse({
    prompt: 'problemi-adim-adim-coz',
    locale: 'tr',
    provider: 'openai',
    model: 'model-x',
    version: 'model-x-2026',
    date: '2026-12-07',
    parameters: { temperature: 0.7, max_output_tokens: 4096 },
    promptSha256: HASH,
    input: 'Prompt',
    runs: [
      { output: 'A', inputTokens: 1, outputTokens: 1, finishReason: 'stop', latencyMs: 1 },
      { output: 'B', inputTokens: 1, outputTokens: 1, finishReason: 'stop', latencyMs: 1 },
    ],
    verdict: 'ok',
    ...overrides,
  });
}

const select = (all: { id: string; data: Evidence }[]) => selectRecords(all, 'problemi-adim-adim-coz', 'tr', HASH);

describe('selectRecords', () => {
  it('hides pending records', () => {
    expect(select([{ id: 'p', data: record({ verdict: 'pending' }) }])).toEqual([]);
  });

  it('counts ok, sometimes-ok and not-ok records as tested', () => {
    const shown = select(
      (['ok', 'sometimes-ok', 'not-ok'] as const).map((verdict) => ({ id: verdict, data: record({ verdict }) })),
    );
    expect(shown).toHaveLength(3);
    expect(shown.every(countsAsTested)).toBe(true);
  });

  it('marks a record made for another prompt text as stale and leaves it out of the last test date', () => {
    const shown = select([
      { id: 'old', data: record({ promptSha256: OTHER, date: new Date('2026-12-09') }) },
      { id: 'new', data: record({ date: new Date('2026-12-01') }) },
    ]);
    const stale = shown.find((item) => item.id === 'old');
    expect(stale?.stale).toBe(true);
    expect(stale && countsAsTested(stale)).toBe(false);
    expect(lastTestDateOf(shown)?.toISOString().slice(0, 10)).toBe('2026-12-01');
  });

  it('sorts by date, newest first, then by provider name', () => {
    const shown = select([
      { id: 'early', data: record({ date: new Date('2026-12-01'), provider: 'gemini' }) },
      { id: 'openai', data: record({ provider: 'openai' }) },
      { id: 'anthropic', data: record({ provider: 'anthropic' }) },
    ]);
    expect(shown.map((item) => item.id)).toEqual(['anthropic', 'openai', 'early']);
  });

  it('keeps only the requested prompt and locale', () => {
    expect(
      select([
        { id: 'en', data: record({ locale: 'en' }) },
        { id: 'other', data: record({ prompt: 'kod-incelemesi-kontrol-listesi' }) },
      ]),
    ).toEqual([]);
  });
});

describe('lastTestDateOf', () => {
  it('is undefined without a counting record', () => {
    expect(lastTestDateOf([])).toBeUndefined();
  });
});

describe('findOrphans and pendingIds', () => {
  const all = [
    { id: 'tr/problemi-adim-adim-coz/a', data: record() },
    { id: 'tr/yok/b', data: record({ prompt: 'yok', verdict: 'pending' }) },
  ];

  it('reports records that match no card', () => {
    expect(findOrphans(all, new Set(['tr/problemi-adim-adim-coz']))).toEqual(['tr/yok/b']);
  });

  it('lists pending records', () => {
    expect(pendingIds(all)).toEqual(['tr/yok/b']);
  });
});

describe('evidenceSchema', () => {
  it('needs at least two runs', () => {
    const base = record();
    expect(evidenceSchema.safeParse({ ...base, runs: base.runs.slice(0, 1) }).success).toBe(false);
  });

  it('needs a 64-character hash', () => {
    expect(evidenceSchema.safeParse({ ...record(), promptSha256: 'a'.repeat(63) }).success).toBe(false);
  });

  it('accepts an empty output', () => {
    const base = record();
    const runs = base.runs.map((run) => ({ ...run, output: '' }));
    expect(evidenceSchema.safeParse({ ...base, runs }).success).toBe(true);
  });
});
