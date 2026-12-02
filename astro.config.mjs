// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const site = 'https://prompt-meister.com';
const base = '/';

// Keep in sync with the login, signup, forgotPassword and resetPassword slugs in src/i18n/routes.ts.
const noindexPaths = [
  'tr/giris/',
  'tr/kayit/',
  'tr/sifre-sifirla/',
  'tr/sifre-yenile/',
  'en/login/',
  'en/signup/',
  'en/forgot-password/',
  'en/reset-password/',
];
const excludedFromSitemap = new Set([
  new URL(base, site).href,
  ...noindexPaths.map((path) => new URL(path, new URL(base, site)).href),
]);

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  // Astro 7 defaults to 'jsx', which drops whitespace between inline elements.
  compressHTML: true,
  i18n: {
    defaultLocale: 'tr',
    locales: ['tr', 'en'],
    routing: {
      prefixDefaultLocale: true,
      // src/pages/index.astro renders its own redirect page to /tr/.
      redirectToDefaultLocale: false,
    },
  },
  integrations: [
    sitemap({
      // The root URL is only a redirect to /tr/; the auth pages are noindex.
      filter: (page) => !excludedFromSitemap.has(page),
    }),
  ],
});
