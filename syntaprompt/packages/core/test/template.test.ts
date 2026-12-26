import { describe, expect, it } from 'vitest';
import { escapeTemplate, findMalformed, findRefs, substitute } from '../src/index.js';

describe('template', () => {
  it('finds references, allowing inner spaces and dotted step refs', () => {
    expect(findRefs('{{a}} {{ b_1 }} {{steps.x-y.output}} \\{{c}}').map((r) => r.name)).toEqual(['a', 'b_1', 'steps.x-y.output']);
  });

  it('substitutes in one pass: inserted values are never re-scanned', () => {
    const out = substitute('Hi {{name}}', (n) => (n === 'name' ? '{{secret}}' : 'LEAK'), { unescape: true });
    expect(out).toBe('Hi {{secret}}');
  });

  it('keeps unresolved references and handles escapes', () => {
    expect(substitute('{{a}} {{b}} \\{{a}}', (n) => (n === 'a' ? 'A' : undefined), { unescape: true })).toBe('A {{b}} {{a}}');
    expect(substitute('\\{{a}}', () => 'A', { unescape: false })).toBe('\\{{a}}');
  });

  it('does not treat $-patterns in values specially', () => {
    expect(substitute('{{a}}', () => "$& $1 $$", { unescape: true })).toBe("$& $1 $$");
  });

  it('escapes text for embedding', () => {
    const escaped = escapeTemplate('a {{b}}');
    expect(findRefs(escaped)).toEqual([]);
    expect(substitute(escaped, () => 'X', { unescape: true })).toBe('a {{b}}');
  });

  it('finds malformed openings', () => {
    expect(findMalformed('{{ok}} {{müşteri}} {{a b}} \\{{x y}}')).toEqual([7, 19]);
  });
});
