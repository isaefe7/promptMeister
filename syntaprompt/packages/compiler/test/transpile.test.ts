import { readFileSync } from 'node:fs';
import { parse, toIR } from '@syntaprompt/core';
import { describe, expect, it } from 'vitest';
import { compile, listProfiles, parsePrompt, registerProfile, getProfile, type CompiledPrompt } from '../src/index.js';

const example = (name: string) => readFileSync(new URL(`../../../examples/${name}.upm`, import.meta.url), 'utf8');
const KOD = example('kod-inceleme');
const MUSTERI = example('musteri-sikayet-yaniti');
const ARASTIRMA = example('arastirma-raporu');
const show = (c: CompiledPrompt) => c.messages.map((m) => `[${m.role}]\n${m.content}`).join('\n\n----\n\n') + '\n';

describe('golden outputs', () => {
  for (const p of listProfiles()) {
    it(`${p.id}: kod-inceleme`, async () => {
      await expect(show(compile(KOD, p.id, { inputs: { kod: 'eval(input())' } }))).toMatchFileSnapshot(`golden/${p.id}.kod-inceleme.txt`);
    });
  }
  for (const id of ['claude', 'gpt', 'generic']) {
    it(`${id}: arastirma-raporu workflow`, async () => {
      await expect(show(compile(ARASTIRMA, id, { inputs: { konu: 'İklim', veri: 'Ham veri' } }))).toMatchFileSnapshot(`golden/${id}.arastirma-raporu.txt`);
    });
  }
  it('gpt: destek-talebi workflow with router and critic', async () => {
    await expect(show(compile(example('destek-talebi'), 'gpt', { inputs: { talep: 'Uygulama açılmıyor.', urun: 'Notik' } }))).toMatchFileSnapshot(
      'golden/gpt.destek-talebi.txt',
    );
  });
  it('claude: raw prompt parsed and compiled end to end', async () => {
    const raw = readFileSync(new URL('./fixtures/tr-email.txt', import.meta.url), 'utf8');
    await expect(show(compile(parsePrompt(raw).ir, 'claude'))).toMatchFileSnapshot('golden/claude.tr-email.txt');
  });
});

describe('no content is lost', () => {
  const ir = toIR(parse(KOD).document!);
  for (const p of listProfiles()) {
    it(p.id, () => {
      const text = compile(ir, p.id).text;
      for (const piece of [ir.shared.role!, ir.shared.goal!, ...ir.shared.constraints.map((c) => c.text), ir.shared.examples[0]!.input, ir.shared.output!.spec!]) {
        expect(text).toContain(piece);
      }
      expect(text).not.toContain('fonksiyon bazında'); // @notes are for humans only
    });
  }
});

