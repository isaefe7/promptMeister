/**
 * Browser-only Supabase client. Import it from <script> blocks or with a dynamic import only:
 * pages for visitors without a session never load the SDK.
 */
import { createClient, type SupportedStorage, type SupabaseClient } from '@supabase/supabase-js';
import { AUTH_PERSIST_MODE_KEY, AUTH_STORAGE_KEY, supabaseConfig } from './auth-config';

let client: SupabaseClient | undefined;
let ephemeralClient: SupabaseClient | undefined;

/**
 * Routes session reads/writes to localStorage ("Remember me" checked) or sessionStorage ("Remember me" unchecked).
 */
const authStorage: SupportedStorage = {
  getItem(key: string): string | null {
    try {
      const fromSession = window.sessionStorage.getItem(key);
      if (fromSession !== null) return fromSession;
    } catch {}
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    let sessionOnly = false;
    try {
      sessionOnly =
        window.sessionStorage.getItem(AUTH_PERSIST_MODE_KEY) === 'session' ||
        (window.sessionStorage.getItem(key) !== null && window.localStorage.getItem(key) === null);
    } catch {}
    if (sessionOnly) {
      try {
        window.sessionStorage.setItem(key, value);
      } catch {}
      try {
        window.localStorage.removeItem(key);
      } catch {}
    } else {
      try {
        window.localStorage.setItem(key, value);
      } catch {}
      try {
        window.sessionStorage.removeItem(key);
      } catch {}
    }
  },
  removeItem(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {}
    try {
      window.sessionStorage.removeItem(key);
      if (key === AUTH_STORAGE_KEY) window.sessionStorage.removeItem(AUTH_PERSIST_MODE_KEY);
    } catch {}
  },
};

/** The shared client, or undefined when the project is not configured (see .env.example). */
export function getSupabase(): SupabaseClient | undefined {
  if (!supabaseConfig) return undefined;
  client ??= createClient(supabaseConfig.url, supabaseConfig.anonKey, {
    auth: {
      storageKey: AUTH_STORAGE_KEY,
      storage: authStorage,
      persistSession: true,
      autoRefreshToken: true,
      // Reads the session from OAuth and password recovery links.
      detectSessionInUrl: true,
    },
  });
  return client;
}

/**
 * Non-persisting client used for sign-up and 6-digit e-mail OTP verification so completing
 * registration never logs the visitor in automatically; they always log in on the login page.
 */
export function getEphemeralSupabase(): SupabaseClient | undefined {
  if (!supabaseConfig) return undefined;
  ephemeralClient ??= createClient(supabaseConfig.url, supabaseConfig.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  return ephemeralClient;
}
