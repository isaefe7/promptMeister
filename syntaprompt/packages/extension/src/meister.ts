/**
 * Prompt Meister connection: approved Community prompts (public, through the registry functions of
 * @syntaprompt/registry) and the signed-in user's saved Lab prompts, read from Prompt Meister's Supabase project. Runs in the background service worker only (it holds the
 * host permission; chat pages' CSP would block these requests from a content script).
 * The publishable key is public by design (the website ships it too); Row Level Security decides what it can read.
 */
import { getRegistry, parseAddress, RegistryError, searchRegistry } from '@syntaprompt/registry';

declare const __MEISTER_URL__: string | undefined;
declare const __MEISTER_KEY__: string | undefined;

export interface MeisterConfig {
  url: string;
  key: string;
}

/** Prompt Meister's project; the build can point elsewhere with MEISTER_URL / MEISTER_KEY. */
export const MEISTER: MeisterConfig | undefined =
  typeof __MEISTER_URL__ !== 'undefined' && __MEISTER_URL__ && typeof __MEISTER_KEY__ !== 'undefined' && __MEISTER_KEY__
    ? { url: __MEISTER_URL__, key: __MEISTER_KEY__ }
    : undefined;

export interface MeisterItem {
  /** Community: the @author/slug address; saved prompts: the row id. */
  id: string;
  title: string;
  /** Community: the author's nickname; saved prompts: undefined. */
  author?: string;
  date: string;
}

export interface Session {
  access_token: string;
  refresh_token: string;
  /** Seconds since the epoch. */
  expires_at: number;
  email: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isId = (id: unknown): id is string => typeof id === 'string' && UUID.test(id);

// ---------- Lab draft -> .upm (shared with the CLI and MCP server) ----------

export { draftToModule, draftToUpm, sanitizeDraft, type LabDraft } from '@syntaprompt/registry';

// ---------- REST ----------

export class MeisterError extends Error {
  constructor(readonly code: 'config' | 'network' | 'auth' | 'invalid' | 'server') {
    super(code);
  }
}

async function call(cfg: MeisterConfig, path: string, init: RequestInit, f: typeof fetch): Promise<unknown> {
  let res: Response;
  try {
    res = await f(`${cfg.url}${path}`, init);
  } catch {
    throw new MeisterError('network');
  }
  if (res.status === 400 || res.status === 401 || res.status === 403) throw new MeisterError('auth');
  if (!res.ok) throw new MeisterError('server');
  return res.status === 204 ? null : res.json();
}

const headers = (cfg: MeisterConfig, token?: string): Record<string, string> => ({
  apikey: cfg.key,
  authorization: `Bearer ${token ?? cfg.key}`,
  accept: 'application/json',
});

const registryError = (err: unknown): MeisterError =>
  err instanceof RegistryError
    ? new MeisterError(err.code === 'network' ? 'network' : err.code === 'address' || err.code === 'not_found' || err.code === 'invalid' ? 'invalid' : 'server')
    : new MeisterError('server');

/** Approved Community prompts through the registry (public.registry_search), newest first. */
export async function listCommunity(cfg: MeisterConfig, f: typeof fetch = fetch): Promise<MeisterItem[]> {
  try {
    const items = await searchRegistry(cfg, { limit: 200 }, f);
    return items.map((i) => ({ id: i.address, title: i.version > 1 ? `${i.title} (v${i.version})` : i.title, author: i.author, date: i.publishedAt }));
  } catch (err) {
    throw registryError(err);
  }
}

/** One approved Community prompt by its @author/slug address (public.registry_get). */
export async function getCommunity(cfg: MeisterConfig, address: string, f: typeof fetch = fetch): Promise<{ title: string; draft: unknown } | undefined> {
  try {
    parseAddress(address);
    const p = await getRegistry(cfg, address, f);
    return { title: p.title, draft: p.draft };
  } catch (err) {
    throw registryError(err);
  }
}

export async function listSaved(cfg: MeisterConfig, s: Session, f: typeof fetch = fetch): Promise<MeisterItem[]> {
  const rows = await call(cfg, '/rest/v1/lab_prompts?select=id,title,updated_at&order=updated_at.desc&limit=100', { headers: headers(cfg, s.access_token) }, f);
  return Array.isArray(rows)
    ? rows.flatMap((r: Record<string, unknown>) => (isId(r.id) && typeof r.title === 'string' ? [{ id: r.id, title: r.title, date: String(r.updated_at ?? '') }] : []))
    : [];
}

export async function getSaved(cfg: MeisterConfig, s: Session, id: string, f: typeof fetch = fetch): Promise<{ title: string; draft: unknown } | undefined> {
  if (!isId(id)) throw new MeisterError('invalid');
  const rows = await call(cfg, `/rest/v1/lab_prompts?select=title,draft&id=eq.${id}&limit=1`, { headers: headers(cfg, s.access_token) }, f);
  const r = Array.isArray(rows) ? (rows[0] as Record<string, unknown> | undefined) : undefined;
  return r && typeof r.title === 'string' ? { title: r.title, draft: r.draft } : undefined;
}

function toSession(body: unknown, fallbackEmail: string): Session {
  const b = (body ?? {}) as Record<string, unknown>;
  if (typeof b.access_token !== 'string' || typeof b.refresh_token !== 'string') throw new MeisterError('auth');
  const expiresIn = typeof b.expires_in === 'number' ? b.expires_in : 3600;
  const user = (b.user ?? {}) as Record<string, unknown>;
  return {
    access_token: b.access_token,
    refresh_token: b.refresh_token,
    expires_at: typeof b.expires_at === 'number' ? b.expires_at : Math.floor(Date.now() / 1000) + expiresIn,
    email: typeof user.email === 'string' ? user.email : fallbackEmail,
  };
}

/** E-mail and password sign-in (accounts made with Google/GitHub have no password: they use OAuth on the website). */
export async function signIn(cfg: MeisterConfig, email: string, password: string, f: typeof fetch = fetch): Promise<Session> {
  const body = await call(
    cfg,
    '/auth/v1/token?grant_type=password',
    { method: 'POST', headers: { ...headers(cfg), 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) },
    f,
  );
  return toSession(body, email);
}

/** A fresh session when the access token expires within a minute. */
export async function fresh(cfg: MeisterConfig, s: Session, f: typeof fetch = fetch, now = Date.now() / 1000): Promise<Session> {
  if (s.expires_at - 60 > now) return s;
  const body = await call(
    cfg,
    '/auth/v1/token?grant_type=refresh_token',
    { method: 'POST', headers: { ...headers(cfg), 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) },
    f,
  );
  return toSession(body, s.email);
}

export async function signOut(cfg: MeisterConfig, s: Session, f: typeof fetch = fetch): Promise<void> {
  try {
    await call(cfg, '/auth/v1/logout', { method: 'POST', headers: headers(cfg, s.access_token) }, f);
  } catch {
    // the local session is removed anyway
  }
}
