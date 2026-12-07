import { describe, expect, it } from 'vitest';
import { modelSlug, parseArgs } from './args.ts';

describe('parseArgs', () => {
  it('splits the model on the first colon only and applies defaults', () => {
    expect(parseArgs(['problemi-adim-adim-coz', '--model', 'ollama:llama3.1:8b'])).toEqual({
      key: 'problemi-adim-adim-coz',
      locale: 'tr',
      provider: 'ollama',
      model: 'llama3.1:8b',
      runs: 3,
      dryRun: false,
      yes: false,
    });
  });

  it('reads every option', () => {
    expect(
      parseArgs(['kod-incelemesi-kontrol-listesi', '--locale', 'en', '--model', 'gemini:g-1', '--runs', '5', '--dry-run', '--yes']),
    ).toMatchObject({ locale: 'en', provider: 'gemini', model: 'g-1', runs: 5, dryRun: true, yes: true });
  });

  for (const argv of [
    ['k', '--model', 'openai:x', '--runs', '1'],
    ['k', '--model', 'openai:x', '--runs', '11'],
    ['k', '--model', 'openai:x', '--runs', '2.5'],
    ['k', '--model', 'gpt'],
    ['k', '--model', 'foo:x'],
    ['k', '--model', 'openai:'],
    ['k', '--model', 'openai:x', '--locale', 'de'],
    ['Kod', '--model', 'openai:x'],
    ['--model', 'openai:x'],
    ['k'],
    ['k', '--model', 'openai:x', '--unknown'],
  ]) {
    it(`rejects ${argv.join(' ')}`, () => {
      expect(() => parseArgs(argv)).toThrow();
    });
  }
});

describe('modelSlug', () => {
  it('makes model ids safe for file names', () => {
    expect(modelSlug('llama3.1:8b')).toBe('llama3-1-8b');
    expect(modelSlug('ft:GPT/x')).toBe('ft-gpt-x');
    expect(modelSlug('--a__b--')).toBe('a-b');
  });
});
