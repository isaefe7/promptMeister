/**
 * Browser-only Supabase client. Import it from <script> blocks or with a dynamic import only:
 * pages for visitors without a session never load the SDK.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AUTH_STORAGE_KEY, supabaseConfig } from './auth-config';

let client: SupabaseClient | undefined;

/** The shared client, or undefined when the project is not configured (see .env.example). */
export function getSupabase(): SupabaseClient | undefined {
  if (!supabaseConfig) return undefined;
  client ??= createClient(supabaseConfig.url, supabaseConfig.anonKey, {
    auth: {
      storageKey: AUTH_STORAGE_KEY,
      persistSession: true,
      autoRefreshToken: true,
      // Reads the session from e-mail confirmation and password recovery links.
      detectSessionInUrl: true,
    },
  });
  return client;
}
