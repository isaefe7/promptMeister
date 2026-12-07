import { describe, expect, it } from 'vitest';
import { ProviderError, type RunResult, type SentParams } from './providers.ts';
import { runAll } from './runner.ts';

const ok = (output: string): RunResult => ({ output, version: 'v-1', inputTokens: 1, outputTokens: 2, finishReason: 'stop', latencyMs: 3 });
const base = { provider: 'openai' as const, model: 'm', prompt: 'P', runs: 3, env: {} };

describe('runAll', () => {
  it('runs sequentially with the standard settings', async () => {
    const seen: SentParams[] = [];
    let n = 0;
    const result = await runAll(base, {
      call: async (_p, _m, _prompt, params) => {
        seen.push(params);
        return ok(`out ${++n}`);
      },
      sleep: async () => {},
    });
    expect(seen).toEqual(Array(3).fill({ temperature: 0.7, max_output_tokens: 4096 }));
    expect(result.parameters).toEqual({ temperature: 0.7, max_output_tokens: 4096 });
    expect(result.version).toBe('v-1');
    expect(result.runs.map((run) => run.output)).toEqual(['out 1', 'out 2', 'out 3']);
    expect(result.runs[0]).not.toHaveProperty('version');
  });

  it('drops a rejected temperature for every run and records what was sent', async () => {
    const seen: SentParams[] = [];
    const result = await runAll(base, {
      call: async (_p, _m, _prompt, params) => {
        seen.push(params);
        if ('temperature' in params) throw new ProviderError('no temperature', 400, 'temperature');
        return ok('x');
      },
      sleep: async () => {},
    });
    expect(result.parameters).toEqual({ max_output_tokens: 4096 });
    expect(seen).toEqual([{ temperature: 0.7, max_output_tokens: 4096 }, ...Array(3).fill({ max_output_tokens: 4096 })]);
  });

  it('retries rate limits and server errors with backoff', async () => {
    const waits: number[] = [];
    let calls = 0;
    await runAll(base, {
      call: async () => {
        calls++;
        if (calls <= 2) throw new ProviderError('busy', calls === 1 ? 429 : 503);
        return ok('x');
      },
      sleep: async (ms) => {
        waits.push(ms);
      },
    });
    expect(calls).toBe(5);
    expect(waits).toEqual([1000, 2000]);
  });

  it('gives up after two retries', async () => {
    let calls = 0;
    await expect(
      runAll(base, {
        call: async () => {
          calls++;
          throw new ProviderError('busy', 429);
        },
        sleep: async () => {},
      }),
    ).rejects.toThrow('busy');
    expect(calls).toBe(3);
  });

  it('stops at the first other failure', async () => {
    let calls = 0;
    await expect(
      runAll(base, {
        call: async () => {
          calls++;
          throw new ProviderError('unauthorised', 401);
        },
        sleep: async () => {},
      }),
    ).rejects.toThrow('unauthorised');
    expect(calls).toBe(1);
  });
});
