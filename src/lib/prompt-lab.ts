/**
 * Pure logic for Prompt Laboratuvarı (Prompt Lab):
 * - Converts editable form blocks into structured prompt Markdown.
 * - Estimates approximate token count without external dependencies.
 * - Evaluates the draft against transparent, rule-based quality and safety checks.
 */
import type { Locale } from '../i18n/config';
import { extractVariables, type PromptExample, type PromptSectionLabels } from './prompt';

export interface LabDraft {
  title: string;
  role: string;
  context: string;
  /** Multi-line text; each non-empty line becomes one numbered step. */
  instructions: string;
  examples: PromptExample[];
  /** Multi-line text; each non-empty line becomes one bullet constraint. */
  constraints: string;
  outputFormat: string;
  exitPath: string;
  input: string;
}

export const EMPTY_LAB_DRAFT: LabDraft = {
  title: '',
  role: '',
  context: '',
  instructions: '',
  examples: [],
  constraints: '',
  outputFormat: '',
  exitPath: '',
  input: '',
};

export type LabCheckId =
  | 'taskPresent'
  | 'roleAndContext'
  | 'outputFormat'
  | 'exitPath'
  | 'inputDelimiters'
  | 'positiveConstraints'
  | 'brokenBraces'
  | 'sensitivePattern';

export type LabCheckStatus = 'pass' | 'tip' | 'warn';

export interface LabCheckResult {
  id: LabCheckId;
  status: LabCheckStatus;
}

export interface LabEvaluation {
  checks: LabCheckResult[];
  variables: string[];
  characterCount: number;
  approxTokens: number;
}

/** Splits multi-line instructions or constraints into clean items, stripping leading numbering or bullets. */
export function splitLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^(?:[-*•]+|\d+[.)])\s+/, '').trim())
    .filter((line) => line.length > 0);
}

/** Assembles only the non-empty sections of a draft so live previews stay clean while typing. */
export function assembleLabPrompt(draft: LabDraft, labels: PromptSectionLabels): string {
  const sections: string[] = [];
  const add = (heading: string, body: string) => {
    const trimmed = body.trim();
    if (trimmed !== '') sections.push(`## ${heading}\n${trimmed}`);
  };

  add(labels.role, draft.role);
  add(labels.context, draft.context);

  const steps = splitLines(draft.instructions);
  if (steps.length > 0) {
    add(labels.task, steps.map((step, index) => `${index + 1}. ${step}`).join('\n'));
  }

  const validExamples = draft.examples.filter(
    (example) => example.input.trim() !== '' || example.output.trim() !== '',
  );
  if (validExamples.length > 0) {
    add(
      labels.examples,
      validExamples
        .map(
          (example) =>
            `${labels.exampleInput}: ${example.input.trim()}\n${labels.exampleOutput}: ${example.output.trim()}`,
        )
        .join('\n\n'),
    );
  }

  const constraints = splitLines(draft.constraints);
  if (constraints.length > 0) {
    add(labels.constraints, constraints.map((item) => `- ${item}`).join('\n'));
  }

  add(labels.outputFormat, draft.outputFormat);
  add(labels.exitPath, draft.exitPath);
  add(labels.input, draft.input);

  return sections.join('\n\n');
}

/** Formats the draft as a downloadable Markdown document (optional title + assembled prompt). */
export function exportLabMarkdown(draft: LabDraft, labels: PromptSectionLabels): string {
  const body = assembleLabPrompt(draft, labels);
  const title = draft.title.trim();
  if (!title) return body ? `${body}\n` : '';
  return body ? `# ${title}\n\n${body}\n` : `# ${title}\n`;
}

