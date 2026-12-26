# @syntaprompt/registry

Read-only client for the Prompt Meister Community registry. Approved Community prompts have an address,
`@author/slug`, and numbered versions (`@author/slug@2`). This package searches them and turns one into a `.upm`
module. No sign-in: only approved prompts are readable. Publishing stays on the website (Lab → "Toplulukta paylaş").

```ts
import { PROMPT_MEISTER, pullRegistry, searchRegistry } from '@syntaprompt/registry';

const hits = await searchRegistry(PROMPT_MEISTER, { query: 'özet', tag: 'ozet' });
const { upm } = await pullRegistry(PROMPT_MEISTER, '@ayse/haftalik-rapor-ozeti@2');
```

- The CLI uses it for `upm search` and `upm pull`, the MCP server for `registry_search` and `registry_pull`, the
  extension for the Community list.
- Another Supabase project with the same functions: `SYNTAPROMPT_REGISTRY_URL` and `SYNTAPROMPT_REGISTRY_KEY`
  (`registryFromEnv()`).
- A pulled module has `id` = slug, `version` = `<n>.0.0`, `authors: ["@author"]`, the registry tags and
  `x-source: "@author/slug@n"`. Lab drafts become modules the same way as on the website (`draftToModule`).
- The key in `PROMPT_MEISTER` is Supabase's publishable key: public by design, Row Level Security decides what it can
  read.
