/** Runs one prompt N times on one model, sequentially, with the test standard's settings. */
import type { EvidenceRun, Provider } from '../../src/lib/prompt-evidence.ts';
import { callProvider, ProviderError, type SentParams } from './providers.ts';

export const STANDARD_PARAMS: SentParams = { temperature: 0.7, max_output_tokens: 4096 };
const MAX_RETRIES = 2;

interface RunArgs {
  provider: Provider;
  model: string;
  prompt: string;
  runs: number;
  env: Record<string, string | undefined>;
}

interface RunDeps {
  call?: typeof callProvider;
  sleep?: (ms: number) => Promise<void>;
}

export interface RunOutcome {
  parameters: SentParams;
  version: string;
  runs: EvidenceRun[];
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const retryable = (error: unknown) =>
  error instanceof ProviderError && error.status !== undefined && (error.status === 429 || error.status >= 500);

/**
 * Throws on the first failure that retries cannot fix; the caller then writes nothing.
 * A setting the model rejects is dropped once and left out of every run.
 */
export async function runAll(args: RunArgs, deps: RunDeps = {}): Promise<RunOutcome> {
  const call = deps.call ?? callProvider;
  const sleep = deps.sleep ?? defaultSleep;
  let parameters: SentParams = { ...STANDARD_PARAMS };
  let version = '';
  const runs: EvidenceRun[] = [];

  for (let index = 0; index < args.runs; index++) {
    for (let attempt = 0; ; attempt++) {
      try {
        const { version: runVersion, ...run } = await call(args.provider, args.model, args.prompt, parameters, args.env);
        version ||= runVersion;
        runs.push(run);
        break;
      } catch (error) {
        if (error instanceof ProviderError && error.rejectedParam && error.rejectedParam in parameters) {
          const { [error.rejectedParam]: _dropped, ...rest } = parameters;
          parameters = rest as SentParams;
          attempt = -1;
          continue;
        }
        if (retryable(error) && attempt < MAX_RETRIES) {
          await sleep(1000 * 2 ** attempt);
          continue;
        }
        throw error;
      }
    }
  }
  return { parameters, version, runs };
}