/** Safe ASCII file slug for downloaded .md templates. */
export function toDownloadFilename(title: string, fallback = 'prompt'): string {
  const folded = title
    .normalize('NFC')
    .replace(/[İIı]/g, 'i')
    .replace(/[Çç]/g, 'c')
    .replace(/[Ğğ]/g, 'g')
    .replace(/[Öö]/g, 'o')
    .replace(/[Şş]/g, 's')
    .replace(/[Üü]/g, 'u')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${folded || fallback}.md`;
}

/**
 * Rough, vendor-neutral token estimate from UTF-8 byte length (~3.6 UTF-8 bytes per BPE token on average,
 * accounting for non-ASCII Turkish letters spending more bytes than plain ASCII).
 */
export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (trimmed === '') return 0;
  const bytes = new TextEncoder().encode(trimmed).length;
  return Math.max(1, Math.ceil(bytes / 3.6));
}

/** True when text wraps data in XML-like tags, triple quotes or Markdown code fences. */
export function hasDelimiters(input: string): boolean {
  const trimmed = input.trim();
  if (trimmed === '') return false;
  return (
    /<([A-Za-z_][\w-]*)>[\s\S]*<\/\1>/.test(trimmed) ||
    /"""[\s\S]*"""/.test(trimmed) ||
    /'''[\s\S]*'''/.test(trimmed) ||
    /```[\s\S]*```/.test(trimmed)
  );
}

/** Detects unbalanced `{{` or `}}` braces (ignoring JSON blocks by checking single-line variable-like tokens). */
export function hasBrokenVariableBraces(text: string): boolean {
  const stripped = text.replace(/\{\{\s*[\p{L}\p{N}_]+\s*\}\}/gu, '');
  return /\{\{[^{}\n]*\}(?!\})/.test(stripped) || /(?<!\{)\{[^{}\n]*\}\}/.test(stripped) || /\{\{(?![\s\S]*\}\})/.test(stripped);
}

const NEGATIVE_TR = /\b(yapma(?:yın)?|kullanma(?:yın)?|yazma(?:yın)?|ekleme(?:yin)?|verme(?:yin)?|olmasın|sakın|asla)\b/iu;
const NEGATIVE_EN = /\b(do\s+not|don['’]t|never|avoid|refrain\s+from)\b/iu;

function isMostlyNegative(lines: string[], locale: Locale): boolean {
  if (lines.length === 0) return false;
  const pattern = locale === 'tr' ? NEGATIVE_TR : NEGATIVE_EN;
  const negativeCount = lines.filter((line) => pattern.test(line)).length;
  return negativeCount === lines.length;
}

const EMAIL_PATTERN = /\b[\w.+-]+@[\w-]+\.[a-z]{2,}\b/i;
const KEY_PATTERN = /\b(sk|pk|api|key|token)[-_][A-Za-z0-9]{12,}\b/i;

/** Evaluates a draft against pedagogical quality and safety checks. */
export function evaluateLabDraft(
  draft: LabDraft,
  labels: PromptSectionLabels,
  locale: Locale,
): LabEvaluation {
  const assembled = assembleLabPrompt(draft, labels);
  const steps = splitLines(draft.instructions);
  const constraintLines = splitLines(draft.constraints);
  const checks: LabCheckResult[] = [];

  checks.push({
    id: 'taskPresent',
    status: steps.length > 0 ? 'pass' : 'warn',
  });

  checks.push({
    id: 'roleAndContext',
    status: draft.role.trim() !== '' && draft.context.trim() !== '' ? 'pass' : 'tip',
  });

  checks.push({
    id: 'outputFormat',
    status: draft.outputFormat.trim() !== '' ? 'pass' : 'tip',
  });

  checks.push({
    id: 'exitPath',
    status: draft.exitPath.trim() !== '' ? 'pass' : 'tip',
  });

  if (draft.input.trim() !== '') {
    checks.push({
      id: 'inputDelimiters',
      status: hasDelimiters(draft.input) ? 'pass' : 'warn',
    });
  }

  if (constraintLines.length > 0) {
    checks.push({
      id: 'positiveConstraints',
      status: isMostlyNegative(constraintLines, locale) ? 'tip' : 'pass',
    });
  }

  if (hasBrokenVariableBraces(assembled)) {
    checks.push({
      id: 'brokenBraces',
      status: 'warn',
    });
  }

  if (EMAIL_PATTERN.test(assembled) || KEY_PATTERN.test(assembled)) {
    checks.push({
      id: 'sensitivePattern',
      status: 'warn',
    });
  }

  return {
    checks,
    variables: extractVariables(assembled),
    characterCount: Array.from(assembled).length,
    approxTokens: estimateTokens(assembled),
  };
}

/** A saved draft read back from the database, reduced to the LabDraft shape (strings only). */
export function sanitizeDraft(raw: unknown): LabDraft {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const s = (k: string) => (typeof o[k] === 'string' ? (o[k] as string) : '');
  const examples = Array.isArray(o.examples)
    ? (o.examples as unknown[])
        .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object')
        .slice(0, 6)
        .map((e) => ({ input: typeof e.input === 'string' ? e.input : '', output: typeof e.output === 'string' ? e.output : '' }))
    : [];
  return {
    title: s('title'),
    role: s('role'),
    context: s('context'),
    instructions: s('instructions'),
    examples,
    constraints: s('constraints'),
    outputFormat: s('outputFormat'),
    exitPath: s('exitPath'),
    input: s('input'),
  };
}
