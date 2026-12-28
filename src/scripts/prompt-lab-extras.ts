import { copyWithNotice } from './clipboard';
import { enhanceFields } from './text-fields';
/**
 * SyntaPrompt add-ons of the Prompt Laboratuvarı (src/components/lab/LabPaste.astro, LabExtras.astro).
 * The Lab form itself stays in src/scripts/prompt-lab.ts; this script only listens to its `lab:render` event
 * (the current draft) and sends `lab:load-draft` to put a draft into the form.
 * DOM calls and textContent only (no innerHTML); nothing is kept in browser storage. Saving goes to Supabase for
 * signed-in visitors only (lab-store.ts), and the SDK is not loaded without a stored session.
 */
import { prepareTransfer } from '../lib/lab-transfer';
import { compile, listProfiles, type CompiledPrompt } from '../lib/syntaprompt/compiler/index';
import type { CompressionLevel, IRModule } from '../lib/syntaprompt/core/index';
import { hasStoredSession, supabaseConfig } from '../lib/auth-config';
import {
  analyzePaste,
  COMPRESSION_LEVELS,
  draftToModule,
  draftVariables,
  irToDraft,
  isEmptyDraft,
  missingValues,
  moduleToUpm,
  sanitizeDraft,
  simulate,
  storableValues,
  type PasteAnalysis,
} from '../lib/lab-compiler';
import { toDownloadFilename, type LabDraft } from '../lib/prompt-lab';
import { fetchApprovedById } from '../lib/community-api';
import type labTr from '../i18n/tr/lab';
import { communityAddress, MAX_TAGS } from '../lib/community-tags';
import {
  attachCharCounter,
  initCharCounters,
  PROMPT_MAX_CHARS,
  refreshCharCounters,
} from './char-counter';
import { shareState, type LabStore, type SavedSummary, type ShareInfo } from './lab-store';

type X = (typeof labTr)['extras'];
type Tokens = typeof import('../lib/syntaprompt/compiler/tokens');

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: { class?: string; text?: string } = {}, ...children: (Node | string)[]) {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.text !== undefined) node.textContent = props.text;
  node.append(...children);
  return node;
}

