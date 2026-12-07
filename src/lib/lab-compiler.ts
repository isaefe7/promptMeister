/**
 * Bridge between the Prompt Laboratuvarı form (src/lib/prompt-lab.ts, LabDraft) and the SyntaPrompt compiler
 * (src/lib/syntaprompt/, copied by scripts/sync-syntaprompt.mjs):
 * - a pasted prompt (plain text or .upm) is split into parts and can be moved into the form (irToDraft);
 * - the form draft becomes a SyntaPrompt module that compiles into a chosen model's layout (draftToModule);
 * - context-window and cost arithmetic, and the rule that sensitive values are never saved.
 * No DOM, no network.
 */
import { extractVariables } from './prompt';
import { splitLines, type LabDraft } from './prompt-lab';
import { parsePrompt, recommendLevel, type UnitReport } from './syntaprompt/compiler/index';
import { slugify } from './syntaprompt/compiler/text';
import {
  check,
  serialize,
  toIR,
  fromIR,
  VARIABLE_NAME_RE,
  type CompressionLevel,
  type Diagnostic,
  type IRConstraint,
  type IRModule,
  type VariableDef,
} from './syntaprompt/core/index';

export type PartKey = 'role' | 'goal' | 'context' | 'constraints' | 'examples' | 'output';
export const PART_KEYS: readonly PartKey[] = ['role', 'goal', 'context', 'constraints', 'examples', 'output'];
export const COMPRESSION_LEVELS: readonly CompressionLevel[] = ['none', 'light', 'balanced', 'aggressive'];
/** Longest pasted prompt (characters). */
export const MAX_SOURCE_LENGTH = 50_000;

// ---------- pasted prompts ----------

export interface Highlight {
  start: number;
  end: number;
  part: UnitReport['target'];
  /** 0..1; below 0.6 the page marks the highlight as unsure. */
  confidence: number;
}

export interface PasteAnalysis {
  mode: 'empty' | 'text' | 'upm';
  ok: boolean;
  ir?: IRModule;
  /** How sure the parser is (plain text only). */
  confidence?: number;
  highlights: Highlight[];
  diagnostics: Diagnostic[];
}

export const isUpmSource = (source: string): boolean => source.replace(/^﻿/, '').trimStart().startsWith('---');

export function analyzePaste(source: string): PasteAnalysis {
  if (!source.trim()) return { mode: 'empty', ok: false, highlights: [], diagnostics: [] };
  if (isUpmSource(source)) {
    const r = check(source.replace(/^﻿/, '').trimStart());
    return { mode: 'upm', ok: r.ok, ...(r.ok && r.document ? { ir: toIR(r.document) } : {}), highlights: [], diagnostics: r.diagnostics };
  }
  const p = parsePrompt(source);
  return {
    mode: 'text',
    ok: !p.diagnostics.some((d) => d.severity === 'error'),
    ir: p.ir,
    confidence: p.confidence,
    highlights: locate(source, p.units),
    diagnostics: p.diagnostics,
  };
}

/** Finds each unit in the source, in order; whitespace may differ (the parser joins wrapped lines). */
export function locate(source: string, units: readonly Pick<UnitReport, 'text' | 'target' | 'confidence'>[]): Highlight[] {
  const out: Highlight[] = [];
  let from = 0;
  for (const u of units) {
    const words = u.text.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    const pattern = new RegExp(words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'u');
    const m = pattern.exec(source.slice(from));
    if (!m) continue;
    const start = from + m.index;
    out.push({ start, end: start + m[0].length, part: u.target, confidence: u.confidence });
    from = start + m[0].length;
  }
  return out;
}

export function presentParts(ir: IRModule): Record<PartKey, boolean> {
  const blocks = [ir.shared, ...ir.steps];
  return {
    role: blocks.some((b) => !!b.role),
    goal: blocks.some((b) => !!b.goal),
    context: blocks.some((b) => !!b.context),
    constraints: blocks.some((b) => b.constraints.length > 0),
    examples: blocks.some((b) => b.examples.length > 0),
    output: blocks.some((b) => !!b.output),
  };
}

// ---------- constraint lines ----------

const LEVEL_PREFIX = /^(MUST NOT|SHOULD NOT|MUST|SHOULD|MAY)\s*:\s*/;

/**
 * One form line per constraint. MUST is the plain default; other levels keep a "LEVEL: " prefix because the
 * English parser moves "Do not …" into the level (the text alone would read as an order to do it).
 */
export function constraintLine(c: IRConstraint): string {
  return c.level === 'MUST' ? c.text : `${c.level}: ${c.text}`;
}

export function parseConstraintLine(line: string): IRConstraint {
  const m = LEVEL_PREFIX.exec(line);
  return m ? { level: m[1] as IRConstraint['level'], text: line.slice(m[0].length).trim() } : { level: 'MUST', text: line };
}

// ---------- pasted module -> form draft ----------

const join = (parts: (string | undefined)[]) => parts.map((p) => p?.trim()).filter(Boolean).join('\n\n');

