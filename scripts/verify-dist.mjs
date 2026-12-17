import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { buildTarget } from './build-env.mjs';
import { loadEnv } from 'vite';

const target = buildTarget({ ...loadEnv('production', process.cwd(), ['PUBLIC_', 'PM_DEV_']), ...process.env });
const read = file => readFileSync('dist/' + file, 'utf8');
for (const [locale, lab, signup] of [['tr', 'prompt-laboratuvari', 'kayit'], ['en', 'prompt-lab', 'signup']]) {
  for (const route of ['', lab + '/', signup + '/']) {
    const file = locale + '/' + route + 'index.html';
    const html = read(file);
    if (!html.includes('lang="' + locale + '"')) throw new Error('Wrong locale in ' + file);
    if (route === lab + '/' && !html.includes('data-x-saving="' + (target.url ? 'on' : 'off') + '"')) {
      throw new Error('Unexpected Lab connection in ' + file);
    }
  }
}
for (const file of ['404.html', 'en/404.html', '_headers', 'robots.txt', 'sitemap-index.xml']) {
  if (!read(file).trim()) throw new Error('Empty build asset: ' + file);
}
if (!target.url) {
  for (const file of readdirSync('dist', { recursive: true })) {
    if (/\.(html|js)$/.test(file) && /https:\/\/[a-z0-9-]+\.supabase\.co\b/i.test(read(file))) {
      throw new Error('Unexpected Supabase project in offline build: ' + file);
    }
  }
}
const commit = process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA;
if (commit && /^[a-f0-9]{40}$/i.test(commit)) {
  writeFileSync('dist/build.json', JSON.stringify({ commit, mode: target.mode }) + '\n');
}
console.log('Verified static build (' + target.mode + ')');
