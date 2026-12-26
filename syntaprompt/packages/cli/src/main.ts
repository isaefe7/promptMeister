/**
 * `upm` command line. main() takes its I/O as an argument so tests run it in memory.
 * Exit codes: 0 ok, 1 invalid input / failed checks / failed run, 2 usage error, 130 cancelled.
 */
import { parseArgs, type ParseArgsConfig } from 'node:util';
import {
  anthropicChat,
  compile,
  listProfiles,
  openAICompatibleChat,
  parsePrompt,
  runWorkflow,
  WorkflowError,
  type ChatModel,
  type RunEvent,
} from '@syntaprompt/compiler';
import {
  check,
  fill,
  formatDiagnostic,
  PREAMBLE,
  serialize,
  type CompressionLevel,
  type Diagnostic,
  type Inputs,
} from '@syntaprompt/core';
import { formatAddress, parseAddress, pullRegistry, registryFromEnv, RegistryError, searchRegistry, COMMUNITY_URL } from '@syntaprompt/registry';

export interface IO {
  stdout(text: string): void;
  stderr(text: string): void;
  /** `-` reads standard input. */
  read(path: string): string;
  write(path: string, content: string): void;
  exists(path: string): boolean;
  /** Environment variables (API keys). Default: none. */
  env?: Record<string, string | undefined>;
  /** HTTP client for OpenAI-compatible servers and the registry (tests pass a fake). */
  fetch?: typeof fetch;
  /** Cancels `upm run` (Ctrl-C). */
  signal?: AbortSignal;
}

export const VERSION = '0.1.0';

const HELP = `upm ${VERSION} — Universal Prompt Module tools

Usage: upm <command> [options]

Commands:
  parse <prompt.txt|->        Turn a natural-language prompt into .upm
      -o, --out <file>          write here (default: stdout)
      --lang tr|en  --id <id>  --name <name>  --json
  validate <file.upm...>      Check files against the spec (--strict: warnings fail too, --json)
  compile <file>              Compile .upm (or a raw prompt) for a target model
      -t, --target <id>         claude, gpt, gemini, deepseek, … (default: generic; see "upm targets")
      -c, --compress <level>    light | balanced | aggressive
      --var k=v (repeatable)  --vars <file.json>     fill variables (otherwise {{placeholders}} stay)
      --step <id>               only this workflow step
      --format text|messages|json   (default: text)
      --reasoning               add the target's chain-of-thought trigger
      --no-lang-hint            no "Respond in <language>." line
  fill <file.upm>             Write variable values into a copy (sensitive variables are never written)
      --var k=v  --vars <file.json>  -o, --out <file>
  count <file>                Tokens per target and compression level
      --targets a,b,c (default: gpt,claude,generic)  --raw <file>  --json
  export <file.upm>           Write the upload-safe copy <name>.upm.md (-o to choose)
  run <file>                  Run a .upm module (workflows step by step) against a model
      --url <base url> --model <name>   OpenAI-compatible server (Ollama, vLLM, OpenAI…; key: $OPENAI_API_KEY)
      --anthropic [--model <name>]      Claude through @anthropic-ai/sdk (key: $ANTHROPIC_API_KEY)
      -t, --target <id>  -c, --compress <level>  --var k=v  --vars <file.json>
      --concurrency <n> (default 4)  --max-tokens <n>
      --json                    full result (every step) as JSON
      -q, --quiet               no progress on stderr
  search [words]              Search the Prompt Meister Community registry (approved prompts)
      --tag <tag>  --limit <n> (default 20)  --json
  pull <@author/prompt[@n]>   Download a Community prompt as .upm (latest or version n)
      -o, --out <file|->        default: <prompt>.upm  --force (overwrite)  --json (metadata)
  init [file.upm]             Create a starter file (--workflow, --name <name>, --force)
  targets                     List target profiles

Global: -h, --help  -v, --version`;

class UsageError extends Error {}

