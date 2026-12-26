# @syntaprompt/web

Browser app for SyntaPrompt: type a prompt, see which part of it became role, task, context, constraint or output
format, pick a target model and compression level, then copy or download the result.

```bash
pnpm dev      # http://localhost:5173
pnpm build    # static site in dist/ (relative paths: host it anywhere)
pnpm test
```

- Everything runs in the page. The production build carries a Content-Security-Policy with `connect-src 'none'`,
  so the page cannot send anything anywhere.
- Variable values are kept per module in IndexedDB (`syntaprompt-vault`). Sensitive variables are stored only when
  "Hassas değerleri de kasada sakla" is ticked. "Kasayı boşalt" deletes everything.
- Token counts: exact for OpenAI's o200k tokenizer, approximate for other families. The tokenizer (~2 MB) loads on demand.
- Prices are typed in by the user; none are shipped, because they change too often.
