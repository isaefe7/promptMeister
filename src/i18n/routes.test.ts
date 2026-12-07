import { describe, expect, it } from 'vitest';
import { alternatePaths, parsePathname, pathTo } from './routes';

describe('pathTo', () => {
  it('builds localized paths with a trailing slash', () => {
    expect(pathTo('home', 'tr')).toBe('/tr/');
    expect(pathTo('home', 'en')).toBe('/en/');
    expect(pathTo('library', 'en', 'some-slug')).toBe('/en/prompt-library/some-slug/');
    expect(pathTo('learn', 'tr')).toBe('/tr/ogren/');
    expect(pathTo('learn', 'en', 'prompt-anatomy')).toBe('/en/learn/prompt-anatomy/');
    expect(pathTo('lab', 'tr')).toBe('/tr/prompt-laboratuvari/');
    expect(pathTo('lab', 'en')).toBe('/en/prompt-lab/');
    expect(pathTo('community', 'tr')).toBe('/tr/topluluk/');
    expect(pathTo('admin', 'en')).toBe('/en/admin/');
    expect(pathTo('signup', 'tr')).toBe('/tr/kayit/');
    expect(pathTo('login', 'en')).toBe('/en/login/');
  });
});

describe('parsePathname', () => {
  it('finds the locale and route of a page', () => {
    expect(parsePathname('/tr/ozellikler/')).toEqual({ locale: 'tr', route: 'features', rest: [] });
    expect(parsePathname('/en/prompt-library/x')).toEqual({ locale: 'en', route: 'library', rest: ['x'] });
    expect(parsePathname('/en/')).toEqual({ locale: 'en', route: 'home', rest: [] });
  });

  it('returns undefined for unknown pages', () => {
    expect(parsePathname('/')).toBeUndefined();
    expect(parsePathname('/de/')).toBeUndefined();
    expect(parsePathname('/tr/yok/')).toBeUndefined();
    // A Turkish slug under the English prefix is not an English page.
    expect(parsePathname('/en/ozellikler/')).toBeUndefined();
  });
});

describe('alternatePaths', () => {
  it('maps a page to the same page in every locale', () => {
    expect(alternatePaths('/tr/giris/')).toEqual({ tr: '/tr/giris/', en: '/en/login/' });
    expect(alternatePaths('/en/privacy/')).toEqual({ tr: '/tr/gizlilik/', en: '/en/privacy/' });
  });

  it('falls back to the home pages when the page cannot be mapped', () => {
    expect(alternatePaths('/404/')).toEqual({ tr: '/tr/', en: '/en/' });
    expect(alternatePaths('/tr/prompt-kutuphanesi/kod/')).toEqual({ tr: '/tr/', en: '/en/' });
  });
});
