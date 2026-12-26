# Evals: does compiling a prompt help?

Each task in `tasks/` is a messy, human-written prompt plus deterministic checks on the answer
(word limits, forbidden content, required parts, JSON schema, language, label). The harness
(`packages/eval`) sends every task to a model in several **arms** and compares them:

| Arm | What the model receives |
|---|---|
| `raw` | the prompt as written |
| `compiled` | `parsePrompt` → `compile(target)` (structured sections, system/user split) |
| `compiled+light` / `+balanced` / `+aggressive` | the same, after rule-based compression |

Optionally a **pairwise LLM judge** compares each compiled answer with the raw one twice, with the order
swapped; a side wins only if it wins both orderings (position bias becomes a tie).

## Run

```bash
pnpm install && pnpm build
# any OpenAI-compatible server (OpenAI, Ollama, vLLM, LM Studio…)
node packages/eval/dist/cli.js --url http://localhost:11434/v1 --model qwen2.5:7b \
  --arms raw,compiled,compiled+balanced --repeats 3
# Claude (needs @anthropic-ai/sdk; credentials: `ant auth login` or ANTHROPIC_API_KEY), with a Claude judge
node packages/eval/dist/cli.js --anthropic --judge-anthropic --target claude
```

Options: `--target <profile>` (compile target, default `generic`), `--only id1,id2`, `--max-tokens`,
`--out evals/results`, `--judge-url/--judge-model` for an OpenAI-compatible judge. Reports are written as
`report.json` and `report.md`. Use `--repeats ≥ 3` and more than one model before drawing conclusions:
ten tasks at one sample each is a smoke test, not a benchmark.

## Adding a task

One JSON file per task (`id`, `lang` `tr|en`, `kind`, `raw`, `checks`, optional `rubric` for the judge).
Check types: `max_words`, `min_words`, `max_chars`, `max_lines`, `bullets {min,max}`,
`forbidden {pattern, flags?}`, `required {pattern, flags?}`, `json`, `json_schema {schema}`,
`language {tr|en}`, `one_of {values}`. Regex flags default to `iu`; add `m` for per-line `^`.