export async function main(argv: string[], io: IO): Promise<number> {
  const [command, ...rest] = argv;
  try {
    switch (command) {
      case undefined:
      case '-h':
      case '--help':
      case 'help':
        io.stdout(HELP + '\n');
        return command === undefined ? 2 : 0;
      case '-v':
      case '--version':
        io.stdout(VERSION + '\n');
        return 0;
      case 'parse':
        return cmdParse(rest, io);
      case 'validate':
        return cmdValidate(rest, io);
      case 'compile':
        return cmdCompile(rest, io);
      case 'fill':
      case 'render':
        return cmdFill(rest, io);
      case 'count':
        return await cmdCount(rest, io);
      case 'export':
        return cmdExport(rest, io);
      case 'run':
        return await cmdRun(rest, io);
      case 'search':
        return await cmdSearch(rest, io);
      case 'pull':
        return await cmdPull(rest, io);
      case 'init':
        return cmdInit(rest, io);
      case 'targets':
        return cmdTargets(io);
      default:
        throw new UsageError(`Unknown command "${command}". Run "upm --help".`);
    }
  } catch (err) {
    if (err instanceof UsageError || (err as { code?: string }).code?.startsWith('ERR_PARSE_ARGS')) {
      io.stderr(`upm: ${(err as Error).message}\n`);
      return 2;
    }
    io.stderr(`upm: ${(err as Error).message}\n`);
    return 1;
  }
}

// ---------- helpers ----------

function args<T extends NonNullable<ParseArgsConfig['options']>>(argv: string[], options: T, positionals = true) {
  return parseArgs({ args: argv, options, allowPositionals: positionals, strict: true });
}

function one(positionals: string[], what: string): string {
  if (positionals.length !== 1) throw new UsageError(`Expected one ${what}.`);
  return positionals[0]!;
}

const isUpm = (source: string) => source.replace(/^﻿/, '').startsWith('---');

function report(io: IO, diagnostics: Diagnostic[], file?: string): void {
  for (const d of diagnostics) io.stderr(formatDiagnostic(d, file) + '\n');
}

function inputs(io: IO, vars: string[] | undefined, varsFile: string | undefined): Inputs | undefined {
  if (!vars?.length && !varsFile) return undefined;
  const out: Inputs = varsFile ? (JSON.parse(io.read(varsFile)) as Inputs) : {};
  for (const pair of vars ?? []) {
    const eq = pair.indexOf('=');
    if (eq <= 0) throw new UsageError(`--var expects name=value, got "${pair}".`);
    out[pair.slice(0, eq)] = pair.slice(eq + 1);
  }
  return out;
}

const LEVELS = ['light', 'balanced', 'aggressive'];
function level(value: string | undefined): CompressionLevel {
  if (value === undefined) return 'none';
  if (!LEVELS.includes(value)) throw new UsageError(`--compress must be one of ${LEVELS.join(', ')}.`);
  return value as CompressionLevel;
}

/** A .upm document, or a raw prompt parsed on the fly. */
function loadModule(io: IO, path: string) {
  const source = io.read(path);
  if (isUpm(source)) {
    const r = check(source);
    if (!r.ok || !r.document) {
      report(io, r.diagnostics, path);
      throw new Error(`${path} is not a valid .upm file.`);
    }
    return { document: r.document, source };
  }
  const parsed = parsePrompt(source);
  return { document: parsed.document, source };
}

// ---------- commands ----------

