// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
/** Minimal CommonMark fenced-code awareness: headings and fences inside code blocks are not structure. */

const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const FENCE_CLOSE_RE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;

export interface Fence {
  /** Info string (language tag), trimmed. */
  info: string;
  code: string;
  /** 0-based indices of the opening and closing fence lines (end = lines.length when unclosed). */
  start: number;
  end: number;
  closed: boolean;
}

export function scanFences(lines: readonly string[]): Fence[] {
  const fences: Fence[] = [];
  let open: { ch: string; len: number; info: string; start: number } | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (open) {
      const m = FENCE_CLOSE_RE.exec(line);
      if (m && m[1]![0] === open.ch && m[1]!.length >= open.len) {
        fences.push({ info: open.info, code: lines.slice(open.start + 1, i).join('\n'), start: open.start, end: i, closed: true });
        open = null;
      }
      continue;
    }
    const m = FENCE_OPEN_RE.exec(line);
    // A backtick fence's info string may not contain backticks.
    if (m && !(m[1]![0] === '`' && m[2]!.includes('`'))) {
      open = { ch: m[1]![0]!, len: m[1]!.length, info: m[2]!.trim(), start: i };
    }
  }
  if (open) {
    fences.push({ info: open.info, code: lines.slice(open.start + 1).join('\n'), start: open.start, end: lines.length, closed: false });
  }
  return fences;
}

/** `mask[i]` is true when line i belongs to a fenced code block (delimiters included). */
export function fenceMask(lines: readonly string[]): boolean[] {
  const mask = new Array<boolean>(lines.length).fill(false);
  for (const f of scanFences(lines)) {
    for (let i = f.start; i <= Math.min(f.end, lines.length - 1); i++) mask[i] = true;
  }
  return mask;
}

/** Removes leading/trailing blank lines; returns how many leading lines were dropped. */
export function trimBlankLines(lines: readonly string[]): { text: string; dropped: number } {
  let a = 0;
  let b = lines.length;
  while (a < b && lines[a]!.trim() === '') a++;
  while (b > a && lines[b - 1]!.trim() === '') b--;
  return { text: lines.slice(a, b).join('\n'), dropped: a };
}
