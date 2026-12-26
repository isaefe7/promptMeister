-- Community as a prompt registry (SyntaPrompt roadmap stage 14; owner decisions 07.12.2026):
--
-- * Versions: every share of a saved prompt is a version in public.community_prompt_versions. A new version waits
--   for review while the approved one stays public ("Onaylı sürüm yayında kalsın"). Approved versions are numbered
--   1, 2, 3… in the order they are approved; pending and rejected versions have no number.
-- * public.community_prompts is the published prompt ("package"): its title, draft, target and tags are those of
--   the latest approved version, `version` is that version's number (0 = never approved). Its status:
--   'pending' = never approved yet, 'approved' = public, 'rejected' = never approved or taken down.
-- * Address: @author/slug (slug from the title at the first share, never changes) for the CLI, MCP and extension.
-- * Tags: a fixed list in public.community_tags ("Sabit liste"), at most 3 per prompt. Add one in the SQL editor.
-- * Public reads: public.registry_search() and public.registry_get(), approved content only, no user ids.
-- * Existing shares become version 1 (approved ones) or a pending/rejected version.
-- * Privileged code lives in pm_internal (20261217192411); public functions are security invoker wrappers.
-- Runs once, after 20261217192411_restrict_prompt_rpc_access.sql.
set local lock_timeout = '4s';

-- Tags ---------------------------------------------------------------------------------------------------------

create table if not exists public.community_tags (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 30),
  name_tr text not null check (char_length(name_tr) between 1 and 40),
  name_en text not null check (char_length(name_en) between 1 and 40),
  sort smallint not null default 0
);

comment on table public.community_tags is 'Community tags (fixed list, managed in the SQL editor). Public.';

insert into public.community_tags (slug, name_tr, name_en, sort) values
  ('yazi', 'Yazı', 'Writing', 10),
  ('e-posta', 'E-posta', 'Email', 20),
  ('ozet', 'Özet', 'Summary', 30),
  ('ceviri', 'Çeviri', 'Translation', 40),
  ('kod', 'Kod', 'Code', 50),
  ('veri', 'Veri ve analiz', 'Data and analysis', 60),
  ('egitim', 'Eğitim', 'Education', 70),
  ('pazarlama', 'Pazarlama', 'Marketing', 80),
  ('sosyal-medya', 'Sosyal medya', 'Social media', 90),
  ('is', 'İş ve kariyer', 'Business and career', 100),
  ('arastirma', 'Araştırma', 'Research', 110),
  ('yaratici', 'Yaratıcı', 'Creative', 120),
  ('rol-yapma', 'Rol yapma', 'Role-play', 130),
  ('verimlilik', 'Verimlilik', 'Productivity', 140),
  ('diger', 'Diğer', 'Other', 150)
on conflict (slug) do nothing;

alter table public.community_tags enable row level security;
drop policy if exists "Anyone reads community tags" on public.community_tags;
create policy "Anyone reads community tags" on public.community_tags for select to anon, authenticated using (true);
revoke all on table public.community_tags from anon, authenticated;
grant select on table public.community_tags to anon, authenticated;