function cmdParse(argv: string[], io: IO): number {
  const { values, positionals } = args(argv, {
    out: { type: 'string', short: 'o' },
    lang: { type: 'string' },
    id: { type: 'string' },
    name: { type: 'string' },
    json: { type: 'boolean' },
  });
  const file = one(positionals, 'input file (or - for stdin)');
  if (values.lang && values.lang !== 'tr' && values.lang !== 'en') throw new UsageError('--lang must be tr or en.');
  const r = parsePrompt(io.read(file), {
    ...(values.lang ? { lang: values.lang as 'tr' | 'en' } : {}),
    ...(values.id ? { id: values.id } : {}),
    ...(values.name ? { name: values.name } : {}),
  });
  if (values.json) {
    io.stdout(JSON.stringify({ confidence: r.confidence, goalSource: r.goalSource, lang: r.lang, diagnostics: r.diagnostics, upm: r.upm }, null, 2) + '\n');
  } else if (values.out) {
    io.write(values.out, r.upm);
  } else {
    io.stdout(r.upm);
  }
  io.stderr(`confidence ${r.confidence} (goal: ${r.goalSource}, language: ${r.lang})${values.out ? ` → ${values.out}` : ''}\n`);
  report(io, r.diagnostics);
  return r.diagnostics.some((d) => d.severity === 'error') ? 1 : 0;
}

function cmdValidate(argv: string[], io: IO): number {
  const { values, positionals } = args(argv, { strict: { type: 'boolean' }, json: { type: 'boolean' } });
  if (positionals.length === 0) throw new UsageError('Expected at least one .upm file.');
  let failed = 0;
  const results: { file: string; ok: boolean; diagnostics: Diagnostic[] }[] = [];
  for (const file of positionals) {
    const r = check(io.read(file));
    const ok = r.ok && !(values.strict && r.diagnostics.length > 0);
    if (!ok) failed++;
    results.push({ file, ok, diagnostics: r.diagnostics });
    if (!values.json) {
      report(io, r.diagnostics, file);
      io.stdout(`${ok ? 'ok  ' : 'FAIL'} ${file}\n`);
    }
  }
  if (values.json) io.stdout(JSON.stringify(results, null, 2) + '\n');
  return failed > 0 ? 1 : 0;
}

function cmdCompile(argv: string[], io: IO): number {
  const { values, positionals } = args(argv, {
    target: { type: 'string', short: 't', default: 'generic' },
    compress: { type: 'string', short: 'c' },
    var: { type: 'string', multiple: true },
    vars: { type: 'string' },
    step: { type: 'string' },
    format: { type: 'string', default: 'text' },
    reasoning: { type: 'boolean' },
    'no-lang-hint': { type: 'boolean' },
  });
  const { document } = loadModule(io, one(positionals, 'input file'));
  const given = inputs(io, values.var, values.vars);
  const c = compile(document, values.target!, {
    compression: level(values.compress),
    ...(given ? { inputs: given } : {}),
    ...(values.reasoning ? { reasoning: true } : {}),
    ...(values['no-lang-hint'] ? { languageHint: false } : {}),
  });
  for (const w of c.warnings) io.stderr(`warning: ${w}\n`);
  report(io, c.diagnostics);
  if (c.diagnostics.some((d) => d.severity === 'error')) return 1;

  let messages = c.messages;
  let text = c.text;
  if (values.step) {
    const step = c.steps.find((s) => s.id === values.step);
    if (!step) throw new UsageError(`No step "${values.step}". Steps: ${c.steps.map((s) => s.id).join(', ')}.`);
    messages = step.messages;
    text = step.text;
  }
  switch (values.format) {
    case 'text':
      io.stdout(text.endsWith('\n') ? text : text + '\n');
      break;
    case 'messages':
      io.stdout(JSON.stringify(messages, null, 2) + '\n');
      break;
    case 'json':
      io.stdout(JSON.stringify({ target: c.target, messages, steps: c.steps, warnings: c.warnings }, null, 2) + '\n');
      break;
    default:
      throw new UsageError('--format must be text, messages or json.');
  }
  return 0;
}

function positiveInt(value: string | undefined, name: string): number | undefined {
  if (value === undefined) return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new UsageError(`${name} must be a positive integer.`);
  return n;
}

