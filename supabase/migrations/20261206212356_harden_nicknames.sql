create or replace function public.nickname_key(p_nickname text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
    lower(translate(normalize(btrim(p_nickname), nfc), 'İIıÇçĞğÖöŞşÜüÂâÎîÛû01', 'iiiccggoossuuaaiiuuoi')),
    '[._-]', '', 'g'
  );
$$;

comment on function public.nickname_key(text) is
  'Comparison key for nicknames: NFC, Turkish letters folded to ASCII, 0->o, 1->i, lower case, . _ - removed.';

create or replace function public.nickname_is_valid(p_nickname text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    normalize(p_nickname, nfc) ~ '^[A-Za-z0-9ÇçĞğİıÖöŞşÜü._-]{3,20}$'
      and char_length(public.nickname_key(p_nickname)) >= 3,
    false
  );
$$;

comment on function public.nickname_is_valid(text) is
  'Same rule as the sign-up form (src/lib/auth-validation.ts): 3-20 of A-Z a-z 0-9 Turkish letters . _ -, key of 3+.';

alter table public.nicknames drop constraint if exists nicknames_nickname_check;
alter table public.nicknames drop constraint if exists nicknames_nickname_valid;
alter table public.nicknames add constraint nicknames_nickname_valid check (public.nickname_is_valid(nickname));

create or replace function public.sync_nickname()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  nick text := normalize(nullif(btrim(new.raw_user_meta_data ->> 'nickname'), ''), nfc);
  key text;
begin
  if nick is null or not public.nickname_is_valid(nick) then
    return new;
  end if;
  key := public.nickname_key(nick);

  delete from public.nicknames n
  using auth.users u
  where n.user_id = u.id
    and n.nickname_key = key
    and n.user_id <> new.id
    and u.email_confirmed_at is null
    and u.created_at < now() - interval '24 hours';

  insert into public.nicknames (user_id, nickname, nickname_key)
  values (new.id, nick, key)
  on conflict (user_id) do update
    set nickname = excluded.nickname, nickname_key = excluded.nickname_key;
  return new;
exception
  when unique_violation then
    raise exception 'nickname_taken' using errcode = '23505', hint = 'nickname_taken';
  when check_violation then
    return new;
end;
$$;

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
    from public.nicknames n
    join auth.users u on u.id = n.user_id
    where n.nickname_key = public.nickname_key(p_nickname)
      and n.user_id is distinct from (select auth.uid())
      and not (u.email_confirmed_at is null and u.created_at < now() - interval '24 hours')
  );
$$;

revoke all on function public.nickname_available(text) from public;
grant execute on function public.nickname_available(text) to anon, authenticated;

insert into public.nicknames (user_id, nickname, nickname_key)
select u.id, normalize(btrim(u.raw_user_meta_data ->> 'nickname'), nfc), public.nickname_key(u.raw_user_meta_data ->> 'nickname')
from auth.users u
where public.nickname_is_valid(btrim(u.raw_user_meta_data ->> 'nickname'))
order by u.created_at
on conflict do nothing;
