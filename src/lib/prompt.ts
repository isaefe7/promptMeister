/**
 * Prompt card logic: assembling the full prompt text from its parts and handling
 * {{variables}}. Pure functions only, so they run on the server and in the browser.
 */

/** Matches {{name}} where name uses letters (Turkish included), digits or underscores. */
export const VARIABLE_PATTERN = /\{\{\s*([\p{L}\p{N}_]+)\s*\}\}/gu;

function variablePattern(): RegExp {
  // A fresh copy so callers never share `lastIndex` state.
  return new RegExp(VARIABLE_PATTERN.source, VARIABLE_PATTERN.flags);
}

export interface PromptExample {
  input: string;
  output: string;
}

export interface PromptParts {
  role: string;
  context: string;
  instructions: string[];
  examples: PromptExample[];
  constraints: string[];
  outputFormat: string;
  exitPath?: string | undefined;
  input?: string | undefined;
}

export interface PromptSectionLabels {
  role: string;
  context: string;
  task: string;
  examples: string;
  exampleInput: string;
  exampleOutput: string;
  constraints: string;
  outputFormat: string;
  exitPath: string;
  input: string;
}

export type TemplateSegment = { type: 'text'; value: string } | { type: 'variable'; name: string };

/** Unique variable names in order of first appearance. */
export function extractVariables(text: string): string[] {
  const names: string[] = [];
  for (const match of text.matchAll(variablePattern())) {
    const name = match[1];
    if (name !== undefined && !names.includes(name)) names.push(name);
  }
  return names;
}

/** Joins the parts into one prompt with Markdown section headings, in a fixed order. */
export function assemblePrompt(parts: PromptParts, labels: PromptSectionLabels): string {
  const sections: string[] = [];
  const add = (title: string, body: string) => sections.push(`## ${title}\n${body}`);

  add(labels.role, parts.role.trim());
  add(labels.context, parts.context.trim());
  add(labels.task, parts.instructions.map((step, index) => `${index + 1}. ${step.trim()}`).join('\n'));

  if (parts.examples.length > 0) {
    add(
      labels.examples,
      parts.examples
        .map(
          (example) =>
            `${labels.exampleInput}: ${example.input.trim()}\n${labels.exampleOutput}: ${example.output.trim()}`,
        )
        .join('\n\n'),
    );
  }

  if (parts.constraints.length > 0) {
    add(labels.constraints, parts.constraints.map((item) => `- ${item.trim()}`).join('\n'));
  }

  add(labels.outputFormat, parts.outputFormat.trim());

  const exitPath = parts.exitPath?.trim();
  if (exitPath) add(labels.exitPath, exitPath);

  const input = parts.input?.trim();
  if (input) add(labels.input, input);

  return sections.join('\n\n');
}

function collectText(parts: PromptParts): string {
  return [
    parts.role,
    parts.context,
    ...parts.instructions,
    ...parts.examples.flatMap((example) => [example.input, example.output]),
    ...parts.constraints,
    parts.outputFormat,
    parts.exitPath ?? '',
    parts.input ?? '',
  ].join('\n');
}

export function findVariableIssues(
  parts: PromptParts,
  declared: string[],
): { undeclared: string[]; unused: string[]; duplicates: string[] } {
  const used = extractVariables(collectText(parts));
  const duplicates = declared.filter((name, index) => declared.indexOf(name) !== index);
  return {
    undeclared: used.filter((name) => !declared.includes(name)),
    unused: declared.filter((name) => !used.includes(name)),
    duplicates: [...new Set(duplicates)],
  };
}

/**
 * Fails the build when a prompt card uses an undeclared variable, declares an unused one,
 * or declares the same name twice (which would create duplicate form field ids).
 */
export function assertVariablesConsistent(id: string, parts: PromptParts, declared: string[]): void {
  const { undeclared, unused, duplicates } = findVariableIssues(parts, declared);
  if (undeclared.length === 0 && unused.length === 0 && duplicates.length === 0) return;
  const problems: string[] = [];
  if (undeclared.length > 0) {
    problems.push(`undeclared variables: ${undeclared.map((name) => `{{${name}}}`).join(', ')}`);
  }
  if (unused.length > 0) problems.push(`declared but unused variables: ${unused.join(', ')}`);
  if (duplicates.length > 0) problems.push(`duplicate variables: ${duplicates.join(', ')}`);
  throw new Error(`Prompt "${id}" has ${problems.join('; ')}.`);
}

/** Splits text into literal text and {{variable}} segments, for rendering placeholders. */
export function splitTemplate(text: string): TemplateSegment[] {
  const segments: TemplateSegment[] = [];
  let cursor = 0;
  for (const match of text.matchAll(variablePattern())) {
    const start = match.index ?? 0;
    if (start > cursor) segments.push({ type: 'text', value: text.slice(cursor, start) });
    segments.push({ type: 'variable', name: match[1] ?? '' });
    cursor = start + match[0].length;
  }
  if (cursor < text.length) segments.push({ type: 'text', value: text.slice(cursor) });
  return segments;
}

/**
 * Replaces each {{name}} with its value in a single pass. Values are inserted literally:
 * they are never re-scanned for placeholders, and `$` patterns have no special meaning.
 * Empty, whitespace-only and missing values keep the placeholder.
 */
export function fillTemplate(text: string, values: Record<string, string>): string {
  return text.replace(variablePattern(), (placeholder: string, name: string) => {
    const value = values[name];
    return value !== undefined && value.trim() !== '' ? value : placeholder;
  });
}
