/**
 * One call to one provider's API with the prompt as a single user message. Plain fetch, so
 * every provider is called the same way and no provider SDK is a dependency.
 * Field names follow each provider's REST reference (checked 07.12.2026).
 */
import type { Provider } from '../../src/lib/prompt-evidence.ts';

/** Settings actually sent, in neutral names. Left-out settings use the provider default. */
export interface SentParams {
  temperature?: number;
  max_output_tokens: number;
}

export interface RunResult {
  output: string;
  version: string;
  inputTokens: number;
  outputTokens: number;
  finishReason: string;
  latencyMs: number;
}

export class ProviderError extends Error {
  readonly status: number | undefined;
  readonly rejectedParam: 'temperature' | undefined;

  constructor(message: string, status?: number, rejectedParam?: 'temperature') {
    super(message);
    this.name = 'ProviderError';
    this.status = status;
    this.rejectedParam = rejectedParam;
  }
}

type Env = Record<string, string | undefined>;
type Json = Record<string, any>;

export const KEY_NAMES = {
  anthropic: 'ANTHROPIC_API_KEY',
  gemini: 'GEMINI_API_KEY',
  openai: 'OPENAI_API_KEY',
} as const satisfies Record<Exclude<Provider, 'ollama'>, string>;

function keyFor(provider: Exclude<Provider, 'ollama'>, env: Env): string {
  const key = env[KEY_NAMES[provider]];
  if (!key) throw new ProviderError(`${KEY_NAMES[provider]} is not set in .env.prompt-test.`);
  return key;
}

async function postJson(url: string, headers: Record<string, string>, body: unknown, secret: string, fetchFn: typeof fetch): Promise<Json> {
  let response: Response;
  try {
    response = await fetchFn(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  } catch (error) {
    const host = URL.canParse(url) ? new URL(url).host : url;
    throw new ProviderError(`Could not reach ${host}: ${(error as Error).message}`);
  }
  return readJson(response, secret);
}

async function readJson(response: Response, secret: string): Promise<Json> {
  const text = await response.text();
  if (!response.ok) {
    const shown = (secret ? text.split(secret).join('[key]') : text).slice(0, 500);
    const rejected = response.status === 400 && /temperature/i.test(text) ? 'temperature' : undefined;
    throw new ProviderError(`HTTP ${response.status}: ${shown}`, response.status, rejected);
  }
  return JSON.parse(text) as Json;
}

const userMessage = (prompt: string) => [{ role: 'user', content: prompt }];
const withTemperature = (params: SentParams) => (params.temperature === undefined ? {} : { temperature: params.temperature });

export async function callProvider(
  provider: Provider,
  model: string,
  prompt: string,
  params: SentParams,
  env: Env,
  fetchFn: typeof fetch = fetch,
): Promise<RunResult> {
  const started = performance.now();
  const latency = () => Math.round(performance.now() - started);

  if (provider === 'openai') {
    const key = keyFor(provider, env);
    const json = await postJson(
      'https://api.openai.com/v1/chat/completions',
      { authorization: `Bearer ${key}` },
      { model, messages: userMessage(prompt), ...withTemperature(params), max_completion_tokens: params.max_output_tokens },
      key,
      fetchFn,
    );
    const choice = json.choices?.[0];
    return {
      // A refusal comes in message.refusal with null content; keep its text as the evidence.
      output: choice?.message?.content ?? choice?.message?.refusal ?? '',
      version: String(json.model ?? model),
      inputTokens: json.usage?.prompt_tokens ?? 0,
      outputTokens: json.usage?.completion_tokens ?? 0,
      finishReason: choice?.message?.refusal ? 'refusal' : String(choice?.finish_reason ?? 'unknown'),
      latencyMs: latency(),
    };
  }

  if (provider === 'anthropic') {
    const key = keyFor(provider, env);
    const json = await postJson(
      'https://api.anthropic.com/v1/messages',
      { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      { model, max_tokens: params.max_output_tokens, ...withTemperature(params), messages: userMessage(prompt) },
      key,
      fetchFn,
    );
    const blocks: Json[] = Array.isArray(json.content) ? json.content : [];
    return {
      output: blocks.filter((block) => block.type === 'text').map((block) => String(block.text)).join(''),
      version: String(json.model ?? model),
      inputTokens: json.usage?.input_tokens ?? 0,
      outputTokens: json.usage?.output_tokens ?? 0,
      finishReason: String(json.stop_reason ?? 'unknown'),
      latencyMs: latency(),
    };
  }

  if (provider === 'gemini') {
    const key = keyFor(provider, env);
    const json = await postJson(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      { 'x-goog-api-key': key },
      {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { ...withTemperature(params), maxOutputTokens: params.max_output_tokens },
      },
      key,
      fetchFn,
    );
    const candidate = json.candidates?.[0];
    const parts: Json[] = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
    return {
      output: parts.map((part) => (typeof part.text === 'string' ? part.text : '')).join(''),
      version: String(json.modelVersion ?? model),
      inputTokens: json.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: json.usageMetadata?.candidatesTokenCount ?? 0,
      finishReason: String(candidate?.finishReason ?? json.promptFeedback?.blockReason ?? 'unknown'),
      latencyMs: latency(),
    };
  }

  const host = ollamaBase(env.OLLAMA_HOST);
  const json = await postJson(
    `${host}/api/chat`,
    {},
    {
      model,
      messages: userMessage(prompt),
      stream: false,
      options: { ...withTemperature(params), num_predict: params.max_output_tokens },
    },
    '',
    fetchFn,
  );
  return {
    output: json.message?.content ?? '',
    version: await ollamaVersion(host, model, fetchFn),
    inputTokens: json.prompt_eval_count ?? 0,
    outputTokens: json.eval_count ?? 0,
    finishReason: String(json.done_reason ?? 'unknown'),
    latencyMs: latency(),
  };
}

/**
 * Base URL from OLLAMA_HOST, read as Ollama reads it: the scheme and port may be left out
 * (default http and 11434), and the server's listen-everywhere address 0.0.0.0 means this machine.
 */
function ollamaBase(value: string | undefined): string {
  let host = (value ?? '').trim() || 'localhost:11434';
  if (!/^https?:\/\//i.test(host)) host = `http://${host}`;
  const url = URL.canParse(host) ? new URL(host) : new URL('http://localhost:11434');
  if (url.hostname === '0.0.0.0') url.hostname = 'localhost';
  if (url.port === '' && url.protocol === 'http:' && !/:\d+$/.test(url.host)) url.port = '11434';
  return url.origin + url.pathname.replace(/\/+$/, '');
}

/** `<model>@<first 12 digest characters>` from the local model list. */
async function ollamaVersion(host: string, model: string, fetchFn: typeof fetch): Promise<string> {
  let response: Response;
  try {
    response = await fetchFn(`${host}/api/tags`);
  } catch (error) {
    throw new ProviderError(`Could not reach Ollama at ${host}: ${(error as Error).message}`);
  }
  const json = await readJson(response, '');
  const names = model.includes(':') ? [model] : [model, `${model}:latest`];
  const found = (json.models as Json[] | undefined)?.find((entry) => names.includes(entry.name));
  if (!found?.digest) throw new ProviderError(`Ollama has no model named ${model}.`);
  return `${model}@${String(found.digest).slice(0, 12)}`;
}
