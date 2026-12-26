import { describe, expect, it } from 'vitest';
import { check } from '@syntaprompt/core';
import { draftToUpm, fresh, getSaved, listCommunity, MeisterError, sanitizeDraft, signIn, type Session } from '../src/meister.js';

const cfg = { url: 'https://p.supabase.co', key: 'sb_publishable_x' };
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

function fake(responses: [RegExp, number, unknown][]) {
  const calls: { url: string; init: RequestInit }[] = [];
  const f = (async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    const hit = responses.find(([re]) => re.test(url));
    if (!hit) throw new TypeError('Failed to fetch');
    return new Response(JSON.stringify(hit[2]), { status: hit[1] });
  }) as unknown as typeof fetch;
  return { f, calls };
}

describe('Lab draft to .upm', () => {
  it('builds a valid module with levels, exit path, input and variables', () => {
    const upm = draftToUpm(
      {
        title: 'Haftalık özet',
        role: 'Editörsün.',
        context: 'Okur yöneticiler.',
        instructions: 'Ana sorunu bul.\nÇözümleri özetle.',
        constraints: '120 kelimeyi geçme.\nMUST NOT: Uydurma rakam',
        outputFormat: 'İki başlık.',
        exitPath: 'Bilgi yoksa belirt.',
        input: '<metin>\n{{metin}}\n</metin>',
        examples: [{ input: 'a', output: 'b' }, { input: 1, output: null }],
        evil: '<script>',
      },
      'Yedek ad',
    )!;
    const r = check(upm);
    expect(r.ok).toBe(true);
    expect(r.document!.meta).toMatchObject({ id: 'haftalik-ozet', name: 'Haftalık özet' });
    expect(upm).toContain('- MUST NOT: Uydurma rakam');
    expect(upm).toContain('- MUST: Bilgi yoksa belirt.');
    expect(upm).toContain('1. Ana sorunu bul.');
    expect(Object.keys(r.document!.meta.variables!)).toEqual(['metin']);
  });
  it('refuses drafts without a task and reduces untrusted data', () => {
    expect(draftToUpm({ role: 'R' }, 'x')).toBeUndefined();
    expect(sanitizeDraft('nope').title).toBe('');
    expect(sanitizeDraft({ examples: Array(9).fill({ input: 'a', output: 'b' }) }).examples).toHaveLength(6);
  });
});

describe('REST', () => {
  it('lists approved Community prompts with the publishable key', async () => {
    const { f, calls } = fake([[/community_prompts/, 200, [{ id: ID, title: 'T', author: 'ayse', reviewed_at: 'd' }, { id: 'bad', title: 'x' }]]]);
    expect(await listCommunity(cfg, f)).toEqual([{ id: ID, title: 'T', author: 'ayse', date: 'd' }]);
    expect(calls[0]!.url).toContain('status=eq.approved');
    expect((calls[0]!.init.headers as Record<string, string>).apikey).toBe('sb_publishable_x');
  });
  it('reads saved prompts with the user token and rejects bad ids', async () => {
    const s: Session = { access_token: 'tok', refresh_token: 'r', expires_at: 9e9, email: 'a@b.c' };
    const { f, calls } = fake([[/lab_prompts/, 200, [{ title: 'T', draft: {} }]]]);
    expect(await getSaved(cfg, s, ID, f)).toEqual({ title: 'T', draft: {} });
    expect((calls[0]!.init.headers as Record<string, string>).authorization).toBe('Bearer tok');
    await expect(getSaved(cfg, s, '1;drop', f)).rejects.toMatchObject({ code: 'invalid' });
  });
  it('signs in, refreshes near expiry and maps errors', async () => {
    const ok = fake([[/grant_type=password/, 200, { access_token: 'a', refresh_token: 'r', expires_in: 3600, user: { email: 'a@b.c' } }], [/grant_type=refresh_token/, 200, { access_token: 'a2', refresh_token: 'r2', expires_at: 123 }]]);
    const s = await signIn(cfg, 'a@b.c', 'pw', ok.f);
    expect(s).toMatchObject({ access_token: 'a', email: 'a@b.c' });
    expect(JSON.parse(String(ok.calls[0]!.init.body))).toEqual({ email: 'a@b.c', password: 'pw' });
    expect(await fresh(cfg, s, ok.f)).toBe(s);
    expect(await fresh(cfg, { ...s, expires_at: 10 }, ok.f, 100)).toMatchObject({ access_token: 'a2', email: 'a@b.c' });
    await expect(signIn(cfg, 'a@b.c', 'x', fake([[/token/, 400, { error: 'invalid_grant' }]]).f)).rejects.toMatchObject({ code: 'auth' });
    await expect(listCommunity(cfg, fake([]).f)).rejects.toBeInstanceOf(MeisterError);
    await expect(listCommunity(cfg, fake([]).f)).rejects.toMatchObject({ code: 'network' });
  });
});
