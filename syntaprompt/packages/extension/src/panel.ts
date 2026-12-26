/** The in-page panel: pick a module, fill its variables, compile for the site's model, insert. Lives in a closed shadow root. */
import { compile, listProfiles, parsePrompt } from '@syntaprompt/compiler';
import { check, fromIR, serialize, type CompressionLevel, type UpmDocument } from '@syntaprompt/core';
import { improve as analyse, MIN_LENGTH, PART_KEYS, type PartKey } from './improve.js';
import css from './panel.css?inline';
import { messages, resolveLang, type Messages } from './i18n.js';
import type { Site } from './sites.js';
import type { RecentModule, Settings, Store } from './store.js';

export interface PanelHost {
  site: Site | undefined;
  store: Store;
  /** Inserts text into the chat box; resolves false when no box was found. */
  insert(text: string): boolean;
  copy(text: string): Promise<void>;
  /** Text in the chat box, or undefined when no box was found. */
  readComposer(): string | undefined;
  /** Replaces the chat box text; false when no box was found or it did not change. */
  replace(text: string): boolean;
  /** Asks the background for Prompt Meister data; undefined when the build has no Prompt Meister connection. */
  meister?: <T>(request: object) => Promise<{ ok: true; data: T } | { ok: false; error: string }>;
  /** Diagnostics report for this page (message box detection), as plain data. */
  diagnose?: () => object;
}

export interface Panel {
  element: HTMLElement;
  open(): void;
  close(): void;
  isOpen(): boolean;
  /** Loads a module from file text (a .upm, or a raw prompt that is parsed). */
  load(source: string, fileName?: string): Promise<void>;
  /** Reads the chat box and shows the "improve this prompt" view. */
  improve(): void;
}

declare const __SHADOW_MODE__: ShadowRootMode | undefined;


const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const isUpm = (s: string) => s.replace(/^﻿/, '').trimStart().startsWith('---');

interface Loaded {
  document: UpmDocument;
  source: string;
  note?: string;
}

/** A .upm module, or a raw prompt parsed into one. Throws with readable diagnostics. */
export function loadModule(source: string, t: Messages = messages('en')): Loaded {
  if (!isUpm(source)) {
    const p = parsePrompt(source);
    return { document: p.document, source: p.upm, note: t.parsedNote(Math.round(p.confidence * 100)) };
  }
  const r = check(source.replace(/^﻿/, '').trimStart());
  if (!r.ok || !r.document) {
    const errors = r.diagnostics.filter((d) => d.severity === 'error').map((d) => (d.line ? t.line(d.line) : '') + d.message);
    throw new Error(`${t.notUpm}\n${errors.join('\n')}`);
  }
  return { document: r.document, source };
}

/** Required variables without a value or default. */
export function missingValues(doc: UpmDocument, values: Record<string, string>): string[] {
  return Object.entries(doc.meta.variables ?? {})
    .filter(([n, d]) => !values[n] && d.default === undefined && d.required !== false)
    .map(([n]) => n);
}

