# @syntaprompt/compiler

Turns a messy natural-language prompt (Turkish or English) into a structured **UPM** module.

```ts
import { parsePrompt } from '@syntaprompt/compiler';

const r = parsePrompt('Merhaba! Sen bir avukatsın. Lütfen [sözleşme metni] için riskleri listele. Asla hukuki tavsiye verdiğini söyleme.');
r.upm;         // the .upm file
r.ir;          // IR (see @syntaprompt/core toIR/fromIR/resolveIR)
r.confidence;  // 0..1; low values deserve an LLM pass or a human look
r.units;       // every sentence/item and where it went, with reasons
```

How it works (rule-based, deterministic, offline):

1. **Placeholders** `[şirket adı]`, `{{müşteri adı}}` become declared `{{variables}}`.
2. **Segmentation**: labels (`Bağlam:`, `Rules:`, `## Output`), example pairs (`Girdi:/Çıktı:`), workflow steps (`Adım 1:`), code fences.
3. **Classification**: each sentence, list item or data block is scored against a TR/EN cue lexicon (`src/lexicon.ts`) and assigned to role, goal, context, constraints (with MUST/MUST NOT/SHOULD/SHOULD NOT/MAY) or output. Greetings and thanks are dropped; "lütfen/please" are removed.
4. **Goal recovery**: a task said with a modal ("özetlemelisin", "You must write…") is promoted; otherwise the first context sentence, then a generic goal.
5. **IR → .upm** via `@syntaprompt/core`, then validated.

## Compiling for a target model

```ts
import { compile, listProfiles } from '@syntaprompt/compiler';

const c = compile(upmText /* or document / IR */, 'claude', { inputs: { kod: '...' } });
c.messages;  // [{ role: 'system', content }, { role: 'user', content }] for APIs
c.text;      // one pastable text for chat windows
c.steps;     // workflows: one compiled prompt per step (fill stepOutputs as they arrive)
c.warnings;  // e.g. few-shot examples on reasoning models
```

Targets (`listProfiles()`): `claude`, `gpt`, `gpt-reasoning`, `gemini`, `deepseek`, `deepseek-reasoner`, `llama`, `qwen`, `mistral`, `generic`.
Profiles are data (`src/targets/profiles.ts`): section style (XML/Markdown), system-message parts, short/long-context order,
task repetition after long context, chain-of-thought trigger (`reasoning: true`; never for native reasoning models or machine-readable output).
Add a model with `registerProfile({...})`. Golden outputs: `test/golden/`.

## Compression and token counts

```ts
import { compress, compile, estimateTokens } from '@syntaprompt/compiler';
import { countTokens, tokenReport, recommendLevel } from '@syntaprompt/compiler/tokens'; // ~2 MB tokenizer data

const { ir: small, report } = compress(ir, 'balanced');   // or compile(ir, 'gpt', { compression: 'balanced' })
report.changes;                                           // field, before, after, rules
tokenReport(ir, { raw, targets: ['gpt', 'claude'] });      // tokens per target x level, % saved vs raw
```

Levels: `light` (politeness, duplicate sentences/constraints), `balanced` (+ requests to imperatives in TR/EN,
hedges, verbose phrases), `aggressive` (+ English articles). Never changed: code, `{{variables}}`, URLs, e-mails,
quoted text, numbers, `MUST`/`MUST NOT` constraints, examples, output schemas; context only gets whitespace and
duplicate-sentence cleanup. A field whose negations would change is reverted.
Counts are exact for GPT (o200k_base) and ratio-based estimates for other families (`exact: false`).

## Entropy compression (v2)

```ts
import { compressWithEntropy, compile } from '@syntaprompt/compiler';

const r = await compressWithEntropy(ir, 'balanced', { url: 'http://127.0.0.1:8765' }); // services/compressor
r.engine;   // 'entropy', or 'rules' when the service is unreachable (see r.warnings)
compile(r.ir, 'claude');
```

## LLM-assisted parsing (optional)

```ts
import { refinePrompt, anthropicClient, openAICompatibleClient } from '@syntaprompt/compiler';

// Claude (needs the optional peer @anthropic-ai/sdk; credentials: `ant auth login` or ANTHROPIC_API_KEY)
const r = await refinePrompt(raw, { client: anthropicClient() });            // claude-opus-5-5, low effort
// Any /chat/completions server: OpenAI, Ollama, vLLM, LM Studio, DeepSeek, Qwen…
const local = openAICompatibleClient({ baseUrl: 'http://localhost:11434/v1', model: 'qwen2.5:7b' });
const r2 = await refinePrompt(raw, { client: local, force: true });
r.engine;    // 'llm' or 'rules'
r.fidelity;  // { coverage, precision, problems }
r.warnings;  // why the LLM answer was not used
```

The rule-based parser always runs first; the LLM is asked only when its confidence is below `threshold`
(0.7) or with `force`. The answer must follow `STRUCTURE_SCHEMA` and pass a fidelity check against the
prompt: every `{{variable}}`, number and negation kept, ≥ 85% of content words kept (coverage), ≥ 90% of
its words taken from the prompt (precision: nothing invented), and a goal. Otherwise the rule-based result is
returned with a warning — the output is never worse than the deterministic parser's.
The Claude client uses structured outputs (`output_config.format`), effort `low`, and server-side refusal
fallbacks (`fallbacks: 'default'`, beta `server-side-fallback-2026-07-01`; turn off with `fallbacks: false`).
