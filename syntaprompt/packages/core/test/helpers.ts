import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PREAMBLE } from '../src/index.js';

export const EXAMPLES_DIR = fileURLToPath(new URL('../../../examples/', import.meta.url));
export const examples = readdirSync(EXAMPLES_DIR)
  .filter((f) => f.endsWith('.upm'))
  .map((name) => ({ name, source: readFileSync(EXAMPLES_DIR + name, 'utf8') }));

/** Builds a .upm source from front matter lines and a body. */
export function upm(front: string, body: string, { preamble = true } = {}): string {
  return `---\n${preamble ? PREAMBLE + '\n' : ''}upm: "0.1"\nid: test-doc\nname: Test\n${front.trim() ? front.trim() + '\n' : ''}---\n${body}`;
}

export const codes = (ds: { code: string }[]) => ds.map((d) => d.code);
