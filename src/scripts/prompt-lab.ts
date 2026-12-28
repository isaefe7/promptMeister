import { enhanceFields } from './text-fields';
/**
 * Browser logic for Prompt Laboratuvarı (src/views/PromptLabView.astro).
 * - Runs strictly in memory in the browser tab: no server calls, no cookies, no localStorage.
 * - Uses textContent and DOM element creation only (never innerHTML or inline style attributes, preserving CSP).
 */
import type { Locale } from '../i18n/config';
import type { PromptSectionLabels } from '../lib/prompt';
import {
  EMPTY_LAB_DRAFT,
  assembleLabPrompt,
  evaluateLabDraft,
  exportLabMarkdown,
  hasDelimiters,
  toDownloadFilename,
  type LabCheckId,
  type LabCheckStatus,
  type LabDraft,
} from '../lib/prompt-lab';
import {
  attachCharCounter,
  initCharCounters,
  PROMPT_MAX_CHARS,
  refreshCharCounters,
} from './char-counter';

export interface LabTemplateItem {
  key: string;
  title: string;
  draft: LabDraft;
}

export interface LabClientStrings {
  locale: Locale;
  intlLocale: string;
  labels: PromptSectionLabels;
  emptyOutput: string;
  statsTemplate: string;
  noVariables: string;
  defaultInputTag: string;
  exampleInputLabel: string;
  exampleOutputLabel: string;
  removeExample: string;
  loadedTemplate: string;
  replaceConfirm: string;
  clearedAnnouncement: string;
  statusLabels: Record<LabCheckStatus, string>;
  checks: Record<LabCheckId, Record<LabCheckStatus, string>>;
}

const MAX_EXAMPLES = 6;
const TEMPLATE_NAME_TOKEN = '{name}';
const INDEX_TOKEN = '{index}';

