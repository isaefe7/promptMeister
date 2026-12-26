import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { EvalTask } from './types.js';

/** Loads every *.json file in a directory (one task or an array of tasks per file). */
export function loadTasks(dir: string): EvalTask[] {
  const tasks: EvalTask[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const data = JSON.parse(readFileSync(join(dir, file), 'utf8')) as EvalTask | EvalTask[];
    for (const t of Array.isArray(data) ? data : [data]) {
      if (!t.id || !t.raw || !Array.isArray(t.checks) || (t.lang !== 'tr' && t.lang !== 'en')) {
        throw new Error(`${file}: task needs id, lang (tr|en), raw and checks`);
      }
      tasks.push(t);
    }
  }
  const ids = new Set<string>();
  for (const t of tasks) {
    if (ids.has(t.id)) throw new Error(`duplicate task id ${t.id}`);
    ids.add(t.id);
  }
  return tasks;
}
