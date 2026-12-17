import { compressText, countNegations } from './syntaprompt/compiler/compress';

export const MAX_TEXT = 100_000;
export const MODELS = [
  { id: 'custom', family: 'generic', window: 128000, output: 0, url: '' },
  { id: 'Claude Haiku 4.5', family: 'claude', window: 200000, output: 64000, url: 'https://platform.claude.com/docs/en/about-claude/models/overview' },
  { id: 'Gemini 2.5 Flash', family: 'gemini', window: 1048576, output: 65536, url: 'https://ai.google.dev/gemini-api/docs/models/gemini-2.5-flash' },
  { id: 'GPT-4.1', family: 'gpt', window: 1047576, output: 32768, url: 'https://developers.openai.com/api/docs/models/gpt-4.1' },
  { id: 'GPT-4o', family: 'gpt', window: 128000, output: 16384, url: 'https://developers.openai.com/api/docs/models/gpt-4o' },
] as const;

export type Counter = (s: string) => number;

// Never remove a repeated sentence based on fuzzy similarity. Only whole prose lines
// with identical case, punctuation and numbers are candidates. Retain fenced blocks.
export function optimise(source: string, dedupe: boolean, shorten: boolean) {
  const seen = new Map<string, number>();
  const repeats: { first: number; line: number; text: string }[] = [];
  const result: string[] = [];
  let fence = '';
  let edited = 0;
  for (const [i, line] of source.split('\n').entries()) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (fence || marker) {
      if (!fence) fence = marker!;
      else if (marker?.startsWith(fence) && line.trim() === marker) fence = '';
      result.push(line);
      continue;
    }
    if (!/^\p{L}/u.test(line) || /[|`{}<>\t]|https?:\/\//.test(line) || line.endsWith('  ')) {
      result.push(line);
      continue;
    }
    const first = seen.get(line);
    if (first && line.length >= 12) {
      repeats.push({ first, line: i + 1, text: line });
      if (dedupe) continue;
    } else seen.set(line, i + 1);

    let next = line;
    if (shorten && !/^[a-zA-Z][.)]\s/.test(line) && line.length <= 4000 && !/[\d"'“”]/.test(line)) {
      const proposal = compressText(line, 'balanced', new Set(['polite', 'verbose-phrases'])).text;
      if (proposal && proposal.length < line.length && countNegations(line) === countNegations(proposal)) next = proposal;
    }
    if (next !== line) edited++;
    result.push(next);
  }
  return { text: result.join('\n'), repeats, edited };
}

export function plan(window: number, history: number, reserve: number, original: number, final: number) {
  const available = window - history - reserve;
  return {
    available, remaining: available - final, used: final + history + reserve,
    saved: original - final, percent: original ? (original - final) * 100 / original : 0,
  };
}

export function cost(input: number, output: number, inputRate: number, outputRate: number) {
  return (input * inputRate + output * outputRate) / 1_000_000;
}

// Keep the source lossless. Prefer paragraph, line, sentence, then word breaks.
// Tokenisation may change at a boundary, so always count the actual returned slices.
export function splitToBudget(text: string, limit: number, count: Counter) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('budget');
  const parts: { text: string; tokens: number }[] = [];
  const points = Array.from(text);
  let start = 0;
  while (start < points.length) {
    if (parts.length === 500) throw new RangeError('parts');
    let lo = start;
    let hi = Math.min(points.length, start + limit * 4);
    const fits = (end: number) => count(points.slice(start, end).join('')) <= limit;
    while (fits(hi)) {
      lo = hi;
      if (hi === points.length) break;
      hi = Math.min(points.length, start + 2 * (hi - start));
    }
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (fits(mid)) lo = mid;
      else hi = mid;
    }
    if (lo === start) throw new RangeError('unit');
    let chunk = points.slice(start, lo).join('');
    if (lo < points.length) {
      for (const boundary of [/\n\n/g, /\n/g, /[.!?。！？]\s/gu, /\s/gu]) {
        let end = 0;
        for (const match of chunk.matchAll(boundary)) end = match.index! + match[0].length;
        if (end >= chunk.length * 0.55 && count(chunk.slice(0, end)) <= limit) {
          chunk = chunk.slice(0, end);
          break;
        }
      }
    }
    const tokens = count(chunk);
    if (tokens > limit) throw new RangeError('unit');
    parts.push({ text: chunk, tokens });
    start += Array.from(chunk).length;
  }
  return parts;
}
