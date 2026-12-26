import { describe, expect, it } from 'vitest';
import { check } from '../src/index.js';
import { codes, upm } from './helpers.js';

const errorsOf = (src: string) => codes(check(src).diagnostics.filter((d) => d.severity === 'error'));
const warningsOf = (src: string) => codes(check(src).diagnostics.filter((d) => d.severity === 'warning'));

const WF = `steps:
  - id: a
  - id: b
    needs: [a]`;

describe('validate: components', () => {
  it('requires @goal', () => expect(errorsOf(upm('', '\n## @role\nR\n'))).toEqual(['E_NO_GOAL']));
  it('rejects duplicate components', () => expect(errorsOf(upm('', '\n## @goal\nA\n## @goal\nB\n'))).toEqual(['E_DUPLICATE_COMPONENT']));
  it('warns on unknown components', () => expect(warningsOf(upm('', '\n## @goal\nA\n## @mood\nB\n'))).toEqual(['W_UNKNOWN_COMPONENT']));
  it('requires input and output in examples', () =>
    expect(errorsOf(upm('', '\n## @goal\nA\n## @examples\n### example\n```input\nx\n```\n'))).toEqual(['E_EXAMPLE_INCOMPLETE']));
  it('checks json-schema output blocks', () =>
    expect(errorsOf(upm('', '\n## @goal\nA\n## @output\n```json-schema\n{ nope }\n```\n'))).toEqual(['E_OUTPUT_SCHEMA_JSON']));
});

describe('validate: variables', () => {
  it('rejects undefined variables with their line', () => {
    const src = upm('', '\n## @goal\nWrite about\n{{topic}}\n');
    const d = check(src).diagnostics.find((x) => x.code === 'E_UNDEFINED_VARIABLE')!;
    expect(src.split('\n')[d.line! - 1]).toBe('{{topic}}');
  });
  it('warns on unused variables', () =>
    expect(warningsOf(upm('variables:\n  a: { type: string }', '\n## @goal\nX\n'))).toEqual(['W_UNUSED_VARIABLE']));
  it('warns on malformed references but not escaped ones', () => {
    expect(warningsOf(upm('', '\n## @goal\n{{müşteri}} and \\{{literal}}\n'))).toEqual(['W_MALFORMED_REFERENCE']);
  });
  it('treats variables inside code fences as references', () =>
    expect(errorsOf(upm('', '\n## @goal\nX\n## @context\n```\n{{code}}\n```\n'))).toEqual(['E_UNDEFINED_VARIABLE']));
});

describe('validate: steps', () => {
  const body = '\n## @goal\nG\n# @step a\n## @output\nO\n# @step b\n## @context\n{{steps.a.output}}\n';
  it('accepts a valid workflow', () => expect(check(upm(WF, body)).diagnostics).toEqual([]));
  it('requires a goal per step when none is shared', () =>
    expect(errorsOf(upm(WF, '\n# @step a\n## @goal\nG\n# @step b\n## @context\n{{steps.a.output}}\n'))).toEqual(['E_NO_GOAL']));
  it('requires headings and declarations to match', () => {
    expect(errorsOf(upm(WF, '\n## @goal\nG\n# @step a\n## @output\nO\n'))).toEqual(['E_STEP_MISMATCH']);
    expect(errorsOf(upm('', '\n## @goal\nG\n# @step a\n## @output\nO\n'))).toEqual(['E_STEP_MISMATCH']);
  });
  it('rejects references to steps outside needs', () => {
    const src = upm('steps:\n  - id: a\n  - id: b', body);
    expect(errorsOf(src)).toEqual(['E_INVALID_STEP_REFERENCE']);
  });
  it('rejects step references in shared components and malformed step references', () => {
    expect(errorsOf(upm(WF, '\n## @goal\n{{steps.a.output}}\n# @step a\n# @step b\n'))).toEqual(['E_INVALID_STEP_REFERENCE']);
    expect(errorsOf(upm(WF, '\n## @goal\nG\n# @step a\n# @step b\n## @context\n{{steps.a.result}}\n'))).toEqual(['E_INVALID_STEP_REFERENCE']);
  });
  it('detects cycles, unknown needs, multiple finals, duplicates and bad ids', () => {
    const g = '\n## @goal\nG\n# @step a\n# @step b\n';
    expect(errorsOf(upm('steps:\n  - { id: a, needs: [b] }\n  - { id: b, needs: [a] }', g))).toEqual(['E_STEP_CYCLE']);
    expect(errorsOf(upm('steps:\n  - { id: a, needs: [zz] }\n  - id: b', g))).toEqual(['E_UNKNOWN_NEEDS']);
    expect(errorsOf(upm('steps:\n  - { id: a, final: true }\n  - { id: b, final: true }', g))).toEqual(['E_MULTIPLE_FINAL']);
    expect(errorsOf(upm('steps:\n  - id: a\n  - id: b', g + '# @step b\n'))).toEqual(['E_DUPLICATE_STEP']);
    expect(errorsOf(upm('steps:\n  - id: a\n  - id: b', g + '# @step Bad!\n'))).toEqual(
      expect.arrayContaining(['E_STEP_ID', 'E_STEP_MISMATCH']),
    );
  });
});