function chatModel(io: IO, values: { url?: string; model?: string; anthropic?: boolean }): ChatModel {
  if (values.anthropic) {
    if (values.url) throw new UsageError('Give either --url or --anthropic, not both.');
    return anthropicChat(values.model ? { model: values.model } : {});
  }
  if (!values.url) throw new UsageError('Give --url <openai-compatible base url> --model <name>, or --anthropic.');
  if (!values.model) throw new UsageError('--url needs --model <name>.');
  const key = io.env?.OPENAI_API_KEY;
  return openAICompatibleChat({ baseUrl: values.url, model: values.model, ...(key ? { apiKey: key } : {}), ...(io.fetch ? { fetch: io.fetch } : {}) });
}

function progress(io: IO): (e: RunEvent) => void {
  const started = Date.now();
  const at = () => `${((Date.now() - started) / 1000).toFixed(1)}s`;
  return (e) => {
    switch (e.type) {
      case 'step:start':
        io.stderr(`[${at()}] ▶ ${e.step}${e.round > 0 ? ` (round ${e.round + 1})` : ''}\n`);
        break;
      case 'step:done': {
        const extra = e.route ? ` → ${e.route}` : e.verdict ? ` → ${e.verdict.toUpperCase()}` : ` (${e.output.length} chars)`;
        io.stderr(`[${at()}] ✓ ${e.step}${extra}\n`);
        break;
      }
      case 'step:skip':
        io.stderr(`[${at()}] – ${e.step} skipped: ${e.reason}\n`);
        break;
      case 'step:revise':
        io.stderr(`[${at()}] ↺ ${e.critic} sends ${e.step} back (revision ${e.round})\n`);
        break;
      case 'warning':
        io.stderr(`warning: ${e.message}\n`);
        break;
    }
  };
}

async function cmdRun(argv: string[], io: IO): Promise<number> {
  const { values, positionals } = args(argv, {
    url: { type: 'string' },
    model: { type: 'string' },
    anthropic: { type: 'boolean' },
    target: { type: 'string', short: 't', default: 'generic' },
    compress: { type: 'string', short: 'c' },
    var: { type: 'string', multiple: true },
    vars: { type: 'string' },
    concurrency: { type: 'string' },
    'max-tokens': { type: 'string' },
    json: { type: 'boolean' },
    quiet: { type: 'boolean', short: 'q' },
  });
  const file = one(positionals, 'input file');
  const model = chatModel(io, values);
  const concurrency = positiveInt(values.concurrency, '--concurrency');
  const maxTokens = positiveInt(values['max-tokens'], '--max-tokens');
  const { document } = loadModule(io, file);
  try {
    const r = await runWorkflow(document, {
      model,
      target: values.target!,
      compression: level(values.compress),
      inputs: inputs(io, values.var, values.vars) ?? {},
      ...(concurrency ? { concurrency } : {}),
      ...(maxTokens ? { maxTokens } : {}),
      ...(io.signal ? { signal: io.signal } : {}),
      ...(values.quiet ? {} : { onEvent: progress(io) }),
    });
    if (values.json) io.stdout(JSON.stringify(r, null, 2) + '\n');
    else io.stdout(r.output.endsWith('\n') ? r.output : r.output + '\n');
    if (!values.quiet) io.stderr(`done: ${r.calls} model call(s), final step "${r.finalStep}"\n`);
    return 0;
  } catch (err) {
    if (io.signal?.aborted) {
      io.stderr('upm: cancelled\n');
      return 130;
    }
    if (err instanceof WorkflowError) {
      report(io, err.diagnostics, file);
      io.stderr(`upm: ${err.step ? `step "${err.step}": ` : ''}${err.message}\n`);
      if (values.json && err.partial.length) io.stdout(JSON.stringify({ error: err.message, step: err.step, steps: err.partial }, null, 2) + '\n');
      return 1;
    }
    throw err;
  }
}

