import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { LEVELS, TECHNIQUES, USE_CASES } from './data/taxonomy';

const text = z.string().trim().min(1);

const variable = z.object({
  /** Used as {{name}} in the prompt text. */
  name: z.string().regex(/^[\p{L}\p{N}_]+$/u),
  label: text,
  description: text,
  example: text,
  multiline: z.boolean().default(false),
});

/**
 * One recorded test (CLAUDE.md): model and version, parameters, date, several runs, result.
 * The "Test edildi" badge appears only when at least one record exists.
 */
const testRecord = z.object({
  model: text,
  version: text,
  date: z.coerce.date(),
  parameters: z.record(z.string(), z.union([z.string(), z.number()])),
  runs: z.number().int().min(2),
  result: z.enum(['ok', 'not-ok', 'sometimes-ok']),
  notes: text.optional(),
});

const prompts = defineCollection({
  // One level: <locale>/<slug>.yaml. Deeper files could not map to the [slug] route.
  loader: glob({ pattern: '*/*.yaml', base: './src/content/prompts' }),
  schema: z.object({
    /**
     * Links translations of the same prompt across locales. Defaults to the file name, so the
     * Turkish originals need no value and each translation sets it to the Turkish file name.
     */
    translationKey: z.string().regex(/^[a-z0-9-]+$/).optional(),
    title: text,
    summary: text,
    /** Meta description when the summary is longer than search results show (~160 characters). */
    description: z.string().trim().min(1).max(160).optional(),
    purpose: text,
    role: text,
    context: text,
    instructions: z.array(text).min(1),
    examples: z.array(z.object({ input: text, output: text })).default([]),
    constraints: z.array(text).default([]),
    outputFormat: text,
    exitPath: text.optional(),
    input: text.optional(),
    variables: z.array(variable).default([]),
    whyItWorks: z.object({
      summary: text,
      points: z.array(text).min(1),
    }),
    techniques: z.array(z.enum(TECHNIQUES)).min(1),
    useCase: z.enum(USE_CASES),
    level: z.enum(LEVELS),
    tests: z.array(testRecord).default([]),
    modelNotes: z.array(z.object({ model: text, note: text })).default([]),
    /** Sources specific to this prompt; the techniques' own sources (src/data/technique-sources.ts) are added automatically. */
    sources: z
      .array(z.object({ title: text, authors: text, year: z.number().int(), url: z.url(), lang: z.enum(['tr', 'en']).default('en') }))
      .default([]),
    cautions: z.array(text).default([]),
    updated: z.coerce.date(),
    featured: z.boolean().default(false),
  }),
});

const legal = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/legal' }),
  schema: z.object({
    title: text,
    description: text,
    updated: z.coerce.date(),
  }),
});

const lessons = defineCollection({
  loader: glob({ pattern: '*/*.yaml', base: './src/content/lessons' }),
  schema: z.object({
    translationKey: z.string().regex(/^[a-z0-9-]+$/).optional(),
    order: z.number().int().min(1),
    title: text,
    summary: text,
    description: z.string().trim().min(1).max(160).optional(),
    level: z.enum(LEVELS),
    objectives: z.array(text).min(2),
    sections: z
      .array(
        z.object({
          id: z.string().regex(/^[a-z0-9-]+$/),
          heading: text,
          paragraphs: z.array(text).min(1),
          points: z.array(text).default([]),
        }),
      )
      .min(2),
    comparison: z.object({
      heading: text,
      scenario: text,
      weakPrompt: text,
      weakIssues: z.array(text).min(1),
      strongPrompt: text,
      strongReasons: z.array(text).min(1),
    }),
    practice: z.object({
      question: text,
      promptSample: text,
      options: z
        .array(
          z.object({
            label: text,
            correct: z.boolean(),
            explanation: text,
          }),
        )
        .min(3),
    }),
    responsibleUse: text,
    techniques: z.array(z.enum(TECHNIQUES)).min(1),
    /** Translation keys (Turkish slugs) of related Prompt Library cards. */
    relatedPrompts: z.array(z.string().regex(/^[a-z0-9-]+$/)).min(1),
    updated: z.coerce.date(),
  }),
});

export const collections = { prompts, lessons, legal };
