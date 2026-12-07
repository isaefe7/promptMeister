/**
 * npm run prompt-test -- <prompt-key> --model <provider>:<model-id> [--locale tr|en] [--runs 3] [--dry-run] [--yes]
 *
 * Runs a Prompt Kütüphanesi card on a model and writes a pending evidence file to
 * src/content/prompt-tests/. Keys come only from .env.prompt-test. See scripts/prompt-test/README.md.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import en from '../src/i18n/en/common.ts';
import tr from '../src/i18n/tr/common.ts';
import type { CardData } from '../src/lib/prompt-input.ts';
import { main } from './prompt-test/main.ts';

const repo = dirname(dirname(fileURLToPath(import.meta.url)));
const labels = { tr: tr.prompt.labels, en: en.prompt.labels };

function readCard(locale: 'tr' | 'en', key: string): CardData | undefined {
  const directory = join(repo, 'src/content/prompts', locale);
  for (const file of readdirSync(directory).filter((name) => name.endsWith('.yaml'))) {
    const data = parse(readFileSync(join(directory, file), 'utf8')) as Partial<CardData> & { translationKey?: string };
    if ((data.translationKey ?? file.replace(/\.yaml$/, '')) !== key) continue;
    return {
      role: data.role ?? '',
      context: data.context ?? '',
      instructions: data.instructions ?? [],
      examples: data.examples ?? [],
      constraints: data.constraints ?? [],
      outputFormat: data.outputFormat ?? '',
      exitPath: data.exitPath,
      input: data.input,
      variables: data.variables ?? [],
    };
  }
  return undefined;
}

async function confirm(): Promise<boolean> {
  const readline = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await readline.question('Send these requests? (y/N) ');
  readline.close();
  return answer.trim().toLowerCase() === 'y';
}

const root = join(repo, 'src/content/prompt-tests').split('\\').join('/');

process.exitCode = await main(process.argv.slice(2), {
  env: process.env,
  stdout: (text) => console.log(text),
  confirm,
  now: () => new Date(),
  root,
  exists: existsSync,
  write: (path, content) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content, { encoding: 'utf8', flag: 'wx' });
  },
  readCard,
  labels: (locale) => labels[locale],
});
