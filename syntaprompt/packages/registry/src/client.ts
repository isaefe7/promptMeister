/**
 * Read-only client for the Prompt Meister Community registry (public.registry_search / public.registry_get in
 * Prompt Meister's Supabase project). Only approved prompts are readable; no sign-in, no user ids.
 * The publishable key is public by design (the website ships it too); Row Level Security decides what it can read.
 */
import { draftToUpm, sanitizeDraft, type LabDraft } from './draft.js';

export interface RegistryConfig {
  /** Supabase project URL, e.g. https://xyz.supabase.co */
  url: string;
  /** Publishable (anon) key. */
  key: string;
}

/** Prompt Meister's project. Override with SYNTAPROMPT_REGISTRY_URL / SYNTAPROMPT_REGISTRY_KEY. */
export const PROMPT_MEISTER: RegistryConfig = {
  url: 'https://iesekmyhkwxficknuibl.supabase.co',
  key: 'sb_publishable_WAuacw2qWDRYAblbhd8XEw_BvDR4iqA',
};

/** Where people browse the registry. */
export const COMMUNITY_URL = 'https://prompt-meister.com/tr/topluluk/';

export function registryFromEnv(env: Record<string, string | undefined> = typeof process !== 'undefined' ? process.env : {}): RegistryConfig {
  const url = env.SYNTAPROMPT_REGISTRY_URL?.trim();
  const key = env.SYNTAPROMPT_REGISTRY_KEY?.trim();
  return url && key ? { url: url.replace(/\/+$/, ''), key } : PROMPT_MEISTER;
}

export type RegistryErrorCode = 'address' | 'network' | 'not_found' | 'server' | 'invalid';

export class RegistryError extends Error {
  constructor(
    readonly code: RegistryErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export interface Address {
  author: string;
  slug: string;
  /** Approved version number; undefined = latest. */
  version?: number;
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Prompt Meister nicknames: letters (Turkish ones too), digits, ".", "_", "-"; 3-20 characters.
const AUTHOR = /^[A-Za-z0-9ÇçĞğİıÖöŞşÜü._-]{3,20}$/;

/** "@author/slug", "author/slug" or either with "@<version>" (or "@v<version>") at the end. */
export function parseAddress(raw: string): Address {
  const m = /^@?([^/\s@]+)\/([^/\s@]+)(?:@v?(\d{1,6}))?$/.exec(raw.trim().normalize('NFC'));
  if (!m || !AUTHOR.test(m[1]!) || !SLUG.test(m[2]!)) {
    throw new RegistryError('address', `Not a registry address: "${raw}". Expected @author/prompt or @author/prompt@2.`);
  }
  const version = m[3] ? Number(m[3]) : undefined;
  if (version === 0) throw new RegistryError('address', `Versions start at 1: "${raw}".`);
  return { author: m[1]!, slug: m[2]!, ...(version ? { version } : {}) };
}

export const formatAddress = (a: Address): string => `@${a.author}/${a.slug}${a.version ? `@${a.version}` : ''}`;

export interface RegistryItem {
  author: string;
  slug: string;
  /** "@author/slug" */
  address: string;
  title: string;
  tags: string[];
  target: string;
  version: number;
  publishedAt: string;
}

export interface RegistryVersion {
  version: number;
  title: string;
  publishedAt: string;
}

export interface RegistryPrompt extends RegistryItem {
  latest: number;
  versions: RegistryVersion[];
  draft: LabDraft;
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const num = (v: unknown): number => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);
const TAG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function item(raw: unknown): RegistryItem | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const author = str(r.author);
  const slug = str(r.slug);
  if (!author || !SLUG.test(slug) || !str(r.title)) return undefined;
  return {
    author,
    slug,
    address: formatAddress({ author, slug }),
    title: str(r.title),
    tags: Array.isArray(r.tags) ? [...new Set(r.tags.filter((t): t is string => typeof t === 'string' && TAG.test(t)))].slice(0, 3) : [],
    target: str(r.target) || 'generic',
    version: num(r.version),
    publishedAt: str(r.reviewed_at),
  };
}

async function rpc(cfg: RegistryConfig, name: string, body: object, f: typeof fetch): Promise<unknown> {
  let res: Response;
  try {
    res = await f(`${cfg.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: cfg.key, authorization: `Bearer ${cfg.key}`, accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw new RegistryError('network', `Could not reach the registry (${(err as Error).message}).`);
  }
  if (!res.ok) throw new RegistryError('server', `The registry answered HTTP ${res.status}.`);
  return res.json();
}

export interface SearchOptions {
  query?: string;
  tag?: string;
  limit?: number;
  offset?: number;
}

/** Public prompts, newest first. The registry searches title, author, address and prompt text. */
export async function searchRegistry(cfg: RegistryConfig, o: SearchOptions = {}, f: typeof fetch = fetch): Promise<RegistryItem[]> {
  const rows = await rpc(
    cfg,
    'registry_search',
    {
      p_query: (o.query ?? '').trim().slice(0, 200) || null,
      p_tag: o.tag?.trim() || null,
      p_limit: Math.max(1, Math.min(o.limit ?? 20, 200)),
      p_offset: Math.max(0, o.offset ?? 0),
    },
    f,
  );
  return Array.isArray(rows) ? rows.flatMap((r) => item(r) ?? []) : [];
}

/** One public prompt at its latest or a given approved version. Throws not_found when there is none. */
export async function getRegistry(cfg: RegistryConfig, address: string | Address, f: typeof fetch = fetch): Promise<RegistryPrompt> {
  const a = typeof address === 'string' ? parseAddress(address) : address;
  const raw = await rpc(cfg, 'registry_get', { p_author: a.author, p_slug: a.slug, p_version: a.version ?? null }, f);
  if (raw === null) {
    throw new RegistryError('not_found', `${formatAddress(a)} is not in the registry${a.version ? ' (or has no such approved version)' : ''}.`);
  }
  const base = item(raw);
  if (!base) throw new RegistryError('invalid', 'The registry sent an unexpected answer.');
  const r = raw as Record<string, unknown>;
  const versions = Array.isArray(r.versions)
    ? r.versions.flatMap((v) => {
        if (!v || typeof v !== 'object') return [];
        const o = v as Record<string, unknown>;
        return num(o.version) > 0 ? [{ version: num(o.version), title: str(o.title), publishedAt: str(o.reviewed_at) }] : [];
      })
    : [];
  return { ...base, latest: num(r.latest) || base.version, versions, draft: sanitizeDraft(r.draft) };
}

/** A registry prompt as .upm text (module id = slug, version n -> "n.0.0", x-source = its address). */
export function registryToUpm(p: RegistryPrompt): string {
  const upm = draftToUpm(p.draft, p.title, {
    id: p.slug,
    lang: 'tr',
    version: `${p.version}.0.0`,
    authors: [`@${p.author}`],
    tags: p.tags,
    source: formatAddress({ author: p.author, slug: p.slug, version: p.version }),
  });
  if (!upm) throw new RegistryError('invalid', `${p.address} has no task and cannot be turned into a .upm module.`);
  return upm;
}

/** getRegistry + registryToUpm. */
export async function pullRegistry(cfg: RegistryConfig, address: string | Address, f: typeof fetch = fetch): Promise<{ prompt: RegistryPrompt; upm: string }> {
  const prompt = await getRegistry(cfg, address, f);
  return { prompt, upm: registryToUpm(prompt) };
}
