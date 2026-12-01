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
});

describe('tokenize', () => {
  it('splits on non-letter characters and drops empties', () => {
    expect(tokenize('  Rol, bağlam & ÖRNEK  ')).toEqual(['rol', 'baglam', 'ornek']);
    expect(tokenize('   ')).toEqual([]);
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

  it('treats an empty query as a match', () => {
    expect(matchesQuery('x', '   ')).toBe(true);
    expect(matchesQuery('x', '')).toBe(true);
  });
});
