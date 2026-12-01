/**
 * Search helpers. Matching is case-insensitive with Turkish rules (İ/i, I/ı)
 * and diacritic-insensitive, so "ogrenci" finds "öğrenci" and "ISIK" finds "ışık".
 */

const TURKISH_FOLD: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
};

export function normalizeForSearch(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşü]/g, (char) => TURKISH_FOLD[char] ?? char)
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(query: string): string[] {
  return normalizeForSearch(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 0);
}

/** True when every token of `query` occurs in `haystack`. An empty query matches everything. */
export function matchesQuery(haystack: string, query: string): boolean {
  const tokens = tokenize(query);
  if (tokens.length === 0) return true;
  const normalized = normalizeForSearch(haystack);
  return tokens.every((token) => normalized.includes(token));
}
