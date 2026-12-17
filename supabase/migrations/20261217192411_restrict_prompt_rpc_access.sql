-- Keep the existing RPC signatures while separating privileged code from the Data API.
-- Abort on drift instead of replacing a different policy or an existing schema.
set local lock_timeout = '4s';
create schema pm_internal;
revoke all on schema pm_internal from public, anon, authenticated, service_role;
grant usage on schema pm_internal to anon, authenticated, service_role;

alter function public.claim_nickname(text) set schema pm_internal;
revoke all on function pm_internal.claim_nickname(text) from public, anon, authenticated, service_role;
grant execute on function pm_internal.claim_nickname(text) to authenticated, service_role;
create function public.claim_nickname(p_nickname text) returns text
language sql volatile security invoker set search_path = ''
as $$ select pm_internal.claim_nickname($1); $$;
revoke all on function public.claim_nickname(text) from public, anon, authenticated, service_role;
grant execute on function public.claim_nickname(text) to authenticated, service_role;

alter function public.delete_own_account() set schema pm_internal;
revoke all on function pm_internal.delete_own_account() from public, anon, authenticated, service_role;
grant execute on function pm_internal.delete_own_account() to authenticated, service_role;
create function public.delete_own_account() returns void
language sql volatile security invoker set search_path = ''
as $$ select pm_internal.delete_own_account(); $$;
revoke all on function public.delete_own_account() from public, anon, authenticated, service_role;
grant execute on function public.delete_own_account() to authenticated, service_role;

alter function public.is_admin() set schema pm_internal;
revoke all on function pm_internal.is_admin() from public, anon, authenticated, service_role;
grant execute on function pm_internal.is_admin() to authenticated, service_role;
create function public.is_admin() returns boolean
language sql stable security invoker set search_path = ''
as $$ select pm_internal.is_admin(); $$;
revoke all on function public.is_admin() from public, anon, authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;

alter function public.nickname_available(text) set schema pm_internal;
revoke all on function pm_internal.nickname_available(text) from public, anon, authenticated, service_role;
grant execute on function pm_internal.nickname_available(text) to anon, authenticated, service_role;
create function public.nickname_available(p_nickname text) returns boolean
language sql stable security invoker set search_path = ''
as $$ select pm_internal.nickname_available($1); $$;
revoke all on function public.nickname_available(text) from public, anon, authenticated, service_role;
grant execute on function public.nickname_available(text) to anon, authenticated, service_role;

alter function public.review_community_prompt(uuid,text,text) set schema pm_internal;
revoke all on function pm_internal.review_community_prompt(uuid,text,text) from public, anon, authenticated, service_role;
grant execute on function pm_internal.review_community_prompt(uuid,text,text) to authenticated, service_role;
create function public.review_community_prompt(p_id uuid, p_decision text, p_note text DEFAULT NULL::text) returns void
language sql volatile security invoker set search_path = ''
as $$ select pm_internal.review_community_prompt($1, $2, $3); $$;
revoke all on function public.review_community_prompt(uuid,text,text) from public, anon, authenticated, service_role;
grant execute on function public.review_community_prompt(uuid,text,text) to authenticated, service_role;

alter function public.share_lab_prompt(uuid) set schema pm_internal;
revoke all on function pm_internal.share_lab_prompt(uuid) from public, anon, authenticated, service_role;
grant execute on function pm_internal.share_lab_prompt(uuid) to authenticated, service_role;
create function public.share_lab_prompt(p_source uuid) returns uuid
language sql volatile security invoker set search_path = ''
as $$ select pm_internal.share_lab_prompt($1); $$;
revoke all on function public.share_lab_prompt(uuid) from public, anon, authenticated, service_role;
grant execute on function public.share_lab_prompt(uuid) to authenticated, service_role;

-- Table access stays closed even if another permissive policy is added later.
revoke all on public.admins from public, anon, authenticated;
create policy "No direct client access to admins" on public.admins
  as restrictive for all to anon, authenticated using (false) with check (false);

-- One SELECT policy per role. Preserve author, moderator and public visibility.
alter policy "Anyone reads approved community prompts" on public.community_prompts to anon;
alter policy "Authors read their own shares" on public.community_prompts
  to authenticated using (status = 'approved' or user_id = (select auth.uid()) or (select pm_internal.is_admin()));
alter policy "Authors read their own shares" on public.community_prompts
  rename to "Members see approved, owned or moderated shares";
drop policy "Administrators read every share" on public.community_prompts;
create index community_prompts_reviewed_by on public.community_prompts (reviewed_by);
notify pgrst, 'reload schema';
