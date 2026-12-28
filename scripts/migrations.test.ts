import { createHash } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { it, expect } from 'vitest';

// Only the Supabase objects used by the project migrations. No server or user data.
const bootstrap = `
create schema auth;create schema storage;create role anon;create role authenticated;create role service_role;
-- This shared project also has a pre-existing table belonging to another app.
create table public.user_schedules(user_id uuid);
create table auth.users(id uuid primary key, raw_user_meta_data jsonb,raw_app_meta_data jsonb,created_at timestamptz,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql as 'select null::uuid';
create function auth.jwt() returns jsonb language sql as 'select null::jsonb';
create table storage.objects(bucket_id text,name text);
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create function storage.foldername(text) returns text[] language sql as 'select null::text[]';
`;

it('preserves the fourteen applied migration IDs and their SQL', () => {
  const history: { version: string; name: string; digest: string }[] =
    JSON.parse(readFileSync('supabase/checks/history.json', 'utf8'));
  expect(history).toHaveLength(14);
  const dir = 'supabase/migrations/';
  const names = history.map(row => row.version + '_' + row.name + '.sql');
  expect(readdirSync(dir).filter(f => f.endsWith('.sql')).sort().slice(0, names.length)).toEqual(names);
  for (const row of history) {
    const sql = readFileSync(dir + row.version + '_' + row.name + '.sql', 'utf8');
    const normal = sql.replaceAll('\r\n', '\n').replace(/\n+$/, '');
    expect(createHash('md5').update(normal).digest('hex'), row.name).toBe(row.digest);
  }
});

