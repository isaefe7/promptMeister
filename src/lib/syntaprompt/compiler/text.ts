// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
const FOLD_MAP: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/**
 * Case- and diacritic-folds text for matching (Turkish-aware: İ/I/ı → i).
 * Keeps string length, so offsets found in folded text are valid in the original.
 */
export function fold(s: string): string {
  return s
    .replace(/[İI]/g, 'i')
    .toLowerCase()
    .replace(/[çğıöşüâîû]/g, (c) => FOLD_MAP[c]!);
}

export function slugify(s: string, sep: '-' | '_' = '-', max = 40): string {
  const re = new RegExp(`\\${sep}+`, 'g');
  return fold(s)
    .replace(/[^a-z0-9]+/g, sep)
    .replace(re, sep)
    .replace(new RegExp(`^\\${sep}|\\${sep}$`, 'g'), '')
    .slice(0, max)
    .replace(new RegExp(`\\${sep}$`), '');
}

const TURKISH_LETTERS = /[çğıöşüÇĞİÖŞÜ]/;

/** Upper-cases the first letter; "i" becomes Turkish "İ" only in text that looks Turkish. */
export function capitalize(s: string): string {
  if (s.length === 0) return s;
  return (TURKISH_LETTERS.test(s) ? s[0]!.toLocaleUpperCase('tr') : s[0]!.toUpperCase()) + s.slice(1);
}

const TR_WORDS = new Set(['ve', 'bir', 'bu', 'icin', 'ile', 'da', 'de', 'mi', 'cok', 'olarak', 'gibi', 'ama', 'ki', 'ben', 'sen', 'her', 'daha', 'en', 'veya', 'olan']);
const EN_WORDS = new Set(['the', 'and', 'a', 'to', 'of', 'for', 'with', 'is', 'are', 'you', 'your', 'in', 'on', 'this', 'that', 'it', 'be', 'an', 'or', 'as']);

/** Rough Turkish/English detection by stop words and Turkish letters. */
export function detectLang(text: string): 'tr' | 'en' {
  let tr = (text.match(/[çğıöşüÇĞİÖŞÜ]/g) ?? []).length * 0.5;
  let en = 0;
  for (const w of fold(text).split(/[^a-z]+/)) {
    if (TR_WORDS.has(w)) tr++;
    if (EN_WORDS.has(w)) en++;
  }
  return tr >= en ? 'tr' : 'en';
}

const ABBREVIATIONS = ['vb.', 'vs.', 'örn.', 'Örn.', 'bkz.', 'vd.', 'e.g.', 'i.e.', 'etc.', 'Dr.', 'Mr.', 'Mrs.', 'Ms.', 'Prof.', 'No.', 'St.', 'vb', 'cf.'];
const DOT = '\u0000';

/** Splits a paragraph into sentences, protecting common abbreviations and decimals. */
export function splitSentences(paragraph: string): string[] {
  let s = paragraph.replace(/\s*\n\s*/g, ' ').trim();
  for (const a of ABBREVIATIONS) s = s.split(a).join(a.replace(/\./g, DOT));
  return s
    .split(/(?<=[.!?…])["'”’)]*\s+(?=[\p{L}\d"“'(\[{*])/u)
    .map((x) => x.replace(/\u0000/g, '.').trim())
    .filter(Boolean);
}

/** Removes politeness words that carry no instruction ("lütfen", "please"). */
export function stripPoliteness(s: string): string {
  return s
    .replace(/(^|[\s,(])(?:lütfen|lutfen|please|pls|plz)(?=[\s,.!?)]|$)/giu, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/,(\s*,)+/g, ',')
    .replace(/\s+([.,;:!?…])(?=\s|$)/g, '$1')
    .replace(/^\s*[,]\s*/, '')
    .trim()
    .replace(/^\p{Ll}/u, (c, _i: number, all: string) => capitalize(all).slice(0, c.length));
}
