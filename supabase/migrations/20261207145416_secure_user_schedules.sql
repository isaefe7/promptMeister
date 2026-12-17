-- public.user_schedules (another app in this project) had RLS off: anon could read, change and truncate every row.
-- Owner decision 07.12.2026: close it. Each signed-in user reads and writes only their own row; anon has no access.
alter table public.user_schedules enable row level security;

drop policy if exists "Users read their own schedule" on public.user_schedules;
create policy "Users read their own schedule" on public.user_schedules
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users add their own schedule" on public.user_schedules;
create policy "Users add their own schedule" on public.user_schedules
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "Users change their own schedule" on public.user_schedules;
create policy "Users change their own schedule" on public.user_schedules
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Users delete their own schedule" on public.user_schedules;
create policy "Users delete their own schedule" on public.user_schedules
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on table public.user_schedules from anon;
revoke truncate, references, trigger on table public.user_schedules from authenticated;
grant select, insert, update, delete on table public.user_schedules to authenticated;
