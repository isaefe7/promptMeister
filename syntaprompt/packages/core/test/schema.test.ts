import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { check, UPM_SCHEMA } from '../src/index.js';
import { codes, upm } from './helpers.js';

describe('schema', () => {
  it('bundled schema matches spec/schema/upm.schema.json (run pnpm gen:schema)', () => {
    const spec = JSON.parse(readFileSync(fileURLToPath(new URL('../../../spec/schema/upm.schema.json', import.meta.url)), 'utf8'));
    expect(UPM_SCHEMA).toEqual(spec);
  });

  const goal = '\n## @goal\nX\n';
  it.each([
    ['sensitive variable with default', 'variables:\n  a: { type: string, sensitive: true, default: "s3cret" }', '/variables/a'],
    ['enum without values', 'variables:\n  a: { type: enum }', '/variables/a'],
    ['variable named steps', 'variables:\n  steps: { type: string }', '/variables'],
    ['unknown top-level field', 'foo: 1', ''],
    ['bad id', '', '/id'],
  ])('rejects %s', (_label, front, path) => {
    const src = _label === 'bad id' ? upm('', goal).replace('id: test-doc', 'id: Bad_ID') : upm(front, goal);
    const r = check(src);
    expect(r.ok).toBe(false);
    const schemaErrors = r.diagnostics.filter((d) => d.code === 'E_SCHEMA');
    expect(schemaErrors.length).toBeGreaterThan(0);
    expect(schemaErrors.some((d) => (d.path ?? '').startsWith(path))).toBe(true);
  });

  it('accepts x- extension fields', () => {
    const r = check(upm('x-tool: { cache: true }\nvariables:\n  a: { type: string, x-ui: textarea }', '\n## @goal\n{{a}}\n'));
    expect(r.diagnostics).toEqual([]);
  });

  it('rejects an unsupported major version', () => {
    const r = check(upm('', goal).replace('upm: "0.1"', 'upm: "1.0"'));
    expect(codes(r.diagnostics)).toEqual(['E_VERSION_UNSUPPORTED']);
  });

  it('reads a newer minor version, downgrading unknown fields to warnings', () => {
    const r = check(upm('future_field: 1', goal).replace('upm: "0.1"', 'upm: "0.9"'));
    expect(r.ok).toBe(true);
    expect(codes(r.diagnostics)).toEqual(expect.arrayContaining(['W_VERSION_NEWER', 'W_SCHEMA_NEWER']));
  });

  it('reports one error per problem, not schema noise', () => {
    const r = check(upm('variables:\n  a: { type: enum }', '\n## @goal\n{{a}}\n'));
    expect(r.diagnostics.filter((d) => d.code === 'E_SCHEMA')).toHaveLength(1);
  });
});
