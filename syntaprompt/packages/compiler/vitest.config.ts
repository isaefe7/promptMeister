import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Test against core sources so no build step is needed.
export default defineConfig({
  resolve: { alias: { '@syntaprompt/core': fileURLToPath(new URL('../core/src/index.ts', import.meta.url)) } },
});
