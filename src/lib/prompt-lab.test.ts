import { describe, expect, it } from 'vitest';
import type { PromptSectionLabels } from './prompt';
import {
  EMPTY_LAB_DRAFT,
  assembleLabPrompt,
  estimateTokens,
  evaluateLabDraft,
  exportLabMarkdown,
  hasBrokenVariableBraces,
  hasDelimiters,
  splitLines,
  toDownloadFilename,
  type LabDraft,
} from './prompt-lab';

const LABELS: PromptSectionLabels = {
  role: 'Rol',
  context: 'Bağlam',
  task: 'Görev',
  examples: 'Örnekler',
  exampleInput: 'Örnek girdi',
  exampleOutput: 'Örnek çıktı',
  constraints: 'Kısıtlar',
  outputFormat: 'Çıktı formatı',
  exitPath: 'Bilgi yoksa',
  input: 'Girdi',
};

describe('splitLines', () => {
  it('strips leading bullets and numbering and drops blank lines', () => {
    expect(splitLines('1. İlk adım\n- İkinci adım\n\n* Üçüncü adım')).toEqual([
      'İlk adım',
      'İkinci adım',
      'Üçüncü adım',
    ]);
  });
});

describe('assembleLabPrompt', () => {
  it('includes only populated sections in fixed anatomical order', () => {
    const draft: LabDraft = {
      ...EMPTY_LAB_DRAFT,
      role: 'Deneyimli bir editörsün.',
      instructions: 'Metni özetle.\nAna iddiayı çıkar.',
      outputFormat: 'Üç maddelik liste.',
    };
    expect(assembleLabPrompt(draft, LABELS)).toBe(
      '## Rol\nDeneyimli bir editörsün.\n\n## Görev\n1. Metni özetle.\n2. Ana iddiayı çıkar.\n\n## Çıktı formatı\nÜç maddelik liste.',
    );
  });

  it('exports Markdown with an optional heading and safe Turkish filename', () => {
    const draft: LabDraft = {
      ...EMPTY_LAB_DRAFT,
      title: 'Toplantı Özeti Şablonu!',
      instructions: 'Kararları listele.',
    };
    expect(exportLabMarkdown(draft, LABELS)).toBe('# Toplantı Özeti Şablonu!\n\n## Görev\n1. Kararları listele.\n');
    expect(toDownloadFilename(draft.title)).toBe('toplanti-ozeti-sablonu.md');
  });
});

describe('delimiters, braces and token estimates', () => {
  it('recognises XML tags, triple quotes and code fences as delimiters', () => {
    expect(hasDelimiters('<metin>\n{{girdi}}\n</metin>')).toBe(true);
    expect(hasDelimiters('"""\n{{girdi}}\n"""')).toBe(true);
    expect(hasDelimiters('{{girdi}}')).toBe(false);
  });

  it('flags broken variable braces without flagging valid {{variables}} or JSON objects', () => {
    expect(hasBrokenVariableBraces('Merhaba {{ad}} ve {"a": 1}')).toBe(false);
    expect(hasBrokenVariableBraces('Merhaba {{ad}')).toBe(true);
    expect(hasBrokenVariableBraces('Merhaba {ad}}')).toBe(true);
  });

  it('returns 0 tokens for empty text and a positive integer otherwise', () => {
    expect(estimateTokens('   ')).toBe(0);
    expect(estimateTokens('Kısa bir Türkçe cümle.')).toBeGreaterThan(3);
  });
});

describe('evaluateLabDraft', () => {
  it('passes all core checks on a well-structured draft', () => {
    const draft: LabDraft = {
      title: 'Belge Özeti',
      role: 'Araştırma asistanısın.',
      context: 'Ekip raporu okuyacak.',
      instructions: 'Belgeyi üç maddede özetle.',
      examples: [],
      constraints: 'En fazla 90 kelime yaz.',
      outputFormat: 'Madde işaretli liste.',
      exitPath: 'Belge boşsa belirt.',
      input: '<belge>\n{{belge}}\n</belge>',
    };
    const result = evaluateLabDraft(draft, LABELS, 'tr');
    expect(result.variables).toEqual(['belge']);
    expect(result.checks.every((check) => check.status === 'pass')).toBe(true);
  });

  it('warns on missing delimiters, negative-only constraints and e-mail/key patterns', () => {
    const draft: LabDraft = {
      ...EMPTY_LAB_DRAFT,
      instructions: 'Bu mesajı özetle.',
      constraints: 'Uzun yazma.\nJargon kullanma.',
      input: 'İletişim: ornek@firma.com {{mesaj}',
    };
    const result = evaluateLabDraft(draft, LABELS, 'tr');
    const byId = Object.fromEntries(result.checks.map((item) => [item.id, item.status]));
    expect(byId.inputDelimiters).toBe('warn');
    expect(byId.positiveConstraints).toBe('tip');
    expect(byId.brokenBraces).toBe('warn');
    expect(byId.sensitivePattern).toBe('warn');
  });
});
