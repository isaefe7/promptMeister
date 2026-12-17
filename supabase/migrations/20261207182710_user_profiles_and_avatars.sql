create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  role_title text not null default '' check (char_length(role_title) <= 80),
  bio text not null default '' check (char_length(bio) <= 300),
  location text not null default '' check (char_length(location) <= 60),
  website_url text not null default '' check (
    website_url = '' or (char_length(website_url) <= 200 and website_url ~ '^https?://')
  ),
  github_handle text not null default '' check (
    github_handle = '' or github_handle ~ '^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$'
  ),
  social_url text not null default '' check (
    social_url = '' or (char_length(social_url) <= 200 and social_url ~ '^https?://')
  ),
  expertise_level text not null default '' check (
    expertise_level in ('', 'beginner', 'intermediate', 'advanced')
  ),
  interests text[] not null default '{}' check (cardinality(interests) <= 10),
  preferred_models text not null default '' check (char_length(preferred_models) <= 120),
  preferred_locale text not null default '' check (preferred_locale in ('', 'tr', 'en')),
  avatar_url text not null default '' check (char_length(avatar_url) <= 500),
  public_profile boolean not null default false,
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'User profile details and preferences for Prompt Meister accounts. Owner-managed with Row Level Security.';

create or replace function public.profiles_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  item text;
begin
  if tg_op = 'INSERT' then
    if uid is not null then
      new.user_id := uid;
    end if;
  elsif tg_op = 'UPDATE' then
    new.user_id := old.user_id;
  end if;

  if new.interests is not null then
    foreach item in array new.interests loop
      if item is null or char_length(item) > 40 then
        raise exception 'invalid_interest' using errcode = '22023';
      end if;
    end loop;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.profiles_guard() from public, anon, authenticated;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard
  before insert or update on public.profiles
  for each row execute function public.profiles_guard();

alter table public.profiles enable row level security;

drop policy if exists "Users read their own profile" on public.profiles;
create policy "Users read their own profile"
  on public.profiles for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users insert their own profile" on public.profiles;
create policy "Users insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users delete their own profile" on public.profiles;
create policy "Users delete their own profile"
  on public.profiles for delete
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on table public.profiles from anon, authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public avatar read access" on storage.objects;
create policy "Public avatar read access"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'avatars');

drop policy if exists "Users upload their own avatar" on storage.objects;
create policy "Users upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users update their own avatar" on storage.objects;
create policy "Users update their own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete their own avatar" on storage.objects;
create policy "Users delete their own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
