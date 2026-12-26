# @syntaprompt/eval

Evaluation harness behind `evals/` and, later, the Diff Arena: runs tasks through a chat model in a `raw`
arm and `compiled` arms, scores outputs with deterministic checks, optionally runs a position-swapped
pairwise LLM judge, and writes JSON/Markdown reports with input-token counts.

```ts
import { loadTasks, runEval, toMarkdown, openAICompatibleChat } from '@syntaprompt/eval';
import { anthropicClient } from '@syntaprompt/compiler';

const report = await runEval(loadTasks('evals/tasks'), {
  model: openAICompatibleChat({ baseUrl: 'http://localhost:11434/v1', model: 'qwen2.5:7b' }),
  judge: anthropicClient(),            // optional
  arms: ['raw', 'compiled', 'compiled+balanced'],
  repeats: 3,
});
console.log(toMarkdown(report));
```

CLI: `syntaprompt-eval --help` style flags are documented in `evals/README.md`.