describe('validate: routers, conditions, critics', () => {
  const body = (ids: string[]) => '\n## @goal\nG\n' + ids.map((id) => `# @step ${id}\n## @output\nO\n`).join('');
  const flow = (steps: string) => upm(`steps:\n${steps}`, body(['r', 'a', 'b']));
  it('accepts a router with conditional steps', () =>
    expect(
      check(flow('  - id: r\n    role: router\n    routes: [x, y]\n  - id: a\n    needs: [r]\n    when: { r: x }\n  - id: b\n    needs: [r]\n    when: { r: [x, y] }')).diagnostics,
    ).toEqual([]));
  it('requires routes on routers', () =>
    expect(errorsOf(flow('  - id: r\n    role: router\n  - id: a\n  - id: b'))).toEqual(['E_ROUTER_NO_ROUTES']));
  it('rejects routes on non-routers', () =>
    expect(errorsOf(flow('  - id: r\n    routes: [x, y]\n  - id: a\n  - id: b'))).toEqual(['E_ROUTES_NOT_ROUTER']));
  it('rejects conditions on steps outside needs, non-routers and unknown routes', () => {
    expect(errorsOf(flow('  - id: r\n    role: router\n    routes: [x, y]\n  - id: a\n    when: { r: x }\n  - id: b'))).toEqual(['E_WHEN_NOT_NEEDED']);
    expect(errorsOf(flow('  - id: r\n  - id: a\n    needs: [r]\n    when: { r: x }\n  - id: b'))).toEqual(['E_WHEN_NOT_ROUTER']);
    expect(errorsOf(flow('  - id: r\n    role: router\n    routes: [x, y]\n  - id: a\n    needs: [r]\n    when: { r: z }\n  - id: b'))).toEqual(['E_UNKNOWN_ROUTE']);
  });
  it('limits conditions to one router (schema)', () =>
    expect(errorsOf(flow('  - id: r\n    role: router\n    routes: [x, y]\n  - id: a\n    needs: [r]\n  - id: b\n    needs: [r, a]\n    when: { r: x, a: y }'))).toContain('E_SCHEMA'));
  it('checks critic revisions', () => {
    expect(check(flow('  - id: r\n  - id: a\n    needs: [r]\n    role: critic\n    revise: r\n    max_rounds: 2\n  - id: b')).diagnostics).toEqual([]);
    expect(errorsOf(flow('  - id: r\n  - id: a\n    needs: [r]\n    revise: r\n  - id: b'))).toEqual(['E_REVISE_NOT_CRITIC']);
    expect(errorsOf(flow('  - id: r\n  - id: a\n    role: critic\n    revise: r\n  - id: b'))).toEqual(['E_REVISE_NOT_NEEDED']);
    expect(warningsOf(flow('  - id: r\n  - id: a\n    role: critic\n    max_rounds: 2\n  - id: b'))).toEqual(['W_MAX_ROUNDS_UNUSED']);
    expect(errorsOf(flow('  - id: r\n  - id: a\n    needs: [r]\n    role: critic\n    revise: r\n    max_rounds: 9\n  - id: b'))).toContain('E_SCHEMA');
  });
});
