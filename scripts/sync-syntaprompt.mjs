/**
 * Copies the SyntaPrompt prompt compiler (https://github.com/isaefe7/SyntaPrompt) into src/lib/syntaprompt/.
 * Only the browser-safe parts are copied: the .upm format (core) and the parser, transpiler, compression and
 * token counting (compiler). The LLM clients, workflow runner and entropy service client are left out:
 * the Prompt Laboratuvarı makes no model calls.
 *
 * Usage: node scripts/sync-syntaprompt.mjs [path to a SyntaPrompt checkout]   (default ../SyntaPrompt)
 * Do not edit the copied files by hand; change SyntaPrompt and sync again.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(process.argv[2] ?? join(root, '..', 'SyntaPrompt'));
const target = join(root, 'src/lib/syntaprompt');

if (!existsSync(join(source, 'packages/core/src')) || !existsSync(join(source, 'packages/compiler/src'))) {
  console.error(`Not a SyntaPrompt checkout: ${source}`);
  process.exit(1);
}

/** compiler/src entries that are not copied (network, model calls, Node-only). */
const COMPILER_SKIP = new Set(['index.ts', 'llm', 'models.ts', 'run.ts', 'entropy.ts']);
const HEADER = '// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.\n';

function copyTree(from, to, skip = new Set()) {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    if (skip.has(name) || name.endsWith('.test.ts')) continue;
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) copyTree(src, dst);
    else if (name.endsWith('.ts')) {
      let code = readFileSync(src, 'utf8');
      // The compiler imports the core package by name; here it is a sibling folder.
      const toCore = relative(dirname(dst), join(target, 'core/index.js')).replaceAll('\\', '/');
      code = code.replaceAll("'@syntaprompt/core'", `'${toCore.startsWith('.') ? toCore : `./${toCore}`}'`);
      writeFileSync(dst, HEADER + code);
    }
  }
}

rmSync(target, { recursive: true, force: true });
copyTree(join(source, 'packages/core/src'), join(target, 'core'));
copyTree(join(source, 'packages/compiler/src'), join(target, 'compiler'), COMPILER_SKIP);

writeFileSync(
  join(target, 'compiler/index.ts'),
  `${HEADER}// Browser entry: the parts of @syntaprompt/compiler that the Prompt Laboratuvarı uses (token counting lives in ./tokens).
export { parsePrompt, PARSER_ID, type ParseOptions, type ParseReport, type UnitReport, type GoalSource, type Lang } from './parser.js';
export { compile, type CompileOptions, type CompiledPrompt, type CompiledStep, type CompiledMessage } from './transpile.js';
export { getProfile, listProfiles, registerProfile } from './targets/registry.js';
export type { TargetProfile, Part } from './targets/types.js';
export { compress, compressText, type CompressionReport, type Level } from './compress.js';
export { estimateTokens, recommendLevel } from './estimate.js';
`,
);

let commit = 'unknown';
try {
  commit = execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
} catch {
  // not a git checkout
}
writeFileSync(
  join(target, 'SOURCE.md'),
  `# SyntaPrompt (copied)\n\nSource: https://github.com/isaefe7/SyntaPrompt, commit \`${commit}\`.\n` +
    'Update with `node scripts/sync-syntaprompt.mjs <path to SyntaPrompt>`; do not edit these files by hand.\n',
);
console.log(`Synced SyntaPrompt ${commit.slice(0, 7)} into ${relative(root, target)}`);
