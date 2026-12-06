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
// Localised 404 pages (src/pages/<locale>/404.astro). Astro builds them as <locale>/404/index.html;
// Cloudflare's not_found_handling "404-page" (wrangler.jsonc) looks for the nearest 404.html,
// so they are moved to <locale>/404.html after the build. The root 404.html is Astro's own.
const localized404Pages = ['en'];

const excludedFromSitemap = new Set([
  new URL(base, site).href,
  ...noindexPaths.map((path) => new URL(path, new URL(base, site)).href),
  ...localized404Pages.map((locale) => new URL(`${locale}/404/`, new URL(base, site)).href),
]);

/** @returns {import('astro').AstroIntegration} */
function localized404() {
  return {
    name: 'prompt-meister:localized-404',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const { rename, rmdir } = await import('node:fs/promises');
        for (const locale of localized404Pages) {
          const folder = new URL(`${locale}/404/`, dir);
          await rename(new URL('index.html', folder), new URL(`${locale}/404.html`, dir));
          await rmdir(folder);
        }
      },
    },
  };
}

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
    localized404(),
  ],
});
