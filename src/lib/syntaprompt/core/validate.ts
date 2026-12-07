// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
import { Validator, type OutputUnit, type Schema } from '@cfworker/json-schema';
import { parseExamples, parseOutput } from './components.js';
import { COMPONENTS, STEP_ID_RE, SUPPORTED_MAJOR, SUPPORTED_MINOR } from './constants.js';
import { UPM_SCHEMA } from './schema.generated.js';
import { stepOrder } from './steps.js';
import { findMalformed, findRefs, lineAt } from './template.js';
import type { Diagnostic, DiagnosticCode, Section, StepMeta, UpmDocument } from './types.js';

const STEP_REF_RE = /^steps\.([^.]+)\.output$/;

let validator: Validator | undefined;
function schemaValidator(): Validator {
  // Interpreting validator (no eval / new Function): safe for MV3 browser extensions.
  validator ??= new Validator(UPM_SCHEMA as unknown as Schema, '2020-12', false);
  return validator;
}

/** Checks a parsed document against SPEC §3–§8. Returns diagnostics only; never throws. */
export function validate(doc: UpmDocument): Diagnostic[] {
  const out: Diagnostic[] = [];
  const newerMinor = checkVersion(doc, out);
  if (out.some((d) => d.code === 'E_VERSION_UNSUPPORTED')) return out;

  checkSchema(doc, newerMinor, out);
  if (!doc.hasPreamble) {
    out.push({ severity: 'warning', code: 'W_NO_PREAMBLE', message: 'Bootstrap preamble is missing; AIs may not treat the file as an instruction.', line: 2 });
  }

  const containers: { label: string; stepId?: string; sections: Section[] }[] = [
    { label: 'shared components', sections: doc.sections },
    ...doc.steps.map((s) => ({ label: `step "${s.id}"`, stepId: s.id, sections: s.sections })),
  ];
  for (const c of containers) checkSections(c.label, c.sections, newerMinor, out);

  checkGoals(doc, out);
  checkVariables(doc, containers, out);
  checkSteps(doc, out);
  return out;
}

function checkVersion(doc: UpmDocument, out: Diagnostic[]): boolean {
  const m = /^(\d+)\.(\d+)$/.exec(String(doc.meta.upm ?? ''));
  if (!m) return false; // reported by the schema
  const major = Number(m[1]);
  const minor = Number(m[2]);
  if (major !== SUPPORTED_MAJOR) {
    out.push({
      severity: 'error',
      code: 'E_VERSION_UNSUPPORTED',
      message: `UPM ${doc.meta.upm} is not supported (this reader supports ${SUPPORTED_MAJOR}.x).`,
      path: '/upm',
    });
    return false;
  }
  if (minor > SUPPORTED_MINOR) {
    out.push({
      severity: 'warning',
      code: 'W_VERSION_NEWER',
      message: `UPM ${doc.meta.upm} is newer than ${SUPPORTED_MAJOR}.${SUPPORTED_MINOR}; unknown fields are ignored.`,
      path: '/upm',
    });
    return true;
  }
  return false;
}

