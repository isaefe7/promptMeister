import { describe, expect, it } from 'vitest';
import { compile } from './syntaprompt/compiler/index';
import { EMPTY_LAB_DRAFT, type LabDraft } from './prompt-lab';
import {
  analyzePaste,
  constraintLine,
  draftToModule,
  draftVariables,
  irToDraft,
  isEmptyDraft,
  locate,
  missingValues,
  moduleToUpm,
  parseConstraintLine,
  presentParts,
  sanitizeDraft,
  simulate,
  storableValues,
} from './lab-compiler';

const TEXT = 'Sen deneyimli bir editörsün.\n{{metin}} metnini sadeleştir\nve düzelt. Hedef okur lise öğrencisi. Anlamı değiştirme.';

describe('pasted prompts', () => {
  it('splits plain text into parts and finds each sentence in the original', () => {
    const a = analyzePaste(TEXT);
    expect(a).toMatchObject({ mode: 'text', ok: true });
    const spans = a.highlights.map((h) => [TEXT.slice(h.start, h.end), h.part]);
    expect(spans).toContainEqual(['Sen deneyimli bir editörsün.', 'role']);
    expect(spans).toContainEqual(['{{metin}} metnini sadeleştir\nve düzelt.', 'goal']);
    expect(presentParts(a.ir!)).toMatchObject({ role: true, goal: true, constraints: true, output: false });
  });
  it('reads .upm and reports invalid files', () => {
    expect(analyzePaste('---\nupm: "0.1"\nid: ornek-modul\nname: X\n---\n## @goal\nG\n')).toMatchObject({ mode: 'upm', ok: true });
    const bad = analyzePaste('---\nupm: "0.1"\nid: x\nname: X\n---\n## @role\nR\n');
    expect(bad.ok).toBe(false);
    expect(bad.diagnostics.map((d) => d.code)).toContain('E_NO_GOAL');
    expect(analyzePaste(' ').mode).toBe('empty');
    expect(locate('abc', [{ text: 'zzz', target: 'goal', confidence: 1 }])).toEqual([]);
  });
});

describe('form bridge', () => {
  it('moves a parsed prompt into the form without losing negations', () => {
    const d = irToDraft(analyzePaste('You are an editor. Summarise {{text}}. Do not use jargon. If possible, add a title. Reply as a bulleted list.').ir!);
    expect(d.role).toMatch(/editor/);
    expect(d.instructions).toMatch(/Summarise \{\{text\}\}/);
    expect(d.constraints.split('\n')).toEqual(expect.arrayContaining(['MUST NOT: Use jargon.', 'SHOULD: If possible, add a title.']));
    expect(d.outputFormat).toMatch(/bulleted list/);
  });
  it('round-trips constraint levels', () => {
    for (const c of [{ level: 'MUST', text: 'a' }, { level: 'MUST NOT', text: 'b' }, { level: 'SHOULD', text: 'c' }] as const) {
      expect(parseConstraintLine(constraintLine(c))).toEqual(c);
    }
  });
  it('compiles a form draft for a target model', () => {
    const draft: LabDraft = {
      ...EMPTY_LAB_DRAFT,
      title: 'Haftalık özet',
      role: 'Deneyimli bir editörsün.',
      context: 'Okur yöneticiler.',
      instructions: 'Ana sorunu bul.\nÇözümleri özetle.',
      constraints: '120 kelimeyi geçme.\nMUST NOT: Uydurma rakam',
      outputFormat: 'İki başlık.',
      exitPath: 'Bilgi yoksa belirt.',
      input: '<metin>\n{{metin}}\n</metin>',
      examples: [{ input: 'x', output: 'y' }, { input: '', output: '' }],
    };
    const ir = draftToModule(draft, 'tr', 'Prompt');
    expect(ir.meta).toMatchObject({ id: 'haftalik-ozet', name: 'Haftalık özet', lang: 'tr' });
    expect(Object.keys(ir.variables)).toEqual(['metin']);
    expect(ir.shared.goal).toBe('1. Ana sorunu bul.\n2. Çözümleri özetle.');
    expect(ir.shared.constraints.map((c) => c.level)).toEqual(['MUST', 'MUST NOT', 'MUST']);
    expect(ir.shared.examples).toHaveLength(1);
    const c = compile(ir, 'claude', { inputs: { metin: 'Rapor metni' } });
    expect(c.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
    expect(c.text).toContain('Rapor metni');
    expect(c.text).toContain('<constraints>');
    expect(moduleToUpm(ir)).toMatch(/^---[\s\S]*## @goal/);
  });
  it('keeps variables the compiler cannot fill as written', () => {
    expect(draftVariables('{{metin}} {{değişken}}')).toEqual({ usable: ['metin'], unusable: ['değişken'] });
  });
});

describe('values and saved drafts', () => {
  const vars = { kod: { type: 'text' as const }, anahtar: { type: 'string' as const, sensitive: true, required: false } };
  it('lists missing values and never stores sensitive ones', () => {
    expect(missingValues(vars, {})).toEqual(['kod']);
    expect(storableValues(vars, { kod: 'x', anahtar: 'gizli', baska: 'y' })).toEqual({ kod: 'x' });
  });
  it('reduces untrusted saved data to the draft shape', () => {
    const d = sanitizeDraft({ role: 'R', context: 5, examples: [{ input: 'a', output: 1 }, null], evil: '<script>' });
    expect(d).toEqual({ ...EMPTY_LAB_DRAFT, role: 'R', examples: [{ input: 'a', output: '' }] });
    expect(isEmptyDraft(EMPTY_LAB_DRAFT)).toBe(true);
    expect(isEmptyDraft(d)).toBe(false);
  });
});

describe('budget', () => {
  it('computes context share, the recommended level and cost', () => {
    const b = simulate({ promptTokens: 30_000, outputTokens: 2_000, requestsPerDay: 100, contextWindow: 128_000, priceIn: 3, priceOut: 15 });
    expect(b.share).toBeCloseTo(0.25);
    expect(b.recommended).toBe('balanced');
    expect(b.perRequest).toBeCloseTo(0.12);
    expect(b.per30Days).toBeCloseTo(360);
    expect(simulate({ promptTokens: 200_000, outputTokens: 0, requestsPerDay: 1, contextWindow: 128_000 })).toMatchObject({ fits: false, recommended: 'aggressive' });
  });
});
