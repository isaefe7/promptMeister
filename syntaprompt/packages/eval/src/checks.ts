import { Validator, type Schema } from '@cfworker/json-schema';
import { detectLang } from '@syntaprompt/compiler';
import type { Check, CheckResult } from './types.js';

const words = (s: string) => s.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+\S/;

/** JSON from the whole answer, or from a ```json fence or the outermost {...} / [...] inside it. */
export function extractJson(output: string): unknown {
  const candidates = [output.trim(), /```(?:json)?\s*\n([\s\S]*?)\n```/.exec(output)?.[1] ?? ''];
  const obj = /[{[][\s\S]*[}\]]/.exec(output)?.[0];
  if (obj) candidates.push(obj);
  for (const c of candidates) {
    try {
      if (c) return JSON.parse(c);
    } catch {
      /* next */
    }
  }
  return undefined;
}

export function runCheck(output: string, check: Check): CheckResult {
  const r = (passed: boolean, detail?: string): CheckResult => ({ check, passed, ...(detail ? { detail } : {}) });
  switch (check.type) {
    case 'max_words': {
      const n = words(output);
      return r(n <= check.value, `${n} words`);
    }
    case 'min_words': {
      const n = words(output);
      return r(n >= check.value, `${n} words`);
    }
    case 'max_chars':
      return r(output.length <= check.value, `${output.length} chars`);
    case 'max_lines': {
      const n = output.trim().split('\n').filter((l) => l.trim()).length;
      return r(n <= check.value, `${n} lines`);
    }
    case 'bullets': {
      const n = output.split('\n').filter((l) => BULLET.test(l)).length;
      return r((check.min === undefined || n >= check.min) && (check.max === undefined || n <= check.max), `${n} bullets`);
    }
    case 'forbidden': {
      const m = new RegExp(check.pattern, check.flags ?? 'iu').exec(output);
      return r(!m, m ? `found "${m[0]}"` : undefined);
    }
    case 'required':
      return r(new RegExp(check.pattern, check.flags ?? 'iu').test(output));
    case 'json':
      return r(extractJson(output) !== undefined);
    case 'json_schema': {
      const value = extractJson(output);
      if (value === undefined) return r(false, 'no JSON');
      const v = new Validator(check.schema as Schema, '2020-12', false).validate(value);
      return r(v.valid, v.valid ? undefined : v.errors.at(-1)?.error);
    }
    case 'language': {
      const lang = detectLang(output);
      return r(lang === check.value, lang);
    }
    case 'one_of': {
      const answer = output.trim().replace(/^["'`*]+|["'`*.]+$/g, '').trim().toLowerCase();
      return r(check.values.some((v) => v.toLowerCase() === answer), answer.slice(0, 40));
    }
  }
}

export function runChecks(output: string, checks: Check[]): { results: CheckResult[]; score: number } {
  const results = checks.map((c) => runCheck(output, c));
  return { results, score: results.length ? results.filter((x) => x.passed).length / results.length : 1 };
}
