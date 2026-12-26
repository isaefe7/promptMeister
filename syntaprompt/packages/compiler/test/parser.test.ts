import { readFileSync } from 'node:fs';
import { check, resolveIR } from '@syntaprompt/core';
import { describe, expect, it } from 'vitest';
import { detectLang, fold, parsePrompt, splitSentences } from '../src/index.js';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}.txt`, import.meta.url), 'utf8');

describe('fixtures', () => {
  it('tr-email: role, goal, leveled constraints, output, typed variables', () => {
    const r = parsePrompt(fixture('tr-email'));
    const b = r.ir.shared;
    expect(r.lang).toBe('tr');
    expect(r.diagnostics).toEqual([]);
    expect(b.role).toBe('Sen deneyimli bir müşteri hizmetleri uzmanısın.');
    expect(b.goal).toBe('Aşağıdaki müşteri şikayetine nazik bir e-posta yanıtı yazar mısın?');
    expect(b.constraints).toEqual([
      { level: 'MUST', text: 'Yanıt en fazla 150 kelime olsun.' },
      { level: 'MUST', text: 'Asla iade sözü verme.' },
      { level: 'SHOULD', text: 'Mümkünse müşterinin adını kullan.' },
    ]);
    expect(b.output?.text).toBe('Cevabı konu satırı ve gövde şeklinde ver.');
    expect(b.context).toContain('{{sirket_adi}} online ayakkabı');
    expect(r.ir.variables).toEqual({
      sirket_adi: { type: 'string', description: 'ŞİRKET ADI' },
      sikayet_metni: { type: 'text', description: 'şikayet metni' },
    });
    expect(r.units.filter((u) => u.target === 'dropped').map((u) => u.text)).toEqual(['Merhaba,', 'Şimdiden teşekkürler!']);
    expect(r.confidence).toBeGreaterThan(0.75);
  });

  it('en-review: code block stays verbatim, leading modals become levels, a rules label ends at its list', () => {
    const r = parsePrompt(fixture('en-review'));
    const b = r.ir.shared;
    expect(r.lang).toBe('en');
    expect(r.diagnostics).toEqual([]);
    expect(b.role).toMatch(/^You are a senior backend engineer/);
    expect(b.goal).toBe('I want you to review the following Python function for bugs and security issues.');
    expect(b.context).toMatch(/^```python\n[\s\S]+\n```$/);
    expect(b.constraints).toContainEqual({ level: 'MUST NOT', text: 'Suggest style changes' });
    // Two parts of one rule stay one constraint (same as "keep it short, under 60 words").
    expect(b.constraints).toContainEqual({ level: 'MUST', text: 'Keep it short, no more than 10 bullet points.' });
    expect(b.constraints).toHaveLength(4);
    expect(b.output).toEqual({ text: 'Return the result as JSON with fields "line", "severity", "fix".', format: 'json' });
  });

  it('tr-workflow: steps chain their outputs; the overall goal becomes shared context', () => {
    const r = parsePrompt(fixture('tr-workflow'));
    expect(r.diagnostics).toEqual([]);
    expect(r.ir.steps.map((s) => [s.id, s.needs])).toEqual([
      ['adim-1', []],
      ['adim-2', ['adim-1']],
      ['adim-3', ['adim-2']],
      ['adim-4', ['adim-3']],
    ]);
    expect(r.ir.shared.goal).toBeUndefined();
    expect(r.ir.shared.context).toContain('pazar araştırması');
    expect(r.ir.steps[0]!.context).toBe('Veri:\n{{veri}}');
    expect(r.ir.steps[1]!.context).toBe('Önceki adımın çıktısı:\n{{steps.adim-1.output}}');
    expect(r.ir.steps[1]!.constraints).toEqual([{ level: 'MUST', text: 'Rapor resmi bir dilde olmalı.' }]);
    expect(r.ir.steps[3]!.goal).toBe('Final raporu markdown formatında yaz.');
    expect(resolveIR(r.ir).every((s) => s.goal)).toBe(true);
    expect(r.ir.variables.veri?.type).toBe('text');
  });

  it('always produces a valid .upm', () => {
    for (const f of ['tr-email', 'en-review', 'tr-workflow']) expect(check(parsePrompt(fixture(f)).upm).ok).toBe(true);
  });
});

describe('labels and regions', () => {
  it('reads labeled sections; a context label spans data until an instruction paragraph', () => {
    const r = parsePrompt('Görev: Aşağıdaki metni özetle.\n\nMetin:\nBirinci paragraf.\n\nİkinci paragraf.\n\nÖzet en fazla 3 cümle olsun.');
    expect(r.ir.shared.goal).toBe('Aşağıdaki metni özetle.');
    expect(r.goalSource).toBe('label');
    expect(r.ir.shared.context).toBe('Metin:\nBirinci paragraf.\n\nİkinci paragraf.');
    expect(r.ir.shared.constraints).toEqual([{ level: 'MUST', text: 'Özet en fazla 3 cümle olsun.' }]);
  });

  it('reads markdown headings and bold labels', () => {
    const r = parsePrompt('## Role\nA patient math tutor.\n\n**Task:** Explain fractions to a 10 year old.\n\n## Output format\nShort paragraphs.');
    expect(r.ir.shared.role).toBe('A patient math tutor.');
    expect(r.ir.shared.goal).toBe('Explain fractions to a 10 year old.');
    expect(r.ir.shared.output?.text).toBe('Short paragraphs.');
  });

  it('extracts example pairs', () => {
    const r = parsePrompt('Ürün yorumlarını olumlu veya olumsuz diye sınıflandır.\n\nGirdi: Harika ürün!\nÇıktı: olumlu\n\nGirdi: Kırık geldi.\nÇıktı: olumsuz');
    expect(r.ir.shared.examples).toEqual([
      { input: 'Harika ürün!', output: 'olumlu' },
      { input: 'Kırık geldi.', output: 'olumsuz' },
    ]);
    expect(r.diagnostics).toEqual([]);
  });

  it('turns a list announced by "...kurallara uy:" into constraints', () => {
    const r = parsePrompt('Bir slogan öner. Şu kurallara uy:\n- Kısa\n- Akılda kalıcı');
    expect(r.ir.shared.constraints.map((c) => c.text)).toEqual(['Kısa', 'Akılda kalıcı']);
  });
});

describe('goal detection', () => {
  it('promotes a task said with a modal', () => {
    expect(parsePrompt('Bu metni özetlemelisin. Metin: [metin]').ir.shared.goal).toBe('Bu metni özetlemelisin.');
    const en = parsePrompt('You must write a haiku about the sea.');
    expect(en.ir.shared.goal).toBe('Write a haiku about the sea.');
    expect(en.goalSource).toBe('promoted');
  });

  it('falls back to the first context sentence, then to a generic goal', () => {
    const r = parsePrompt('Kahve dükkanım için slogan fikirleri');
    expect(r.ir.shared.goal).toBe('Kahve dükkanım için slogan fikirleri');
    expect(r.goalSource).toBe('fallback');
    const g = parsePrompt('```\nsome data\n```');
    expect(g.goalSource).toBe('generic');
    expect(g.diagnostics).toEqual([]);
  });

  it('does not mistake a request question for a role', () => {
    const r = parsePrompt('Bir rapor yazar mısın?');
    expect(r.ir.shared.role).toBeUndefined();
    expect(r.ir.shared.goal).toBe('Bir rapor yazar mısın?');
  });

  it('strips politeness words', () => {
    expect(parsePrompt('Lütfen bir şiir yaz.').ir.shared.goal).toBe('Bir şiir yaz.');
    expect(parsePrompt('Please summarize this article.').ir.shared.goal).toBe('Summarize this article.');
  });
});

describe('variables', () => {
  it('converts placeholders but leaves checkboxes, citations and links alone', () => {
    const r = parsePrompt('[ürün adı] için bir tanıtım yazısı yaz. [x] tamam [1] [link](https://a.b) {{müşteri adı}} {{ton}}');
    expect(r.variables.map((v) => v.name)).toEqual(['urun_adi', 'musteri_adi', 'ton']);
    expect(r.upm).toContain('[x] tamam [1] [link](https://a.b)');
    expect(r.diagnostics).toEqual([]);
  });

  it('declares variables used inside code fences', () => {
    const r = parsePrompt('Review this code:\n```\n{{code}}\n```');
    expect(Object.keys(r.ir.variables)).toEqual(['code']);
    expect(r.diagnostics).toEqual([]);
  });
});

describe('text helpers', () => {
  it('folds Turkish letters without changing length', () => {
    expect(fold('İSTANBUL ışık ÇĞÖŞÜ')).toBe('istanbul isik cgosu');
    expect(fold('İıIi').length).toBe(4);
  });
  it('splits sentences around abbreviations', () => {
    expect(splitSentences('Örn. kahve vb. ürünler. İkinci cümle! Üçüncü?')).toEqual(['Örn. kahve vb. ürünler.', 'İkinci cümle!', 'Üçüncü?']);
  });
  it('detects language', () => {
    expect(detectLang('Bu metni kısaca özetle ve önemli noktaları listele')).toBe('tr');
    expect(detectLang('Summarize this text and list the key points')).toBe('en');
  });
});

describe('regressions found by the eval harness', () => {
  it('capitalizes English "i" as I, Turkish "i" as İ', async () => {
    const { capitalize } = await import('../src/text.js');
    expect(capitalize('include it')).toBe('Include it');
    expect(capitalize('işte böyle')).toBe('İşte böyle');
    const r = parsePrompt("Summarize the notes. Don't include anything that isn't an action item.");
    expect(r.ir.shared.constraints).toContainEqual({ level: 'MUST NOT', text: "Include anything that isn't an action item." });
  });

  it('splits lower-case sentences and finds the task in "i need this … rewritten"', () => {
    const r = parsePrompt('ok so i need this message rewritten so it sounds professional. keep it short, under 60 words. don\'t add any new promises.\n\nmessage: "hey guys, we\'re gonna be late lol"');
    expect(r.ir.shared.goal).toBe('Ok so i need this message rewritten so it sounds professional.');
    expect(r.ir.shared.context).toBe('message:\n"hey guys, we\'re gonna be late lol"');
    expect(r.ir.shared.constraints.map((c) => c.level)).toEqual(['MUST', 'MUST NOT']);
  });

  it('treats a Turkish third-person wish as a constraint', () => {
    const r = parsePrompt('Şikayete bir yanıt yaz. İlk satır "Konu:" ile başlasın.');
    expect(r.ir.shared.constraints).toEqual([{ level: 'MUST', text: 'İlk satır "Konu:" ile başlasın.' }]);
  });

  it('ends a data section at a closing thank-you', () => {
    const r = parsePrompt('Şikayete yanıt yaz.\n\nŞikayet:\nÜrün gelmedi.\n\nTeşekkürler!');
    expect(r.ir.shared.context).toBe('Şikayet:\nÜrün gelmedi.');
  });
});

describe('clauses inside one sentence', () => {
  const units = (t: string) => parsePrompt(t).units.map((u) => [u.target, u.level ?? '', u.text]);
  it('splits a trailing Turkish rule, format or style off the task', () => {
    expect(units('Bana yapay zekâ hakkında bir blog yazısı yaz, çok uzun olmasın.')).toEqual([
      ['goal', '', 'Bana yapay zekâ hakkında bir blog yazısı yaz.'],
      ['constraints', 'MUST', 'Çok uzun olmasın.'],
    ]);
    expect(units('Bu metni özetle, maddeler halinde ver.').map((u) => u[0])).toEqual(['goal', 'output']);
    expect(units('Bir pazarlama e-postası yaz, samimi bir dil kullan ve emoji kullanma.')).toEqual([
      ['goal', '', 'Bir pazarlama e-postası yaz.'],
      ['constraints', 'MUST', 'Samimi bir dil kullan.'],
      ['constraints', 'MUST', 'Emoji kullanma.'],
    ]);
  });
  it('keeps the task when the rest of the sentence is rules', () => {
    const r = parsePrompt('Hedef kitle öğrenciler. Bir sunum taslağı hazırla, 5 slayt olsun, her slaytta en fazla 3 madde.');
    expect(r.ir.shared.goal).toBe('Bir sunum taslağı hazırla.');
    expect(r.ir.shared.context).toBe('Hedef kitle öğrenciler.');
    expect(r.ir.shared.constraints).toEqual([{ level: 'MUST', text: '5 slayt olsun, her slaytta en fazla 3 madde.' }]);
  });
  it('splits English trailing requirements and "and avoid …"', () => {
    expect(units('Explain recursion to a beginner, use a simple analogy.').map((u) => u[0])).toEqual(['goal', 'constraints']);
    expect(units('Write a product description for {{product}}, keep it under 80 words and avoid jargon.').map((u) => u[0])).toEqual([
      'goal',
      'constraints',
      'constraints',
    ]);
    expect(units('Use the attached data to build a chart.').map((u) => u[0])).toEqual(['goal']);
  });
  it('leaves lists, steps and coordinated nouns alone', () => {
    expect(units('Yanıtı JSON formatında döndür, alanlar: ad, yaş.')).toHaveLength(1);
    expect(units('Read the article, then summarize it in three bullets.')).toHaveLength(1);
    expect(units('Cevabı konu satırı ve gövde şeklinde ver.')).toHaveLength(1);
    expect(units('Aşağıdaki veriyi analiz et ve en çok ve en az satan ürünü bul.')).toHaveLength(1);
  });

  it('drops "lütfen" without leaving a space before the period', () => {
    const texts = units('Bunu özetle ama çok uzun olmasın lütfen, 3 madde halinde yaz.').map((u) => u[2]);
    expect(texts).toContain('Çok uzun olmasın, 3 madde halinde yaz.');
    expect(units('Çok uzun olmasın lütfen.').map((u) => u[2])).toEqual(['Çok uzun olmasın.']);
    expect(units('Slogan lazım :) Samimi olsun.').map((u) => u[2]).join(' ')).toContain(':)');
  });
});

