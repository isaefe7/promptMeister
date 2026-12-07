// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
/**
 * Token counting and the raw-vs-compiled token report. Separate entry point
 * (`@syntaprompt/compiler/tokens`) because the o200k tokenizer data is ~2 MB.
 */
import type { CompressionLevel, Inputs, IRModule, TargetFamily } from '../core/index.js';
import { countTokens as countO200k } from 'gpt-tokenizer/encoding/o200k_base';
import { getProfile } from './targets/registry.js';
import { compile } from './transpile.js';

/**
 * Approximate tokens per o200k token by model family. Only OpenAI's tokenizer is public and bundled here;
 * the others are rough ratios (newer vocabularies vary), so their counts are flagged `exact: false`.
 */
export const FAMILY_TOKEN_RATIO: Record<TargetFamily, number> = {
  gpt: 1,
  claude: 1.2,
  gemini: 1,
  deepseek: 1.05,
  llama: 1.1,
  qwen: 1.05,
  mistral: 1.1,
  generic: 1,
};

export interface TokenCount {
  tokens: number;
  exact: boolean;
  tokenizer: string;
}

export function countTokens(text: string, family: TargetFamily = 'gpt'): TokenCount {
  const base = countO200k(text);
  if (family === 'gpt') return { tokens: base, exact: true, tokenizer: 'o200k_base' };
  return { tokens: Math.round(base * FAMILY_TOKEN_RATIO[family]), exact: false, tokenizer: `o200k_base×${FAMILY_TOKEN_RATIO[family]}` };
}

export const LEVELS: CompressionLevel[] = ['none', 'light', 'balanced', 'aggressive'];

export interface TargetTokens {
  target: string;
  family: TargetFamily;
  exact: boolean;
  /** Tokens of the compiled prompt at each compression level. */
  byLevel: Record<CompressionLevel, number>;
  /** Percent saved by each level against the raw prompt (negative: structure costs more than it saves). */
  savedVsRaw?: Record<CompressionLevel, number>;
}

export interface TokenReport {
  raw?: TokenCount;
  targets: TargetTokens[];
}

export interface TokenReportOptions {
  /** Original prompt text, to compare against. */
  raw?: string;
  targets?: string[];
  inputs?: Inputs;
}

/** Compiles the module for each target at every compression level and counts tokens. */
export function tokenReport(ir: IRModule, options: TokenReportOptions = {}): TokenReport {
  const raw = options.raw !== undefined ? countTokens(options.raw, 'gpt') : undefined;
  const targets = (options.targets ?? ['generic']).map((id) => {
    const profile = getProfile(id);
    const byLevel = {} as Record<CompressionLevel, number>;
    let exact = true;
    for (const level of LEVELS) {
      const text = compile(ir, profile, { compression: level, ...(options.inputs ? { inputs: options.inputs } : {}) }).text;
      const c = countTokens(text, profile.family);
      byLevel[level] = c.tokens;
      exact = c.exact;
    }
    const entry: TargetTokens = { target: id, family: profile.family, exact, byLevel };
    if (raw) {
      const rawForFamily = countTokens(options.raw!, profile.family).tokens;
      entry.savedVsRaw = Object.fromEntries(
        LEVELS.map((l) => [l, rawForFamily === 0 ? 0 : Math.round(((rawForFamily - byLevel[l]) / rawForFamily) * 1000) / 10]),
      ) as Record<CompressionLevel, number>;
    }
    return entry;
  });
  return { ...(raw ? { raw } : {}), targets };
}

export { recommendLevel } from './estimate.js';
