#!/usr/bin/env node
/**
 * syntaprompt-eval --tasks evals/tasks --url http://localhost:11434/v1 --model qwen2.5:7b \
 *   [--anthropic [--model claude-opus-5-5]] [--judge-url URL --judge-model M | --judge-anthropic] \
 *   [--target generic] [--arms raw,compiled,compiled+balanced] [--repeats 1] [--max-tokens 1024] [--out evals/results]
 * API keys come from OPENAI_API_KEY / JUDGE_API_KEY, or the Anthropic SDK's own credentials.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { anthropicClient, openAICompatibleClient, type LLMClient } from '@syntaprompt/compiler';
import { anthropicChat, openAICompatibleChat, type ChatModel } from './models.js';
import { toMarkdown } from './report.js';
import { runEval } from './run.js';
import { loadTasks } from './tasks.js';
import type { ArmId } from './types.js';

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string, fallback?: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1]!.startsWith('--') ? args[i + 1]! : fallback;
};

function model(): ChatModel {
  if (flag('anthropic')) return anthropicChat({ ...(opt('model') ? { model: opt('model')! } : {}) });
  const url = opt('url');
  if (!url) throw new Error('Give --url <openai-compatible base url> --model <name>, or --anthropic.');
  return openAICompatibleChat({ baseUrl: url, model: opt('model', 'local')!, ...(process.env.OPENAI_API_KEY ? { apiKey: process.env.OPENAI_API_KEY } : {}) });
}

function judge(): LLMClient | undefined {
  if (flag('judge-anthropic')) return anthropicClient({ ...(opt('judge-model') ? { model: opt('judge-model')! } : {}) });
  const url = opt('judge-url');
  if (!url) return undefined;
  return openAICompatibleClient({
    baseUrl: url,
    model: opt('judge-model', 'local')!,
    responseFormat: (opt('judge-format', 'json_schema') as 'json_schema'),
    ...(process.env.JUDGE_API_KEY ? { apiKey: process.env.JUDGE_API_KEY } : {}),
  });
}

const tasks = loadTasks(opt('tasks', 'evals/tasks')!);
const only = opt('only');
const selected = only ? tasks.filter((t) => only.split(',').includes(t.id)) : tasks;
const judgeClient = judge();
const report = await runEval(selected, {
  model: model(),
  ...(judgeClient ? { judge: judgeClient } : {}),
  target: opt('target', 'generic')!,
  arms: opt('arms', 'raw,compiled')!.split(',') as ArmId[],
  repeats: Number(opt('repeats', '1')),
  maxTokens: Number(opt('max-tokens', '1024')),
  onProgress: (m) => process.stderr.write(`· ${m}\n`),
});
const dir = join(opt('out', 'evals/results')!, report.startedAt.replace(/[:.]/g, '-'));
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2));
writeFileSync(join(dir, 'report.md'), toMarkdown(report));
console.log(toMarkdown(report).split('## Per task')[0]);
console.log(`Saved ${join(dir, 'report.md')}`);
