/** Finds and loads the .upm files under the served directories. */
import { readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { check, type Diagnostic, type UpmDocument } from '@syntaprompt/core';

export interface LibraryEntry {
  /** Prompt name: the module id, made unique with -2, -3… */
  name: string;
  path: string;
  document: UpmDocument;
}

export interface LibraryProblem {
  path: string;
  diagnostics: Diagnostic[];
}

export interface Library {
  entries: LibraryEntry[];
  problems: LibraryProblem[];
}

const SKIP = new Set(['node_modules', 'dist', 'build', 'coverage']);
const MAX_FILES = 2000;
const MAX_BYTES = 1_000_000;

export function findUpmFiles(roots: readonly string[], maxDepth = 8): string[] {
  const out: string[] = [];
  const walk = (dir: string, depth: number) => {
    if (depth > maxDepth || out.length >= MAX_FILES) return;
    let names: string[];
    try {
      names = readdirSync(dir).sort();
    } catch {
      return;
    }
    for (const name of names) {
      if (name.startsWith('.') || SKIP.has(name)) continue;
      const full = join(dir, name);
      let st;
      try {
        st = statSync(full);
      } catch {
        continue;
      }
      if (st.isDirectory()) walk(full, depth + 1);
      else if (st.isFile() && (name.endsWith('.upm') || name.endsWith('.upm.md')) && st.size <= MAX_BYTES) out.push(full);
      if (out.length >= MAX_FILES) return;
    }
  };
  for (const root of roots) walk(resolve(root), 0);
  return out;
}

export function loadLibrary(roots: readonly string[]): Library {
  const entries: LibraryEntry[] = [];
  const problems: LibraryProblem[] = [];
  const used = new Map<string, number>();
  const seen = new Set<string>();
  for (const path of findUpmFiles(roots)) {
    // An uploaded copy (x.upm.md) next to its x.upm is the same module.
    if (path.endsWith('.upm.md') && seen.has(path.slice(0, -3))) continue;
    seen.add(path);
    let source: string;
    try {
      source = readFileSync(path, 'utf8');
    } catch (err) {
      problems.push({ path, diagnostics: [{ severity: 'error', code: 'E_FRONTMATTER', message: (err as Error).message }] });
      continue;
    }
    const r = check(source);
    if (!r.ok || !r.document) {
      problems.push({ path, diagnostics: r.diagnostics });
      continue;
    }
    const id = r.document.meta.id;
    const n = (used.get(id) ?? 0) + 1;
    used.set(id, n);
    entries.push({ name: n === 1 ? id : `${id}-${n}`, path, document: r.document });
  }
  return { entries, problems };
}

/**
 * Resolves a tool-supplied path against the served roots and refuses anything outside them
 * (after following symlinks), so a client cannot read arbitrary files through the server.
 */
export function resolveInside(roots: readonly string[], path: string): string {
  const realRoots = roots.map((r) => realpathSync(resolve(r)));
  const candidates = isAbsolute(path) ? [path] : realRoots.map((r) => join(r, path));
  for (const candidate of candidates) {
    let real: string;
    try {
      real = realpathSync(candidate);
    } catch {
      continue;
    }
    if (realRoots.some((r) => real === r || real.startsWith(r + sep))) return real;
    throw new Error(`"${path}" is outside the served directories.`);
  }
  throw new Error(`File not found in the served directories: "${path}".`);
}

export function displayPath(roots: readonly string[], path: string): string {
  for (const r of roots) {
    const rel = relative(resolve(r), path);
    if (!rel.startsWith('..') && !isAbsolute(rel)) return rel;
  }
  return path;
}
