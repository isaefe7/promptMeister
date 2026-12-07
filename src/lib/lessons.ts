import { getCollection, type CollectionEntry } from 'astro:content';
import { locales, type Locale } from '../i18n/config';
import { lessonPath } from '../i18n/routes';
import { getPrompts, translationKey as promptTranslationKey, type PromptEntry } from './prompts';

export type LessonEntry = CollectionEntry<'lessons'>;

/** File name without the locale folder, e.g. "tr/prompt-anatomisi" -> "prompt-anatomisi". */
export function lessonSlug(entry: LessonEntry): string {
  const slash = entry.id.indexOf('/');
  return slash === -1 ? entry.id : entry.id.slice(slash + 1);
}

/** Shared key of a lesson and its translations. */
export function lessonTranslationKey(entry: LessonEntry): string {
  return entry.data.translationKey ?? lessonSlug(entry);
}

/** Lessons of one locale, sorted by curriculum order. */
export async function getLessons(locale: Locale): Promise<LessonEntry[]> {
  const entries = await getCollection('lessons', (entry) => entry.id.startsWith(`${locale}/`));
  for (const entry of entries) {
    if (lessonSlug(entry).includes('/')) {
      throw new Error(`Lesson "${entry.id}" must be stored directly in src/content/lessons/${locale}/.`);
    }
  }
  return entries.sort((a, b) => a.data.order - b.data.order);
}

/** Paths of this lesson's translations, keyed by locale (its own locale included). */
export async function lessonAlternates(entry: LessonEntry): Promise<Partial<Record<Locale, string>>> {
  const key = lessonTranslationKey(entry);
  const result: Partial<Record<Locale, string>> = {};
  for (const locale of locales) {
    const match = (await getLessons(locale)).find((candidate) => lessonTranslationKey(candidate) === key);
    if (match) result[locale] = lessonPath(locale, lessonSlug(match));
  }
  return result;
}

/** Resolves related Prompt Library entries in the given locale from their translation keys. */
export async function getLessonPrompts(entry: LessonEntry, locale: Locale): Promise<PromptEntry[]> {
  const prompts = await getPrompts(locale);
  const byKey = new Map(prompts.map((prompt) => [promptTranslationKey(prompt), prompt]));
  return entry.data.relatedPrompts
    .map((key) => byKey.get(key))
    .filter((prompt): prompt is PromptEntry => prompt !== undefined);
}
