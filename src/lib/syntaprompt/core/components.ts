// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
import { CONSTRAINT_LEVELS, OUTPUT_FORMATS, type ConstraintLevel, type OutputFormatName } from './constants.js';
import { scanFences } from './markdown.js';

export interface Constraint {
  level: ConstraintLevel;
  text: string;
  /** False when no level prefix was written (level defaults to SHOULD). */
  explicit: boolean;
}

// Longest prefixes first so "MUST NOT" wins over "MUST".
const LEVEL_RE = new RegExp(
  `^(${[...CONSTRAINT_LEVELS].sort((a, b) => b.length - a.length).join('|')})\\s*:\\s*`,
);
const ITEM_RE = /^[-*+][ \t]+(.*)$/;

/** Parses `## @constraints` list items (SPEC §4.1). Continuation lines (indented) join the previous item. */
export function parseConstraints(content: string): Constraint[] {
  const out: Constraint[] = [];
  for (const line of content.split('\n')) {
    const item = ITEM_RE.exec(line);
    if (item) {
      const raw = item[1]!.trim();
      const m = LEVEL_RE.exec(raw);
      out.push(
        m
          ? { level: m[1] as ConstraintLevel, text: raw.slice(m[0].length).trim(), explicit: true }
          : { level: 'SHOULD', text: raw, explicit: false },
      );
    } else if (/^[ \t]+\S/.test(line) && out.length > 0) {
      const last = out[out.length - 1]!;
      last.text += ' ' + line.trim();
    }
  }
  return out;
}

export interface Example {
  input?: string;
  output?: string;
  /** 0-based line offset of the `### example` heading inside the section content. */
  offset: number;
}

/** Parses `## @examples`: each `### example` holds an `input` and an `output` fence (SPEC §4.2). */
export function parseExamples(content: string): Example[] {
  const lines = content.split('\n');
  const fences = scanFences(lines);
  const inFence = (i: number) => fences.some((f) => i >= f.start && i <= f.end);
  const heads: number[] = [];
  lines.forEach((l, i) => {
    if (/^###[ \t]+example[ \t]*$/i.test(l) && !inFence(i)) heads.push(i);
  });
  return heads.map((start, k) => {
    const end = heads[k + 1] ?? lines.length;
    const ex: Example = { offset: start };
    for (const f of fences) {
      if (f.start <= start || f.start >= end) continue;
      if (f.info === 'input' && ex.input === undefined) ex.input = f.code;
      if (f.info === 'output' && ex.output === undefined) ex.output = f.code;
    }
    return ex;
  });
}

export interface OutputSpec {
  /** Format from the first fence tagged with a known format, if any. */
  format?: OutputFormatName;
  /** That fence's body (a schema, a template, a sample...). */
  spec?: string;
  /** The section text without that fence. */
  text: string;
}

/** Parses `## @output` (SPEC §4.3). */
export function parseOutput(content: string): OutputSpec {
  const lines = content.split('\n');
  const fence = scanFences(lines).find((f) => (OUTPUT_FORMATS as readonly string[]).includes(f.info));
  if (!fence) return { text: content };
  const rest = [...lines.slice(0, fence.start), ...lines.slice(fence.end + 1)].join('\n').trim();
  return { format: fence.info as OutputFormatName, spec: fence.code, text: rest };
}
