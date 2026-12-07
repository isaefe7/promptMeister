import { describe, expect, it } from 'vitest';
import { callProvider, ProviderError, type SentParams } from './providers.ts';

interface Recorded {
  url: string;
  init: RequestInit | undefined;
}

function fakeFetch(responses: Record<string, { status?: number; body: unknown }>) {
  const calls: Recorded[] = [];
  const fetchFn = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    const key = Object.keys(responses).find((part) => url.includes(part));
    if (!key) throw new Error(`unexpected URL ${url}`);
    const { status = 200, body } = responses[key];
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
  }) as typeof fetch;
  return { calls, fetchFn };
}

const params: SentParams = { temperature: 0.7, max_output_tokens: 4096 };
const env = { OPENAI_API_KEY: 'sk-openai', ANTHROPIC_API_KEY: 'sk-ant', GEMINI_API_KEY: 'g-key' };
const bodyOf = (call: Recorded) => JSON.parse(String(call.init?.body));
const headersOf = (call: Recorded) => new Headers(call.init?.headers);

describe('callProvider', () => {
  it('calls OpenAI chat completions with the neutral settings', async () => {
    const { calls, fetchFn } = fakeFetch({
      'api.openai.com/v1/chat/completions': {
        body: {
          model: 'm-2026-11-01',
          choices: [{ message: { content: 'Merhaba' }, finish_reason: 'stop' }],
          usage: { prompt_tokens: 10, completion_tokens: 3 },
        },
      },
    });
    const result = await callProvider('openai', 'm', 'Prompt', params, env, fetchFn);
    expect(bodyOf(calls[0])).toEqual({
      model: 'm',
      messages: [{ role: 'user', content: 'Prompt' }],
      temperature: 0.7,
      max_completion_tokens: 4096,
    });
    expect(headersOf(calls[0]).get('authorization')).toBe('Bearer sk-openai');
    expect(result).toMatchObject({ output: 'Merhaba', version: 'm-2026-11-01', inputTokens: 10, outputTokens: 3, finishReason: 'stop' });
  });

  it('calls Anthropic messages and keeps only text blocks', async () => {
    const { calls, fetchFn } = fakeFetch({
      'api.anthropic.com/v1/messages': {
        body: {
          model: 'c-1',
          content: [
            { type: 'thinking', thinking: '' },
            { type: 'text', text: 'Bir' },
            { type: 'text', text: ' iki' },
          ],
          stop_reason: 'end_turn',
          usage: { input_tokens: 7, output_tokens: 2 },
        },
      },
    });
    const result = await callProvider('anthropic', 'c', 'Prompt', { max_output_tokens: 4096 }, env, fetchFn);
    expect(bodyOf(calls[0])).toEqual({ model: 'c', max_tokens: 4096, messages: [{ role: 'user', content: 'Prompt' }] });
    expect(headersOf(calls[0]).get('x-api-key')).toBe('sk-ant');
    expect(headersOf(calls[0]).get('anthropic-version')).toBe('2023-06-01');
    expect(result).toMatchObject({ output: 'Bir iki', version: 'c-1', finishReason: 'end_turn' });
  });

  it('calls Gemini with the key in a header, never in the URL', async () => {
    const { calls, fetchFn } = fakeFetch({
      'generativelanguage.googleapis.com/v1beta/models/g:generateContent': {
        body: {
          modelVersion: 'g-001',
          candidates: [{ content: { parts: [{ text: 'A' }, { text: 'B' }] }, finishReason: 'STOP' }],
          usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 2 },
        },
      },
    });
    const result = await callProvider('gemini', 'g', 'Prompt', params, env, fetchFn);
    expect(calls[0].url).not.toContain('g-key');
    expect(headersOf(calls[0]).get('x-goog-api-key')).toBe('g-key');
    expect(bodyOf(calls[0])).toEqual({
      contents: [{ role: 'user', parts: [{ text: 'Prompt' }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 4096 },
    });
    expect(result).toMatchObject({ output: 'AB', version: 'g-001', inputTokens: 5, outputTokens: 2, finishReason: 'STOP' });
  });

  it('records a blocked Gemini answer as an empty output', async () => {
    const { fetchFn } = fakeFetch({
      generateContent: {
        body: { modelVersion: 'g-001', candidates: [{ finishReason: 'SAFETY' }], usageMetadata: { promptTokenCount: 5 } },
      },
    });
    const result = await callProvider('gemini', 'g', 'Prompt', params, env, fetchFn);
    expect(result).toMatchObject({ output: '', finishReason: 'SAFETY', outputTokens: 0 });
  });

  it('calls a local Ollama model and versions it by digest', async () => {
    const { calls, fetchFn } = fakeFetch({
      '/api/tags': { body: { models: [{ name: 'llama3.1:8b', digest: '0123456789abcdef0000' }] } },
      '/api/chat': {
        body: { message: { content: 'Yerel' }, done_reason: 'stop', prompt_eval_count: 9, eval_count: 4 },
      },
    });
    const result = await callProvider('ollama', 'llama3.1:8b', 'Prompt', params, {}, fetchFn);
    const chat = calls.find((call) => call.url.endsWith('/api/chat'));
    expect(chat?.url).toBe('http://localhost:11434/api/chat');
    expect(chat && bodyOf(chat)).toEqual({
      model: 'llama3.1:8b',
      messages: [{ role: 'user', content: 'Prompt' }],
      stream: false,
      options: { temperature: 0.7, num_predict: 4096 },
    });
    expect(result).toMatchObject({ output: 'Yerel', version: 'llama3.1:8b@0123456789ab', inputTokens: 9, outputTokens: 4 });
  });

  it('finds an Ollama model named without a tag as :latest', async () => {
    const { fetchFn } = fakeFetch({
      '/api/tags': { body: { models: [{ name: 'mistral:latest', digest: 'ffffffffffff1111' }] } },
      '/api/chat': { body: { message: { content: 'x' }, done_reason: 'stop', prompt_eval_count: 1, eval_count: 1 } },
    });
    const result = await callProvider('ollama', 'mistral', 'Prompt', params, { OLLAMA_HOST: 'http://127.0.0.1:9999/' }, fetchFn);
    expect(result.version).toBe('mistral@ffffffffffff');
  });

  for (const [host, expected] of [
    ['0.0.0.0', 'http://localhost:11434/api/chat'],
    ['127.0.0.1:11500', 'http://127.0.0.1:11500/api/chat'],
    ['0.0.0.0:11434', 'http://localhost:11434/api/chat'],
    ['https://ollama.example.test/', 'https://ollama.example.test/api/chat'],
  ] as const) {
    it(`reads OLLAMA_HOST "${host}" the way Ollama does`, async () => {
      const { calls, fetchFn } = fakeFetch({
        '/api/tags': { body: { models: [{ name: 'm:latest', digest: 'abcdefabcdef00' }] } },
        '/api/chat': { body: { message: { content: 'x' }, done_reason: 'stop', prompt_eval_count: 1, eval_count: 1 } },
      });
      await callProvider('ollama', 'm', 'Prompt', params, { OLLAMA_HOST: host }, fetchFn);
      expect(calls.find((call) => call.url.endsWith('/api/chat'))?.url).toBe(expected);
    });
  }

  it('names the host when Ollama cannot be reached', async () => {
    const fetchFn = (async () => {
      throw new TypeError('fetch failed');
    }) as typeof fetch;
    const error = await callProvider('ollama', 'm', 'Prompt', params, {}, fetchFn).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ProviderError);
    expect((error as Error).message).toContain('localhost:11434');
    expect((error as Error).message).toContain('fetch failed');
  });

  it('records an OpenAI refusal as the output instead of an empty answer', async () => {
    const { fetchFn } = fakeFetch({
      'api.openai.com': {
        body: {
          model: 'm-1',
          choices: [{ message: { content: null, refusal: 'I cannot help with that.' }, finish_reason: 'stop' }],
          usage: { prompt_tokens: 4, completion_tokens: 6 },
        },
      },
    });
    const result = await callProvider('openai', 'm', 'Prompt', params, env, fetchFn);
    expect(result).toMatchObject({ output: 'I cannot help with that.', finishReason: 'refusal' });
  });

  it('records an empty Anthropic refusal as an empty output with its stop reason', async () => {
    const { fetchFn } = fakeFetch({
      'api.anthropic.com': { body: { model: 'c-1', content: [], stop_reason: 'refusal', usage: { input_tokens: 3, output_tokens: 0 } } },
    });
    const result = await callProvider('anthropic', 'c', 'Prompt', params, env, fetchFn);
    expect(result).toMatchObject({ output: '', finishReason: 'refusal' });
  });

  it('reports a rejected temperature setting', async () => {
    const { fetchFn } = fakeFetch({
      'api.anthropic.com': { status: 400, body: { error: { message: 'temperature is not supported for this model' } } },
    });
    const error = await callProvider('anthropic', 'c', 'Prompt', params, env, fetchFn).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ProviderError);
    expect(error).toMatchObject({ status: 400, rejectedParam: 'temperature' });
  });

  it('never repeats the key in an error message', async () => {
    const { fetchFn } = fakeFetch({ 'api.openai.com': { status: 401, body: 'bad key sk-openai' } });
    const error = await callProvider('openai', 'm', 'Prompt', params, env, fetchFn).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ProviderError);
    expect(String((error as Error).message)).not.toContain('sk-openai');
  });
});
