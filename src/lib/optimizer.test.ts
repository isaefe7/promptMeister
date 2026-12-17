import { describe, expect, it } from 'vitest';
import { optimise, plan, cost, splitToBudget } from './optimizer';
import { countTokens } from './syntaprompt/compiler/tokens';

describe('token optimiser', () => {
  const line = 'Güncel kuralı olduğu gibi aktarın.';
  it('keeps the original if edits are disabled and records line numbers', () => {
    const text = [line, 'Ara not', line].join('\n');
    expect(optimise(text, false, false)).toEqual({ text, repeats: [{ first: 1, line: 3, text: line }], edited: 0 });
    expect(optimise(text, true, false).text).toBe(line + '\nAra not');
  });
  it('preserves code, lists, template variables and different amounts', () => {
    const text = ['~~~js', line, line, '~~~', '- ' + line, '- ' + line, 'Lütfen {{test}}', 'Lütfen {{test}}', 'Limit 20', 'Limit 21'].join('\n');
    expect(optimise(text, true, true).text).toBe(text);
  });
  it('keeps negative instructions intact', () => {
    expect(optimise('Please do not guess missing information.', true, true).text).toMatch(/not guess/);
  });
  it('accounts for history and output before splitting', () => {
    expect(plan(1200, 300, 200, 1000, 800)).toEqual({ available: 700, remaining: -100, used: 1300, saved: 200, percent: 20 });
    expect(plan(50, 0, 10, 40, 40).remaining).toBe(0);
    expect(cost(1500, 500, 2, 4)).toBeCloseTo(0.005);
  });
  it.each(['gpt', 'claude', 'gemini'] as const)('returns lossless chunks within the %s budget', family => {
    const count = (s: string) => countTokens(s, family).tokens;
    const text = ('İstanbul\n\nBir örnek. 👋 İstanbul için kısa bir not. ' + '0123456789'.repeat(7)).repeat(10);
    const chunks = splitToBudget(text, 22, count);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.map(c => c.text).join('')).toBe(text);
    for (const chunk of chunks) {
      expect(chunk.tokens).toBe(count(chunk.text));
      expect(chunk.tokens).toBeLessThanOrEqual(22);
    }
  });
  it('prefers a paragraph break to a cut in a word', () => {
    expect(splitToBudget('abcde\n\nfg hij', 10, s => s.length)[0]?.text).toBe('abcde\n\n');
  });
  it('refuses impossible budgets and excessive part counts', () => {
    expect(() => splitToBudget('hi', 0, s => s.length)).toThrow();
    expect(() => splitToBudget('👋', 1, s => s.length)).toThrow();
    expect(() => splitToBudget('a'.repeat(501), 1, s => s.length)).toThrow();
  });
});
