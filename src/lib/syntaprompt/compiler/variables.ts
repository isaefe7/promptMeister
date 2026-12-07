// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
/** Placeholder detection: "[şirket adı]" and "{{müşteri adı}}" become declared {{variables}}. */
import { fenceMask, VARIABLE_NAME_RE, type VariableDef } from '../core/index.js';
import { fold, slugify } from './text.js';

export interface DetectedVariable {
  name: string;
  /** Placeholder as the user wrote it. */
  placeholder: string;
}

// [Name] not followed by "(" (markdown link) and with at least one letter; {{anything}}.
const PLACEHOLDER = /\[([^\[\]\n]{1,40})\](?!\()|\{\{\s*([^{}\n]{1,40}?)\s*\}\}/g;
const NOT_A_PLACEHOLDER = /^(?:\s*|x|X|\.\.\.|…|\d+(?:[,-]\d+)*)$/;
const TEXT_HINT = /(?:metin|text|icerik|content|kod|code|veri|data|sikayet|mesaj|message|belge|document|makale|article|transcript|email|e_posta|eposta|rapor|report|not|notes|aciklama|description)/;

export function variableName(placeholder: string): string {
  let name = slugify(placeholder, '_', 40);
  if (!name) name = 'deger';
  if (!/^[a-z_]/.test(name)) name = `v_${name}`;
  return name;
}

/** Replaces placeholders outside code fences with {{name}}; `steps.*` references are kept as they are. */
export function extractVariables(raw: string): { text: string; variables: DetectedVariable[] } {
  const lines = raw.split('\n');
  const mask = fenceMask(lines);
  const found = new Map<string, DetectedVariable>();
  const out = lines.map((line, i) => {
    if (mask[i]) return line;
    return line.replace(PLACEHOLDER, (whole: string, bracket: string | undefined, braces: string | undefined) => {
      const inner = (bracket ?? braces ?? '').trim();
      if (bracket !== undefined && (NOT_A_PLACEHOLDER.test(inner) || !/\p{L}/u.test(inner))) return whole;
      if (braces !== undefined && /^steps\./.test(inner)) return whole;
      const name = braces !== undefined && VARIABLE_NAME_RE.test(inner) ? inner : variableName(inner);
      if (name === 'steps') return whole;
      if (!found.has(name)) found.set(name, { name, placeholder: inner });
      return `{{${name}}}`;
    });
  });
  return { text: out.join('\n'), variables: [...found.values()] };
}

/** Variable definition guessed from its name and where it is used. */
export function defineVariable(v: DetectedVariable, standalone: boolean): VariableDef {
  const long = standalone || TEXT_HINT.test(fold(v.name));
  return { type: long ? 'text' : 'string', description: v.placeholder };
}
