/**
 * Prompt Meister's Lab form (the "draft" stored with every saved and shared prompt) and its conversion to a UPM
 * module. The same conversion as Prompt Meister's draftToModule (src/lib/lab-compiler.ts there): task lines become
 * numbered steps, constraint lines may start with a level ("MUST NOT: …"), the exit path is a MUST constraint, the
 * input joins the context. Keep the two in step.
 */
import { compile } from '@syntaprompt/compiler';
import { fromIR, serialize, VARIABLE_NAME_RE, type IRConstraint, type IRModule } from '@syntaprompt/core';

/** The Lab form as saved by Prompt Meister (src/lib/prompt-lab.ts there). */
export interface LabDraft {
  title: string;
  role: string;
  context: string;
  instructions: string;
  examples: { input: string; output: string }[];
  constraints: string;
  outputFormat: string;
  exitPath: string;
  input: string;
}

const str = (o: Record<string, unknown>, k: string) => (typeof o[k] === 'string' ? (o[k] as string) : '');

/** Untrusted JSON -> LabDraft (strings only, at most 6 examples). */
export function sanitizeDraft(raw: unknown): LabDraft {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const examples = Array.isArray(o.examples)
    ? (o.examples as unknown[])
        .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object')
        .slice(0, 6)
        .map((e) => ({ input: str(e, 'input'), output: str(e, 'output') }))
    : [];
  return {
    title: str(o, 'title'),
    role: str(o, 'role'),
    context: str(o, 'context'),
    instructions: str(o, 'instructions'),
    examples,
    constraints: str(o, 'constraints'),
    outputFormat: str(o, 'outputFormat'),
    exitPath: str(o, 'exitPath'),
    input: str(o, 'input'),
  };
}

const lines = (raw: string) =>
  raw
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/^(?:[-*•]+|\d+[.)])\s+/, '').trim())
    .filter(Boolean);

const LEVEL = /^(MUST NOT|SHOULD NOT|MUST|SHOULD|MAY)\s*:\s*/;
const constraint = (line: string): IRConstraint => {
  const m = LEVEL.exec(line);
  return m ? { level: m[1] as IRConstraint['level'], text: line.slice(m[0].length).trim() } : { level: 'MUST', text: line };
};

/** A module id from a title: Turkish letters folded, anything else "-", at most 40 characters. */
export function moduleId(s: string): string {
  const folded = s
    .replace(/[İIı]/g, 'i')
    .replace(/[Çç]/g, 'c')
    .replace(/[Ğğ]/g, 'g')
    .replace(/[Öö]/g, 'o')
    .replace(/[Şş]/g, 's')
    .replace(/[Üü]/g, 'u')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  return folded || 'prompt';
}

export interface DraftModuleOptions {
  lang?: string;
  /** Module id; default: from the name. */
  id?: string;
  description?: string;
  version?: string;
  tags?: string[];
  authors?: string[];
  /** Where the module came from, e.g. "@ayse/blog-yazisi@2" (written as `x-source`). */
  source?: string;
}

export function draftToModule(draft: LabDraft, name: string, o: DraftModuleOptions | string = {}): IRModule {
  const opts: DraftModuleOptions = typeof o === 'string' ? { lang: o } : o;
  const join = (parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join('\n\n');
  const steps = lines(draft.instructions);
  const constraints = lines(draft.constraints).map(constraint);
  if (draft.exitPath.trim()) constraints.push({ level: 'MUST', text: draft.exitPath.trim() });
  const all = [draft.role, draft.context, draft.instructions, draft.constraints, draft.outputFormat, draft.exitPath, draft.input, ...draft.examples.flatMap((e) => [e.input, e.output])].join('\n');
  const names = [...new Set([...all.matchAll(/\{\{\s*([^{}\s]+)\s*\}\}/g)].map((m) => m[1]!))].filter((n) => VARIABLE_NAME_RE.test(n));
  const context = join([draft.context, draft.input]);
  return {
    meta: {
      upm: '0.1',
      id: opts.id ?? moduleId(name),
      name,
      ...(opts.version ? { version: opts.version } : {}),
      ...(opts.description ? { description: opts.description } : {}),
      ...(opts.lang ? { lang: opts.lang } : {}),
      ...(opts.authors?.length ? { authors: opts.authors } : {}),
      ...(opts.tags?.length ? { tags: opts.tags } : {}),
      ...(opts.source ? { 'x-source': opts.source } : {}),
    },
    variables: Object.fromEntries(names.map((n) => [n, { type: 'text' as const }])),
    shared: {
      ...(draft.role.trim() ? { role: draft.role.trim() } : {}),
      ...(steps.length ? { goal: steps.length === 1 ? steps[0]! : steps.map((s, i) => `${i + 1}. ${s}`).join('\n') } : {}),
      ...(context ? { context } : {}),
      constraints,
      examples: draft.examples.filter((e) => e.input.trim() || e.output.trim()).map((e) => ({ input: e.input.trim(), output: e.output.trim() })),
      ...(draft.outputFormat.trim() ? { output: { text: draft.outputFormat.trim() } } : {}),
      extra: [],
    },
    steps: [],
  };
}

/** A Lab draft as .upm text. Returns undefined when the draft has no task. */
export function draftToUpm(raw: unknown, name: string, o: DraftModuleOptions | string = 'tr'): string | undefined {
  const draft = sanitizeDraft(raw);
  const opts: DraftModuleOptions = typeof o === 'string' ? { lang: o } : { lang: 'tr', ...o };
  const ir = draftToModule(draft, draft.title.trim() || name, opts);
  if (!ir.shared.goal) return undefined;
  // Compiling once proves the module is well formed.
  compile(ir, 'generic');
  return serialize(fromIR(ir));
}
