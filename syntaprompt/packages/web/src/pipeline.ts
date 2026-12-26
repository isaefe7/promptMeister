/** Raw text or .upm source -> structure the UI shows. Pure: no DOM, runs in tests. */
import { check, serialize, toIR, type Diagnostic, type IRModule, type UpmDocument } from '@syntaprompt/core';
import { parsePrompt, type UnitReport } from '@syntaprompt/compiler';

export type Mode = 'raw' | 'upm';

export interface Highlight {
  start: number;
  end: number;
  target: UnitReport['target'];
  level?: string;
  confidence: number;
}

export interface Analysis {
  mode: Mode;
  ok: boolean;
  ir?: IRModule;
  document?: UpmDocument;
  /** .upm text of the module (the source itself in upm mode). */
  upm?: string;
  /** Parser confidence, raw mode only. */
  confidence?: number;
  units: UnitReport[];
  /** Where each unit sits in the raw text (units the parser rewrote are left out). */
  highlights: Highlight[];
  diagnostics: Diagnostic[];
}

export const isUpmSource = (source: string) => source.replace(/^﻿/, '').trimStart().startsWith('---');

export function analyze(source: string): Analysis {
  if (!source.trim()) return { mode: 'raw', ok: false, units: [], highlights: [], diagnostics: [] };
  if (isUpmSource(source)) {
    const r = check(source.replace(/^﻿/, '').trimStart());
    return {
      mode: 'upm',
      ok: r.ok,
      ...(r.ok && r.document ? { ir: toIR(r.document), document: r.document, upm: source } : {}),
      units: [],
      highlights: [],
      diagnostics: r.diagnostics,
    };
  }
  const p = parsePrompt(source);
  return {
    mode: 'raw',
    ok: !p.diagnostics.some((d) => d.severity === 'error'),
    ir: p.ir,
    document: p.document,
    upm: p.upm,
    confidence: p.confidence,
    units: p.units,
    highlights: locate(source, p.units),
    diagnostics: p.diagnostics,
  };
}

/** Finds each unit in the source, in order. Whitespace may differ (the parser joins wrapped lines). */
export function locate(source: string, units: readonly UnitReport[]): Highlight[] {
  const out: Highlight[] = [];
  let from = 0;
  for (const u of units) {
    const text = u.text.trim();
    if (!text) continue;
    const pattern = new RegExp(text.split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'u');
    const m = pattern.exec(source.slice(from));
    if (!m) continue;
    const start = from + m.index;
    out.push({ start, end: start + m[0].length, target: u.target, ...(u.level ? { level: u.level } : {}), confidence: u.confidence });
    from = start + m[0].length;
  }
  return out;
}

/** .upm for download; a module that came in as .upm is re-serialized only when it was not valid text. */
export function upmText(a: Analysis): string | undefined {
  if (a.upm) return a.upm;
  return a.document ? serialize(a.document) : undefined;
}
