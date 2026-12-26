import { describe, expect, it } from 'vitest';
import { check, fill, missingVariables, parse, render, resolveSteps, serialize, stepOrder } from '../src/index.js';
import { codes, examples, upm } from './helpers.js';

const doc = (name: string) => parse(examples.find((e) => e.name === name)!.source).document!;
const content = (sections: { name: string; content: string }[], name: string) => sections.find((s) => s.name === name)?.content;

describe('render: single step', () => {
  const d = doc('musteri-sikayet-yaniti.upm');

  it('lists what a UI must ask for', () => {
    expect(missingVariables(d)).toEqual(['sikayet', 'sirket']);
    expect(missingVariables(d, { sikayet: 'x', sirket: 'y' })).toEqual([]);
  });

  it('renders with defaults; optional missing values become empty', () => {
    const r = render(d, { sikayet: 'Kargo gecikti.', sirket: 'Acme' });
    expect(r.ok).toBe(true);
    expect(r.steps).toHaveLength(1);
    const s = r.steps[0]!;
    expect(s.id).toBe('main');
    expect(content(s.sections, 'role')).toContain('Acme müşteri deneyimi');
    expect(content(s.sections, 'constraints')).toContain('Ton resmi olsun');
    expect(content(s.sections, 'context')?.endsWith('Sipariş no (varsa): ')).toBe(true);
  });

  it('reports all missing variables at once and invalid values', () => {
    expect(codes(render(d, {}).diagnostics)).toEqual(['E_MISSING_VARIABLE']);
    expect(render(d, {}).diagnostics[0]!.message).toContain('sikayet, sirket');
    const bad = render(d, { sikayet: 'x', sirket: 'y', ton: 'kaba', extra: 1 });
    expect(codes(bad.diagnostics)).toEqual(['E_INVALID_VALUE', 'W_UNKNOWN_INPUT']);
    expect(bad.ok).toBe(false);
  });

  it('formats typed values', () => {
    const src = upm(
      'variables:\n  n: { type: integer }\n  b: { type: boolean }\n  l: { type: list }\n  j: { type: json }',
      '\n## @goal\n{{n}}|{{b}}|{{j}}\n{{l}}\n',
    );
    const r = render(parse(src).document!, { n: '42', b: true, l: ['x', 'y'], j: { k: 1 } });
    expect(content(r.steps[0]!.sections, 'goal')).toBe('42|true|{\n  "k": 1\n}\n- x\n- y');
    expect(codes(render(parse(src).document!, { n: 1.5, b: 'yes', l: 3, j: '{bad' }).diagnostics)).toEqual([
      'E_INVALID_VALUE',
      'E_INVALID_VALUE',
      'E_INVALID_VALUE',
      'E_INVALID_VALUE',
    ]);
  });
});

describe('render: workflow', () => {
  const d = doc('arastirma-raporu.upm');
  const inputs = { konu: 'İklim', veri: 'Veri seti' };

  it('orders steps and merges shared components', () => {
    const steps = resolveSteps(d);
    expect(steps.map((s) => s.id)).toEqual(['analiz', 'taslak', 'denetim', 'final']);
    expect(steps.map((s) => s.final)).toEqual([false, false, false, true]);
    const denetim = steps[2]!;
    expect(content(denetim.sections, 'role')).toBe('Hakemlik yapan şüpheci bir bilim insanı.');
    expect(content(denetim.sections, 'constraints')).toContain('MUST: Veride olmayan');
    expect(content(denetim.sections, 'constraints')).toContain('MUST NOT: Taslağı yeniden yazma');
    expect(denetim.sections.map((s) => s.name)).toEqual(['role', 'goal', 'context', 'constraints', 'output']);
  });

  it('requires step outputs unless previewing', () => {
    expect(codes(render(d, inputs).diagnostics)).toContain('E_MISSING_STEP_OUTPUT');
    const preview = render(d, inputs, { allowMissingOutputs: true });
    expect(preview.ok).toBe(true);
    expect(content(preview.steps[1]!.sections, 'context')).toBe('{{steps.analiz.output}}');
    const full = render(d, inputs, { stepOutputs: { analiz: 'A', taslak: 'T', denetim: 'D' } });
    expect(full.ok).toBe(true);
    expect(content(full.steps[3]!.sections, 'context')).toBe('Taslak:\nT\n\nDenetim:\nD');
  });

  it('runs ready steps in file order', () => {
    expect(stepOrder([{ id: 'c', needs: ['a'] }, { id: 'a' }, { id: 'b' }]).order).toEqual(['a', 'c', 'b']);
    expect(stepOrder([{ id: 'a' }, { id: 'b' }, { id: 'c', needs: ['a'] }]).order).toEqual(['a', 'b', 'c']);
  });
});

describe('fill', () => {
  it('embeds values, escapes them and drops filled variables', () => {
    const d = doc('musteri-sikayet-yaniti.upm');
    const r = fill(d, { sirket: 'Acme {{hack}}', siparis_no: 'TR-123' });
    expect(codes(r.diagnostics)).toEqual(['W_SENSITIVE_NOT_EMBEDDED']);
    const text = serialize(r.document);
    expect(text).not.toContain('TR-123');
    expect(text).toContain('Acme \\{{hack}} müşteri');
    expect(Object.keys(r.document.meta.variables!)).toEqual(['sikayet', 'ton', 'siparis_no']);
    const reparsed = check(text);
    expect(reparsed.ok).toBe(true);
    const out = render(reparsed.document!, { sikayet: 'x' });
    expect(content(out.steps[0]!.sections, 'role')).toContain('Acme {{hack}} müşteri');
  });

  it('removes the variables block when everything is filled', () => {
    const d = parse(upm('variables:\n  a: { type: string }', '\n## @goal\n{{a}}\n')).document!;
    const r = fill(d, { a: 'done' });
    expect(r.document.meta.variables).toBeUndefined();
    expect(check(serialize(r.document)).diagnostics).toEqual([]);
  });
});
