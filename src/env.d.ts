/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** Supabase project URL, e.g. https://abcd.supabase.co. Public: inlined into the client bundle. */
  readonly PUBLIC_SUPABASE_URL?: string;
  /** Supabase anon (public) key. Public by design; row level security protects the data. */
  readonly PUBLIC_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
