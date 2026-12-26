/**
 * LLM-assisted parser (roadmap stage 7). The rule-based parser runs first; when its confidence is low (or on
 * request) an LLM restructures the prompt into the same IR. The answer is accepted only if it keeps the
 * user's wording: every variable, number and negation, and nearly all content words, with nothing invented.
 */
import { emptyBlock, type ConstraintLevel, type IRBlock, type IRStep } from '@syntaprompt/core';
import { countNegations } from '../compress.js';
import { assembleModule, chainStep, parsePrompt, type ParseOptions, type ParseReport } from '../parser.js';
import { fold } from '../text.js';
import { extractVariables } from '../variables.js';
import { LLMRefusalError, type LLMClient } from './clients.js';

export const LLM_PARSER_ID = 'syntaprompt-llm-parser/0.1';

const LEVELS: ConstraintLevel[] = ['MUST', 'MUST NOT', 'SHOULD', 'SHOULD NOT', 'MAY'];
const FORMATS = ['json', 'yaml', 'csv', 'xml', 'markdown', 'text'] as const;

const nullableString = { anyOf: [{ type: 'string' }, { type: 'null' }] };
const blockProperties = {
  role: nullableString,
  goal: nullableString,
  context: nullableString,
  constraints: {
    type: 'array',
    items: {
      type: 'object',
      properties: { level: { type: 'string', enum: LEVELS }, text: { type: 'string' } },
      required: ['level', 'text'],
      additionalProperties: false,
    },
  },
  examples: {
    type: 'array',
    items: {
      type: 'object',
      properties: { input: { type: 'string' }, output: { type: 'string' } },
      required: ['input', 'output'],
      additionalProperties: false,
    },
  },
  output: {
    anyOf: [
      { type: 'null' },
      {
        type: 'object',
        properties: { text: { type: 'string' }, format: { anyOf: [{ type: 'string', enum: [...FORMATS] }, { type: 'null' }] } },
        required: ['text', 'format'],
        additionalProperties: false,
      },
    ],
  },
};
const blockRequired = Object.keys(blockProperties);

/** JSON Schema of the LLM's answer. */
export const STRUCTURE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    ...blockProperties,
    steps: {
      type: 'array',
      items: { type: 'object', properties: blockProperties, required: blockRequired, additionalProperties: false },
    },
  },
  required: [...blockRequired, 'steps'],
  additionalProperties: false,
};

export const SYSTEM_PROMPT = `You split a user's prompt for an AI model into labelled parts. Answer with JSON only.

Rules:
1. Copy the user's wording. Do not translate, summarize, reword or add anything. You may only leave out greetings, thanks and politeness words ("please", "lütfen").
2. role: who the AI should be. goal: the task to do. context: background facts and data. Use null when a part is absent.
3. constraints: every rule, limit or requirement as its own item, with a level: MUST (required), SHOULD (preference), MAY (optional). Write negative rules as they are ("Never mention prices", "Asla iade sözü verme") with level MUST; use MUST NOT only if the item text then names the forbidden action without the negative word.
4. output: how the answer must look; format is json, yaml, csv, xml, markdown or text, or null.
5. examples: only explicit input/output pairs.
6. steps: only when the prompt lists ordered stages ("Step 1", "Adım 1", "first … then …"); give each stage its own parts. Otherwise [].
7. Keep every {{variable}} exactly as written.
8. Every sentence of the prompt, except greetings and thanks, must appear in exactly one part.`;

export interface Fidelity {
  /** Share of the prompt's content words found in the answer. */
  coverage: number;
  /** Share of the answer's content words found in the prompt (1 = nothing invented). */
  precision: number;
  problems: string[];
}

export interface RefineOptions extends ParseOptions {
  client: LLMClient;
  /** Ask the LLM only below this rule-parser confidence (default 0.7). */
  threshold?: number;
  /** Ask the LLM regardless of confidence. */
  force?: boolean;
  minCoverage?: number;
  minPrecision?: number;
}

export interface RefineReport extends ParseReport {
  engine: 'rules' | 'llm';
  /** Rule-based result, always computed. */
  rules: ParseReport;
  fidelity?: Fidelity;
  /** Why the LLM was not used or its answer was rejected. */
  warnings: string[];
}

