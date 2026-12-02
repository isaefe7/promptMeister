import type { Locale } from './config';
import tr from './tr';

/** Shape every locale's dictionary must have. */
export type Dictionary = typeof tr;

const dictionaries: Record<Locale, Dictionary> = { tr };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export { defaultLocale, getLocale, htmlLang, intlLocale, isLocale, locales, ogLocale } from './config';
export type { Locale } from './config';
export { normalizePathname, pathTo, promptPath, routes } from './routes';
export type { RouteKey } from './routes';
