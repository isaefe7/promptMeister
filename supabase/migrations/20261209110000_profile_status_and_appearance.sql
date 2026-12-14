-- Add user status (emoji, 80-char message, busy flag, expiration, visibility) and appearance/accessibility
-- preferences (theme, contrast mode, tab size, reduced motion) to public.profiles.
--
-- Purely additive migration: existing owner-only RLS policies on public.profiles continue to govern all columns.

alter table public.profiles
  add column if not exists status_emoji text not null default ''
    check (char_length(status_emoji) <= 16),
  add column if not exists status_text text not null default ''
    check (char_length(status_text) <= 80),
  add column if not exists status_busy boolean not null default false,
  add column if not exists status_expires_at timestamptz null,
  add column if not exists status_visibility text not null default 'everyone'
    check (status_visibility in ('everyone', 'members')),
  add column if not exists preferred_theme text not null default ''
    check (preferred_theme in ('', 'light', 'dark')),
  add column if not exists preferred_contrast text not null default 'normal'
    check (preferred_contrast in ('normal', 'more', 'dark', 'light')),
  add column if not exists preferred_tab_size smallint not null default 4
    check (preferred_tab_size in (2, 4, 8)),
  add column if not exists reduced_motion boolean not null default false;
