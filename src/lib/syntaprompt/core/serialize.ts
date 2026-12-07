// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
import { stringify } from 'yaml';
import { PREAMBLE } from './constants.js';
import type { Section, UpmDocument } from './types.js';

export interface SerializeOptions {
  /** Write the bootstrap preamble (default true; SPEC §2 says tools SHOULD). */
  preamble?: boolean;
}

/** Writes a document back to .upm text in canonical layout. parse(serialize(d)) reproduces d. */
export function serialize(doc: UpmDocument, options: SerializeOptions = {}): string {
  const parts: string[] = ['---\n'];
  if (options.preamble ?? true) parts.push(PREAMBLE, '\n');
  parts.push(stringify(doc.meta, { lineWidth: 0 }), '---\n');

  const body: string[] = [];
  if (doc.lead) body.push(doc.lead);
  body.push(...doc.sections.map(sectionText));
  for (const step of doc.steps) {
    body.push(`# @step ${step.id}`);
    if (step.lead) body.push(step.lead);
    body.push(...step.sections.map(sectionText));
  }
  if (body.length > 0) parts.push('\n', body.join('\n\n'), '\n');
  return parts.join('');
}

function sectionText(s: Section): string {
  return s.content ? `## @${s.name}\n${s.content}` : `## @${s.name}`;
}
