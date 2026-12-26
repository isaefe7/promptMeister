import { describe, expect, it } from 'vitest';
import { check, parse, serialize } from '../src/index.js';
import { examples } from './helpers.js';

const stripLines = (doc: unknown) =>
  JSON.parse(JSON.stringify(doc, (k, v) => (k === 'line' || k === 'contentLine' ? undefined : v)));

describe('examples/*.upm', () => {
  it('finds the four examples', () => expect(examples.length).toBe(4));

  for (const { name, source } of examples) {
    it(`${name} validates without diagnostics`, () => {
      const r = check(source);
      expect(r.diagnostics).toEqual([]);
      expect(r.ok).toBe(true);
    });

    it(`${name} round-trips through serialize`, () => {
      const doc = parse(source).document!;
      const once = serialize(doc);
      const again = parse(once);
      expect(again.diagnostics).toEqual([]);
      expect(stripLines(again.document)).toEqual(stripLines(doc));
      expect(serialize(again.document!)).toBe(once);
      expect(check(once).ok).toBe(true);
    });
  }
});
