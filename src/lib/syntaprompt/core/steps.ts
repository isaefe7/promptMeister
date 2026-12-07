// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
import { COMPONENTS } from './constants.js';
import type { Section, StepMeta, UpmDocument } from './types.js';

/** Id of the implicit single step of a module without `steps`. */
export const MAIN_STEP = 'main';

export interface StepOrder {
  order: string[];
  /** Ids that form (or depend on) a cycle; empty when the graph is acyclic. */
  cycle: string[];
}

/** Topological order of steps (Kahn); ties keep file order (SPEC §6). Unknown `needs` ids are ignored here. */
export function stepOrder(steps: readonly StepMeta[]): StepOrder {
  const ids = steps.map((s) => s.id);
  const known = new Set(ids);
  const indegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  for (const s of steps) {
    const needs = (s.needs ?? []).filter((n) => known.has(n));
    indegree.set(s.id, needs.length);
    for (const n of needs) dependents.set(n, [...(dependents.get(n) ?? []), s.id]);
  }
  const order: string[] = [];
  const ready = ids.filter((id) => indegree.get(id) === 0);
  while (ready.length > 0) {
    const id = ready.shift()!;
    order.push(id);
    for (const d of dependents.get(id) ?? []) {
      const left = indegree.get(d)! - 1;
      indegree.set(d, left);
      if (left === 0) {
        ready.push(d);
        ready.sort((a, b) => ids.indexOf(a) - ids.indexOf(b));
      }
    }
  }
  return { order, cycle: ids.filter((id) => !order.includes(id)) };
}

/** Merges shared and step components: the step overrides, except `constraints`, which concatenate (SPEC §6). */
export function composeSections(shared: readonly Section[], own: readonly Section[]): Section[] {
  const map = new Map<string, Section>();
  for (const s of shared) map.set(s.name, s);
  for (const s of own) {
    const prev = map.get(s.name);
    map.set(s.name, s.name === 'constraints' && prev ? { ...s, content: `${prev.content}\n${s.content}` } : s);
  }
  const rank = (name: string) => {
    const i = (COMPONENTS as readonly string[]).indexOf(name);
    return i === -1 ? COMPONENTS.length : i;
  };
  return [...map.values()].sort((a, b) => rank(a.name) - rank(b.name));
}

export interface ResolvedStep {
  id: string;
  needs: string[];
  final: boolean;
  meta?: StepMeta;
  sections: Section[];
}

/** Steps in execution order with merged components. A module without `steps` yields one `main` step. */
export function resolveSteps(doc: UpmDocument): ResolvedStep[] {
  const metas = doc.meta.steps;
  if (!metas || metas.length === 0) {
    return [{ id: MAIN_STEP, needs: [], final: true, sections: composeSections(doc.sections, []) }];
  }
  const { order } = stepOrder(metas);
  const explicitFinal = metas.find((s) => s.final === true)?.id;
  const finalId = explicitFinal ?? order[order.length - 1];
  return order.map((id) => {
    const meta = metas.find((s) => s.id === id)!;
    const block = doc.steps.find((b) => b.id === id);
    return {
      id,
      needs: meta.needs ?? [],
      final: id === finalId,
      meta,
      sections: composeSections(doc.sections, block?.sections ?? []),
    };
  });
}
