/**
 * Content checks for the Prompt Kütüphanesi YAML files, independent of the Astro build.
 * The Zod schema in src/content.config.ts validates field types during the build; these
 * tests add the rules the schema cannot express.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { LEVELS, TECHNIQUES, USE_CASES } from '../data/taxonomy';
import { defaultLocale, locales } from '../i18n/config';
import { findVariableIssues, type PromptParts } from './prompt';

interface RawPrompt {
  [key: string]: unknown;
  variables?: { name: string }[];
  techniques?: string[];
  useCase?: string;
  level?: string;
  featured?: boolean;
  tests?: unknown[];
  translationKey?: string;
}

const root = join(process.cwd(), 'src/content/prompts');
const prompts = locales.flatMap((locale) => {
  const directory = join(root, locale);
  return readdirSync(directory)
    .filter((file) => file.endsWith('.yaml'))
    .map((file) => ({
      locale,
      file,
      name: `${locale}/${file}`,
      data: parse(readFileSync(join(directory, file), 'utf8')) as RawPrompt,
    }));
});

/** Shared key of a prompt and its translations; mirrors translationKey() in src/lib/prompts.ts. */
const keyOf = ({ file, data }: { file: string; data: RawPrompt }) => data.translationKey ?? file.replace(/.yaml$/, '');

const REQUIRED = ['title', 'summary', 'purpose', 'role', 'context', 'instructions', 'outputFormat', 'whyItWorks', 'techniques', 'useCase', 'level', 'updated'];

function toParts(data: RawPrompt): PromptParts {
  return {
    role: String(data.role ?? ''),
    context: String(data.context ?? ''),
    instructions: (data.instructions as string[] | undefined) ?? [],
    examples: (data.examples as { input: string; output: string }[] | undefined) ?? [],
    constraints: (data.constraints as string[] | undefined) ?? [],
    outputFormat: String(data.outputFormat ?? ''),
    exitPath: data.exitPath as string | undefined,
    input: data.input as string | undefined,
  };
}

describe.each(prompts)('$name', ({ file, data }) => {
  it('has an ASCII slug as its file name', () => {
    expect(file).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*\.yaml$/);
  });

  it('has every required field', () => {
    for (const key of REQUIRED) expect(data, `missing "${key}"`).toHaveProperty(key);
  });

  it('uses known taxonomy ids', () => {
    for (const technique of data.techniques ?? []) expect(TECHNIQUES).toContain(technique);
    expect(USE_CASES).toContain(data.useCase);
    expect(LEVELS).toContain(data.level);
  });

  it('declares exactly the {{variables}} it uses', () => {
    const declared = (data.variables ?? []).map((variable) => variable.name);
    expect(findVariableIssues(toParts(data), declared)).toEqual({ undeclared: [], unused: [], duplicates: [] });
  });

  it('contains no e-mail addresses or API-key-like strings', () => {
    const text = JSON.stringify(data);
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
    expect(text).not.toMatch(/\b(sk|pk|api|key)[-_][A-Za-z0-9]{12,}/i);
  });

  it('includes at least one model note', () => {
    const notes = data.modelNotes as { model?: string; note?: string }[] | undefined;
    expect(notes?.length ?? 0).toBeGreaterThan(0);
  });
});

describe.each(locales)('library as a whole (%s)', (locale) => {
  const own = prompts.filter((prompt) => prompt.locale === locale);

  it('has prompts', () => {
    expect(own.length).toBeGreaterThan(0);
  });

  it('has no duplicate titles', () => {
    const titles = own.map(({ data }) => String(data.title));
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('features one to three prompts on the home page', () => {
    const featured = own.filter(({ data }) => data.featured === true).length;
    expect(featured).toBeGreaterThanOrEqual(1);
    expect(featured).toBeLessThanOrEqual(3);
  });

  it('links each prompt to exactly one prompt of the default locale', () => {
    const keys = own.map(keyOf);
    expect(new Set(keys).size).toBe(keys.length);
    const originals = new Set(prompts.filter((prompt) => prompt.locale === defaultLocale).map(keyOf));
    for (const key of keys) expect(originals, `unknown translationKey "${key}"`).toContain(key);
  });
});

describe('translations', () => {
  const byKey = (locale: string) => new Map(prompts.filter((p) => p.locale === locale).map((p) => [keyOf(p), p.data]));
  const originals = byKey(defaultLocale);

  // Test records are not compared: a translation is a different prompt text and needs its own evidence.
  it.each(locales.filter((locale) => locale !== defaultLocale))('%s keeps the taxonomy, date and featured flag of the original', (locale) => {
    for (const [key, data] of byKey(locale)) {
      const original = originals.get(key);
      expect(original, key).toBeDefined();
      expect(
        [
          data.techniques,
          data.useCase,
          data.level,
          String(data.updated),
          data.featured ?? false,
          (data.examples as unknown[] | undefined)?.length ?? 0,
          (data.modelNotes as unknown[] | undefined)?.length ?? 0,
        ],
        key,
      ).toEqual([
        original?.techniques,
        original?.useCase,
        original?.level,
        String(original?.updated),
        original?.featured ?? false,
        (original?.examples as unknown[] | undefined)?.length ?? 0,
        (original?.modelNotes as unknown[] | undefined)?.length ?? 0,
      ]);
    }
  });
});
