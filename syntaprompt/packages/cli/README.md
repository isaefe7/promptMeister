# @syntaprompt/cli — `upm`

```bash
upm parse prompt.txt -o prompt.upm          # natural language → .upm (stdin: upm parse -)
upm validate *.upm [--strict] [--json]      # exit 1 on errors
upm compile prompt.upm -t claude -c balanced --var konu=İklim   # text for a chat window
upm compile prompt.upm -t gpt --format messages                  # JSON messages for an API
upm compile raw.txt -t gemini                # a raw prompt is parsed on the fly
upm compile flow.upm --step review           # one workflow step
upm fill prompt.upm --var sirket=Acme -o acme.upm   # share a pre-filled copy (sensitive vars never written)
upm count prompt.upm --targets gpt,claude    # tokens per target × compression level
upm export prompt.upm                        # prompt.upm.md, byte-identical, for chat uploads
upm init [file.upm] [--workflow]             # starter file
upm targets                                  # target profiles
upm run flow.upm --url http://localhost:11434/v1 --model qwen2.5:7b --var talep=…   # run a workflow
upm run flow.upm --anthropic --json          # Claude ($ANTHROPIC_API_KEY); every step as JSON
upm search özet --tag ozet                   # approved Prompt Meister Community prompts
upm pull @ayse/haftalik-rapor-ozeti          # → haftalik-rapor-ozeti.upm (latest version)
upm pull @ayse/haftalik-rapor-ozeti@1 -o -   # version 1, to stdout
```

`upm run` compiles each step for `-t <target>`, runs independent steps in parallel (`--concurrency`),
follows router branches (`when`), lets critics send work back (`revise`, `max_rounds`) and prints the final
step's output on stdout; progress goes to stderr (`-q` to hide). Ctrl-C cancels (exit 130).

`upm search` and `upm pull` read the Prompt Meister Community registry: prompts shared from the Prompt Meister
Lab and approved by an administrator, each with an address `@author/slug` and numbered versions. No sign-in;
publishing stays on the website. A pulled file records its address (`x-source`), version (`2.0.0`), author and
tags. Another project with the same functions: `SYNTAPROMPT_REGISTRY_URL` and `SYNTAPROMPT_REGISTRY_KEY`.

Exit codes: `0` ok, `1` invalid input, failed checks or failed run, `2` usage error, `130` cancelled. Diagnostics go to stderr as
`error E_CODE file line N: message`, so the output on stdout can be piped.
