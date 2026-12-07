// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
/** Turns free text into units (sentences, list items, data blocks) and assigns each to a component. */
import { fenceMask, type ConstraintLevel } from '../core/index.js';
import { CLAUSE_SPLIT, CUES, EN_LEADING_LEVEL, FILLER, INTRO_HINTS, LEADING_FILLER, type Target } from './lexicon.js';
import { capitalize, fold, splitSentences, stripPoliteness } from './text.js';

export interface Unit {
  text: string;
  /** Paragraph number, used to rebuild context text. */
  para: number;
  kind: 'sentence' | 'item' | 'block';
  /** Set by a label or list intro: the unit must go to this component. */
  forced?: Target;
  /** Level for forced constraints without a level cue. */
  defaultLevel?: ConstraintLevel;
}

export interface Assigned {
  target: Target | 'dropped';
  text: string;
  level?: ConstraintLevel;
  /** 0..1 confidence of this assignment. */
  confidence: number;
  reasons: string[];
  para: number;
  kind: Unit['kind'];
}

const LIST_ITEM = /^\s*(?:[-*+•]|\d+[.)])\s+/;
const PRIORITY: Target[] = ['role', 'output', 'constraints', 'goal', 'context'];

/** Splits free text into units. `paraBase` keeps paragraph numbers unique across regions. */
export function toUnits(text: string, paraBase: number, forced?: Target, defaultLevel?: ConstraintLevel): Unit[] {
  const lines = text.split('\n');
  const mask = fenceMask(lines);
  const paragraphs: { lines: string[]; fenced: boolean }[] = [];
  let cur: string[] = [];
  let curFenced = false;
  const flush = () => {
    if (cur.some((l) => l.trim())) paragraphs.push({ lines: cur, fenced: curFenced });
    cur = [];
    curFenced = false;
  };
  lines.forEach((line, i) => {
    const inFence = mask[i] === true;
    if (inFence !== curFenced && cur.length > 0) flush(); // prose and code never share a paragraph
    if (!inFence && line.trim() === '') return flush();
    curFenced = inFence;
    cur.push(line);
  });
  flush();

  const units: Unit[] = [];
  const add = (u: Omit<Unit, 'forced' | 'defaultLevel'>, f = forced) =>
    units.push({ ...u, ...(f ? { forced: f } : {}), ...(defaultLevel ? { defaultLevel } : {}) });

  paragraphs.forEach((p, k) => {
    const para = paraBase + k;
    const joined = p.lines.join('\n').trim();
    if (p.fenced) return add({ text: joined, para, kind: 'block' });

    const itemStart = p.lines.findIndex((l) => LIST_ITEM.test(l));
    if (itemStart >= 0) {
      const intro = p.lines.slice(0, itemStart).join(' ').trim();
      let itemTarget = forced;
      if (intro) {
        const hint = intro.endsWith(':') ? INTRO_HINTS.find((h) => h.pattern.test(fold(intro))) : undefined;
        if (hint && !forced) itemTarget = hint.target;
        else for (const s of splitSentences(intro)) add({ text: s, para, kind: 'sentence' });
      }
      const items: string[] = [];
      for (const l of p.lines.slice(itemStart)) {
        if (LIST_ITEM.test(l)) items.push(l.replace(LIST_ITEM, '').trim());
        else if (items.length > 0) items[items.length - 1] += ' ' + l.trim();
      }
      for (const it of items) add({ text: it, para, kind: 'item' }, itemTarget);
      return;
    }

    // Data-like paragraphs (several short lines without sentence punctuation) stay verbatim.
    const ended = p.lines.filter((l) => /[.!?:;]\s*$/.test(l)).length;
    if (p.lines.length >= 3 && ended / p.lines.length < 0.5) return add({ text: joined, para, kind: 'block' });

    for (const sentence of splitSentences(joined)) {
      for (const clause of splitClauses(sentence)) add({ text: clause, para, kind: 'sentence' });
    }
  });
  return units;
}

