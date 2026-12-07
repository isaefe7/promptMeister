/**
 * Prompt test evidence (docs/superpowers/specs/2026-12-07-prompt-test-evidence-design.md):
 * the schema of one evidence file in src/content/prompt-tests/<locale>/<key>/ and the rules for
 * which records the site shows. Pure, so the local prompt-test script loads it too.
 */
import { z } from 'astro/zod';

const text = z.string().trim().min(1);

export const PROVIDERS = ['anthropic', 'gemini', 'ollama', 'openai'] as const;
export type Provider = (typeof PROVIDERS)[number];

export const VERDICTS = ['pending', 'ok', 'sometimes-ok', 'not-ok'] as const;

export const runSchema = z.object({
  /** May be empty: a blocked or empty model response is evidence too. */
  output: z.string(),
  inputTokens: z.number().int().min(0),
  outputTokens: z.number().int().min(0),
  finishReason: z.string(),
  latencyMs: z.number().int().min(0),
});

export const evidenceSchema = z.object({
  prompt: z.string().regex(/^[a-z0-9-]+$/),
  locale: z.enum(['tr', 'en']),
  provider: z.enum(PROVIDERS),
  model: text,
  version: text,
  date: z.coerce.date(),
  /** The settings actually sent; settings left out used the provider default. */
  parameters: z.record(z.string(), z.union([z.number(), z.string()])),
  promptSha256: z.string().regex(/^[0-9a-f]{64}$/),
  input: text,
  runs: z.array(runSchema).min(2),
  verdict: z.enum(VERDICTS),
  notes: z.string().default(''),
});

export type Evidence = z.infer<typeof evidenceSchema>;
export type EvidenceRun = z.infer<typeof runSchema>;

interface EvidenceEntry {
  id: string;
  data: Evidence;
}

export interface ShownRecord {
  id: string;
  record: Evidence;
  /** The prompt text changed since this test; shown with a notice, never counted. */
  stale: boolean;
}

const providerCollator = new Intl.Collator('tr-TR');

/** Published records of one card in one locale: pending ones dropped, newest first. */
export function selectRecords(all: EvidenceEntry[], key: string, locale: string, currentHash: string): ShownRecord[] {
  return all
    .filter(({ data }) => data.prompt === key && data.locale === locale && data.verdict !== 'pending')
    .map(({ id, data }) => ({ id, record: data, stale: data.promptSha256 !== currentHash }))
    .sort(
      (a, b) =>
        b.record.date.getTime() - a.record.date.getTime() ||
        providerCollator.compare(a.record.provider, b.record.provider),
    );
}

export function countsAsTested(item: ShownRecord): boolean {
  return !item.stale;
}

export function lastTestDateOf(records: ShownRecord[]): Date | undefined {
  let latest: Date | undefined;
  for (const item of records) {
    if (countsAsTested(item) && (!latest || item.record.date > latest)) latest = item.record.date;
  }
  return latest;
}

/** Records whose `<locale>/<prompt>` names no card. */
export function findOrphans(all: EvidenceEntry[], known: Set<string>): string[] {
  return all.filter(({ data }) => !known.has(`${data.locale}/${data.prompt}`)).map(({ id }) => id);
}

export function pendingIds(all: EvidenceEntry[]): string[] {
  return all.filter(({ data }) => data.verdict === 'pending').map(({ id }) => id);
}
