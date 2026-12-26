import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { PromptListChangedNotificationSchema } from '@modelcontextprotocol/sdk/types.js';
import { afterEach, describe, expect, it } from 'vitest';
import { createServer, type SyntaPromptServer } from '../src/server.js';

const EXAMPLES = new URL('../../../examples/', import.meta.url).pathname;
const opened: { app: SyntaPromptServer; client: Client; dir: string }[] = [];

async function start(files: string[], options: { target?: string; watch?: boolean; fetch?: typeof fetch } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'upm-mcp-'));
  mkdirSync(join(dir, 'sub'));
  for (const f of files) copyFileSync(join(EXAMPLES, f), join(dir, 'sub', f));
  const logs: string[] = [];
  const app = createServer({
    roots: [dir],
    watch: options.watch ?? false,
    log: (l) => logs.push(l),
    ...(options.target ? { target: options.target } : {}),
    registry: options.fetch ? { url: 'https://r.supabase.co', key: 'pk' } : false,
    ...(options.fetch ? { fetch: options.fetch } : {}),
  });
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test', version: '0' });
  await Promise.all([app.server.connect(a), client.connect(b)]);
  opened.push({ app, client, dir });
  return { app, client, dir, logs };
}
const textOf = (r: Record<string, unknown>) => (r.content as { type: string; text: string }[]).map((c) => c.text).join('\n');

