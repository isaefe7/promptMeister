-- Saved prompts of the Prompt Laboratuvarı (owner decision 07.12.2026: signed-in users save their Lab prompts in Supabase).
--
-- * Private: every row belongs to one user and only that user can read, change or delete it (Row Level Security).
--   Nothing is shared or published, so these rows are not community content and need no moderation flow.
-- * The page never sends values of variables marked "sensitive"; the database cannot tell which ones those are,
--   so that rule lives in src/lib/lab.ts (storableValues).
-- * What is saved is the Lab form (owner decision 07.12.2026): role, context, task steps, examples, constraints,
--   output format, exit path and input as a JSON object (src/lib/prompt-lab.ts LabDraft), plus the variable values,
--   target model and compression of the "Modele uyarla" card.
-- * Limits: 100 prompts per user, 60 KB per draft, 120 characters per title, 20 KB of variable values.
-- * Deleting the account (public.delete_own_account) deletes the rows through the foreign key.
-- NOT YET APPLIED to the project: the owner applies it (Supabase dashboard SQL editor or `supabase db push`).

create table if not exists public.lab_prompts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  draft jsonb not null check (jsonb_typeof(draft) = 'object' and pg_column_size(draft) <= 60000),
  variables jsonb not null default '{}'::jsonb
    check (jsonb_typeof(variables) = 'object' and pg_column_size(variables) <= 20000),
  target text not null default 'generic' check (target ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  compression text not null default 'none' check (compression in ('none', 'light', 'balanced', 'aggressive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.lab_prompts is
  'Prompt Laboratuvarı: prompts a user saved. Private to the owner (RLS). Values of sensitive variables are never stored.';

create index if not exists lab_prompts_user_updated on public.lab_prompts (user_id, updated_at desc);

alter table public.lab_prompts enable row level security;

drop policy if exists "Users read their own lab prompts" on public.lab_prompts;
create policy "Users read their own lab prompts"
  on public.lab_prompts for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users add their own lab prompts" on public.lab_prompts;
create policy "Users add their own lab prompts"
  on public.lab_prompts for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users change their own lab prompts" on public.lab_prompts;
create policy "Users change their own lab prompts"
  on public.lab_prompts for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users delete their own lab prompts" on public.lab_prompts;
create policy "Users delete their own lab prompts"
  on public.lab_prompts for delete
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on table public.lab_prompts from anon;
revoke truncate, references, trigger on table public.lab_prompts from authenticated;
grant select, insert, update, delete on table public.lab_prompts to authenticated;

-- Keeps the owner and creation time fixed, stamps updated_at, and caps the number of prompts per user.
create or replace function public.lab_prompts_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.user_id := (select auth.uid());
    new.created_at := now();
    if new.user_id is null then
      raise exception 'not_authenticated' using errcode = '42501';
    end if;
    -- Serialises inserts of one user so two parallel saves cannot pass the cap together.
    perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
    if (select count(*) from public.lab_prompts where user_id = new.user_id) >= 100 then
      raise exception 'lab_prompts_limit' using errcode = 'P0001', hint = 'lab_prompts_limit';
    end if;
  else
    new.user_id := old.user_id;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.lab_prompts_guard() from public, anon, authenticated;

drop trigger if exists lab_prompts_guard on public.lab_prompts;
create trigger lab_prompts_guard
  before insert or update on public.lab_prompts
  for each row execute function public.lab_prompts_guard();
