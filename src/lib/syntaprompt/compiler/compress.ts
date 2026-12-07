// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
/**
 * Rule-based compression v1 (roadmap stage 5): removes words that carry no instruction while keeping meaning.
 *
 * Safety model:
 * - Protected spans are masked before any rule runs: code, {{variables}}, URLs, e-mails, quoted text, numbers.
 * - MUST / MUST NOT constraints, examples and output schemas are never rewritten (SPEC §4.1); context only
 *   gets whitespace and duplicate-sentence cleanup, because it is often the user's data.
 * - A field whose negation words change is reverted ("not", "never", "asla", "değil"…).
 */
import type { CompressionLevel, IRBlock, IRModule } from '../core/index.js';
import { TR_GOAL_STEM } from './lexicon.js';
import { capitalize, fold } from './text.js';

export type Level = Exclude<CompressionLevel, 'none'>;
const RANK: Record<CompressionLevel, number> = { none: 0, light: 1, balanced: 2, aggressive: 3 };

interface Rule {
  id: string;
  level: Level;
  /** Runs on masked text (protected spans replaced by private-use markers). */
  apply: (s: string) => string;
}

// ---------- masking ----------

const MASK_OPEN = '\uE000';
const MASK_CLOSE = '\uE001';
const PROTECTED: RegExp[] = [
  /(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\1/g, // fenced code
  /`[^`\n]+`/g, // inline code
  /\\?\{\{[^{}\n]*\}\}/g, // {{variables}}
  /\bhttps?:\/\/\S+/g, // URLs
  /[\w.+-]+@[\w-]+\.[\w.-]+/g, // e-mails
  /"[^"\n]*"|“[^”\n]*”|«[^»\n]*»/g, // quoted text
  /[^\s,;:()]*\d[^\s,;:()]*/g, // anything with a digit (numbers, versions, ids)
];

function mask(text: string): { masked: string; restore: (s: string) => string } {
  const saved: string[] = [];
  let masked = text;
  for (const re of PROTECTED) {
    masked = masked.replace(re, (m) => {
      if (m.includes(MASK_OPEN)) return m;
      saved.push(m);
      return `${MASK_OPEN}${saved.length - 1}${MASK_CLOSE}`;
    });
  }
  const restore = (s: string) => {
    let out = s;
    // Nested masks (a number inside a quote) restore from the outside in.
    for (let i = 0; i < 3 && out.includes(MASK_OPEN); i++) {
      out = out.replace(/\uE000(\d+)\uE001/g, (_, n: string) => saved[Number(n)]!);
    }
    return out;
  };
  return { masked, restore };
}

// ---------- rules ----------

const L = '\\p{L}';
/** Whole-word, case-insensitive, Unicode-aware alternation. */
const wordRe = (words: string[]) => new RegExp(`(?<![${L}])(?:${words.join('|')})(?![${L}])`, 'giu');

const tidy = (s: string) =>
  s
    .replace(/(\S)[ \t]{2,}/g, '$1 ') // keep indentation, collapse inner runs
    .replace(/(\S) +([,.;:!?])/g, '$1$2')
    .replace(/([,;:])(?=[,.;:])/g, '')
    .replace(/^([ \t]*)[,;][ \t]*/gm, '$1')
    .replace(/[ \t]+$/gm, '');

const sentences = (s: string, f: (x: string) => string) =>
  s
    .split('\n')
    .map((line) => {
      const indent = /^[ \t]*/.exec(line)![0];
      return indent + line.slice(indent.length).split(/(?<=[.!?])\s+/).map(f).filter((x) => x.trim() !== '').join(' ');
    })
    .join('\n');

const POLITE = wordRe(['lütfen', 'lutfen', 'please', 'kindly', 'pls', 'plz']);
const HEDGES_EN = wordRe(['really', 'very', 'basically', 'actually', 'literally', 'honestly', 'totally', 'kind of', 'sort of', 'quite']);
const HEDGES_TR = wordRe(['gerçekten', 'aslında', 'açıkçası', 'tabii ki', 'elbette', 'yani', 'falan', 'filan', 'cidden']);

const VERBOSE: [RegExp, string][] = [
  [/\bin order to\b/gi, 'to'],
  [/\bdue to the fact that\b/gi, 'because'],
  [/\bin spite of the fact that\b/gi, 'although'],
  [/\bat this point in time\b/gi, 'now'],
  [/\b(?:a large number of|a lot of|lots of)\b/gi, 'many'],
  [/\bmake sure that\b/gi, 'ensure'],
  [/\bin the event that\b/gi, 'if'],
  [/\bfor the purpose of\b/gi, 'for'],
  [/\bwith (?:regard|respect) to\b/gi, 'about'],
  [/\b(?:is|are) able to\b/gi, 'can'],
  [/\bhas the ability to\b/gi, 'can'],
  [/\bprior to\b/gi, 'before'],
  [/\bit is important (?:that you|to)\s+/gi, ''],
  [/(?<![\p{L}])şu şekilde(?![\p{L}])/giu, 'şöyle'],
  [/(?<![\p{L}])bu şekilde(?![\p{L}])/giu, 'böyle'],
];

const EN_REQUEST =
  /^(?:(?:so|now|ok(?:ay)?),?\s+)?(?:i (?:want|need|would like|'d like) you to|your (?:task|job) (?:is|will be) to|can you|could you|would you|will you)\s+/i;

/** Turkish request question/wish -> imperative: "yazar mısın?" -> "yaz.", "hazırlamanı istiyorum" -> "hazırla". */
function trImperative(sentence: string): string {
  let s = sentence.replace(
    /(\p{L}+)(?:ma|me)(?:nı|ni|nu|nü|nızı|nizi|nuzu|nüzü)\s+(?:istiyorum|isterim|rica ediyorum|rica ederim)/iu,
    (whole, stem: string) => (TR_GOAL_STEM.test(fold(stem)) ? stem : whole),
  );
  s = s.replace(/(\p{L}+)\s+m[ıiuü]s[ıiuü]n(?:[ıiuü]z)?\s*\?\s*$/iu, (whole, verb: string) => {
    const stem = trStem(verb);
    return stem ? `${stem}.` : whole;
  });
  return s;
}

function trStem(verb: string): string | undefined {
  const f = fold(verb);
  const cut = f.endsWith('abilir') || f.endsWith('ebilir') ? [6] : [2, 1];
  for (const n of cut) {
    const stem = verb.slice(0, verb.length - n);
    const fs = fold(stem);
    if (TR_GOAL_STEM.test(fs)) return fs === 'ed' ? stem.slice(0, -1) + 't' : stem;
  }
  return undefined;
}

const RULES: Rule[] = [
  {
    id: 'polite',
    level: 'light',
    apply: (s) =>
      sentences(s, (x) => {
        const y = tidy(x.replace(POLITE, '')).replace(/^[\s,]+/, '');
        return /^\s*\p{Lu}/u.test(x) ? capitalize(y) : y; // keep the sentence-initial capital
      }),
  },
  {
    id: 'dedupe-sentences',
    level: 'light',
    apply: (s) => {
      const seen = new Set<string>();
      return sentences(s, (x) => {
        const key = fold(x).replace(/[^\p{L}\p{N}\uE000\uE001]+/gu, ' ').trim();
        if (key.length > 3 && seen.has(key)) return '';
        seen.add(key);
        return x;
      });
    },
  },
  { id: 'hedges', level: 'balanced', apply: (s) => s.replace(HEDGES_EN, '').replace(HEDGES_TR, '') },
  {
    id: 'request-to-imperative',
    level: 'balanced',
    apply: (s) =>
      sentences(s, (x) => {
        const m = EN_REQUEST.exec(x);
        const en = m ? capitalize(x.slice(m[0].length)).replace(/\?\s*$/, '.') : x;
        return trImperative(en);
      }),
  },
  { id: 'verbose-phrases', level: 'balanced', apply: (s) => VERBOSE.reduce((acc, [re, to]) => acc.replace(re, to), s) },
  { id: 'en-articles', level: 'aggressive', apply: (s) => s.replace(/(?<![\p{L}'’])(?:the|a|an)\s+(?!(?:bit|few|little|lot|couple)(?!\p{L}))(?=[\p{L}\uE000])/giu, '') },
];

const CONTEXT_RULES = new Set(['dedupe-sentences']);

// ---------- negation guard ----------

const NEGATIONS = /(?<![\p{L}])(?:not|no|never|none|nor|without|cannot|n't|don't|doesn't|won't|can't|asla|değil|degil|hiç|hic|hiçbir|hicbir|yok|olmadan|sakın|sakin)(?![\p{L}])|\p{L}(?:ma|me)(?:dan|den|yın|yin|yınız|yiniz|sın|sin|malı|meli)?(?![\p{L}])/giu;
const negations = (s: string) => (s.match(NEGATIONS) ?? []).length;

/** Character ranges that compression must not touch (code, variables, URLs, e-mails, quotes, numbers). */
export function protectedRanges(text: string): [number, number][] {
  const out: [number, number][] = [];
  for (const re of PROTECTED) for (const m of text.matchAll(new RegExp(re.source, re.flags))) out.push([m.index, m.index + m[0].length]);
  return out;
}

/** Number of negation words ("not", "never", "asla", "değil", Turkish negative verbs…). */
export const countNegations = negations;

// ---------- public API ----------

export interface FieldChange {
  field: string;
  before: string;
  after: string;
  rules: string[];
}

export interface CompressionReport {
  level: CompressionLevel;
  changes: FieldChange[];
  /** Fields left unchanged because a rule would have altered a negation. */
  reverted: string[];
  /** Duplicate constraints removed. */
  removedConstraints: string[];
}

/** Compresses one text with the given rule set. */
export function compressText(text: string, level: CompressionLevel, only?: Set<string>): { text: string; rules: string[] } {
  if (RANK[level] === 0) return { text, rules: [] };
  const { masked, restore } = mask(text);
  let s = masked;
  const hits: string[] = [];
  for (const rule of RULES) {
    if (RANK[rule.level] > RANK[level] || (only && !only.has(rule.id))) continue;
    const next = tidy(rule.apply(s));
    if (next !== s) hits.push(rule.id);
    s = next;
  }
  s = tidy(s).replace(/\n{3,}/g, '\n\n').trim();
  if (!only) s = capitalize(s);
  return { text: restore(s), rules: hits };
}

/** Whitespace-only cleanup (always safe). */
function whitespace(text: string): string {
  const { masked, restore } = mask(text);
  return restore(tidy(masked).replace(/\n{3,}/g, '\n\n').trim());
}

/** Compresses an IR module. The input is not modified. */
export function compress(ir: IRModule, level: CompressionLevel): { ir: IRModule; report: CompressionReport } {
  const report: CompressionReport = { level, changes: [], reverted: [], removedConstraints: [] };
  if (RANK[level] === 0) return { ir, report };

  const field = (name: string, value: string | undefined, mode: 'full' | 'context' | 'whitespace'): string | undefined => {
    if (value === undefined) return value;
    let after: string;
    let rules: string[] = [];
    if (mode === 'whitespace') after = whitespace(value);
    else ({ text: after, rules } = compressText(value, level, mode === 'context' ? CONTEXT_RULES : undefined));
    if (mode === 'context') after = whitespace(after);
    if (negations(after) !== negations(value)) {
      report.reverted.push(name);
      return value;
    }
    if (after !== value) report.changes.push({ field: name, before: value, after, rules: rules.length ? rules : ['whitespace'] });
    return after;
  };

  const block = <T extends IRBlock>(b: T, prefix: string): T => {
    const seen = new Set<string>();
    const constraints = b.constraints.flatMap((c, i) => {
      const key = `${c.level}|${fold(c.text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()}`;
      if (seen.has(key)) {
        report.removedConstraints.push(c.text);
        return [];
      }
      seen.add(key);
      const hard = c.level === 'MUST' || c.level === 'MUST NOT';
      return [{ ...c, text: field(`${prefix}constraints[${i}]`, c.text, hard ? 'whitespace' : 'full')! }];
    });
    const out = { ...b, constraints };
    const role = field(`${prefix}role`, b.role, 'full');
    const goal = field(`${prefix}goal`, b.goal, 'full');
    const context = field(`${prefix}context`, b.context, 'context');
    if (role !== undefined) out.role = role;
    if (goal !== undefined) out.goal = goal;
    if (context !== undefined) out.context = context;
    if (b.output) out.output = { ...b.output, text: field(`${prefix}output`, b.output.text, 'full')! };
    return out;
  };

  return {
    ir: {
      ...ir,
      meta: { ...ir.meta, compression: level },
      shared: block(ir.shared, ''),
      steps: ir.steps.map((s) => block(s, `steps.${s.id}.`)),
    },
    report,
  };
}
