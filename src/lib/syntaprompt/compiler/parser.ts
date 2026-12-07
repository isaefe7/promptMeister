// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
/**
 * Rule-based semantic parser: messy natural-language prompt -> IR -> .upm.
 * Deterministic and offline. An LLM-assisted parser (roadmap stage 7) can refine low-confidence results.
 */
import {
  check,
  emptyBlock,
  findRefs,
  fromIR,
  serialize,
  SPEC_VERSION,
  type Diagnostic,
  type IRBlock,
  type IRModule,
  type IRStep,
  type UpmDocument,
  type VariableDef,
} from '../core/index.js';
import { classify, looksLikeInstruction, toUnits, type Assigned, type Unit } from './classify.js';
import { CUES, DATA_LABELS, FALLBACK_GOAL, FORMAT_WORDS, STEP_CONTEXT_LABEL, trGoalWithModal } from './lexicon.js';
import { segment, type Region } from './segment.js';
import { detectLang, fold, slugify } from './text.js';
import { defineVariable, extractVariables, type DetectedVariable } from './variables.js';

export const PARSER_ID = 'syntaprompt-rule-parser/0.1';

export type Lang = 'tr' | 'en';
/** How the goal was found, from most to least reliable. */
export type GoalSource = 'label' | 'cue' | 'promoted' | 'fallback' | 'generic';

export interface ParseOptions {
  lang?: Lang;
  id?: string;
  name?: string;
}

export interface UnitReport extends Assigned {
  /** Step id, for workflow prompts. */
  step?: string;
}

export interface ParseReport {
  ir: IRModule;
  document: UpmDocument;
  /** The resulting .upm file. */
  upm: string;
  lang: Lang;
  /** 0..1: how sure the parser is about the structure. Low values are worth an LLM pass or a human look. */
  confidence: number;
  goalSource: GoalSource;
  /** Every sentence/item/block and where it went (for UIs that show "why"). */
  units: UnitReport[];
  variables: DetectedVariable[];
  /** check() result of the produced .upm. */
  diagnostics: Diagnostic[];
}

const GOAL_CONFIDENCE: Record<GoalSource, number> = { label: 1, cue: 0.85, promoted: 0.7, fallback: 0.4, generic: 0.1 };
const EN_GOAL = CUES.find((c) => c.id === 'en-goal-imperative')!;

interface Built {
  block: IRBlock;
  goalSource?: GoalSource;
}

