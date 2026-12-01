import { describe, expect, it } from 'vitest';
import {
  assemblePrompt,
  assertVariablesConsistent,
  extractVariables,
  fillTemplate,
  findVariableIssues,
  splitTemplate,
  type PromptParts,
  type PromptSectionLabels,
} from './prompt';

const labels: PromptSectionLabels = {
  role: 'Rol',
  context: 'Bağlam',
  task: 'Görev',
  examples: 'Örnekler',
  exampleInput: 'Örnek girdi',
  exampleOutput: 'Örnek çıktı',
  constraints: 'Kısıtlar',
  outputFormat: 'Çıktı formatı',
  exitPath: 'Bilgi yoksa',
  input: 'Girdi',
};

const fullParts: PromptParts = {
  role: 'R',
  context: 'C',
  instructions: ['A', 'B'],
  examples: [{ input: 'X', output: 'Y' }],
  constraints: ['K1', 'K2'],
  outputFormat: 'F',
  exitPath: 'E',
  input: 'I',
};

describe('extractVariables', () => {
  it('returns unique names in first-seen order and tolerates inner spaces', () => {
    expect(extractVariables('a {{konu}} b {{ seviye }} {{konu}}')).toEqual(['konu', 'seviye']);
  });

  it('accepts Turkish letters, digits and underscores', () => {
    expect(extractVariables('{{öğrenci_adı}} {{madde2}}')).toEqual(['öğrenci_adı', 'madde2']);
  });

  it('ignores malformed placeholders', () => {
    expect(extractVariables('{konu} {{ }} {{a-b}}')).toEqual([]);
  });
});

describe('assemblePrompt', () => {
  it('builds every section in the fixed order', () => {
    expect(assemblePrompt(fullParts, labels)).toBe(
      '## Rol\nR\n\n## Bağlam\nC\n\n## Görev\n1. A\n2. B\n\n## Örnekler\nÖrnek girdi: X\nÖrnek çıktı: Y\n\n## Kısıtlar\n- K1\n- K2\n\n## Çıktı formatı\nF\n\n## Bilgi yoksa\nE\n\n## Girdi\nI',
    );
  });

  it('separates multiple examples with a blank line', () => {
    const text = assemblePrompt(
      { ...fullParts, examples: [{ input: 'X1', output: 'Y1' }, { input: 'X2', output: 'Y2' }] },
      labels,
    );
    expect(text).toContain('## Örnekler\nÖrnek girdi: X1\nÖrnek çıktı: Y1\n\nÖrnek girdi: X2\nÖrnek çıktı: Y2\n\n## Kısıtlar');
  });

  it('omits optional sections that are empty', () => {
    const text = assemblePrompt(
      { role: 'R', context: 'C', instructions: ['A'], examples: [], constraints: [], outputFormat: 'F' },
      labels,
    );
    expect(text).toBe('## Rol\nR\n\n## Bağlam\nC\n\n## Görev\n1. A\n\n## Çıktı formatı\nF');
  });

  it('trims surrounding whitespace of YAML block scalars', () => {
    const text = assemblePrompt({ ...fullParts, role: 'R\n', context: '  C\n\n' }, labels);
    expect(text.startsWith('## Rol\nR\n\n## Bağlam\nC\n\n## Görev')).toBe(true);
  });
});

describe('variable consistency', () => {
  const parts: PromptParts = {
    role: 'R',
    context: 'Konu: {{x}}',
    instructions: ['A'],
    examples: [],
    constraints: [],
    outputFormat: 'F',
  };

  it('reports undeclared and unused names', () => {
    expect(findVariableIssues(parts, ['y'])).toEqual({ undeclared: ['x'], unused: ['y'], duplicates: [] });
    expect(findVariableIssues(parts, ['x'])).toEqual({ undeclared: [], unused: [], duplicates: [] });
  });

  it('looks at examples and input too', () => {
    const withInput: PromptParts = { ...parts, input: '{{metin}}', examples: [{ input: '{{a}}', output: 'b' }] };
    expect(findVariableIssues(withInput, ['x', 'metin'])).toEqual({ undeclared: ['a'], unused: [], duplicates: [] });
  });

  it('reports variables declared more than once', () => {
    expect(findVariableIssues(parts, ['x', 'x']).duplicates).toEqual(['x']);
    expect(() => assertVariablesConsistent('tr/ornek', parts, ['x', 'x'])).toThrow(/tr\/ornek.*duplicate.*x/s);
  });

  it('throws a message naming the prompt id and the offending names', () => {
    expect(() => assertVariablesConsistent('tr/ornek', parts, ['y'])).toThrow(/tr\/ornek.*x.*y/s);
    expect(() => assertVariablesConsistent('tr/ornek', parts, ['x'])).not.toThrow();
  });
});

describe('splitTemplate', () => {
  it('splits text and variable segments', () => {
    expect(splitTemplate('Merhaba {{ad}}!')).toEqual([
      { type: 'text', value: 'Merhaba ' },
      { type: 'variable', name: 'ad' },
      { type: 'text', value: '!' },
    ]);
  });

  it('handles adjacent variables and text-only input', () => {
    expect(splitTemplate('{{a}}{{b}}')).toEqual([
      { type: 'variable', name: 'a' },
      { type: 'variable', name: 'b' },
    ]);
    expect(splitTemplate('düz metin')).toEqual([{ type: 'text', value: 'düz metin' }]);
  });
});

describe('fillTemplate', () => {
  it('substitutes in a single pass without recursion and keeps markup literal', () => {
    expect(fillTemplate('{{a}} ve {{b}}', { a: '{{b}}', b: '<b>' })).toBe('{{b}} ve <b>');
  });

  it('keeps the placeholder for empty, whitespace-only or missing values', () => {
    expect(fillTemplate('{{a}}', { a: '  ' })).toBe('{{a}}');
    expect(fillTemplate('{{a}} {{c}}', { a: '' })).toBe('{{a}} {{c}}');
  });

  it('preserves multi-line values exactly', () => {
    const value = 'satır 1\n  satır 2\n';
    expect(fillTemplate('<metin>\n{{m}}\n</metin>', { m: value })).toBe(`<metin>\n${value}\n</metin>`);
  });
});
