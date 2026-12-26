#!/usr/bin/env node
/**
 * syntaprompt-mcp [dir...] [--target <id>] [--compress <level>] [--no-watch] [--no-registry]
 * Serves the .upm files under the given directories over stdio.
 */
import { parseArgs } from 'node:util';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer, VERSION } from './server.js';

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {
    target: { type: 'string', short: 't' },
    compress: { type: 'string', short: 'c' },
    'no-watch': { type: 'boolean' },
    'no-registry': { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
    version: { type: 'boolean', short: 'v' },
  },
});

if (values.help) {
  process.stderr.write(`syntaprompt-mcp ${VERSION}
Usage: syntaprompt-mcp [dir...] [--target claude|gpt|…] [--compress light|balanced|aggressive] [--no-watch] [--no-registry]
Serves every .upm file under the directories (default: current directory) as an MCP prompt over stdio.
registry_search / registry_pull read approved Prompt Meister Community prompts; --no-registry turns them off.\n`);
  process.exit(0);
}
if (values.version) {
  process.stderr.write(VERSION + '\n');
  process.exit(0);
}
const levels = ['none', 'light', 'balanced', 'aggressive'];
if (values.compress && !levels.includes(values.compress)) {
  process.stderr.write(`--compress must be one of ${levels.join(', ')}\n`);
  process.exit(2);
}

try {
  const app = createServer({
    roots: positionals,
    ...(values.target ? { target: values.target } : {}),
    ...(values.compress ? { compression: values.compress as 'light' } : {}),
    watch: !values['no-watch'],
    ...(values['no-registry'] ? { registry: false as const } : {}),
  });
  await app.server.connect(new StdioServerTransport());
  const stop = () => void app.close().finally(() => process.exit(0));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
} catch (err) {
  process.stderr.write(`syntaprompt-mcp: ${(err as Error).message}\n`);
  process.exit(1);
}
