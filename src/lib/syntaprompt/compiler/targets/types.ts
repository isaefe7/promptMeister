// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
import type { TargetFamily } from '../../core/index.js';

/** A prompt component as placed by a target profile. */
export type Part = 'role' | 'goal' | 'context' | 'constraints' | 'examples' | 'output';

/**
 * How one model (family) reads prompts best. Profiles are plain data: a new model needs a new
 * profile object (see profiles.ts or registerProfile), not new code.
 */
export interface TargetProfile {
  /** Unique id used as compile target, e.g. "claude", "deepseek-reasoner". */
  id: string;
  family: TargetFamily;
  name: string;
  /** Why the profile looks the way it does (sources / vendor guidance). */
  rationale: string;
  /** Section syntax: XML tags or Markdown headings. */
  style: 'xml' | 'markdown';
  /** Parts sent as the system (developer) message. Empty: everything goes into the user message. */
  system: Part[];
  /** Order of the remaining parts in the user message. `long` is used once context exceeds longContextChars. */
  order: { short: Part[]; long: Part[] };
  longContextChars: number;
  /** Restate the task after long context ("sandwich"), for models that weight the end of the prompt. */
  repeatGoalAfterLongContext: boolean;
  /** XML tag names or Markdown heading titles per part. */
  labels: Record<Part, string>;
  /**
   * Chain-of-thought: `native` models reason on their own (never add a trigger);
   * `tag`/`phrase` add `text` when reasoning is requested; `none` never adds anything.
   */
  reasoning: { mode: 'native' | 'tag' | 'phrase' | 'none'; text?: string };
  /** Warning emitted when the module has few-shot examples (some reasoning models get worse with them). */
  examplesWarning?: string;
}