-- Tags must be distinct, known and at most 3. Security definer: callers need no grant on the table to check.
create or replace function pm_internal.community_tags_valid(p_tags text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(cardinality(p_tags), 0) <= 3
     and (select count(distinct t) from unnest(coalesce(p_tags, '{}'::text[])) t) = coalesce(cardinality(p_tags), 0)
     and not exists (
       select 1 from unnest(coalesce(p_tags, '{}'::text[])) t
        where not exists (select 1 from public.community_tags ct where ct.slug = t)
     );
$$;

revoke all on function pm_internal.community_tags_valid(text[]) from public, anon, authenticated;

-- Slug from a title: Turkish letters folded, anything else becomes "-", at most 60 characters.
create or replace function pm_internal.community_slug(p_title text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    nullif(
      left(
        btrim(regexp_replace(lower(translate(coalesce(p_title, ''), 'ÇçĞğİıÖöŞşÜüÂâÎîÛû', 'ccggiioossuuaaiiuu')), '[^a-z0-9]+', '-', 'g'), '-'),
        60
      ),
      ''
    ),
    'prompt'
  );
$$;

revoke all on function pm_internal.community_slug(text) from public, anon, authenticated;

-- Published prompts: new columns -----------------------------------------------------------------------------

alter table public.community_prompts add column if not exists slug text;
alter table public.community_prompts add column if not exists tags text[] not null default '{}';
alter table public.community_prompts add column if not exists version integer not null default 0 check (version >= 0);

-- Existing rows: slugs, unique per author (case-insensitive), in submission order.
do $$
declare
  r record;
  base text;
  candidate text;
  n integer;
begin
  for r in select id, author, title from public.community_prompts where slug is null order by submitted_at, id loop
    base := left(pm_internal.community_slug(r.title), 56);
    candidate := base;
    n := 1;
    while exists (select 1 from public.community_prompts where lower(author) = lower(r.author) and slug = candidate) loop
      n := n + 1;
      candidate := base || '-' || n;
    end loop;
    update public.community_prompts set slug = candidate where id = r.id;
  end loop;
end;
$$;

alter table public.community_prompts alter column slug set not null;
alter table public.community_prompts drop constraint if exists community_prompts_slug_check;
alter table public.community_prompts add constraint community_prompts_slug_check check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 64);
alter table public.community_prompts drop constraint if exists community_prompts_tags_check;
alter table public.community_prompts add constraint community_prompts_tags_check check (pm_internal.community_tags_valid(tags));
create unique index if not exists community_prompts_address on public.community_prompts (lower(author), slug);
create index if not exists community_prompts_tags on public.community_prompts using gin (tags);

-- Versions ---------------------------------------------------------------------------------------------------

