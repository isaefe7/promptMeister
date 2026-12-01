/**
 * Prompt Kütüphanesi tag axes (CLAUDE.md: teknik · kullanım alanı · seviye).
 * IDs are ASCII slugs used in data files and URL query parameters;
 * the Turkish labels live in src/i18n/tr/common.ts.
 */

export const TECHNIQUES = [
  'rol-ve-baglam',
  'az-ornekli',
  'yapilandirilmis-cikti',
  'dusunce-zinciri',
  'kaynaga-dayandirma',
  'oz-degerlendirme',
  'gorev-ayristirma',
  'prompt-injection-savunmasi',
  'uslup-uyarlama',
  'kisitlar-ve-cikis-yolu',
] as const;

export type Technique = (typeof TECHNIQUES)[number];

export const USE_CASES = [
  'egitim',
  'musteri-destegi',
  'pazarlama',
  'veri-analizi',
  'kod',
  'arastirma',
  'is-ve-operasyon',
  'yaratici-yazarlik',
] as const;

export type UseCase = (typeof USE_CASES)[number];

export const LEVELS = ['baslangic', 'orta', 'ileri'] as const;

export type Level = (typeof LEVELS)[number];

export const LEVEL_ORDER: Record<Level, number> = {
  baslangic: 0,
  orta: 1,
  ileri: 2,
};