export function parsePrompt(raw: string, options: ParseOptions = {}): ParseReport {
  const normalized = raw.replace(/^﻿/, '').replace(/\r\n?/g, '\n').trim();
  const { text, variables } = extractVariables(normalized);
  const lang: Lang = options.lang ?? detectLang(text);
  const seg = segment(text, looksLikeInstruction);
  const units: UnitReport[] = [];
  let para = 0;

  const build = (regions: Region[], stepId: string | undefined, allowGeneric: boolean): Built => {
    const block = emptyBlock();
    const local: UnitReport[] = [];
    const take = (a: Assigned) => local.push(stepId ? { ...a, step: stepId } : a);
    const fromUnits = (us: Unit[]) => {
      for (const u of us) take(classify(u));
      para = Math.max(para, ...us.map((u) => u.para + 1));
    };

    for (const r of regions) {
      if (r.kind === 'example') {
        block.examples.push({ input: r.input, output: r.output });
        continue;
      }
      if (r.kind === 'free') {
        fromUnits(toUnits(r.text, para));
        continue;
      }
      const p = para++;
      const labeled = (target: Assigned['target'], t: string) =>
        take({ target, text: t, confidence: 1, reasons: ['label'], para: p, kind: 'block' });
      switch (r.target) {
        case 'role':
        case 'goal':
        case 'output':
          if (r.text) labeled(r.target, r.text);
          break;
        case 'context': {
          // "Şikayet:" / "Message:" name the data that follows: keep that name for the model.
          const word = r.label.split(/[:：]/)[0]!.replace(/^[#*_\s-]+|[*_\s]+$/g, '');
          if (r.text) labeled('context', DATA_LABELS.has(fold(word).toLowerCase()) ? `${word}:\n${r.text}` : r.text);
          break;
        }
        case 'constraints':
          fromUnits(toUnits(r.text, para, 'constraints', 'MUST'));
          break;
        case 'examples':
          if (r.text) labeled('context', `${lang === 'tr' ? 'Örnek' : 'Example'}: ${r.text}`);
          break;
        case 'auto':
          fromUnits(toUnits(r.text, para));
          break;
      }
    }

    let goalSource: GoalSource | undefined;
    if (local.some((u) => u.target === 'goal')) {
      goalSource = local.some((u) => u.target === 'goal' && u.reasons.includes('label')) ? 'label' : 'cue';
    } else {
      // A task said with a modal ("Bu metni özetlemelisin", "You must write a poem") was taken as a constraint.
      // So was a task that names its format ("Final raporu markdown formatında yaz").
      const promoted = local.find(
        (u) =>
          (u.target === 'constraints' || u.target === 'output') &&
          (u.reasons.some((r) => r.startsWith('tr-goal') || r.startsWith('en-goal')) ||
            trGoalWithModal(fold(u.text)) ||
            (u.reasons[0]?.startsWith('en-leading') && EN_GOAL.test(fold(u.text)))),
      );
      const fallback = local.find((u) => u.target === 'context' && u.kind === 'sentence');
      const pick = promoted ?? fallback;
      if (pick) {
        pick.target = 'goal';
        delete pick.level;
        pick.reasons.push(promoted ? 'promoted' : 'fallback');
        goalSource = promoted ? 'promoted' : 'fallback';
      } else if (allowGeneric) {
        block.goal = FALLBACK_GOAL[lang];
        goalSource = 'generic';
      }
    }

    const of = (t: Assigned['target']) => local.filter((u) => u.target === t);
    const roles = of('role');
    if (roles.length) block.role = roles.map((u) => u.text).join(' ');
    const goals = of('goal');
    if (goals.length) block.goal = goals.map((u) => u.text).join(' ');
    const context = joinByParagraph(of('context'));
    if (context) block.context = context;
    block.constraints = of('constraints').map((u) => ({ level: u.level ?? 'SHOULD', text: u.text }));
    const outputs = of('output');
    if (outputs.length) {
      const out = outputs.map((u) => u.text).join(' ');
      const format = FORMAT_WORDS.find((f) => f.pattern.test(fold(out)))?.format;
      block.output = { text: out, ...(format ? { format } : {}) };
    }
    units.push(...local);
    return { block, ...(goalSource ? { goalSource } : {}) };
  };

  const shared = build(seg.shared, undefined, seg.steps.length === 0);
  const steps: IRStep[] = [];
  const sources: GoalSource[] = shared.goalSource ? [shared.goalSource] : [];
  seg.steps.forEach((chunk, i) => {
    const id = `${lang === 'tr' ? 'adim' : 'step'}-${i + 1}`;
    const regions: Region[] = chunk.title ? [{ kind: 'free', text: chunk.title }, ...chunk.regions] : chunk.regions;
    const built = build(regions, id, shared.block.goal === undefined);
    steps.push(chainStep(built.block, id, steps[i - 1]?.id, lang));
    if (built.goalSource) sources.push(built.goalSource);
  });

  // In a workflow whose steps all have goals, a shared goal would be overridden everywhere:
  // keep it as shared context (the overall purpose) instead.
  const overallGoal = shared.block.goal;
  if (steps.length > 0 && overallGoal && steps.every((s) => s.goal)) {
    shared.block.context = shared.block.context ? `${overallGoal}\n\n${shared.block.context}` : overallGoal;
    delete shared.block.goal;
    for (const u of units) if (!u.step && u.target === 'goal') u.target = 'context';
  }

  const { ir, document, upm, diagnostics, declared } = assembleModule(shared.block, steps, variables, lang, options, PARSER_ID, overallGoal);

  const goalSource = sources.reduce<GoalSource>((worst, s) => (GOAL_CONFIDENCE[s] < GOAL_CONFIDENCE[worst] ? s : worst), sources[0] ?? 'generic');
  const kept = units.filter((u) => u.target !== 'dropped');
  const unitConfidence = kept.length ? kept.reduce((a, u) => a + u.confidence, 0) / kept.length : 0.5;
  let confidence = 0.55 * GOAL_CONFIDENCE[goalSource] + 0.45 * unitConfidence;
  if (diagnostics.some((d) => d.severity === 'error')) confidence *= 0.5;

  return {
    ir,
    document,
    upm,
    lang,
    confidence: Math.round(confidence * 100) / 100,
    goalSource,
    units,
    variables: declared.variables,
    diagnostics,
  };
}

/** Builds a step that reads the previous step's output (added to its context unless it already references one). */
export function chainStep(block: IRBlock, id: string, prevId: string | undefined, lang: Lang): IRStep {
  const step: IRStep = { ...block, id, needs: prevId ? [prevId] : [] };
  if (prevId && !blockText(step).includes('{{steps.')) {
    const ref = `${STEP_CONTEXT_LABEL[lang]}\n{{steps.${prevId}.output}}`;
    step.context = step.context ? `${step.context}\n\n${ref}` : ref;
  }
  return step;
}

/** Shared tail of every parser: declares variables, names the module, builds and checks the .upm. */
export function assembleModule(
  shared: IRBlock,
  steps: IRStep[],
  detected: DetectedVariable[],
  lang: Lang,
  options: ParseOptions,
  compiler: string,
  overallGoal?: string,
) {
  const declared = declareVariables([shared, ...steps], detected);
  const name = options.name ?? nameFrom(overallGoal ?? shared.goal ?? steps[0]?.goal ?? '', lang);
  const id = options.id ?? idFrom(name);
  const ir: IRModule = {
    meta: { upm: SPEC_VERSION, id, name, lang, source: { compiler } },
    variables: declared.defs,
    shared,
    steps,
  };
  const document = fromIR(ir);
  const upm = serialize(document);
  return { ir, document, upm, diagnostics: check(upm).diagnostics, declared };
}

function joinByParagraph(units: Assigned[]): string {
  const parts: string[] = [];
  let lastPara = -1;
  for (const u of units) {
    if (parts.length > 0 && u.para === lastPara && u.kind === 'sentence') parts[parts.length - 1] += ' ' + u.text;
    else parts.push(u.text);
    lastPara = u.para;
  }
  return parts.join('\n\n');
}

export function blockText(b: IRBlock): string {
  return [
    b.role,
    b.goal,
    b.context,
    b.output?.text,
    ...b.constraints.map((c) => c.text),
    ...b.examples.flatMap((e) => [e.input, e.output]),
  ]
    .filter(Boolean)
    .join('\n');
}

/** Declares every {{variable}} used in the IR; placeholders keep the user's wording as description. */
function declareVariables(blocks: IRBlock[], detected: DetectedVariable[]): { defs: Record<string, VariableDef>; variables: DetectedVariable[] } {
  const all = blocks.map(blockText).join('\n');
  const names = [...new Set(findRefs(all).map((r) => r.name))].filter((n) => !n.startsWith('steps.'));
  const variables = names.map((n) => detected.find((d) => d.name === n) ?? { name: n, placeholder: n });
  const defs: Record<string, VariableDef> = {};
  for (const v of variables) {
    // A reference alone on its line (or after a "Label:") is a slot for a block of text.
    const standalone = new RegExp(`^(?:[^\\n{}]{0,30}:\\s*)?\\{\\{\\s*${v.name}\\s*\\}\\}\\s*$`, 'm').test(all);
    defs[v.name] = defineVariable(v, standalone);
  }
  return { defs, variables };
}

function nameFrom(goal: string, lang: Lang): string {
  const clean = goal
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, '$1')
    .replace(/\s+/g, ' ')
    .replace(/[.!?…:;,\s]+$/, '')
    .trim();
  if (!clean) return lang === 'tr' ? 'Adsız prompt' : 'Untitled prompt';
  if (clean.length <= 60) return clean;
  const cut = clean.slice(0, 60);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), 30)) + '…';
}

function idFrom(name: string): string {
  const id = slugify(name, '-', 48);
  return /^[a-z0-9][a-z0-9-]{1,63}$/.test(id) ? id : 'prompt';
}
