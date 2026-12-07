/** Where and how a prompt test evidence file is written. */
import { stringify } from 'yaml';
import type { Evidence } from '../../src/lib/prompt-evidence.ts';
import { modelSlug } from './args.ts';

/** YYYY-MM-DD in UTC, like isoDate in src/lib/format.ts (not imported: its imports do not load in plain Node). */
export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

type PathFields = Pick<Evidence, 'locale' | 'prompt' | 'date' | 'provider' | 'model'>;

/** `<root>/<locale>/<prompt>/<YYYY-MM-DD>-<provider>-<model>.yaml`, with -2, -3… so nothing is overwritten. */
export function evidencePath(root: string, fields: PathFields, exists: (path: string) => boolean): string {
  const stem = `${root}/${fields.locale}/${fields.prompt}/${isoDate(fields.date)}-${fields.provider}-${modelSlug(fields.model)}`;
  let path = `${stem}.yaml`;
  for (let suffix = 2; exists(path); suffix++) path = `${stem}-${suffix}.yaml`;
  return path;
}

/** YAML that reads back to exactly the same evidence, outputs included. */
export function serializeEvidence(evidence: Evidence): string {
  const { date, ...rest } = evidence;
  // customTags: Astro reads data YAML with the timestamp tag, so date-like strings must be quoted.
  return stringify({ ...rest, date: isoDate(date) }, { lineWidth: 0, blockQuote: 'literal', customTags: ['timestamp'] });
}

export function assertNoSecrets(text: string, secrets: string[]): void {
  if (secrets.some((secret) => secret !== '' && text.includes(secret))) {
    throw new Error('Refusing to write: output contains an API key value.');
  }
}
