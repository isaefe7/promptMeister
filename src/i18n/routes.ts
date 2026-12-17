import { withBase } from '../lib/url';
import { locales, type Locale } from './config';

export type RouteKey =
  | 'home'
  | 'upm'
  | 'start'
  | 'workflows'
  | 'features'
  | 'library'
  | 'learn'
  | 'lab'
  | 'community'
  | 'admin'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'login'
  | 'signup'
  | 'forgotPassword'
  | 'resetPassword'
  | 'account'
  | 'chooseNickname';

/** URL segment of each page, per locale. Adding a locale means adding its slugs here. */
export const routes: Record<RouteKey, Record<Locale, string>> = {
  home: { tr: '', en: '' },
  upm: { tr: 'upm', en: 'upm' },
  start: { tr: 'baslangic', en: 'getting-started' },
  workflows: { tr: 'is-akislari', en: 'workflows' },
  features: { tr: 'ozellikler', en: 'features' },
  library: { tr: 'prompt-kutuphanesi', en: 'prompt-library' },
  learn: { tr: 'ogren', en: 'learn' },
  lab: { tr: 'prompt-laboratuvari', en: 'prompt-lab' },
  community: { tr: 'topluluk', en: 'community' },
  admin: { tr: 'yonetim', en: 'admin' },
  about: { tr: 'hakkinda', en: 'about' },
  contact: { tr: 'iletisim', en: 'contact' },
  privacy: { tr: 'gizlilik', en: 'privacy' },
  login: { tr: 'giris', en: 'login' },
  signup: { tr: 'kayit', en: 'signup' },
  forgotPassword: { tr: 'sifre-sifirla', en: 'forgot-password' },
  resetPassword: { tr: 'sifre-yenile', en: 'reset-password' },
  account: { tr: 'hesabim', en: 'account' },
  chooseNickname: { tr: 'kullanici-adi', en: 'nickname' },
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

export function lessonPath(locale: Locale, slug: string): string {
  return pathTo('learn', locale, slug);
}

/** Adds a trailing slash so paths can be compared regardless of how they were written. */
export function normalizePathname(pathname: string): string {
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}

/** The page a pathname belongs to, e.g. '/en/prompt-library/x/' → { locale: 'en', route: 'library', rest: ['x'] }. */
export function parsePathname(
  pathname: string,
): { locale: Locale; route: RouteKey; rest: string[] } | undefined {
  const base = withBase('');
  const relative = normalizePathname(pathname).startsWith(base)
    ? normalizePathname(pathname).slice(base.length)
    : normalizePathname(pathname).replace(/^\/+/, '');
  const [first, second = '', ...rest] = relative.split('/').filter((part) => part.length > 0);
  const locale = locales.find((candidate) => candidate === first);
  if (!locale) return undefined;
  const route = (Object.keys(routes) as RouteKey[]).find((key) => routes[key][locale] === second);
  if (!route) return undefined;
  // The home route has an empty slug, so anything after the locale that is not a known page is unknown.
  if (route === 'home' && second !== '') return undefined;
  return { locale, route, rest };
}

/**
 * The same page in every locale, for the language switcher and hreflang links.
 * Only pages whose extra segments are the same in every locale can be mapped from the URL alone;
 * pages with translated segments (prompt detail pages) pass their own alternates.
 * Unknown pages fall back to each locale's home page.
 */
export function alternatePaths(pathname: string): Record<Locale, string> {
  const parsed = parsePathname(pathname);
  const result = {} as Record<Locale, string>;
  for (const locale of locales) {
    result[locale] =
      parsed && parsed.rest.length === 0 ? pathTo(parsed.route, locale) : pathTo('home', locale);
  }
  return result;
}
