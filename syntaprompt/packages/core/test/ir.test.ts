import { describe, expect, it } from 'vitest';
import { check, fromIR, parse, resolveIR, serialize, toIR } from '../src/index.js';
import { examples } from './helpers.js';

describe('IR', () => {
  for (const { name, source } of examples) {
    it(`${name}: document -> IR -> document is lossless`, () => {
      const ir = toIR(parse(source).document!);
      const text = serialize(fromIR(ir));
      const r = check(text);
      expect(r.diagnostics).toEqual([]);
      expect(toIR(r.document!)).toEqual(ir);
    });
  }

  it('extracts typed components', () => {
    const ir = toIR(parse(examples.find((e) => e.name === 'kod-inceleme.upm')!.source).document!);
    expect(ir.shared.constraints[2]).toEqual({ level: 'MUST NOT', text: 'Stil ve biçimlendirme önerisi yapma.' });
    expect(ir.shared.examples).toHaveLength(1);
    expect(ir.shared.output?.format).toBe('json-schema');
    expect(ir.shared.notes).toContain('fonksiyon bazında');
  });

  it('resolves workflow steps with merged components', () => {
    const ir = toIR(parse(examples.find((e) => e.name === 'arastirma-raporu.upm')!.source).document!);
    const steps = resolveIR(ir);
    expect(steps.map((s) => s.id)).toEqual(['analiz', 'taslak', 'denetim', 'final']);
    expect(steps[2]!.role).toBe('Hakemlik yapan şüpheci bir bilim insanı.');
    expect(steps[0]!.role).toBe('Titiz, kaynağa sadık bir araştırma analisti.');
    expect(steps[2]!.constraints.map((c) => c.level)).toEqual(['MUST', 'SHOULD', 'MUST NOT']);
    expect(steps.map((s) => s.final)).toEqual([false, false, false, true]);
  });

  it('uses fences that survive backticks in examples', () => {
    const ir = toIR(parse(examples[0]!.source).document!);
    ir.shared.examples = [{ input: '```js\nx\n```', output: 'ok' }];
    expect(toIR(parse(serialize(fromIR(ir))).document!).shared.examples).toEqual(ir.shared.examples);
  });
});
