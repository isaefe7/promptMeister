# Prompt Test Evidence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the owner run a Prompt Library card on a model from a local script, store every output as evidence, and show the evidence (input + all outputs) on the prompt page once the owner sets a verdict.

**Architecture:** A Node CLI (`scripts/prompt-test.ts`, run with Node's built-in TypeScript type stripping) calls four providers with keys from `.env.prompt-test` and writes YAML evidence files to `src/content/prompt-tests/`. A new Astro content collection reads them; pure logic in `src/lib/` (shared by CLI and site) builds the exact prompt text, hashes it, and decides which records are published, stale, or pending. `TestRecords.astro` renders the records with `<details>` blocks of escaped plain text.

**Tech Stack:** Astro 7 + TypeScript (static), Node ≥ 22.23.4 (local 26.13.1), Vitest, `yaml` (existing devDependency), `gpt-tokenizer` (existing), Web Crypto `crypto.subtle`. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-07-prompt-test-evidence-design.md` (Turkish; approved 07.12.2026). Section numbers below (§5.x) refer to it.

## Global Constraints

- Branch: `feat/prompt-test-evidence` (already created from `main`). Commit messages in English, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Relative imports in every new module use explicit `.ts` extensions (Node type stripping needs them; `allowImportingTsExtensions` is on). No `astro:*` imports in anything the CLI loads.
- Parameters: `temperature: 0.7`, `max_output_tokens: 4096`; nothing else sent. Runs: default 3, min 2, max 10.
- Prompt text sent = `fillTemplate(assemblePrompt(parts, labels), exampleValues)` as a single user message, no system message.
- Verdict enum: `pending | ok | sometimes-ok | not-ok`. `pending` never shows and never counts; the other three all count for the badge and filter. A record whose `promptSha256` differs from the card's current hash is stale: shown with a notice, never counts.
- Keys only from `.env.prompt-test` (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, optional `OLLAMA_HOST`). Never printed, logged or written. Gemini key in the `x-goog-api-key` header, never the URL.
- Model output is rendered only through Astro's escaped `{expr}`; no `set:html`, Markdown, `innerHTML` or inline `style`.
- Every new UI string goes into both `src/i18n/tr/library.ts` and `src/i18n/en/library.ts` (en-GB). Providers listed alphabetically, never coloured or ranked.
- No fake evidence files committed. Tests use temp directories or in-memory data.

## Review Focus

1. Model ids containing `:` `/` `.` (e.g. `ollama:llama3.1:8b`, `openai:ft:gpt-x:org`) — split on the first `:` only; file slug stays filesystem-safe. Test in Task 4.
2. Outputs with leading spaces, blank lines, trailing newline, Turkish letters and emoji — must survive YAML write/read byte-for-byte. Test in Task 4.
3. A blocked or empty response (Gemini safety block with no `parts`, Anthropic empty `content`) — recorded as `output: ""` with its finish reason, not a crash and not a failed run. Test in Task 5.
4. Missing key for the chosen provider — fails before any network call, naming the env var only. Test in Task 6.
5. Output containing `<script>…</script>` or HTML — appears as literal text on the page. Test in Task 3.

---

### Task 1: Shared prompt input and hash

**Files:**
- Create: `src/lib/prompt-input.ts`, `src/lib/prompt-input.test.ts`
- Modify: `src/lib/prompts.ts` (`toPromptParts` delegates to `partsFromCard`)

**Interfaces:**
- Produces:
  - `interface CardData { role: string; context: string; instructions: string[]; examples: {input:string;output:string}[]; constraints: string[]; outputFormat: string; exitPath?: string; input?: string; variables: { name: string; example: string }[] }`
  - `partsFromCard(data: CardData): PromptParts`
  - `buildTestInput(data: CardData, labels: PromptSectionLabels): string` — assemble, then fill every variable with its `example`.
  - `sha256Hex(text: string): Promise<string>` — UTF-8, `crypto.subtle`, lowercase 64 hex.

- [ ] **Step 1: Write failing tests** in `src/lib/prompt-input.test.ts`:
  - `buildTestInput` on a card with `{{konu}}` (example `"İklim"`) equals `fillTemplate(assemblePrompt(partsFromCard(card), labels), { konu: 'İklim' })` and contains no `{{`.
  - For every real card in `src/content/prompts/{tr,en}/*.yaml` (parse with `yaml`, labels from `src/i18n/<locale>/common.ts` default export `.prompt.labels`): result has no remaining `{{name}}` placeholders.
  - `sha256Hex('abc')` === `'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'`; `sha256Hex('ı')` has length 64.
- [ ] **Step 2: Run** `npx vitest run src/lib/prompt-input.test.ts` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `src/lib/prompt-input.ts` (imports `./prompt.ts`); change `toPromptParts(entry)` in `src/lib/prompts.ts` to `return partsFromCard(entry.data)`.
- [ ] **Step 4: Run** `npm test` — Expected: all pass (283 existing + new).
- [ ] **Step 5: Commit** `git add src/lib/prompt-input.ts src/lib/prompt-input.test.ts src/lib/prompts.ts && git commit -m "Add shared prompt test input builder and hash"`

### Task 2: Evidence collection and publication rules

**Files:**
- Create: `src/lib/prompt-evidence.ts`, `src/lib/prompt-evidence.test.ts`
- Modify: `src/content.config.ts` (add `promptTests`; remove `testRecord` and the prompts `tests` field), `src/lib/prompts.ts`, `src/components/prompt/TestStatus.astro`, `src/components/prompt/PromptSummaryCard.astro:43`, `src/components/library/LibraryBrowser.astro:31`, `src/views/FeaturesView.astro:38`, `src/components/library/TestRecords.astro` (data source only; keep current table markup), `src/lib/prompt-content.test.ts` (drop `tests?`)
- Create dir: `src/content/prompt-tests/.gitkeep` (glob loader must find the folder)

**Interfaces:**
- Consumes: `buildTestInput`, `sha256Hex` (Task 1).
- Produces:
  - Zod schema `evidenceSchema` exported from `src/lib/prompt-evidence.ts` (content.config imports it): `{ prompt: /^[a-z0-9-]+$/, locale: 'tr'|'en', provider: 'anthropic'|'gemini'|'ollama'|'openai', model: text, version: text, date: coerce.date, parameters: record<string, number|string>, promptSha256: /^[0-9a-f]{64}$/, input: text, runs: array(min 2) of { output: string (may be empty), inputTokens: int≥0, outputTokens: int≥0, finishReason: string, latencyMs: int≥0 }, verdict: enum, notes: string default '' }`; `type Evidence = z.infer<…>`.
  - Collection `promptTests`: `glob({ pattern: '*/*/*.yaml', base: './src/content/prompt-tests' })`.
  - `interface ShownRecord { id: string; record: Evidence; stale: boolean }`
  - `selectRecords(all: {id:string; data: Evidence}[], key: string, locale: Locale, currentHash: string): ShownRecord[]` — drops `pending`, marks stale, sorts date desc then provider via `Intl.Collator('tr-TR')`.
  - `countsAsTested(r: ShownRecord): boolean` (= `!r.stale`), `lastTestDateOf(records: ShownRecord[]): Date | undefined` (non-stale only).
  - `findOrphans(all, known: Set<string /* `${locale}/${key}` */>): string[]`, `pendingIds(all): string[]`.
  - In `src/lib/prompts.ts` (async, Astro-side): `getTestRecords(entry: PromptEntry): Promise<ShownRecord[]>` (hash via `buildTestInput(entry.data, getDictionary(locale).common.prompt.labels)`), `isTested(entry): Promise<boolean>`, `lastTestDate(entry): Promise<Date | undefined>`. On first call per build: throw `Error` listing `findOrphans` ids; `console.warn` once listing `pendingIds`.

- [ ] **Step 1: Write failing tests** in `src/lib/prompt-evidence.test.ts` with in-memory records:
  - pending record → `selectRecords` returns `[]`.
  - `ok`, `sometimes-ok`, `not-ok` with matching hash → 3 records, all `countsAsTested`.
  - mismatched hash → `stale: true`, `countsAsTested` false, `lastTestDateOf` ignores it.
  - ordering: dates 2026-12-01 / 2026-12-07, same-day `openai` and `anthropic` → `[12-07 anthropic, 12-07 openai, 12-01 …]`.
  - other locale or key excluded; `findOrphans` reports a record whose `${locale}/${prompt}` is not in `known`.
  - `evidenceSchema.safeParse` rejects `runs` of length 1 and a 63-char hash; accepts `output: ''`.
- [ ] **Step 2: Run** `npx vitest run src/lib/prompt-evidence.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** the module, the collection, the async wrappers; update callers to `await` them (`PromptSummaryCard` gets `data-tested` from `await isTested(entry)`; `LibraryBrowser` counts with `Promise.all`; `TestRecords` maps `ShownRecord` → existing table, `record.model` column shows `${providerName} · ${model}`).
- [ ] **Step 4: Run** `npm test && npm run build` — Expected: tests pass; build completes; every card still shows "Bu prompt henüz test edilmedi" (no evidence files yet).
- [ ] **Step 5: Commit** `git commit -am "Read prompt test evidence from its own collection"` (plus new files via `git add`).

### Task 3: Show inputs, outputs and notices on the prompt page

**Files:**
- Modify: `src/components/library/TestRecords.astro`, `src/views/PromptDetailView.astro:126`, `src/i18n/tr/library.ts`, `src/i18n/en/library.ts` (`detail.tests` block)
- Create: `src/components/library/TestRecords.test.ts`

**Interfaces:**
- Consumes: `ShownRecord` (Task 2). Change component props to `{ records: ShownRecord[] }` (caller `PromptDetailView.astro` passes `await getTestRecords(entry)`).
- Produces i18n keys under `detail.tests` (TR / EN copy):
  - `providers: { anthropic: 'Anthropic', gemini: 'Google Gemini', ollama: 'Ollama (yerel açık model)' / 'Ollama (local open model)', openai: 'OpenAI' }`
  - `showRun: '{model} için girdiyi ve {count} çıktıyı göster'` / `'Show the input and {count} outputs for {model}'`
  - `sentPrompt: 'Gönderilen prompt'` / `'Prompt sent'`
  - `runHeading: 'Çalıştırma {n}'` / `'Run {n}'`
  - `tokens: 'girdi {input} / çıktı {output} token'` / `'input {input} / output {output} tokens'`
  - `tokenHint: 'Token, modelin metni böldüğü küçük parçalardır.'` / `'Tokens are the small pieces a model splits text into.'`
  - `finish: 'bitiş: {reason}'` / `'finish: {reason}'`; `truncated: 'Çıktı uzunluk sınırında kesildi.'` / `'The output was cut off at the length limit.'`
  - `emptyOutput: 'Model boş yanıt döndürdü.'` / `'The model returned an empty response.'`
  - `stale: 'Bu test promptun önceki bir sürümüyle yapıldı; rozete sayılmaz.'` / `'This test used an earlier version of the prompt; it does not count towards the badge.'`
  - `notSent: 'Gönderilmeyen ayarlarda sağlayıcının varsayılanı kullanıldı.'` / `'Settings not listed used the provider default.'`

- [ ] **Step 1: Write failing test** `TestRecords.test.ts` using `experimental_AstroContainer` from `astro/container` to render the component with one record whose run output is `<script>alert(1)</script>\n  indented` and `finishReason: 'length'`, plus one stale record:
  - HTML contains `&lt;script&gt;alert(1)&lt;/script&gt;` and no `<script>alert`.
  - Contains the `truncated` and `stale` strings and two `<details>` elements.
  - Run output sits in an element with class `tests__output`.
- [ ] **Step 2: Run** `npx vitest run src/components/library/TestRecords.test.ts` — Expected: FAIL. (If the container API cannot load `.astro` files under the current Vitest config, add `getViteConfig` from `astro/config` to `vitest.config.ts` per Astro docs.)
- [ ] **Step 3: Implement:** after the table, one `<details class="tests__evidence">` per record; `<summary>` uses `showRun`; inside: `sentPrompt` heading + `<pre class="tests__output" tabindex="0" role="region" aria-label=…>{record.input}</pre>`, then per run an `<h4>` (`runHeading`, `tokens`, `finish`) and `<pre class="tests__output" …>{run.output}</pre>` (or `emptyOutput`); `truncated` line when `finishReason` is `length`/`max_tokens`/`MAX_TOKENS`; stale records get the `stale` notice in the table's notes cell and at the top of their `<details>`. Styles: `white-space: pre-wrap`, JetBrains Mono, `var(--color-code)` background, `max-block-size: 32rem; overflow: auto`. `tokenHint` once under the table; `notSent` under the parameters column caption.
- [ ] **Step 4: Run** `npm test && npm run build` — Expected: PASS; build OK.
- [ ] **Step 5: Commit** `git commit -m "Show test inputs and model outputs on prompt pages"`

### Task 4: CLI arguments and evidence file writing

**Files:**
- Create: `scripts/prompt-test/args.ts`, `scripts/prompt-test/evidence-file.ts`, `scripts/prompt-test/args.test.ts`, `scripts/prompt-test/evidence-file.test.ts`
- Modify: `vitest.config.ts` (`include: ['src/**/*.test.ts', 'scripts/**/*.test.ts']`)

**Interfaces:**
- Consumes: `Evidence`, `evidenceSchema` (Task 2).
- Produces:
  - `type Provider = 'anthropic' | 'gemini' | 'ollama' | 'openai'`
  - `interface TestArgs { key: string; locale: 'tr' | 'en'; provider: Provider; model: string; runs: number; dryRun: boolean; yes: boolean }`
  - `parseArgs(argv: string[]): TestArgs` — throws `Error` with a one-line English message on: missing key, key not matching `^[a-z0-9-]+$`, locale not `tr|en`, `--model` without `:` or unknown provider, `--runs` not an integer in 2–10. Defaults `runs: 3`, `locale: 'tr'`.
  - `modelSlug(model: string): string` — lowercase, every char outside `[a-z0-9]` → `-`, collapse/trim dashes.
  - `evidencePath(root: string, e: Pick<Evidence,'locale'|'prompt'|'date'|'provider'|'model'>, exists: (p: string) => boolean): string` — `<root>/<locale>/<prompt>/<YYYY-MM-DD>-<provider>-<slug>.yaml`, then `-2`, `-3`… before `.yaml` while `exists`.
  - `serializeEvidence(e: Evidence): string` — `yaml` `stringify` with block literals for `input`/`output`; must round-trip exactly.
  - `assertNoSecrets(text: string, secrets: string[]): void` — throws `Error('Refusing to write: output contains an API key value')` if any non-empty secret occurs.

- [ ] **Step 1: Write failing tests:**
  - `parseArgs(['problemi-adim-adim-coz','--model','ollama:llama3.1:8b'])` → `{ provider: 'ollama', model: 'llama3.1:8b', runs: 3, locale: 'tr' }`; `--runs 1`, `--runs 11`, `--model gpt`, `--model foo:x`, `--locale de` each throw.
  - `modelSlug('llama3.1:8b')` === `'llama3-1-8b'`; `modelSlug('ft:GPT/x')` === `'ft-gpt-x'`.
  - `evidencePath` with `exists` true for the first name → ends `-2.yaml`.
  - Round trip: `parse(serializeEvidence(e))` deep-equals `e` for outputs `'  leading\n\nİı🙂 trailing\n'`, `''`, `'no newline'`, `'line: with colon # hash'`.
  - `assertNoSecrets('x sk-abc y', ['sk-abc'])` throws; `assertNoSecrets('x', ['', 'sk-abc'])` does not.
- [ ] **Step 2: Run** `npx vitest run scripts/prompt-test` — Expected: FAIL.
- [ ] **Step 3: Implement** both modules.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Add prompt-test argument parsing and evidence file writer"`

### Task 5: Provider adapters and runner

**Files:**
- Create: `scripts/prompt-test/providers.ts`, `scripts/prompt-test/runner.ts`, `scripts/prompt-test/providers.test.ts`, `scripts/prompt-test/runner.test.ts`

**Interfaces:**
- Consumes: `Provider` (Task 4).
- Produces:
  - `interface SentParams { temperature?: number; max_output_tokens: number }`
  - `interface RunResult { output: string; version: string; inputTokens: number; outputTokens: number; finishReason: string; latencyMs: number }`
  - `class ProviderError extends Error { status?: number; rejectedParam?: 'temperature' }`
  - `callProvider(provider: Provider, model: string, prompt: string, params: SentParams, env: Record<string,string|undefined>, fetchFn = fetch): Promise<RunResult>` — request/response shapes per spec §5.4 (verify field names against current provider docs before finishing): OpenAI `max_completion_tokens`; Anthropic `max_tokens` + header `anthropic-version: 2023-06-01`; Gemini `generationConfig.maxOutputTokens`, version `modelVersion`; Ollama `options.num_predict`, `stream: false`, version `${model}@${digest.slice(0,12)}` from `GET /api/tags`. HTTP 400 whose body mentions `temperature` → `ProviderError` with `rejectedParam: 'temperature'`. Empty/blocked content → `output: ''`.
  - `runAll(args: { provider; model; prompt; runs; env }, deps: { call?: typeof callProvider; sleep?: (ms:number)=>Promise<void> }): Promise<{ parameters: SentParams; version: string; runs: Omit<RunResult,'version'>[] }>` — sequential; first call with `{ temperature: 0.7, max_output_tokens: 4096 }`; on `rejectedParam` drop it and use the reduced set for all runs; on status 429/≥500 retry up to 2 times with `sleep(1000 * 2 ** attempt)`; any other failure rethrows (caller writes nothing).

- [ ] **Step 1: Write failing tests** with a fake `fetchFn` recording requests:
  - each provider: URL, method, body param names, and that `GEMINI_API_KEY` value appears in headers but not in the URL; parsed `RunResult` from a canned response.
  - Gemini response `{ candidates: [{ finishReason: 'SAFETY' }], usageMetadata: {…}, modelVersion: 'm' }` → `output: ''`, `finishReason: 'SAFETY'`.
  - runner: call rejects temperature once → result `parameters` is `{ max_output_tokens: 4096 }` and all 3 runs sent without temperature.
  - runner: 429 twice then success → 3 calls for run 1, `sleep` called with 1000 and 2000.
  - runner: 401 → rejects, no further calls.
- [ ] **Step 2: Run** `npx vitest run scripts/prompt-test` — Expected: FAIL.
- [ ] **Step 3: Implement** both modules (no new dependencies; `fetch` only).
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Add provider adapters and run loop for prompt tests"`

### Task 6: CLI entry, setup files and docs

**Files:**
- Create: `scripts/prompt-test.ts`, `scripts/prompt-test/main.ts`, `scripts/prompt-test/main.test.ts`, `.env.prompt-test.example`, `scripts/prompt-test/README.md`
- Modify: `package.json` (`"prompt-test": "node --env-file-if-exists=.env.prompt-test scripts/prompt-test.ts"`), `.gitignore` (add `!.env.prompt-test.example`), `CLAUDE.md`

**Interfaces:**
- Consumes: everything above; `gpt-tokenizer` `countTokens` for the estimate.
- Produces: `main(argv: string[], io: { env; stdout: (s:string)=>void; confirm: () => Promise<boolean>; now: () => Date; root: string; fs: { exists; write; readCard: (locale, key) => CardData; labels: (locale) => PromptSectionLabels }; call?: typeof callProvider }): Promise<number>` (exit code). `scripts/prompt-test.ts` wires real `process`, `node:fs`, `readline` and calls `process.exit(await main(...))`.

Flow: parse args → load card (`src/content/prompts/<locale>/*.yaml` whose `translationKey ?? filename` equals key) → `buildTestInput` + `sha256Hex` → check key env var (not for ollama) → print summary (card, locale, provider·model, runs, parameters, estimated input tokens `≈N`, "API calls: N") → stop if `--dry-run` (also print the prompt) → `confirm` unless `--yes` → `runAll` → build `Evidence` with `verdict: 'pending'`, `notes: ''`, `date` = `now()` as `YYYY-MM-DD` → `evidenceSchema.parse` → `assertNoSecrets(serialized, [all key values])` → write → print path and "Set verdict to ok / sometimes-ok / not-ok, then commit."

- [ ] **Step 1: Write failing tests** in `main.test.ts` with fake io:
  - missing `OPENAI_API_KEY` → exit 1, stdout names `OPENAI_API_KEY`, `call` never invoked.
  - `--dry-run` → exit 0, no `call`, no `write`, stdout contains the assembled prompt and `API calls: 3`.
  - `confirm` false → exit 1, no `call`.
  - happy path with fake `call` → one `write` whose content parses with `evidenceSchema`, `verdict: pending`, `promptSha256` equals `sha256Hex(prompt)`.
  - fake `call` returning output that contains the key value → exit 1, no `write`.
  - unknown card key → exit 1 with message listing nothing secret.
- [ ] **Step 2: Run** `npx vitest run scripts/prompt-test/main.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `main.ts`, the entry, `package.json` script, `.env.prompt-test.example` (four names with empty values and a comment that the file is local only), `.gitignore` line, README (get keys, `--dry-run`, run, set verdict, commit; re-test when the prompt or model changes).
- [ ] **Step 4: Verify:** `npm test` PASS; `npm run build` OK; `npm run prompt-test -- problemi-adim-adim-coz --model openai:x --dry-run` prints the prompt and exits 0 without network; `git status --porcelain --ignored | grep prompt-test` shows `.env.prompt-test.example` as tracked-able, not ignored.
- [ ] **Step 5: Update `CLAUDE.md`:** new "Durum" bullet (Prompt testi kanıtları: command, `.env.prompt-test`, evidence path, pending/verdict/stale rules, no automatic runs), add `npm run prompt-test` to "Komutlar", replace "`tests` alanı kayıtlı gerçek çalıştırma kanıtı girilene kadar boştur" with a pointer to `src/content/prompt-tests/`.
- [ ] **Step 6: Commit** `git commit -m "Add prompt-test CLI with dry run, confirmation and docs"`
