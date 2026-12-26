/** Chat models: one interface for the eval harness and the workflow runner, with adapters for common APIs. */
import type Anthropic from '@anthropic-ai/sdk';
import type { CompiledMessage } from './transpile.js';

export interface GenerateOptions {
  maxTokens?: number;
  /** Aborts the request (workflow cancellation). */
  signal?: AbortSignal;
}

export interface ChatModel {
  name: string;
  generate(messages: CompiledMessage[], options?: GenerateOptions): Promise<string>;
}

export interface OpenAICompatibleChatOptions {
  baseUrl: string;
  model: string;
  apiKey?: string;
  temperature?: number;
  timeoutMs?: number;
  fetch?: typeof fetch;
}

/** OpenAI, Ollama, vLLM, LM Studio, llama.cpp server, DeepSeek, Qwen… */
export function openAICompatibleChat(o: OpenAICompatibleChatOptions): ChatModel {
  return {
    name: o.model,
    async generate(messages, options = {}) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), o.timeoutMs ?? 300_000);
      const forward = () => controller.abort(options.signal?.reason);
      options.signal?.addEventListener('abort', forward, { once: true });
      if (options.signal?.aborted) forward();
      try {
        const res = await (o.fetch ?? globalThis.fetch)(`${o.baseUrl.replace(/\/$/, '')}/chat/completions`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...(o.apiKey ? { authorization: `Bearer ${o.apiKey}` } : {}) },
          body: JSON.stringify({ model: o.model, temperature: o.temperature ?? 0, max_tokens: options.maxTokens ?? 1024, messages }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
        const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        return body.choices?.[0]?.message?.content ?? '';
      } finally {
        clearTimeout(timer);
        options.signal?.removeEventListener('abort', forward);
      }
    },
  };
}

export interface AnthropicChatOptions {
  client?: Anthropic;
  model?: string;
  effort?: 'low' | 'medium' | 'high' | 'xhigh' | 'max';
}

/** Claude through the official SDK (optional dependency). */
export function anthropicChat(o: AnthropicChatOptions = {}): ChatModel {
  const model = o.model ?? 'claude-opus-5-5';
  let sdk = o.client;
  return {
    name: model,
    async generate(messages, options = {}) {
      if (!sdk) {
        const { default: SDK } = await import('@anthropic-ai/sdk');
        sdk = new SDK();
      }
      const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
      const res = await sdk.messages.create({
        model,
        max_tokens: options.maxTokens ?? 16000,
        ...(system ? { system } : {}),
        messages: messages.filter((m) => m.role === 'user').map((m) => ({ role: 'user' as const, content: m.content })),
        ...(o.effort ? { output_config: { effort: o.effort } } : {}),
      }, options.signal ? { signal: options.signal } : undefined);
      if (res.stop_reason === 'refusal') throw new Error('refusal');
      return res.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    },
  };
}
