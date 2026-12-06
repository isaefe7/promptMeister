-- Hardening of the unique-nickname setup (20261206140000), after review. auth.users is shared with
-- another app, so the trigger must never break an unrelated sign-up, sign-in or metadata update.
--
-- * Only nicknames that follow this site's rule are reserved: 3-20 characters, ASCII letters and digits,
--   the Turkish letters Ç ç Ğ ğ İ ı Ö ö Ş ş Ü ü, and . _ -. Anything else (another app's display name,
--   an OAuth "nickname" claim, a name sent straight to the API) is skipped, never an error.
-- * Input is NFC-normalised first, so a decomposed "C + cedilla" is the same as "Ç".
-- * The comparison key also folds 0 -> o and 1 -> l, and must keep at least 3 characters.
-- * A name held by an account that never confirmed its e-mail is released after 24 hours.
-- * Existing users' valid nicknames are backfilled (none existed when this was written).
-- Applied to the project with the Supabase MCP on 07.12.2026.

create or replace function public.nickname_key(p_nickname text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
    lower(translate(normalize(btrim(p_nickname), nfc), 'İIıÇçĞğÖöŞşÜüÂâÎîÛû01', 'iiiccggoossuuaaiiuuol')),
    '[._-]', '', 'g'
  );
$$;

comment on function public.nickname_key(text) is
  'Comparison key for nicknames: NFC, Turkish letters folded to ASCII, 0->o, 1->l, lower case, . _ - removed.';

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
  -- Not one of this site's nicknames: reserve nothing and never fail the auth write.
  if nick is null or not public.nickname_is_valid(nick) then
    return new;
  end if;
  key := public.nickname_key(nick);

  -- Release the name if it is held by another account that never confirmed its e-mail within 24 hours.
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

-- Backfill existing users with a valid nickname (first one wins on a look-alike clash).
insert into public.nicknames (user_id, nickname, nickname_key)
select u.id, normalize(btrim(u.raw_user_meta_data ->> 'nickname'), nfc), public.nickname_key(u.raw_user_meta_data ->> 'nickname')
from auth.users u
where public.nickname_is_valid(btrim(u.raw_user_meta_data ->> 'nickname'))
order by u.created_at
on conflict do nothing;
