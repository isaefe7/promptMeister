/**
 * SyntaPrompt MCP server (roadmap stage 12).
 * Prompts: every valid .upm under the served directories, its variables as arguments, compiled for the target model.
 * Tools: upm_list, upm_parse, upm_compile, upm_validate, upm_count; registry_search and registry_pull read the
 * Prompt Meister Community registry (approved prompts, no sign-in).
 */
import { existsSync, watch, readFileSync, writeFileSync, type FSWatcher } from 'node:fs';
import { join, resolve } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { compile, listProfiles, parsePrompt } from '@syntaprompt/compiler';
import { countTokens } from '@syntaprompt/compiler/tokens';
import { check, formatDiagnostic, type CompressionLevel, type UpmDocument } from '@syntaprompt/core';
import { formatAddress, pullRegistry, registryFromEnv, searchRegistry, type RegistryConfig } from '@syntaprompt/registry';
import { displayPath, loadLibrary, resolveInside, type Library } from './library.js';

export const VERSION = '0.1.0';
const LEVELS = ['none', 'light', 'balanced', 'aggressive'] as const;

export interface ServerOptions {
  /** Directories whose .upm files are served (default: the current directory). */
  roots?: string[];
  /** Target profile prompts are compiled for (default: generic). */
  target?: string;
  compression?: CompressionLevel;
  /** Reload prompts when files change (default true). */
  watch?: boolean;
  /** Diagnostics sink; stdout belongs to the protocol, so the default is stderr. */
  log?: (line: string) => void;
  /** Community registry to search and pull from (default: Prompt Meister, or $SYNTAPROMPT_REGISTRY_URL/_KEY); false = no registry tools. */
  registry?: RegistryConfig | false;
  /** HTTP client for the registry (tests pass a fake). */
  fetch?: typeof fetch;
}

export interface SyntaPromptServer {
  server: McpServer;
  /** Re-reads the directories; returns true when the prompt list changed. */
  reload(): boolean;
  library(): Library;
  close(): Promise<void>;
}

const text = (t: string, isError = false): CallToolResult => ({ content: [{ type: 'text', text: t }], ...(isError ? { isError } : {}) });

