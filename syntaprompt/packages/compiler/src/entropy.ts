/**
 * Entropy compression v2 client (roadmap stage 6). Talks to services/compressor, which drops the words a small
 * language model finds most predictable. Rule-based compression (v1) always runs first; when the service is
 * unreachable the v1 result is returned, so callers never fail because of it.
 */
import type { CompressionLevel, IRBlock, IRModule } from '@syntaprompt/core';
import { compress, countNegations, protectedRanges, type CompressionReport } from './compress.js';

export const DEFAULT_ENTROPY_URL = 'http://127.0.0.1:8765';

/** Share of words kept by the service per level. */
export const ENTROPY_RATE: Record<Exclude<CompressionLevel, 'none'>, number> = { light: 0.9, balanced: 0.75, aggressive: 0.6 };

export interface EntropyOptions {
  url?: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
  /** Overrides the level's rate (0..1]. */
  rate?: number;
  /** Also compress @context. Off by default: context is often the user's own data. */
  includeContext?: boolean;
}

export interface EntropyResult {
  ir: IRModule;
  report: CompressionReport;
  engine: 'entropy' | 'rules';
  scorer?: string;
  warnings: string[];
}

interface Field {
  id: string;
  text: string;
  set: (block: IRBlock, value: string) => void;
  block: IRBlock;
}

const MIN_WORDS = 5;

export async function compressWithEntropy(ir: IRModule, level: CompressionLevel, options: EntropyOptions = {}): Promise<EntropyResult> {
  const v1 = compress(ir, level);
  if (level === 'none') return { ...v1, engine: 'rules', warnings: [] };

  const out: IRModule = { ...v1.ir, shared: cloneBlock(v1.ir.shared), steps: v1.ir.steps.map((s) => cloneBlock(s)) };
  const fields = collect(out, options.includeContext ?? false);
  if (fields.length === 0) return { ir: out, report: v1.report, engine: 'rules', warnings: [] };

  const doFetch = options.fetch ?? globalThis.fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000);
  let body: { scorer: string; items: { id: string; text: string }[] };
  try {
    const res = await doFetch(`${options.url ?? DEFAULT_ENTROPY_URL}/v1/compress`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        rate: options.rate ?? ENTROPY_RATE[level],
        items: fields.map((f) => ({ id: f.id, text: f.text, protected: protectedRanges(f.text) })),
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    body = (await res.json()) as typeof body;
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return { ir: v1.ir, report: v1.report, engine: 'rules', warnings: [`Entropy service unavailable (${reason}); used rule-based compression.`] };
  } finally {
    clearTimeout(timer);
  }

  const report: CompressionReport = { ...v1.report, changes: [...v1.report.changes], reverted: [...v1.report.reverted] };
  for (const f of fields) {
    const after = body.items.find((i) => i.id === f.id)?.text;
    if (after === undefined || after === f.text) continue;
    if (!safe(f.text, after)) {
      report.reverted.push(`${f.id} (entropy)`);
      continue;
    }
    f.set(f.block, after);
    report.changes.push({ field: f.id, before: f.text, after, rules: ['entropy'] });
  }
  return { ir: out, report, engine: 'entropy', scorer: body.scorer, warnings: [] };
}

/** The service must keep every protected span and every negation, and return text. */
function safe(before: string, after: string): boolean {
  if (after.trim() === '') return false;
  if (countNegations(after) !== countNegations(before)) return false;
  return protectedRanges(before).every(([s, e]) => after.includes(before.slice(s, e)));
}

function cloneBlock<T extends IRBlock>(b: T): T {
  return { ...b, constraints: b.constraints.map((c) => ({ ...c })), ...(b.output ? { output: { ...b.output } } : {}) };
}

function collect(ir: IRModule, includeContext: boolean): Field[] {
  const fields: Field[] = [];
  const add = (block: IRBlock, prefix: string) => {
    const push = (id: string, text: string | undefined, set: Field['set']) => {
      if (text && text.split(/\s+/).length >= MIN_WORDS) fields.push({ id: prefix + id, text, set, block });
    };
    push('role', block.role, (b, v) => (b.role = v));
    push('goal', block.goal, (b, v) => (b.goal = v));
    if (includeContext) push('context', block.context, (b, v) => (b.context = v));
    if (block.output) push('output', block.output.text, (b, v) => (b.output = { ...b.output!, text: v }));
    block.constraints.forEach((c, i) => {
      // MUST / MUST NOT are never compressed (SPEC §4.1).
      if (c.level !== 'MUST' && c.level !== 'MUST NOT') push(`constraints[${i}]`, c.text, (b, v) => (b.constraints[i] = { ...b.constraints[i]!, text: v }));
    });
  };
  add(ir.shared, '');
  ir.steps.forEach((s) => add(s, `steps.${s.id}.`));
  return fields;
}
