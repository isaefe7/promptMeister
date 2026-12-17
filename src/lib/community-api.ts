/**
 * Public reads of Community (approved shares in public.community_prompts) through Supabase's REST API with the
 * public anon key, without loading the Supabase SDK. Row Level Security and column grants decide what anon can
 * read (supabase/migrations/20261207160000_community_sharing.sql); this module only asks for those columns.
 */
import { normalizeForSearch } from './search';
import type { SupabaseConfig } from './auth-config';
import { sanitizeDraft } from './prompt-lab';
import type { LabDraft } from './prompt-lab';

export interface CommunityPrompt {
  id: string;
  author: string;
  title: string;
  draft: LabDraft;
  target: string;
  reviewed_at: string;
}

const COLUMNS = 'id,author,title,draft,target,reviewed_at';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isCommunityId = (id: string): boolean => UUID.test(id);

/** Rows from the API are untrusted: keep only well-formed ones, reduced to the expected shape. */
export function parseCommunityRows(raw: unknown): CommunityPrompt[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row) => {
    if (!row || typeof row !== 'object') return [];
    const r = row as Record<string, unknown>;
    if (typeof r.id !== 'string' || !isCommunityId(r.id) || typeof r.title !== 'string' || typeof r.author !== 'string') return [];
    return [
      {
        id: r.id,
        author: r.author,
        title: r.title,
        draft: sanitizeDraft(r.draft),
        target: typeof r.target === 'string' ? r.target : 'generic',
        reviewed_at: typeof r.reviewed_at === 'string' ? r.reviewed_at : '',
      },
    ];
  });
}

async function get(config: SupabaseConfig, query: string, fetchImpl: typeof fetch): Promise<CommunityPrompt[]> {
  const res = await fetchImpl(`${config.url}/rest/v1/community_prompts?${query}`, {
    headers: { apikey: config.anonKey, authorization: `Bearer ${config.anonKey}`, accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseCommunityRows(await res.json());
}

/** Approved shares, newest decision first. */
export function fetchApproved(config: SupabaseConfig, limit = 200, fetchImpl: typeof fetch = fetch): Promise<CommunityPrompt[]> {
  return get(config, `select=${COLUMNS}&status=eq.approved&order=reviewed_at.desc&limit=${Math.max(1, Math.min(limit, 500))}`, fetchImpl);
}

/** One approved share, or undefined. */
export async function fetchApprovedById(config: SupabaseConfig, id: string, fetchImpl: typeof fetch = fetch): Promise<CommunityPrompt | undefined> {
  if (!isCommunityId(id)) return undefined;
  return (await get(config, `select=${COLUMNS}&status=eq.approved&id=eq.${id}&limit=1`, fetchImpl))[0];
}

/** Lower-case, Turkish-aware search text of a share. */
export function searchText(p: CommunityPrompt, locale?: string): string {
  const d = p.draft;
  return normalizeForSearch([p.title, p.author, d.role, d.context, d.instructions, d.constraints, d.outputFormat, d.exitPath, d.input]
    .join('\n'), locale);
}
