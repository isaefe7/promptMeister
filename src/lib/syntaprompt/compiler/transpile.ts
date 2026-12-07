// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
/**
 * Cross-model transpiler: IR -> the prompt layout a target model reads best (roadmap stage 4).
 * Layout decisions live in target profiles (targets/profiles.ts); this file only applies them.
 */
import {
  load,
  resolveIR,
  resolveVariableValues,
  substitute,
  toIR,
  type Diagnostic,
  type Inputs,
  type IRBlock,
  type IRModule,
  type ResolvedIRStep,
  type UpmDocument,
  type Values,
  type CompressionLevel,
} from '../core/index.js';
import { compress } from './compress.js';
import { capitalize } from './text.js';
import { getProfile } from './targets/registry.js';
import type { Part, TargetProfile } from './targets/types.js';

export interface CompileOptions {
  /** Variable values. Omit to keep {{placeholders}} (e.g. a UI fills them later). */
  inputs?: Inputs;
  /** Outputs of steps already run, for per-step compilation of workflows. */
  stepOutputs?: Record<string, string>;
  /** Add the target's chain-of-thought trigger (never for native reasoning models). Default false. */
  reasoning?: boolean;
  /** Add "Respond in <language>." when the module language is not English. Default true. */
  languageHint?: boolean;
  /** Rule-based compression before layout (default: none). */
  compression?: CompressionLevel;
}

export interface CompiledMessage {
  role: 'system' | 'user';
  content: string;
}

export interface CompiledStep {
  id: string;
  needs: string[];
  final: boolean;
  messages: CompiledMessage[];
  /** system + user as one pastable text. */
  text: string;
}

export interface CompiledPrompt {
  target: string;
  /** One entry per step in execution order (one `main` step for single-step modules), for API runners. */
  steps: CompiledStep[];
  /** Whole prompt as chat messages. For workflows: all steps in one message, run by the model in order. */
  messages: CompiledMessage[];
  /** `messages` as one text, for pasting into a chat window. */
  text: string;
  warnings: string[];
  diagnostics: Diagnostic[];
}

const LANGUAGE_NAMES: Record<string, string> = {
  tr: 'Turkish', de: 'German', fr: 'French', es: 'Spanish', it: 'Italian', pt: 'Portuguese', nl: 'Dutch',
  ru: 'Russian', ar: 'Arabic', fa: 'Persian', ja: 'Japanese', zh: 'Chinese', ko: 'Korean', az: 'Azerbaijani',
};

const STEP_REF = /^steps\.([^.]+)\.output$/;
const MACHINE_FORMATS = new Set(['json', 'json-schema', 'yaml', 'csv', 'xml']);