export async function refinePrompt(raw: string, options: RefineOptions): Promise<RefineReport> {
  const rules = parsePrompt(raw, options);
  const keep = (warnings: string[], fidelity?: Fidelity): RefineReport => ({ ...rules, engine: 'rules', rules, warnings, ...(fidelity ? { fidelity } : {}) });
  if (!options.force && rules.confidence >= (options.threshold ?? 0.7)) return keep([]);

  const { text, variables } = extractVariables(raw.replace(/\r\n?/g, '\n').trim());
  const draft = JSON.stringify(toAnswer(rules.ir.shared, rules.ir.steps));
  let answer: string;
  try {
    answer = await options.client.complete({
      system: SYSTEM_PROMPT,
      user: `<prompt>\n${text}\n</prompt>\n\nA rule-based parser produced this draft. Fix anything placed in the wrong part:\n<draft>\n${draft}\n</draft>`,
      schema: STRUCTURE_SCHEMA,
    });
  } catch (err) {
    const why = err instanceof LLMRefusalError ? 'the model declined' : err instanceof Error ? err.message : String(err);
    return keep([`LLM parser unavailable (${why}); kept the rule-based result.`]);
  }

  const parsed = parseAnswer(answer);
  if (!parsed) return keep(['LLM answer was not valid JSON for the structure schema; kept the rule-based result.']);

  const shared = toBlock(parsed);
  const steps: IRStep[] = [];
  (parsed.steps ?? []).forEach((s, i) => {
    const id = `${rules.lang === 'tr' ? 'adim' : 'step'}-${i + 1}`;
    steps.push(chainStep(toBlock(s), id, steps[i - 1]?.id, rules.lang));
  });

  const fidelity = measureFidelity(text, [shared, ...steps], options.minCoverage ?? 0.85, options.minPrecision ?? 0.9);
  const hasGoal = steps.length > 0 ? steps.every((s) => s.goal) || !!shared.goal : !!shared.goal;
  if (!hasGoal) fidelity.problems.push('no goal');
  if (fidelity.problems.length > 0) return keep([`LLM answer rejected (${fidelity.problems.join('; ')}); kept the rule-based result.`], fidelity);

  const built = assembleModule(shared, steps, variables, rules.lang, options, LLM_PARSER_ID);
  if (built.diagnostics.some((d) => d.severity === 'error')) {
    return keep(['LLM answer did not produce a valid .upm; kept the rule-based result.'], fidelity);
  }
  return {
    ir: built.ir,
    document: built.document,
    upm: built.upm,
    lang: rules.lang,
    confidence: Math.min(0.97, Math.round((0.1 + 0.9 * fidelity.coverage * fidelity.precision) * 100) / 100),
    goalSource: 'cue',
    units: rules.units,
    variables: built.declared.variables,
    diagnostics: built.diagnostics,
    engine: 'llm',
    rules,
    fidelity,
    warnings: [],
  };
}

// ---------- answer handling ----------

interface AnswerBlock {
  role?: string | null;
  goal?: string | null;
  context?: string | null;
  constraints?: { level: string; text: string }[];
  examples?: { input: string; output: string }[];
  output?: { text: string; format?: string | null } | null;
}
interface Answer extends AnswerBlock {
  steps?: AnswerBlock[];
}

/** Parses JSON, also from a ```json fence or with text around it (small local models). */
export function parseAnswer(answer: string): Answer | undefined {
  const start = answer.indexOf('{');
  const end = answer.lastIndexOf('}');
  if (start < 0 || end <= start) return undefined;
  let value: unknown;
  try {
    value = JSON.parse(answer.slice(start, end + 1));
  } catch {
    return undefined;
  }
  return isBlock(value) && (!('steps' in value) || value.steps === undefined || (Array.isArray(value.steps) && value.steps.every(isBlock)))
    ? (value as Answer)
    : undefined;
}

function isBlock(v: unknown): v is AnswerBlock & Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const b = v as Record<string, unknown>;
  const optString = (x: unknown) => x === undefined || x === null || typeof x === 'string';
  return (
    optString(b.role) &&
    optString(b.goal) &&
    optString(b.context) &&
    (b.constraints === undefined ||
      (Array.isArray(b.constraints) &&
        b.constraints.every((c) => c && typeof c.text === 'string' && LEVELS.includes(c.level as ConstraintLevel)))) &&
    (b.examples === undefined ||
      (Array.isArray(b.examples) && b.examples.every((e) => e && typeof e.input === 'string' && typeof e.output === 'string'))) &&
    (b.output === undefined || b.output === null || (typeof b.output === 'object' && typeof (b.output as { text?: unknown }).text === 'string'))
  );
}

