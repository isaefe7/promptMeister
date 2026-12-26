import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const src = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  resolve: {
    alias: [
      { find: '@syntaprompt/compiler/tokens', replacement: src('../compiler/src/tokens.ts') },
      { find: '@syntaprompt/compiler', replacement: src('../compiler/src/index.ts') },
      { find: '@syntaprompt/core', replacement: src('../core/src/index.ts') },
      { find: '@syntaprompt/registry', replacement: src('../registry/src/index.ts') },
    ],
  },
});
