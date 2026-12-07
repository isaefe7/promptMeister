/** Command-line arguments of `npm run prompt-test`. */
import { PROVIDERS, type Provider } from '../../src/lib/prompt-evidence.ts';

export interface TestArgs {
  key: string;
  locale: 'tr' | 'en';
  provider: Provider;
  model: string;
  runs: number;
  dryRun: boolean;
  yes: boolean;
}

export const USAGE =
  'Usage: npm run prompt-test -- <prompt-key> --model <provider>:<model-id> [--locale tr|en] [--runs 3] [--dry-run] [--yes]\n' +
  `Providers: ${PROVIDERS.join(', ')}`;

export function parseArgs(argv: string[]): TestArgs {
  let key: string | undefined;
  let locale = 'tr';
  let modelArg: string | undefined;
  let runs = 3;
  let dryRun = false;
  let yes = false;

  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    const value = () => {
      const next = argv[++index];
      if (next === undefined) throw new Error(`${arg} needs a value.`);
      return next;
    };
    if (arg === '--model') modelArg = value();
    else if (arg === '--locale') locale = value();
    else if (arg === '--runs') {
      const raw = value();
      runs = /^\d+$/.test(raw) ? Number(raw) : Number.NaN;
    } else if (arg === '--dry-run') dryRun = true;
    else if (arg === '--yes') yes = true;
    else if (arg.startsWith('--')) throw new Error(`Unknown option ${arg}.`);
    else if (key === undefined) key = arg;
    else throw new Error(`Unexpected argument ${arg}.`);
  }

  if (key === undefined) throw new Error('Name the prompt key (the Turkish file name, e.g. problemi-adim-adim-coz).');
  if (!/^[a-z0-9-]+$/.test(key)) throw new Error(`Invalid prompt key "${key}".`);
  if (locale !== 'tr' && locale !== 'en') throw new Error(`--locale must be tr or en.`);
  if (!Number.isInteger(runs) || runs < 2 || runs > 10) throw new Error('--runs must be a whole number from 2 to 10.');
  if (modelArg === undefined) throw new Error('--model is required, e.g. --model openai:<model-id>.');
  const colon = modelArg.indexOf(':');
  const provider = modelArg.slice(0, colon);
  const model = modelArg.slice(colon + 1).trim();
  if (colon === -1 || !PROVIDERS.includes(provider as Provider) || model === '') {
    throw new Error(`--model must look like <provider>:<model-id> with provider one of ${PROVIDERS.join(', ')}.`);
  }

  return { key, locale, provider: provider as Provider, model, runs, dryRun, yes };
}

/** A model id made safe for a file name: lowercase, runs of other characters become one dash. */
export function modelSlug(model: string): string {
  return model
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
