-- One bounded counter per account, no prompts, model names or responses.
create table pm_internal.arena_quota (
  user_id uuid primary key references auth.users(id) on delete cascade,
  usage_day date not null,
  comparisons smallint not null check (comparisons between 1 and 5),
  last_request timestamptz not null
);
alter table pm_internal.arena_quota enable row level security;
revoke all on pm_internal.arena_quota from public, anon, authenticated, service_role;

-- Only this function can advance counters. ON CONFLICT serializes concurrent
-- reservations for one account and checks the limits under the row lock.
create function pm_internal.reserve_arena() returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
declare
  account uuid := auth.uid();
  requested timestamptz := statement_timestamp();
  today date := (requested at time zone 'UTC')::date;
begin
  if account is null or not exists (
    select 1 from auth.users where id = account and email_confirmed_at is not null
  ) then return false; end if;
  insert into pm_internal.arena_quota as q values (account, today, 1, requested)
  on conflict (user_id) do update set
    usage_day = today,
    comparisons = case when q.usage_day = today then q.comparisons + 1 else 1 end,
    last_request = requested
  where q.last_request <= requested - interval '30 seconds'
    and (q.usage_day <> today or q.comparisons < 5);
  return found;
end;
$$;
revoke all on function pm_internal.reserve_arena() from public, anon, authenticated, service_role;
grant execute on function pm_internal.reserve_arena() to authenticated;

create function public.reserve_arena() returns boolean
language sql volatile security invoker set search_path = ''
as $$ select pm_internal.reserve_arena() $$;
revoke all on function public.reserve_arena() from public, anon, authenticated, service_role;
grant execute on function public.reserve_arena() to authenticated;