/** Splits "Write a summary, at most 100 words." into a goal clause and a constraint clause. */
function splitClauses(sentence: string): string[] {
  const parts = sentence.split(/(?<=[,;])\s+/);
  if (parts.length === 1) return [sentence];
  const out: string[] = [parts[0]!];
  for (const part of parts.slice(1)) {
    if (CLAUSE_SPLIT.test(fold(part))) {
      out[out.length - 1] = out[out.length - 1]!.replace(/[,;]$/, '.');
      out.push(capitalize(part.replace(/^(?:and|but|ve|ama|fakat)\s+/i, '')));
    } else {
      out[out.length - 1] += ' ' + part;
    }
  }
  return out;
}

export function classify(unit: Unit): Assigned {
  const base = { para: unit.para, kind: unit.kind };
  if (unit.kind === 'block') {
    return { ...base, target: unit.forced ?? 'context', text: unit.text, confidence: 0.8, reasons: ['verbatim-block'] };
  }
  const original = unit.text.trim();
  if (FILLER.some((f) => f.test(fold(original)))) {
    return { ...base, target: 'dropped', text: original, confidence: 0.9, reasons: ['filler'] };
  }
  let text = stripPoliteness(original.replace(LEADING_FILLER, ''));
  if (!text || /^[\p{P}\s]*$/u.test(text)) return { ...base, target: 'dropped', text: original, confidence: 0.9, reasons: ['filler'] };

  // English sentence starting with a modal: the modal becomes the level ("Never use jargon" -> MUST NOT: use jargon).
  if (!text.endsWith('?') && (!unit.forced || unit.forced === 'constraints')) {
    for (const { pattern, level } of EN_LEADING_LEVEL) {
      const m = pattern.exec(text);
      if (m && !/^(?:you|i|we)\b/i.test(text.slice(m[0].length))) {
        return { ...base, target: 'constraints', level, text: capitalize(text.slice(m[0].length)), confidence: 0.9, reasons: [`en-leading:${level}`] };
      }
    }
  }

  const folded = fold(text);
  const scores = new Map<Target, number>();
  const reasons: string[] = [];
  let level: ConstraintLevel | undefined;
  let levelWeight = 0;
  for (const cue of CUES) {
    if (!cue.test(folded)) continue;
    scores.set(cue.target, (scores.get(cue.target) ?? 0) + cue.weight);
    reasons.push(cue.id);
    if (cue.level && cue.weight > levelWeight) {
      level = cue.level;
      levelWeight = cue.weight;
    }
  }
  if (text.endsWith('?')) {
    scores.set('goal', (scores.get('goal') ?? 0) + 1.5);
    reasons.push('question');
  }

  if (unit.forced) {
    const target = unit.forced;
    const lvl = target === 'constraints' ? (level ?? unit.defaultLevel ?? 'SHOULD') : undefined;
    return { ...base, target, text, ...(lvl ? { level: lvl } : {}), confidence: 0.9, reasons: ['label', ...reasons] };
  }

  let best: Target = 'context';
  let bestScore = 0;
  for (const t of PRIORITY) {
    const s = scores.get(t) ?? 0;
    if (s > bestScore) {
      best = t;
      bestScore = s;
    }
  }
  if (bestScore < 1.5) return { ...base, target: 'context', text, confidence: 0.5, reasons: reasons.length ? reasons : ['default'] };
  return {
    ...base,
    target: best,
    text,
    ...(best === 'constraints' ? { level: level ?? 'SHOULD' } : {}),
    confidence: Math.min(1, 0.4 + bestScore / 5),
    reasons,
  };
}

/** True when most units of a paragraph are instructions (goal, constraint, output or role). */
export function looksLikeInstruction(paragraph: string): boolean {
  const all = toUnits(paragraph, 0).map(classify);
  // A paragraph of greetings/thanks also ends a data section ("…\n\nTeşekkürler!").
  if (all.length > 0 && all.every((a) => a.target === 'dropped')) return true;
  const assigned = all.filter((a) => a.target !== 'dropped');
  const instructions = assigned.filter((a) => a.target !== 'context' && a.confidence >= 0.8);
  return assigned.length > 0 && instructions.length / assigned.length >= 0.5;
}
