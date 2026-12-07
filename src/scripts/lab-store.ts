/**
 * Saved prompts of the Prompt Laboratuvarı in Supabase (table public.lab_prompts, supabase/migrations/).
 * Row Level Security limits every query to the signed-in user's own rows; this module adds no access rules.
 * Loaded with a dynamic import only when a session is stored, so visitors without one never load the SDK.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { LabDraft } from '../lib/prompt-lab';

/** Most prompts one account can keep (enforced by the database too). */
export const MAX_SAVED = 100;
export const MAX_TITLE = 120;

export interface SavedPrompt {
  id: string;
  title: string;
  /** The Lab form as saved; untrusted until passed through sanitizeDraft (src/lib/lab-compiler.ts). */
  draft: unknown;
  variables: Record<string, string>;
  target: string;
  compression: string;
  updated_at: string;
}

export type SavedSummary = Pick<SavedPrompt, 'id' | 'title' | 'updated_at'>;

export interface SaveInput {
  title: string;
  draft: LabDraft;
  variables: Record<string, string>;
  target: string;
  compression: string;
}

export type StoreErrorKey = 'limit' | 'shareLimit' | 'nicknameRequired' | 'network' | 'session' | 'generic';

export type ShareStatus = 'pending' | 'approved' | 'rejected';

/** The Community share of a saved prompt (public.community_prompts), as its author sees it. */
export interface ShareInfo {
  source_id: string;
  status: ShareStatus;
  review_note: string | null;
}

export class LabStoreError extends Error {
  constructor(readonly key: StoreErrorKey) {
    super(key);
  }
}

function fail(error: { message?: string; code?: string; status?: number } | null): never {
  const text = `${error?.code ?? ''} ${error?.message ?? ''}`;
  if (/lab_prompts_limit/.test(text)) throw new LabStoreError('limit');
  if (/share_limit/.test(text)) throw new LabStoreError('shareLimit');
  if (/nickname_required/.test(text)) throw new LabStoreError('nicknameRequired');
  if (/fetch|network|Failed to fetch/i.test(text)) throw new LabStoreError('network');
  if (error?.status === 401 || /JWT|token|PGRST301/i.test(text)) throw new LabStoreError('session');
  throw new LabStoreError('generic');
}

export class LabStore {
  constructor(private readonly client: SupabaseClient) {}

  /** True when a valid session exists (refreshes an expired access token). */
  async signedIn(): Promise<boolean> {
    const { data } = await this.client.auth.getSession();
    return data.session !== null;
  }

  async list(): Promise<SavedSummary[]> {
    const { data, error } = await this.client
      .from('lab_prompts')
      .select('id, title, updated_at')
      .order('updated_at', { ascending: false })
      .limit(MAX_SAVED);
    if (error) fail(error);
    return (data ?? []) as SavedSummary[];
  }

  async get(id: string): Promise<SavedPrompt> {
    const { data, error } = await this.client
      .from('lab_prompts')
      .select('id, title, draft, variables, target, compression, updated_at')
      .eq('id', id)
      .single();
    if (error) fail(error);
    return data as SavedPrompt;
  }

  async create(input: SaveInput): Promise<SavedSummary> {
    const { data, error } = await this.client.from('lab_prompts').insert(input).select('id, title, updated_at').single();
    if (error) fail(error);
    return data as SavedSummary;
  }

  async update(id: string, input: SaveInput): Promise<SavedSummary> {
    const { data, error } = await this.client.from('lab_prompts').update(input).eq('id', id).select('id, title, updated_at').single();
    if (error) fail(error);
    return data as SavedSummary;
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.client.from('lab_prompts').delete().eq('id', id);
    if (error) fail(error);
  }

  /** Share states of the given saved prompts (RLS: the author's own shares). */
  async shares(sourceIds: string[]): Promise<ShareInfo[]> {
    if (sourceIds.length === 0) return [];
    const { data, error } = await this.client.from('community_prompts').select('source_id, status, review_note').in('source_id', sourceIds);
    if (error) fail(error);
    return (data ?? []) as ShareInfo[];
  }

  /** Sends a saved prompt (its saved state, not the open form) to the administrators for Community. */
  async share(sourceId: string): Promise<void> {
    const { error } = await this.client.rpc('share_lab_prompt', { p_source: sourceId });
    if (error) fail(error);
  }

  /** Takes a share back (pending, approved or rejected). */
  async withdraw(sourceId: string): Promise<void> {
    const { error } = await this.client.from('community_prompts').delete().eq('source_id', sourceId);
    if (error) fail(error);
  }
}
