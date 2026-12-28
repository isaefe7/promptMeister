// Standard uncached text rates in USD per million tokens. See docs/arena.md.
export const PRICE_DATE = '2026-12-19';
export const OUTPUT_LIMIT = 1024;
export const catalog = [
  { id:'anthropic/claude-haiku-5-5', name:'Claude Haiku 5.5', family:'claude', input:0.10, output:0.50,
    url:'https://platform.claude.com/docs/en/about-claude/pricing' },
  { id:'gemini/gemini-3.1-flash-lite', name:'Gemini 3.1 Flash-Lite', family:'gemini', input:0.25, output:1.50,
    url:'https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite' },
  { id:'openai/gpt-5.4-nano', name:'GPT-5.4 nano', family:'gpt', input:0.20, output:1.25,
    url:'https://developers.openai.com/api/docs/models/gpt-5.4-nano' },
] as const;

export function rateFor(id: string) {
  return catalog.find(model => model.id === id);
}

export function estimateUSD(id: string, input: number, output: number) {
  const rate = rateFor(id);
  if (!rate || ![input,output].every(n => Number.isSafeInteger(n) && n >= 0)) return undefined;
  return (rate.input * input + rate.output * output) / 1_000_000;
}