create table if not exists public.community_prompt_versions (
  id uuid primary key default gen_random_uuid(),
  prompt_id uuid not null references public.community_prompts (id) on delete cascade,
  version integer check (version is null or version >= 1),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  draft jsonb not null check (jsonb_typeof(draft) = 'object' and pg_column_size(draft) <= 60000),
  target text not null default 'generic' check (target ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  tags text[] not null default '{}' check (pm_internal.community_tags_valid(tags)),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text check (review_note is null or char_length(review_note) <= 500),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  check ((status = 'approved') = (version is not null))
);

comment on table public.community_prompt_versions is
  'Every share of a Community prompt. Approved versions are numbered and public; one pending version per prompt.';

create unique index if not exists community_prompt_versions_number on public.community_prompt_versions (prompt_id, version) where version is not null;
create unique index if not exists community_prompt_versions_one_pending on public.community_prompt_versions (prompt_id) where status = 'pending';
create index if not exists community_prompt_versions_review on public.community_prompt_versions (status, submitted_at);

-- Existing shares: approved ones become version 1, others a pending or rejected version.
insert into public.community_prompt_versions (prompt_id, version, title, draft, target, tags, status, review_note, submitted_at, reviewed_at, reviewed_by)
select p.id, case when p.status = 'approved' then 1 end, p.title, p.draft, p.target, p.tags, p.status, p.review_note,
       p.submitted_at, p.reviewed_at, p.reviewed_by
  from public.community_prompts p
 where not exists (select 1 from public.community_prompt_versions v where v.prompt_id = p.id);
update public.community_prompts set version = 1 where status = 'approved' and version = 0;

alter table public.community_prompt_versions enable row level security;

-- True when the caller shared the prompt. Security definer: user_id is not readable through the API.
create or replace function pm_internal.owns_community_prompt(p_prompt uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.community_prompts where id = p_prompt and user_id = (select auth.uid()));
$$;

revoke all on function pm_internal.owns_community_prompt(uuid) from public, anon;
grant execute on function pm_internal.owns_community_prompt(uuid) to authenticated;

-- One SELECT policy per role, as on public.community_prompts.
create policy "Anyone reads approved versions of public prompts"
  on public.community_prompt_versions for select
  to anon
  using (
    status = 'approved'
    and exists (select 1 from public.community_prompts p where p.id = prompt_id and p.status = 'approved')
  );
create policy "Members see approved, owned or moderated versions"
  on public.community_prompt_versions for select
  to authenticated
  using (
    (status = 'approved' and exists (select 1 from public.community_prompts p where p.id = prompt_id and p.status = 'approved'))
    or pm_internal.owns_community_prompt(prompt_id)
    or (select pm_internal.is_admin())
  );
create index community_prompt_versions_reviewed_by on public.community_prompt_versions (reviewed_by);

-- The reviewer never leaves the database; the review note is for signed-in readers (RLS: author, administrators).
revoke all on table public.community_prompt_versions from anon, authenticated;
grant select (id, prompt_id, version, title, draft, target, tags, status, submitted_at, reviewed_at)
  on table public.community_prompt_versions to anon;
grant select (id, prompt_id, version, title, draft, target, tags, status, review_note, submitted_at, reviewed_at)
  on table public.community_prompt_versions to authenticated;

-- Column grants on the published prompts gain the new columns.
grant select (slug, tags, version) on table public.community_prompts to anon, authenticated;

-- Sharing ----------------------------------------------------------------------------------------------------

drop function public.share_lab_prompt(uuid);
drop function pm_internal.share_lab_prompt(uuid);

-- Shares one of the caller's saved prompts as a new version (replacing a version that is still waiting).
-- Returns the community_prompts id.
create or replace function pm_internal.share_lab_prompt(p_source uuid, p_tags text[] default '{}')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  src public.lab_prompts%rowtype;
  nick text;
  pkg public.community_prompts%rowtype;
  v_tags text[] := coalesce(p_tags, '{}'::text[]);
  base text;
  candidate text;
  n integer;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '42501', hint = 'not_authenticated';
  end if;
  select * into src from public.lab_prompts where id = p_source and user_id = uid;
  if not found then
    raise exception 'not_found' using errcode = 'P0002', hint = 'not_found';
  end if;
  select nickname into nick from public.nicknames where user_id = uid;
  if nick is null then
    raise exception 'nickname_required' using errcode = 'P0001', hint = 'nickname_required';
  end if;
  if not pm_internal.community_tags_valid(v_tags) then
    raise exception 'invalid_tags' using errcode = '22023', hint = 'invalid_tags';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('share:' || uid::text, 0));

  select * into pkg from public.community_prompts where source_id = p_source;

  if (select count(*) from public.community_prompt_versions v
        join public.community_prompts p on p.id = v.prompt_id
       where p.user_id = uid and v.status = 'pending' and p.source_id <> p_source) >= 5 then
    raise exception 'share_limit' using errcode = 'P0001', hint = 'share_limit';
  end if;

  if pkg.id is null then
    -- Serialises slug choice for one author.
    perform pg_advisory_xact_lock(hashtextextended('slug:' || lower(nick), 0));
    base := left(pm_internal.community_slug(src.title), 56);
    candidate := base;
    n := 1;
    while exists (select 1 from public.community_prompts where lower(author) = lower(nick) and slug = candidate) loop
      n := n + 1;
      candidate := base || '-' || n;
    end loop;
    insert into public.community_prompts (source_id, user_id, author, slug, title, draft, target, tags)
    values (src.id, uid, nick, candidate, src.title, src.draft, src.target, v_tags)
    returning * into pkg;
  else
    update public.community_prompts
       set author = nick,
           status = case when status = 'approved' then 'approved' else 'pending' end,
           review_note = case when status = 'approved' then review_note end,
           -- Not public yet: the snapshot shows the waiting version to the author and administrators.
           title = case when status = 'approved' then title else src.title end,
           draft = case when status = 'approved' then draft else src.draft end,
           target = case when status = 'approved' then target else src.target end,
           tags = case when status = 'approved' then tags else v_tags end,
           submitted_at = now()
     where id = pkg.id;
  end if;

  update public.community_prompt_versions
     set title = src.title, draft = src.draft, target = src.target, tags = v_tags, submitted_at = now()
   where prompt_id = pkg.id and status = 'pending';
  if not found then
    insert into public.community_prompt_versions (prompt_id, title, draft, target, tags)
    values (pkg.id, src.title, src.draft, src.target, v_tags);
  end if;
  return pkg.id;
