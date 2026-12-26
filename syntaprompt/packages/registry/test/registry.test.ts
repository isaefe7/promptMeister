import { check } from '@syntaprompt/core';
import { describe, expect, it } from 'vitest';
import {
  draftToUpm,
  getRegistry,
  parseAddress,
  pullRegistry,
  registryFromEnv,
  RegistryError,
  sanitizeDraft,
  searchRegistry,
  PROMPT_MEISTER,
} from '../src/index.js';

const cfg = { url: 'https://x.supabase.co', key: 'pk' };
const draft = {
  title: 'Haftalık rapor',
  role: 'Deneyimli bir editörsün.',
  context: 'Okur yöneticiler.',
  instructions: '- Ana sorunu bul\n- Çözümleri özetle',
  examples: [{ input: 'a', output: 'b' }],
  constraints: 'MUST NOT: Uydurma\n120 kelimeyi geçme',
  outputFormat: 'İki başlık.',
  exitPath: 'Bilgi yoksa belirt.',
  input: '<metin>{{metin}}</metin>',
};
const prompt = {
  id: '0f8fad5b-d9cb-469f-a165-70867728950e',
  author: 'ayşe',
  slug: 'haftalik-rapor',
  title: 'Haftalık rapor',
  tags: ['ozet', 'is', 'BAD'],
  target: 'claude',
  version: 2,
  latest: 3,
  reviewed_at: '2026-12-07T09:00:00Z',
  draft,
  versions: [{ version: 3, title: 'T3', reviewed_at: 'x' }, { version: 2, title: 'T2', reviewed_at: 'y' }, { nope: 1 }],
};

function fake(body: unknown, status = 200) {
  const calls: { url: string; init: RequestInit }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { calls, f };
}

describe('addresses', () => {
  it('reads @author/slug with an optional version', () => {
    expect(parseAddress('@ayşe/haftalik-rapor')).toEqual({ author: 'ayşe', slug: 'haftalik-rapor' });
    expect(parseAddress(' ayse.k/blog@2 ')).toEqual({ author: 'ayse.k', slug: 'blog', version: 2 });
    expect(parseAddress('@bora/kod@v3').version).toBe(3);
  });
  it('refuses anything else', () => {
    for (const bad of ['ayse', '@a/b', '@ayse/Blog', '@ayse/blog@0', '@ayse/../x', '@ayse/blog/x', '@ay se/blog', '@ayse/blog?x=1']) {
      expect(() => parseAddress(bad), bad).toThrow(RegistryError);
    }
  });
});

describe('client', () => {
  it('searches with the publishable key', async () => {
    const { calls, f } = fake([{ ...prompt, draft: undefined }, { author: 'x', slug: 'Bad', title: 't' }]);
    const items = await searchRegistry(cfg, { query: ' rapor ', tag: 'ozet', limit: 500 }, f);
    expect(calls[0]!.url).toBe('https://x.supabase.co/rest/v1/rpc/registry_search');
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ p_query: 'rapor', p_tag: 'ozet', p_limit: 200, p_offset: 0 });
    expect((calls[0]!.init.headers as Record<string, string>).apikey).toBe('pk');
    expect(items).toEqual([
      { author: 'ayşe', slug: 'haftalik-rapor', address: '@ayşe/haftalik-rapor', title: 'Haftalık rapor', tags: ['ozet', 'is'], target: 'claude', version: 2, publishedAt: '2026-12-07T09:00:00Z' },
    ]);
  });

  it('gets one prompt and its versions', async () => {
    const { calls, f } = fake(prompt);
    const p = await getRegistry(cfg, '@ayşe/haftalik-rapor@2', f);
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ p_author: 'ayşe', p_slug: 'haftalik-rapor', p_version: 2 });
    expect(p.latest).toBe(3);
    expect(p.versions.map((v) => v.version)).toEqual([3, 2]);
    expect(p.draft.role).toBe('Deneyimli bir editörsün.');
  });

  it('explains missing prompts, HTTP and network errors', async () => {
    await expect(getRegistry(cfg, '@ayse/yok', fake(null).f)).rejects.toMatchObject({ code: 'not_found' });
    await expect(getRegistry(cfg, '@ayse/yok@4', fake(null).f)).rejects.toThrow(/no such approved version/);
    await expect(searchRegistry(cfg, {}, fake({}, 500).f)).rejects.toMatchObject({ code: 'server' });
    const down = (async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    await expect(searchRegistry(cfg, {}, down)).rejects.toMatchObject({ code: 'network' });
    await expect(getRegistry(cfg, 'bad', fake(prompt).f)).rejects.toMatchObject({ code: 'address' });
  });

  it('pulls a valid .upm module that records its source', async () => {
    const { upm } = await pullRegistry(cfg, '@ayşe/haftalik-rapor@2', fake(prompt).f);
    const r = check(upm);
    expect(r.ok, JSON.stringify(r.diagnostics)).toBe(true);
    expect(r.document!.meta).toMatchObject({
      id: 'haftalik-rapor',
      name: 'Haftalık rapor',
      version: '2.0.0',
      authors: ['@ayşe'],
      tags: ['ozet', 'is'],
      'x-source': '@ayşe/haftalik-rapor@2',
    });
    expect(Object.keys(r.document!.meta.variables ?? {})).toEqual(['metin']);
    expect(upm).toContain('MUST NOT');
  });

  it('refuses a prompt without a task', async () => {
    await expect(pullRegistry(cfg, '@ayse/bos', fake({ ...prompt, draft: { role: 'R' } }).f)).rejects.toMatchObject({ code: 'invalid' });
  });

  it('uses Prompt Meister unless both variables are set', () => {
    expect(registryFromEnv({})).toBe(PROMPT_MEISTER);
    expect(registryFromEnv({ SYNTAPROMPT_REGISTRY_URL: 'https://y.supabase.co/' })).toBe(PROMPT_MEISTER);
    expect(registryFromEnv({ SYNTAPROMPT_REGISTRY_URL: 'https://y.supabase.co/', SYNTAPROMPT_REGISTRY_KEY: 'k' })).toEqual({ url: 'https://y.supabase.co', key: 'k' });
  });
});

describe('drafts', () => {
  it('sanitizes untrusted drafts and keeps the old lang argument', () => {
    expect(sanitizeDraft('nope').title).toBe('');
    expect(sanitizeDraft({ examples: Array(9).fill({ input: 'a', output: 'b' }) }).examples).toHaveLength(6);
    expect(draftToUpm({ role: 'R' }, 'x')).toBeUndefined();
    expect(draftToUpm({ instructions: 'Yaz' }, 'Şiir', 'en')).toContain('lang: en');
  });
});
