import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { LEVELS, TECHNIQUES } from '../data/taxonomy';
import { defaultLocale, locales } from '../i18n/config';

interface RawLesson {
  [key: string]: unknown;
  translationKey?: string;
  order?: number;
  title?: string;
  level?: string;
  techniques?: string[];
  relatedPrompts?: string[];
  practice?: { options?: { correct?: boolean }[] };
  updated?: unknown;
}

const lessonsRoot = join(process.cwd(), 'src/content/lessons');
const promptsRoot = join(process.cwd(), 'src/content/prompts', defaultLocale);
const knownPromptKeys = new Set(
  readdirSync(promptsRoot)
    .filter((file) => file.endsWith('.yaml'))
    .map((file) => file.replace(/\.yaml$/, '')),
);

const lessons = locales.flatMap((locale) => {
  const directory = join(lessonsRoot, locale);
  return readdirSync(directory)
    .filter((file) => file.endsWith('.yaml'))
    .map((file) => ({
      locale,
      file,
      name: `${locale}/${file}`,
      data: parse(readFileSync(join(directory, file), 'utf8')) as RawLesson,
    }));
});

const keyOf = ({ file, data }: { file: string; data: RawLesson }) =>
  data.translationKey ?? file.replace(/\.yaml$/, '');

describe.each(lessons)('lesson $name', ({ file, data }) => {
  it('has an ASCII slug as its file name', () => {
    expect(file).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*\.yaml$/);
  });

  it('uses known taxonomy ids and existing related prompt keys', () => {
    for (const technique of data.techniques ?? []) expect(TECHNIQUES).toContain(technique);
    expect(LEVELS).toContain(data.level);
    for (const promptKey of data.relatedPrompts ?? []) {
      expect(knownPromptKeys, `unknown relatedPrompt "${promptKey}"`).toContain(promptKey);
    }
  });

  it('has exactly one correct option in its practice exercise', () => {
    const correctCount = (data.practice?.options ?? []).filter((option) => option.correct === true).length;
    expect(correctCount).toBe(1);
  });

  it('contains no e-mail addresses or API-key-like strings', () => {
    const text = JSON.stringify(data);
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
    expect(text).not.toMatch(/\b(sk|pk|api|key)[-_][A-Za-z0-9]{12,}/i);
  });
});

describe.each(locales)('learn curriculum (%s)', (locale) => {
  const own = lessons
    .filter((lesson) => lesson.locale === locale)
    .sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0));

  it('has consecutive package order starting at 1', () => {
    expect(own.map((lesson) => lesson.data.order)).toEqual(own.map((_, index) => index + 1));
  });

  it('links each package to a default-locale package', () => {
    const keys = own.map(keyOf);
    expect(new Set(keys).size).toBe(keys.length);
    const originals = new Set(lessons.filter((lesson) => lesson.locale === defaultLocale).map(keyOf));
    for (const key of keys) expect(originals).toContain(key);
  });
});

describe('lesson translations', () => {
  const byKey = (locale: string) =>
    new Map(lessons.filter((lesson) => lesson.locale === locale).map((lesson) => [keyOf(lesson), lesson.data]));
  const originals = byKey(defaultLocale);

  it.each(locales.filter((locale) => locale !== defaultLocale))(
    '%s matches order, level, techniques, relatedPrompts and updated date',
    (locale) => {
      for (const [key, data] of byKey(locale)) {
        const original = originals.get(key);
        expect(original, key).toBeDefined();
        expect([data.order, data.level, data.techniques, data.relatedPrompts, String(data.updated)], key).toEqual([
          original?.order,
          original?.level,
          original?.techniques,
          original?.relatedPrompts,
          String(original?.updated),
        ]);
      }
    },
  );
});