export function compile(input: string | UpmDocument | IRModule, target: string | TargetProfile, options: CompileOptions = {}): CompiledPrompt {
  const profile = typeof target === 'string' ? getProfile(target) : target;
  let ir: IRModule = typeof input === 'string' ? toIR(load(input).document) : 'shared' in input ? input : toIR(input);
  const diagnostics: Diagnostic[] = [];
  const warnings: string[] = [];
  if (options.compression && options.compression !== 'none') {
    const c = compress(ir, options.compression);
    ir = c.ir;
    if (c.report.reverted.length) warnings.push(`Compression left these fields unchanged to keep negations: ${c.report.reverted.join(', ')}.`);
  }

  let values: Values = {};
  const final = options.inputs !== undefined;
  if (final) {
    const r = resolveVariableValues(ir.variables, options.inputs!);
    values = r.values;
    diagnostics.push(...r.diagnostics);
  }
  const outputs = options.stepOutputs ?? {};
  const fillText = (stepLabel?: (id: string) => string) => (text: string) => {
    const out = substitute(
      text,
      (name) => {
        const m = STEP_REF.exec(name);
        if (m) return outputs[m[1]!] ?? stepLabel?.(m[1]!);
        return values[name];
      },
      { unescape: final },
    );
    // A value that opens a sentence ("{{product}} için …") gets a capital first letter.
    return /^\{\{\s*[A-Za-z_]\w*\s*\}\}/.test(text) && out !== text ? capitalize(out) : out;
  };

  const langName = ir.meta.lang && options.languageHint !== false ? LANGUAGE_NAMES[ir.meta.lang.split('-')[0]!.toLowerCase()] : undefined;
  const resolved = resolveIR(ir);
  const tail: string[] = [];
  if (options.reasoning) {
    const machineOutput = resolved.some((s) => s.final && s.output?.format && MACHINE_FORMATS.has(s.output.format));
    if (profile.reasoning.mode === 'native') warnings.push(`Target "${profile.id}" reasons on its own; no chain-of-thought trigger was added.`);
    else if (machineOutput) warnings.push('Chain-of-thought trigger skipped: the output must be machine-readable.');
    else if (profile.reasoning.mode !== 'none' && profile.reasoning.text) tail.push(profile.reasoning.text);
  }

  if (profile.examplesWarning && resolved.some((s) => s.examples.length > 0)) warnings.push(profile.examplesWarning);

  const steps: CompiledStep[] = resolved.map((step) => {
    const block = mapBlock(step, fillText());
    const messages = layout(profile, block, { langName, tail, level: 2 });
    return { id: step.id, needs: step.needs, final: step.final, messages, text: joinMessages(messages) };
  });

  let messages: CompiledMessage[];
  if (ir.steps.length === 0) {
    messages = steps[0]!.messages;
  } else {
    const number = new Map(resolved.map((s, i) => [s.id, i + 1]));
    const label = (id: string) => `[result of step ${number.get(id) ?? '?'} (${id})]`;
    const fill = fillText(label);
    const shared = mapBlock(ir.shared, fill);
    const finalStep = resolved.find((s) => s.final) ?? resolved[resolved.length - 1]!;
    const intro =
      `Complete the ${resolved.length} steps below in order. Each step may use the results of earlier steps. ` +
      `Show only the ${resolved.some((s) => s.kind === 'critic' && s.revise === finalStep.id) ? 'final, revised ' : ''}result of step ${number.get(finalStep.id)} (${finalStep.id}).`;
    const stepSections = resolved.map((s) => {
      const own = mapBlock(ir.steps.find((x) => x.id === s.id)!, fill);
      const flow = flowNotes(s, (id) => `step ${number.get(id) ?? '?'} (${id})`);
      const body = [...flow, parts(profile, own, ['role', 'goal', 'context', 'constraints', 'examples', 'output'], 3)].filter(Boolean).join('\n\n');
      const n = number.get(s.id)!;
      return profile.style === 'xml' ? `<step number="${n}" id="${s.id}">\n${body}\n</step>` : `## Step ${n} (${s.id})\n${body}`;
    });
    // One language line at the very end instead of an output section holding only the hint.
    const end = [...(langName ? [`Respond in ${langName}.`] : []), ...tail];
    messages = layout(profile, shared, { langName: undefined, tail: end, level: 2, intro, after: stepSections });
  }

  return { target: profile.id, steps, messages, text: joinMessages(messages), warnings, diagnostics };
}

/** Plain-language branching and revision rules for the single-message form of a workflow. */
function flowNotes(s: ResolvedIRStep, name: (id: string) => string): string[] {
  const notes: string[] = [];
  for (const [router, labels] of Object.entries(s.when ?? {})) {
    const list = (Array.isArray(labels) ? labels : [labels]).map((l) => `"${l}"`).join(' or ');
    notes.push(`Do this step only if ${name(router)} chose ${list}; otherwise skip it and treat its result as empty.`);
  }
  if (s.kind === 'router' && s.routes?.length) notes.push(`Choose exactly one of: ${s.routes.join(', ')}. That word is this step's result.`);
  if (s.kind === 'critic' && s.revise) {
    const rounds = s.maxRounds ?? 1;
    notes.push(`If this review finds problems, revise ${name(s.revise)} accordingly (at most ${rounds} time${rounds === 1 ? '' : 's'}) and use the revised version from then on.`);
  }
  return notes;
}

interface LayoutOptions {
  langName: string | undefined;
  tail: string[];
  level: number;
  /** Text placed first in the user message. */
  intro?: string;
  /** Sections placed after the block's own parts (workflow steps). */
  after?: string[];
}

