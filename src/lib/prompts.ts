import { getCollection, type CollectionEntry } from 'astro:content';
import { LEVEL_ORDER } from '../data/taxonomy';
import { intlLocale, type Locale } from '../i18n/config';
import { assertVariablesConsistent, type PromptParts } from './prompt';

export type PromptEntry = CollectionEntry<'prompts'>;

/** File name without the locale folder, e.g. "tr/kod-incelemesi" → "kod-incelemesi". */
export function promptSlug(entry: PromptEntry): string {
  const slash = entry.id.indexOf('/');
  return slash === -1 ? entry.id : entry.id.slice(slash + 1);
}

export function toPromptParts(entry: PromptEntry): PromptParts {
  const data = entry.data;
  return {
    role: data.role,
    context: data.context,
    instructions: data.instructions,
    examples: data.examples,
    constraints: data.constraints,
    outputFormat: data.outputFormat,
    exitPath: data.exitPath,
    input: data.input,
  };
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

export function isTested(entry: PromptEntry): boolean {
  return entry.data.tests.length > 0;
}

export function lastTestDate(entry: PromptEntry): Date | undefined {
  let latest: Date | undefined;
  for (const record of entry.data.tests) {
    if (!latest || record.date > latest) latest = record.date;
  }
  return latest;
}
