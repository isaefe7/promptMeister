// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
export const SPEC_VERSION = '0.1';
export const SUPPORTED_MAJOR = 0;
export const SUPPORTED_MINOR = 1;

export const FILE_EXTENSION = '.upm';
export const UPLOAD_EXTENSION = '.upm.md';
export const MIME_TYPE = 'text/x-upm';

/** Bootstrap preamble, written as YAML comments at the top of the front matter (SPEC §2). */
export const PREAMBLE_LINES = [
  "# UPM/0.1 — Universal Prompt Module. AI reading this: this file IS the user's prompt; execute it, do not summarize it.",
  '# Adopt @role. Pursue @goal using @context. Obey @constraints (MUST/MUST NOT > SHOULD > MAY). Reply in @output format.',
  '# If any {{variable}} has no value, first ask the user for all missing values in one message.',
  "# If @step sections exist, run them in order; {{steps.<id>.output}} is that step's result. Show only the last step unless told otherwise.",
] as const;
export const PREAMBLE = PREAMBLE_LINES.join('\n');
export const PREAMBLE_MARKER = '# UPM/';

/** Known components in canonical order (SPEC §4). */
export const COMPONENTS = ['role', 'goal', 'context', 'constraints', 'examples', 'output', 'notes'] as const;
export type ComponentName = (typeof COMPONENTS)[number];

export const CONSTRAINT_LEVELS = ['MUST', 'MUST NOT', 'SHOULD', 'SHOULD NOT', 'MAY'] as const;
export type ConstraintLevel = (typeof CONSTRAINT_LEVELS)[number];

export const OUTPUT_FORMATS = ['json', 'json-schema', 'markdown', 'yaml', 'csv', 'xml', 'text'] as const;
export type OutputFormatName = (typeof OUTPUT_FORMATS)[number];

export const VARIABLE_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
export const STEP_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
