/**
 * Builds the unpacked extension into dist/: content.js (classic script: MV3 content scripts cannot be modules),
 * background.js (module service worker), manifest.json, icons.
 * --dev also matches http://localhost/* so the end-to-end test can use a local page.
 */
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { build } from 'vite';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const dev = process.argv.includes('--dev');
// Prompt Meister's Supabase project. The publishable key is public by design (the website ships it too);
// Row Level Security decides what it can read. Override with MEISTER_URL / MEISTER_KEY, or set them empty to build without it.
const MEISTER_URL = process.env.MEISTER_URL ?? 'https://iesekmyhkwxficknuibl.supabase.co';
const MEISTER_KEY = process.env.MEISTER_KEY ?? 'sb_publishable_WAuacw2qWDRYAblbhd8XEw_BvDR4iqA';
const out = here('../dist/');
const alias = [
  { find: '@syntaprompt/compiler', replacement: here('../../compiler/src/index.ts') },
  { find: '@syntaprompt/core', replacement: here('../../core/src/index.ts') },
  { find: '@syntaprompt/registry', replacement: here('../../registry/src/index.ts') },
];

rmSync(out, { recursive: true, force: true });
for (const [name, entry, format] of [
  ['content', '../src/content.ts', 'iife'],
  ['background', '../src/background.ts', 'es'],
  ['options', '../src/options.ts', 'es'],
]) {
  await build({
    configFile: false,
    logLevel: 'warn',
    resolve: { alias },
    define: {
      __SHADOW_MODE__: JSON.stringify(dev ? 'open' : 'closed'),
      __DEV__: JSON.stringify(dev),
      __MEISTER_URL__: JSON.stringify(MEISTER_URL),
      __MEISTER_KEY__: JSON.stringify(MEISTER_KEY),
    },
    build: {
      outDir: out,
      emptyOutDir: false,
      target: 'chrome120',
      minify: true,
      lib: { entry: here(entry), formats: [format], name: 'SyntaPrompt', fileName: () => `${name}.js` },
      rolldownOptions: { external: ['@anthropic-ai/sdk'] },
    },
  });
}

// Node ≥ 22.18 strips TypeScript types on import, so the host list has one source.
const { MATCHES } = await import(here('../src/sites.ts'));
const pkg = JSON.parse((await import('node:fs')).readFileSync(here('../package.json'), 'utf8'));
const manifest = {
  manifest_version: 3,
  name: 'SyntaPrompt',
  version: pkg.version,
  description: 'Drop a .upm prompt module on ChatGPT, Claude or Gemini, fill its variables and insert it compiled for that model.',
  minimum_chrome_version: '120',
  permissions: ['storage', 'activeTab', 'scripting'],
  ...(MEISTER_URL ? { host_permissions: [`${new URL(MEISTER_URL).origin}/*`] } : {}),
  options_ui: { page: 'options.html', open_in_tab: true },
  background: { service_worker: 'background.js', type: 'module' },
  action: { default_title: 'SyntaPrompt', default_icon: { 16: 'icons/16.png', 32: 'icons/32.png' } },
  icons: { 16: 'icons/16.png', 48: 'icons/48.png', 128: 'icons/128.png' },
  content_scripts: [{ matches: [...MATCHES, ...(dev ? ['http://localhost/*', 'http://127.0.0.1/*'] : [])], js: ['content.js'], run_at: 'document_idle' }],
  commands: {
    'improve-prompt': { suggested_key: { default: 'Alt+Shift+P' }, description: 'Improve the prompt in the chat box' },
  },
  content_security_policy: {
    extension_pages: `script-src 'self'; object-src 'none'; connect-src ${MEISTER_URL ? new URL(MEISTER_URL).origin : "'none'"}`,
  },
};
writeFileSync(out + 'manifest.json', JSON.stringify(manifest, null, 2) + '\n');
for (const f of ['options.html', 'options.css']) copyFileSync(here(`../src/${f}`), out + f);

// Icons: the same striped mark as the web app's favicon, drawn into PNGs here (no image tools needed).
mkdirSync(out + 'icons', { recursive: true });
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
const INK = hex('#1C2430');
const BARS = [
  [3, 4, 4, 2, '#B23A48'], [8, 4, 5, 2, '#1F7A6D'], [3, 8, 7, 2, '#8A6D2F'], [3, 12, 5, 2, '#6B5CA5'],
];
function png(size) {
  const px = (x, y) => {
    const u = (x + 0.5) * (16 / size);
    const v = (y + 0.5) * (16 / size);
    const r = 3;
    const cx = Math.min(Math.max(u, r), 16 - r);
    const cy = Math.min(Math.max(v, r), 16 - r);
    if ((u - cx) ** 2 + (v - cy) ** 2 > r * r) return [0, 0, 0, 0];
    for (const [bx, by, bw, bh, c] of BARS) if (u >= bx && u < bx + bw && v >= by && v < by + bh) return hex(c);
    return INK;
  };
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) Buffer.from(px(x, y)).copy(raw, y * (size * 4 + 1) + 1 + x * 4);
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
for (const s of [16, 32, 48, 128]) writeFileSync(`${out}icons/${s}.png`, png(s));
console.log(`built ${dev ? 'dev ' : ''}extension in ${out}`);
