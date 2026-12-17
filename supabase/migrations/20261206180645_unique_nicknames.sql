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

alter table public.nicknames enable row level security;

drop policy if exists "Users can read their own nickname" on public.nicknames;
create policy "Users can read their own nickname"
  on public.nicknames for select
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on table public.nicknames from anon;
revoke insert, update, delete, truncate on table public.nicknames from authenticated;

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
    return new;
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