/** Moves a parsed prompt into the form. Workflow steps are flattened in order (their goals become task steps). */
export function irToDraft(ir: IRModule): LabDraft {
  const blocks = [ir.shared, ...ir.steps];
  const seen = new Set<string>();
  const constraints = blocks
    .flatMap((b) => b.constraints)
    .map(constraintLine)
    .filter((line) => !seen.has(line) && (seen.add(line), true));
  return {
    title: ir.meta.name && ir.meta.name !== ir.meta.id ? ir.meta.name : '',
    role: blocks.find((b) => b.role)?.role?.trim() ?? '',
    context: join(blocks.map((b) => b.context)),
    instructions: blocks
      .map((b) => b.goal?.trim())
      .filter((g): g is string => !!g)
      .join('\n'),
    examples: blocks.flatMap((b) => b.examples).map((e) => ({ input: e.input, output: e.output })),
    constraints: constraints.join('\n'),
    outputFormat: join(blocks.map((b) => (b.output ? join([b.output.text, b.output.spec]) : undefined))),
    exitPath: '',
    input: '',
  };
}

// ---------- form draft -> compilable module ----------

/** Variable names the compiler can fill ({{name}} with ASCII letters, digits and _). Others stay as written. */
export function draftVariables(assembled: string): { usable: string[]; unusable: string[] } {
  const names = extractVariables(assembled);
  return { usable: names.filter((n) => VARIABLE_NAME_RE.test(n)), unusable: names.filter((n) => !VARIABLE_NAME_RE.test(n)) };
}

export function draftToModule(draft: LabDraft, locale: string, fallbackName: string): IRModule {
  const steps = splitLines(draft.instructions);
  const constraints = splitLines(draft.constraints).map(parseConstraintLine);
  if (draft.exitPath.trim()) constraints.push({ level: 'MUST', text: draft.exitPath.trim() });
  const text = [draft.role, draft.context, draft.instructions, draft.constraints, draft.outputFormat, draft.exitPath, draft.input, ...draft.examples.flatMap((e) => [e.input, e.output])].join('\n');
  const variables: Record<string, VariableDef> = Object.fromEntries(draftVariables(text).usable.map((n) => [n, { type: 'text' } satisfies VariableDef]));
  const name = draft.title.trim() || fallbackName;
  return {
    meta: { upm: '0.1', id: slugify(name) || 'prompt', name, lang: locale },
    variables,
    shared: {
      ...(draft.role.trim() ? { role: draft.role.trim() } : {}),
      ...(steps.length ? { goal: steps.length === 1 ? steps[0]! : steps.map((s, i) => `${i + 1}. ${s}`).join('\n') } : {}),
      ...(join([draft.context, draft.input]) ? { context: join([draft.context, draft.input]) } : {}),
      constraints,
      examples: draft.examples.filter((e) => e.input.trim() || e.output.trim()).map((e) => ({ input: e.input.trim(), output: e.output.trim() })),
      ...(draft.outputFormat.trim() ? { output: { text: draft.outputFormat.trim() } } : {}),
      extra: [],
    },
    steps: [],
  };
}

/** The module as .upm text (download). */
export function moduleToUpm(ir: IRModule): string {
  return serialize(fromIR(ir));
}

// ---------- values ----------

/** Required variables without a value or default. */
export function missingValues(variables: Record<string, VariableDef>, values: Record<string, string>): string[] {
  return Object.entries(variables)
    .filter(([name, def]) => !values[name] && def.default === undefined && def.required !== false)
    .map(([name]) => name);
}

/** Values that may be saved: known names only, never sensitive ones, never empty ones. */
export function storableValues(variables: Record<string, VariableDef>, values: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).filter(([name, value]) => value !== '' && variables[name] !== undefined && variables[name]?.sensitive !== true),
  );
}

/** A saved draft read back from the database, reduced to the LabDraft shape (strings only). */
export function sanitizeDraft(raw: unknown): LabDraft {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const s = (k: string) => (typeof o[k] === 'string' ? (o[k] as string) : '');
  const examples = Array.isArray(o.examples)
    ? (o.examples as unknown[])
        .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object')
        .slice(0, 6)
        .map((e) => ({ input: typeof e.input === 'string' ? e.input : '', output: typeof e.output === 'string' ? e.output : '' }))
    : [];
  return {
    title: s('title'),
    role: s('role'),
    context: s('context'),
    instructions: s('instructions'),
    examples,
    constraints: s('constraints'),
    outputFormat: s('outputFormat'),
    exitPath: s('exitPath'),
    input: s('input'),
  };
}

export const isEmptyDraft = (d: LabDraft): boolean =>
  [d.role, d.context, d.instructions, d.constraints, d.outputFormat, d.exitPath, d.input].every((v) => !v.trim()) &&
  d.examples.every((e) => !e.input.trim() && !e.output.trim());

// ---------- context window and cost ----------

export interface BudgetInput {
  promptTokens: number;
  outputTokens: number;
  requestsPerDay: number;
  contextWindow: number;
  /** USD per million tokens; undefined until the visitor enters a price. */
  priceIn?: number;
  priceOut?: number;
}

export interface Budget {
  share: number;
  fits: boolean;
  recommended: Exclude<CompressionLevel, 'none'>;
  perRequest?: number;
  perDay?: number;
  per30Days?: number;
}

const usable = (n: number | undefined): n is number => n !== undefined && Number.isFinite(n) && n >= 0;

export function simulate(b: BudgetInput): Budget {
  const window = Math.max(1, b.contextWindow);
  const output = Math.max(0, b.outputTokens);
  const share = (b.promptTokens + output) / window;
  const out: Budget = { share, fits: share <= 1, recommended: recommendLevel(b.promptTokens, window) };
  if (usable(b.priceIn) && usable(b.priceOut)) {
    out.perRequest = (b.promptTokens * b.priceIn + output * b.priceOut) / 1_000_000;
    out.perDay = out.perRequest * Math.max(0, b.requestsPerDay);
    out.per30Days = out.perDay * 30;
  }
  return out;
}
