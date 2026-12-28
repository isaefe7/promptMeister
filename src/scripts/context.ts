import { refreshFieldCount } from './text-fields';
import { fields, emptySummary, extract, continuation, conversations, parseSession, size, limit, maxVersions, type Version, type Session } from '../lib/context';
import { initContextNav } from './context-nav';
import { initWorkflow } from './workflow';
import { initProjects } from './projects';
import { initSemantic } from './semantic-ui';
import { copyWithNotice } from './clipboard';
import type tr from '../i18n/tr/context';

function download(name: string, text: string, type: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function initContext() {
  const root = document.querySelector<HTMLElement>('[data-context]');
  if (!root) return;
  const t: typeof tr = JSON.parse(root.dataset.context!);
  const q = <T extends HTMLElement = HTMLElement>(key: string) => root.querySelector<T>('#ctx-' + key)!;
  const area = (key: string) => q<HTMLTextAreaElement>(key);
  const name = q<HTMLInputElement>('name');
  const source = area('source');
  const out = area('out');
  const file = q<HTMLInputElement>('file');
  const chat = q<HTMLSelectElement>('chat');
  const versions = q<HTMLSelectElement>('versions');
  const plan = q<HTMLInputElement>('plan');
  const budget = q<HTMLInputElement>('budget');
  const style = q<HTMLSelectElement>('style');
  const format = () => style.value === 'text' ? 'text' : 'markdown';
  let history: Version[] = [];
  let chats: ReturnType<typeof conversations> = [];
  let revision = 0;
  const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
  initContextNav(root);
  const workflow = initWorkflow(root,t,()=>current().summary,()=>changed(true,false),download);
  function sessionData():Session {
    return { workflow:workflow.get(), format:'prompt-meister/context-1', current:current(), plan:plan.checked, versions:history, budget:budget.valueAsNumber, style:format() };
  }
  const projects = initProjects(root,t,sessionData,restoreSession,resetDraft,summary=>{
    for (const key of fields) {
      area(key).value = summary[key];
      refreshFieldCount(area(key));
    }
    changed();
    projects.render();
  },()=>{ if (!source.value) window.removeEventListener('beforeunload',warn); });
  function changed(persist=true,resetPrompt=true) {
    if (resetPrompt) workflow.invalidate();
    if (persist) projects.edited();
    revision++;
    root!.dispatchEvent(new Event('context:reset'));
    window.addEventListener('beforeunload', warn);
    q('result').hidden = q('excluded').hidden = true;
    out.value = '';
    for (const key of ['info','status','count','copied','list']) q(key).textContent = '';
  }
  root.addEventListener('input', event => {
    if (event.target instanceof Element && event.target.closest('#ctx-nav, #workflow, .semantic, #projects select, #pm-tasks')) return;
    if (event.target !== file && event.target !== chat && event.target !== versions) changed(event.target !== source);
    if (event.target === area('next') || event.target === area('done')) projects.render();
    if (event.target === source && size(current().summary)) q('info').textContent = t.stale;
  });
  function current(): Version {
    const summary = emptySummary();
    for (const key of fields) summary[key] = area(key).value;
    return { title: name.value, at: new Date().toISOString(), summary };
  }
  function valid(where: string) {
    const s = current().summary;
    if (size(s) > limit || !fields.some(key => s[key].trim())) {
      q(where).textContent = size(s) > limit ? t.large : t.empty;
      return false;
    }
    return true;
  }
  function load(v: Pick<Version, 'title' | 'summary'>) {
    changed();
    name.value = v.title;
    for (const key of fields) {
      area(key).value = v.summary[key];
      refreshFieldCount(area(key));
    }
    projects.render();
  }
  function refresh() {
    versions.replaceChildren(...history.map((v,i) => new Option(
      (history.length-i) + ' · ' + new Date(v.at).toLocaleString(document.documentElement.lang) + ' ' + v.title, String(i))));
    q('history').hidden = !history.length;
  }
  function replaceAll() {
    return !(workflow.get() || source.value || size(current().summary) || name.value || history.length) || confirm(t.confirm);
  }
  function fill(text: string, title = '') {
    if (text.length > limit) { q('info').textContent = t.large; return; }
    if (source.value && !confirm(t.confirm)) return;
    source.value = text;
    refreshFieldCount(source);
    if (title && !name.value) name.value = title;
    changed(false);
    if (size(current().summary)) q('info').textContent = t.stale;
  }
  initSemantic(root, t, summary => load({ title:name.value, summary }), () => !!size(current().summary));
  q('example').onclick = () => fill(t.example);
  q('clear').onclick = () => {
    if (!projects.canSwitch() || !replaceAll()) return;
    projects.detach();
    resetDraft();
  };
  function resetDraft() {
    workflow.restore();
    budget.value = '1500';
    style.value = 'markdown';
    source.value = '';
    refreshFieldCount(source);
    load({ title:'', summary:emptySummary() });
    plan.checked = false;
    history = [];
    chats = [];
    chat.replaceChildren();
    q('picker').hidden = true;
    refresh();
    window.removeEventListener('beforeunload', warn);
  }
  function restoreSession(session:Session) {
    workflow.restore(session.workflow);
    source.value = '';
    refreshFieldCount(source);
    chats = [];
    chat.replaceChildren();
    q('picker').hidden = true;
    load(session.current);
    plan.checked = session.plan ?? false;
    history = session.versions;
    budget.value = String(session.budget);
    style.value = session.style;
    refresh();
    q('info').textContent = t.loaded;
    window.removeEventListener('beforeunload',warn);
  }
  async function importUpm(text:string) {
    const before = revision;
    try {
      const {upmSummary} = await import('../lib/upm-bridge');
      const module = upmSummary(text);
      if (before!==revision || (((source.value && source.value!==text) || size(current().summary)) && !confirm(t.confirm))) return;
      source.value = text;
      refreshFieldCount(source);
      load({...module,title:name.value || module.title});
      q('info').textContent = t.upmLoaded;
    } catch { if (before===revision) q('info').textContent = t.upmBad; }
  }
  q('extract').onclick = () => {
    if (source.value.trimStart().startsWith('---') && /^upm\s*:/m.test(source.value)) return void importUpm(source.value);
    if (!source.value.trim()) { source.focus(); return; }
    if (source.value.length > limit) { q('info').textContent = t.large; return; }
    const { summary, skipped } = extract(source.value);
    if (!size(summary)) { q('info').textContent = t.empty; return; }
    if (size(current().summary) && !confirm(t.confirm)) return;
    load({ title:name.value, summary });
    q('info').textContent = t.skipped + ' · ' + skipped;
  };
  q('open').onclick = () => file.click();
  chat.onchange = () => {
    if (!chat.value) return;
    const item = chats[Number(chat.value)];
    if (item) fill(item.text, item.title);
    chat.selectedIndex = 0;
  };
  file.onchange = async () => {
    const item = file.files?.[0];
    file.value = '';
    if (!item) return;
    const before = revision;
    try {
      if (item.size > 16 * 1024 * 1024) throw Error('file');
      const text = await item.text();
      if (revision !== before) return;
      if (/\.(txt|md|markdown)$/i.test(item.name)) { fill(text); return; }
      if (/\.upm$/i.test(item.name)) {
        await importUpm(text);
        return;
      }
      const data = JSON.parse(text);
      if (data?.format === 'prompt-meister/context-1') {
        const session = parseSession(data);
        if (!projects.canSwitch() || !replaceAll()) return;
        projects.detach();
        restoreSession(session);
        if (session.workflow) root.querySelector<HTMLButtonElement>('#wf-jump')?.click();
      } else {
        chats = conversations(data);
        q('picker').hidden = chats.length === 1;
        chat.replaceChildren(new Option(t.chat, ''), ...chats.map((v,i) => new Option((i+1) + ' · ' + (v.title || v.text.slice(0,55)), String(i))));
        if (chats.length === 1) fill(chats[0]!.text, chats[0]!.title);
      }
    } catch { q('info').textContent = t.bad; }
  };
  q('snapshot').onclick = () => {
    if (!valid('status') || (history.length >= maxVersions && !confirm(t.full))) return;
    projects.edited();
    history.unshift(current());
    history = history.slice(0,maxVersions);
    refresh();
    q('status').textContent = t.versions + ' · ' + history.length;
    window.addEventListener('beforeunload', warn);
  };
  q('restore').onclick = () => {
    const v = history[versions.selectedIndex];
    if (v && confirm(t.confirm)) load(v);
  };
  q('save').onclick = () => {
    if (size(current().summary)>limit) { q('status').textContent = t.large; q('status').scrollIntoView({block:'nearest'}); return; }
    if ((!workflow.get() && !valid('status')) || !budget.reportValidity()) return;
    const session = sessionData();
    download('prompt-meister.json', JSON.stringify(session), 'application/json');
    window.removeEventListener('beforeunload', warn);
  };
  q('generate').onclick = async () => {
    if (!valid('count') || !budget.reportValidity()) return;
    const before = revision;
    try {
      const { countTokens } = await import('../lib/syntaprompt/compiler/tokens');
      if (before !== revision) return;
      const result = continuation(current().summary, name.value, plan.checked ? { ...t, final:t.planFinal, numbered:true } : t, format(), budget.valueAsNumber, s => countTokens(s,'gpt').tokens);
      q('count').textContent = t.total + ' ' + result.total + ' · ' + t.used + ' ' + result.tokens + ' / ' + budget.value + ' token' + (result.text ? '' : ' · ' + t.none);
      q('excluded').hidden = !result.omitted.length;
      q('number').textContent = String(result.omitted.length);
      q('list').textContent = result.omitted.join('\n');
      q('result').hidden = !result.text;
      out.value = result.text;
      q('optimise').hidden = out.value.length > 100000;
    } catch { q('count').textContent = t.error; }
  };
  q('copy').onclick = async () => {
    const ok = await copyWithNotice(q('copy'), out.value, t.copied, t.failed);
    if (!ok) out.select();
  };
  q('upm').onclick = async()=>{
    const text = out.value;
    try { download('context.upm',(await import('../lib/upm-bridge')).textUpm(text),'text/plain'); }
    catch { q('copied').textContent = t.upmTextError; }
  };
  q('download').onclick = () => download(format() === 'text' ? 'context.txt' : 'context.md', out.value, 'text/plain');
  q('optimise').onclick = () => document.querySelector('[data-opt]')?.dispatchEvent(new CustomEvent('optimizer:import',{ detail: out.value }));
}
