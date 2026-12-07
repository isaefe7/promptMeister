/** The prompt-test command: build the card's prompt, run it, write a pending evidence file. */
import { countTokens } from 'gpt-tokenizer/encoding/o200k_base';
import type { PromptSectionLabels } from '../../src/lib/prompt.ts';
import { evidenceSchema } from '../../src/lib/prompt-evidence.ts';
import { buildTestInput, sha256Hex, type CardData } from '../../src/lib/prompt-input.ts';
import { parseArgs, USAGE } from './args.ts';
import { assertNoSecrets, evidencePath, serializeEvidence } from './evidence-file.ts';
import { callProvider, KEY_NAMES } from './providers.ts';
import { runAll, STANDARD_PARAMS } from './runner.ts';

export interface MainIo {
  env: Record<string, string | undefined>;
  stdout: (text: string) => void;
  confirm: () => Promise<boolean>;
  now: () => Date;
  /** Folder of the evidence collection (src/content/prompt-tests). */
  root: string;
  exists: (path: string) => boolean;
  write: (path: string, content: string) => void;
  readCard: (locale: 'tr' | 'en', key: string) => CardData | undefined;
  labels: (locale: 'tr' | 'en') => PromptSectionLabels;
  call?: typeof callProvider;
  sleep?: (ms: number) => Promise<void>;
}

const SECRET_NAMES = [...Object.values(KEY_NAMES)];

/** Returns the process exit code. Never prints key values. */
export async function main(argv: string[], io: MainIo): Promise<number> {
  const secrets = SECRET_NAMES.map((name) => io.env[name] ?? '');
  const fail = (message: string) => {
    io.stdout(`Error: ${secrets.reduce((text, secret) => (secret ? text.split(secret).join('[key]') : text), message)}`);
    return 1;
  };

  let args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    return fail(`${(error as Error).message}\n${USAGE}`);
  }

  const card = io.readCard(args.locale, args.key);
  if (!card) return fail(`No ${args.locale} prompt card has the key "${args.key}".`);

  if (!args.dryRun && args.provider !== 'ollama' && !io.env[KEY_NAMES[args.provider]]) {
    return fail(`${KEY_NAMES[args.provider]} is not set. Add it to .env.prompt-test (see .env.prompt-test.example).`);
  }

  const prompt = buildTestInput(card, io.labels(args.locale));
  const parameters = Object.entries(STANDARD_PARAMS)
    .map(([name, value]) => `${name}=${value}`)
    .join(', ');
  io.stdout(
    [
      `Prompt: ${args.locale}/${args.key}`,
      `Model: ${args.provider}:${args.model}`,
      `Runs: ${args.runs} (one after another)`,
      `Settings: ${parameters}`,
      `Prompt size: ≈${countTokens(prompt)} tokens (estimate)`,
      `API calls: ${args.runs}`,
    ].join('\n'),
  );

  if (args.dryRun) {
    io.stdout(`\n--- Prompt to send ---\n${prompt}\n--- End ---\nDry run: nothing was sent.`);
    return 0;
  }
  if (!args.yes && !(await io.confirm())) return fail('Cancelled; nothing was sent.');

  try {
    const outcome = await runAll(
      { provider: args.provider, model: args.model, prompt, runs: args.runs, env: io.env },
      { call: io.call, sleep: io.sleep },
    );
    const evidence = evidenceSchema.parse({
      prompt: args.key,
      locale: args.locale,
      provider: args.provider,
      model: args.model,
      version: outcome.version,
      date: io.now().toISOString().slice(0, 10),
      parameters: outcome.parameters,
      promptSha256: await sha256Hex(prompt),
      input: prompt,
      runs: outcome.runs,
      verdict: 'pending',
      notes: '',
    });
    const content = serializeEvidence(evidence);
    assertNoSecrets(content, secrets);
    const path = evidencePath(io.root, evidence, io.exists);
    io.write(path, content);
    io.stdout(
      `\nWrote ${path}\nRead the outputs, set verdict to ok, sometimes-ok or not-ok (add notes if useful), then commit. ` +
        'Pending files never appear on the site.',
    );
    return 0;
  } catch (error) {
    return fail(`${(error as Error).message}\nNo evidence file was written.`);
  }
}
