/**
 * Workflow runner (roadmap stage 10): runs the steps of a .upm module against a chat model.
 * Steps run in dependency order, independent ones in parallel; router steps pick a branch (`when`),
 * critic steps can send a step back for revision (`revise`, `max_rounds`). SPEC §6.
 */
import {
  fromIR,
  load,
  toIR,
  UpmError,
  validate,
  type Diagnostic,
  type Inputs,
  type IRModule,
  type ResolvedIRStep,
  type UpmDocument,
  type CompressionLevel,
  resolveIR,
} from '@syntaprompt/core';
import type { ChatModel } from './models.js';
import { fold } from './text.js';
import { compile, type CompiledMessage } from './transpile.js';
import type { TargetProfile } from './targets/types.js';

export interface RunOptions {
  model: ChatModel;
  /** Target profile the steps are compiled for (default: generic). */
  target?: string | TargetProfile;
  inputs?: Inputs;
  compression?: CompressionLevel;
  reasoning?: boolean;
  languageHint?: boolean;
  /** Steps run at the same time at most (default 4). */
  concurrency?: number;
  maxTokens?: number;
  signal?: AbortSignal;
  onEvent?: (event: RunEvent) => void;
}

export type RunEvent =
  | { type: 'step:start'; step: string; round: number }
  | { type: 'step:done'; step: string; output: string; route?: string; verdict?: Verdict; durationMs: number }
  | { type: 'step:skip'; step: string; reason: string }
  | { type: 'step:revise'; step: string; critic: string; round: number }
  | { type: 'warning'; message: string };

export type Verdict = 'pass' | 'revise';

export interface StepResult {
  id: string;
  status: 'done' | 'skipped';
  /** Model output; for routers the chosen route; for critics the critique without the verdict line. "" when skipped. */
  output: string;
  /** Model calls made for this step (revisions included). */
  calls: number;
  route?: string;
  verdict?: Verdict;
  /** Times this step was revised after a critique. */
  revisions: number;
  skipReason?: string;
  durationMs: number;
}

export interface RunResult {
  /** Output of the final step (or of the last step that ran, if the final step was skipped). */
  output: string;
  finalStep: string;
  /** Results in execution order. */
  steps: StepResult[];
  calls: number;
  warnings: string[];
}

export class WorkflowError extends Error {
  constructor(
    message: string,
    readonly step?: string,
    /** Steps finished before the failure. */
    readonly partial: StepResult[] = [],
    readonly diagnostics: Diagnostic[] = [],
  ) {
    super(message);
    this.name = 'WorkflowError';
  }
}

