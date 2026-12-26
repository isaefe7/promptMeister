/** Context budget and cost simulator. Prices are entered by the user: they change too often to ship. */
import { recommendLevel } from '@syntaprompt/compiler';
import type { CompressionLevel } from '@syntaprompt/core';

export interface BudgetInput {
  /** Prompt tokens sent per request. */
  promptTokens: number;
  /** Expected answer tokens per request. */
  outputTokens: number;
  requestsPerDay: number;
  contextWindow: number;
  /** USD per million tokens; undefined when the user has not entered a price. */
  priceIn?: number;
  priceOut?: number;
}

export interface Budget {
  /** Share of the context window used by prompt + answer (0..1+). */
  share: number;
  fits: boolean;
  recommended: Exclude<CompressionLevel, 'none'>;
  perRequest?: number;
  perDay?: number;
  per30Days?: number;
}

const valid = (n: number | undefined): n is number => n !== undefined && Number.isFinite(n) && n >= 0;

export function simulate(b: BudgetInput): Budget {
  const window = Math.max(1, b.contextWindow);
  const share = (b.promptTokens + b.outputTokens) / window;
  const out: Budget = { share, fits: share <= 1, recommended: recommendLevel(b.promptTokens, window) };
  if (valid(b.priceIn) && valid(b.priceOut)) {
    out.perRequest = (b.promptTokens * b.priceIn + b.outputTokens * b.priceOut) / 1_000_000;
    out.perDay = out.perRequest * Math.max(0, b.requestsPerDay);
    out.per30Days = out.perDay * 30;
  }
  return out;
}

/** Saving of `tokens` against `base` in percent, one decimal (negative: costs more). */
export function saving(base: number, tokens: number): number {
  return base === 0 ? 0 : Math.round(((base - tokens) / base) * 1000) / 10;
}

export function money(usd: number | undefined): string {
  if (usd === undefined) return '—';
  if (usd === 0) return '$0';
  if (usd < 1) return `$${Number(usd.toPrecision(3))}`;
  return `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