function cmdFill(argv: string[], io: IO): number {
  const { values, positionals } = args(argv, {
    var: { type: 'string', multiple: true },
    vars: { type: 'string' },
    out: { type: 'string', short: 'o' },
  });
  const file = one(positionals, '.upm file');
  const source = io.read(file);
  if (!isUpm(source)) throw new UsageError(`${file} is not a .upm file (run "upm parse" first).`);
  const r = check(source);
  if (!r.ok || !r.document) {
    report(io, r.diagnostics, file);
    return 1;
  }
  const given = inputs(io, values.var, values.vars);
  if (!given) throw new UsageError('Give values with --var name=value or --vars file.json.');
  const filled = fill(r.document, given);
  for (const d of filled.diagnostics) io.stderr(formatDiagnostic(d, file) + '\n');
  if (filled.diagnostics.some((d) => d.severity === 'error')) return 1;
  const out = serialize(filled.document);
  if (values.out) io.write(values.out, out);
  else io.stdout(out);
  return 0;
}

async function cmdCount(argv: string[], io: IO): Promise<number> {
  const { values, positionals } = args(argv, {
    targets: { type: 'string', default: 'gpt,claude,generic' },
    raw: { type: 'string' },
    json: { type: 'boolean' },
  });
  const file = one(positionals, 'input file');
  const { document, source } = loadModule(io, file);
  const raw = values.raw ? io.read(values.raw) : isUpm(source) ? undefined : source;
  // The tokenizer data is large: load it only for this command.
  const { tokenReport } = await import('@syntaprompt/compiler/tokens');
  const { toIR } = await import('@syntaprompt/core');
  const r = tokenReport(toIR(document), { targets: values.targets!.split(','), ...(raw !== undefined ? { raw } : {}) });
  if (values.json) {
    io.stdout(JSON.stringify(r, null, 2) + '\n');
    return 0;
  }
  const lines = [`${'target'.padEnd(18)} ${'none'.padStart(6)} ${'light'.padStart(6)} ${'balanced'.padStart(9)} ${'aggr.'.padStart(6)}${raw !== undefined ? '   saved vs raw (none → aggr.)' : ''}`];
  if (r.raw) lines.unshift(`raw prompt: ${r.raw.tokens} tokens (o200k)`);
  for (const t of r.targets) {
    const b = t.byLevel;
    const saved = t.savedVsRaw ? `   ${t.savedVsRaw.none}% → ${t.savedVsRaw.aggressive}%` : '';
    lines.push(`${(t.target + (t.exact ? '' : ' ~')).padEnd(18)} ${String(b.none).padStart(6)} ${String(b.light).padStart(6)} ${String(b.balanced).padStart(9)} ${String(b.aggressive).padStart(6)}${saved}`);
  }
  lines.push('~ estimated (only GPT tokenizers are public)');
  io.stdout(lines.join('\n') + '\n');
  return 0;
}

function cmdExport(argv: string[], io: IO): number {
  const { values, positionals } = args(argv, { out: { type: 'string', short: 'o' } });
  const file = one(positionals, '.upm file');
  const source = io.read(file);
  const r = check(source);
  if (!r.ok) {
    report(io, r.diagnostics, file);
    return 1;
  }
  const out = values.out ?? (file === '-' ? 'prompt.upm.md' : file.replace(/\.upm$/i, '') + '.upm.md');
  io.write(out, source); // byte-identical copy (SPEC §1)
  io.stderr(`→ ${out}\n`);
  return 0;
}

async function cmdSearch(argv: string[], io: IO): Promise<number> {
  const { values, positionals } = args(argv, { tag: { type: 'string' }, limit: { type: 'string' }, json: { type: 'boolean' } });
  const limit = positiveInt(values.limit, '--limit') ?? 20;
  const items = await searchRegistry(registryFromEnv(io.env ?? {}), { query: positionals.join(' '), ...(values.tag ? { tag: values.tag } : {}), limit }, io.fetch ?? fetch);
  if (values.json) {
    io.stdout(JSON.stringify(items, null, 2) + '\n');
    return 0;
  }
  if (items.length === 0) {
    io.stderr(`No approved prompts found. Browse ${COMMUNITY_URL}\n`);
    return 0;
  }
  const width = Math.min(48, Math.max(...items.map((i) => i.address.length)));
  for (const i of items) {
    io.stdout(`${i.address.padEnd(width)}  v${String(i.version).padEnd(3)} ${i.title}${i.tags.length ? `  [${i.tags.join(', ')}]` : ''}\n`);
  }
  io.stderr(`Download one with: upm pull ${items[0]!.address}\n`);
  return 0;
}

