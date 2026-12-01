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
import { findVariableIssues, type PromptParts } from './prompt';

interface RawPrompt {
  [key: string]: unknown;
  variables?: { name: string }[];
  techniques?: string[];
  useCase?: string;
  level?: string;
  featured?: boolean;
  tests?: unknown[];
}

const directory = join(process.cwd(), 'src/content/prompts/tr');
const files = readdirSync(directory).filter((file) => file.endsWith('.yaml'));
const prompts = files.map((file) => ({
  file,
  data: parse(readFileSync(join(directory, file), 'utf8')) as RawPrompt,
}));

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

describe.each(prompts)('$file', ({ file, data }) => {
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
});

describe('library as a whole', () => {
  it('has no duplicate titles', () => {
    const titles = prompts.map(({ data }) => String(data.title));
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('features one to three prompts on the home page', () => {
    const featured = prompts.filter(({ data }) => data.featured === true).length;
    expect(featured).toBeGreaterThanOrEqual(1);
    expect(featured).toBeLessThanOrEqual(3);
  });
});
