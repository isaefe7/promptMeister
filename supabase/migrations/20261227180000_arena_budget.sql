-- A single shared budget. One microdollar is 0.000001 USD.
-- No shared spending until a database owner configures both fields.
create table pm_internal.arena_budget (
  singleton boolean primary key default true check (singleton),
  worker_key_hash bytea check (octet_length(worker_key_hash) = 32),
  daily_limit bigint not null default 0 check (daily_limit >= 0),
  usage_day date not null default ((now() at time zone 'UTC')::date),
  reserved bigint not null default 0 check (reserved >= 0)
);
alter table pm_internal.arena_budget enable row level security;
revoke all on pm_internal.arena_budget from public, anon, authenticated, service_role;
insert into pm_internal.arena_budget default values;

-- Retain the per-account check as an owner-only helper.
drop function public.reserve_arena();
revoke execute on function pm_internal.reserve_arena() from authenticated;

create function pm_internal.reserve_arena(p_microusd integer) returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  secret text := nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-arena-key';
  today date := (statement_timestamp() at time zone 'UTC')::date;
  budget pm_internal.arena_budget%rowtype;
  used bigint;
begin
  if auth.uid() is null or secret is null or length(secret) <> 64
     or p_microusd is null or p_microusd <= 0 then return 'denied'; end if;

  -- Check the Worker credential before locking. Serialize all successful
  -- reservations, including those from different accounts and Worker instances.
  select * into budget from pm_internal.arena_budget
    where singleton and worker_key_hash = sha256(convert_to(secret, 'UTF8'))
    for update;
  if not found then return 'denied'; end if;
  -- Never rewind a new day's counter for a request queued before midnight.
  if today < budget.usage_day then return 'budget'; end if;
  used := case when today = budget.usage_day then budget.reserved else 0 end;
  if p_microusd > budget.daily_limit - used then return 'budget'; end if;
  if not pm_internal.reserve_arena() then return 'quota'; end if;
  update pm_internal.arena_budget set usage_day = today, reserved = used + p_microusd
    where singleton;
  return 'reserved';
end;
$$;
revoke all on function pm_internal.reserve_arena(integer) from public, anon, authenticated, service_role;
grant execute on function pm_internal.reserve_arena(integer) to authenticated;

create function public.reserve_arena(p_microusd integer) returns text
language sql volatile security invoker set search_path = ''
as $$ select pm_internal.reserve_arena($1) $$;
revoke all on function public.reserve_arena(integer) from public, anon, authenticated, service_role;
grant execute on function public.reserve_arena(integer) to authenticated;
