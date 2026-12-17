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

it('preserves the thirteen applied migration IDs and their SQL', () => {
  const history: { version: string; name: string; digest: string }[] =
    JSON.parse(readFileSync('supabase/checks/history.json', 'utf8'));
  expect(history).toHaveLength(13);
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
    await db.exec(`reset role; set role authenticated; set test.uid = '${alice}';`);
    expect(await rows('select public.is_admin() as ok')).toEqual([{ ok: false }]);
    await db.exec("insert into public.lab_prompts(title,draft) values ('private','{}'), ('published','{}')");
    await db.exec(`reset role;
      insert into public.community_prompts(source_id,user_id,author,title,draft,status)
      select id,user_id,'Alice',title,draft,case when title='published' then 'approved' else 'pending' end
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
