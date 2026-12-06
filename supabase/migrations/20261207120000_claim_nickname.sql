-- Nicknames for accounts that have none (Google/GitHub sign-ins, accounts made before nicknames).
-- Owner decision 07.12.2026: a signed-in user without a nickname must choose one before using the site.
--
-- * public.nicknames is the source of truth for a user's nickname (the site reads it from there).
-- * The trigger on auth.users now reserves a name only when an e-mail/password account is created
--   (INSERT with provider "email"). Google/GitHub write their own claims into the user metadata on every
--   sign-in; a provider "nickname" claim must never block or change anything.
-- * public.claim_nickname() lets a signed-in user without a reserved name pick one, once. Same rule and
--   look-alike key as at sign-up; the name cannot be changed afterwards (owner decision 06.12.2026).
-- Applied to the project with the Supabase MCP on 07.12.2026.

create or replace function public.sync_nickname()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  nick text;
  key text;
begin
  -- Only e-mail/password sign-ups carry a nickname chosen on this site's form.
  if tg_op <> 'INSERT' or coalesce(new.raw_app_meta_data ->> 'provider', 'email') <> 'email' then
    return new;
  end if;
  nick := normalize(nullif(btrim(new.raw_user_meta_data ->> 'nickname'), ''), nfc);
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
  on conflict (user_id) do nothing;
  return new;
exception
  when unique_violation then
    raise exception 'nickname_taken' using errcode = '23505', hint = 'nickname_taken';
  when check_violation then
    return new;
end;
$$;

revoke all on function public.sync_nickname() from public, anon, authenticated;

drop trigger if exists on_auth_user_nickname on auth.users;
create trigger on_auth_user_nickname
  after insert on auth.users
  for each row execute function public.sync_nickname();

-- Returns 'ok', 'taken', 'invalid', 'exists' (already has one) or 'unauthenticated'.
create or replace function public.claim_nickname(p_nickname text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  nick text := normalize(nullif(btrim(p_nickname), ''), nfc);
  key text;
begin
  if caller is null then
    return 'unauthenticated';
  end if;
  if exists (select 1 from public.nicknames where user_id = caller) then
    return 'exists';
  end if;
  if nick is null or not public.nickname_is_valid(nick) then
    return 'invalid';
  end if;
  key := public.nickname_key(nick);

  delete from public.nicknames n
  using auth.users u
  where n.user_id = u.id
    and n.nickname_key = key
    and n.user_id <> caller
    and u.email_confirmed_at is null
    and u.created_at < now() - interval '24 hours';

  insert into public.nicknames (user_id, nickname, nickname_key) values (caller, nick, key);
  return 'ok';
exception
  when unique_violation then
    return 'taken';
end;
$$;

comment on function public.claim_nickname(text) is
  'Lets a signed-in user without a nickname reserve one (once). Returns ok, taken, invalid, exists or unauthenticated.';

revoke all on function public.claim_nickname(text) from public, anon;
grant execute on function public.claim_nickname(text) to authenticated;