function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: A) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function setup(lab: HTMLElement, box: HTMLElement) {
  let x: X;
  try {
    x = JSON.parse(box.dataset.xStrings ?? '') as X;
  } catch {
    return;
  }
  const locale = box.dataset.xLocale ?? 'tr';
  const numberLocale = box.dataset.xNumberLocale ?? 'tr-TR';
  const fallbackName = box.dataset.xFallbackName ?? 'Prompt';
  const q = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = box) => scope.querySelector<T>(sel)!;
  const fmt = (n: number, digits = 0) => n.toLocaleString(numberLocale, { maximumFractionDigits: digits });
  const money = (usd: number | undefined) =>
    usd === undefined
      ? '—'
      : new Intl.NumberFormat(numberLocale, { style: 'currency', currency: 'USD', maximumFractionDigits: usd < 1 ? 4 : 2 }).format(usd);
  const profiles = listProfiles();
  const live = lab.querySelector<HTMLElement>('[data-lab-live]');
  const announce = (text: string) => {
    if (!live) return;
    live.textContent = '';
    setTimeout(() => (live.textContent = text), 60);
  };
  const loadDraft = (draft: LabDraft) => lab.dispatchEvent(new CustomEvent<LabDraft>('lab:load-draft', { detail: draft }));

  const targetEl = q<HTMLSelectElement>('[data-lab-x-target]');
  const compressionEl = q<HTMLSelectElement>('[data-lab-x-compression]');
  const outputEl = q('[data-lab-x-output]');

  let draft: LabDraft | undefined;
  let module: IRModule | undefined;
  let compiled: CompiledPrompt | undefined;
  let values: Record<string, string> = {};
  const sensitive = new Set<string>();
  let shownNames = '';
  let view: 'text' | 'messages' = 'text';
  let tokens: Tokens | undefined;
  // Never reuse an open record or variable values across explicit draft replacements.
  let saved: { reset(): void } | undefined;
  let revision = 0;
  let workspace = 0;
  const changed = () => lab.dispatchEvent(new Event('lab:changed'));
  lab.addEventListener('lab:changed', () => revision++);
  lab.addEventListener('lab:new', () => {
    workspace++;
    revision++;
    values = {};
    sensitive.clear();
    shownNames = '';
    q('[data-lab-x-values]').replaceChildren();
    saved?.reset();
    lab.dispatchEvent(new Event('lab:clean'));
  });
  targetEl.addEventListener('change', changed);
  compressionEl.addEventListener('change', changed);

  // ---------- adapt to a model ----------

  function renderValues() {
    const names = Object.keys(module?.variables ?? {});
    const key = names.join('\u0000');
    q('[data-lab-x-values-box]').hidden = names.length === 0;
    if (key === shownNames) return; // keep focus and typing while the form changes elsewhere
    shownNames = key;
    const container = q('[data-lab-x-values]');
    container.replaceChildren(
      ...names.map((name) => {
        const id = `lab-x-var-${name}`;
        const wrap = el('div', { class: 'field' });
        const label = el('label', { class: 'field__label' }, el('span', { class: 'lab-x-var-name', text: `{{${name}}}` }));
        label.htmlFor = id;
        const input = el('textarea', { class: 'input' });
        input.id = id;
        input.rows = 2;
        input.value = values[name] ?? '';
        input.dataset.var = name;
        const mark = el('input');
        mark.type = 'checkbox';
        mark.checked = sensitive.has(name);
        mark.dataset.sensitive = name;
        const check = el('label', { class: 'lab-x-check' }, mark, x.adapt.markSensitive);
        wrap.append(label, input, check);
        attachCharCounter(input, PROMPT_MAX_CHARS);
        return wrap;
      }),
    );
    enhanceFields(container);
  }

  function currentInputs(): Record<string, string> | undefined {
    if (!module) return undefined;
    const filled = Object.fromEntries(Object.entries(values).filter(([n, v]) => v !== '' && module!.variables[n]));
    return missingValues(module.variables, filled).length === 0 ? filled : undefined;
  }

  const costPanel = q('[data-lab-panel="cost"]');
  const retryBudget = q<HTMLButtonElement>('[data-lab-x-retry]');
  let counts: { level: CompressionLevel; tokens: number; exact: boolean }[] | undefined;
  let calculation = 0;

  function renderOutput() {
    counts = undefined;
    const notes = q('[data-lab-x-notes]');
    const buttons = box.querySelectorAll<HTMLButtonElement>('[data-lab-x-copy], [data-lab-x-download], [data-lab-x-download-upm]');
    if (!draft || !module || isEmptyDraft(draft)) {
      compiled = undefined;
      outputEl.textContent = x.adapt.empty;
      outputEl.toggleAttribute('data-empty', true);
      notes.textContent = '';
      buttons.forEach((b) => (b.disabled = true));
      void renderBudget();
      return;
    }
    const inputs = currentInputs();
    compiled = compile(module, targetEl.value, { compression: compressionEl.value as CompressionLevel, ...(inputs ? { inputs } : {}) });
    outputEl.toggleAttribute('data-empty', false);
    outputEl.textContent = view === 'text' ? compiled.text : JSON.stringify(compiled.messages, null, 2);
    buttons.forEach((b) => (b.disabled = false));
    const list: string[] = [...compiled.warnings];
    const missing = missingValues(module.variables, values);
    if (missing.length) list.unshift(fill(x.adapt.missing, { names: missing.join(', ') }), x.adapt.placeholdersKept);
    const unusable = draftVariables(Object.values(draft).flat().map((v) => (typeof v === 'string' ? v : `${v.input}\n${v.output}`)).join('\n')).unusable;
    if (unusable.length) list.push(fill(x.adapt.unusable, { names: unusable.map((n) => `{{${n}}}`).join(', ') }));
    notes.textContent = list.join(' ');
    void renderBudget();
  }

  // ---------- tokens and cost ----------

  const num = (sel: string) => {
    const v = q<HTMLInputElement>(sel).value;
    return v === '' ? undefined : Number(v);
  };

  async function renderBudget() {
    if (costPanel.hidden) return;
    const request = ++calculation;
    const note = q('[data-lab-x-token-note]');
    retryBudget.hidden = true;
    const body = q('[data-lab-x-levels]');
    const text = q('[data-lab-x-budget]');
    const meter = q<HTMLProgressElement>('[data-lab-x-meter]');
    const ir = module;
    if (!counts) {
      body.replaceChildren();
      text.textContent = '';
      meter.value = 0;
      meter.classList.remove('is-warm', 'is-over');
      if (!ir || !compiled) {
        note.textContent = x.budget.empty;
        return;
      }
      note.textContent = x.budget.loading;
      try {
        tokens ??= await import('../lib/syntaprompt/compiler/tokens');
        if (request !== calculation || costPanel.hidden || module !== ir) return;
        const profile = profiles.find((p) => p.id === targetEl.value) ?? profiles[0]!;
        const inputs = currentInputs();
        const { countTokens } = tokens;
        counts = COMPRESSION_LEVELS.map((level) => ({
          level,
          ...countTokens(compile(ir, profile, { compression: level, ...(inputs ? { inputs } : {}) }).text, profile.family),
        }));
      } catch {
        if (request !== calculation || costPanel.hidden) return;
        note.textContent = x.budget.failed;
        retryBudget.hidden = false;
        return;
      }
      body.replaceChildren(
        ...counts.map((c) => {
          const th = el('th', { text: x.adapt.levels[c.level] });
          th.scope = 'row';
          return el('tr', { class: c.level === compressionEl.value ? 'is-current' : '' }, th, el('td', { text: fmt(c.tokens) }));
        }),
      );
      note.textContent = counts[0]!.exact ? x.budget.exact : x.budget.approx;
    }
    const pin = num('[data-lab-x-pin]');
    const pout = num('[data-lab-x-pout]');
    const b = simulate({
      promptTokens: counts.find((c) => c.level === compressionEl.value)!.tokens,
      outputTokens: num('[data-lab-x-outtok]') ?? 0,
      requestsPerDay: num('[data-lab-x-rpd]') ?? 0,
      contextWindow: num('[data-lab-x-ctx]') ?? 128_000,
      ...(pin !== undefined ? { priceIn: pin } : {}),
      ...(pout !== undefined ? { priceOut: pout } : {}),
    });
    meter.value = Math.min(100, Math.max(0, b.share * 100));
    meter.classList.toggle('is-warm', b.fits && b.share > 0.75);
    meter.classList.toggle('is-over', !b.fits);
    const pct = fmt(b.share * 100, 1);
    text.textContent = [
      fill(b.fits ? x.budget.fits : x.budget.overflows, { n: pct }),
      b.recommended !== compressionEl.value ? fill(x.budget.recommend, { level: x.adapt.levels[b.recommended] }) : '',
      b.perRequest === undefined ? x.budget.noPrice : fill(x.budget.cost, { request: money(b.perRequest), day: money(b.perDay), month: money(b.per30Days) }),
    ]
      .filter(Boolean)
      .join(' ');
  }

  // ---------- follow the form ----------

  lab.addEventListener('lab:render', (event) => {
    draft = (event as CustomEvent<LabDraft>).detail;
    module = draftToModule(draft, locale, fallbackName);
    renderValues();
    renderOutput();
    revision++;
  });

  q('[data-lab-x-values]').addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    changed();
    if (t.dataset.sensitive) {
      if (t.checked) sensitive.add(t.dataset.sensitive);
      else sensitive.delete(t.dataset.sensitive);
      return;
    }
    if (!t.dataset.var) return;
    values[t.dataset.var] = t.value;
    renderOutputSoon();
  });
  const renderOutputSoon = debounce(renderOutput, 150);
  targetEl.addEventListener('change', renderOutput);
  compressionEl.addEventListener('change', renderOutput);
  box.querySelectorAll<HTMLInputElement>('[data-lab-x-view]').forEach((r) =>
    r.addEventListener('change', () => {
      view = r.value === 'messages' ? 'messages' : 'text';
      renderOutput();
    }),
  );
  lab.addEventListener('lab:panel', () => {
    if (!costPanel.hidden) void renderBudget();
  });
  retryBudget.addEventListener('click', () => void renderBudget());
  q('.lab-x-fields--budget').addEventListener('input', () => void renderBudget());

  const copyButton = q<HTMLElement>('[data-lab-x-copy]');
  const outputText = () => (compiled ? (view === 'text' ? compiled.text : JSON.stringify(compiled.messages, null, 2)) : '');
  const baseName = () => toDownloadFilename(draft?.title ?? '').replace(/\.md$/, '');
  copyButton.addEventListener('click', async () => {
    if (!compiled) return;
    if (!await copyWithNotice(copyButton, outputText(), x.adapt.copied)) {
      const range = document.createRange();
      range.selectNodeContents(outputEl);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    }
  });
  q('[data-lab-x-download]').addEventListener('click', () => {
    if (!compiled) return;
    if (view === 'text') download(`${baseName()}.${targetEl.value}.txt`, compiled.text, 'text/plain');
    else download(`${baseName()}.${targetEl.value}.json`, JSON.stringify(compiled.messages, null, 2), 'application/json');
  });
  q('[data-lab-x-download-upm]').addEventListener('click', () => {
    if (module) download(`${baseName()}.upm`, moduleToUpm(module), 'text/plain');
  });

  // ---------- paste an existing prompt ----------

  const paste = document.querySelector<HTMLElement>('[data-lab-x-paste]');
  if (paste) {
    initCharCounters(paste);
    const sourceEl = q<HTMLTextAreaElement>('[data-lab-x-source]', paste);
    const applyBtn = q<HTMLButtonElement>('[data-lab-x-apply]', paste);
    const maxLength = sourceEl.maxLength > 0 ? sourceEl.maxLength : PROMPT_MAX_CHARS;
    let analysis: PasteAnalysis = analyzePaste('');

    const renderPaste = () => {
      analysis = analyzePaste(sourceEl.value);
      const a = analysis;
      const mode = q('[data-lab-x-mode]', paste);
      mode.classList.remove('lab-x-confidence-low');
      mode.textContent =
        a.mode === 'empty'
          ? ''
          : [
              a.mode === 'upm' ? x.paste.modeUpm : x.paste.modeText,
              a.confidence !== undefined ? fill(a.confidence < 0.6 ? x.paste.confidenceLow : x.paste.confidence, { n: Math.round(a.confidence * 100) }) : '',
              sourceEl.value.length >= maxLength ? fill(x.paste.tooLong, { max: fmt(maxLength) }) : '',
            ]
              .filter(Boolean)
              .join(' ');
      if (a.confidence !== undefined && a.confidence < 0.6) mode.classList.add('lab-x-confidence-low');

      const map = q('[data-lab-x-map]', paste);
      map.replaceChildren();
      map.hidden = a.mode !== 'text';
      q('[data-lab-x-legend]', paste).hidden = a.mode !== 'text';
      if (a.mode === 'text') {
        const text = sourceEl.value;
        let at = 0;
        for (const h of a.highlights) {
          map.append(text.slice(at, h.start));
          const part = x.paste.parts[h.part as keyof X['paste']['parts']] ?? h.part;
          const mark = el('mark', { class: `lab-x-part--${h.part}${h.confidence < 0.6 ? ' is-unsure' : ''}`, text: text.slice(h.start, h.end) });
          mark.title = h.confidence < 0.6 ? `${part} (${x.paste.unsure})` : part;
          // Colour is not the only cue: screen readers hear the part name first.
          mark.prepend(el('span', { class: 'visually-hidden', text: `${part}: ` }));
          map.append(mark);
          at = h.end;
        }
        map.append(text.slice(at));
      }

      const diag = q('[data-lab-x-diagnostics]', paste);
      diag.replaceChildren();
      const shown = a.diagnostics.filter((d) => d.severity === 'error');
      if (shown.length) {
        const list = el('ul');
        list.setAttribute('aria-label', x.paste.invalid);
        for (const d of shown) {
          list.append(el('li', { class: 'is-error' }, el('strong', { text: d.code }), `${d.line ? ` (${fill(x.paste.line, { n: d.line })})` : ''}: ${d.message}`));
        }
        diag.append(list);
      }
      applyBtn.disabled = !a.ir;
    };
    const renderPasteSoon = debounce(renderPaste, 200);

    const setSource = (text: string) => {
      sourceEl.value = Array.from(text).slice(0, maxLength).join('');
      refreshCharCounters(paste);
      renderPaste();
    };
    const params = new URLSearchParams(location.search);
    if (!sourceEl.value && location.hash==='#paste' && params.get('sample')==='upm' && !params.has('community')) {
      setSource(paste.getAttribute('data-upm-example') ?? '');
    }
    sourceEl.addEventListener('input', renderPasteSoon);
    const file = q<HTMLInputElement>('[data-lab-x-file]', paste);
    q('[data-lab-x-open]', paste).addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files?.[0];
      if (f) setSource(await f.text());
      file.value = '';
    });
    sourceEl.addEventListener('dragover', (e) => {
      if (e.dataTransfer?.types.includes('Files')) {
        e.preventDefault();
        sourceEl.classList.add('is-dragging');
      }
    });
    sourceEl.addEventListener('dragleave', () => sourceEl.classList.remove('is-dragging'));
    sourceEl.addEventListener('drop', async (e) => {
      sourceEl.classList.remove('is-dragging');
      const f = e.dataTransfer?.files[0];
      if (!f) return;
      e.preventDefault();
      setSource(await f.text());
    });
    applyBtn.addEventListener('click', () => {
      if (!analysis.ir) return;
      if (draft && (draft.title.trim() || !isEmptyDraft(draft)) && !window.confirm(x.paste.replaceConfirm)) return;
      lab.dispatchEvent(new Event('lab:new'));
      loadDraft(irToDraft(analysis.ir));
      changed();
      announce(x.paste.applied);
      lab.dispatchEvent(new CustomEvent<string>('lab:show-panel', { detail: 'build' }));
    });
  }

  // ---------- saved prompts ----------

  saved = supabaseConfig && box.dataset.xSaving === 'on' ? savedPrompts() : undefined;
  if (!saved) q('[data-lab-x-saved-off]').hidden = false;

  function savedPrompts() {
    const on = q('[data-lab-x-saved-on]');
    const off = q('[data-lab-x-saved-off]');
    const form = q<HTMLFormElement>('[data-lab-x-save]');
    const titleEl = q<HTMLInputElement>('[data-lab-x-title]');
    const saveBtn = q<HTMLButtonElement>('[data-lab-x-save-button]');
    const saveNew = q<HTMLButtonElement>('[data-lab-x-save-new]');
    const status = q('[data-lab-x-save-status]');
    const list = q('[data-lab-x-saved-list]');
    const editing = q('[data-lab-x-editing]');
    let store: LabStore | undefined;
    let openId: string | undefined;
    let openTitle = '';

    const say = (text: string, error = false) => {
      status.textContent = text;
      status.classList.toggle('is-error', error);
    };
    const errorText = (err: unknown) => {
      const key = (err as { key?: string }).key as keyof X['saved']['errors'] | undefined;
      if (key === 'limit') return fill(x.saved.errors.limit, { max: 100 });
      return x.saved.errors[key && key in x.saved.errors ? key : 'generic'];
    };
    const showEditing = () => {
      editing.textContent = openId ? fill(x.saved.editing, { title: openTitle }) : '';
      saveNew.hidden = !openId;
    };

    const shareError = q('[data-lab-share-error]');
    q('[data-lab-share-retry]').addEventListener('click', () => void refresh());
    titleEl.addEventListener('input', changed);
    let refreshId = 0;
    async function refresh() {
      const id = ++refreshId;
      shareError.hidden = true;
      if (!store) return;
      list.replaceChildren(el('li', { text: x.saved.loading }));
      let items: SavedSummary[];
      try {
        items = await store.list();
      } catch (err) {
        if (id !== refreshId) return;
        list.replaceChildren();
        say(errorText(err), true);
        return;
      }
      // Share states are extra information: if they cannot be read (e.g. migration not applied yet) the list still shows.
      const states = await store.shares(items.map((i) => i.id)).catch(() => null);
      if (id !== refreshId) return;
      shareError.hidden = states !== null;
      const shares = new Map(states?.map((sh) => [sh.source_id, sh] as const));
      list.replaceChildren(
        ...(items.length
          ? items.map((item) => {
              const button = (text: string, cls: string, run: () => void) => {
                const b = el('button', { class: `btn ${cls} btn--sm`, text });
                b.type = 'button';
                b.addEventListener('click', run);
                return b;
              };
              const share = shares.get(item.id);
              const state = share ? shareState(share) : undefined;
              const date = new Date(item.updated_at).toLocaleString(numberLocale, { dateStyle: 'medium', timeStyle: 'short' });
              const badge = (text: string, kind: string) => el('span', { class: `lab-x-saved__status lab-x-saved__status--${kind}`, text });
              const badges: HTMLElement[] = [];
              if (state) {
                badges.push(badge(fill(x.saved.state[state.kind], { version: state.version }), state.kind === 'live' ? 'approved' : state.kind === 'pending' ? 'pending' : 'rejected'));
                if (state.update === 'pending') badges.push(badge(x.saved.state.updatePending, 'pending'));
                if (state.update === 'rejected') badges.push(badge(x.saved.state.updateRejected, 'rejected'));
              }
              const row = el(
                'li',
                {},
                el('span', { class: 'lab-x-saved__title', text: item.title }),
                ...badges,
                el('span', { class: 'lab-x-saved__date', text: fill(x.saved.updatedAt, { date }) }),
                button(x.saved.open, 'btn--secondary', () => void openSaved(item)),
                ...(states ? [button(share ? x.saved.shareAgain : x.saved.share, 'btn--secondary', () => void shareSaved(item, share))] : []),
                ...(share ? [button(x.saved.withdraw, 'btn--ghost', () => void withdrawShare(item))] : []),
                button(x.saved.remove, 'btn--ghost', () => void removeSaved(item)),
              );
              if (state?.kind === 'live') row.append(el('span', { class: 'lab-x-saved__address', text: fill(x.saved.address, { address: communityAddress(share!.author, share!.slug) }) }));
              if (state?.note) row.append(el('span', { class: 'lab-x-saved__note', text: fill(x.saved.reviewNote, { note: state.note }) }));
              return row;
            })
          : [el('li', { text: x.saved.none })]),
      );
    }

    /** Asks for tags in a dialog; resolves undefined when cancelled. */
    function askTags(item: SavedSummary, share: ShareInfo | undefined): Promise<string[] | undefined> {
      const dialog = q<HTMLDialogElement>('[data-lab-x-share-dialog]');
      const boxes = [...dialog.querySelectorAll<HTMLInputElement>('input[name="tag"]')];
      const live = share && share.status === 'approved' ? share.version : 0;
      q('[data-lab-x-share-title]').textContent = fill(x.saved.shareDialog.title, { title: item.title });
      q('[data-lab-x-share-lead]').textContent = live ? fill(x.saved.shareDialog.updateLead, { version: live }) : x.saved.shareDialog.lead;
      const limit = () => {
        const full = boxes.filter((b) => b.checked).length >= MAX_TAGS;
        for (const b of boxes) b.disabled = full && !b.checked;
      };
      for (const b of boxes) {
        b.checked = share?.tags.includes(b.value) ?? false;
        b.onchange = limit;
      }
      limit();
      dialog.returnValue = '';
      dialog.showModal();
      return new Promise((resolve) => {
        dialog.addEventListener(
          'close',
          () => resolve(dialog.returnValue === 'send' ? boxes.filter((b) => b.checked).map((b) => b.value) : undefined),
          { once: true },
        );
      });
    }

    async function shareSaved(item: SavedSummary, share?: ShareInfo) {
      if (!store) return;
      const tags = await askTags(item, share);
      if (!tags) return;
      try {
        await store.share(item.id, tags);
        say(x.saved.shared);
        await refresh();
      } catch (err) {
        say(errorText(err), true);
      }
    }

    async function withdrawShare(item: SavedSummary) {
      if (!store || !window.confirm(fill(x.saved.withdrawConfirm, { title: item.title }))) return;
      try {
        await store.withdraw(item.id);
        say(x.saved.withdrawn);
        await refresh();
      } catch (err) {
        say(errorText(err), true);
      }
    }

    async function openSaved(item: SavedSummary) {
      if (!store) return;
      if (draft && (draft.title.trim() || !isEmptyDraft(draft)) && !window.confirm(fill(x.saved.openConfirm, { title: item.title }))) return;
      try {
        const requested = ++revision;
        const p = await store.get(item.id);
        if (revision !== requested) return;
        lab.dispatchEvent(new Event('lab:new'));
        openId = p.id;
        openTitle = p.title;
        titleEl.value = p.title;
        values = Object.fromEntries(Object.entries(p.variables ?? {}).filter(([, v]) => typeof v === 'string')) as Record<string, string>;

        if (profiles.some((pr) => pr.id === p.target)) targetEl.value = p.target;
        if ((COMPRESSION_LEVELS as readonly string[]).includes(p.compression)) compressionEl.value = p.compression;
        loadDraft(sanitizeDraft(p.draft));
        showEditing();
        say(fill(x.saved.opened, { title: p.title }));
        lab.dispatchEvent(new CustomEvent<string>('lab:show-panel', { detail: 'build' }));
      } catch (err) {
        say(errorText(err), true);
      }
    }

    async function removeSaved(item: SavedSummary) {
      if (!store || !window.confirm(fill(x.saved.removeConfirm, { title: item.title }))) return;
      try {
        await store.remove(item.id);
        if (openId === item.id) {
          openId = undefined;
          showEditing();
        }
        say(x.saved.removed);
        await refresh();
      } catch (err) {
        say(errorText(err), true);
      }
    }

    async function save(asNew: boolean) {
      if (!store || !draft || !module || saveBtn.disabled) return;
      const startedIn = workspace;
      const savedRevision = revision;
      if (isEmptyDraft(draft)) return say(x.saved.errors.empty, true);
      const title = (titleEl.value.trim() || draft.title.trim()).slice(0, 200);
      if (!title) {
        titleEl.focus();
        return say(x.saved.errors.titleMissing, true);
      }
      if (title.length > 120) return say(x.saved.errors.titleTooLong, true);
      const defs = Object.fromEntries(Object.entries(module.variables).map(([n, d]) => [n, { ...d, sensitive: sensitive.has(n) }]));
      const input = {
        title,
        draft,
        // Values of variables marked sensitive never leave the browser.
        variables: storableValues(defs, values),
        target: targetEl.value,
        compression: compressionEl.value,
      };
      saveBtn.disabled = saveNew.disabled = true;
      say(x.saved.saving);
      try {
        const updating = !!openId && !asNew;
        const row = updating ? await store.update(openId!, input) : await store.create(input);
        if (workspace !== startedIn) return await refresh();
        if (savedRevision === revision) {
          if (![...sensitive].some((name) => values[name])) lab.dispatchEvent(new Event('lab:clean'));
          titleEl.value = row.title;
        }
        say(updating ? x.saved.updatedOk : x.saved.savedOk);
        openId = row.id;
        openTitle = row.title;
        showEditing();
        await refresh();
      } catch (err) {
        say(errorText(err), true);
      } finally {
        saveBtn.disabled = saveNew.disabled = false;
      }
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      void save(false);
    });
    saveNew.addEventListener('click', () => void save(true));

    // Without a stored session the SDK is not loaded (CLAUDE.md).
    if (!hasStoredSession()) off.hidden = false;
    else {
      void (async () => {
        const [{ getSupabase }, { LabStore: Store }] = await Promise.all([import('../lib/supabase'), import('./lab-store')]);
        const client = getSupabase();
        const candidate = client ? new Store(client) : undefined;
        if (!candidate || !(await candidate.signedIn().catch(() => false))) {
          off.hidden = false;
          return;
        }
        store = candidate;
        on.hidden = false;
        await refresh();
      })();
    }

    return {
      reset() {
        openId = undefined;
        openTitle = '';
        titleEl.value = '';
        say('');
        showEditing();
      },
    };
  }

  lab.dispatchEvent(new Event('lab:refresh'));
  const initialRevision = revision;
  const template = new URLSearchParams(location.search).get('template');
  const opener = window.opener;
  if (opener && template && location.hash === '#adapt') {
    const receive = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== opener || event.data?.type !== 'lab:fields') return;
      window.removeEventListener('message', receive);
      if (!draft || revision !== initialRevision || isEmptyDraft(draft)) return;
      const fields = event.data.fields;
      if (!fields || typeof fields !== 'object' || !Object.values(fields).every((v) => typeof v === 'string')) return;
      const transfer = prepareTransfer(draft, fields);
      lab.dispatchEvent(new Event('lab:new'));
      values = transfer.values;
      for (const [key, value] of Object.entries(values)) if (value.trim()) sensitive.add(key);
      loadDraft(transfer.draft);
      changed();
    };
    window.addEventListener('message', receive);
    opener.postMessage({ type: 'lab:ready', template, panel: 'adapt' }, location.origin);
  }

  // ?community=<id>[&version=<n>] (from the Community page): load that approved share, or one of its versions.
  const params = new URLSearchParams(window.location.search);
  const communityId = params.get('community');
  const communityVersion = Number.parseInt(params.get('version') ?? '', 10);
  if (communityId && supabaseConfig) {
    void fetchApprovedById(supabaseConfig, communityId, Number.isInteger(communityVersion) ? communityVersion : undefined)
      .then((shared) => {
        if (!shared || initialRevision !== revision || !draft || !isEmptyDraft(draft)) return;
        lab.dispatchEvent(new Event('lab:new'));
        if (profiles.some((pr) => pr.id === shared.target)) targetEl.value = shared.target;
        loadDraft({ ...shared.draft, title: shared.draft.title || shared.title });
        if (location.hash === '#arena') {
          lab.dispatchEvent(new Event('arena:community'));
        } else {
          lab.dispatchEvent(new CustomEvent<string>('lab:show-panel', { detail: 'build' }));
        }
      })
      .catch(() => undefined);
  }


}

export function initPromptLabExtras() {
  const lab = document.querySelector<HTMLElement>('[data-prompt-lab]');
  const box = document.querySelector<HTMLElement>('[data-lab-x]');
  if (lab && box) setup(lab, box);
}
