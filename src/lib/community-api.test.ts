import { describe, expect, it } from 'vitest';
import { fetchApproved, fetchApprovedById, isCommunityId, parseCommunityRows, searchText } from './community-api';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const config = { url: 'https://x.supabase.co', anonKey: 'anon' };

describe('community api', () => {
  it('matches English I and Turkish dotted and dotless I on the appropriate pages', () => {
    const [row] = parseCommunityRows([{ id: ID, author: 'Işık', title: 'Invoice İzin', draft: {} }]);
    expect(searchText(row!, 'en-GB')).toContain('invoice');
    expect(searchText(row!, 'tr-TR')).toContain('izin isik');
  });
  it('keeps only well-formed rows and reduces drafts', () => {
    const rows = parseCommunityRows([
      { id: ID, author: 'ayse', title: 'T', draft: { role: 'R', evil: 1 }, target: 'claude', reviewed_at: '2026-12-07' },
      { id: 'nope', author: 'x', title: 'y' },
      null,
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.draft.role).toBe('R');
    expect(rows[0]!.draft).not.toHaveProperty('evil');
    expect(parseCommunityRows({})).toEqual([]);
  });
  it('asks only for approved rows with the public columns and the anon key', async () => {
    const calls: [string, RequestInit][] = [];
    const fake = (async (url: string, init: RequestInit) => {
      calls.push([url, init]);
      return new Response(JSON.stringify([]), { status: 200 });
    }) as unknown as typeof fetch;
    await fetchApproved(config, 10, fake);
    expect(calls[0]![0]).toBe('https://x.supabase.co/rest/v1/community_prompts?select=id,author,title,draft,target,reviewed_at&status=eq.approved&order=reviewed_at.desc&limit=10');
    expect((calls[0]![1].headers as Record<string, string>).apikey).toBe('anon');
    expect(await fetchApprovedById(config, 'x;drop', fake)).toBeUndefined();
    expect(calls).toHaveLength(1);
    await fetchApprovedById(config, ID, fake);
    expect(calls[1]![0]).toContain(`id=eq.${ID}`);
  });
  it('fails on HTTP errors and searches Turkish text', async () => {
    const fail = (async () => new Response('x', { status: 500 })) as unknown as typeof fetch;
    await expect(fetchApproved(config, 10, fail)).rejects.toThrow('HTTP 500');
    expect(isCommunityId(ID)).toBe(true);
    const [p] = parseCommunityRows([{ id: ID, author: 'İlkay', title: 'Işık', draft: {} }]);
    expect(searchText(p!)).toContain('ilkay');
  });
});
