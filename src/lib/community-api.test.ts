import { describe, expect, it } from 'vitest';
import { fetchApprovedById, getCommunity, isCommunityId, parseListRows, parsePrompt, searchCommunity } from './community-api';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const config = { url: 'https://x.supabase.co', anonKey: 'anon' };

function recorder(body: unknown = []) {
  const calls: [string, RequestInit][] = [];
  const fake = (async (url: string, init: RequestInit) => {
    calls.push([url, init]);
    return new Response(JSON.stringify(body), { status: 200 });
  }) as unknown as typeof fetch;
  return { calls, fake };
}

describe('community api', () => {
  it('keeps only well-formed list rows, with known tags', () => {
    const rows = parseListRows([
      { id: ID, author: 'ayse', slug: 'blog', title: 'T', tags: ['kod', 'evil'], target: 'claude', version: 2, reviewed_at: '2026-12-07' },
      { id: ID, author: 'ayse', slug: 'Bad Slug', title: 'T' },
      { id: 'nope', author: 'x', slug: 'y', title: 'y' },
      null,
    ]);
    expect(rows).toEqual([{ id: ID, author: 'ayse', slug: 'blog', title: 'T', tags: ['kod'], target: 'claude', version: 2, reviewed_at: '2026-12-07' }]);
    expect(parseListRows({})).toEqual([]);
  });

  it('reduces a prompt and its versions', () => {
    const p = parsePrompt({
      id: ID,
      author: 'a',
      slug: 's',
      title: 'T',
      version: 1,
      latest: 2,
      draft: { role: 'R', evil: 1 },
      versions: [{ version: 2, title: 'T2', reviewed_at: 'x' }, { version: 0 }, 'x'],
    });
    expect(p?.draft.role).toBe('R');
    expect(p?.draft).not.toHaveProperty('evil');
    expect(p?.versions).toEqual([{ version: 2, title: 'T2', reviewed_at: 'x' }]);
    expect(p?.latest).toBe(2);
    expect(parsePrompt(null)).toBeUndefined();
  });

  it('calls the registry functions with the anon key', async () => {
    const { calls, fake } = recorder();
    await searchCommunity(config, { query: '  kod ', tag: 'kod', limit: 999, offset: -5 }, fake);
    expect(calls[0]![0]).toBe('https://x.supabase.co/rest/v1/rpc/registry_search');
    expect(calls[0]![1].method).toBe('POST');
    expect(JSON.parse(calls[0]![1].body as string)).toEqual({ p_query: 'kod', p_tag: 'kod', p_limit: 200, p_offset: 0 });
    expect((calls[0]![1].headers as Record<string, string>).apikey).toBe('anon');
    await searchCommunity(config, {}, fake);
    expect(JSON.parse(calls[1]![1].body as string)).toEqual({ p_query: null, p_tag: null, p_limit: 30, p_offset: 0 });
    await getCommunity(config, '@ayşe', 'blog', 2, fake);
    expect(JSON.parse(calls[2]![1].body as string)).toEqual({ p_author: '@ayşe', p_slug: 'blog', p_version: 2 });
    expect(await getCommunity(config, 'a', '../x', undefined, fake)).toBeUndefined();
    expect(calls).toHaveLength(3);
  });

  it('loads a prompt or one of its versions by id for the Lab', async () => {
    const { calls, fake } = recorder([{ title: 'T', draft: { role: 'R' }, target: 'gpt' }]);
    expect(await fetchApprovedById(config, 'x;drop', undefined, fake)).toBeUndefined();
    expect(calls).toHaveLength(0);
    expect((await fetchApprovedById(config, ID, undefined, fake))?.target).toBe('gpt');
    expect(calls[0]![0]).toContain(`community_prompts?select=title,draft,target&status=eq.approved&id=eq.${ID}`);
    await fetchApprovedById(config, ID, 3, fake);
    expect(calls[1]![0]).toContain(`community_prompt_versions?select=title,draft,target&prompt_id=eq.${ID}&version=eq.3&status=eq.approved`);
  });

  it('fails on HTTP errors', async () => {
    const fail = (async () => new Response('x', { status: 500 })) as unknown as typeof fetch;
    await expect(searchCommunity(config, {}, fail)).rejects.toThrow('HTTP 500');
    expect(isCommunityId(ID)).toBe(true);
  });
});