function layout(profile: TargetProfile, block: IRBlock, o: LayoutOptions): CompiledMessage[] {
  const hint = o.langName ? `Respond in ${o.langName}.` : undefined;
  const systemParts = profile.system.filter((p) => has(block, p, hint));
  // A role alone reads best as the plain system prompt ("You are …"), without a heading.
  const system =
    systemParts.length === 1 && systemParts[0] === 'role'
      ? block.role!
      : parts(profile, block, systemParts, o.level, { rolePlain: true, hint });

  const long = (block.context?.length ?? 0) > profile.longContextChars;
  let order = (long ? profile.order.long : profile.order.short).filter((p) => !profile.system.includes(p));
  if (!profile.system.includes('role')) order = ['role', ...order.filter((p) => p !== 'role')];
  const userSections = [o.intro ?? '', parts(profile, block, order, o.level, { hint })];
  if (long && profile.repeatGoalAfterLongContext && block.goal) {
    // Sandwich: the task both before and after the long context.
    userSections.unshift(section(profile, 'goal', block.goal, o.level));
  }
  userSections.push(...(o.after ?? []), ...o.tail);
  const user = userSections.filter((s) => s.trim() !== '').join('\n\n');

  return [...(system ? [{ role: 'system' as const, content: system }] : []), { role: 'user' as const, content: user }];
}

function has(b: IRBlock, p: Part, hint?: string): boolean {
  switch (p) {
    case 'constraints':
      return b.constraints.length > 0;
    case 'examples':
      return b.examples.length > 0;
    case 'output':
      return !!(hint || (b.output && (b.output.text || b.output.spec)));
    default:
      return !!b[p];
  }
}

function parts(profile: TargetProfile, b: IRBlock, list: Part[], level: number, o: { rolePlain?: boolean; hint?: string | undefined } = {}): string {
  return list
    .filter((p) => has(b, p, o.hint))
    .map((p) => (p === 'role' && o.rolePlain ? b.role! : section(profile, p, body(profile, b, p, level, o.hint), level)))
    .join('\n\n');
}

function section(profile: TargetProfile, part: Part, text: string, level: number): string {
  const label = profile.labels[part];
  return profile.style === 'xml' ? `<${label}>\n${text}\n</${label}>` : `${'#'.repeat(level)} ${label}\n${text}`;
}

function body(profile: TargetProfile, b: IRBlock, p: Part, level: number, hint?: string): string {
  switch (p) {
    case 'constraints':
      return b.constraints.map((c) => `- ${c.level}: ${c.text}`).join('\n');
    case 'examples':
      return b.examples
        .map((e, i) =>
          profile.style === 'xml'
            ? `<example>\n<input>\n${e.input}\n</input>\n<output>\n${e.output}\n</output>\n</example>`
            : `${'#'.repeat(level + 1)} Example ${i + 1}\nInput:\n${e.input}\n\nOutput:\n${e.output}`,
        )
        .join(profile.style === 'xml' ? '\n' : '\n\n');
    case 'output': {
      const o = b.output;
      const spec = o?.spec !== undefined && o.format ? fence(o.format, o.spec) : '';
      return [o?.text, spec, hint].filter(Boolean).join('\n');
    }
    default:
      return b[p]!;
  }
}

function fence(info: string, code: string): string {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map((m) => m[0].length));
  const ticks = '`'.repeat(longest + 1);
  return `${ticks}${info}\n${code}\n${ticks}`;
}

function mapBlock<T extends IRBlock>(b: T, f: (s: string) => string): T {
  return {
    ...b,
    ...(b.role !== undefined ? { role: f(b.role) } : {}),
    ...(b.goal !== undefined ? { goal: f(b.goal) } : {}),
    ...(b.context !== undefined ? { context: f(b.context) } : {}),
    constraints: b.constraints.map((c) => ({ ...c, text: f(c.text) })),
    examples: b.examples.map((e) => ({ input: f(e.input), output: f(e.output) })),
    ...(b.output ? { output: { ...b.output, text: f(b.output.text), ...(b.output.spec !== undefined ? { spec: f(b.output.spec) } : {}) } } : {}),
  };
}

function joinMessages(messages: CompiledMessage[]): string {
  return messages.map((m) => m.content).join('\n\n');
}