afterEach(async () => {
  for (const { app, client, dir } of opened.splice(0)) {
    await client.close();
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('prompts', () => {
  it('serves each .upm with its variables as arguments', async () => {
    const { client } = await start(['kod-inceleme.upm', 'destek-talebi.upm']);
    const { prompts } = await client.listPrompts();
    expect(prompts.map((p) => p.name).sort()).toEqual(['destek-talebi', 'kod-inceleme']);
    const kod = prompts.find((p) => p.name === 'kod-inceleme')!;
    expect(kod.title).toBe('Güvenlik Odaklı Kod İncelemesi');
    expect(kod.arguments).toEqual([
      expect.objectContaining({ name: 'dil', required: false }),
      expect.objectContaining({ name: 'kod', required: true }),
    ]);
    expect(prompts.find((p) => p.name === 'destek-talebi')!.description).toMatch(/Workflow, 6 steps\. File: sub\/destek-talebi\.upm/);
  });

  it('compiles a prompt for the target with the given values', async () => {
    const { client } = await start(['kod-inceleme.upm'], { target: 'claude' });
    const r = await client.getPrompt({ name: 'kod-inceleme', arguments: { kod: 'eval(input())' } });
    expect(r.messages).toHaveLength(1);
    const t = (r.messages[0]!.content as { text: string }).text;
    expect(t).toContain('eval(input())');
    expect(t).toContain('TypeScript');
    expect(t).toMatch(/<\w+>/);
  });

  it('reports invalid files and makes duplicate ids unique', async () => {
    const { client, dir, app, logs } = await start(['kod-inceleme.upm']);
    copyFileSync(join(EXAMPLES, 'kod-inceleme.upm'), join(dir, 'kopya.upm'));
    writeFileSync(join(dir, 'bozuk.upm'), '---\nupm: "0.1"\nid: b\nname: B\n---\n## @role\nR\n');
    expect(app.reload()).toBe(true);
    expect(app.reload()).toBe(false);
    expect((await client.listPrompts()).prompts.map((p) => p.name).sort()).toEqual(['kod-inceleme', 'kod-inceleme-2']);
    expect(logs.join('\n')).toMatch(/E_NO_GOAL bozuk\.upm/);
    expect(textOf(await client.callTool({ name: 'upm_list', arguments: {} }))).toMatch(/Invalid files:\n- bozuk\.upm/);
  });

  it('picks up new files while watching', async () => {
    const { client, dir } = await start([], { watch: true });
    expect((await client.listPrompts()).prompts).toEqual([]);
    const changed = new Promise<void>((resolve) => client.setNotificationHandler(PromptListChangedNotificationSchema, () => resolve()));
    copyFileSync(join(EXAMPLES, 'musteri-sikayet-yaniti.upm'), join(dir, 'yeni.upm'));
    await changed;
    await new Promise((r) => setTimeout(r, 50));
    expect((await client.listPrompts()).prompts).toHaveLength(1);
  });
});

describe('tools', () => {
  it('parses natural language into .upm', async () => {
    const { client } = await start([]);
    const r = await client.callTool({ name: 'upm_parse', arguments: { text: 'Sen bir editörsün. {{metin}} metnini düzelt. Anlamı değiştirme.' } });
    const t = textOf(r);
    expect(t).toMatch(/^---/);
    expect(t).toContain('## @goal');
    expect(t).toContain("- MUST: Anlamı değiştirme."); // the negative verb stays in the text, so MUST (not MUST NOT)
  });

  it('compiles by path or source, steps and message format', async () => {
    const { client } = await start(['destek-talebi.upm']);
    const step = await client.callTool({
      name: 'upm_compile',
      arguments: { path: 'sub/destek-talebi.upm', target: 'gpt', step: 'tur', variables: { talep: 'İade', urun: 'Notik' }, format: 'messages' },
    });
    const msgs = JSON.parse((step.content as { text: string }[])[0]!.text);
    expect(msgs.map((m: { role: string }) => m.role)).toEqual(['system', 'user']);
    const raw = await client.callTool({ name: 'upm_compile', arguments: { source: 'Write a haiku about rain. Do not rhyme.', target: 'claude' } });
    expect(textOf(raw)).toMatch(/Parsed from natural language/);
    const missing = await client.callTool({ name: 'upm_compile', arguments: { path: 'sub/destek-talebi.upm', variables: { urun: 'x' } } });
    expect(missing.isError).toBe(true);
  });

  it('refuses paths outside the served directories', async () => {
    const { client, dir } = await start(['kod-inceleme.upm']);
    const outside = mkdtempSync(join(tmpdir(), 'upm-out-'));
    writeFileSync(join(outside, 'secret.upm'), 'TOPSECRET-CONTENT');
    symlinkSync(join(outside, 'secret.upm'), join(dir, 'link.upm'));
    for (const path of ['../../etc/passwd', '/etc/passwd', 'link.upm', join(outside, 'secret.upm')]) {
      const r = await client.callTool({ name: 'upm_validate', arguments: { path } });
      expect(r.isError, path).toBe(true);
      expect(textOf(r)).not.toContain('TOPSECRET');
    }
    rmSync(outside, { recursive: true, force: true });
  });

  it('validates and counts', async () => {
    const { client } = await start(['kod-inceleme.upm']);
    expect(textOf(await client.callTool({ name: 'upm_validate', arguments: { path: 'sub/kod-inceleme.upm' } }))).toBe('valid');
    expect(textOf(await client.callTool({ name: 'upm_validate', arguments: { source: '---\nupm: "0.1"\n---\n' } }))).toMatch(/^invalid/);
    const count = textOf(await client.callTool({ name: 'upm_count', arguments: { path: 'sub/kod-inceleme.upm', targets: ['gpt', 'claude'] } }));
    expect(count.split('\n')).toHaveLength(3);
    expect(count).toMatch(/claude .*\(approx\.\)/);
    const bad = await client.callTool({ name: 'upm_count', arguments: {} });
    expect(bad.isError).toBe(true);
  });
});

describe('registry', () => {
  const row = { author: 'ayşe', slug: 'haftalik-rapor', title: 'Haftalık rapor', tags: ['ozet'], target: 'claude', version: 2, reviewed_at: '2026-12-07' };
  const draft = { title: 'Haftalık rapor', role: 'Editörsün.', instructions: 'Özetle: {{metin}}', constraints: 'MUST NOT: Uydurma' };
  const fake = (async (url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string) as Record<string, unknown>;
    if (url !== 'https://r.supabase.co/rest/v1/rpc/registry_search' && url !== 'https://r.supabase.co/rest/v1/rpc/registry_get') return new Response('{}', { status: 404 });
    if (url.endsWith('registry_search')) return new Response(JSON.stringify(body.p_tag === 'yok' ? [] : [row]));
    if (body.p_slug === 'yok') return new Response('null');
    return new Response(JSON.stringify({ ...row, version: (body.p_version as number | null) ?? 2, latest: 2, draft, versions: [] }));
  }) as unknown as typeof fetch;

  it('has no registry tools when turned off', async () => {
    const { client } = await start([]);
    expect((await client.listTools()).tools.map((t) => t.name)).not.toContain('registry_search');
  });

  it('searches and pulls Community prompts', async () => {
    const { client } = await start([], { fetch: fake });
    expect(textOf(await client.callTool({ name: 'registry_search', arguments: { query: 'rapor' } }))).toBe(
      '@ayşe/haftalik-rapor (v2) — Haftalık rapor [ozet]; written for claude',
    );
    expect(textOf(await client.callTool({ name: 'registry_search', arguments: { tag: 'yok' } }))).toBe('No approved prompts found.');
    const upm = textOf(await client.callTool({ name: 'registry_pull', arguments: { address: '@ayşe/haftalik-rapor@1' } }));
    expect(upm).toContain('version: 1.0.0');
    expect(upm).toContain('(latest is v2)');
    const compiled = textOf(await client.callTool({ name: 'registry_pull', arguments: { address: '@ayşe/haftalik-rapor', target: 'claude' } }));
    expect(compiled).toContain('<constraints>');
    const missing = await client.callTool({ name: 'registry_pull', arguments: { address: '@ayşe/yok' } });
    expect(missing.isError).toBe(true);
    expect(textOf(missing)).toMatch(/not in the registry/);
    const bad = await client.callTool({ name: 'registry_pull', arguments: { address: '../etc' } });
    expect(bad.isError).toBe(true);
  });

  it('saves a pulled prompt into the served directory and serves it', async () => {
    const { client } = await start([], { fetch: fake });
    const r = await client.callTool({ name: 'registry_pull', arguments: { address: '@ayşe/haftalik-rapor', save: true } });
    expect(textOf(r)).toMatch(/Saved as haftalik-rapor\.upm/);
    expect((await client.listPrompts()).prompts.map((p) => p.name)).toEqual(['haftalik-rapor']);
    const again = await client.callTool({ name: 'registry_pull', arguments: { address: '@ayşe/haftalik-rapor', save: true } });
    expect(again.isError).toBe(true);
    expect(textOf(again)).toMatch(/exists; pass overwrite: true/);
    expect((await client.callTool({ name: 'registry_pull', arguments: { address: '@ayşe/haftalik-rapor', save: true, overwrite: true } })).isError).toBeFalsy();
  });
});
