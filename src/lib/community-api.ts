/**
 * Public reads of Community through Supabase's REST API with the public anon key, without loading the Supabase SDK:
 * the registry functions public.registry_search() and public.registry_get() (supabase/migrations/
 * 20261208090000_community_registry.sql) and, for the Lab's "open in Lab" link, one approved prompt or version by id.
 * Row Level Security and column grants decide what anon can read; every response is untrusted and reshaped here.
 */
import type { SupabaseConfig } from './auth-config';
import { cleanTags } from './community-tags';
import { sanitizeDraft } from './lab-compiler';
import type { LabDraft } from './prompt-lab';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const isCommunityId = (id: string): boolean => UUID.test(id);

/** A row of the Community list (no prompt text: that is loaded when a card is opened). */
export interface CommunityListItem {
  id: string;
  author: string;
  slug: string;
  title: string;
  tags: string[];
  target: string;
  version: number;
  reviewed_at: string;
}

export interface CommunityVersionInfo {
  version: number;
  title: string;
  reviewed_at: string;
}

/** One public prompt at one approved version, with the list of approved versions (newest first). */
export interface CommunityPrompt extends CommunityListItem {
  draft: LabDraft;
  latest: number;
  versions: CommunityVersionInfo[];
}

/** What the Lab loads from ?community=<id>[&version=<n>]. */
export interface CommunityDraft {
  title: string;
  draft: LabDraft;
  target: string;
}

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown): number => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);

function listItem(raw: unknown): CommunityListItem | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !isCommunityId(r.id) || typeof r.title !== 'string' || typeof r.author !== 'string') return undefined;
  if (typeof r.slug !== 'string' || !SLUG.test(r.slug)) return undefined;
  return {
    id: r.id,
    author: r.author,
    slug: r.slug,
    title: r.title,
    tags: cleanTags(r.tags),
    target: str(r.target, 'generic'),
    version: num(r.version),
    reviewed_at: str(r.reviewed_at),
  };
}

/** Rows from registry_search: well-formed ones only, reduced to the expected shape. */
export const parseListRows = (raw: unknown): CommunityListItem[] =>
  Array.isArray(raw) ? raw.flatMap((row) => listItem(row) ?? []) : [];

/** The object from registry_get, or undefined when it is missing or malformed. */
export function parsePrompt(raw: unknown): CommunityPrompt | undefined {
  const base = listItem(raw);
  if (!base) return undefined;
  const r = raw as Record<string, unknown>;
  const versions = Array.isArray(r.versions)
    ? r.versions.flatMap((v) => {
        if (!v || typeof v !== 'object') return [];
        const o = v as Record<string, unknown>;
        return num(o.version) > 0 ? [{ version: num(o.version), title: str(o.title), reviewed_at: str(o.reviewed_at) }] : [];
      })
    : [];
  return { ...base, draft: sanitizeDraft(r.draft), latest: num(r.latest) || base.version, versions };
}

const headers = (config: SupabaseConfig) => ({
  apikey: config.anonKey,
  authorization: `Bearer ${config.anonKey}`,
  accept: 'application/json',
  'content-type': 'application/json',
});

async function rpc(config: SupabaseConfig, name: string, body: object, fetchImpl: typeof fetch): Promise<unknown> {
  const res = await fetchImpl(`${config.url}/rest/v1/rpc/${name}`, { method: 'POST', headers: headers(config), body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export interface SearchOptions {
  query?: string;
  tag?: string;
  limit?: number;
  offset?: number;
}

export const PAGE_SIZE = 30;

/** Public prompts, newest decision first; the database searches title, author, address and prompt text. */
export async function searchCommunity(config: SupabaseConfig, o: SearchOptions = {}, fetchImpl: typeof fetch = fetch): Promise<CommunityListItem[]> {
  const rows = await rpc(
    config,
    'registry_search',
    {
      p_query: (o.query ?? '').trim().slice(0, 200) || null,
      p_tag: o.tag || null,
      p_limit: Math.max(1, Math.min(o.limit ?? PAGE_SIZE, 200)),
      p_offset: Math.max(0, o.offset ?? 0),
    },
    fetchImpl,
  );
  return parseListRows(rows);
}

/** One public prompt by address, at its latest or a given approved version. */
export async function getCommunity(
  config: SupabaseConfig,
  author: string,
  slug: string,
  version?: number,
  fetchImpl: typeof fetch = fetch,
): Promise<CommunityPrompt | undefined> {
  if (!SLUG.test(slug)) return undefined;
  const raw = await rpc(config, 'registry_get', { p_author: author, p_slug: slug, p_version: version ?? null }, fetchImpl);
  return parsePrompt(raw);
}

async function getRows(config: SupabaseConfig, path: string, fetchImpl: typeof fetch): Promise<unknown[]> {
  const res = await fetchImpl(`${config.url}/rest/v1/${path}`, { headers: headers(config) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const rows: unknown = await res.json();
  return Array.isArray(rows) ? rows : [];
}

/** One public prompt by id (latest approved version, or the given one), for the Lab. */
export async function fetchApprovedById(
  config: SupabaseConfig,
  id: string,
  version?: number,
  fetchImpl: typeof fetch = fetch,
): Promise<CommunityDraft | undefined> {
  if (!isCommunityId(id)) return undefined;
  const path =
    version && Number.isInteger(version) && version > 0
      ? `community_prompt_versions?select=title,draft,target&prompt_id=eq.${id}&version=eq.${version}&status=eq.approved&limit=1`
      : `community_prompts?select=title,draft,target&status=eq.approved&id=eq.${id}&limit=1`;
  const [row] = await getRows(config, path, fetchImpl);
  if (!row || typeof row !== 'object') return undefined;
  const r = row as Record<string, unknown>;
  return { title: str(r.title), draft: sanitizeDraft(r.draft), target: str(r.target, 'generic') };
}