export function createPanel(host: PanelHost): Panel {
  const element = document.createElement('syntaprompt-panel');
  // Closed, so the page's scripts cannot reach into the panel; the dev build opens it for the end-to-end test.
  const root = element.attachShadow({ mode: typeof __SHADOW_MODE__ !== 'undefined' ? __SHADOW_MODE__ : 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  root.adoptedStyleSheets = [sheet];

  let current: Loaded | undefined;
  let values: Record<string, string> = {};
  let target = host.site?.target ?? 'generic';
  let compression: CompressionLevel = 'none';
  let keepSensitive = false;
  let t: Messages = messages(resolveLang('auto'));
  const LEVEL_NAMES = () => t.levels;
  const setLang = (lang: Settings['lang'] | undefined) => {
    t = messages(resolveLang(lang));
    root.querySelector('.close')?.setAttribute('aria-label', t.close);
  };

  root.innerHTML = `
  <section class="panel" role="dialog" aria-label="SyntaPrompt" hidden>
    <header>
      <span class="mark"><i>Synta</i><b>Prompt</b></span>
      <button type="button" class="close" aria-label="${t.close}">×</button>
    </header>
    <div class="body"></div>
    <p class="status" role="status" aria-live="polite"></p>
  </section>`;
  void host.store.settings().then((st) => setLang(st.lang));
  host.store.onSettings((st) => setLang(st.lang));
  const panel = root.querySelector<HTMLElement>('.panel')!;
  const body = root.querySelector<HTMLElement>('.body')!;
  const status = root.querySelector<HTMLElement>('.status')!;
  const say = (text: string, kind: 'ok' | 'error' | '' = '') => {
    status.textContent = text;
    status.className = `status ${kind}`;
  };

  // Keystrokes in the panel must not reach the chat site's shortcuts (Enter would send the message).
  for (const type of ['keydown', 'keyup', 'keypress']) {
    panel.addEventListener(type, (e) => {
      if ((e as KeyboardEvent).key === 'Escape' && type === 'keydown') close();
      e.stopPropagation();
    });
  }
  root.querySelector('.close')!.addEventListener('click', () => close());
  // One delegated listener for the variable fields (the module view is re-rendered on every load).
  body.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (!current) return;
    if (el.id === 'keep') {
      keepSensitive = el.checked;
      void persist();
      return;
    }
    if (!el.dataset.var) return;
    values[el.dataset.var] = el.value;
    void persist();
    refresh();
  });

  async function showPicker() {
    current = undefined;
    const recent = await host.store.recent();
    const settings = await host.store.settings();
    setLang(settings.lang);
    body.innerHTML = `
      ${
        host.site
          ? `<div class="row"><button type="button" class="primary" id="improve">${t.improveButton}</button></div>
             <p class="hint">${esc(t.improveHint(host.site.name))}</p>`
          : ''
      }
      ${
        host.meister
          ? `<h3>Prompt Meister</h3><div class="row"><button type="button" data-meister="community">${t.community}</button><button type="button" data-meister="saved">${t.savedShort}</button></div>`
          : ''
      }
      <p class="lead">${t.lead}</p>
      <label class="sr" for="paste">${t.pasteLabel}</label>
      <textarea id="paste" rows="6" placeholder="${t.pastePlaceholder}"></textarea>
      <div class="row"><button type="button" class="primary" id="use">${t.use}</button><button type="button" id="pick">${t.pickFile}</button></div>
      <input type="file" id="file" accept=".upm,.md,.txt" hidden>
      ${
        recent.length
          ? `<h3>${t.recent}</h3><ul class="recent">${recent
              .map((r) => `<li><button type="button" data-id="${esc(r.id)}">${esc(r.name)}</button><button type="button" class="forget" data-forget="${esc(r.id)}" aria-label="${esc(t.forgetLabel(r.name))}">${t.forget}</button></li>`)
              .join('')}</ul>`
          : ''
      }
      ${host.site ? `<label class="check"><input type="checkbox" id="float"${settings.floatButton ? ' checked' : ''}> ${t.floatToggle}</label>` : ''}
      ${host.diagnose ? `<div class="row"><button type="button" id="diag" class="forget">${t.diagnostics}</button></div>` : ''}`;
    const paste = body.querySelector<HTMLTextAreaElement>('#paste')!;
    body.querySelector('#use')!.addEventListener('click', () => void load(paste.value));
    const file = body.querySelector<HTMLInputElement>('#file')!;
    body.querySelector('#pick')!.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files?.[0];
      if (f) await load(await f.text(), f.name);
    });
    body.querySelectorAll<HTMLButtonElement>('[data-id]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = recent.find((x: RecentModule) => x.id === b.dataset.id);
        if (r) void load(r.source);
      }),
    );
    body.querySelectorAll<HTMLButtonElement>('[data-forget]').forEach((b) =>
      b.addEventListener('click', async () => {
        await host.store.forget(b.dataset.forget!);
        await showPicker();
      }),
    );
    body.querySelector('#improve')?.addEventListener('click', () => improveView());
    body.querySelector('#diag')?.addEventListener('click', () => diagnoseView());
    body.querySelectorAll<HTMLButtonElement>('[data-meister]').forEach((b) =>
      b.addEventListener('click', () => void meisterView(b.dataset.meister as 'community' | 'saved')),
    );
    const float = body.querySelector<HTMLInputElement>('#float');
    float?.addEventListener('change', () => void host.store.saveSettings({ floatButton: float.checked }));
    paste.focus();
  }

  function compiled(): { text: string; missing: string[]; warnings: string[] } {
    const doc = current!.document;
    const missing = missingValues(doc, values);
    const filled = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== ''));
    const c = compile(doc, target, { compression, ...(missing.length ? {} : { inputs: filled }) });
    return { text: c.text, missing, warnings: c.warnings };
  }

  function refresh() {
    const { text, missing, warnings } = compiled();
    body.querySelector<HTMLElement>('#preview')!.textContent = text;
    const insert = body.querySelector<HTMLButtonElement>('#insert')!;
    insert.disabled = missing.length > 0;
    body.querySelector<HTMLElement>('#missing')!.textContent = missing.length ? t.toFill(missing.join(', ')) : warnings.join(' ');
  }

  function showModule(note?: string) {
    const doc = current!.document;
    const vars = Object.entries(doc.meta.variables ?? {});
    const steps = doc.meta.steps?.length ?? 0;
    body.innerHTML = `
      <h2>${esc(doc.meta.name)}</h2>
      <p class="meta">${esc(doc.meta.description ?? '')}${steps ? esc(t.workflow(steps)) : ''}${note ? ` ${esc(note)}` : ''}</p>
      <div class="grid">
        <label>Model<select id="target">${listProfiles()
          .map((p) => `<option value="${esc(p.id)}"${p.id === target ? ' selected' : ''}>${esc(p.name)}</option>`)
          .join('')}</select></label>
        <label>${t.compression}<select id="compression">${(Object.keys(LEVEL_NAMES()) as CompressionLevel[])
          .map((l) => `<option value="${l}"${l === compression ? ' selected' : ''}>${LEVEL_NAMES()[l]}</option>`)
          .join('')}</select></label>
      </div>
      ${
        vars.length
          ? `<div class="vars">${vars
              .map(([n, d]) => {
                const id = `v-${n}`;
                const ph = d.default !== undefined ? esc(t.defaultValue(String(d.default))) : '';
                const v = esc(values[n] ?? '');
                const field =
                  d.type === 'enum' && d.enum
                    ? `<select id="${id}" data-var="${esc(n)}"><option value="">${ph || t.choose}</option>${d.enum
                        .map((o) => `<option${String(o) === values[n] ? ' selected' : ''}>${esc(String(o))}</option>`)
                        .join('')}</select>`
                    : d.type === 'text' || d.type === 'json' || d.type === 'list'
                      ? `<textarea id="${id}" data-var="${esc(n)}" rows="3" placeholder="${ph}">${v}</textarea>`
                      : `<input id="${id}" data-var="${esc(n)}" value="${v}" placeholder="${ph}"${d.sensitive ? ' type="password" autocomplete="off"' : ''}>`;
                return `<label for="${id}"><span class="vn">${esc(n)}</span>${d.description && d.description !== n ? ` <small>${esc(d.description)}</small>` : ''}${
                  d.sensitive ? ` <small class="sens">${t.sensitive}</small>` : ''
                }${field}</label>`;
              })
              .join('')}</div>
            <label class="check"><input type="checkbox" id="keep"${keepSensitive ? ' checked' : ''}> ${t.keepSensitive}</label>`
          : ''
      }
      <p id="missing" class="hint"></p>
      <details><summary>${t.preview}</summary><pre id="preview"></pre></details>
      <div class="row">
        <button type="button" class="primary" id="insert">${t.insert}</button>
        <button type="button" id="copy">${t.copy}</button>
        <button type="button" id="other">${t.other}</button>
      </div>`;

    body.querySelector<HTMLSelectElement>('#target')!.addEventListener('change', (e) => {
      target = (e.target as HTMLSelectElement).value;
      refresh();
    });
    body.querySelector<HTMLSelectElement>('#compression')!.addEventListener('change', (e) => {
      compression = (e.target as HTMLSelectElement).value as CompressionLevel;
      refresh();
    });
    body.querySelector('#insert')!.addEventListener('click', () => {
      const { text, missing } = compiled();
      if (missing.length) return;
      if (host.insert(text)) {
        close();
      } else say(t.noComposerInsert, 'error');
    });
    body.querySelector('#copy')!.addEventListener('click', async () => {
      await host.copy(compiled().text);
      say(t.copied, 'ok');
    });
    body.querySelector('#other')!.addEventListener('click', () => void showPicker());
    refresh();
    body.querySelector<HTMLElement>('[data-var]')?.focus();
  }

  async function persist() {
    if (!current) return;
    const defs = current.document.meta.variables ?? {};
    const kept = Object.fromEntries(Object.entries(values).filter(([n]) => defs[n] && (keepSensitive || !defs[n]!.sensitive)));
    await host.store.saveValues(current.document.meta.id, kept);
  }

  /** Rewrites the chat box text for the chosen model, after showing what is missing. */
  function improveView() {
    const raw = host.readComposer();
    current = undefined;
    open();
    if (raw === undefined) {
      body.innerHTML = `<p class="lead">${esc(t.noComposer)}</p>`;
      return;
    }
    if (raw.trim().length < MIN_LENGTH) {
      body.innerHTML = `<p class="lead">${esc(t.tooShort(MIN_LENGTH, host.site?.name ?? t.yourModel))}</p>`;
      return;
    }
    let original = raw;
    let replaced = false;
    const render = () => {
      const r = analyse(original, target, compression);
      if (!r) {
        body.innerHTML = `<p class="lead">${esc(t.cannotParse)}</p>`;
        return;
      }
      const checks = PART_KEYS.map((k) => {
        const has = r.present[k];
        return `<li class="${has ? 'ok' : 'miss'}"><span class="pn">${esc(t.parts[k].name)}</span><span class="ps">${has ? t.present : t.missing}</span>${
          !has && r.missing.includes(k) ? `<span class="pt">${esc(t.parts[k].tip)}</span>` : ''
        }</li>`;
      }).join('');
      body.innerHTML = `
        <h2>${t.improveTitle}</h2>
        <p class="meta">${esc(t.improveMeta(Math.round(r.confidence * 100)))} ${r.missing.length ? esc(t.improveMissing) : esc(t.improveComplete)}</p>
        <ul class="checks">${checks}</ul>
        <div class="grid">
          <label>Model<select id="target">${listProfiles()
            .map((p) => `<option value="${esc(p.id)}"${p.id === target ? ' selected' : ''}>${esc(p.name)}</option>`)
            .join('')}</select></label>
          <label>${t.compression}<select id="compression">${(Object.keys(LEVEL_NAMES()) as CompressionLevel[])
            .map((l) => `<option value="${l}"${l === compression ? ' selected' : ''}>${LEVEL_NAMES()[l]}</option>`)
            .join('')}</select></label>
        </div>
        ${r.variables.length ? `<p class="hint">${esc(t.variablesLeft(r.variables.join(', ')))}</p>` : ''}
        ${r.warnings.length ? `<p class="hint">${r.warnings.map(esc).join(' ')}</p>` : ''}
        <details open><summary>${t.rewritten}</summary><pre id="preview"></pre></details>
        <div class="row">
          <button type="button" class="primary" id="replace">${t.replace}</button>
          <button type="button" id="copy">${t.copy}</button>
          ${replaced ? `<button type="button" id="undo">${t.undo}</button>` : ''}
          <button type="button" id="keep">${t.keepModule}</button>
        </div>`;
      body.querySelector<HTMLElement>('#preview')!.textContent = r.text;
      body.querySelector<HTMLSelectElement>('#target')!.addEventListener('change', (e) => {
        target = (e.target as HTMLSelectElement).value;
        render();
      });
      body.querySelector<HTMLSelectElement>('#compression')!.addEventListener('change', (e) => {
        compression = (e.target as HTMLSelectElement).value as CompressionLevel;
        render();
      });
      body.querySelector('#replace')!.addEventListener('click', () => {
        if (host.replace(r.text)) {
          replaced = true;
          render();
          say(t.replaced, 'ok');
        } else say(t.replaceFailed, 'error');
      });
      body.querySelector('#copy')!.addEventListener('click', async () => {
        await host.copy(r.text);
        say(t.copied, 'ok');
      });
      body.querySelector('#undo')?.addEventListener('click', () => {
        if (host.replace(original)) {
          replaced = false;
          render();
          say(t.undone, 'ok');
        }
      });
      body.querySelector('#keep')!.addEventListener('click', async () => {
        const doc = fromIR(r.ir);
        await host.store.remember({ id: doc.meta.id, name: doc.meta.name, source: serialize(doc) });
        say(t.kept, 'ok');
      });
    };
    render();
  }

  /** Community prompts or the signed-in user's saved Lab prompts, opened like a .upm module. */
  async function meisterView(source: 'community' | 'saved') {
    if (!host.meister) return;
    current = undefined;
    const heading = source === 'community' ? t.community : t.saved;
    body.innerHTML = `<h2>${heading}</h2><p class="meta">${t.loading}</p>`;
    const r = await host.meister<{ id: string; title: string; author?: string; date: string }[]>({ type: 'meister:list', source });
    if (!r.ok) {
      body.innerHTML = `<h2>${heading}</h2><p class="lead">${esc(t.meisterErrors[r.error] ?? t.listFailed)}</p>
        <div class="row">${r.error === 'auth' ? `<button type="button" class="primary" id="signin">${t.signIn}</button>` : ''}<button type="button" id="back">${t.back}</button></div>`;
      body.querySelector('#signin')?.addEventListener('click', () => void host.meister!({ type: 'meister:open-options' }));
      body.querySelector('#back')!.addEventListener('click', () => void showPicker());
      return;
    }
    const items = r.data;
    body.innerHTML = `<h2>${heading}</h2>
      ${items.length ? `<label class="sr" for="mq">${t.search}</label><input id="mq" type="search" placeholder="${t.searchPlaceholder}">` : ''}
      <ul class="recent" id="mlist"></ul>
      ${items.length ? '' : `<p class="lead">${source === 'community' ? t.noCommunity : t.noSaved}</p>`}
      <div class="row"><button type="button" id="back">${t.back}</button></div>`;
    const list = body.querySelector<HTMLElement>('#mlist')!;
    const render = (q: string) => {
      const needle = q.toLocaleLowerCase(t === messages('tr') ? 'tr-TR' : undefined);
      list.replaceChildren(
        ...items
          .filter((i) => !needle || `${i.title} ${i.author ?? ''}`.toLocaleLowerCase(t === messages('tr') ? 'tr-TR' : undefined).includes(needle))
          .map((i) => {
            const li = document.createElement('li');
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = i.author ? `${i.title} — ${i.author}` : i.title;
            b.addEventListener('click', async () => {
              say(t.opening);
              const got = await host.meister!<{ title: string; upm: string }>({ type: 'meister:get', source, id: i.id });
              if (got.ok) await load(got.data.upm);
              else say(t.meisterErrors[got.error] ?? t.openFailed, 'error');
            });
            li.append(b);
            return li;
          }),
      );
    };
    render('');
    body.querySelector<HTMLInputElement>('#mq')?.addEventListener('input', (e) => render((e.target as HTMLInputElement).value));
    body.querySelector('#back')!.addEventListener('click', () => void showPicker());
  }

  /** What the extension sees on this page, to report a site that does not work. */
  function diagnoseView() {
    if (!host.diagnose) return;
    current = undefined;
    const report = JSON.stringify(host.diagnose(), null, 2);
    body.innerHTML = `<h2>${t.diagnostics}</h2>
      <p class="meta">${esc(t.diagIntro)}</p>
      <pre id="report"></pre>
      <div class="row">
        <button type="button" class="primary" id="copy-report">${t.copyReport}</button>
        <button type="button" id="test">${t.testInsert}</button>
        <button type="button" id="back">${t.back}</button>
      </div>`;
    body.querySelector<HTMLElement>('#report')!.textContent = report;
    body.querySelector('#copy-report')!.addEventListener('click', async () => {
      await host.copy(report);
      say(t.reportCopied, 'ok');
    });
    body.querySelector('#test')!.addEventListener('click', () => {
      const ok = host.insert(t.testText);
      say(ok ? t.testOk : t.testFailed, ok ? 'ok' : 'error');
      body.querySelector<HTMLElement>('#report')!.textContent = JSON.stringify({ ...host.diagnose!(), insertTest: ok }, null, 2);
    });
    body.querySelector('#back')!.addEventListener('click', () => void showPicker());
  }

  async function load(source: string, fileName?: string) {
    say('');
    if (!source.trim()) {
      open();
      say(t.pasteFirst, 'error');
      return;
    }
    try {
      current = loadModule(source, t);
    } catch (err) {
      open();
      say(`${fileName ? `${fileName}: ` : ''}${(err as Error).message}`, 'error');
      return;
    }
    const doc = current.document;
    values = await host.store.values(doc.meta.id);
    await host.store.remember({ id: doc.meta.id, name: doc.meta.name, source: current.source });
    open();
    showModule(current.note);
  }

  /** Shows the panel. From the toolbar button (picker = true) it starts at the module list unless a module is open. */
  function open({ picker = false } = {}) {
    if (!element.isConnected) document.documentElement.append(element);
    const wasHidden = panel.hidden;
    panel.hidden = false;
    say('');
    if (!current && (picker ? wasHidden : !body.childElementCount)) void showPicker();
  }
  function close() {
    panel.hidden = true;
  }

  return { element, open: () => open({ picker: true }), close, isOpen: () => !panel.hidden, load, improve: improveView };
}