function toBlock(a: AnswerBlock): IRBlock {
  const b = emptyBlock();
  const clean = (s: string | null | undefined) => (s && s.trim() ? s.trim() : undefined);
  const role = clean(a.role);
  const goal = clean(a.goal);
  const context = clean(a.context);
  if (role) b.role = role;
  if (goal) b.goal = goal;
  if (context) b.context = context;
  b.constraints = (a.constraints ?? []).filter((c) => c.text.trim()).map((c) => ({ level: c.level as ConstraintLevel, text: c.text.trim() }));
  b.examples = (a.examples ?? []).map((e) => ({ input: e.input, output: e.output }));
  if (a.output && a.output.text.trim()) {
    const f = a.output.format && (FORMATS as readonly string[]).includes(a.output.format) && a.output.format !== 'text' ? a.output.format : undefined;
    b.output = { text: a.output.text.trim(), ...(f ? { format: f as 'json' } : {}) };
  }
  return b;
}

function toAnswer(shared: IRBlock, steps: IRStep[]): Answer {
  const block = (b: IRBlock): AnswerBlock => ({
    role: b.role ?? null,
    goal: b.goal ?? null,
    context: b.context ?? null,
    constraints: b.constraints,
    examples: b.examples,
    output: b.output ? { text: b.output.text, format: b.output.format ?? null } : null,
  });
  return { ...block(shared), steps: steps.map((s) => block({ ...s, context: s.context?.replace(/\n*[^\n]*\n\{\{steps\.[^}]+\}\}$/, '') })) };
}

// ---------- fidelity ----------

const STOP = new Set(
  ('the and for with that this from your you are was were have has will would could should into about there their them they then than ' +
    'also just very really please thanks thank hello merhaba lutfen tesekkurler icin olarak gibi daha veya ancak sonra once bana sana bunu sunu ' +
    'adim asama step phase stage').split(' '),
);

function contentWords(text: string): Set<string> {
  return new Set(fold(text).match(/[a-z0-9]{4,}/g)?.filter((w) => !STOP.has(w)) ?? []);
}

/** Compares the answer with the prompt: wording kept, nothing invented, variables/numbers/negations intact. */
export function measureFidelity(prompt: string, blocks: IRBlock[], minCoverage: number, minPrecision: number): Fidelity {
  const answer = blocks
    .map((b) => [b.role, b.goal, b.context?.replace(/[^\n]*\n\{\{steps\.[^}]+\}\}/g, ''), b.output?.text, ...b.constraints.map((c) => c.text), ...b.examples.flatMap((e) => [e.input, e.output])].filter(Boolean).join('\n'))
    .join('\n');
  const problems: string[] = [];
  for (const v of new Set(prompt.match(/\{\{[^{}]+\}\}/g) ?? [])) if (!answer.includes(v)) problems.push(`lost ${v}`);
  // Step numbers ("Adım 1", "Step 2", "3. adım") become the steps array, not text.
  const withoutStepNumbers = fold(prompt).replace(/(?:adim|asama|step|phase|stage)\s*\d+|\d+\s*[.)]\s*(?:adim|asama|step)/g, ' ');
  for (const n of new Set(withoutStepNumbers.match(/\d+(?:[.,]\d+)*/g) ?? [])) if (!answer.includes(n)) problems.push(`lost number ${n}`);
  // Repeated sentences may be merged, so count negations over the prompt's distinct sentences.
  const distinct = [...new Set(prompt.split(/(?<=[.!?])\s+|\n+/).map((s) => fold(s).trim()).filter(Boolean))].join('\n');
  if (countNegations(fold(answer)) < countNegations(distinct)) problems.push('lost a negation');

  const p = contentWords(prompt);
  const a = contentWords(answer);
  const coverage = p.size ? [...p].filter((w) => a.has(w)).length / p.size : 1;
  const precision = a.size ? [...a].filter((w) => p.has(w)).length / a.size : 1;
  if (coverage < minCoverage) problems.push(`coverage ${coverage.toFixed(2)} < ${minCoverage}`);
  if (precision < minPrecision) problems.push(`precision ${precision.toFixed(2)} < ${minPrecision}`);
  // Wording must be copied: any word the prompt does not contain (a typo, a synonym) changes the text.
  const promptWords = new Set(fold(prompt).match(/[\p{L}\p{N}]{3,}/gu) ?? []);
  const invented = [...new Set(fold(answer).match(/[\p{L}\p{N}]{3,}/gu) ?? [])].filter((w) => !promptWords.has(w));
  if (invented.length > 0) problems.push(`words not in the prompt: ${invented.slice(0, 5).join(', ')}`);
  return { coverage: round(coverage), precision: round(precision), problems };
}

const round = (x: number) => Math.round(x * 100) / 100;
