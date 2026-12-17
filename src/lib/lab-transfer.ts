import { fillTemplate } from './prompt';
import type { LabDraft } from './prompt-lab';
import { normalizeForSearch } from './search';

/** Keep user input separate from the shareable template, including for non-ASCII names. */
export function prepareTransfer(draft: LabDraft, fields: Record<string, string>) {
  const placeholders: Record<string, string> = Object.create(null);
  const values: Record<string, string> = Object.create(null);
  for (const [name, value] of Object.entries(fields)) {
    const base = normalizeForSearch(name).replace(/[^a-z0-9_]/g, '_').replace(/^[0-9]/, 'v_$&');
    let alias = base;
    for (let suffix = 2; Object.hasOwn(values, alias); suffix++) alias = base + '_' + suffix;
    placeholders[name] = '{{' + alias + '}}';
    values[alias] = value;
  }
  const rename = (text: string) => fillTemplate(text, placeholders);
  return {
    values,
    draft: {
      title: draft.title,
      role: rename(draft.role),
      context: rename(draft.context),
      instructions: rename(draft.instructions),
      constraints: rename(draft.constraints),
      outputFormat: rename(draft.outputFormat),
      exitPath: rename(draft.exitPath),
      input: rename(draft.input),
      examples: draft.examples.map(({ input, output }) => ({ input: rename(input), output: rename(output) })),
    },
  };
}