it('replays the Prompt Meister baseline and all subsequent migrations in memory', async () => {
  const db = new PGlite();
  try {
    await db.exec(bootstrap);
    const dir = 'supabase/migrations/';
    const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
    expect(new Set(files.map((f) => f.slice(0, 14))).size).toBe(files.length);
    for (const file of files) {
      await db.exec(readFileSync(dir + file, 'utf8'));
      if (file === '20261209105115_profile_status_and_appearance.sql') {
        const query = readFileSync('supabase/checks/baseline.sql', 'utf8');
        const expected = JSON.parse(readFileSync('supabase/checks/baseline.json', 'utf8'));
        expect((await db.query(query)).rows).toEqual(expected);
      }
    }
    expect(files).toContain('20261209105115_profile_status_and_appearance.sql');
    // Exercise RLS as real PostgreSQL roles against synthetic data only.
    const alice = '10000000-0000-4000-8000-000000000001';
    const bob = '10000000-0000-4000-8000-000000000002';
    await db.exec(`
      grant usage on schema auth to anon, authenticated;
      create or replace function auth.uid() returns uuid language sql stable
        as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
      insert into auth.users(id) values ('${alice}'), ('${bob}');
      insert into public.admins(user_id) values ('${bob}');
      set role anon;
    `);
    const rows = async (sql: string) => (await db.query(sql)).rows;
    expect(await rows("select public.nickname_available('Sample123') as ok")).toEqual([{ ok: true }]);
    expect(await rows("select has_function_privilege(current_user,'public.delete_own_account()','execute') as ok")).toEqual([{ ok: false }]);
    await expect(rows('select * from public.admins')).rejects.toThrow();
    const reserve = () => rows('select public.reserve_arena(100) as status');
    await expect(reserve()).rejects.toThrow();
    await db.exec(`reset role; set role authenticated; set test.uid = '${alice}';`);
    expect(await reserve()).toEqual([{status:'denied'}]);
    await expect(rows("select pm_internal.reserve_arena()")).rejects.toThrow();
    await expect(rows("select * from pm_internal.arena_budget")).rejects.toThrow();
    await expect(rows("update pm_internal.arena_budget set daily_limit=99999")).rejects.toThrow();
    const header = async (key: string) => db.query(
      "select set_config('request.headers',$1,false)", [JSON.stringify({'x-arena-key':key})]);
    await db.exec(`reset role;
      update pm_internal.arena_budget set worker_key_hash=sha256(convert_to(repeat('a',64),'UTF8'));
      set role authenticated;`);
    await header('b'.repeat(64));
    expect(await reserve()).toEqual([{status:'denied'}]);
    await header('a'.repeat(64));
    expect(await reserve()).toEqual([{status:'budget'}]);
    await db.exec("reset role; update pm_internal.arena_budget set daily_limit=200; set role authenticated");
    expect(await rows("select public.reserve_arena(-1) as status")).toEqual([{status:'denied'}]);
    expect(await reserve()).toEqual([{status:'quota'}]);
    await db.exec("reset role; update auth.users set email_confirmed_at=now(); set role authenticated");
    expect(await reserve()).toEqual([{status:'reserved'}]);
    expect(await reserve()).toEqual([{status:'quota'}]);
    await expect(rows('select * from pm_internal.arena_quota')).rejects.toThrow();
    await expect(rows('delete from pm_internal.arena_quota')).rejects.toThrow();
    await db.exec("reset role; update pm_internal.arena_quota set comparisons=5,last_request=now()-interval '1 hour'; set role authenticated");
    expect(await reserve()).toEqual([{status:'quota'}]);
    await db.exec(`set test.uid = '${bob}'`);
    expect(await reserve()).toEqual([{status:'reserved'}]);
    expect(await reserve()).toEqual([{status:'budget'}]);
    await db.exec("reset role");
    expect(await rows("select reserved::int from pm_internal.arena_budget")).toEqual([{reserved:200}]);
    await db.exec(`update pm_internal.arena_quota set usage_day=usage_day-1,last_request=now()-interval '1 day';
      update pm_internal.arena_budget set usage_day=usage_day-1, daily_limit=100;
      set role authenticated;`);
    expect(await reserve()).toEqual([{status:'reserved'}]);
    await db.exec(`set test.uid = '${alice}'`);
    expect(await reserve()).toEqual([{status:'budget'}]);
    await db.exec('reset role');
    expect(await rows("select reserved::int from pm_internal.arena_budget")).toEqual([{reserved:100}]);
    expect(await rows(`select comparisons from pm_internal.arena_quota where user_id='${alice}'`)).toEqual([{comparisons:5}]);
    await db.exec('set role authenticated');
    expect(await rows('select public.is_admin() as ok')).toEqual([{ ok: false }]);
    await db.exec("insert into public.lab_prompts(title,draft) values ('private','{}'), ('published','{}')");
    await db.exec(`reset role;
      insert into public.community_prompts(source_id,user_id,author,slug,title,draft,status)
      select id,user_id,'Alice',title,title,draft,case when title='published' then 'approved' else 'pending' end
      from public.lab_prompts;
      set role authenticated;`);
    expect(await rows('select title from public.community_prompts')).toHaveLength(2);
    await db.exec(`set test.uid = '${bob}'`);
    expect(await rows('select public.is_admin() as ok')).toEqual([{ ok: true }]);
    expect(await rows('select title from public.community_prompts')).toHaveLength(2);
    expect(await rows('select title from public.lab_prompts')).toEqual([]);
    await db.exec("set test.uid = '10000000-0000-4000-8000-000000000003'");
    expect(await rows('select title from public.community_prompts')).toEqual([{ title: 'published' }]);
    await db.exec('reset role; set role anon');
    expect(await rows('select title from public.community_prompts')).toEqual([{ title: 'published' }]);
    await db.exec('reset role');
    expect(await rows("select proname from pg_proc where pronamespace='public'::regnamespace and prosecdef and (has_function_privilege('anon',oid,'execute') or has_function_privilege('authenticated',oid,'execute'))")).toEqual([]);
  } finally {
    await db.close();
  }
}, 60000);

