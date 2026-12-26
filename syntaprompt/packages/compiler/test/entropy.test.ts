import { readFileSync } from 'node:fs';
import type { IRModule } from '@syntaprompt/core';
import { describe, expect, it, vi } from 'vitest';
import { compile, compressWithEntropy, parsePrompt } from '../src/index.js';

const ir = (shared: Partial<IRModule['shared']>): IRModule => ({
  meta: { upm: '0.1', id: 'test', name: 'Test' },
  variables: {},
  shared: { constraints: [], examples: [], extra: [], goal: 'Do it.', ...shared },
  steps: [],
});

/** Fake service: applies `edit` to every item and records the request. */
function service(edit: (text: string) => string) {
  const calls: { rate: number; items: { id: string; text: string; protected: [number, number][] }[] }[] = [];
  const fetch = vi.fn(async (_url: string, init: RequestInit) => {
    const req = JSON.parse(String(init.body));
    calls.push(req);
    const items = req.items.map((i: { id: string; text: string }) => ({ id: i.id, text: edit(i.text) }));
    return new Response(JSON.stringify({ scorer: 'fake', items }), { status: 200 });
  });
  return { fetch: fetch as unknown as typeof globalThis.fetch, calls };
}

describe('compressWithEntropy', () => {
  const module = ir({
    role: 'You are a really helpful and very experienced writing assistant.',
    goal: 'Write a short story about a lighthouse keeper for {{audience}} readers.',
    context: 'The customer wrote a very long message that should stay exactly as it is.',
    constraints: [
      { level: 'MUST', text: 'Keep the story under 300 words at all times.' },
      { level: 'SHOULD', text: 'Use a calm and warm tone throughout the whole story.' },
    ],
  });

  it('sends eligible fields with protected ranges and applies the result', async () => {
    const s = service((t) => t.replace(/\b(?:a|the|very|really)\s+/g, ''));
    const r = await compressWithEntropy(module, 'balanced', { fetch: s.fetch });
    expect(r.engine).toBe('entropy');
    expect(r.scorer).toBe('fake');
    expect(s.calls[0]!.rate).toBe(0.75);
    expect(s.calls[0]!.items.map((i) => i.id)).toEqual(['role', 'goal', 'constraints[1]']); // no context, no MUST
    const goal = s.calls[0]!.items.find((i) => i.id === 'goal')!;
    const [start, end] = goal.protected[0]!;
    expect(goal.text.slice(start, end)).toBe('{{audience}}');
    expect(r.ir.shared.goal).toBe('Write short story about lighthouse keeper for {{audience}} readers.');
    expect(r.ir.shared.constraints[0]!.text).toBe('Keep the story under 300 words at all times.');
    expect(r.ir.shared.context).toBe(module.shared.context);
    expect(r.report.changes.some((c) => c.rules.includes('entropy'))).toBe(true);
    expect(module.shared.goal).toContain('a short story'); // input untouched
  });

  it('compresses context only when asked', async () => {
    const s = service((t) => t);
    await compressWithEntropy(module, 'light', { fetch: s.fetch, includeContext: true, rate: 0.5 });
    expect(s.calls[0]!.rate).toBe(0.5);
    expect(s.calls[0]!.items.map((i) => i.id)).toContain('context');
  });

  it('rejects results that lose protected spans or negations', async () => {
    const neg = ir({ goal: 'Never mention the price of the {{product}} in the answer.' });
    const dropVar = await compressWithEntropy(neg, 'balanced', { fetch: service((t) => t.replace('{{product}}', '')).fetch });
    expect(dropVar.ir.shared.goal).toBe(neg.shared.goal);
    expect(dropVar.report.reverted).toEqual(['goal (entropy)']);
    const dropNeg = await compressWithEntropy(neg, 'balanced', { fetch: service((t) => t.replace('Never ', '')).fetch });
    expect(dropNeg.ir.shared.goal).toBe(neg.shared.goal);
  });

  it('falls back to rule-based compression when the service is down', async () => {
    const fetch = vi.fn(async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof globalThis.fetch;
    const r = await compressWithEntropy(module, 'balanced', { fetch });
    expect(r.engine).toBe('rules');
    expect(r.warnings[0]).toMatch(/Entropy service unavailable \(fetch failed\)/);
    expect(r.ir.shared.role).toBe('You are a helpful and experienced writing assistant.'); // v1 result
    const bad = await compressWithEntropy(module, 'balanced', { fetch: (async () => new Response('', { status: 500 })) as unknown as typeof globalThis.fetch });
    expect(bad.warnings[0]).toContain('HTTP 500');
  });

  it('none does not call the service', async () => {
    const s = service((t) => t);
    expect((await compressWithEntropy(module, 'none', { fetch: s.fetch })).engine).toBe('rules');
    expect(s.calls).toHaveLength(0);
  });
});

const URL_ = process.env.SYNTAPROMPT_ENTROPY_URL;
describe.skipIf(!URL_)('real compressor service', () => {
  it('compresses a parsed prompt end to end', async () => {
    const raw = readFileSync(new URL('./fixtures/en-verbose.txt', import.meta.url), 'utf8');
    const parsed = parsePrompt(raw).ir;
    const r = await compressWithEntropy(parsed, 'aggressive', { url: URL_!, includeContext: true });
    expect(r.engine).toBe('entropy');
    const text = compile(r.ir, 'gpt').text;
    for (const keep of ['"GrindPro 3000"', '120', '40', 'not']) expect(text.toLowerCase()).toContain(keep.toLowerCase());
    console.log(`[${r.scorer}]\n` + r.report.changes.map((c) => `${c.field} (${c.rules})\n  - ${c.before}\n  + ${c.after}`).join('\n'));
  }, 60_000);
});
