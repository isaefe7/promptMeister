import { getCollection, type CollectionEntry } from 'astro:content';
import { LEVEL_ORDER } from '../data/taxonomy';
import { intlLocale, locales, type Locale } from '../i18n/config';
import { promptPath } from '../i18n/routes';
import { assertVariablesConsistent, type PromptParts } from './prompt';
import { getDictionary } from '../i18n';
import {
  countsAsTested,
  findOrphans,
  lastTestDateOf,
  pendingIds,
  selectRecords,
  type Evidence,
  type ShownRecord,
} from './prompt-evidence';
import { buildTestInput, partsFromCard, sha256Hex } from './prompt-input';

export type PromptEntry = CollectionEntry<'prompts'>;

/** File name without the locale folder, e.g. "tr/kod-incelemesi" → "kod-incelemesi". */
export function promptSlug(entry: PromptEntry): string {
  const slash = entry.id.indexOf('/');
  return slash === -1 ? entry.id : entry.id.slice(slash + 1);
}

/** Shared key of a prompt and its translations (see translationKey in src/content.config.ts). */
export function translationKey(entry: PromptEntry): string {
  return entry.data.translationKey ?? promptSlug(entry);
}

/** Paths of this prompt's translations, keyed by locale (the prompt's own locale included). */
export async function promptAlternates(entry: PromptEntry): Promise<Partial<Record<Locale, string>>> {
  const key = translationKey(entry);
  const result: Partial<Record<Locale, string>> = {};
  for (const locale of locales) {
    const match = (await getPrompts(locale)).find((candidate) => translationKey(candidate) === key);
    if (match) result[locale] = promptPath(locale, promptSlug(match));
  }
  return result;
}

export function toPromptParts(entry: PromptEntry): PromptParts {
  return partsFromCard(entry.data);
}

/**
 * Prompts of one locale, sorted by level and then title (Turkish collation).
 * Throws during the build if a card's {{variables}} and its `variables` list disagree.
 */
export async function getPrompts(locale: Locale): Promise<PromptEntry[]> {
  const entries = await getCollection('prompts', (entry) => entry.id.startsWith(`${locale}/`));
  for (const entry of entries) {
    if (promptSlug(entry).includes('/')) {
      throw new Error(`Prompt "${entry.id}" must be stored directly in src/content/prompts/${locale}/.`);
    }
    assertVariablesConsistent(
      entry.id,
      toPromptParts(entry),
      entry.data.variables.map((variable) => variable.name),
    );
  }
  const collator = new Intl.Collator(intlLocale[locale]);
  return entries.sort(
    (a, b) =>
      LEVEL_ORDER[a.data.level] - LEVEL_ORDER[b.data.level] || collator.compare(a.data.title, b.data.title),
  );
}

let evidenceCache: Promise<{ id: string; data: Evidence }[]> | undefined;

/**
 * All prompt test evidence, checked once per build: a record that names no card stops the
 * build, and records still waiting for a verdict are listed as a warning.
 */
function allEvidence(): Promise<{ id: string; data: Evidence }[]> {
  evidenceCache ??= (async () => {
    const all = (await getCollection('promptTests')).map(({ id, data }) => ({ id, data }));
    const known = new Set<string>();
    for (const locale of locales) {
      for (const entry of await getPrompts(locale)) known.add(`${locale}/${translationKey(entry)}`);
    }
    const orphans = findOrphans(all, known);
    if (orphans.length > 0) {
      throw new Error(`Prompt test evidence names no prompt card: ${orphans.join(', ')}`);
    }
    const pending = pendingIds(all);
    if (pending.length > 0) {
      console.warn(`Prompt test evidence waiting for a verdict (not shown): ${pending.join(', ')}`);
    }
    return all;
  })();
  return evidenceCache;
}

/** Published test records of this card (pending dropped, stale marked), newest first. */
export async function getTestRecords(entry: PromptEntry): Promise<ShownRecord[]> {
  const locale = promptLocale(entry);
  const currentHash = await sha256Hex(buildTestInput(entry.data, getDictionary(locale).common.prompt.labels));
  return selectRecords(await allEvidence(), translationKey(entry), locale, currentHash);
}

export async function isTested(entry: PromptEntry): Promise<boolean> {
  return (await getTestRecords(entry)).some(countsAsTested);
}

/** Whether any prompt of this locale has a counting test record (drives "not tested yet" copy). */
export async function anyTested(locale: Locale): Promise<boolean> {
  return (await Promise.all((await getPrompts(locale)).map(isTested))).some(Boolean);
}

export async function lastTestDate(entry: PromptEntry): Promise<Date | undefined> {
  return lastTestDateOf(await getTestRecords(entry));
}

function promptLocale(entry: PromptEntry): Locale {
  const locale = entry.id.slice(0, entry.id.indexOf('/'));
  const match = locales.find((candidate) => candidate === locale);
  if (!match) throw new Error(`Prompt "${entry.id}" is not in a locale folder.`);
  return match;
}
