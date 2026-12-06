-- Lets a signed-in user delete their own account from the browser (account page).
-- No table is created. The function runs as its owner (security definer) because only the owner
-- may delete from auth.users; it deletes nothing but the caller's own row (auth.uid()).
-- The service_role key is never used. Applied to the project with the Supabase MCP on 06.12.2026.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  delete from auth.users where id = caller;
end;
$$;

comment on function public.delete_own_account() is
  'Deletes the calling user''s own auth.users row. Called from the account page (src/scripts/account.ts).';

-- Only signed-in users may call it; anonymous visitors and the public role may not.
revoke all on function public.delete_own_account() from public;
revoke all on function public.delete_own_account() from anon;
grant execute on function public.delete_own_account() to authenticated;
