/**
 * LLM clients for the structured parser. Each returns the model's JSON text; refine.ts validates it.
 * - anthropicClient: official @anthropic-ai/sdk (optional peer dependency), structured outputs.
 * - openAICompatibleClient: any /chat/completions server (OpenAI, Ollama, vLLM, LM Studio, llama.cpp, DeepSeek, Qwen…).
 */
import type Anthropic from '@anthropic-ai/sdk';

export interface LLMRequest {
  system: string;
  user: string;
  /** JSON Schema the answer must follow. */
  schema: Record<string, unknown>;
  maxTokens?: number;
}

export interface LLMClient {
  name: string;
  complete(request: LLMRequest): Promise<string>;
}

export class LLMRefusalError extends Error {
  constructor(readonly details?: unknown) {
    super('The model declined the request.');
    this.name = 'LLMRefusalError';
  }
}

export interface AnthropicClientOptions {
  /** A configured SDK client; default `new Anthropic()` (reads ANTHROPIC_API_KEY or an `ant auth login` profile). */
  client?: Anthropic;
  model?: string;
  effort?: 'low' | 'medium' | 'high' | 'xhigh' | 'max';
  /** Server-side refusal fallback (default on). */
  fallbacks?: boolean;
}

export function anthropicClient(options: AnthropicClientOptions = {}): LLMClient {
  const model = options.model ?? 'claude-opus-5-5';
  let sdk: Anthropic | undefined = options.client;
  return {
    name: `anthropic:${model}`,
    async complete(req) {
      if (!sdk) {
        const { default: AnthropicSDK } = await import('@anthropic-ai/sdk');
        sdk = new AnthropicSDK();
      }
      const useFallbacks = options.fallbacks ?? true;
      const res = await sdk.beta.messages.create({
        model,
        max_tokens: req.maxTokens ?? 16000,
        system: req.system,
        messages: [{ role: 'user', content: req.user }],
        // Extraction is a simple task: low effort; JSON guaranteed by structured outputs.
        output_config: { effort: options.effort ?? 'low', format: { type: 'json_schema', schema: req.schema } },
        ...(useFallbacks ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
      });
      if (res.stop_reason === 'refusal') throw new LLMRefusalError(res.stop_details);
      return res.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    },
  };
}

export interface OpenAICompatibleOptions {
  /** e.g. https://api.openai.com/v1, http://localhost:11434/v1 (Ollama). */
  baseUrl: string;
  model: string;
  apiKey?: string;
  /** How to ask for JSON: `json_schema` (OpenAI, newer Ollama/vLLM), `json_object`, or `none` (prompt only). */
  responseFormat?: 'json_schema' | 'json_object' | 'none';
  timeoutMs?: number;
  fetch?: typeof fetch;
}

export function openAICompatibleClient(options: OpenAICompatibleOptions): LLMClient {
  const format = options.responseFormat ?? 'json_schema';
  return {
    name: `openai-compatible:${options.model}`,
    async complete(req) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 120_000);
      try {
        const res = await (options.fetch ?? globalThis.fetch)(`${options.baseUrl.replace(/\/$/, '')}/chat/completions`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...(options.apiKey ? { authorization: `Bearer ${options.apiKey}` } : {}) },
          body: JSON.stringify({
            model: options.model,
            temperature: 0,
            max_tokens: req.maxTokens ?? 4096,
            messages: [
              { role: 'system', content: req.system },
              { role: 'user', content: req.user },
            ],
            ...(format === 'json_schema'
              ? { response_format: { type: 'json_schema', json_schema: { name: 'upm_structure', schema: req.schema } } }
              : format === 'json_object'
                ? { response_format: { type: 'json_object' } }
                : {}),
          }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
        const body = (await res.json()) as { choices?: { message?: { content?: string; refusal?: string | null } }[] };
        const msg = body.choices?.[0]?.message;
        if (msg?.refusal) throw new LLMRefusalError(msg.refusal);
        return msg?.content ?? '';
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
