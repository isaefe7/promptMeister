// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
/**
 * Intermediate Representation (IR): the model-independent AST that parsers produce and transpilers consume.
 * A .upm document and an IRModule convert into each other: toIR(parse(x)) / serialize(fromIR(ir)).
 */
import { parseConstraints, parseExamples, parseOutput, type Constraint, type OutputSpec } from './components.js';
import { COMPONENTS, type ConstraintLevel } from './constants.js';
import type { Section, StepRole, UpmDocument, UpmMeta, UpmMetaFields, VariableDef } from './types.js';

export interface IRConstraint {
  level: ConstraintLevel;
  text: string;
}

export interface IRExample {
  input: string;
  output: string;
}

export interface IROutput {
  /** Format hint. Written to .upm only together with `spec` (as a fenced block). */
  format?: OutputSpec['format'];
  spec?: string;
  text: string;
}

/** One set of components. Text may contain {{variable}} and {{steps.<id>.output}} references. */
export interface IRBlock {
  role?: string;
  goal?: string;
  context?: string;
  constraints: IRConstraint[];
  examples: IRExample[];
  output?: IROutput;
  /** Human-only notes; transpilers do not send them. */
  notes?: string;
  /** Unknown components, kept for lossless round-trips. */
  extra: Section[];
}

export interface IRStep extends IRBlock {
  id: string;
  needs: string[];
  final?: boolean;
  kind?: StepRole;
  description?: string;
  routes?: string[];
  when?: Record<string, string | string[]>;
  revise?: string;
  maxRounds?: number;
}

export interface IRModule {
  meta: Omit<UpmMetaFields, 'variables' | 'steps'> & { [extension: `x-${string}`]: unknown };
  variables: Record<string, VariableDef>;
  /** Components shared by every step (or the whole prompt when `steps` is empty). */
  shared: IRBlock;
  /** Workflow steps in file order; empty for a single-step module. */
  steps: IRStep[];
}

export function emptyBlock(): IRBlock {
  return { constraints: [], examples: [], extra: [] };
}

function blockFromSections(sections: readonly Section[]): IRBlock {
  const b = emptyBlock();
  for (const s of sections) {
    switch (s.name) {
      case 'role':
      case 'goal':
      case 'context':
      case 'notes':
        b[s.name] = s.content;
        break;
      case 'constraints':
        b.constraints = parseConstraints(s.content).map(({ level, text }: Constraint) => ({ level, text }));
        break;
      case 'examples':
        b.examples = parseExamples(s.content)
          .filter((e) => e.input !== undefined && e.output !== undefined)
          .map((e) => ({ input: e.input!, output: e.output! }));
        break;
      case 'output': {
        const o = parseOutput(s.content);
        b.output = { text: o.text, ...(o.format ? { format: o.format } : {}), ...(o.spec !== undefined ? { spec: o.spec } : {}) };
        break;
      }
      default:
        b.extra.push(s);
    }
  }
  return b;
}

/** Document to IR. Assumes a validated document. */
export function toIR(doc: UpmDocument): IRModule {
  const { variables, steps, ...meta } = doc.meta;
  return {
    meta: meta as IRModule['meta'],
    variables: { ...(variables ?? {}) },
    shared: blockFromSections(doc.sections),
    steps: (steps ?? []).map((m) => {
      const block = doc.steps.find((s) => s.id === m.id);
      return {
        ...blockFromSections(block?.sections ?? []),
        id: m.id,
        needs: [...(m.needs ?? [])],
        ...(m.final !== undefined ? { final: m.final } : {}),
        ...(m.role ? { kind: m.role } : {}),
        ...(m.description ? { description: m.description } : {}),
        ...(m.routes ? { routes: [...m.routes] } : {}),
        ...(m.when ? { when: { ...m.when } } : {}),
        ...(m.revise ? { revise: m.revise } : {}),
        ...(m.max_rounds !== undefined ? { maxRounds: m.max_rounds } : {}),
      };
    }),
  };
}

/** A fence longer than any backtick run inside the code, so content cannot close it. */
function fence(info: string, code: string): string {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map((m) => m[0].length));
  const ticks = '`'.repeat(longest + 1);
  return `${ticks}${info}\n${code}\n${ticks}`;
}

