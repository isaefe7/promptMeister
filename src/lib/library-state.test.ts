import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LIBRARY_STATE,
  filterAndSort,
  formatCount,
  parseLibraryState,
  serializeLibraryState,
  type LibraryItem,
} from './library-state';

const allowed = {
  techniques: ['rol-ve-baglam', 'az-ornekli'],
  useCases: ['egitim', 'kod'],
  levels: ['baslangic', 'orta', 'ileri'],
};

describe('parseLibraryState', () => {
  it('reads known values', () => {
    const state = parseLibraryState(
      new URLSearchParams('q=öğren&teknik=az-ornekli&alan=kod&seviye=orta&sira=title'),
      allowed,
    );
    expect(state).toEqual({
      q: 'öğren',
      technique: 'az-ornekli',
      useCase: 'kod',
      level: 'orta',
      tested: false,
      sort: 'title',
    });
  });

  it('ignores unknown or hostile values', () => {
    const state = parseLibraryState(
      new URLSearchParams('teknik=<script>alert(1)</script>&seviye=xyz&alan=&sira=random'),
      allowed,
    );
    expect(state).toEqual(DEFAULT_LIBRARY_STATE);
  });

  it('trims the query and caps it at 100 characters', () => {
    expect(parseLibraryState(new URLSearchParams('q=%20%20kod%20%20'), allowed).q).toBe('kod');
    expect(parseLibraryState(new URLSearchParams(`q=${'a'.repeat(150)}`), allowed).q).toHaveLength(100);
  });

  it('uses the first value of a repeated key', () => {
    expect(parseLibraryState(new URLSearchParams('seviye=orta&seviye=ileri'), allowed).level).toBe('orta');
  });
});

describe('serializeLibraryState', () => {
  it('omits defaults', () => {
    expect(serializeLibraryState(DEFAULT_LIBRARY_STATE)).toBe('');
  });

  it('encodes Turkish characters and uses Turkish parameter names', () => {
    expect(serializeLibraryState({ ...DEFAULT_LIBRARY_STATE, q: 'öğren', level: 'orta' })).toBe(
      'q=%C3%B6%C4%9Fren&seviye=orta',
    );
    expect(serializeLibraryState({ ...DEFAULT_LIBRARY_STATE, technique: 'az-ornekli', useCase: 'kod', sort: 'title' })).toBe(
      'teknik=az-ornekli&alan=kod&sira=title',
    );
  });

  it('round-trips through parseLibraryState', () => {
    const state = {
      q: 'json veri',
      technique: 'rol-ve-baglam',
      useCase: 'egitim',
      level: 'ileri',
      tested: true,
      sort: 'title' as const,
    };
    const withTested = { ...allowed, tested: true };
    expect(parseLibraryState(new URLSearchParams(serializeLibraryState(state)), withTested)).toEqual(state);
  });

  it('accepts the tested filter only while it is offered', () => {
    const params = new URLSearchParams('test=1');
    expect(parseLibraryState(params, allowed).tested).toBe(false);
    expect(parseLibraryState(params, { ...allowed, tested: true }).tested).toBe(true);
    expect(parseLibraryState(new URLSearchParams('test=yes'), { ...allowed, tested: true }).tested).toBe(false);
  });
});

function item(title: string, overrides: Partial<LibraryItem> = {}): LibraryItem {
  return {
    title,
    search: title.toLocaleLowerCase('tr-TR'),
    techniques: ['rol-ve-baglam'],
    useCase: 'egitim',
    level: 'baslangic',
    tested: false,
    order: 0,
    ...overrides,
  };
}

describe('filterAndSort', () => {
  const items: LibraryItem[] = [
    item('Öğrenciye kavram anlat', { order: 0, search: 'ogrenciye kavram anlat' }),
    item('Çeviri kontrolü', { order: 1, search: 'ceviri kontrolu', level: 'orta', techniques: ['az-ornekli'] }),
    item('Cevap taslağı', { order: 2, search: 'cevap taslagi', level: 'orta', useCase: 'kod' }),
    item('İnceleme listesi', { order: 3, search: 'inceleme listesi', level: 'ileri', useCase: 'kod' }),
    item('Ilık başlangıç', { order: 4, search: 'ilik baslangic', level: 'ileri' }),
  ];

  it('keeps the original (level) order by default', () => {
    expect(filterAndSort(items, DEFAULT_LIBRARY_STATE).map((entry) => entry.order)).toEqual([0, 1, 2, 3, 4]);
  });

  it('sorts titles with Turkish collation', () => {
    const titles = filterAndSort(items, { ...DEFAULT_LIBRARY_STATE, sort: 'title' }).map((entry) => entry.title);
    expect(titles).toEqual(['Cevap taslağı', 'Çeviri kontrolü', 'Ilık başlangıç', 'İnceleme listesi', 'Öğrenciye kavram anlat']);
  });

  it('sorts titles with the collation of the given locale', () => {
    const english: LibraryItem[] = ['Zebra', 'apple', 'Çay', 'Cevap', 'ılık su', 'iğne'].map((title, order) =>
      item(title, { order }),
    );
    const sortTitles = (locale: string) =>
      filterAndSort(english, { ...DEFAULT_LIBRARY_STATE, sort: 'title' }, new Intl.Collator(locale)).map(
        (entry) => entry.title,
      );
    expect(sortTitles('en-GB')).toEqual(['apple', 'Çay', 'Cevap', 'iğne', 'ılık su', 'Zebra']);
    expect(sortTitles('tr-TR')).toEqual(['apple', 'Cevap', 'Çay', 'ılık su', 'iğne', 'Zebra']);
  });

  it('matches the query on English pages too', () => {
    const english: LibraryItem[] = [
      item('Explain a concept', { order: 0, search: 'explain a concept beginner' }),
      item('Review code', { order: 1, search: 'review code advanced', level: 'ileri' }),
    ];
    const collator = new Intl.Collator('en-GB');
    expect(
      filterAndSort(english, { ...DEFAULT_LIBRARY_STATE, q: 'CONCEPT' }, collator).map((entry) => entry.title),
    ).toEqual(['Explain a concept']);
    expect(filterAndSort(items, { ...DEFAULT_LIBRARY_STATE, q: 'LİSTE' }, collator).map((entry) => entry.title)).toEqual([
      'İnceleme listesi',
    ]);
  });

  it('combines the query with every filter', () => {
    const state = { ...DEFAULT_LIBRARY_STATE, q: 'LİSTE', useCase: 'kod', level: 'ileri' };
    expect(filterAndSort(items, state).map((entry) => entry.title)).toEqual(['İnceleme listesi']);
    expect(filterAndSort(items, { ...DEFAULT_LIBRARY_STATE, technique: 'az-ornekli' })).toHaveLength(1);
    expect(filterAndSort(items, { ...DEFAULT_LIBRARY_STATE, q: 'yok-boyle-bir-sey' })).toEqual([]);
  });

  it('keeps only tested prompts when asked', () => {
    const list = [item('A', { order: 0 }), item('B', { order: 1, tested: true })];
    expect(filterAndSort(list, { ...DEFAULT_LIBRARY_STATE, tested: true }).map((entry) => entry.title)).toEqual(['B']);
  });
});

describe('formatCount', () => {
  it('fills {placeholders} in a template', () => {
    expect(formatCount('{total} prompttan {shown} tanesi gösteriliyor.', { total: 12, shown: 4 })).toBe(
      '12 prompttan 4 tanesi gösteriliyor.',
    );
    expect(formatCount('{total} prompt', { total: 1 })).toBe('1 prompt');
  });
});
