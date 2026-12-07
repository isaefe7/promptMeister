import type { Locale } from './config';
import en from './en';
import tr from './tr';

/** Shape every locale's dictionary must have. */
export type Dictionary = typeof tr;

const dictionaries: Record<Locale, Dictionary> = { tr, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export { defaultLocale, getLocale, htmlLang, intlLocale, isLocale, localeNames, locales, ogLocale } from './config';
export type { Locale } from './config';
export { alternatePaths, lessonPath, normalizePathname, parsePathname, pathTo, promptPath, routes } from './routes';
export type { RouteKey } from './routes';
