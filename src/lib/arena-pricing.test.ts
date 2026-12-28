import { reserveMicroUSD } from './arena-budget';
import { describe, expect, it } from 'vitest';
import { catalog, estimateUSD, OUTPUT_LIMIT } from './arena-pricing';

describe('Arena standard text prices', () => {
  it.each([
    ['anthropic/claude-haiku-5-5', 0.000612],
    ['gemini/gemini-3.1-flash-lite', 0.001786],
    ['openai/gpt-5.4-nano', 0.001480],
  ] as const)('quotes 1000 input tokens and the shared output budget for %s', (model,usd) => {
    expect(estimateUSD(model,1000,OUTPUT_LIMIT)).toBeCloseTo(usd,10);
  });
  it('does not guess the price of unknown models or invalid token counts', () => {
    expect(estimateUSD('openai/other',100,100)).toBeUndefined();
    expect(estimateUSD(catalog[0].id,-1,100)).toBeUndefined();
    expect(estimateUSD(catalog[1].id,100,NaN)).toBeUndefined();
  });
});

describe('shared Arena budget', () => {
  const pair = [catalog[1].id,catalog[2].id];
  it('uses UTF-8 byte length and rounds each provider up to a whole microdollar', () => {
    expect(reserveMicroUSD(pair,'İ🌍')).toBe(reserveMicroUSD(pair,'123456'));
    expect(reserveMicroUSD(pair,'compare')).toBe(3281);
    expect(reserveMicroUSD([...pair].reverse(),'compare')).toBe(3281);
  });
  it('refuses unsupported or duplicate pairs', () => {
    expect(reserveMicroUSD([pair[0],'unknown'],'test')).toBeUndefined();
    expect(reserveMicroUSD([pair[1],pair[1]],'test')).toBeUndefined();
    expect(reserveMicroUSD([],'test')).toBeUndefined();
  });
});
