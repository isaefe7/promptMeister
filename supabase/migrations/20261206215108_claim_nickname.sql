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
