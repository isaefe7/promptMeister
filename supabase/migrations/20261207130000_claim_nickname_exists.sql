-- claim_nickname: a second request from the same user that loses the race to its own first request
-- (double submit, two tabs) hits the unique user_id key. Report 'exists' in that case, not 'taken',
-- so the page treats it as done instead of telling the user the name belongs to someone else.
-- Applied to the project with the Supabase MCP on 07.12.2026.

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
    if exists (select 1 from public.nicknames where user_id = caller) then
      return 'exists';
    end if;
    return 'taken';
end;
$$;

revoke all on function public.claim_nickname(text) from public, anon;
grant execute on function public.claim_nickname(text) to authenticated;
