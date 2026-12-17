import { fields, limit, type Summary, type Field } from '../lib/context';
import { candidates, assemble, type Suggestion } from '../lib/semantic';
import type tr from '../i18n/tr/context';

export function initSemantic(root:HTMLElement, t:typeof tr, load:(s:Summary)=>void, hasSummary:()=>boolean) {
  const q = (key:string) => root.querySelector<HTMLElement>('#ai-' + key)!;
  const source = root.querySelector<HTMLTextAreaElement>('#ctx-source')!;
  const run = q('run') as HTMLButtonElement;
  const apply = q('apply') as HTMLButtonElement;
  const stop = q('cancel');
  const status = q('status');
  const list = q('rows');
  const a = t.ai;
  let worker:Worker | undefined;
  let rows:Suggestion[] = [];
  let original = '';
  function clear() {
    rows = [];
    original = '';
    list.replaceChildren();
    q('review').hidden = true;
    status.textContent = '';
  }
  function close() {
    worker?.terminate();
    worker = undefined;
    run.disabled = false;
    run.textContent = a.run;
    stop.hidden = true;
    clear();
  }
  stop.onclick = close;
  root.addEventListener('context:reset', () => {
    if (original !== source.value) {
      if (run.disabled) close();
      else clear();
    }
  });
  function update() {
    const n = rows.filter(r=>r.include).length;
    q('total').textContent = a.selected + ' · ' + n + ' / ' + rows.length;
    apply.disabled = n === 0;
  }
  function render() {
    rows.forEach((row,i)=>{
      const card = document.createElement('article');
      const label = document.createElement('label');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = row.include;
      check.onchange = () => { row.include = check.checked; update(); };
      label.append(check,' ' + (i+1) + '. ' + row.line);
      const select = document.createElement('select');
      select.className = 'input';
      select.setAttribute('aria-label',a.field + ' ' + (i+1));
      select.append(...fields.map(f=>new Option(t.fields[f],f)));
      select.value = row.field;
      select.onchange = () => {
        row.field = select.value as Field;
        row.include = check.checked = true;
        update();
      };
      card.append(label,select);
      if (row.similar >= 0) {
        const note = document.createElement('small');
        note.textContent = a.similar + ' ' + (row.similar+1);
        card.append(note);
      }
      list.append(card);
    });
    list.scrollTop = 0;
    q('review').hidden = false;
    update();
  }
  apply.onclick = () => {
    if (!original || original !== source.value || (hasSummary() && !confirm(t.confirm))) return;
    load(assemble(rows));
    root.querySelector<HTMLTextAreaElement>('#ctx-goal')?.focus();
  };
  function failed() { close(); status.textContent = a.failed; }
  run.onclick = () => {
    clear();
    if (source.value.length > limit) { status.textContent = t.large; return; }
    const { lines, skipped } = candidates(source.value);
    if (!lines.length) { status.textContent = a.empty; return; }
    original = source.value;
    run.disabled = true;
    stop.textContent = a.cancel;
    stop.hidden = false;
    status.textContent = a.loading;
    try {
      worker ??= new Worker(new URL('./semantic.worker.ts', import.meta.url),{type:'module'});
      const active = worker;
      active.onerror = () => { if (active === worker) failed(); };
      active.onmessage = ({data}) => {
        if (active !== worker) return;
        if (data.error) { failed(); return; }
        if (data.progress) { status.textContent = data.progress + ' / ' + lines.length; return; }
        rows = data.rows;
        stop.textContent = a.release;
        run.disabled = false;
        run.textContent = a.again;
        status.textContent = a.skipped + ' · ' + skipped;
        render();
      };
      active.postMessage(lines);
    } catch { failed(); }
  };
}
