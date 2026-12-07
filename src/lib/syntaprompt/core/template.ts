// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
/**
 * {{variable}} template engine (SPEC §5).
 * - Single pass: values inserted by substitute() are never scanned again (no template injection).
 * - `\{{` is an escaped literal `{{`.
 * - No logic: no conditionals, loops or calls.
 */

const NAME = '[A-Za-z_][A-Za-z0-9_]*(?:\\.[A-Za-z0-9_-]+)*';
const TOKEN_SOURCE = `\\\\\\{\\{|\\{\\{[ \\t]*(${NAME})[ \\t]*\\}\\}`;
const MALFORMED_SOURCE = `(?<!\\\\)\\{\\{(?![ \\t]*${NAME}[ \\t]*\\}\\})`;

export interface VarRef {
  name: string;
  /** Offset of `{{` in the text. */
  index: number;
}

/** All variable references in text, escaped ones excluded. */
export function findRefs(text: string): VarRef[] {
  const refs: VarRef[] = [];
  for (const m of text.matchAll(new RegExp(TOKEN_SOURCE, 'g'))) {
    if (m[1] !== undefined) refs.push({ name: m[1], index: m.index });
  }
  return refs;
}

/** Offsets of `{{` that do not form a valid reference (e.g. `{{müşteri}}`, `{{a b}}`). */
export function findMalformed(text: string): number[] {
  return [...text.matchAll(new RegExp(MALFORMED_SOURCE, 'g'))].map((m) => m.index);
}

export interface SubstituteOptions {
  /** Turn `\{{` into `{{`. True for final model input; false when writing back to a .upm file. */
  unescape: boolean;
}

/** Replaces references. A resolver returning undefined leaves the reference untouched. */
export function substitute(
  text: string,
  resolve: (name: string) => string | undefined,
  options: SubstituteOptions,
): string {
  return text.replace(new RegExp(TOKEN_SOURCE, 'g'), (token: string, name: string | undefined) => {
    if (name === undefined) return options.unescape ? '{{' : token;
    const value = resolve(name);
    return value === undefined ? token : value;
  });
}

/** Escapes `{{` so text can be embedded in a .upm body without creating references. */
export function escapeTemplate(text: string): string {
  return text.replace(/\{\{/g, '\\{{');
}

/** 1-based line of an offset inside text that starts at `firstLine`. */
export function lineAt(text: string, index: number, firstLine: number): number {
  let n = firstLine;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}
