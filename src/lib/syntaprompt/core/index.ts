// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
import { parse } from './parse.js';
import type { Diagnostic, UpmDocument } from './types.js';
import { validate } from './validate.js';

export * from './constants.js';
export * from './types.js';
export { parse } from './parse.js';
export { validate } from './validate.js';
export { serialize, type SerializeOptions } from './serialize.js';
export { render, renderStep, fill, type RenderOptions, type RenderResult, type RenderedStep } from './render.js';
export { resolveValues, resolveVariableValues, missingVariables, formatValue, type Inputs, type Values, type ResolveOptions } from './values.js';
export { resolveSteps, composeSections, stepOrder, MAIN_STEP, type ResolvedStep, type StepOrder } from './steps.js';
export { parseConstraints, parseExamples, parseOutput, type Constraint, type Example, type OutputSpec } from './components.js';
export { scanFences, fenceMask, trimBlankLines, type Fence } from './markdown.js';
export { findRefs, findMalformed, substitute, escapeTemplate, type VarRef } from './template.js';
export { UPM_SCHEMA } from './schema.generated.js';
export {
  toIR,
  fromIR,
  resolveIR,
  emptyBlock,
  type IRModule,
  type IRBlock,
  type IRStep,
  type IRConstraint,
  type IRExample,
  type IROutput,
  type ResolvedIRStep,
} from './ir.js';

export interface CheckResult {
  ok: boolean;
  document?: UpmDocument;
  diagnostics: Diagnostic[];
}

/** parse() + validate(). `ok` is false when any error was found. */
export function check(source: string): CheckResult {
  const parsed = parse(source);
  const diagnostics = [...parsed.diagnostics];
  if (parsed.document) diagnostics.push(...validate(parsed.document));
  diagnostics.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
  return {
    ok: parsed.document !== undefined && !diagnostics.some((d) => d.severity === 'error'),
    ...(parsed.document ? { document: parsed.document } : {}),
    diagnostics,
  };
}

export class UpmError extends Error {
  constructor(readonly diagnostics: Diagnostic[]) {
    super(diagnostics.filter((d) => d.severity === 'error').map((d) => (d.line ? `line ${d.line}: ` : '') + d.message).join('\n'));
    this.name = 'UpmError';
  }
}

/** Parses and validates; throws UpmError on any error. Warnings are returned. */
export function load(source: string): { document: UpmDocument; warnings: Diagnostic[] } {
  const r = check(source);
  if (!r.ok || !r.document) throw new UpmError(r.diagnostics);
  return { document: r.document, warnings: r.diagnostics };
}

/** Human-readable one-line form of a diagnostic: `error E_CODE line 12: message`. */
export function formatDiagnostic(d: Diagnostic, file?: string): string {
  const where = [file, d.line !== undefined ? `line ${d.line}` : d.path].filter(Boolean).join(' ');
  return `${d.severity} ${d.code}${where ? ` ${where}` : ''}: ${d.message}`;
}
