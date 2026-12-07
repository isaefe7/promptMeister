// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
export type Severity = 'error' | 'warning';

export type DiagnosticCode =
  // parse
  | 'E_FRONTMATTER'
  | 'E_YAML'
  | 'E_HEADING_LEVEL'
  | 'W_TEXT_OUTSIDE_COMPONENT'
  | 'W_UNCLOSED_FENCE'
  // validate
  | 'E_VERSION_UNSUPPORTED'
  | 'W_VERSION_NEWER'
  | 'E_SCHEMA'
  | 'W_SCHEMA_NEWER'
  | 'W_NO_PREAMBLE'
  | 'E_NO_GOAL'
  | 'E_DUPLICATE_COMPONENT'
  | 'W_UNKNOWN_COMPONENT'
  | 'E_UNDEFINED_VARIABLE'
  | 'W_UNUSED_VARIABLE'
  | 'W_MALFORMED_REFERENCE'
  | 'E_STEP_ID'
  | 'E_DUPLICATE_STEP'
  | 'E_STEP_MISMATCH'
  | 'E_UNKNOWN_NEEDS'
  | 'E_STEP_CYCLE'
  | 'E_MULTIPLE_FINAL'
  | 'E_INVALID_STEP_REFERENCE'
  | 'E_ROUTER_NO_ROUTES'
  | 'E_ROUTES_NOT_ROUTER'
  | 'E_WHEN_NOT_NEEDED'
  | 'E_WHEN_NOT_ROUTER'
  | 'E_UNKNOWN_ROUTE'
  | 'E_REVISE_NOT_CRITIC'
  | 'E_REVISE_NOT_NEEDED'
  | 'W_MAX_ROUNDS_UNUSED'
  | 'E_EXAMPLE_INCOMPLETE'
  | 'E_OUTPUT_SCHEMA_JSON'
  // values / render
  | 'E_MISSING_VARIABLE'
  | 'E_INVALID_VALUE'
  | 'W_UNKNOWN_INPUT'
  | 'E_UNKNOWN_STEP'
  | 'E_MISSING_STEP_OUTPUT'
  | 'W_SENSITIVE_NOT_EMBEDDED';

export interface Diagnostic {
  severity: Severity;
  code: DiagnosticCode;
  message: string;
  /** 1-based line in the source file, when known. */
  line?: number;
  /** JSON pointer into the front matter, for schema diagnostics. */
  path?: string;
}

export type VariableType = 'string' | 'text' | 'number' | 'integer' | 'boolean' | 'enum' | 'list' | 'json';

export interface VariableDef {
  type: VariableType;
  description?: string;
  /** Defaults to true. */
  required?: boolean;
  default?: unknown;
  sensitive?: boolean;
  enum?: (string | number)[];
  [extension: `x-${string}`]: unknown;
}

export type StepRole = 'worker' | 'critic' | 'router';

export interface StepMeta {
  id: string;
  needs?: string[];
  role?: StepRole;
  final?: boolean;
  description?: string;
  /** Router steps: the labels the step chooses from (SPEC §6.1). */
  routes?: string[];
  /** Run only when a router in `needs` chose one of these labels: `{ <router id>: label | label[] }`. */
  when?: Record<string, string | string[]>;
  /** Critic steps: the step in `needs` to send back with the critique when the verdict is REVISE. */
  revise?: string;
  /** Critic steps: how many revisions at most (default 1). */
  max_rounds?: number;
  [extension: `x-${string}`]: unknown;
}

export type TargetFamily = 'claude' | 'gpt' | 'gemini' | 'deepseek' | 'llama' | 'qwen' | 'mistral' | 'generic';
export type CompressionLevel = 'none' | 'light' | 'balanced' | 'aggressive';

/** Front matter fields defined by the spec (no index signature, so Omit/Pick keep them). */
export interface UpmMetaFields {
  upm: string;
  id: string;
  name: string;
  version?: string;
  description?: string;
  lang?: string;
  authors?: string[];
  license?: string;
  tags?: string[];
  targets?: TargetFamily[];
  compression?: CompressionLevel;
  variables?: Record<string, VariableDef>;
  steps?: StepMeta[];
  forked_from?: string;
  source?: {
    raw_sha256?: string;
    raw_tokens?: number;
    compiled_tokens?: number;
    tokenizer?: string;
    compiler?: string;
  };
}

export interface UpmMeta extends UpmMetaFields {
  [extension: string]: unknown;
}

/** A `## @name` component section. */
export interface Section {
  /** Component keyword, lower-cased, without `@` (e.g. `goal`). */
  name: string;
  /** Section text with leading/trailing blank lines removed. */
  content: string;
  /** 1-based line of the `## @name` heading. */
  line: number;
  /** 1-based line of the first content line. */
  contentLine: number;
}

/** A `# @step <id>` block. */
export interface StepBlock {
  id: string;
  line: number;
  /** Free text between the step heading and its first component. */
  lead: string;
  sections: Section[];
}

export interface UpmDocument {
  meta: UpmMeta;
  hasPreamble: boolean;
  /** Free text between the front matter and the first component. Ignored by compilers. */
  lead: string;
  /** Components before the first step heading (shared by all steps). */
  sections: Section[];
  steps: StepBlock[];
}

export interface ParseResult {
  document?: UpmDocument;
  diagnostics: Diagnostic[];
}
