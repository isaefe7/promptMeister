# @syntaprompt/core

Reader, validator, template engine and serializer for **UPM** (Universal Prompt Module, `.upm`) files. Spec: [`spec/SPEC.md`](../../spec/SPEC.md).

Runs in Node, browsers and MV3 extensions (no `eval`, no `fs`).

```ts
import { check, render, fill, serialize, missingVariables, formatDiagnostic } from '@syntaprompt/core';

const r = check(source);                       // parse + validate
r.diagnostics.forEach((d) => console.log(formatDiagnostic(d, 'file.upm')));

const ask = missingVariables(r.document!);     // what a UI must ask for
const out = render(r.document!, { kod: '...' }); // steps with components filled in
out.steps[0].sections;                         // [{ name: 'role', content }, { name: 'goal', ... }, ...]

// Share a pre-filled copy (sensitive variables are never embedded):
const shared = serialize(fill(r.document!, { dil: 'Go' }).document);
```

Workflows: `render(doc, inputs, { stepOutputs })` or, step by step, `resolveSteps(doc)` + `renderStep(step, values, { stepOutputs })`.

Template rules: `{{name}}`, single pass (inserted values are never re-scanned), `\{{` for a literal `{{`.
