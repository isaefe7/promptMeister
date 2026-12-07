/**
 * The exact prompt text a prompt test sends, shared by the site build and the local
 * prompt-test script (scripts/prompt-test.ts). Pure, no Astro imports, so Node can load it.
 */
import { assemblePrompt, fillTemplate, type PromptExample, type PromptParts, type PromptSectionLabels } from './prompt.ts';

/** The card fields that make up the prompt text (a subset of the prompts collection schema). */
export interface CardData {
  role: string;
  context: string;
  instructions: string[];
  examples: PromptExample[];
  constraints: string[];
  outputFormat: string;
  exitPath?: string | undefined;
  input?: string | undefined;
  variables: { name: string; example: string }[];
}

const trimmed = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const optional = (value: unknown) => (typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined);
const list = <T>(value: unknown, map: (item: Record<string, unknown>) => T): T[] =>
  Array.isArray(value) ? value.map((item) => map(item as Record<string, unknown>)) : [];

/**
 * A card read straight from its YAML file, shaped as the prompts collection schema shapes it
 * (src/content.config.ts trims every text field and defaults the optional lists). The script
 * reads cards this way so its prompt text, and hash, match what the site build computes.
 */
export function normalizeCard(raw: Record<string, unknown>): CardData {
  return {
    role: trimmed(raw.role),
    context: trimmed(raw.context),
    instructions: Array.isArray(raw.instructions) ? raw.instructions.map(trimmed) : [],
    examples: list(raw.examples, (item) => ({ input: trimmed(item.input), output: trimmed(item.output) })),
    constraints: Array.isArray(raw.constraints) ? raw.constraints.map(trimmed) : [],
    outputFormat: trimmed(raw.outputFormat),
    exitPath: optional(raw.exitPath),
    input: optional(raw.input),
    variables: list(raw.variables, (item) => ({ name: trimmed(item.name), example: trimmed(item.example) })),
  };
}

export function partsFromCard(data: CardData): PromptParts {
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

/** The card's full prompt with every {{variable}} filled with its published example value. */
export function buildTestInput(data: CardData, labels: PromptSectionLabels): string {
  const values = Object.fromEntries(data.variables.map((variable) => [variable.name, variable.example]));
  return fillTemplate(assemblePrompt(partsFromCard(data), labels), values);
}

/** Lowercase hex SHA-256 of the UTF-8 text. */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
