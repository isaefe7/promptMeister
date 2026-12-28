import { OUTPUT_LIMIT, rateFor } from './arena-pricing';

// Reserve before dispatch, using UTF-8 bytes as a conservative input proxy
// plus space for the provider's wrapper. This is not a provider invoice.
export function reserveMicroUSD(ids: string[], prompt: string): number | undefined {
  if (ids.length !== 2 || ids[0] === ids[1]) return;
  const input = new TextEncoder().encode(prompt).length + 1024;
  let total = 0;
  for (const id of ids) {
    const rate = rateFor(id);
    if (!rate) return;
    // Rates are USD per million tokens, hence microdollars per token.
    total += Math.ceil(input * rate.input + OUTPUT_LIMIT * rate.output);
  }
  return total;
}
