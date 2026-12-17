create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  issued_at bigint := nullif(auth.jwt() ->> 'iat', '')::bigint;
begin
  if caller is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if issued_at is null or issued_at < extract(epoch from now())::bigint - 300 then
    raise exception 'reauthentication required' using errcode = '42501';
  end if;
  delete from auth.users where id = caller;
end;
$$;

comment on function public.delete_own_account() is
  'Deletes the calling user''s own auth.users row; needs a token issued in the last 5 minutes. Called from src/scripts/account.ts.';

revoke all on function public.delete_own_account() from public;
revoke all on function public.delete_own_account() from anon;
grant execute on function public.delete_own_account() to authenticated;