it('versions, reviews and publishes community prompts without exposing private data', async () => {
  const db = new PGlite();
  try {
    await db.exec(bootstrap);
    const dir = 'supabase/migrations/';
    const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
    const registry = files.find((f) => f.endsWith('_community_registry.sql'))!;
    for (const f of files.filter((f) => f < registry)) await db.exec(readFileSync(dir + f, 'utf8'));
    const [alice, bob, carol] = [1, 2, 3].map((n) => `10000000-0000-4000-8000-00000000000${n}`);
    await db.exec(`
      grant usage on schema auth to anon, authenticated;
      create or replace function auth.uid() returns uuid language sql stable
        as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
      insert into auth.users(id) values ('${alice}'), ('${bob}'), ('${carol}');
      insert into public.admins(user_id) values ('${bob}');
      insert into public.nicknames(user_id,nickname,nickname_key) values ('${alice}','Alice','alice');
    `);
    const rows = async (sql: string) => (await db.query<Record<string, unknown>>(sql)).rows;
    const as = (uid?: string) => db.exec(`reset role; set test.uid = '${uid ?? ''}'; set role ${uid ? 'authenticated' : 'anon'};`);
    // Shares that exist before the migration keep their state; equal titles get distinct addresses.
    await as(alice);
    await db.exec(`insert into public.lab_prompts(title,draft) values ('Işık Raporu','{"role":"Eski"}'), ('Işık raporu','{}')`);
    await db.exec(`reset role; insert into public.community_prompts(source_id,user_id,author,title,draft,status)
      select id,user_id,'Alice',title,draft,case when title='Işık Raporu' then 'approved' else 'pending' end from public.lab_prompts;`);
    await db.exec(readFileSync(dir + registry, 'utf8'));
    expect(await rows('select status, version from public.community_prompts order by version')).toEqual([{ status: 'pending', version: 0 }, { status: 'approved', version: 1 }]);
    expect((await rows('select slug from public.community_prompts order by slug')).map((r) => r.slug)).toEqual(['isik-raporu', 'isik-raporu-2']);
    const [{ source, slug }] = await rows("select source_id as source, slug from public.community_prompts where status='approved'") as [{ source: string; slug: string }];

    await as();
    for (const q of ['isik', 'IŞIK', 'ışık', 'eski']) expect(await rows(`select slug from public.registry_search('${q}')`), q).toEqual([{ slug }]);
    for (const q of ['%', '_', 'yok']) expect(await rows(`select slug from public.registry_search('${q}')`), q).toEqual([]);
    await expect(rows('select user_id from public.community_prompts')).rejects.toThrow();
    await expect(rows('select reviewed_by from public.community_prompt_versions')).rejects.toThrow();
    await expect(rows('select review_note from public.community_prompt_versions')).rejects.toThrow();
    await expect(rows(`select public.share_lab_prompt('${source}')`)).rejects.toThrow();

    // A new version waits while the approved one stays public.
    await as(alice);
    await db.exec(`update public.lab_prompts set draft='{"role":"Yeni"}' where id='${source}'`);
    await expect(rows(`select public.share_lab_prompt('${source}','{bilinmeyen}')`)).rejects.toThrow('invalid_tags');
    await expect(rows(`select public.share_lab_prompt('${source}','{kod,kod}')`)).rejects.toThrow('invalid_tags');
    await rows(`select public.share_lab_prompt('${source}','{kod}')`);
    await rows(`select public.share_lab_prompt('${source}','{kod,veri}')`);
    const waiting = await rows("select id from public.community_prompt_versions where status='pending' and tags @> '{kod}'");
    expect(waiting).toHaveLength(1);
    const id = waiting[0]!.id;
    await expect(rows(`select public.review_community_version('${id}','approved')`)).rejects.toThrow('not_admin');
    const get = async (v = 'null') => (await rows(`select public.registry_get('@alice','${slug}',${v}) as p`))[0]!.p as { version: number; draft: { role: string }; versions: unknown[] } | null;
    await as(carol);
    expect(await rows("select id from public.community_prompt_versions where status='pending'")).toEqual([]);
    await expect(rows(`select public.share_lab_prompt('${source}')`)).rejects.toThrow('not_found');
    await as();
    expect(await get()).toMatchObject({ version: 1, draft: { role: 'Eski' } });

    await as(bob);
    await rows(`select public.review_community_version('${id}','approved')`);
    await as();
    expect(await get()).toMatchObject({ version: 2, draft: { role: 'Yeni' } });
    expect((await get())!.versions).toHaveLength(2);
    expect(await get('1')).toMatchObject({ version: 1, draft: { role: 'Eski' } });
    expect(await get('9')).toBeNull();
    expect(await rows("select slug from public.registry_search(null,'veri')")).toEqual([{ slug }]);

    // Taking a prompt down hides every version; the author can then withdraw it entirely.
    await as(bob);
    const pkg = (await rows(`select id from public.community_prompts where slug='${slug}'`))[0]!.id;
    await rows(`select public.review_community_prompt('${pkg}','rejected','not')`);
    await as();
    expect(await get()).toBeNull();
    expect(await rows('select id from public.community_prompt_versions')).toEqual([]);
    await as(alice);
    await db.exec(`delete from public.community_prompts where id='${pkg}'`);
    await db.exec('reset role');
    expect(await rows(`select 1 from public.community_prompt_versions where prompt_id='${pkg}'`)).toEqual([]);
    expect(await rows("select proname from pg_proc where pronamespace='public'::regnamespace and prosecdef and (has_function_privilege('anon',oid,'execute') or has_function_privilege('authenticated',oid,'execute'))")).toEqual([]);
  } finally {
    await db.close();
  }
}, 60000);
