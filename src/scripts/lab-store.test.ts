import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { EMPTY_LAB_DRAFT } from '../lib/prompt-lab';
import { LabStore, LabStoreError, shareState } from './lab-store';

/** A tiny stand-in for the query builder: records calls and resolves with the given result. */
function fakeClient(result: { data?: unknown; error?: unknown }) {
  const calls: string[] = [];
  const builder: Record<string, unknown> = {};
  for (const m of ['select', 'order', 'limit', 'eq', 'insert', 'update', 'delete', 'single']) {
    builder[m] = (...args: unknown[]) => {
      calls.push(`${m}(${args.map((a) => JSON.stringify(a)).join(',')})`);
      return builder;
    };
  }
  builder.then = (resolve: (v: unknown) => void) => resolve({ data: result.data ?? null, error: result.error ?? null });
  const client = { from: (table: string) => (calls.push(`from(${table})`), builder) } as unknown as SupabaseClient;
  return { client, calls };
}

describe('LabStore', () => {
  it('lists the newest prompts first', async () => {
    const { client, calls } = fakeClient({ data: [{ id: '1', title: 'A', updated_at: 'x' }] });
    expect(await new LabStore(client).list()).toHaveLength(1);
    expect(calls).toEqual(['from(lab_prompts)', 'select("id, title, updated_at")', 'order("updated_at",{"ascending":false})', 'limit(100)']);
  });
  it('maps database errors to messages the page knows', async () => {
    const run = (error: unknown) => new LabStore(fakeClient({ error }).client).create({ title: 't', draft: EMPTY_LAB_DRAFT, variables: {}, target: 'generic', compression: 'none' });
    await expect(run({ message: 'lab_prompts_limit', code: 'P0001' })).rejects.toMatchObject({ key: 'limit' });
    await expect(run({ message: 'TypeError: Failed to fetch' })).rejects.toMatchObject({ key: 'network' });
    await expect(run({ message: 'JWT expired', code: 'PGRST301' })).rejects.toMatchObject({ key: 'session' });
    await expect(run({ message: 'something else' })).rejects.toBeInstanceOf(LabStoreError);
  });
});

describe('shareState', () => {
  const base = { source_id: 's', author: 'a', slug: 'x', tags: [] as string[], review_note: null };
  const v = (status: 'pending' | 'approved' | 'rejected', submitted_at: string, review_note: string | null = null) => ({
    status,
    version: status === 'approved' ? 1 : null,
    review_note,
    submitted_at,
  });

  it('shows a public prompt and a newer waiting or rejected version', () => {
    expect(shareState({ ...base, status: 'approved', version: 1, community_prompt_versions: [v('approved', '2026-01-01')] })).toEqual({ kind: 'live', version: 1, note: null });
    expect(shareState({ ...base, status: 'approved', version: 1, community_prompt_versions: [v('approved', '2026-01-01'), v('pending', '2026-02-01')] }).update).toBe('pending');
    expect(shareState({ ...base, status: 'approved', version: 1, community_prompt_versions: [v('rejected', '2026-02-01', 'Eksik'), v('approved', '2026-01-01')] })).toEqual({
      kind: 'live',
      version: 1,
      update: 'rejected',
      note: 'Eksik',
    });
  });

  it('tells a never-public rejection from a take-down', () => {
    expect(shareState({ ...base, status: 'pending', version: 0 }).kind).toBe('pending');
    expect(shareState({ ...base, status: 'rejected', version: 0, review_note: 'Hayır' })).toEqual({ kind: 'rejected', version: 0, note: 'Hayır' });
    expect(shareState({ ...base, status: 'rejected', version: 2, review_note: null }).kind).toBe('down');
  });
});