export function createServer(options: ServerOptions = {}): SyntaPromptServer {
  const roots = options.roots?.length ? options.roots : [process.cwd()];
  const target = options.target ?? 'generic';
  const compression = options.compression ?? 'none';
  const log = options.log ?? ((line: string) => process.stderr.write(line + '\n'));
  if (!listProfiles().some((p) => p.id === target)) throw new Error(`Unknown target "${target}". Targets: ${listProfiles().map((p) => p.id).join(', ')}.`);

  const server = new McpServer(
    { name: 'syntaprompt', version: VERSION },
    {
      instructions:
        'Prompts here are .upm (Universal Prompt Module) files from the user\'s directories, compiled for the target model. ' +
        'Use upm_parse to turn a natural-language prompt into .upm, upm_compile to compile one for a model, upm_validate to check a file. ' +
        'registry_search finds approved Community prompts on Prompt Meister by words or tag; registry_pull gets one by its @author/slug address.',
    },
  );
  // McpServer installs the prompts/list and prompts/get handlers on the first registerPrompt(). The directory may be
  // empty at start and gain files later, so install them now with a placeholder that is removed at once.
  server.registerPrompt('__syntaprompt_init__', { description: '' }, () => ({ messages: [] })).remove();

  let lib: Library = { entries: [], problems: [] };
  let signature = '';
  const registered = new Map<string, { remove(): void }>();

  const describe = (doc: UpmDocument, path: string) =>
    [doc.meta.description ?? doc.meta.name, doc.meta.steps?.length ? `Workflow, ${doc.meta.steps.length} steps.` : '', `File: ${displayPath(roots, path)}`]
      .filter(Boolean)
      .join(' ');

  const reload = (): boolean => {
    const next = loadLibrary(roots);
    const sig = JSON.stringify([next.entries.map((e) => [e.name, e.path, JSON.stringify(e.document)]), next.problems.map((p) => p.path)]);
    if (sig === signature) return false;
    signature = sig;
    lib = next;
    for (const p of lib.problems) {
      for (const d of p.diagnostics.filter((x) => x.severity === 'error')) log(formatDiagnostic(d, displayPath(roots, p.path)));
    }
    for (const r of registered.values()) r.remove();
    registered.clear();
    for (const entry of lib.entries) {
      const doc = entry.document;
      const args: Record<string, z.ZodOptional<z.ZodString> | z.ZodString> = {};
      for (const [name, def] of Object.entries(doc.meta.variables ?? {})) {
        const optional = def.default !== undefined || def.required === false;
        const hint = [def.description, def.type === 'enum' && def.enum ? `One of: ${def.enum.join(', ')}.` : '', def.default !== undefined ? `Default: ${String(def.default)}.` : '']
          .filter(Boolean)
          .join(' ');
        const s = hint ? z.string().describe(hint) : z.string();
        args[name] = optional ? s.optional() : s;
      }
      registered.set(
        entry.name,
        server.registerPrompt(entry.name, { title: doc.meta.name, description: describe(doc, entry.path), argsSchema: args }, (values) => {
          const inputs = Object.fromEntries(Object.entries(values as Record<string, string | undefined>).filter(([, v]) => v !== undefined && v !== ''));
          const c = compile(doc, target, { inputs, compression });
          const errors = c.diagnostics.filter((d) => d.severity === 'error');
          if (errors.length) throw new Error(errors.map((d) => d.message).join(' '));
          return {
            description: `${doc.meta.name} (${c.target})`,
            messages: [{ role: 'user', content: { type: 'text', text: c.text } }],
          };
        }),
      );
    }
    log(`syntaprompt: ${lib.entries.length} prompt(s), ${lib.problems.length} invalid file(s) in ${roots.join(', ')}`);
    return true;
  };

  /** Source text from `source` or a served `path`. */
  const sourceOf = (a: { source?: string | undefined; path?: string | undefined }): string => {
    if (a.source !== undefined && a.path !== undefined) throw new Error('Give either source or path, not both.');
    if (a.source !== undefined) return a.source;
    if (a.path !== undefined) return readFileSync(resolveInside(roots, a.path), 'utf8');
    throw new Error('Give source (file text or a raw prompt) or path (a file in the served directories).');
  };
  const isUpm = (s: string) => s.replace(/^﻿/, '').trimStart().startsWith('---');
  /** A .upm module, or a raw prompt parsed on the fly. */
  const moduleOf = (source: string): { document: UpmDocument; note?: string } => {
    if (!isUpm(source)) {
      const p = parsePrompt(source);
      return { document: p.document, note: `Parsed from natural language (confidence ${p.confidence}).` };
    }
    const r = check(source);
    if (!r.ok || !r.document) throw new Error(r.diagnostics.filter((d) => d.severity === 'error').map((d) => formatDiagnostic(d)).join('\n'));
    return { document: r.document };
  };
  const guard = (fn: () => CallToolResult): CallToolResult => {
    try {
      return fn();
    } catch (err) {
      return text((err as Error).message, true);
    }
  };
  const fileArgs = {
    source: z.string().optional().describe('.upm file text, or a natural-language prompt'),
    path: z.string().optional().describe('Path of a .upm file inside the served directories'),
  };
  const targetIds = listProfiles().map((p) => p.id) as [string, ...string[]];

  server.registerTool(
    'upm_list',
    { title: 'List prompt modules', description: 'Lists the .upm prompt modules this server serves, with their variables.', inputSchema: {}, annotations: { readOnlyHint: true } },
    () => {
      const lines = lib.entries.map((e) => {
        const vars = Object.keys(e.document.meta.variables ?? {});
        return `- ${e.name}: ${e.document.meta.name} (${displayPath(roots, e.path)})${vars.length ? ` — variables: ${vars.join(', ')}` : ''}${
          e.document.meta.steps?.length ? ` — ${e.document.meta.steps.length} steps` : ''
        }`;
      });
      const bad = lib.problems.map((p) => `- ${displayPath(roots, p.path)}: invalid (${p.diagnostics.filter((d) => d.severity === 'error').length} error(s))`);
      return text([lines.length ? lines.join('\n') : 'No .upm files found.', ...(bad.length ? ['Invalid files:', ...bad] : [])].join('\n'));
    },
  );

  server.registerTool(
    'upm_parse',
    {
      title: 'Natural language to .upm',
      description: 'Turns a natural-language prompt into a structured .upm module (role, goal, context, constraints, examples, output format, variables).',
      inputSchema: {
        text: z.string().describe('The prompt in natural language'),
        lang: z.enum(['tr', 'en']).optional().describe('Language; detected when omitted'),
        id: z.string().optional().describe('Module id (kebab-case)'),
      },
      annotations: { readOnlyHint: true },
    },
    ({ text: raw, lang, id }) =>
      guard(() => {
        const r = parsePrompt(raw, { ...(lang ? { lang } : {}), ...(id ? { id } : {}) });
        const diag = r.diagnostics.map((d) => formatDiagnostic(d)).join('\n');
        return text(`${r.upm}\n<!-- confidence ${r.confidence}, goal from ${r.goalSource}${diag ? `\n${diag}` : ''} -->`);
      }),
  );

  server.registerTool(
    'upm_compile',
    {
      title: 'Compile for a model',
      description: 'Compiles a .upm module (or a raw prompt) into the prompt layout a target model reads best.',
      inputSchema: {
        ...fileArgs,
        target: z.enum(targetIds).optional().describe(`Target model profile (default ${target})`),
        compression: z.enum(LEVELS).optional(),
        variables: z.record(z.string(), z.string()).optional().describe('Variable values; omitted ones stay as {{placeholders}}'),
        step: z.string().optional().describe('Only this workflow step'),
        format: z.enum(['text', 'messages']).optional().describe('text (default) or system/user messages as JSON'),
      },
      annotations: { readOnlyHint: true },
    },
    (a) =>
      guard(() => {
        const { document, note } = moduleOf(sourceOf(a));
        const c = compile(document, a.target ?? target, {
          compression: a.compression ?? compression,
          ...(a.variables && Object.keys(a.variables).length ? { inputs: a.variables } : {}),
        });
        const errors = c.diagnostics.filter((d) => d.severity === 'error');
        if (errors.length) return text(errors.map((d) => formatDiagnostic(d)).join('\n'), true);
        let messages = c.messages;
        let body = c.text;
        if (a.step) {
          const s = c.steps.find((x) => x.id === a.step);
          if (!s) return text(`No step "${a.step}". Steps: ${c.steps.map((x) => x.id).join(', ')}.`, true);
          messages = s.messages;
          body = s.text;
        }
        const out = a.format === 'messages' ? JSON.stringify(messages, null, 2) : body;
        const notes = [note, ...c.warnings].filter(Boolean);
        return { content: [{ type: 'text', text: out }, ...(notes.length ? [{ type: 'text' as const, text: notes.join('\n') }] : [])] };
      }),
  );

  server.registerTool(
    'upm_validate',
    { title: 'Validate .upm', description: 'Checks a .upm file against the UPM spec and lists errors and warnings.', inputSchema: fileArgs, annotations: { readOnlyHint: true } },
    (a) =>
      guard(() => {
        const r = check(sourceOf(a));
        const lines = r.diagnostics.map((d) => formatDiagnostic(d));
        return text(`${r.ok ? 'valid' : 'invalid'}${lines.length ? `\n${lines.join('\n')}` : ''}`);
      }),
  );

  server.registerTool(
    'upm_count',
    {
      title: 'Count tokens',
      description: 'Counts the tokens of a compiled module per target and compression level (exact for OpenAI o200k, approximate for others).',
      inputSchema: { ...fileArgs, targets: z.array(z.enum(targetIds)).optional().describe('Default: gpt, claude, generic') },
      annotations: { readOnlyHint: true },
    },
    (a) =>
      guard(() => {
        const source = sourceOf(a);
        const { document } = moduleOf(source);
        const rows = (a.targets?.length ? a.targets : ['gpt', 'claude', 'generic']).map((t) => {
          const profile = listProfiles().find((p) => p.id === t)!;
          const counts = LEVELS.map((l) => countTokens(compile(document, profile, { compression: l }).text, profile.family));
          return `${t.padEnd(18)} ${counts.map((c) => String(c.tokens).padStart(7)).join(' ')}${counts[0]!.exact ? '' : '  (approx.)'}`;
        });
        const raw = isUpm(source) ? '' : `raw prompt         ${String(countTokens(source, 'gpt').tokens).padStart(7)}\n`;
        return text(`target             ${LEVELS.map((l) => l.padStart(7).slice(-7)).join(' ')}\n${raw}${rows.join('\n')}`);
      }),
  );

  const registry = options.registry === false ? undefined : (options.registry ?? registryFromEnv());
  const http = options.fetch ?? fetch;
  if (registry) {
    server.registerTool(
      'registry_search',
      {
        title: 'Search the Community registry',
        description:
          'Searches approved Community prompts on Prompt Meister (title, author, address and prompt text). Returns their @author/slug addresses for registry_pull.',
        inputSchema: {
          query: z.string().max(200).optional().describe('Words to search for; empty lists the newest prompts'),
          tag: z.string().max(30).optional().describe('Only prompts with this tag (e.g. kod, ozet, e-posta, egitim)'),
          limit: z.number().int().min(1).max(50).optional().describe('Default 20'),
        },
        annotations: { readOnlyHint: true, openWorldHint: true },
      },
      async (a) => {
        try {
          const items = await searchRegistry(registry, { query: a.query ?? '', ...(a.tag ? { tag: a.tag } : {}), limit: a.limit ?? 20 }, http);
          if (!items.length) return text('No approved prompts found.');
          return text(items.map((i) => `${i.address} (v${i.version}) — ${i.title}${i.tags.length ? ` [${i.tags.join(', ')}]` : ''}; written for ${i.target}`).join('\n'));
        } catch (err) {
          return text((err as Error).message, true);
        }
      },
    );

    server.registerTool(
      'registry_pull',
      {
        title: 'Get a Community prompt',
        description:
          'Gets an approved Community prompt by its address (@author/slug, or @author/slug@2 for version 2) as a .upm module, or compiled for a target model. ' +
          'With save: true it is also written as <slug>.upm into the first served directory, so it becomes one of this server\'s prompts.',
        inputSchema: {
          address: z.string().max(100).describe('@author/slug or @author/slug@<version>'),
          target: z.enum(targetIds).optional().describe('Compile for this model instead of returning the .upm text'),
          compression: z.enum(LEVELS).optional(),
          save: z.boolean().optional().describe('Write <slug>.upm into the first served directory'),
          overwrite: z.boolean().optional().describe('With save: replace an existing file'),
        },
        annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
      },
      async (a) => {
        try {
          const { prompt, upm } = await pullRegistry(registry, a.address, http);
          const where = formatAddress({ author: prompt.author, slug: prompt.slug, version: prompt.version });
          const notes = [`${where}: "${prompt.title}"${prompt.version === prompt.latest ? '' : ` (latest is v${prompt.latest})`}, written for ${prompt.target}.`];
          if (a.save) {
            const file = join(resolve(roots[0]!), `${prompt.slug}.upm`);
            if (existsSync(file) && !a.overwrite) return text(`${displayPath(roots, file)} exists; pass overwrite: true to replace it.`, true);
            writeFileSync(file, upm, 'utf8');
            reload();
            notes.push(`Saved as ${displayPath(roots, file)}; it is now served as a prompt.`);
          }
          const body = a.target ? compile(moduleOf(upm).document, a.target, { compression: a.compression ?? compression }).text : upm;
          return { content: [{ type: 'text', text: body }, { type: 'text', text: notes.join('\n') }] };
        } catch (err) {
          return text((err as Error).message, true);
        }
      },
    );
  }

  reload();

  const watchers: FSWatcher[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  if (options.watch !== false) {
    for (const root of roots) {
      try {
        const w = watch(root, { recursive: true }, (_event, file) => {
          if (file && !/\.upm(\.md)?$/.test(String(file))) return;
          clearTimeout(timer);
          timer = setTimeout(() => {
            try {
              reload();
            } catch (err) {
              log(`syntaprompt: reload failed: ${(err as Error).message}`);
            }
          }, 250);
        });
        w.on('error', (err) => log(`syntaprompt: watch failed for ${root}: ${err.message}`));
        watchers.push(w);
      } catch (err) {
        log(`syntaprompt: cannot watch ${root}: ${(err as Error).message}`);
      }
    }
  }

  return {
    server,
    reload,
    library: () => lib,
    async close() {
      clearTimeout(timer);
      for (const w of watchers) w.close();
      await server.close();
    },
  };
}
