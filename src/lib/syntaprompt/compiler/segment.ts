// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
/**
 * Splits raw prompt text into regions: labeled sections ("Bağlam: …"), example pairs ("Girdi:/Çıktı:"),
 * free text, and workflow steps ("Adım 1: …").
 */
import { fenceMask } from '../core/index.js';
import { EXAMPLE_INPUT, EXAMPLE_OUTPUT, LABELS, STEP_HEADER, type Target } from './lexicon.js';
import { fold } from './text.js';

export type Region =
  | { kind: 'labeled'; target: Target | 'auto'; text: string; label: string }
  | { kind: 'free'; text: string }
  | { kind: 'example'; input: string; output: string };

export interface StepChunk {
  /** Text after the step header ("Adım 1: <title>"). */
  title: string;
  regions: Region[];
}

export interface Segmented {
  shared: Region[];
  steps: StepChunk[];
}

const LABEL_LINE = /^\s*(?:#{1,6}\s+)?(?:[-*]\s+)?(?:\*\*|__)?\s*([a-z][a-z' ]{0,28}?)\s*(?:\*\*|__)?\s*[:：]\s*(?:\*\*|__)?\s*(.*)$/;
const HEADING_LINE = /^\s*#{1,6}\s+(?:\*\*|__)?\s*([a-z][a-z' ]{0,28}?)\s*(?:\*\*|__)?\s*:?\s*$/;

const LABEL_INDEX = new Map<string, Target | 'auto'>();
for (const [target, words] of Object.entries(LABELS)) for (const w of words) LABEL_INDEX.set(w, target as Target | 'auto');

interface LabelHit {
  key: string;
  rest: string;
}

/** Recognizes "Label: rest" or "## Label"; returns the folded label and the original rest text. */
function matchLabel(line: string): LabelHit | undefined {
  const f = fold(line);
  const m = LABEL_LINE.exec(f) ?? HEADING_LINE.exec(f);
  if (!m) return undefined;
  const key = m[1]!.replace(/\s+/g, ' ').trim();
  const restLen = m[2]?.length ?? 0;
  return { key, rest: restLen > 0 ? line.slice(line.length - restLen).trim() : '' };
}

function sectionLabel(line: string): (LabelHit & { target: Target | 'auto' }) | undefined {
  const hit = matchLabel(line);
  const target = hit && LABEL_INDEX.get(hit.key);
  return hit && target ? { ...hit, target } : undefined;
}

const isExampleInput = (line: string) => {
  const hit = matchLabel(line);
  return hit && /[:：]/.test(line) && EXAMPLE_INPUT.includes(hit.key) ? hit : undefined;
};
const isExampleOutput = (line: string) => {
  const hit = matchLabel(line);
  return hit && /[:：]/.test(line) && EXAMPLE_OUTPUT.includes(hit.key) ? hit : undefined;
};

/** Tells whether a paragraph reads as an instruction (used to end a context label's region). */
export type InstructionTest = (paragraph: string) => boolean;

export function segment(raw: string, isInstruction: InstructionTest = () => false): Segmented {
  const lines = raw.split('\n');
  const mask = fenceMask(lines);
  const headers: { index: number; title: string }[] = [];
  lines.forEach((line, i) => {
    if (mask[i]) return;
    const m = STEP_HEADER.exec(fold(line));
    if (m && (m[1] || m[2])) headers.push({ index: i, title: line.slice(line.length - m[3]!.length).trim() });
  });
  // One "Adım 1" alone is not a workflow.
  if (headers.length < 2) return { shared: regions(lines, mask, 0, lines.length, isInstruction), steps: [] };
  return {
    shared: regions(lines, mask, 0, headers[0]!.index, isInstruction),
    steps: headers.map((h, k) => ({
      title: h.title,
      regions: regions(lines, mask, h.index + 1, headers[k + 1]?.index ?? lines.length, isInstruction),
    })),
  };
}

function regions(lines: string[], mask: boolean[], from: number, to: number, isInstruction: InstructionTest): Region[] {
  const out: Region[] = [];
  let free: string[] = [];
  let labeled: { target: Target | 'auto'; label: string; lines: string[]; inline: boolean } | null = null;

  const flushFree = () => {
    if (free.join('').trim()) out.push({ kind: 'free', text: free.join('\n').trim() });
    free = [];
  };
  const flushLabeled = () => {
    if (labeled) out.push({ kind: 'labeled', target: labeled.target, label: labeled.label, text: labeled.lines.join('\n').trim() });
    labeled = null;
  };
  const push = (line: string) => (labeled ? labeled.lines.push(line) : free.push(line));

  for (let i = from; i < to; i++) {
    const line = lines[i]!;
    if (mask[i]) {
      push(line);
      continue;
    }

    // Example pair: an input marker followed by an output marker.
    const input = isExampleInput(line);
    if (input) {
      let j = i + 1;
      while (j < to && !mask[j] && !isExampleOutput(lines[j]!) && !sectionLabel(lines[j]!)) j++;
      const output = j < to ? isExampleOutput(lines[j]!) : undefined;
      if (output) {
        let k = j + 1;
        while (k < to && lines[k]!.trim() !== '' && !isExampleInput(lines[k]!) && !sectionLabel(lines[k]!)) k++;
        flushLabeled();
        flushFree();
        out.push({
          kind: 'example',
          input: [input.rest, ...lines.slice(i + 1, j)].join('\n').trim(),
          output: [output.rest, ...lines.slice(j + 1, k)].join('\n').trim(),
        });
        i = k - 1;
        continue;
      }
    }

    const label = sectionLabel(line);
    if (label) {
      flushLabeled();
      flushFree();
      labeled = { target: label.target, label: line.trim(), lines: label.rest ? [label.rest] : [], inline: label.rest !== '' };
      continue;
    }
    if (labeled && line.trim() === '') {
      const l = labeled as { target: Target | 'auto'; lines: string[]; inline: boolean };
      const hasContent = l.lines.some((x) => x.trim() !== '');
      // An inline label ("Not: kısa tut.") ends at the first blank line; a block label ("Kurallar:" + list)
      // ends at the first blank line after its content; a context label ("Metin:" + data) spans blank lines
      // until a paragraph that reads as an instruction.
      const end =
        l.inline ||
        (hasContent && l.target !== 'context') ||
        (hasContent && l.target === 'context' && nextParagraphIsInstruction(lines, mask, i + 1, to, isInstruction));
      if (end) {
        flushLabeled();
        continue;
      }
    }
    push(line);
  }
  flushLabeled();
  flushFree();
  return out;
}

function nextParagraphIsInstruction(lines: string[], mask: boolean[], from: number, to: number, isInstruction: InstructionTest): boolean {
  let i = from;
  while (i < to && lines[i]!.trim() === '') i++;
  if (i >= to || mask[i] || sectionLabel(lines[i]!)) return false;
  const para: string[] = [];
  while (i < to && lines[i]!.trim() !== '' && !mask[i]) para.push(lines[i++]!);
  return isInstruction(para.join('\n'));
}
