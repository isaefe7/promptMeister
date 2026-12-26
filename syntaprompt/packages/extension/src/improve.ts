/**
 * "Improve the prompt in the chat box": reads what the visitor typed, finds its parts with the SyntaPrompt parser,
 * lists what is missing and rewrites it in the layout of the chosen model. No DOM, no network.
 */
import { compile, parsePrompt } from '@syntaprompt/compiler';
import { check, toIR, type CompressionLevel, type IRModule } from '@syntaprompt/core';

export type PartKey = 'role' | 'goal' | 'context' | 'constraints' | 'examples' | 'output';
export const PART_KEYS: readonly PartKey[] = ['role', 'goal', 'context', 'constraints', 'examples', 'output'];

/** Parts worth suggesting when missing, most useful first (a task is required; examples are optional). */
const SUGGEST: readonly PartKey[] = ['goal', 'output', 'role', 'context', 'constraints'];

export interface Improvement {
  ir: IRModule;
  /** How sure the parser is (0..1); 1 for .upm files. */
  confidence: number;
  present: Record<PartKey, boolean>;
  /** Missing parts worth adding, most useful first. */
  missing: PartKey[];
  /** The prompt rewritten for the target. */
  text: string;
  /** Variables ({{name}}) the prompt has; their values are not filled in here. */
  variables: string[];
  warnings: string[];
}

/** Shortest text worth improving: a greeting or a one-word question is left alone. */
export const MIN_LENGTH = 20;

export function improve(raw: string, target: string, compression: CompressionLevel = 'none'): Improvement | undefined {
  const text = raw.trim();
  if (text.length < MIN_LENGTH) return undefined;
  let ir: IRModule;
  let confidence = 1;
  if (text.startsWith('---')) {
    const r = check(text);
    if (!r.ok || !r.document) return undefined;
    ir = toIR(r.document);
  } else {
    const p = parsePrompt(text);
    ir = p.ir;
    confidence = p.confidence;
  }
  const blocks = [ir.shared, ...ir.steps];
  const present: Record<PartKey, boolean> = {
    role: blocks.some((b) => !!b.role),
    goal: blocks.some((b) => !!b.goal),
    context: blocks.some((b) => !!b.context),
    constraints: blocks.some((b) => b.constraints.length > 0),
    examples: blocks.some((b) => b.examples.length > 0),
    output: blocks.some((b) => !!b.output),
  };
  const compiled = compile(ir, target, { compression });
  return {
    ir,
    confidence,
    present,
    missing: SUGGEST.filter((k) => !present[k]),
    text: compiled.text,
    variables: Object.keys(ir.variables),
    warnings: compiled.warnings,
  };
}
