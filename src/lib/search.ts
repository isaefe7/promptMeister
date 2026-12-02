/**
 * Search helpers. Matching is case-insensitive and diacritic-insensitive, so "ogrenci"
 * finds "öğrenci" and "ISIK" finds "ışık". Case conversion follows the page locale
 * (an Intl tag such as 'tr-TR' or 'en-GB'); Turkish letters are folded to ASCII in
 * every locale, so Turkish words still match on English pages and the result is the
 * same whichever locale normalized the text (İ/I/ı/i all end up as "i").
 */

/** Intl locale used when a caller does not pass one (the default site locale). */
export const DEFAULT_SEARCH_LOCALE = 'tr-TR';

const TURKISH_FOLD: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
};

export function normalizeForSearch(text: string, intlLocale: string = DEFAULT_SEARCH_LOCALE): string {
  return text
    .toLocaleLowerCase(intlLocale)
    .replace(/[çğıöşü]/g, (char) => TURKISH_FOLD[char] ?? char)
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(query: string, intlLocale: string = DEFAULT_SEARCH_LOCALE): string[] {
  return normalizeForSearch(query, intlLocale)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 0);
}

/** True when every token of `query` occurs in `haystack`. An empty query matches everything. */
export function matchesQuery(
  haystack: string,
  query: string,
  intlLocale: string = DEFAULT_SEARCH_LOCALE,
): boolean {
  const tokens = tokenize(query, intlLocale);
  if (tokens.length === 0) return true;
  const normalized = normalizeForSearch(haystack, intlLocale);
  return tokens.every((token) => normalized.includes(token));
}
