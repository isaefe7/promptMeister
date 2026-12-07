import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { EMPTY_LAB_DRAFT } from '../lib/prompt-lab';
import { LabStore, LabStoreError } from './lab-store';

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
