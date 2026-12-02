/**
 * Auth settings shared by the server-rendered pages and the browser scripts.
 * No Supabase import here, so pages can check the configuration without bundling the SDK.
 */

/** localStorage key of the Supabase session. Fixed so the header can check it without loading the SDK. */
export const AUTH_STORAGE_KEY = 'pm-auth';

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

/** True when a session is stored in this browser. Never throws (storage can be blocked). */
export function hasStoredSession(): boolean {
  try {
    return window.localStorage.getItem(AUTH_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}
