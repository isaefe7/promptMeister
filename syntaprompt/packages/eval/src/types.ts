import type { CompressionLevel } from '@syntaprompt/core';

/** Deterministic checks on a model output. Regex flags default to `iu` (add `m` for per-line ^ and $). */
export type Check =
  | { type: 'max_words'; value: number }
  | { type: 'min_words'; value: number }
  | { type: 'max_chars'; value: number }
  | { type: 'max_lines'; value: number }
  | { type: 'bullets'; min?: number; max?: number }
  | { type: 'forbidden'; pattern: string; label?: string; flags?: string }
  | { type: 'required'; pattern: string; label?: string; flags?: string }
  | { type: 'json' }
  | { type: 'json_schema'; schema: Record<string, unknown> }
  | { type: 'language'; value: 'tr' | 'en' }
  | { type: 'one_of'; values: string[] };

export interface EvalTask {
  id: string;
  lang: 'tr' | 'en';
  /** Category, e.g. email, extraction, summary, classification. */
  kind: string;
  /** The messy, human-written prompt, sent as-is in the `raw` arm. */
  raw: string;
  checks: Check[];
  /** Extra note for the judge (what a good answer looks like). */
  rubric?: string;
}

export type ArmId = 'raw' | 'compiled' | `compiled+${Exclude<CompressionLevel, 'none'>}`;

export interface CheckResult {
  check: Check;
  passed: boolean;
  detail?: string;
}

export interface ArmRun {
  arm: ArmId;
  repeat: number;
  inputTokens: number;
  output: string;
  checks: CheckResult[];
  /** passed / total checks (1 when there are none). */
  score: number;
  error?: string;
}

export type Verdict = 'win' | 'loss' | 'tie';

export interface JudgeResult {
  /** Outcome for the challenger arm against `raw`. */
  arm: ArmId;
  repeat: number;
  verdict: Verdict;
  /** Winners of the two orderings, as seen by the judge. */
  votes: [string, string];
  reasons: [string, string];
}

export interface TaskResult {
  task: EvalTask;
  runs: ArmRun[];
  judgements: JudgeResult[];
}

export interface ArmSummary {
  arm: ArmId;
  meanScore: number;
  /** Share of runs that passed every check. */
  allPassRate: number;
  meanInputTokens: number;
  errors: number;
  /** Against raw, from the judge (absent for raw or without a judge). */
  wins?: number;
  losses?: number;
  ties?: number;
}

export interface EvalReport {
  model: string;
  judge?: string;
  target: string;
  repeats: number;
  startedAt: string;
  tasks: TaskResult[];
  summary: ArmSummary[];
}
