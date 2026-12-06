-- Unique nicknames (owner decision 06.12.2026: "benzer adlar istemiyoruz", no look-alike names).
--
-- Two nicknames count as the same when their key is equal. The key:
--   * folds Turkish letters to ASCII and ignores case: İ I ı i -> i, Ç ç -> c, Ğ ğ -> g, Ö ö -> o, Ş ş -> s, Ü ü -> u
--     (plus Â/Î/Û), so "Çağrı", "cagri" and "ÇAĞRI" collide;
--   * ignores the separators allowed in nicknames (. _ -), so "ali.veli", "Ali_Veli" and "aliveli" collide.
--
-- The nickname itself stays in auth.users.raw_user_meta_data (sign-up sends it there). A trigger copies it
-- into public.nicknames, whose unique key makes a taken name fail the sign-up (or a later metadata change)
-- atomically. The sign-up form asks public.nickname_available() first so visitors get a clear message.
-- Applied to the project with the Supabase MCP on 06.12.2026.

create or replace function public.nickname_key(p_nickname text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
    lower(translate(btrim(p_nickname), 'İIıÇçĞğÖöŞşÜüÂâÎîÛû', 'iiiccggoossuuaaiiuu')),
    '[._-]', '', 'g'
  );
$$;

comment on function public.nickname_key(text) is
  'Comparison key for nicknames: Turkish letters folded to ASCII, lower case, . _ - removed.';

create table if not exists public.nicknames (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 3 and 20 and nickname !~ '[[:space:]]'),
  nickname_key text not null unique,
  created_at timestamptz not null default now()
);

comment on table public.nicknames is
  'One nickname per user, unique by nickname_key. Written only by the trigger on auth.users.';

-- Row Level Security: a signed-in user may read only their own row; nobody writes through the API.
alter table public.nicknames enable row level security;

drop policy if exists "Users can read their own nickname" on public.nicknames;
create policy "Users can read their own nickname"
  on public.nicknames for select
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on table public.nicknames from anon;
revoke insert, update, delete, truncate on table public.nicknames from authenticated;

-- Copies raw_user_meta_data.nickname into public.nicknames on sign-up and on later metadata changes.
-- A taken key raises, which rolls back the whole auth.users write.
create or replace function public.sync_nickname()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  nick text := nullif(btrim(new.raw_user_meta_data ->> 'nickname'), '');
begin
  if nick is null then
    return new; -- Google/GitHub sign-ups and other apps on this project have no nickname.
  end if;
  insert into public.nicknames (user_id, nickname, nickname_key)
  values (new.id, nick, public.nickname_key(nick))
  on conflict (user_id) do update
    set nickname = excluded.nickname, nickname_key = excluded.nickname_key;
  return new;
exception
  when unique_violation then
    raise exception 'nickname_taken' using errcode = '23505', hint = 'nickname_taken';
end;
$$;

drop trigger if exists on_auth_user_nickname on auth.users;
create trigger on_auth_user_nickname
  after insert or update of raw_user_meta_data on auth.users
  for each row execute function public.sync_nickname();

revoke all on function public.sync_nickname() from public, anon, authenticated;

-- Lets the sign-up form check a nickname before submitting. Returns only true/false.
create or replace function public.nickname_available(p_nickname text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1
    from public.nicknames
    where nickname_key = public.nickname_key(p_nickname)
      and user_id is distinct from (select auth.uid())
  );
$$;

comment on function public.nickname_available(text) is
  'True when no other user holds this nickname or a look-alike (same nickname_key). Used by the sign-up form.';

revoke all on function public.nickname_available(text) from public;
grant execute on function public.nickname_available(text) to anon, authenticated;