function parseJson<T>(raw: string | undefined): T | undefined {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

function setupLab(root: HTMLElement) {
  const strings = parseJson<LabClientStrings>(root.dataset.strings);
  const templates = parseJson<LabTemplateItem[]>(root.dataset.templates) ?? [];
  const workspace = root.querySelector<HTMLElement>('[data-lab-workspace]');
  const form = root.querySelector<HTMLFormElement>('[data-lab-form]');
  const starterSelect = root.querySelector<HTMLSelectElement>('[data-lab-starter]');
  const loadBtn = root.querySelector<HTMLButtonElement>('[data-lab-load]');
  const clearBtn = root.querySelector<HTMLButtonElement>('[data-lab-clear]');
  const addExampleBtn = root.querySelector<HTMLButtonElement>('[data-lab-add-example]');
  const examplesContainer = root.querySelector<HTMLElement>('[data-lab-examples]');
  const wrapInputBtn = root.querySelector<HTMLButtonElement>('[data-lab-wrap-input]');
  const outputPre = root.querySelector<HTMLElement>('[data-lab-output]');
  const statsSpan = root.querySelector<HTMLElement>('[data-lab-stats]');
  const copyBtn = root.querySelector<HTMLButtonElement>('[data-copy]');
  const downloadBtn = root.querySelector<HTMLButtonElement>('[data-lab-download]');
  const varsList = root.querySelector<HTMLElement>('[data-lab-variables]');
  const varsEmpty = root.querySelector<HTMLElement>('[data-lab-no-variables]');
  const checklistEl = root.querySelector<HTMLElement>('[data-lab-checklist]');
  const liveStatus = root.querySelector<HTMLElement>('[data-lab-live]');

  if (
    !strings ||
    !workspace ||
    !form ||
    !starterSelect ||
    !examplesContainer ||
    !outputPre ||
    !statsSpan ||
    !downloadBtn ||
    !varsList ||
    !varsEmpty ||
    !checklistEl
  ) {
    return;
  }

  const numberFormat = new Intl.NumberFormat(strings.intlLocale);
  const byKey = new Map(templates.map((item) => [item.key, item]));

  const field = (name: keyof Omit<LabDraft, 'examples'>) =>
    form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-lab-field="${name}"]`);

  let announceTimer: number | undefined;
  const announce = (text: string) => {
    if (!liveStatus) return;
    window.clearTimeout(announceTimer);
    liveStatus.textContent = '';
    announceTimer = window.setTimeout(() => {
      liveStatus.textContent = text;
    }, 60);
  };

  let exampleCounter = 0;

  const renumberExamples = () => {
    const rows = Array.from(examplesContainer.querySelectorAll<HTMLElement>('[data-example-row]'));
    rows.forEach((row, idx) => {
      const n = numberFormat.format(idx + 1);
      const inLabel = row.querySelector<HTMLLabelElement>('[data-example-in-label]');
      const outLabel = row.querySelector<HTMLLabelElement>('[data-example-out-label]');
      if (inLabel) inLabel.textContent = strings.exampleInputLabel.split(INDEX_TOKEN).join(n);
      if (outLabel) outLabel.textContent = strings.exampleOutputLabel.split(INDEX_TOKEN).join(n);
    });
    if (addExampleBtn) addExampleBtn.disabled = rows.length >= MAX_EXAMPLES;
  };

  const addExampleRow = (initial = { input: '', output: '' }) => {
    const currentRows = examplesContainer.querySelectorAll('[data-example-row]').length;
    if (currentRows >= MAX_EXAMPLES) return;
    exampleCounter += 1;
    const idBase = `lab-ex-${exampleCounter}`;

    const row = document.createElement('div');
    row.className = 'lab-example';
    row.dataset.exampleRow = 'true';

    const inWrap = document.createElement('div');
    inWrap.className = 'field';
    const inLabel = document.createElement('label');
    inLabel.className = 'field__label';
    inLabel.htmlFor = `${idBase}-in`;
    inLabel.dataset.exampleInLabel = 'true';
    const inArea = document.createElement('textarea');
    inArea.className = 'input';
    inArea.id = `${idBase}-in`;
    inArea.rows = 2;
    inArea.value = initial.input;
    inArea.dataset.exampleInput = 'true';
    inWrap.append(inLabel, inArea);
    attachCharCounter(inArea, PROMPT_MAX_CHARS);

    const outWrap = document.createElement('div');
    outWrap.className = 'field';
    const outLabel = document.createElement('label');
    outLabel.className = 'field__label';
    outLabel.htmlFor = `${idBase}-out`;
    outLabel.dataset.exampleOutputLabel = 'true';
    outLabel.dataset.exampleOutLabel = 'true';
    const outArea = document.createElement('textarea');
    outArea.className = 'input';
    outArea.id = `${idBase}-out`;
    outArea.rows = 2;
    outArea.value = initial.output;
    outArea.dataset.exampleOutput = 'true';
    outWrap.append(outLabel, outArea);
    attachCharCounter(outArea, PROMPT_MAX_CHARS);

    const actions = document.createElement('div');
    actions.className = 'lab-example__actions';
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn--ghost btn--sm';
    removeBtn.textContent = strings.removeExample;
    removeBtn.addEventListener('click', () => {
      markDirty(true);
      row.remove();
      renumberExamples();
      render();
    });
    actions.append(removeBtn);

    row.append(inWrap, outWrap, actions);
    examplesContainer.append(row);
    enhanceFields(row);
    renumberExamples();
  };

  let dirty = false;
  const warnOnLeave = (event: BeforeUnloadEvent) => {
    event.preventDefault();
  };
  function markDirty(next: boolean) {
    dirty = next;
    if (dirty) window.addEventListener('beforeunload', warnOnLeave);
    else window.removeEventListener('beforeunload', warnOnLeave);
  }
  root.addEventListener('lab:clean', () => markDirty(false));
  root.addEventListener('lab:changed', () => markDirty(true));

  const readDraft = (): LabDraft => {
    const examples = Array.from(examplesContainer.querySelectorAll<HTMLElement>('[data-example-row]')).map((row) => ({
      input: row.querySelector<HTMLTextAreaElement>('[data-example-input]')?.value ?? '',
      output: row.querySelector<HTMLTextAreaElement>('[data-example-output]')?.value ?? '',
    }));
    return {
      title: field('title')?.value ?? '',
      role: field('role')?.value ?? '',
      context: field('context')?.value ?? '',
      instructions: field('instructions')?.value ?? '',
      examples,
      constraints: field('constraints')?.value ?? '',
      outputFormat: field('outputFormat')?.value ?? '',
      exitPath: field('exitPath')?.value ?? '',
      input: field('input')?.value ?? '',
    };
  };

  const writeDraft = (draft: LabDraft) => {
    const set = (name: keyof Omit<LabDraft, 'examples'>, value: string) => {
      const control = field(name);
      if (control) control.value = value;
    };
    set('title', draft.title);
    set('role', draft.role);
    set('context', draft.context);
    set('instructions', draft.instructions);
    set('constraints', draft.constraints);
    set('outputFormat', draft.outputFormat);
    set('exitPath', draft.exitPath);
    set('input', draft.input);

    examplesContainer.replaceChildren();
    for (const example of draft.examples) {
      addExampleRow(example);
    }
    renumberExamples();
    refreshCharCounters(form);
  };

  const syncTemplateUrl = (templateKey: string, removeCommunity = true) => {
    const url = new URL(window.location.href);
    if (templateKey || removeCommunity) url.searchParams.delete('community');
    if (templateKey && byKey.has(templateKey)) url.searchParams.set('template', templateKey);
    else url.searchParams.delete('template');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);

    document.querySelectorAll<HTMLAnchorElement>('[data-lang-switcher] a[hreflang]').forEach((link) => {
      const target = new URL(link.href);
      if (templateKey && byKey.has(templateKey)) target.searchParams.set('template', templateKey);
      else target.searchParams.delete('template');
      link.href = target.href;
    });
  };

  const render = () => {
    const draft = readDraft();
    const assembled = assembleLabPrompt(draft, strings.labels);
    const evaluation = evaluateLabDraft(draft, strings.labels, strings.locale);
    const hasContent = assembled !== '';

    outputPre.textContent = hasContent ? assembled : strings.emptyOutput;
    outputPre.toggleAttribute('data-empty', !hasContent);

    statsSpan.textContent = strings.statsTemplate
      .replace('{chars}', numberFormat.format(evaluation.characterCount))
      .replace('{tokens}', numberFormat.format(evaluation.approxTokens));

    if (copyBtn) {
      copyBtn.dataset.copyText = assembled;
      copyBtn.disabled = !hasContent;
    }
    downloadBtn.disabled = !hasContent;

    if (evaluation.variables.length > 0) {
      varsEmpty.hidden = true;
      varsList.hidden = false;
      varsList.replaceChildren(
        ...evaluation.variables.map((name) => {
          const item = document.createElement('li');
          item.className = 'lab-var';
          item.textContent = `{{${name}}}`;
          return item;
        }),
      );
    } else {
      varsList.replaceChildren();
      varsList.hidden = true;
      varsEmpty.hidden = false;
    }

    // Lets the add-ons (src/scripts/prompt-lab-extras.ts) follow the draft without reading the form themselves.
    root.dispatchEvent(new CustomEvent<LabDraft>('lab:render', { detail: draft }));

    checklistEl.replaceChildren(
      ...evaluation.checks.map((check) => {
        const li = document.createElement('li');
        li.className = `lab-check lab-check--${check.status}`;

        const badge = document.createElement('span');
        badge.className = `lab-check__badge lab-check__badge--${check.status}`;
        badge.textContent = strings.statusLabels[check.status];

        const text = document.createElement('span');
        text.className = 'lab-check__text';
        text.textContent = strings.checks[check.id][check.status];

        li.append(badge, text);
        return li;
      }),
    );
  };

  let currentTemplate = '';
  const applyStarter = (key: string, shouldAnnounce: boolean) => {
    if (shouldAnnounce) {
      const hasWork = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')]
        .some((control) => control.value.trim());
      if ((hasWork || dirty) && !window.confirm(strings.replaceConfirm)) {
        starterSelect.value = currentTemplate;
        return false;
      }
      root.dispatchEvent(new Event('lab:new'));
    }
    currentTemplate = key;
    const match = byKey.get(key);
    if (match) {
      starterSelect.value = match.key;
      writeDraft(match.draft);
      syncTemplateUrl(match.key);
      render();
      if (shouldAnnounce) {
        announce(strings.loadedTemplate.split(TEMPLATE_NAME_TOKEN).join(match.title));
      }
      return;
    }
    starterSelect.value = '';
    writeDraft(EMPTY_LAB_DRAFT);
    syncTemplateUrl('');
    render();
    if (shouldAnnounce) announce(strings.clearedAnnouncement);
  };

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', () => {
    markDirty(true);
    render();
  });

  loadBtn?.addEventListener('click', () => {
    applyStarter(starterSelect.value, true);
  });

  clearBtn?.addEventListener('click', () => {
    if (applyStarter('', true) === false) return;
    field('title')?.focus();
  });

  addExampleBtn?.addEventListener('click', () => {
    markDirty(true);
    addExampleRow();
    const inputs = examplesContainer.querySelectorAll<HTMLTextAreaElement>('[data-example-input]');
    inputs[inputs.length - 1]?.focus();
    render();
  });

  wrapInputBtn?.addEventListener('click', () => {
    const inputControl = field('input');
    if (!inputControl) return;
    markDirty(true);
    const tag = strings.defaultInputTag;
    const current = inputControl.value.trim();
    if (current === '') {
      inputControl.value = `<${tag}>\n{{${tag}}}\n</${tag}>`;
    } else if (!hasDelimiters(current)) {
      inputControl.value = `<${tag}>\n${current}\n</${tag}>`;
    }
    refreshCharCounters(form);
    render();
    inputControl.focus();
  });

  downloadBtn.addEventListener('click', () => {
    const draft = readDraft();
    const markdown = exportLabMarkdown(draft, strings.labels);
    if (!markdown.trim()) return;
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = toDownloadFilename(draft.title);
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // Add-ons put a draft into the form (a pasted prompt split into parts, a saved prompt) with this event.
  root.addEventListener('lab:load-draft', (event) => {
    currentTemplate = '';
    const draft = (event as CustomEvent<LabDraft>).detail;
    starterSelect.value = '';
    writeDraft(draft);
    syncTemplateUrl('');
    render();
  });

  root.addEventListener('lab:refresh', render);
  initCharCounters(form);

  // Load ?template=<translationKey> when opened from a Prompt Library card.
  const requestedTemplate = new URLSearchParams(window.location.search).get('template') ?? '';
  workspace.hidden = false;
  if (requestedTemplate && byKey.has(requestedTemplate)) {
    applyStarter(requestedTemplate, false);
  } else {
    syncTemplateUrl('', false);
    render();
  }
}

export function initPromptLab() {
  document.querySelectorAll<HTMLElement>('[data-prompt-lab]').forEach(setupLab);
}
