import { describe, expect, it } from 'vitest';
import { prepareTransfer } from './lab-transfer';
import { draftToModule, storableValues } from './lab-compiler';
import { EMPTY_LAB_DRAFT } from './prompt-lab';

describe('library to lab', () => {
  it('keeps Turkish values out of the shareable draft and mapped to compiler variables', () => {
    const source = {
      ...EMPTY_LAB_DRAFT,
      context: '{{ toplantı_konusu }}',
      constraints: '{{toplantı_tarihi}}',
      input: '{{notlar}}',
    };
    const { draft, values } = prepareTransfer(source, {
      toplantı_konusu: 'Atlas', toplantı_tarihi: 'Salı', notlar: 'A\nB',
    });
    expect(source.context).toBe('{{ toplantı_konusu }}');
    expect(JSON.stringify(draft)).not.toContain('Atlas');
    expect(values).toEqual({ toplanti_konusu: 'Atlas', toplanti_tarihi: 'Salı', notlar: 'A\nB' });
    const { variables } = draftToModule(draft, 'tr', 'Test');
    expect(Object.keys(variables).sort()).toEqual(Object.keys(values).sort());
    for (const v of Object.values(variables)) v.sensitive = true;
    expect(storableValues(variables, values)).toEqual({});
  });

  it('preserves repeated references, empty fields and distinct names after folding', () => {
    const { draft, values } = prepareTransfer({
      ...EMPTY_LAB_DRAFT, role: '{{ışık}} {{isik}}', examples: [{ input: '{{ışık}}', output: '{{isik}}' }],
    }, { ışık: 'a', isik: '' });
    expect(draft.role).toBe('{{isik}} {{isik_2}}');
    expect(draft.examples[0]).toEqual({ input: '{{isik}}', output: '{{isik_2}}' });
    expect(values).toEqual({ isik: 'a', isik_2: '' });
  });
});
