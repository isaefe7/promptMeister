import { describe, expect, it } from 'vitest';
import { check, parse, parseConstraints, parseExamples, parseOutput } from '../src/index.js';
import { codes, upm } from './helpers.js';

describe('parse', () => {
  it('requires front matter', () => {
    expect(codes(parse('## @goal\nx').diagnostics)).toEqual(['E_FRONTMATTER']);
    expect(codes(parse('---\nupm: "0.1"\n').diagnostics)).toEqual(['E_FRONTMATTER']);
    expect(codes(parse('---\n- a\n---\n').diagnostics)).toEqual(['E_FRONTMATTER']);
  });

  it('reports YAML errors with a line', () => {
    const r = parse('---\nupm: "0.1"\nid: [unclosed\n---\n');
    expect(r.diagnostics[0]?.code).toBe('E_YAML');
    expect(r.diagnostics[0]?.line).toBeGreaterThan(1);
  });

  it('accepts CRLF and BOM', () => {
    const src = '﻿' + upm('', '\n## @goal\nX\n').replace(/\n/g, '\r\n');
    expect(check(src).ok).toBe(true);
  });

  it('ignores headings inside code fences', () => {
    const doc = parse(upm('', '\n## @goal\nX\n\n## @context\n```md\n## @goal\n# @step fake\n```\n')).document!;
    expect(doc.sections.map((s) => s.name)).toEqual(['goal', 'context']);
    expect(doc.steps).toEqual([]);
  });

  it('records heading and content lines', () => {
    const src = upm('', '\n## @goal\n\nDo it\n');
    const s = parse(src).document!.sections[0]!;
    const lines = src.split('\n');
    expect(lines[s.line - 1]).toBe('## @goal');
    expect(lines[s.contentLine - 1]).toBe('Do it');
  });

  it('flags level-1 component headings and text outside components', () => {
    const r = parse(upm('', 'stray text\n# @goal\n## @goal\nX\n'));
    expect(codes(r.diagnostics)).toEqual(['E_HEADING_LEVEL', 'W_TEXT_OUTSIDE_COMPONENT']);
  });

  it('detects a missing preamble', () => {
    const r = check(upm('', '\n## @goal\nX\n', { preamble: false }));
    expect(codes(r.diagnostics)).toEqual(['W_NO_PREAMBLE']);
  });
});

describe('component parsers', () => {
  it('parses constraint levels, longest prefix first', () => {
    const c = parseConstraints('- MUST: a\n- MUST NOT: b\n- SHOULD NOT: c\n  continued\n- MAY: d\n- e\nnot an item');
    expect(c).toEqual([
      { level: 'MUST', text: 'a', explicit: true },
      { level: 'MUST NOT', text: 'b', explicit: true },
      { level: 'SHOULD NOT', text: 'c continued', explicit: true },
      { level: 'MAY', text: 'd', explicit: true },
      { level: 'SHOULD', text: 'e', explicit: false },
    ]);
  });

  it('parses examples', () => {
    const ex = parseExamples('### example\n```input\nhi\n```\n```output\nhello\n```\n### example\n```input\nonly\n```');
    expect(ex.map(({ input, output }) => ({ input, output }))).toEqual([
      { input: 'hi', output: 'hello' },
      { input: 'only', output: undefined },
    ]);
  });

  it('parses output format', () => {
    expect(parseOutput('Return JSON:\n```json-schema\n{"type":"object"}\n```\nNo prose.')).toEqual({
      format: 'json-schema',
      spec: '{"type":"object"}',
      text: 'Return JSON:\nNo prose.',
    });
    expect(parseOutput('Plain text.')).toEqual({ text: 'Plain text.' });
  });
});
