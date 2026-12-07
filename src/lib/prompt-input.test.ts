import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import en from '../i18n/en/common.ts';
import tr from '../i18n/tr/common.ts';
import { assemblePrompt, extractVariables, fillTemplate } from './prompt.ts';
import { buildTestInput, normalizeCard, partsFromCard, sha256Hex, type CardData } from './prompt-input.ts';

const labels = { tr: tr.prompt.labels, en: en.prompt.labels };

const card: CardData = {
  role: 'Sen bir öğretmensin.',
  context: 'Konu: {{konu}}',
  instructions: ['{{konu}} hakkında üç madde yaz.'],
  examples: [],
  constraints: ['Kısa tut.'],
  outputFormat: 'Madde listesi',
  variables: [{ name: 'konu', example: 'İklim' }],
};

describe('buildTestInput', () => {
  it('fills every variable with its example, exactly like the site assembly', () => {
    const expected = fillTemplate(assemblePrompt(partsFromCard(card), labels.tr), { konu: 'İklim' });
    const result = buildTestInput(card, labels.tr);
    expect(result).toBe(expected);
    expect(result).not.toContain('{{');
  });

  for (const locale of ['tr', 'en'] as const) {
    const directory = join(process.cwd(), 'src/content/prompts', locale);
    for (const file of readdirSync(directory).filter((name) => name.endsWith('.yaml'))) {
      it(`leaves no placeholder in ${locale}/${file}`, () => {
        const data = parse(readFileSync(join(directory, file), 'utf8')) as CardData;
        const result = buildTestInput({ ...data, examples: data.examples ?? [], constraints: data.constraints ?? [], variables: data.variables ?? [] }, labels[locale]);
        expect(extractVariables(result)).toEqual([]);
      });
    }
  }
});

describe('normalizeCard', () => {
  it('trims text like the prompts collection schema, so the script and the site hash the same prompt', () => {
    const raw = {
      ...card,
      role: 'Sen bir öğretmensin.\n',
      instructions: ['  {{konu}} hakkında üç madde yaz.\n'],
      variables: [{ name: 'konu', example: 'İklim\n' }],
    };
    expect(buildTestInput(normalizeCard(raw), labels.tr)).toBe(buildTestInput(card, labels.tr));
  });

  it('fills the optional lists a card file may leave out', () => {
    const { examples: _e, constraints: _c, variables: _v, ...rest } = card;
    expect(normalizeCard(rest)).toMatchObject({ examples: [], constraints: [], variables: [] });
  });
});

describe('sha256Hex', () => {
  it('returns the standard SHA-256 of UTF-8 text', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('hashes Turkish letters as UTF-8', async () => {
    expect(await sha256Hex('ı')).toMatch(/^[0-9a-f]{64}$/);
    expect(await sha256Hex('ı')).not.toBe(await sha256Hex('i'));
  });
});
