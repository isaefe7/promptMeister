// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const site = 'https://prompt-meister.com';
const base = '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  // Astro 7 defaults to 'jsx', which drops whitespace between inline elements.
  compressHTML: true,
  i18n: {
    defaultLocale: 'tr',
    locales: ['tr'],
    routing: {
      prefixDefaultLocale: true,
      // src/pages/index.astro renders its own redirect page to /tr/.
      redirectToDefaultLocale: false,
    },
  },
  integrations: [
    sitemap({
      // The root URL is only a redirect to /tr/.
      filter: (page) => page !== new URL(base, site).href,
    }),
  ],
});
