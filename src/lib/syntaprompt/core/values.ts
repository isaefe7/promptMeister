// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
import type { Diagnostic, UpmDocument, VariableDef } from './types.js';

export type Inputs = Record<string, unknown>;
export type Values = Record<string, string>;

/** Converts one input into the text inserted into the prompt; returns an error message when invalid. */
export function formatValue(def: VariableDef, value: unknown): { text: string } | { error: string } {
  switch (def.type) {
    case 'string':
    case 'text':
      if (typeof value === 'string') return { text: value };
      if (typeof value === 'number' || typeof value === 'boolean') return { text: String(value) };
      return { error: `expected ${def.type}` };
    case 'number': {
      const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
      return typeof n === 'number' && Number.isFinite(n) ? { text: String(n) } : { error: 'expected a number' };
    }
    case 'integer': {
      const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
      return typeof n === 'number' && Number.isInteger(n) ? { text: String(n) } : { error: 'expected an integer' };
    }
    case 'boolean':
      if (typeof value === 'boolean') return { text: String(value) };
      if (value === 'true' || value === 'false') return { text: value };
      return { error: 'expected true or false' };
    case 'enum': {
      const options = (def.enum ?? []).map(String);
      return options.includes(String(value)) ? { text: String(value) } : { error: `expected one of: ${options.join(', ')}` };
    }
    case 'list':
      if (Array.isArray(value)) return { text: value.map((v) => `- ${typeof v === 'string' ? v : JSON.stringify(v)}`).join('\n') };
      if (typeof value === 'string') return { text: value };
      return { error: 'expected a list' };
    case 'json':
      if (typeof value === 'string') {
        try {
          JSON.parse(value);
          return { text: value };
        } catch {
          return { error: 'expected valid JSON' };
        }
      }
      return value === undefined ? { error: 'expected JSON' } : { text: JSON.stringify(value, null, 2) };
  }
}

export interface ResolveOptions {
  /** Report required variables without value or default (default true). False for partial fills. */
  requireAll?: boolean;
}

/**
 * Turns user inputs into insertable text. Missing optional variables become ''.
 * Only declared variables are resolved; extra inputs produce warnings.
 */
export function resolveValues(doc: UpmDocument, inputs: Inputs, options: ResolveOptions = {}): { values: Values; diagnostics: Diagnostic[] } {
  return resolveVariableValues(doc.meta.variables ?? {}, inputs, options);
}

/** Same as resolveValues, from variable definitions (e.g. IRModule.variables). */
export function resolveVariableValues(
  defs: Record<string, VariableDef>,
  inputs: Inputs,
  options: ResolveOptions = {},
): { values: Values; diagnostics: Diagnostic[] } {
  const requireAll = options.requireAll ?? true;
  const values: Values = {};
  const diagnostics: Diagnostic[] = [];
  const missing: string[] = [];

  for (const [name, def] of Object.entries(defs)) {
    const given = Object.prototype.hasOwnProperty.call(inputs, name) && inputs[name] !== undefined && inputs[name] !== null;
    const raw = given ? inputs[name] : def.default;
    if (raw === undefined || raw === null) {
      if (def.required !== false) missing.push(name);
      else if (requireAll) values[name] = '';
      continue;
    }
    const r = formatValue(def, raw);
    if ('error' in r) {
      diagnostics.push({ severity: 'error', code: 'E_INVALID_VALUE', message: `Variable "${name}": ${r.error}.` });
    } else {
      values[name] = r.text;
    }
  }
  if (requireAll && missing.length > 0) {
    diagnostics.push({ severity: 'error', code: 'E_MISSING_VARIABLE', message: `Missing values for: ${missing.join(', ')}.` });
  }
  for (const name of Object.keys(inputs)) {
    if (!(name in defs)) diagnostics.push({ severity: 'warning', code: 'W_UNKNOWN_INPUT', message: `Input "${name}" is not a declared variable.` });
  }
  return { values, diagnostics };
}

/** Required variables that have neither an input nor a default: what a UI must ask for. */
export function missingVariables(doc: UpmDocument, inputs: Inputs = {}): string[] {
  return Object.entries(doc.meta.variables ?? {})
    .filter(([name, def]) => def.required !== false && (inputs[name] ?? def.default) == null)
    .map(([name]) => name);
}
