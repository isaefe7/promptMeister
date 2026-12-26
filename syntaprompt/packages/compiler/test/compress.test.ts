import { readFileSync } from 'node:fs';
import { check, fromIR, serialize, type IRModule } from '@syntaprompt/core';
import { describe, expect, it } from 'vitest';
import { compile, compress, compressText, estimateTokens, parsePrompt } from '../src/index.js';
import { countTokens, recommendLevel, tokenReport } from '../src/tokens.js';

const raw = (name: string) => readFileSync(new URL(`./fixtures/${name}.txt`, import.meta.url), 'utf8');
const ir = (shared: Partial<IRModule['shared']>, extra: Partial<IRModule> = {}): IRModule => ({
  meta: { upm: '0.1', id: 'test', name: 'Test' },
  variables: {},
  shared: { constraints: [], examples: [], extra: [], goal: 'Do it.', ...shared },
  steps: [],
  ...extra,
});

describe('compressText rules', () => {
  it('light removes politeness and duplicate sentences only', () => {
    expect(compressText('Please write a poem. Write it now, please. Please write a poem.', 'light').text).toBe('Write a poem. Write it now.');
    expect(compressText('I really want a poem.', 'light').text).toBe('I really want a poem.');
  });

  it('balanced turns requests into imperatives and drops hedges and verbose phrases', () => {
    expect(compressText('I would really like you to write a poem in order to cheer me up.', 'balanced').text).toBe('Write a poem to cheer me up.');
    expect(compressText('Could you summarize this?', 'balanced').text).toBe('Summarize this.');
    expect(compressText('Bu metni gerçekten kısaca özetler misin?', 'balanced').text).toBe('Bu metni kısaca özetle.');
    expect(compressText('Bir rapor hazırlamanı istiyorum.', 'balanced').text).toBe('Bir rapor hazırla.');
    expect(compressText('Veriyi analiz eder misin?', 'balanced').text).toBe('Veriyi analiz et.');
    expect(compressText('Kodu yapabilir misin?', 'balanced').text).toBe('Kodu yap.');
  });

  it('leaves unknown verbs alone instead of guessing', () => {
    expect(compressText('Bana gelir misin?', 'balanced').text).toBe('Bana gelir misin?');
  });

  it('aggressive drops English articles but keeps idioms', () => {
    expect(compressText('Write the summary of an article in a bit of detail.', 'aggressive').text).toBe('Write summary of article in a bit of detail.');
  });

  it('never touches protected spans', () => {
    const s = 'Please really use "the exact title" and {{name}}, see https://a.b/the and `the code`, version 3.10.';
    const out = compressText(s, 'aggressive').text;
    for (const keep of ['"the exact title"', '{{name}}', 'https://a.b/the', '`the code`', '3.10']) expect(out).toContain(keep);
  });

  it('keeps indentation', () => {
    expect(compressText('List:\n  - item  one\n  - item two', 'balanced').text).toBe('List:\n  - item one\n  - item two');
  });
});

