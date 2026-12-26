import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { money, saving, simulate } from '../src/budget.js';
import { analyze, isUpmSource, locate, upmText } from '../src/pipeline.js';
import { Vault } from '../src/vault.js';

const RAW = 'Sen deneyimli bir pazarlamacısın.\nYeni ürünümüz {{urun}} için 3 tweet\nyaz. Hedef kitle gençler. Emoji kullanma.';

describe('pipeline', () => {
  it('parses raw text and locates every unit', () => {
    const a = analyze(RAW);
    expect(a.mode).toBe('raw');
    expect(a.ok).toBe(true);
    expect(a.ir!.variables).toHaveProperty('urun');
    const spans = a.highlights.map((h) => [RAW.slice(h.start, h.end), h.target]);
    expect(spans).toContainEqual(['Sen deneyimli bir pazarlamacısın.', 'role']);
    expect(spans).toContainEqual(['Yeni ürünümüz {{urun}} için 3 tweet\nyaz.', 'goal']);
    expect(spans.find(([, t]) => t === 'constraints')).toBeTruthy();
    for (let i = 1; i < a.highlights.length; i++) expect(a.highlights[i]!.start).toBeGreaterThanOrEqual(a.highlights[i - 1]!.end);
  });
  it('reads .upm sources and reports their diagnostics', () => {
    const src = readFileSync(new URL('../../../examples/destek-talebi.upm', import.meta.url), 'utf8');
    expect(isUpmSource('﻿  ---\n')).toBe(true);
    const a = analyze(src);
    expect(a).toMatchObject({ mode: 'upm', ok: true });
    expect(a.ir!.steps).toHaveLength(6);
    expect(upmText(a)).toBe(src);
    const bad = analyze('---\nupm: "0.1"\nid: x\nname: X\n---\n## @role\nR\n');
    expect(bad.ok).toBe(false);
    expect(bad.diagnostics.map((d) => d.code)).toContain('E_NO_GOAL');
  });
  it('handles empty input and units it cannot find', () => {
    expect(analyze('  ')).toMatchObject({ ok: false, units: [] });
    expect(locate('abc', [{ text: 'zzz', target: 'goal', confidence: 1, reasons: [], para: 0, kind: 'sentence' }])).toEqual([]);
  });
});

describe('budget', () => {
  it('computes share, recommendation and cost', () => {
    const b = simulate({ promptTokens: 30_000, outputTokens: 2_000, requestsPerDay: 100, contextWindow: 128_000, priceIn: 3, priceOut: 15 });
    expect(b.share).toBeCloseTo(0.25);
    expect(b.fits).toBe(true);
    expect(b.recommended).toBe('balanced');
    expect(b.perRequest).toBeCloseTo(0.12);
    expect(b.per30Days).toBeCloseTo(360);
  });
  it('leaves cost empty without prices and flags overflow', () => {
    const b = simulate({ promptTokens: 200_000, outputTokens: 0, requestsPerDay: 1, contextWindow: 128_000 });
    expect(b.perRequest).toBeUndefined();
    expect(b.fits).toBe(false);
    expect(b.recommended).toBe('aggressive');
  });
  it('formats savings and money', () => {
    expect(saving(200, 150)).toBe(25);
    expect(saving(100, 125)).toBe(-25);
    expect(money(undefined)).toBe('—');
    expect(money(0.0042)).toBe('$0.0042');
    expect(money(0.0125)).toBe('$0.0125');
    expect(money(1234.5)).toBe('$1,234.50');
  });
});

describe('vault', () => {
  it('stores values per module locally and clears them', async () => {
    const v = new Vault(new IDBFactory());
    await v.set('a', { x: '1', y: '' });
    await v.set('b', { z: '2' });
    expect(await v.get('a')).toEqual({ x: '1' });
    expect((await v.modules()).sort()).toEqual(['a', 'b']);
    await v.set('a', {});
    expect(await v.get('a')).toEqual({});
    await v.clear();
    expect(await v.modules()).toEqual([]);
  });
});
