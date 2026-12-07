// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
import type { CompressionLevel } from '../core/index.js';

/**
 * Dependency-free token estimate (~o200k), for UIs that cannot load a 2 MB tokenizer.
 * Long agglutinative words (Turkish) split into more pieces, so pieces scale with word length.
 */
export function estimateTokens(text: string): number {
  let n = 0;
  for (const m of text.matchAll(/\p{L}+|\p{N}+|[^\s\p{L}\p{N}]/gu)) {
    const w = m[0];
    if (/^\p{L}/u.test(w)) n += Math.max(1, Math.ceil(w.length / (/^[\x00-\x7F]+$/.test(w) ? 5 : 4)));
    else if (/^\p{N}/u.test(w)) n += Math.ceil(w.length / 3);
    else n += 1;
  }
  return n;
}

/**
 * Suggests a compression level from the prompt's share of the model's context window:
 * under 10% light, under 30% balanced, otherwise aggressive.
 */
export function recommendLevel(tokens: number, contextWindow: number): Exclude<CompressionLevel, 'none'> {
  const share = tokens / contextWindow;
  return share < 0.1 ? 'light' : share < 0.3 ? 'balanced' : 'aggressive';
}
