export const locales = ['tr'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'tr';

/** BCP 47 tags for Intl APIs (case conversion, collation, dates, numbers). */
export const intlLocale: Record<Locale, string> = {
  tr: 'tr-TR',
};

/** Value of the <html lang> attribute. */
export const htmlLang: Record<Locale, string> = {
  tr: 'tr',
};

/** Open Graph locale. */
export const ogLocale: Record<Locale, string> = {
  tr: 'tr_TR',
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

/** Resolves the locale of the page being rendered, falling back to the default locale. */
export function getLocale(astro: { currentLocale?: string | undefined }): Locale {
  return isLocale(astro.currentLocale) ? astro.currentLocale : defaultLocale;
}
