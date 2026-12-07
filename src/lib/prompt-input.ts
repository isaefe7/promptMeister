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
