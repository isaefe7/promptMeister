import { copyWithNotice } from './clipboard';
import { refreshFieldCount } from './text-fields';
import { setupReview } from './arena-review';
import { catalog, rateFor } from '../lib/arena-pricing';
import { setupCost } from './arena-cost';
import { LOCAL_TEMPERATURE, generateLocal, localModels, modelCapacity } from '../lib/ollama';
import { hasStoredSession, supabaseConfig } from '../lib/auth-config';
import type strings from '../i18n/tr/arena';

export function initArena() {
  const root = document.querySelector<HTMLElement>('[data-arena]')!;
  const t: typeof strings = JSON.parse(root.dataset.arena!);
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const button = (selector: string) => get<HTMLButtonElement>(selector);
  const prompt = get<HTMLTextAreaElement>('#arena-prompt');
  const copy = button('[data-arena-copy]');
  const find = button('[data-find]');
  const run = button('[data-run]');
  const stop = button('[data-stop]');
  const notice = get('[data-notice]');
  const progress = get('[data-progress]');
  const comparison = get('[data-comparison]');
  const modes = [...root.querySelectorAll<HTMLButtonElement>('[data-mode]')];
  const models = [...root.querySelectorAll('select')];
  const cards = [...comparison.querySelectorAll('article')];
  const consent = get<HTMLInputElement>('[data-consent]');
  const review = setupReview(root,t);
  const blind = get<HTMLInputElement>('[data-blind]');
  const manual = button('[data-review-manual]');
  const entries = [...root.querySelectorAll<HTMLElement>('[data-manual] article')];
  function syncManual() {
    manual.disabled = entries.some(entry => !entry.querySelector('textarea')!.value.trim());
    get('[data-review-hint]').hidden = !manual.disabled;
  }
  get('[data-manual]').addEventListener('input', syncManual);
  manual.onclick = () => {
    review(prompt.value, entries.map((entry,i) => {
      const [name,settings] = entry.querySelectorAll('input');
      return {
        name: name.value.trim() || t.original + ' ' + (i ? 'B' : 'A'),
        settings: settings.value,
        text: entry.querySelector('textarea')!.value,
        warning: '',
      };
    }), () => manual.focus());
  };

  function finishComparison(input: string, complete: boolean) {
    progress.textContent = complete ? t.done : t.issue;
    const show = () => { comparison.hidden = false; };
    if (!blind.checked) return show();
    review(input, cards.map(card => ({
      name: card.querySelector('h3')!.textContent!,
      settings: [card.querySelector('[data-params]')!.textContent,card.querySelector('[data-counts]')!.textContent].join(' · '),
      text: card.querySelector('[data-answer]')!.textContent!,
      warning: card.querySelector('[data-state]')!.textContent!,
    })), () => { show(); run.focus(); });
  }
  const updateCost = setupCost(root,t);
  let cloud = false;
  let connected = false;

  function populate(names: string[]) {
    const previous = models.map(m => m.value);
    models.forEach((m,i) => {
      m.replaceChildren();
      for (const id of names) m.add(new Option(cloud ? rateFor(id)?.name ?? id : id, id));
      if (previous.every(name => names.includes(name))) m.value = previous[i];
      else m.selectedIndex = i;
    });
  }
  let active: AbortController | undefined;

  function sync() {
    const busy = !!active;
    const valid = !!prompt.value.trim();
    prompt.readOnly = busy;
    consent.disabled = busy;
    blind.disabled = busy;
    get('[data-budget]').hidden = !cloud;
    get('[data-cloud]').hidden = !cloud || connected;
    get('[data-permission]').hidden = !cloud || !connected;
    run.hidden = cloud && !connected;
    if (cloud) updateCost(prompt.value,models.map(m => m.value));
    copy.disabled = !valid;
    stop.hidden = !busy;
    find.disabled = busy;
    button('[data-arena-clear]').disabled = busy;
    for (const mode of modes) mode.disabled = busy;
    for (const model of models) model.disabled = busy || !model.options.length;
    run.disabled = busy || !valid || (cloud && (!connected || !consent.checked || prompt.value.length > 6000)) || !models.every(m => m.value) || models[0].value === models[1].value;
  }

  modes.forEach((mode, i) => mode.onclick = () => {
    modes.forEach(m => m.setAttribute('aria-pressed', String(mode === m)));
    get('[data-manual]').hidden = i !== 0;
    get('[data-local]').hidden = i === 0;
    if (i && cloud !== (i === 2)) {
      cloud = i === 2;
      get('[data-info]').hidden = cloud;
      connected = false;
      find.textContent = cloud ? t.discover : t.find;
      run.textContent = cloud ? t.send : t.run;
      populate(cloud ? catalog.map(m => m.id) : []);
      progress.textContent = '';
      consent.checked = false;
      resetResults();
      sync();
    }
  });
  consent.onchange = sync;
  prompt.oninput = () => { notice.textContent = ''; consent.checked = false; sync(); };
  models.forEach(m => m.onchange = () => { consent.checked = false; sync(); });
  copy.onclick = async () => {
    if (!await copyWithNotice(copy, prompt.value, t.copied, t.failed)) prompt.select();
  };

  for (const link of document.querySelectorAll<HTMLButtonElement>('[data-to-arena]')) {
    link.onclick = () => {
      if (!root.contains(link)) document.querySelector<HTMLAnchorElement>('[data-lab-nav-link="arena"]')!.click();
      if (active) return;
      const source = document.querySelector(link.dataset.toArena === 'build' ? '[data-lab-output]' : '[data-lab-x-output]');
      if (!source?.textContent || source.hasAttribute('data-empty')) {
        notice.textContent = t.empty;
        return;
      }
      if (prompt.value && prompt.value !== source.textContent && !confirm(t.replace)) return;
      consent.checked = false;
      prompt.value = source.textContent;
      refreshFieldCount(prompt);
      notice.textContent = '';
      sync();
      prompt.focus();
    };
  }

  function resetResults() {
    comparison.hidden = true;
    comparison.querySelectorAll('h3,p').forEach(el => el.textContent = '');
  }
  button('[data-arena-clear]').onclick = () => {
    if (!confirm(t.confirm)) return;
    root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type]),textarea').forEach(el => el.value = '');
    root.querySelectorAll('textarea').forEach(refreshFieldCount);
    blind.checked = false;
    syncManual();
    connected = false;
    populate(cloud ? catalog.map(m => m.id) : []);
    consent.checked = false;
    notice.textContent = progress.textContent = '';
    resetResults();
    sync();
    prompt.focus();
  };

  // A delayed transfer must never replace a prompt the visitor has started editing.
  const accept = (text: unknown) => {
    if (location.hash !== '#arena' || active || prompt.value || typeof text !== 'string') return;
    consent.checked = false;
    prompt.value = text;
    refreshFieldCount(prompt);
    sync();
  };
  document.querySelector('[data-prompt-lab]')?.addEventListener('arena:community', () => {
    accept(document.querySelector('[data-lab-output]:not([data-empty])')?.textContent);
  });
  const template = new URLSearchParams(location.search).get('template');
  const opener = window.opener;
  if (location.hash === '#arena' && opener && template) {
    const receive = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== opener || event.data?.type !== 'arena:prompt') return;
      window.removeEventListener('message', receive);
      accept(event.data.prompt);
    };
    window.addEventListener('message', receive);
    window.setTimeout(() => window.removeEventListener('message', receive), 30000);
    opener.postMessage({ type: 'lab:ready', template, panel: 'arena' }, location.origin);
  }

  stop.onclick = () => active?.abort();
  window.addEventListener('pagehide', () => active?.abort());
  async function execute(task: (signal: AbortSignal) => Promise<void>, failure: string) {
    if (active) return;
    active = new AbortController();
    sync();
    try {
      await task(active.signal);
    } catch {
      if (get('[data-sent]').textContent) comparison.hidden = false;
      progress.textContent = active.signal.aborted ? t.cancel : failure;
      for (const state of comparison.querySelectorAll('[data-state]')) {
        if (state.textContent === t.waiting || state.textContent === t.busy) state.textContent = t.cancel;
      }
    } finally {
      active = undefined;
      sync();
    }
  }
  find.onclick = () => execute(async signal => {
    connected = false;
    if (!cloud) populate([]);
    consent.checked = false;
    progress.textContent = t.search;
    if (cloud) {
      const response = await fetch('/api/arena/', {signal:AbortSignal.any([signal, AbortSignal.timeout(10000)]),redirect:'error'});
      if (!response.ok) throw Error();
      const {models: list} = await response.json();
      if (!Array.isArray(list) || list.length < 2) throw Error();
      populate(list.map(item => item.provider + '/' + item.model));
      connected = true;
      progress.textContent = hasStoredSession() && supabaseConfig ? t.choose : t.login;
      return;
    }
    const names = [...new Set(await localModels(AbortSignal.any([signal, AbortSignal.timeout(10000)])))];
    populate(names);
    progress.textContent = names.length < 2 ? t.few : t.choose;
  }, cloud ? t.unavailable : t.offline);

  run.onclick = () => execute(async signal => {
    const names = models.map(m => m.value);
    const input = prompt.value;
    progress.textContent = t.busy;
    if (cloud) {
      if (!connected || !consent.checked) return;
      consent.checked = false;
      if (!supabaseConfig || !hasStoredSession()) { progress.textContent = t.login; return; }
      const { getSupabase } = await import('../lib/supabase');
      const token = (await getSupabase()?.auth.getSession())?.data.session?.access_token;
      if (!token) { progress.textContent = t.login; return; }
      progress.textContent = t.busy;
      const response = await fetch('/api/arena/', {
        method:'POST', redirect:'error', credentials:'omit',
        signal:AbortSignal.any([signal,AbortSignal.timeout(65000)]),
        headers:{authorization:'Bearer ' + token, 'content-type':'application/json'},
        body:JSON.stringify({prompt:input, models:names}),
      });
      if (!response.ok) {
        if (response.status === 429) {
          const { reason } = await response.json();
          progress.textContent = reason === 'budget' ? t.budgetSpent : t.quota;
          return;
        }
        progress.textContent = response.status === 401 ? t.login :
          response.status === 400 ? t.invalid : t.unavailable;
        return;
      }
      const {results,params} = await response.json();
      resetResults();
      get('[data-sent]').textContent = input;
      let complete = true;
      cards.forEach((card,i) => {
        const result = results[i];
        card.querySelector('h3')!.textContent = names[i];
        if (!result?.complete) complete = false;
        card.querySelector('[data-state]')!.textContent = !result ? t.error : result.complete ? '' : t.partial;
        if (!result) return;
        card.querySelector('[data-params]')!.textContent =
          result.version + ' · ' + t.defaults + ' · ' + t.limit + ' ' + params.max_output_tokens;
        card.querySelector('[data-answer]')!.textContent = result.output;
        card.querySelector('[data-counts]')!.textContent =
          t.tokens + ' ' + (result.inputTokens || '—') + ' / ' + (result.outputTokens || '—');
      });
      finishComparison(input,complete);
      return;
    }
    const check = AbortSignal.any([signal, AbortSignal.timeout(15000)]);
    const capacity = Math.min(...await Promise.all(names.map(name => modelCapacity(name, check))));
    const limit = Math.min(1024, Math.floor(capacity / 4));
    if (new TextEncoder().encode(input).length + limit + 256 > capacity) {
      progress.textContent = t.large;
      return;
    }
    resetResults();
    get('[data-sent]').textContent = input;
    cards.forEach((card,i) => {
      card.querySelector('h3')!.textContent = names[i];
      card.querySelector('[data-params]')!.textContent =
        t.temp + ' ' + LOCAL_TEMPERATURE + ' · ' + t.ctx + ' ' + capacity + ' · ' + t.limit + ' ' + limit;
      card.querySelector('[data-state]')!.textContent = t.waiting;
    });
    comparison.hidden = blind.checked;
    let complete = true;
    // Serial execution avoids requiring both models to fit in memory at once.
    for (const [i,card] of cards.entries()) {
      signal.throwIfAborted();
      const state = card.querySelector('[data-state]')!;
      state.textContent = t.busy;
      progress.textContent = blind.checked ? t.busy : names[i] + ' · ' + t.busy;
      try {
        const result = await generateLocal(names[i], input, capacity, limit,
          AbortSignal.any([signal, AbortSignal.timeout(300000)]));
        signal.throwIfAborted();
        card.querySelector('[data-answer]')!.textContent = result.text;
        card.querySelector('[data-counts]')!.textContent =
          t.tokens + ' ' + (result.input || '—') + ' / ' + (result.output || '—');
        state.textContent = result.complete ? '' : t.partial;
        if (!result.complete) complete = false;
      } catch {
        signal.throwIfAborted();
        complete = false;
        state.textContent = t.error;
      }
    }
    finishComparison(input,complete);
  }, cloud ? t.unavailable : t.unsupported);
  sync();
}
