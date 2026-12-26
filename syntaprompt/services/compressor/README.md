# syntaprompt-compressor

Entropy-based prompt compression for SyntaPrompt (roadmap stage 6). A small causal language model
(default **Qwen2.5-0.5B**, multilingual incl. Turkish) scores every word by self-information
(`-log2 p(token | previous tokens)`); the most predictable words are dropped until the requested share remains.

## Run

```bash
python -m venv .venv
.venv/bin/pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/bin/pip install -e ".[model,dev]"
.venv/bin/python -m syntaprompt_compressor            # http://127.0.0.1:8765, downloads the model on first run
.venv/bin/python -m syntaprompt_compressor --scorer frequency   # no model, stop-word based
```

Binds to `127.0.0.1` by default: prompts can hold private data. Set `--host 0.0.0.0` only behind your own access control.
If the model cannot load, the service still starts with the frequency scorer and `/health` reports `degraded: true`.

## API

- `GET /health` → `{ status, scorer, degraded, error }`
- `POST /v1/compress` `{ rate: 0.75, items: [{ id, text, protected?: [[start, end]] }] }` →
  `{ scorer, items: [{ id, text, words, kept_words, target_words, dropped }] }`
- `POST /v1/score` `{ text }` → per-word `score` (bits) and `locked`, for heat-map UIs.

## Safety rules (meaning first, rate second)

- Never dropped: code, `{{variables}}`, URLs, e-mails, quoted text, anything with a digit, and client-sent ranges.
- A sentence containing a negation (`not`, `never`, `asla`, `değil`, Turkish negative verbs such as `vermedik`, `yapmaz`) is kept whole.
- Limit/obligation/contrast words (`only`, `must`, `sadece`, `ama`…) and the last word of each sentence (Turkish verb, English object) are kept.
- Function words go first; a content word is dropped only if the model predicted it with < 1 bit of surprise.

So `rate` is an upper bound: `kept_words` can exceed `target_words` when the text has little safe slack.

The TypeScript client (`compressWithEntropy` in `@syntaprompt/compiler`) runs the rule-based compressor first,
sends only role, goal, output and non-MUST constraints (context on request), re-checks protected spans and negations
on every result, and falls back to rule-based output when the service is unreachable.

## Test

```bash
.venv/bin/python -m pytest -q
SYNTAPROMPT_TEST_MODEL=sshleifer/tiny-gpt2 .venv/bin/python -m pytest -q -k causal   # real model path
```