const VERDICT_RE = /^[\s>*_`#-]*VERDICT\s*[:：]\s*\**\s*(PASS|REVISE)\b.*$/gim;

export function routerInstruction(routes: readonly string[]): string {
  return `Answer with exactly one word from this list and nothing else: ${routes.join(', ')}.`;
}

export const VERDICT_INSTRUCTION =
  'End your reply with one final line: "VERDICT: PASS" if nothing must change, or "VERDICT: REVISE" if the work must be revised.';

export function revisionRequest(previous: string, critique: string): string {
  return (
    `Your previous answer:\n<<<\n${previous}\n>>>\n\nA reviewer raised these points:\n<<<\n${critique}\n>>>\n\n` +
    'Rewrite your answer so that every point is addressed. Reply with the full revised answer only.'
  );
}

/** The route a router answer names: an exact answer first, then the first route mentioned as a word. */
export function pickRoute(answer: string, routes: readonly string[]): string | undefined {
  const norm = (s: string) => fold(s).toLowerCase().replace(/[^\p{L}\p{N}_-]+/gu, ' ').trim();
  const a = norm(answer);
  const exact = routes.find((r) => norm(r) === a);
  if (exact) return exact;
  let best: { route: string; at: number } | undefined;
  for (const r of routes) {
    const m = new RegExp(`(?:^|\\s)${norm(r).replace(/[-]/g, '\\-')}(?:\\s|$)`).exec(a);
    if (m && (!best || m.index < best.at)) best = { route: r, at: m.index };
  }
  return best?.route;
}

/** Splits a critique into text and verdict (the last VERDICT line wins). */
export function parseVerdict(text: string): { critique: string; verdict?: Verdict } {
  const matches = [...text.matchAll(VERDICT_RE)];
  const last = matches[matches.length - 1];
  if (!last) return { critique: text.trim() };
  return { critique: text.replace(VERDICT_RE, '').trim(), verdict: last[1]!.toUpperCase() === 'PASS' ? 'pass' : 'revise' };
}

function withRequest(messages: CompiledMessage[], extra: string): CompiledMessage[] {
  const out = messages.map((m) => ({ ...m }));
  const last = [...out].reverse().find((m) => m.role === 'user');
  if (last) last.content = `${last.content}\n\n${extra}`;
  else out.push({ role: 'user', content: extra });
  return out;
}

function toModule(input: string | UpmDocument | IRModule): IRModule {
  if (typeof input === 'string') return toIR(load(input).document);
  const doc = 'shared' in input ? fromIR(input) : input;
  const errors = validate(doc).filter((d) => d.severity === 'error');
  if (errors.length) throw new UpmError(errors);
  return 'shared' in input ? input : toIR(input);
}

/** Steps a step must wait for: its needs, plus critics that may revise one of its needs (unless that critic depends on it). */
function waitsFor(steps: readonly ResolvedIRStep[]): Map<string, Set<string>> {
  const needs = new Map(steps.map((s) => [s.id, s.needs]));
  const reaches = (from: string, to: string, seen = new Set<string>()): boolean =>
    from === to || (!seen.has(from) && (seen.add(from), (needs.get(from) ?? []).some((n) => reaches(n, to, seen))));
  const critics = steps.filter((s) => s.kind === 'critic' && s.revise);
  return new Map(
    steps.map((s) => {
      const wait = new Set(s.needs.filter((n) => needs.has(n)));
      for (const c of critics) if (c.id !== s.id && s.needs.includes(c.revise!) && !reaches(c.id, s.id)) wait.add(c.id);
      return [s.id, wait];
    }),
  );
}

export async function runWorkflow(input: string | UpmDocument | IRModule, options: RunOptions): Promise<RunResult> {
  const ir = toModule(input);
  const target = options.target ?? 'generic';
  const compileOptions = {
    inputs: options.inputs ?? {},
    ...(options.compression ? { compression: options.compression } : {}),
    ...(options.reasoning !== undefined ? { reasoning: options.reasoning } : {}),
    ...(options.languageHint !== undefined ? { languageHint: options.languageHint } : {}),
  };
  const first = compile(ir, target, { ...compileOptions, stepOutputs: {} });
  const missing = first.diagnostics.filter((d) => d.severity === 'error');
  if (missing.length) throw new WorkflowError(missing.map((d) => d.message).join('\n'), undefined, [], missing);

  const steps = resolveIR(ir);
  const byId = new Map(steps.map((s) => [s.id, s]));
  const wait = waitsFor(steps);
  const warnings: string[] = [...first.warnings];
  const emit = (e: RunEvent) => options.onEvent?.(e);
  const warn = (message: string) => {
    warnings.push(message);
    emit({ type: 'warning', message });
  };

  const results = new Map<string, StepResult>();
  const outputs: Record<string, string> = {};
  const controller = new AbortController();
  const onAbort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener('abort', onAbort, { once: true });
  if (options.signal?.aborted) onAbort();
  const signal = controller.signal;

  const messagesFor = (id: string) => compile(ir, target, { ...compileOptions, stepOutputs: outputs }).steps.find((s) => s.id === id)!.messages;
  const call = async (messages: CompiledMessage[]) => {
    signal.throwIfAborted();
    const text = await options.model.generate(messages, { ...(options.maxTokens ? { maxTokens: options.maxTokens } : {}), signal });
    signal.throwIfAborted();
    return text;
  };

  const inOrder = () => steps.flatMap((s) => (results.has(s.id) ? [results.get(s.id)!] : []));
  const finish = (r: StepResult) => {
    results.set(r.id, r);
    outputs[r.id] = r.output;
  };

  const skipReason = (step: ResolvedIRStep): string | undefined => {
    for (const [router, labels] of Object.entries(step.when ?? {})) {
      const r = results.get(router);
      if (r?.status !== 'done') return `router "${router}" did not run`;
      const allowed = Array.isArray(labels) ? labels : [labels];
      if (!allowed.includes(r.route!)) return `router "${router}" chose "${r.route}"`;
    }
    const needs = step.needs.filter((n) => byId.has(n));
    if (needs.length > 0 && needs.every((n) => results.get(n)?.status === 'skipped')) return 'every step it needs was skipped';
    return undefined;
  };

  const runStep = async (step: ResolvedIRStep): Promise<void> => {
    const started = Date.now();
    emit({ type: 'step:start', step: step.id, round: 0 });
    const base = messagesFor(step.id);

    if (step.kind === 'router' && step.routes?.length) {
      const answer = await call(withRequest(base, routerInstruction(step.routes)));
      const route = pickRoute(answer, step.routes);
      if (!route) throw new WorkflowError(`Router "${step.id}" answered "${answer.trim().slice(0, 80)}", which names none of: ${step.routes.join(', ')}.`, step.id);
      finish({ id: step.id, status: 'done', output: route, calls: 1, route, revisions: 0, durationMs: Date.now() - started });
      emit({ type: 'step:done', step: step.id, output: route, route, durationMs: Date.now() - started });
      return;
    }

    const revisable = step.kind === 'critic' && step.revise ? results.get(step.revise) : undefined;
    if (step.kind === 'critic' && step.revise && revisable?.status !== 'done') {
      warn(`Critic "${step.id}" cannot revise "${step.revise}": that step was skipped.`);
    }
    if (!revisable || revisable.status !== 'done') {
      const output = (await call(base)).trim();
      finish({ id: step.id, status: 'done', output, calls: 1, revisions: 0, durationMs: Date.now() - started });
      emit({ type: 'step:done', step: step.id, output, durationMs: Date.now() - started });
      return;
    }

    // Critic loop: critique -> (revise target -> critique again) up to max_rounds revisions.
    const maxRounds = step.maxRounds ?? 1;
    let calls = 0;
    let round = 0;
    for (;;) {
      const raw = await call(withRequest(round === 0 ? base : messagesFor(step.id), VERDICT_INSTRUCTION));
      calls++;
      const { critique, verdict } = parseVerdict(raw);
      if (!verdict) warn(`Critic "${step.id}" gave no VERDICT line; treated as PASS.`);
      const final = verdict ?? 'pass';
      if (final === 'pass' || round >= maxRounds) {
        if (final === 'revise') warn(`Critic "${step.id}" still asks for changes after ${maxRounds} revision(s) of "${revisable.id}".`);
        finish({ id: step.id, status: 'done', output: critique, calls, verdict: final, revisions: 0, durationMs: Date.now() - started });
        emit({ type: 'step:done', step: step.id, output: critique, verdict: final, durationMs: Date.now() - started });
        return;
      }
      round++;
      emit({ type: 'step:revise', step: revisable.id, critic: step.id, round });
      emit({ type: 'step:start', step: revisable.id, round });
      const t0 = Date.now();
      const revised = (await call(withRequest(messagesFor(revisable.id), revisionRequest(revisable.output, critique)))).trim();
      revisable.output = revised;
      revisable.calls++;
      revisable.revisions++;
      revisable.durationMs += Date.now() - t0;
      outputs[revisable.id] = revised;
      emit({ type: 'step:done', step: revisable.id, output: revised, durationMs: Date.now() - t0 });
      emit({ type: 'step:start', step: step.id, round });
    }
  };

  const concurrency = Math.max(1, options.concurrency ?? 4);
  const pending = new Set(steps.map((s) => s.id));
  const running = new Map<string, Promise<void>>();
  try {
    while (pending.size > 0 || running.size > 0) {
      signal.throwIfAborted();
      for (const s of steps) {
        if (!pending.has(s.id) || running.size >= concurrency) continue;
        if (![...wait.get(s.id)!].every((n) => results.has(n))) continue;
        pending.delete(s.id);
        const reason = skipReason(s);
        if (reason) {
          finish({ id: s.id, status: 'skipped', output: '', calls: 0, revisions: 0, skipReason: reason, durationMs: 0 });
          emit({ type: 'step:skip', step: s.id, reason });
          continue;
        }
        running.set(s.id, runStep(s).finally(() => running.delete(s.id)));
      }
      if (running.size === 0) {
        if (pending.size > 0) throw new WorkflowError(`Steps cannot start: ${[...pending].join(', ')} (cycle?).`);
        break;
      }
      // Skips may have unblocked more steps; only wait when nothing new can start.
      const startable = steps.some((s) => pending.has(s.id) && [...wait.get(s.id)!].every((n) => results.has(n)));
      if (!startable || running.size >= concurrency) await Promise.race(running.values());
    }
  } catch (err) {
    controller.abort(err);
    await Promise.allSettled(running.values());
    const partial = inOrder();
    if (options.signal?.aborted) throw options.signal.reason;
    if (err instanceof WorkflowError) throw new WorkflowError(err.message, err.step, partial, err.diagnostics);
    throw new WorkflowError((err as Error)?.message ?? String(err), undefined, partial);
  } finally {
    options.signal?.removeEventListener('abort', onAbort);
  }

  const ordered = inOrder();
  const finalId = steps.find((s) => s.final)?.id ?? steps[steps.length - 1]!.id;
  let finalStep = finalId;
  if (results.get(finalId)?.status !== 'done') {
    const lastDone = [...ordered].reverse().find((r) => r.status === 'done');
    if (lastDone) {
      finalStep = lastDone.id;
      warn(`Final step "${finalId}" was skipped; returning the output of "${finalStep}".`);
    }
  }
  return {
    output: results.get(finalStep)?.output ?? '',
    finalStep,
    steps: ordered,
    calls: ordered.reduce((n, r) => n + r.calls, 0),
    warnings,
  };
}
