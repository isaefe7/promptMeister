import { describe, expect, it } from 'vitest';
import { matchesQuery, normalizeForSearch, tokenize } from './search';

describe('normalizeForSearch', () => {
  it('lowercases with the Turkish locale (İ → i, I → ı → i)', () => {
    expect(normalizeForSearch('İSTANBUL')).toBe('istanbul');
    expect(normalizeForSearch('ISPARTA')).toBe('isparta');
  });

  it('folds Turkish letters and collapses whitespace', () => {
    expect(normalizeForSearch('  Düşünce   Zinciri ')).toBe('dusunce zinciri');
    expect(normalizeForSearch('ÇĞÖŞÜ çğöşü ıİ')).toBe('cgosu cgosu ii');
  });

  it('strips other combining marks', () => {
    expect(normalizeForSearch('kâğıt Rôle')).toBe('kagit role');
  });

  it('lowercases with the English locale and still folds Turkish letters', () => {
    expect(normalizeForSearch('  Chain-of-Thought   PROMPT ', 'en-GB')).toBe('chain-of-thought prompt');
    expect(normalizeForSearch('Café Naïve', 'en-GB')).toBe('cafe naive');
    expect(normalizeForSearch('ÇĞÖŞÜ çğöşü ıİ', 'en-GB')).toBe('cgosu cgosu ii');
  });

  it('gives the same result in every locale, so build-time and browser text agree', () => {
    for (const text of ['İSTANBUL', 'ISPARTA', 'Işık', 'Düşünce Zinciri', 'Few-shot EXAMPLES']) {
      expect(normalizeForSearch(text, 'en-GB')).toBe(normalizeForSearch(text, 'tr-TR'));
    }
  });
});

describe('tokenize', () => {
  it('splits on non-letter characters and drops empties', () => {
    expect(tokenize('  Rol, bağlam & ÖRNEK  ')).toEqual(['rol', 'baglam', 'ornek']);
    expect(tokenize('   ')).toEqual([]);
  });

  it('tokenizes English queries', () => {
    expect(tokenize('Role, CONTEXT & few-shot', 'en-GB')).toEqual(['role', 'context', 'few', 'shot']);
  });
});

describe('matchesQuery', () => {
  it('matches every token case- and diacritic-insensitively', () => {
    expect(matchesQuery('Öğrenci seviyesine göre anlatım', 'ogrenci ANLATIM')).toBe(true);
    expect(matchesQuery('dış kaynak', 'DIŞ')).toBe(true);
    expect(matchesQuery('ışık hızı', 'ISIK')).toBe(true);
  });

  it('requires all tokens', () => {
    expect(matchesQuery('Kod incelemesi', 'kod json')).toBe(false);
  });

  it('matches English text and Turkish words on English pages', () => {
    expect(matchesQuery('Explain a concept to a student', 'STUDENT concept', 'en-GB')).toBe(true);
    expect(matchesQuery('Structured output for JSON', 'json OUTPUT', 'en-GB')).toBe(true);
    expect(matchesQuery('Code review checklist', 'review json', 'en-GB')).toBe(false);
    expect(matchesQuery('İnceleme listesi', 'INCELEME', 'en-GB')).toBe(true);
    expect(matchesQuery('ışık hızı', 'ISIK', 'en-GB')).toBe(true);
  });

  it('treats an empty query as a match', () => {
    expect(matchesQuery('x', '   ')).toBe(true);
    expect(matchesQuery('x', '')).toBe(true);
  });
});