function sectionsFromBlock(b: IRBlock): Section[] {
  const out: { name: string; content: string }[] = [];
  if (b.role) out.push({ name: 'role', content: b.role });
  if (b.goal) out.push({ name: 'goal', content: b.goal });
  if (b.context) out.push({ name: 'context', content: b.context });
  if (b.constraints.length > 0) {
    out.push({ name: 'constraints', content: b.constraints.map((c) => `- ${c.level}: ${c.text.replace(/\n+/g, ' ')}`).join('\n') });
  }
  if (b.examples.length > 0) {
    out.push({
      name: 'examples',
      content: b.examples.map((e) => `### example\n${fence('input', e.input)}\n${fence('output', e.output)}`).join('\n\n'),
    });
  }
  if (b.output) {
    const parts = [b.output.text, b.output.spec !== undefined && b.output.format ? fence(b.output.format, b.output.spec) : ''];
    out.push({ name: 'output', content: parts.filter(Boolean).join('\n') });
  }
  if (b.notes) out.push({ name: 'notes', content: b.notes });
  out.push(...b.extra);
  return out.map((s) => ({ ...s, line: 0, contentLine: 0 }));
}

/** IR to document (line numbers are 0: serialize() and parse() again for real ones). */
export function fromIR(ir: IRModule): UpmDocument {
  const meta: UpmMeta = { ...ir.meta } as UpmMeta;
  if (Object.keys(ir.variables).length > 0) meta.variables = ir.variables;
  if (ir.steps.length > 0) {
    meta.steps = ir.steps.map((s) => ({
      id: s.id,
      ...(s.needs.length > 0 ? { needs: s.needs } : {}),
      ...(s.kind ? { role: s.kind } : {}),
      ...(s.final !== undefined ? { final: s.final } : {}),
      ...(s.description ? { description: s.description } : {}),
      ...(s.routes ? { routes: s.routes } : {}),
      ...(s.when ? { when: s.when } : {}),
      ...(s.revise ? { revise: s.revise } : {}),
      ...(s.maxRounds !== undefined ? { max_rounds: s.maxRounds } : {}),
    }));
  }
  return {
    meta,
    hasPreamble: true,
    lead: '',
    sections: sectionsFromBlock(ir.shared),
    steps: ir.steps.map((s) => ({ id: s.id, line: 0, lead: '', sections: sectionsFromBlock(s) })),
  };
}

export interface ResolvedIRStep extends IRBlock {
  id: string;
  needs: string[];
  final: boolean;
  kind?: StepRole;
  routes?: string[];
  when?: Record<string, string | string[]>;
  revise?: string;
  maxRounds?: number;
}

/**
 * Steps in execution order with shared components merged in (the step overrides; constraints concatenate).
 * A single-step module yields one step with id `main`.
 */
export function resolveIR(ir: IRModule): ResolvedIRStep[] {
  if (ir.steps.length === 0) return [{ ...ir.shared, id: 'main', needs: [], final: true }];
  const ids = ir.steps.map((s) => s.id);
  const done = new Set<string>();
  const order: IRStep[] = [];
  while (order.length < ir.steps.length) {
    const next = ir.steps.find((s) => !done.has(s.id) && s.needs.every((n) => done.has(n) || !ids.includes(n)));
    if (!next) break; // cycle: validate() reports it
    done.add(next.id);
    order.push(next);
  }
  const finalId = ir.steps.find((s) => s.final)?.id ?? order[order.length - 1]?.id;
  return order.map((s) => {
    const merged: ResolvedIRStep = {
      ...ir.shared,
      id: s.id,
      needs: s.needs,
      final: s.id === finalId,
      ...(s.kind ? { kind: s.kind } : {}),
      ...(s.routes ? { routes: s.routes } : {}),
      ...(s.when ? { when: s.when } : {}),
      ...(s.revise ? { revise: s.revise } : {}),
      ...(s.maxRounds !== undefined ? { maxRounds: s.maxRounds } : {}),
    };
    for (const key of COMPONENTS) {
      if (key === 'constraints') merged.constraints = [...ir.shared.constraints, ...s.constraints];
      else if (key === 'examples') merged.examples = s.examples.length > 0 ? s.examples : ir.shared.examples;
      else if (s[key] !== undefined) (merged as unknown as Record<string, unknown>)[key] = s[key];
    }
    merged.extra = [...ir.shared.extra, ...s.extra];
    return merged;
  });
}