function checkSchema(doc: UpmDocument, newerMinor: boolean, out: Diagnostic[]): void {
  const instance = newerMinor ? { ...doc.meta, upm: `${SUPPORTED_MAJOR}.${SUPPORTED_MINOR}` } : doc.meta;
  const { errors } = schemaValidator().validate(instance);
  for (const e of leafErrors(errors)) {
    const unknownField = e.keyword === 'additionalProperties' || e.keyword === 'false';
    const path = e.instanceLocation.replace(/^#/, '');
    out.push({
      severity: newerMinor && unknownField ? 'warning' : 'error',
      code: newerMinor && unknownField ? 'W_SCHEMA_NEWER' : 'E_SCHEMA',
      message: e.keyword === 'false' ? `Unknown field "${path.split('/').pop()}" (custom fields must start with "x-").` : e.error,
      path,
    });
  }
}

/** Drops summary errors ("does not match schema") when a more specific error covers the same instance. */
function leafErrors(errors: OutputUnit[]): OutputUnit[] {
  const SUMMARY = new Set(['properties', 'additionalProperties', 'items', 'allOf', 'anyOf', '$ref', 'if', 'then', 'else', 'patternProperties', 'propertyNames']);
  const isSummary = (e: OutputUnit) => SUMMARY.has(e.keyword) && /does not match|do not match|had errors/.test(e.error);
  const leaves = errors.filter(
    (e) => !isSummary(e) || !errors.some((o) => o !== e && !isSummary(o) && o.instanceLocation.startsWith(e.instanceLocation)),
  );
  const seen = new Set<string>();
  return leaves.filter((e) => {
    const key = `${e.instanceLocation}|${e.error}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function checkSections(label: string, sections: readonly Section[], newerMinor: boolean, out: Diagnostic[]): void {
  const seen = new Set<string>();
  for (const s of sections) {
    if (seen.has(s.name)) {
      out.push({ severity: 'error', code: 'E_DUPLICATE_COMPONENT', message: `@${s.name} appears more than once in ${label}.`, line: s.line });
    }
    seen.add(s.name);
    if (!(COMPONENTS as readonly string[]).includes(s.name)) {
      out.push({
        severity: 'warning',
        code: 'W_UNKNOWN_COMPONENT',
        message: `Unknown component @${s.name}${newerMinor ? ' (may come from a newer spec)' : ''}; it is ignored.`,
        line: s.line,
      });
    }
    if (s.name === 'examples') {
      for (const ex of parseExamples(s.content)) {
        if (ex.input === undefined || ex.output === undefined) {
          out.push({
            severity: 'error',
            code: 'E_EXAMPLE_INCOMPLETE',
            message: 'Each "### example" needs an ```input and an ```output block.',
            line: s.contentLine + ex.offset,
          });
        }
      }
    }
    if (s.name === 'output') {
      const o = parseOutput(s.content);
      if (o.format === 'json-schema' && o.spec !== undefined && !o.spec.includes('{{')) {
        try {
          JSON.parse(o.spec);
        } catch (err) {
          out.push({ severity: 'error', code: 'E_OUTPUT_SCHEMA_JSON', message: `json-schema block is not valid JSON: ${(err as Error).message}`, line: s.contentLine });
        }
      }
    }
  }
}

function checkGoals(doc: UpmDocument, out: Diagnostic[]): void {
  const sharedGoal = doc.sections.some((s) => s.name === 'goal');
  if (doc.steps.length === 0) {
    if (!sharedGoal) out.push({ severity: 'error', code: 'E_NO_GOAL', message: 'A "## @goal" section is required.' });
    return;
  }
  for (const step of doc.steps) {
    if (!sharedGoal && !step.sections.some((s) => s.name === 'goal')) {
      out.push({ severity: 'error', code: 'E_NO_GOAL', message: `Step "${step.id}" has no "## @goal".`, line: step.line });
    }
  }
}

function checkVariables(doc: UpmDocument, containers: { label: string; stepId?: string; sections: Section[] }[], out: Diagnostic[]): void {
  const defs = doc.meta.variables ?? {};
  const used = new Set<string>();
  const needsOf = new Map((doc.meta.steps ?? []).map((s) => [s.id, new Set(s.needs ?? [])]));

  for (const c of containers) {
    for (const s of c.sections) {
      for (const ref of findRefs(s.content)) {
        const line = lineAt(s.content, ref.index, s.contentLine);
        if (ref.name === 'steps' || ref.name.startsWith('steps.')) {
          const m = STEP_REF_RE.exec(ref.name);
          let problem: string | undefined;
          if (!m) problem = `"{{${ref.name}}}" is not a valid step reference; use {{steps.<id>.output}}.`;
          else if (c.stepId === undefined) problem = `Shared components cannot reference step outputs ({{${ref.name}}}).`;
          else if (!needsOf.get(c.stepId)?.has(m[1]!)) problem = `Step "${c.stepId}" references "${m[1]}" which is not in its needs.`;
          if (problem) out.push({ severity: 'error', code: 'E_INVALID_STEP_REFERENCE', message: problem, line });
          continue;
        }
        used.add(ref.name);
        if (!(ref.name in defs)) {
          out.push({ severity: 'error', code: 'E_UNDEFINED_VARIABLE', message: `{{${ref.name}}} is not declared in variables.`, line });
        }
      }
      for (const index of findMalformed(s.content)) {
        out.push({
          severity: 'warning',
          code: 'W_MALFORMED_REFERENCE',
          message: 'This "{{" is not a valid variable (names use A-Z, a-z, 0-9, _); write "\\{{" for a literal.',
          line: lineAt(s.content, index, s.contentLine),
        });
      }
    }
  }
  for (const name of Object.keys(defs)) {
    if (!used.has(name)) out.push({ severity: 'warning', code: 'W_UNUSED_VARIABLE', message: `Variable "${name}" is declared but never used.`, path: `/variables/${name}` });
  }
}

function checkSteps(doc: UpmDocument, out: Diagnostic[]): void {
  const metas = doc.meta.steps ?? [];
  const blockIds = new Set<string>();
  for (const b of doc.steps) {
    if (!STEP_ID_RE.test(b.id)) {
      out.push({ severity: 'error', code: 'E_STEP_ID', message: `Invalid step id "${b.id}" (use a-z, 0-9, _ and -).`, line: b.line });
    }
    if (blockIds.has(b.id)) out.push({ severity: 'error', code: 'E_DUPLICATE_STEP', message: `"# @step ${b.id}" appears more than once.`, line: b.line });
    blockIds.add(b.id);
  }
  if (!Array.isArray(metas)) return; // schema error already reported

  const metaIds = new Set<string>();
  metas.forEach((s, i) => {
    if (metaIds.has(s.id)) out.push({ severity: 'error', code: 'E_DUPLICATE_STEP', message: `Step "${s.id}" is declared more than once.`, path: `/steps/${i}` });
    metaIds.add(s.id);
  });
  for (const id of metaIds) {
    if (!blockIds.has(id)) out.push({ severity: 'error', code: 'E_STEP_MISMATCH', message: `Step "${id}" is declared but has no "# @step ${id}" section.` });
  }
  for (const b of doc.steps) {
    if (!metaIds.has(b.id)) {
      out.push({
        severity: 'error',
        code: 'E_STEP_MISMATCH',
        message: metas.length === 0 ? `"# @step ${b.id}" requires a "steps" list in the front matter.` : `"# @step ${b.id}" is not declared in "steps".`,
        line: b.line,
      });
    }
  }
  metas.forEach((s, i) => {
    for (const n of s.needs ?? []) {
      if (!metaIds.has(n)) out.push({ severity: 'error', code: 'E_UNKNOWN_NEEDS', message: `Step "${s.id}" needs unknown step "${n}".`, path: `/steps/${i}/needs` });
    }
  });
  const { cycle } = stepOrder(metas);
  if (cycle.length > 0) out.push({ severity: 'error', code: 'E_STEP_CYCLE', message: `Steps form a cycle: ${cycle.join(', ')}.`, path: '/steps' });
  if (metas.filter((s) => s.final === true).length > 1) {
    out.push({ severity: 'error', code: 'E_MULTIPLE_FINAL', message: 'Only one step may set final: true.', path: '/steps' });
  }
  checkFlow(metas, out);
}

/** Routers, conditions and critic revision loops (SPEC §6.1, §6.2). */
function checkFlow(metas: readonly StepMeta[], out: Diagnostic[]): void {
  const byId = new Map(metas.map((s) => [s.id, s]));
  const err = (code: DiagnosticCode, message: string, path: string) => out.push({ severity: 'error', code, message, path });
  metas.forEach((s, i) => {
    const at = `/steps/${i}`;
    const needs = new Set(s.needs ?? []);
    if (s.role === 'router' && !s.routes?.length) err('E_ROUTER_NO_ROUTES', `Router step "${s.id}" needs a "routes" list.`, at);
    if (s.routes && s.role !== 'router') err('E_ROUTES_NOT_ROUTER', `Step "${s.id}" lists routes but is not a router (role: router).`, `${at}/routes`);
    for (const [router, labels] of Object.entries(s.when ?? {})) {
      const target = byId.get(router);
      if (!needs.has(router)) err('E_WHEN_NOT_NEEDED', `Step "${s.id}" has a condition on "${router}", which is not in its needs.`, `${at}/when`);
      else if (target?.role !== 'router') err('E_WHEN_NOT_ROUTER', `Step "${s.id}" has a condition on "${router}", which is not a router.`, `${at}/when`);
      else {
        for (const label of Array.isArray(labels) ? labels : [labels]) {
          if (!target.routes?.includes(label)) err('E_UNKNOWN_ROUTE', `Router "${router}" has no route "${label}" (used by step "${s.id}").`, `${at}/when`);
        }
      }
    }
    if (s.revise !== undefined) {
      if (s.role !== 'critic') err('E_REVISE_NOT_CRITIC', `Only critic steps may send a step back for revision ("${s.id}" is not role: critic).`, `${at}/revise`);
      else if (!needs.has(s.revise)) err('E_REVISE_NOT_NEEDED', `Critic "${s.id}" revises "${s.revise}", which is not in its needs.`, `${at}/revise`);
    }
    if (s.max_rounds !== undefined && s.revise === undefined) {
      out.push({ severity: 'warning', code: 'W_MAX_ROUNDS_UNUSED', message: `Step "${s.id}" sets max_rounds without revise; it has no effect.`, path: `${at}/max_rounds` });
    }
  });
}
