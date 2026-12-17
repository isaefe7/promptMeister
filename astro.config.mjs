// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';
import { buildTarget } from './scripts/build-env.mjs';

const site = 'https://prompt-meister.com';
const base = '/';

// Use the same target for the server render, the browser bundle and CSP.
const target = buildTarget({
  ...loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), ['PUBLIC_', 'PM_DEV_']),
  ...process.env,
});
process.env.PUBLIC_SUPABASE_URL = target.url;
process.env.PUBLIC_SUPABASE_ANON_KEY = target.key;
const supabaseOrigin = target.url;

/**
 * Content Security Policy, emitted by Astro as a <meta> tag on every page with hashes of the
 * page's own scripts and styles (script-src / style-src). Directives a <meta> CSP cannot carry
 * (frame-ancestors) are sent as an HTTP header from public/_headers.
 * @type {Array<`${'worker-src' | 'default-src' | 'connect-src' | 'img-src' | 'font-src' | 'object-src' | 'base-uri' | 'form-action'}${string}`>}
 */
const cspDirectives = [
  "default-src 'self'",
  "worker-src 'self'",
  `connect-src 'self' http://127.0.0.1:11434${supabaseOrigin ? ` ${supabaseOrigin}` : ''}`,
  `img-src 'self' data:${supabaseOrigin ? ` ${supabaseOrigin}` : ''}`,
  // Vite inlines the smallest Fontsource subsets (under 4 KB) into the CSS as data: URIs.
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
];

// Keep in sync with the login, signup, forgotPassword, resetPassword and account slugs in src/i18n/routes.ts.
const noindexPaths = [
  'tr/giris/',
  'tr/kayit/',
  'tr/sifre-sifirla/',
  'tr/sifre-yenile/',
  'en/login/',
  'en/signup/',
  'en/forgot-password/',
  'en/reset-password/',
  'tr/hesabim/',
  'en/account/',
  'tr/kullanici-adi/',
  'en/nickname/',
  'tr/yonetim/',
  'en/admin/',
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

/**
 * Adds hreflang alternates and lastmod to the sitemap that @astrojs/sitemap wrote, from each built
 * page's own data: its <link rel="alternate" hreflang> tags (HeadMeta) and, where it has one, the
 * JSON-LD dateModified (prompt pages). Must run after the sitemap integration.
 * @returns {import('astro').AstroIntegration}
 */
function sitemapAlternatesAndLastmod() {
  return {
    name: 'prompt-meister:sitemap-alternates-lastmod',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const { readdir, readFile, writeFile } = await import('node:fs/promises');
        const { existsSync } = await import('node:fs');
        const { fileURLToPath } = await import('node:url');
        const { join } = await import('node:path');
        const root = fileURLToPath(dir);
        const siteOrigin = new URL(site).origin;
        const sitemaps = (await readdir(root)).filter((name) => /^sitemap-\d+\.xml$/.test(name));
        for (const name of sitemaps) {
          const path = join(root, name);
          const xml = await readFile(path, 'utf8');
          const urls = [];
          for (const match of xml.matchAll(/<url><loc>([^<]+)<\/loc><\/url>/g)) {
            const loc = match[1] ?? '';
            const pathname = new URL(loc).pathname;
            const htmlPath = join(root, ...pathname.split('/').filter(Boolean), 'index.html');
            let extra = '';
            if (new URL(loc).origin === siteOrigin && existsSync(htmlPath)) {
              const html = await readFile(htmlPath, 'utf8');
              const modified = /"dateModified":"(\d{4}-\d{2}-\d{2})"/.exec(html)?.[1];
              if (modified) extra += `<lastmod>${modified}</lastmod>`;
              for (const link of html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)) {
                extra += `<xhtml:link rel="alternate" hreflang="${link[1]}" href="${link[2]}"/>`;
              }
            }
            urls.push([match[0], `<url><loc>${loc}</loc>${extra}</url>`]);
          }
          let out = xml;
          for (const [from, to] of urls) out = out.replace(from, to);
          if (out !== xml) await writeFile(path, out);
        }
      },
    },
  };
}

/**
 * Astro's CSP hashes the scripts it processes but not `is:inline` ones (BaseLayout's `js` class,
 * the root redirect, the shared 404 title switch). After the build this adds the SHA-256 of every
 * inline script on a page to that page's script-src, so the policy allows exactly that code.
 * @returns {import('astro').AstroIntegration}
 */
function cspInlineScriptHashes() {
  return {
    name: 'prompt-meister:csp-inline-script-hashes',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const { readdir, readFile, writeFile } = await import('node:fs/promises');
        const { createHash } = await import('node:crypto');
        const { fileURLToPath } = await import('node:url');
        const { join } = await import('node:path');
        const root = fileURLToPath(dir);
        const files = (await readdir(root, { recursive: true })).filter((file) => file.endsWith('.html'));
        for (const file of files) {
          const path = join(root, file);
          const html = await readFile(path, 'utf8');
          const meta = /(<meta http-equiv="content-security-policy" content=")([^"]*)(")/.exec(html);
          if (!meta) continue;
          // Executable inline scripts only: JSON-LD (type="application/ld+json") is data and needs no hash.
          const hashes = [...html.matchAll(/<script(?![^>]*\b(?:src=|type="application\/ld\+json"))[^>]*>([\s\S]*?)<\/script>/g)]
            .map((match) => match[1] ?? '')
            .filter((body) => body.trim() !== '')
            .map((body) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`);
          const policy = (meta[2] ?? '').replace(/script-src([^;]*)/, (directive) => {
            const missing = [...new Set(hashes)].filter((hash) => !directive.includes(hash));
            return missing.length > 0 ? `${directive} ${missing.join(' ')}` : directive;
          });
          if (policy !== meta[2]) await writeFile(path, html.replace(meta[0], `${meta[1]}${policy}${meta[3]}`));
        }
      },
    },
  };
}

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  security: {
    csp: { directives: cspDirectives },
  },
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
    sitemapAlternatesAndLastmod(),
    localized404(),
    cspInlineScriptHashes(),
  ],
});
