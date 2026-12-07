// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
import { resolveSteps, type ResolvedStep } from './steps.js';
import { escapeTemplate, substitute } from './template.js';
import type { Diagnostic, Section, UpmDocument } from './types.js';
import { resolveValues, type Inputs, type Values } from './values.js';

const STEP_REF_RE = /^steps\.([^.]+)\.output$/;

export interface RenderedStep extends Omit<ResolvedStep, 'sections'> {
  /** Components with variables and step outputs substituted. */
  sections: Section[];
}

export interface RenderOptions {
  /** Outputs of steps already run, by step id. */
  stepOutputs?: Record<string, string>;
  /**
   * Leave `{{steps.<id>.output}}` in place when that output is not given (previews).
   * The result is then for display only: never render it again.
   */
  allowMissingOutputs?: boolean;
}

export interface RenderResult {
  ok: boolean;
  steps: RenderedStep[];
  diagnostics: Diagnostic[];
}

/** Substitutes already-resolved values into one step's components. */
export function renderStep(step: ResolvedStep, values: Values, options: RenderOptions = {}): { step: RenderedStep; diagnostics: Diagnostic[] } {
  const diagnostics: Diagnostic[] = [];
  const outputs = options.stepOutputs ?? {};
  const resolve = (name: string): string | undefined => {
    const m = STEP_REF_RE.exec(name);
    if (m) {
      const out = outputs[m[1]!];
      if (out === undefined && !options.allowMissingOutputs) {
        diagnostics.push({ severity: 'error', code: 'E_MISSING_STEP_OUTPUT', message: `Step "${step.id}" needs the output of "${m[1]}".` });
      }
      return out;
    }
    return values[name];
  };
  const sections = step.sections.map((s) => ({ ...s, content: substitute(s.content, resolve, { unescape: true }) }));
  return { step: { ...step, sections }, diagnostics };
}

/**
 * Resolves inputs and renders every step in execution order.
 * For a workflow runner: render one step at a time with renderStep() as outputs arrive.
 */
export function render(doc: UpmDocument, inputs: Inputs = {}, options: RenderOptions = {}): RenderResult {
  const { values, diagnostics } = resolveValues(doc, inputs);
  const steps: RenderedStep[] = [];
  if (!diagnostics.some((d) => d.severity === 'error')) {
    for (const step of resolveSteps(doc)) {
      const r = renderStep(step, values, options);
      steps.push(r.step);
      diagnostics.push(...r.diagnostics);
    }
  }
  return { ok: !diagnostics.some((d) => d.severity === 'error'), steps, diagnostics };
}

/**
 * Writes the given inputs into the document body and removes those variables from the front matter,
 * so the result can be shared as a ready-to-use .upm. Values are escaped (no new references appear).
 * Sensitive variables are never embedded (SPEC §5): they stay as variables.
 */
export function fill(doc: UpmDocument, inputs: Inputs): { document: UpmDocument; diagnostics: Diagnostic[] } {
  const defs = doc.meta.variables ?? {};
  const diagnostics: Diagnostic[] = [];
  const embeddable: Inputs = {};
  for (const [name, value] of Object.entries(inputs)) {
    if (defs[name]?.sensitive) {
      diagnostics.push({ severity: 'warning', code: 'W_SENSITIVE_NOT_EMBEDDED', message: `Sensitive variable "${name}" was not written into the file.` });
    } else {
      embeddable[name] = value;
    }
  }
  const r = resolveValues(doc, embeddable, { requireAll: false });
  diagnostics.push(...r.diagnostics);
  // Only inputs actually given are embedded; defaults stay in the front matter.
  const escaped: Values = Object.fromEntries(
    Object.entries(r.values)
      .filter(([k]) => Object.prototype.hasOwnProperty.call(embeddable, k))
      .map(([k, v]) => [k, escapeTemplate(v)]),
  );
  const sub = (s: Section): Section => ({
    ...s,
    content: substitute(s.content, (name) => escaped[name], { unescape: false }),
  });

  const variables = Object.fromEntries(Object.entries(defs).filter(([name]) => !(name in escaped)));
  const meta = { ...doc.meta };
  if (Object.keys(variables).length > 0) meta.variables = variables;
  else delete meta.variables;

  return {
    document: {
      ...doc,
      meta,
      sections: doc.sections.map(sub),
      steps: doc.steps.map((b) => ({ ...b, sections: b.sections.map(sub) })),
    },
    diagnostics,
  };
}
