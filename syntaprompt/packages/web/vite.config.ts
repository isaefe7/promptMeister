import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const src = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Sources, not dist: the app builds without building the libraries first and tree-shakes them.
// Production pages may not connect anywhere: the "nothing leaves this browser" promise is enforced, not just stated.
// (Dev mode needs a websocket for hot reload, so the policy is added at build time only.)
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; " +
  "object-src 'none'; base-uri 'none'; form-action 'none'";

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'csp',
      apply: 'build',
      transformIndexHtml: (html) => html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
    },
  ],
  resolve: {
    alias: [
      { find: '@syntaprompt/compiler/tokens', replacement: src('../compiler/src/tokens.ts') },
      { find: '@syntaprompt/compiler', replacement: src('../compiler/src/index.ts') },
      { find: '@syntaprompt/core', replacement: src('../core/src/index.ts') },
    ],
  },
  build: {
    target: 'es2022',
    // The o200k tokenizer chunk is ~2 MB by design (loaded on demand).
    chunkSizeWarningLimit: 2200,
    // The Claude SDK is an optional peer of the compiler (LLM parser); the web app never loads it.
    rolldownOptions: { external: ['@anthropic-ai/sdk'] },
  },
  test: { environment: 'node' },
});
