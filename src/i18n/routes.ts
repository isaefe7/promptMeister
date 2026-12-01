import { withBase } from '../lib/url';
import type { Locale } from './config';

export type RouteKey = 'home' | 'features' | 'library' | 'about' | 'contact' | 'privacy';

/** URL segment of each page, per locale. Adding a locale means adding its slugs here. */
export const routes: Record<RouteKey, Record<Locale, string>> = {
  home: { tr: '' },
  features: { tr: 'ozellikler' },
  library: { tr: 'prompt-kutuphanesi' },
  about: { tr: 'hakkinda' },
  contact: { tr: 'iletisim' },
  privacy: { tr: 'gizlilik' },
};

/** Base-aware path with a trailing slash, e.g. pathTo('features', 'tr') → '/tr/ozellikler/'. */
export function pathTo(route: RouteKey, locale: Locale, ...segments: string[]): string {
  const parts = [locale, routes[route][locale], ...segments]
    .map((part) => part.replace(/^\/+|\/+$/g, ''))
    .filter((part) => part.length > 0);
  return withBase(`${parts.join('/')}/`);
}

export function promptPath(locale: Locale, slug: string): string {
  return pathTo('library', locale, slug);
}

/** Adds a trailing slash so paths can be compared regardless of how they were written. */
export function normalizePathname(pathname: string): string {
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}
