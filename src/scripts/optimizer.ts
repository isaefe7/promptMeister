import { MAX_TEXT, MODELS, cost, optimise, plan, splitToBudget, type Counter } from '../lib/optimizer';
import { copyText } from './clipboard';
import type tr from '../i18n/tr/optimizer';

function save(name: string, text: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function initOptimizer() {
  const root = document.querySelector<HTMLElement>('[data-opt]');
  if (!root) return;
  const t: typeof tr = JSON.parse(root.dataset.opt!);
  const q = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>('[data-' + name + ']')!;
  const input = (name: string) => q<HTMLInputElement>(name);
  const num = (name: string) => input(name).valueAsNumber;
  const put = (name: string, text: string) => { q(name).textContent = text; };
  const locale = document.documentElement.lang;
  const fmt = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });
  const money = (n: number) => n.toLocaleString(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 8 });
  const source = q<HTMLTextAreaElement>('source');
  const output = q<HTMLTextAreaElement>('output');
  const part = q<HTMLTextAreaElement>('part');
  const model = () => MODELS[Number(input('model').value)] ?? MODELS[0];
  const run = q<HTMLButtonElement>('run');
  const size = input('size');
  const meter = q<HTMLProgressElement>('meter');
  let revision = 0;
  let count: Counter | undefined;
  let chunks: ReturnType<typeof splitToBudget> = [];
  let index = 0;
  let before = 0;
  let after = 0;

  function resetParts() {
    chunks = [];
    part.value = '';
    q('parts').hidden = true;
    put('part-label', '');
    put('part-status', '');
  }

  const warn = (event: BeforeUnloadEvent) => event.preventDefault();
  function guardSource() {
    if (source.value.trim() && source.value !== t.example) window.addEventListener('beforeunload', warn);
    else window.removeEventListener('beforeunload', warn);
  }

  function invalidate() {
    revision++;
    run.disabled = false;
    count = undefined;
    q('results').hidden = true;
    output.value = '';
    q('repeats').replaceChildren();
    put('message', '');
    put('copy-status', '');
    resetParts();
  }

  function prices() {
    const rates = [num('in-rate'), num('out-rate'), num('requests')];
    if (!rates.every(v => Number.isFinite(v) && v >= 0) || !input('requests').checkValidity()) {
      put('cost', '');
      return;
    }
    const calc = (n: number) => cost(n + num('history'), num('reserve'), num('in-rate'), num('out-rate'));
    const comparison = (times: number) => money(calc(before) * times) + ' → ' + money(calc(after) * times);
    put('cost', t.per + ' · ' + comparison(1) + ' / ' + t.month + ' · ' + comparison(30 * num('requests')));
  }

  function balance() {
    const data = plan(num('window'), num('history'), num('reserve'), before, after);
    if (!['window', 'reserve', 'history'].every(key => input(key).validity.valid) || data.available < 1) {
      put('message', t.invalid);
      q('results').hidden = true;
      return false;
    }
    if (!count) return true;
    q('results').hidden = false;
    put('before', fmt(before));
    put('after', fmt(after));
    put('saving', fmt(data.saved) + ' (' + fmt(data.percent) + '%)');
    put('balance-label', data.remaining < 0 ? t.overflow : t.remaining);
    put('balance', fmt(Math.abs(data.remaining)));
    put('message', data.remaining < 0 ? t.exceeds : t.fits);
    meter.value = Math.min(1, data.used / num('window'));
    meter.toggleAttribute('data-over', data.remaining < 0);
    q('balance').toggleAttribute('data-over', data.remaining < 0);
    put('breakdown', [t.input + ' ' + fmt(after), t.history + ' ' + fmt(num('history')),
      t.reserve + ' ' + fmt(num('reserve')), t.used + ' ' + fmt(data.used) + ' / ' + fmt(num('window'))].join(' · '));
    size.max = String(data.available);
    size.value = String(Math.min(4000, data.available));
    resetParts();
    prices();
    return true;
  }

  async function analyse() {
    invalidate();
    const current = revision;
    const text = source.value;
    if (!text.trim()) return put('message', t.empty);
    if (Array.from(text).length > MAX_TEXT) return put('message', t.tooLong);
    if (!balance()) return;
    put('message', t.running);
    run.disabled = true;
    try {
      const { countTokens } = await import('../lib/syntaprompt/compiler/tokens');
      if (current !== revision) return;
      const profile = model();
      const measure = (s: string) => countTokens(s, profile.family).tokens;
      const proposal = optimise(text, input('dedupe').checked, input('shorten').checked);
      before = measure(text);
      after = proposal.text === text ? before : measure(proposal.text);
      count = measure;
      output.value = proposal.text;
      put('estimate', profile.family === 'gpt' ? t.exact : t.estimate);
      put('summary', fmt(proposal.repeats.length) + ' ' + t.repeats + ' · ' + fmt(proposal.edited) + ' ' + t.edited);
      const list = q('repeats');
      for (const repeat of proposal.repeats) {
        const item = document.createElement('li');
        item.textContent = t.lines + ' ' + repeat.line + ' (' + t.first + ' ' + repeat.first + ') — ' + repeat.text;
        list.append(item);
      }
      list.hidden = !proposal.repeats.length;
      balance();
    } catch {
      invalidate();
      put('message', t.failed);
    } finally {
      if (current === revision) run.disabled = false;
    }
  }

  function replace(text: string) {
    if (source.value && text !== source.value && !confirm(t.replace)) return;
    invalidate();
    source.value = text;
    source.setSelectionRange(0, 0);
    source.scrollTop = 0;
    guardSource();
    source.focus({ preventScroll: true });
    if (text) void analyse();
    return true;
  }

  root.addEventListener('optimizer:import', event => {
    const text = (event as CustomEvent<string>).detail;
    if (typeof text === 'string' && text.length <= MAX_TEXT && replace(text)) {
      root.closest('[data-prompt-lab]')?.dispatchEvent(new CustomEvent('lab:show-panel', { detail: 'optimize' }));
    }
  });

  source.addEventListener('input', () => {
    guardSource();
    invalidate();
  });
  run.onclick = async () => {
    await analyse();
    if (!q('results').hidden) q('results').querySelector('dl')?.scrollIntoView({ block: 'nearest' });
  };
  q('clear').onclick = () => replace('');
  q('example').onclick = () => replace(t.example);
  q('draft').onclick = () => {
    const compiled = document.querySelector<HTMLElement>('[data-lab-x-output]:not([data-empty])');
    if (!compiled?.textContent) return put('message', t.noDraft);
    replace(compiled.textContent);
  };
  const file = input('file');
  q('open').onclick = () => file.click();
  file.onchange = async () => {
    const entry = file.files?.[0];
    file.value = '';
    if (!entry) return;
    const previous = revision;
    try {
      if (entry.size > MAX_TEXT * 4 || !/\.(upm|txt|md|markdown)$/i.test(entry.name)) throw Error();
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await entry.arrayBuffer());
      if (!text.trim() || Array.from(text).length > MAX_TEXT || text.includes('\0')) throw Error();
      const prompt = /\.upm$/i.test(entry.name) ? (await import('../lib/upm-bridge')).upmText(text) : text;
      if (prompt.length>MAX_TEXT) throw Error('size');
      if (revision === previous) replace(prompt);
    } catch {
      if (revision === previous) put('message', t.badFile);
    }
  };
  input('model').onchange = () => {
    const profile = model();
    input('window').value = String(profile.window);
    input('window').readOnly = !!profile.output;
    input('reserve').max = String(profile.output || 10000000);
    const ref = q<HTMLAnchorElement>('reference');
    ref.hidden = !profile.url;
    ref.href = profile.url;
    put('max', profile.output ? t.max + ' · ' + fmt(profile.output) + '. ' : '');
    input('in-rate').value = '';
    input('out-rate').value = '';
    if (count || run.disabled) void analyse();
  };
  for (const toggle of ['shorten', 'dedupe']) input(toggle).onchange = () => {
    if (count || run.disabled) void analyse();
  };
  for (const key of ['window', 'reserve', 'history']) input(key).oninput = () => { if (count) balance(); };
  for (const key of ['requests', 'in-rate', 'out-rate']) input(key).oninput = prices;
  for (const [key, area, status] of [['copy', output, 'copy-status'], ['part-copy', part, 'part-status']] as const) {
    q(key).onclick = async () => {
      const ok = await copyText(area.value);
      if (!ok) { area.focus(); area.select(); }
      put(status, ok ? t.copied : t.manual);
    };
  }
  q('upm').onclick = async()=>{
    const text = output.value;
    try { save('prompt-meister.upm',(await import('../lib/upm-bridge')).textUpm(text)); }
    catch { put('message',t.upmError); }
  };
  q('download').onclick = () => save('prompt-meister.txt', output.value);
  function show(i: number) {
    const item = chunks[i];
    if (!item) return;
    index = i;
    q('parts').hidden = false;
    part.value = item.text;
    put('part-label', t.part + ' ' + (index + 1) + ' / ' + chunks.length + ' · ' + fmt(item.tokens) + ' token');
    put('part-status', '');
    q<HTMLButtonElement>('prev').disabled = index === 0;
    q<HTMLButtonElement>('next').disabled = index === chunks.length - 1;
  }
  size.oninput = resetParts;
  q('split').onclick = () => {
    if (!count || !size.reportValidity()) return;
    try {
      chunks = splitToBudget(output.value, size.valueAsNumber, count);
      show(0);
    } catch {
      resetParts();
      put('part-label', t.splitError);
    }
  };
  q('prev').onclick = () => show(index - 1);
  q('next').onclick = () => show(index + 1);
  q('all').onclick = () => save('prompt-meister-parts.txt',
    chunks.map((chunk, i) => '--- ' + t.part + ' ' + (i + 1) + ' / ' + chunks.length + ' ---\n' + chunk.text).join('\n\n'));
}
