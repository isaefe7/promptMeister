import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const read = file => readFileSync('dist/' + file, 'utf8');
const pages = new Map();
const sitemap = readdirSync('dist')
  .filter(file => /^sitemap-\d+\.xml$/.test(file))
  .flatMap(file => Array.from(read(file).matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]));
for (const file of readdirSync('dist', { recursive: true })) {
  if (!file.endsWith('.html')) continue;
  const html = read(file);
  if (html.includes('<meta name="robots" content="noindex"')) continue;
  const path = file.replaceAll('\\', '/').replace(/index\.html$/, '');
  const url = new URL(path, 'https://prompt-meister.com/').href;
  assert.ok(html.includes('<link rel="canonical" href="' + url + '"'), file + ': canonical');
  assert.match(html, /<meta name="description" content="[^"]+"/, file);
  assert.equal([...html.matchAll(/<h1(?:\s|>)/g)].length, 1, file + ': h1');
  const data = html.match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s);
  assert.ok(data && JSON.parse(data[1])['@graph']?.length, file + ': structured data');
  const links = Object.fromEntries(Array.from(
    html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g),
    match => [match[1], match[2]],
  ));
  assert.equal(links[path.split('/')[0]], url, file + ': self language');
  assert.ok(links.tr && links.en, file + ': missing translation');
  pages.set(url, links);
}
assert.deepEqual(sitemap.sort(), [...pages.keys()].sort(), 'Sitemap differs from indexable pages');
for (const [url, links] of pages) {
  for (const target of [links.tr, links.en]) {
    assert.deepEqual(pages.get(target), links, 'Non-reciprocal language links: ' + url);
  }
}
console.log('Verified SEO for ' + pages.size + ' indexable pages');