describe('compress(ir)', () => {
  it('never rewrites MUST / MUST NOT constraints, examples or schemas, and keeps context verbatim', () => {
    const src = ir({
      context: 'The customer   really wrote: please refund me.\n\n\n\nThe customer really wrote: please refund me.',
      constraints: [
        { level: 'MUST', text: 'Please really keep the answer short.' },
        { level: 'SHOULD', text: 'Please really keep the answer short.' },
      ],
      examples: [{ input: 'Please, the input', output: 'the output' }],
      output: { text: 'Please return JSON.', format: 'json-schema', spec: '{ "type": "object" }' },
    });
    const { ir: out, report } = compress(src, 'aggressive');
    expect(out.shared.constraints[0]!.text).toBe('Please really keep the answer short.');
    expect(out.shared.constraints[1]!.text).toBe('Keep answer short.');
    expect(out.shared.examples).toEqual(src.shared.examples);
    expect(out.shared.output).toEqual({ text: 'Return JSON.', format: 'json-schema', spec: '{ "type": "object" }' });
    expect(out.shared.context).toBe('The customer really wrote: please refund me.');
    expect(out.meta.compression).toBe('aggressive');
    expect(src.shared.constraints[1]!.text).toBe('Please really keep the answer short.'); // input untouched
    expect(report.changes.map((c) => c.field)).toEqual(['constraints[1]', 'context', 'output']);
  });

  it('removes duplicate constraints', () => {
    const { ir: out, report } = compress(ir({ constraints: [{ level: 'MUST', text: 'No emojis.' }, { level: 'MUST', text: 'no emojis' }] }), 'light');
    expect(out.shared.constraints).toHaveLength(1);
    expect(report.removedConstraints).toEqual(['no emojis']);
  });

  it('keeps negations through every rule', () => {
    const out = compress(ir({ goal: "Could you never mention the price? I really don't want a long answer." }), 'aggressive');
    expect(out.ir.shared.goal).toBe("Never mention price. I don't want long answer.");
    expect(out.report.reverted).toEqual([]);
    expect(compress(ir({ goal: 'Asla gerçekten uzun yazma.' }), 'balanced').ir.shared.goal).toBe('Asla uzun yazma.');
  });

  it('none is a no-op', () => {
    const src = ir({ goal: 'Please do it.' });
    expect(compress(src, 'none').ir).toBe(src);
  });

  it('keeps parsed fixtures valid at every level and never loses numbers, variables or negations', () => {
    for (const f of ['tr-email', 'en-review', 'tr-workflow', 'en-verbose']) {
      const parsed = parsePrompt(raw(f)).ir;
      for (const level of ['light', 'balanced', 'aggressive'] as const) {
        const out = compress(parsed, level).ir;
        expect(check(serialize(fromIR(out))).ok).toBe(true);
        const before = compile(parsed, 'generic').text;
        const after = compile(out, 'generic').text;
        for (const n of before.match(/\d+/g) ?? []) expect(after).toContain(n);
        for (const v of before.match(/\{\{[^}]+\}\}/g) ?? []) expect(after).toContain(v);
        const neg = (s: string) => (s.match(/\b(?:not|never|asla)\b/gi) ?? []).length;
        expect(neg(after)).toBe(neg(before) - (f === 'en-verbose' ? 1 : 0)); // one duplicate constraint removed
      }
    }
  });

  it('is applied by compile({ compression })', () => {
    const parsed = parsePrompt(raw('en-verbose')).ir;
    const plain = compile(parsed, 'claude').text;
    const small = compile(parsed, 'claude', { compression: 'aggressive' }).text;
    expect(small.length).toBeLessThan(plain.length);
    expect(small).toContain('"GrindPro 3000"');
  });
});

describe('tokens', () => {
  it('counts exactly for GPT and approximately for other families', () => {
    expect(countTokens('Hello world', 'gpt')).toEqual({ tokens: 2, exact: true, tokenizer: 'o200k_base' });
    const c = countTokens('Hello world, this is a longer test sentence.', 'claude');
    expect(c.exact).toBe(false);
    expect(c.tokens).toBeGreaterThan(countTokens('Hello world, this is a longer test sentence.').tokens);
  });

  it('estimateTokens stays within 35% of o200k on the fixtures', () => {
    for (const f of ['tr-email', 'en-review', 'tr-workflow', 'en-verbose']) {
      const exact = countTokens(raw(f)).tokens;
      expect(Math.abs(estimateTokens(raw(f)) - exact) / exact).toBeLessThan(0.35);
    }
  });

  it('reports tokens per target and level against the raw prompt', () => {
    const text = raw('en-verbose');
    const r = tokenReport(parsePrompt(text).ir, { raw: text, targets: ['generic', 'claude'] });
    expect(r.raw?.exact).toBe(true);
    expect(r.targets.map((t) => t.target)).toEqual(['generic', 'claude']);
    const g = r.targets[0]!;
    expect(g.byLevel.aggressive).toBeLessThan(g.byLevel.none);
    expect(g.byLevel.balanced).toBeLessThanOrEqual(g.byLevel.light);
    expect(g.savedVsRaw!.aggressive).toBeGreaterThan(g.savedVsRaw!.none);
  });

  it('recommends a level from the context-window share', () => {
    expect(recommendLevel(1000, 200_000)).toBe('light');
    expect(recommendLevel(40_000, 200_000)).toBe('balanced');
    expect(recommendLevel(100_000, 200_000)).toBe('aggressive');
  });
});
