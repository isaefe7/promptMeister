/**
 * Auth settings shared by the server-rendered pages and the browser scripts.
 * No Supabase import here, so pages can check the configuration without bundling the SDK.
 */

/** Storage key of the Supabase session. Fixed so the header can check it without loading the SDK. */
export const AUTH_STORAGE_KEY = 'pm-auth';

/**
 * sessionStorage flag set when the visitor logs in with "Remember me" unchecked.
 * Lives only in sessionStorage so nothing is written to localStorage for non-remembered sessions.
 */
export const AUTH_PERSIST_MODE_KEY = 'pm-auth-persist';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

/** Returns the config only when both values look real (not missing, not the .env.example placeholders). */
export function parseSupabaseConfig(
  url: string | undefined,
  anonKey: string | undefined,
): SupabaseConfig | undefined {
  const trimmedUrl = url?.trim() ?? '';
  const trimmedKey = anonKey?.trim() ?? '';
  if (trimmedUrl === '' || trimmedKey === '' || /^BURAYA_/i.test(trimmedKey)) return undefined;
  let parsed: URL;
  try {
    parsed = new URL(trimmedUrl);
  } catch {
    return undefined;
  }
  const local = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) return undefined;
  return { url: parsed.origin, anonKey: trimmedKey };
}

export const supabaseConfig = parseSupabaseConfig(
  import.meta.env.PUBLIC_SUPABASE_URL,
  import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
);

/** True when a session is stored in this browser (localStorage or sessionStorage). Never throws. */
export function hasStoredSession(): boolean {
  try {
    if (window.localStorage.getItem(AUTH_STORAGE_KEY) !== null) return true;
  } catch {
    // localStorage may be blocked
  }
  try {
    return window.sessionStorage.getItem(AUTH_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

/**
 * Chooses where the next login session is stored:
 * - `'local'` ("Remember me" checked): survives closing the browser (`localStorage`).
 * - `'session'` ("Remember me" unchecked): cleared when the browser closes (`sessionStorage`).
 */
export function setSessionPersistence(mode: 'local' | 'session'): void {
  try {
    if (mode === 'session') {
      window.sessionStorage.setItem(AUTH_PERSIST_MODE_KEY, 'session');
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      window.sessionStorage.removeItem(AUTH_PERSIST_MODE_KEY);
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Storage may be unavailable in strict privacy modes.
  }
}

/** Removes any stored session from both localStorage and sessionStorage. */
export function clearStoredSession(): void {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {}
  try {
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    window.sessionStorage.removeItem(AUTH_PERSIST_MODE_KEY);
  } catch {}
}
