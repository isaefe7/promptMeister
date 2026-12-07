-- Sharing saved Lab prompts to Community, with pre-approval moderation (owner decision 07.12.2026: "Önce onay").
--
-- * A user shares one of their saved prompts (public.lab_prompts) with public.share_lab_prompt(). That copies the
--   prompt (a snapshot: later edits of the private copy do not change it) into public.community_prompts as
--   'pending'. Sharing it again replaces the snapshot and sends it back to 'pending'.
-- * An administrator approves or rejects it with public.review_community_prompt(); a rejection may carry a note
--   that only the author sees. Only 'approved' rows are public.
-- * Public readers see the author's nickname (copied at share time), the title, the prompt and the target model;
--   never the user id. The author can withdraw a share by deleting the row; deleting the saved prompt or the
--   account deletes the share too.
-- * Administrators are listed in public.admins, which nobody can read or change through the API. Add one in the
--   SQL editor:  insert into public.admins (user_id) values ('<auth.users id>');
-- * Limits: 5 shares waiting for review per user.
-- NOT YET APPLIED to the project: the owner applies it after 20261207150000_lab_prompts.sql.

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.admins is 'Prompt Meister administrators (Community moderation). Managed in the SQL editor only.';

alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create table if not exists public.community_prompts (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null unique references public.lab_prompts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  author text not null check (char_length(author) between 1 and 40),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  draft jsonb not null check (jsonb_typeof(draft) = 'object' and pg_column_size(draft) <= 60000),
  target text not null default 'generic' check (target ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text check (review_note is null or char_length(review_note) <= 500),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null
);

comment on table public.community_prompts is
  'Lab prompts shared to Community. Public only when approved by an administrator (public.review_community_prompt).';

create index if not exists community_prompts_public on public.community_prompts (status, reviewed_at desc);
create index if not exists community_prompts_user on public.community_prompts (user_id);

alter table public.community_prompts enable row level security;

drop policy if exists "Anyone reads approved community prompts" on public.community_prompts;
create policy "Anyone reads approved community prompts"
  on public.community_prompts for select
  to anon, authenticated
  using (status = 'approved');

drop policy if exists "Authors read their own shares" on public.community_prompts;
create policy "Authors read their own shares"
  on public.community_prompts for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Administrators read every share" on public.community_prompts;
create policy "Administrators read every share"
  on public.community_prompts for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "Authors withdraw their own shares" on public.community_prompts;
create policy "Authors withdraw their own shares"
  on public.community_prompts for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- Column privileges: the user id and the reviewer never leave the database; the review note is for signed-in
-- readers only (RLS limits it to the author and administrators). Writes go through the functions below.
revoke all on table public.community_prompts from anon, authenticated;
grant select (id, author, title, draft, target, status, submitted_at, reviewed_at) on table public.community_prompts to anon;
grant select (id, source_id, author, title, draft, target, status, review_note, submitted_at, reviewed_at)
  on table public.community_prompts to authenticated;
grant delete on table public.community_prompts to authenticated;

-- Shares (or re-shares) one of the caller's saved prompts. Returns the community_prompts id.
create or replace function public.share_lab_prompt(p_source uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  src public.lab_prompts%rowtype;
  nick text;
  result uuid;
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
  perform pg_advisory_xact_lock(hashtextextended('share:' || uid::text, 0));
  if (select count(*) from public.community_prompts
      where user_id = uid and status = 'pending' and source_id <> p_source) >= 5 then
    raise exception 'share_limit' using errcode = 'P0001', hint = 'share_limit';
  end if;

  insert into public.community_prompts (source_id, user_id, author, title, draft, target)
  values (src.id, uid, nick, src.title, src.draft, src.target)
  on conflict (source_id) do update
    set author = excluded.author,
        title = excluded.title,
        draft = excluded.draft,
        target = excluded.target,
        status = 'pending',
        review_note = null,
        submitted_at = now(),
        reviewed_at = null,
        reviewed_by = null
  returning id into result;
  return result;
end;
$$;

revoke all on function public.share_lab_prompt(uuid) from public, anon;
grant execute on function public.share_lab_prompt(uuid) to authenticated;

-- Approves or rejects a share (administrators only). An approved share can be taken down by rejecting it.
create or replace function public.review_community_prompt(p_id uuid, p_decision text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not_admin' using errcode = '42501', hint = 'not_admin';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'invalid_decision' using errcode = '22023', hint = 'invalid_decision';
  end if;
  update public.community_prompts
     set status = p_decision,
         review_note = case when p_decision = 'rejected' then nullif(left(btrim(coalesce(p_note, '')), 500), '') end,
         reviewed_at = now(),
         reviewed_by = (select auth.uid())
   where id = p_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0002', hint = 'not_found';
  end if;
end;
$$;

revoke all on function public.review_community_prompt(uuid, text, text) from public, anon;
grant execute on function public.review_community_prompt(uuid, text, text) to authenticated;
