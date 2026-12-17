-- Compare column names, types, nullability and normalised function bodies only.
-- No user rows are read. Compare the result with baseline.json (15 December 2026).
with items as (
  select table_name as name,string_agg(column_name||':'||udt_name||':'||is_nullable,',' order by column_name) as body
  from information_schema.columns
  where table_schema='public' and table_name in ('admins','profiles','community_prompts','lab_prompts','nicknames')
  group by table_name
  union all
  select p.proname,regexp_replace(regexp_replace(p.prosrc,'--[^\n]*','','g'),'[[:space:]]+','','g')
  from pg_proc p join pg_namespace n on p.pronamespace=n.oid
  where n.nspname='public' and p.proname in ('claim_nickname','delete_own_account','is_admin','lab_prompts_guard','nickname_available','nickname_is_valid','nickname_key','profiles_guard','review_community_prompt','share_lab_prompt','sync_nickname'))
select name,md5(body) as fingerprint
  from items order by name;
