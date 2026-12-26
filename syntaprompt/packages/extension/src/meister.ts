/**
 * Prompt Meister connection: approved Community prompts (public) and the signed-in user's saved Lab prompts,
 * read from Prompt Meister's Supabase project over REST. Runs in the background service worker only (it holds the
 * host permission; chat pages' CSP would block these requests from a content script).
 * The publishable key is public by design (the website ships it too); Row Level Security decides what it can read.
 */
import { compile } from '@syntaprompt/compiler';
import { fromIR, serialize, VARIABLE_NAME_RE, type IRConstraint, type IRModule } from '@syntaprompt/core';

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

/** The Lab form as saved by Prompt Meister (src/lib/prompt-lab.ts there). */
export interface LabDraft {
  title: string;
  role: string;
  context: string;
  instructions: string;
  examples: { input: string; output: string }[];
  constraints: string;
  outputFormat: string;
  exitPath: string;
  input: string;
}

export interface MeisterItem {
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

// ---------- Lab draft -> .upm ----------

const str = (o: Record<string, unknown>, k: string) => (typeof o[k] === 'string' ? (o[k] as string) : '');

/** Untrusted JSON -> LabDraft (strings only, at most 6 examples). */
export function sanitizeDraft(raw: unknown): LabDraft {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const examples = Array.isArray(o.examples)
    ? (o.examples as unknown[])
        .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object')
        .slice(0, 6)
        .map((e) => ({ input: str(e, 'input'), output: str(e, 'output') }))
    : [];
  return {
    title: str(o, 'title'),
    role: str(o, 'role'),
    context: str(o, 'context'),
    instructions: str(o, 'instructions'),
    examples,
    constraints: str(o, 'constraints'),
    outputFormat: str(o, 'outputFormat'),
    exitPath: str(o, 'exitPath'),
    input: str(o, 'input'),
  };
}

const lines = (raw: string) =>
  raw
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^(?:[-*•]+|\d+[.)])\s+/, '').trim())
    .filter(Boolean);

const LEVEL = /^(MUST NOT|SHOULD NOT|MUST|SHOULD|MAY)\s*:\s*/;
const constraint = (line: string): IRConstraint => {
  const m = LEVEL.exec(line);
  return m ? { level: m[1] as IRConstraint['level'], text: line.slice(m[0].length).trim() } : { level: 'MUST', text: line };
};

function slug(s: string): string {
  const folded = s
    .replace(/[İIı]/g, 'i')
    .replace(/[Çç]/g, 'c')
    .replace(/[Ğğ]/g, 'g')
    .replace(/[Öö]/g, 'o')
    .replace(/[Şş]/g, 's')
    .replace(/[Üü]/g, 'u')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  return folded || 'prompt';
}

/**
 * The same conversion as Prompt Meister's draftToModule (src/lib/lab-compiler.ts there): task lines become numbered
 * steps, constraint lines may start with a level ("MUST NOT: …"), the exit path is a MUST constraint, the input joins
 * the context. Keep the two in step.
 */
export function draftToModule(draft: LabDraft, name: string, lang?: string): IRModule {
  const join = (parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join('\n\n');
  const steps = lines(draft.instructions);
  const constraints = lines(draft.constraints).map(constraint);
  if (draft.exitPath.trim()) constraints.push({ level: 'MUST', text: draft.exitPath.trim() });
  const all = [draft.role, draft.context, draft.instructions, draft.constraints, draft.outputFormat, draft.exitPath, draft.input, ...draft.examples.flatMap((e) => [e.input, e.output])].join('\n');
  const names = [...new Set([...all.matchAll(/\{\{\s*([^{}\s]+)\s*\}\}/g)].map((m) => m[1]!))].filter((n) => VARIABLE_NAME_RE.test(n));
  const context = join([draft.context, draft.input]);
  return {
    meta: { upm: '0.1', id: slug(name), name, ...(lang ? { lang } : {}) },
    variables: Object.fromEntries(names.map((n) => [n, { type: 'text' as const }])),
    shared: {
      ...(draft.role.trim() ? { role: draft.role.trim() } : {}),
      ...(steps.length ? { goal: steps.length === 1 ? steps[0]! : steps.map((s, i) => `${i + 1}. ${s}`).join('\n') } : {}),
      ...(context ? { context } : {}),
      constraints,
      examples: draft.examples.filter((e) => e.input.trim() || e.output.trim()).map((e) => ({ input: e.input.trim(), output: e.output.trim() })),
      ...(draft.outputFormat.trim() ? { output: { text: draft.outputFormat.trim() } } : {}),
      extra: [],
    },
    steps: [],
  };
}

/** A Lab draft as .upm text, ready for the panel. Returns undefined when the draft has no task. */
export function draftToUpm(raw: unknown, name: string, lang = 'tr'): string | undefined {
  const draft = sanitizeDraft(raw);
  const ir = draftToModule(draft, draft.title.trim() || name, lang);
  if (!ir.shared.goal) return undefined;
  // Compiling once proves the module is well formed before the panel validates it.
  compile(ir, 'generic');
  return serialize(fromIR(ir));
}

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

export async function listCommunity(cfg: MeisterConfig, f: typeof fetch = fetch): Promise<MeisterItem[]> {
  const rows = await call(cfg, '/rest/v1/community_prompts?select=id,title,author,reviewed_at&status=eq.approved&order=reviewed_at.desc&limit=200', { headers: headers(cfg) }, f);
  return Array.isArray(rows)
    ? rows.flatMap((r: Record<string, unknown>) =>
        isId(r.id) && typeof r.title === 'string' ? [{ id: r.id, title: r.title, author: typeof r.author === 'string' ? r.author : '', date: String(r.reviewed_at ?? '') }] : [],
      )
    : [];
}

export async function getCommunity(cfg: MeisterConfig, id: string, f: typeof fetch = fetch): Promise<{ title: string; draft: unknown } | undefined> {
  if (!isId(id)) throw new MeisterError('invalid');
  const rows = await call(cfg, `/rest/v1/community_prompts?select=title,draft&status=eq.approved&id=eq.${id}&limit=1`, { headers: headers(cfg) }, f);
  const r = Array.isArray(rows) ? (rows[0] as Record<string, unknown> | undefined) : undefined;
  return r && typeof r.title === 'string' ? { title: r.title, draft: r.draft } : undefined;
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