async function cmdPull(argv: string[], io: IO): Promise<number> {
  const { values, positionals } = args(argv, { out: { type: 'string', short: 'o' }, force: { type: 'boolean' }, json: { type: 'boolean' } });
  const raw = one(positionals, '@author/prompt address');
  let address;
  try {
    address = parseAddress(raw);
  } catch (err) {
    throw new UsageError((err as Error).message);
  }
  const out = values.out ?? `${address.slug}.upm`;
  if (out !== '-' && io.exists(out) && !values.force) throw new UsageError(`${out} exists (use --force to overwrite, or -o <file>).`);
  let pulled;
  try {
    pulled = await pullRegistry(registryFromEnv(io.env ?? {}), address, io.fetch ?? fetch);
  } catch (err) {
    if (err instanceof RegistryError && err.code === 'not_found') {
      io.stderr(`upm: ${err.message}\n`);
      return 1;
    }
    throw err;
  }
  const { prompt, upm } = pulled;
  if (out === '-') io.stdout(upm);
  else io.write(out, upm);
  if (values.json) {
    const { draft: _draft, ...meta } = prompt;
    io.stderr(JSON.stringify({ ...meta, file: out === '-' ? null : out }, null, 2) + '\n');
  } else {
    const latest = prompt.version === prompt.latest ? 'latest' : `latest is v${prompt.latest}`;
    io.stderr(`${formatAddress({ author: prompt.author, slug: prompt.slug, version: prompt.version })} (${latest})${out === '-' ? '' : ` → ${out}`}\n`);
  }
  return 0;
}

function cmdInit(argv: string[], io: IO): number {
  const { values, positionals } = args(argv, { workflow: { type: 'boolean' }, name: { type: 'string' }, force: { type: 'boolean' } });
  const file = positionals[0] ?? 'prompt.upm';
  if (io.exists(file) && !values.force) throw new UsageError(`${file} exists (use --force to overwrite).`);
  const name = values.name ?? 'My prompt';
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'my-prompt';
  const body = values.workflow
    ? `steps:
  - id: draft
  - id: review
    needs: [draft]
    role: critic
  - id: final
    needs: [draft, review]
    final: true
---

## @role
Describe who the model should be.

# @step draft

## @goal
Write a first draft about {{topic}}.

# @step review

## @goal
List the weaknesses of the draft.

## @context
{{steps.draft.output}}

# @step final

## @goal
Rewrite the draft, fixing every point of the review.

## @context
{{steps.draft.output}}

{{steps.review.output}}
`
    : `---

## @role
Describe who the model should be.

## @goal
Say what the model must do with {{topic}}.

## @context
Background the model needs.

## @constraints
- MUST: A hard rule.
- SHOULD: A preference.

## @output
How the answer must look.
`;
  const front = `---\n${PREAMBLE}\nupm: "0.1"\nid: ${id}\nname: ${JSON.stringify(name)}\nversion: 0.1.0\nvariables:\n  topic:\n    type: string\n    description: What the prompt is about\n`;
  const text = front + body;
  const r = check(text);
  if (!r.ok) throw new Error('internal: starter template is invalid');
  io.write(file, text);
  io.stderr(`created ${file}\n`);
  return 0;
}

function cmdTargets(io: IO): number {
  for (const p of listProfiles()) io.stdout(`${p.id.padEnd(18)} ${p.style.padEnd(8)} ${p.name}\n`);
  return 0;
}