describe('message layout', () => {
  it('puts the role in the system message where the profile says so', () => {
    expect(compile(KOD, 'claude').messages.map((m) => m.role)).toEqual(['system', 'user']);
    expect(compile(KOD, 'claude').messages[0]!.content).toBe('OWASP Top 10 konusunda uzman uygulama güvenliği mühendisi.');
    expect(compile(KOD, 'gpt').messages[0]!.content).toContain('## Constraints');
    expect(compile(KOD, 'deepseek-reasoner').messages.map((m) => m.role)).toEqual(['user']);
    expect(compile(KOD, 'generic').messages.map((m) => m.role)).toEqual(['user']);
    expect(compile(KOD, 'generic').text.startsWith('## Role\n')).toBe(true);
  });

  it('places long context before the task, and repeats the task for sandwich targets', () => {
    const long = 'x'.repeat(5000);
    const c = compile(KOD, 'claude', { inputs: { kod: long } }).messages[1]!.content;
    expect(c.indexOf('<context>')).toBeLessThan(c.indexOf('<task>'));
    const g = compile(KOD, 'gpt', { inputs: { kod: long } }).messages[1]!.content;
    expect(g.match(/## Task/g)).toHaveLength(2);
    expect(g.indexOf('## Task')).toBeLessThan(g.indexOf('## Context'));
    const short = compile(KOD, 'claude', { inputs: { kod: 'x' } }).messages[1]!.content;
    expect(short.indexOf('<task>')).toBeLessThan(short.indexOf('<context>'));
  });
});

describe('variables', () => {
  it('keeps placeholders without inputs and fills them with inputs', () => {
    const tpl = compile(MUSTERI, 'generic');
    expect(tpl.text).toContain('{{sikayet}}');
    expect(tpl.diagnostics).toEqual([]);
    const done = compile(MUSTERI, 'generic', { inputs: { sikayet: 'Kargo gecikti', sirket: 'Acme' } });
    expect(done.text).toContain('Kargo gecikti');
    expect(done.text).toContain('Ton resmi olsun');
    expect(done.text).not.toContain('{{');
  });

  it('capitalizes a value that opens a field', () => {
    const r = parsePrompt('Sen bir SEO uzmanısın. [ürün] için 3 başlık öner.');
    expect(compile(r.ir, 'generic', { inputs: { urun: 'kahve makinesi' } }).text).toContain('Kahve makinesi için 3 başlık öner.');
    expect(compile(r.ir, 'generic').text).toContain('{{urun}} için');
  });

  it('reports missing values', () => {
    expect(compile(MUSTERI, 'claude', { inputs: {} }).diagnostics.map((d) => d.code)).toEqual(['E_MISSING_VARIABLE']);
  });
});

describe('reasoning and hints', () => {
  it('adds a trigger only where it helps', () => {
    expect(compile(MUSTERI, 'generic', { reasoning: true }).text).toMatch(/Think step by step before answering, then give the final answer\.$/);
    const native = compile(MUSTERI, 'deepseek-reasoner', { reasoning: true });
    expect(native.text).not.toContain('step by step');
    expect(native.warnings[0]).toContain('reasons on its own');
    const json = compile(KOD, 'claude', { reasoning: true });
    expect(json.text).not.toContain('<thinking>');
    expect(json.warnings[0]).toContain('machine-readable');
  });

  it('adds a language hint for non-English modules only', () => {
    expect(compile(MUSTERI, 'claude').text).toContain('Respond in Turkish.');
    expect(compile(MUSTERI, 'claude', { languageHint: false }).text).not.toContain('Respond in');
    const en = parsePrompt('Write a haiku about autumn.');
    expect(compile(en.ir, 'claude').text).not.toContain('Respond in');
  });

  it('warns about few-shot examples for reasoning models', () => {
    expect(compile(KOD, 'deepseek-reasoner').warnings.some((w) => w.includes('Few-shot'))).toBe(true);
    expect(compile(KOD, 'claude').warnings).toEqual([]);
  });
});

describe('workflows', () => {
  it('compiles each step and one combined prompt', () => {
    const c = compile(ARASTIRMA, 'claude', { inputs: { konu: 'K', veri: 'V' } });
    expect(c.steps.map((s) => s.id)).toEqual(['analiz', 'taslak', 'denetim', 'final']);
    expect(c.steps[1]!.text).toContain('{{steps.analiz.output}}');
    expect(c.text).toContain('[result of step 1 (analiz)]');
    expect(c.text).toContain('Show only the result of step 4 (final).');
    expect(c.text.trimEnd().endsWith('Respond in Turkish.')).toBe(true);
  });

  it('fills step outputs when given', () => {
    const c = compile(ARASTIRMA, 'gpt', { inputs: { konu: 'K', veri: 'V' }, stepOutputs: { analiz: 'BULGULAR' } });
    expect(c.steps[1]!.text).toContain('BULGULAR');
  });
});

describe('profiles', () => {
  it('accepts .upm text, documents and IR', () => {
    const a = compile(KOD, 'qwen').text;
    expect(compile(parse(KOD).document!, 'qwen').text).toBe(a);
    expect(compile(toIR(parse(KOD).document!), 'qwen').text).toBe(a);
  });

  it('supports new models as data', () => {
    registerProfile({ ...getProfile('claude'), id: 'future-model', name: 'Future', labels: { ...getProfile('claude').labels, goal: 'objective' } });
    expect(compile(KOD, 'future-model').text).toContain('<objective>');
    expect(() => compile(KOD, 'nope')).toThrow(/Unknown target "nope"/);
  });
});
