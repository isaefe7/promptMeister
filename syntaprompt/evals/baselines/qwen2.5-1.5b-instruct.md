> Smoke test, not a benchmark: one local 1.5B model on CPU, greedy decoding, 1 sample per task, no judge.
> Run 1 (before parser fixes in a51e0e3): raw 88% / 60% all-pass, compiled 82% / 40%, compiled+balanced 82% / 40%.
> Run 2 (below, after the fixes).

# SyntaPrompt eval: raw vs compiled

Model: `qwen2.5-1.5b-instruct` · Judge: none · Target profile: `generic` · Repeats: 1 · Tasks: 10 · 2026-12-03T20:26:45.034Z

## Summary

| Arm | Mean check score | All checks passed | Mean input tokens | Judge vs raw (W/L/T) | Errors |
|---|---|---|---|---|---|
| raw | 88% | 60% | 93.8 | — | 0 |
| compiled | 87% | 60% | 117 | — | 0 |
| compiled+balanced | 90% | 70% | 114.4 | — | 0 |

## Per task

| Task | Kind | raw score | compiled score | compiled+balanced score | raw tokens | compiled tokens | compiled+balanced tokens | Judge |
|---|---|---|---|---|---|---|---|---|
| en-action-items | extraction | 100% | 80% | 80% | 89 | 106 | 106 | — |
| en-code-review-json | code-review | 100% | 100% | 100% | 109 | 129 | 129 | — |
| en-extract-contact-json | extraction | 50% | 50% | 50% | 74 | 81 | 79 | — |
| en-formal-rewrite | rewrite | 100% | 100% | 100% | 62 | 77 | 77 | — |
| en-product-description | copywriting | 100% | 100% | 100% | 89 | 100 | 90 | — |
| tr-email-refund | email | 100% | 75% | 100% | 129 | 150 | 146 | — |
| tr-report-workflow | workflow | 83% | 100% | 100% | 108 | 198 | 198 | — |
| tr-sentiment-label | classification | 100% | 100% | 100% | 69 | 89 | 85 | — |
| tr-slogan-list | brainstorm | 75% | 100% | 100% | 55 | 75 | 72 | — |
| tr-summary-3-bullets | summary | 67% | 67% | 67% | 154 | 165 | 162 | — |

## Failed checks

- en-action-items · compiled #1: forbidden: non-action items (found "roadmap")
- en-action-items · compiled+balanced #1: forbidden: non-action items (found "roadmap")
- en-extract-contact-json · raw #1: json_schema (Instance does not have required property "phone".)
- en-extract-contact-json · compiled #1: json_schema (Instance does not have required property "phone".)
- en-extract-contact-json · compiled+balanced #1: json_schema (Instance does not have required property "phone".)
- tr-email-refund · compiled #1: max_words: 120 (135 words)
- tr-report-workflow · raw #1: required: best seller
- tr-slogan-list · raw #1: forbidden: emoji (found "🌟")
- tr-summary-3-bullets · raw #1: bullets 3-3 (0 bullets)
- tr-summary-3-bullets · compiled #1: bullets 3-3 (0 bullets)
- tr-summary-3-bullets · compiled+balanced #1: bullets 3-3 (0 bullets)
