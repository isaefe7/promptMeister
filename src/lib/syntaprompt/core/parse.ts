// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
import { parseDocument } from 'yaml';
import { PREAMBLE_MARKER } from './constants.js';
import { fenceMask, scanFences, trimBlankLines } from './markdown.js';
import type { Diagnostic, ParseResult, Section, StepBlock, UpmMeta } from './types.js';

const STEP_RE = /^#[ \t]+@step[ \t]+(\S+)[ \t]*$/;
const LEVEL1_COMPONENT_RE = /^#[ \t]+@/;
const SECTION_RE = /^##[ \t]+@([A-Za-z][\w-]*)[ \t]*$/;

/** Parses a .upm file into a document. Structural problems become diagnostics; rule checks live in validate(). */
export function parse(source: string): ParseResult {
  const diagnostics: Diagnostic[] = [];
  const text = source.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');

  if (lines[0] !== '---') {
    diagnostics.push({ severity: 'error', code: 'E_FRONTMATTER', message: 'File must start with a "---" front matter line.', line: 1 });
    return { diagnostics };
  }
  const close = lines.indexOf('---', 1);
  if (close === -1) {
    diagnostics.push({ severity: 'error', code: 'E_FRONTMATTER', message: 'Front matter is not closed with "---".', line: 1 });
    return { diagnostics };
  }

  const yamlText = lines.slice(1, close).join('\n');
  const yamlDoc = parseDocument(yamlText, { uniqueKeys: true });
  if (yamlDoc.errors.length > 0) {
    for (const err of yamlDoc.errors) {
      const line = err.linePos?.[0]?.line;
      diagnostics.push({
        severity: 'error',
        code: 'E_YAML',
        message: err.message.split('\n')[0] ?? 'Invalid YAML.',
        ...(line !== undefined ? { line: line + 1 } : {}),
      });
    }
    return { diagnostics };
  }
  const meta = yamlDoc.toJS() as unknown;
  if (meta === null || typeof meta !== 'object' || Array.isArray(meta)) {
    diagnostics.push({ severity: 'error', code: 'E_FRONTMATTER', message: 'Front matter must be a YAML mapping.', line: 2 });
    return { diagnostics };
  }

  const hasPreamble = (lines[1] ?? '').startsWith(PREAMBLE_MARKER);
  const body = parseBody(lines.slice(close + 1), close + 2, diagnostics);

  return {
    document: { meta: meta as UpmMeta, hasPreamble, ...body },
    diagnostics,
  };
}

interface Container {
  leadLines: string[];
  leadLine: number;
  sections: Section[];
}

function parseBody(
  lines: string[],
  firstLine: number,
  diagnostics: Diagnostic[],
): { lead: string; sections: Section[]; steps: StepBlock[] } {
  const mask = fenceMask(lines);
  for (const f of scanFences(lines)) {
    if (!f.closed) {
      diagnostics.push({ severity: 'warning', code: 'W_UNCLOSED_FENCE', message: 'Code fence is never closed.', line: firstLine + f.start });
    }
  }

  const root: Container = { leadLines: [], leadLine: firstLine, sections: [] };
  const steps: (StepBlock & Container)[] = [];
  let container: Container = root;
  let current: { name: string; line: number; lines: string[] } | null = null;

  const flush = () => {
    if (!current) return;
    const { text, dropped } = trimBlankLines(current.lines);
    container.sections.push({ name: current.name, content: text, line: current.line, contentLine: current.line + 1 + dropped });
    current = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const lineNo = firstLine + i;
    if (!mask[i]) {
      const step = STEP_RE.exec(line);
      if (step) {
        flush();
        const block = { id: step[1]!, line: lineNo, lead: '', leadLines: [], leadLine: lineNo + 1, sections: [] };
        steps.push(block);
        container = block;
        continue;
      }
      if (LEVEL1_COMPONENT_RE.test(line)) {
        diagnostics.push({
          severity: 'error',
          code: 'E_HEADING_LEVEL',
          message: `Component headings use "##" (found "${line.trim()}"); only "# @step <id>" is level 1.`,
          line: lineNo,
        });
      }
      const section = SECTION_RE.exec(line);
      if (section) {
        flush();
        current = { name: section[1]!.toLowerCase(), line: lineNo, lines: [] };
        continue;
      }
    }
    if (current) (current as { lines: string[] }).lines.push(line);
    else container.leadLines.push(line);
  }
  flush();

  const leadOf = (c: Container): string => {
    const { text, dropped } = trimBlankLines(c.leadLines);
    if (text !== '') {
      diagnostics.push({
        severity: 'warning',
        code: 'W_TEXT_OUTSIDE_COMPONENT',
        message: 'Text outside any "## @component" section is ignored by compilers.',
        line: c.leadLine + dropped,
      });
    }
    return text;
  };

  return {
    lead: leadOf(root),
    sections: root.sections,
    steps: steps.map((s) => ({ id: s.id, line: s.line, lead: leadOf(s), sections: s.sections })),
  };
}