end;
$$;

revoke all on function pm_internal.share_lab_prompt(uuid, text[]) from public, anon, authenticated, service_role;
grant execute on function pm_internal.share_lab_prompt(uuid, text[]) to authenticated, service_role;
create function public.share_lab_prompt(p_source uuid, p_tags text[] default '{}') returns uuid
language sql volatile security invoker set search_path = ''
as $$ select pm_internal.share_lab_prompt($1, $2); $$;
revoke all on function public.share_lab_prompt(uuid, text[]) from public, anon, authenticated, service_role;
grant execute on function public.share_lab_prompt(uuid, text[]) to authenticated, service_role;

-- Approves or rejects a waiting version (administrators only). Approving numbers it and publishes it.
create or replace function pm_internal.review_community_version(p_version uuid, p_decision text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.community_prompt_versions%rowtype;
  note text := nullif(left(btrim(coalesce(p_note, '')), 500), '');
  next_number integer;
begin
  if not pm_internal.is_admin() then
    raise exception 'not_admin' using errcode = '42501', hint = 'not_admin';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'invalid_decision' using errcode = '22023', hint = 'invalid_decision';
  end if;
  select * into v from public.community_prompt_versions where id = p_version and status = 'pending' for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002', hint = 'not_found';
  end if;
  perform 1 from public.community_prompts where id = v.prompt_id for update;

  if p_decision = 'approved' then
    select coalesce(max(version), 0) + 1 into next_number from public.community_prompt_versions where prompt_id = v.prompt_id;
    update public.community_prompt_versions
       set status = 'approved', version = next_number, review_note = null, reviewed_at = now(), reviewed_by = (select auth.uid())
     where id = v.id;
    update public.community_prompts
       set status = 'approved', version = next_number, title = v.title, draft = v.draft, target = v.target, tags = v.tags,
           review_note = null, reviewed_at = now(), reviewed_by = (select auth.uid())
     where id = v.prompt_id;
  else
    update public.community_prompt_versions
       set status = 'rejected', review_note = note, reviewed_at = now(), reviewed_by = (select auth.uid())
     where id = v.id;
    -- A prompt that was never public is rejected as a whole; a public one keeps its approved version.
    update public.community_prompts
       set status = 'rejected', review_note = note, reviewed_at = now(), reviewed_by = (select auth.uid())
     where id = v.prompt_id and status = 'pending';
  end if;
end;
$$;

revoke all on function pm_internal.review_community_version(uuid, text, text) from public, anon, authenticated, service_role;
grant execute on function pm_internal.review_community_version(uuid, text, text) to authenticated, service_role;
create function public.review_community_version(p_version uuid, p_decision text, p_note text default null) returns void
language sql volatile security invoker set search_path = ''
as $$ select pm_internal.review_community_version($1, $2, $3); $$;
revoke all on function public.review_community_version(uuid, text, text) from public, anon, authenticated, service_role;
grant execute on function public.review_community_version(uuid, text, text) to authenticated, service_role;

-- Takes a public prompt down ('rejected', with a note for the author) or puts its approved version back up
-- ('approved'). Waiting versions are reviewed with public.review_community_version().
create or replace function pm_internal.review_community_prompt(p_id uuid, p_decision text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not pm_internal.is_admin() then
    raise exception 'not_admin' using errcode = '42501', hint = 'not_admin';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'invalid_decision' using errcode = '22023', hint = 'invalid_decision';
  end if;
  if p_decision = 'approved' then
    update public.community_prompts
       set status = 'approved', review_note = null, reviewed_at = now(), reviewed_by = (select auth.uid())
     where id = p_id and version > 0;
  else
    update public.community_prompts
       set status = 'rejected',
           review_note = nullif(left(btrim(coalesce(p_note, '')), 500), ''),
           reviewed_at = now(),
           reviewed_by = (select auth.uid())
     where id = p_id;
  end if;
  if not found then
    raise exception 'not_found' using errcode = 'P0002', hint = 'not_found';
  end if;
end;
$$;

revoke all on function pm_internal.review_community_prompt(uuid, text, text) from public, anon, authenticated, service_role;
grant execute on function pm_internal.review_community_prompt(uuid, text, text) to authenticated, service_role;

-- Public registry reads (CLI, MCP, extension, Community page) ------------------------------------------------
-- Security invoker: RLS and column grants apply; the explicit status filters keep authors' and administrators'
-- extra rows out of public results. Search folds Turkish letters, so "isik" finds "Işık" and the reverse.

create or replace function public.registry_search(
  p_query text default null,
  p_tag text default null,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (id uuid, author text, slug text, title text, tags text[], target text, version integer, reviewed_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  with q as (
    select '%' || replace(replace(replace(lower(translate(btrim(coalesce(p_query, '')), 'ÇçĞğİıÖöŞşÜüÂâÎîÛû', 'ccggiioossuuaaiiuu')), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pattern
  )
  select p.id, p.author, p.slug, p.title, p.tags, p.target, p.version, p.reviewed_at
    from public.community_prompts p, q
   where p.status = 'approved'
     and (p_tag is null or p_tag = '' or p.tags @> array[p_tag])
     and (
       q.pattern = '%%'
       or lower(translate(p.title, 'ÇçĞğİıÖöŞşÜüÂâÎîÛû', 'ccggiioossuuaaiiuu')) like q.pattern
       or lower(translate(p.author, 'ÇçĞğİıÖöŞşÜüÂâÎîÛû', 'ccggiioossuuaaiiuu')) like q.pattern
       or p.slug like q.pattern
       or lower(translate(p.draft::text, 'ÇçĞğİıÖöŞşÜüÂâÎîÛû', 'ccggiioossuuaaiiuu')) like q.pattern
     )
   order by p.reviewed_at desc nulls last, p.id
   limit greatest(1, least(coalesce(p_limit, 50), 200))
  offset greatest(0, coalesce(p_offset, 0));
$$;

revoke all on function public.registry_search(text, text, integer, integer) from public;
grant execute on function public.registry_search(text, text, integer, integer) to anon, authenticated;

-- One public prompt by address (author case-insensitive), at its latest or a given approved version, with the
-- list of approved versions. Null when there is none.
create or replace function public.registry_get(p_author text, p_slug text, p_version integer default null)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
           'id', p.id,
           'author', p.author,
           'slug', p.slug,
           'title', coalesce(v.title, p.title),
           'tags', to_jsonb(coalesce(v.tags, p.tags)),
           'target', coalesce(v.target, p.target),
           'version', coalesce(v.version, p.version),
           'latest', p.version,
           'reviewed_at', coalesce(v.reviewed_at, p.reviewed_at),
           'draft', coalesce(v.draft, p.draft),
           'versions', coalesce((
             select jsonb_agg(jsonb_build_object('version', x.version, 'title', x.title, 'reviewed_at', x.reviewed_at) order by x.version desc)
               from public.community_prompt_versions x
              where x.prompt_id = p.id and x.status = 'approved'
           ), '[]'::jsonb)
         )
    from public.community_prompts p
    left join public.community_prompt_versions v
      on p_version is not null and v.prompt_id = p.id and v.version = p_version and v.status = 'approved'
   where p.status = 'approved'
     and lower(p.author) = lower(btrim(coalesce(p_author, ''), ' @'))
     and p.slug = lower(btrim(coalesce(p_slug, '')))
     and (p_version is null or v.id is not null);
$$;

revoke all on function public.registry_get(text, text, integer) from public;
grant execute on function public.registry_get(text, text, integer) to anon, authenticated;

notify pgrst, 'reload schema';
