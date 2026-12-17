import {commit,conflict,moveTask,openProject,projects,tasks,type Project} from '../lib/projects';
import {limit,size,type Session,type Summary} from '../lib/context';
import type tr from '../i18n/tr/context';

export function initProjects(root:HTMLElement,t:typeof tr,read:()=>Session,
  restore:(session:Session)=>void,reset:()=>void,update:(summary:Summary)=>void,
  saved:()=>void) {
  const a = t.project;
  const q = <T extends HTMLElement = HTMLElement>(id:string)=>root.querySelector<T>('#pm-'+id)!;
  const name = root.querySelector<HTMLInputElement>('#ctx-name')!;
  const picker = q<HTMLSelectElement>('picker');
  const status = q('status');
  const message = q('message');
  const indicator = root.querySelector<HTMLButtonElement>('#ctx-save-state')!;
  function indicate(value:'active'|'saved'|'saving'|'error'|'draft') {
    indicator.hidden = value==='draft';
    indicator.querySelector('[data-save-label]')!.textContent = t.sections[value];
    indicator.querySelector('[data-save-symbol]')!.textContent = {draft:'',active:'✓',saved:'✓',saving:'…',error:'!'}[value];
    indicator.title = t.sections[value];
    indicator.toggleAttribute('data-error',value==='error');
    indicator.setAttribute('aria-label',t.sections.projects+' · '+t.sections[value]);
  }
  let active:Project|null = null;
  let writing = false;
  let dirty = false;
  let timer = 0;
  let generation = 0;
  let busy = false;

  function display() {
    const backups = active?.backups ?? [];
    q('undo').hidden = !backups.length;
    q<HTMLSelectElement>('backups').replaceChildren(...backups.map((v,i)=>new Option(
      (i+1)+' · '+new Date(v.at).toLocaleString(document.documentElement.lang)+' · '+(v.summary.next || v.summary.goal || v.summary.done || v.title).slice(0,45),String(i))));
    indicate(active ? 'active' : 'draft');
    q('mode').textContent = active ? a.local : a.draft;
    q('start').hidden = !!active;
    q('stop').hidden = q('delete').hidden = !active;
    q('library').hidden = true;
    q('retry').hidden = true;
    message.textContent = '';
  }
  function detach() {
    generation++;
    window.clearTimeout(timer);
    active = null;
    dirty = false;
    status.textContent = '';
    display();
  }
  function canSwitch() {
    if (busy || writing) return false;
    if (dirty) { if (q('retry').hidden) void save(); return false; }
    return true;
  }
  async function save() {
    if (writing || !dirty || busy) return;
    window.clearTimeout(timer);
    const session = structuredClone(read());
    if (!session.current.title.trim() || size(session.current.summary)>limit ||
        !root.querySelector<HTMLInputElement>('#ctx-budget')!.validity.valid) {
      status.textContent = session.current.title.trim() ? a.invalid : a.named;
      q('retry').hidden = false;
      indicate('error');
      if (!active) dirty = false;
      return;
    }
    writing = true;
    dirty = false;
    q('retry').hidden = true;
    status.textContent = a.saving;
    indicate('saving');
    try {
      active = await commit(active,session);
      display();
      if (!dirty) {
        saved();
        indicate('saved');
        status.textContent = a.saved + ' · ' + new Date().toLocaleTimeString(document.documentElement.lang);
      }
    } catch(e) {
      dirty = !!active;
      indicate('error');
      status.textContent = e === conflict ? a.conflict : a.failed;
      q('retry').hidden = false;
      writing = false;
      return;
    }
    writing = false;
    if (dirty) void save();
  }
  function edited() {
    generation++;
    if (!active && !writing) return;
    dirty = true;
    indicate('saving');
    status.textContent = a.saving;
    window.clearTimeout(timer);
    timer = window.setTimeout(save,450);
  }
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && dirty) void save();
  });
  q('start').onclick = q('retry').onclick = () => {
    if (busy || writing) return;
    if (!name.value.trim()) { status.textContent = a.named; name.focus(); return; }
    dirty = true;
    void save();
  };
  q('stop').onclick = () => {
    if (busy || writing) return;
    detach();
    status.textContent = a.paused;
  };
  q('new').onclick = () => {
    if (!canSwitch()) return;
    if ((root.querySelector<HTMLTextAreaElement>('#ctx-source')!.value || (!active &&
      (name.value || size(read().current.summary) || read().workflow || read().versions.length))) && !confirm(a.discard)) return;
    detach();
    reset();
    name.focus();
  };
  q('list').onclick = async () => {
    if (!canSwitch()) return;
    const ticket = generation;
    try {
      const list = await projects();
      if (ticket !== generation) return;
      picker.replaceChildren(...list.map(({id,title,at})=>new Option(at ?
        title+' · '+new Date(at).toLocaleString(document.documentElement.lang) : a.bad,id)));
      q('library').hidden = !list.length;
      message.textContent = list.length ? '' : a.empty;
      if (list.length) picker.focus();
    } catch { message.textContent = a.failed; }
  };
  q('open').onclick = async () => {
    if (!canSwitch() || !picker.value) return;
    const ticket = generation;
    try {
      const project = await openProject(picker.value);
      if (ticket !== generation) return;
      if ((root.querySelector<HTMLTextAreaElement>('#ctx-source')!.value || (!active &&
        (name.value || size(read().current.summary) || read().workflow || read().versions.length))) && !confirm(a.discard)) return;
      detach();
      restore(project.session);
      active = project;
      display();
      status.textContent = t.loaded;
      if (project.session.workflow) root.querySelector<HTMLButtonElement>('#wf-jump')!.click();
      else root.querySelector<HTMLTextAreaElement>('#ctx-next')!.focus();
    } catch { message.textContent = a.bad; }
  };
  q('revert').onclick = () => {
    const backup = active?.backups[q<HTMLSelectElement>('backups').selectedIndex];
    if (backup && canSwitch() && confirm(t.confirm)) update(backup.summary);
  };
  q('delete').onclick = async () => {
    if (!active || !canSwitch() || !confirm(a.sure)) return;
    busy = true;
    try {
      await commit(active,null);
      detach();
      name.dispatchEvent(new Event('input',{bubbles:true}));
    } catch(e) { status.textContent = e === conflict ? a.conflict : a.failed; }
    finally { busy = false; }
  };

  function render() {
    const summary = read().current.summary;
    const rows = tasks(summary);
    const done = rows.filter(r=>r.done).length;
    q('progress').hidden = !rows.length;
    q('more').hidden = rows.length<=100;
    const bar = q<HTMLProgressElement>('bar');
    bar.max = rows.length || 1;
    bar.value = done;
    q('total').textContent = done+' / '+rows.length+' '+a.done;
    q('next').textContent = rows[0] && !rows[0].done ? a.latest+' · '+rows[0].text : a.all;
    const doneCount = done;
    const list = q('tasks');
    list.replaceChildren(...rows.slice(0,100).map(({text,done,index},i)=>{
      const row = document.createElement('div');
      const label = document.createElement('label');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = done;
      function move(first:boolean) {
        update(moveTask(summary,done,index,first));
        const controls = list.querySelectorAll('input');
        const moved = first ? 0 : done ? rows.length-doneCount : rows.length-1;
        controls[Math.min(moved,controls.length-1)]?.focus({preventScroll:true});
      }
      check.onchange = ()=>move(false);
      label.append(check,' '+text);
      row.append(label);
      if (!done && i) {
        const up = document.createElement('button');
        up.type = 'button';
        up.className = 'btn btn--ghost btn--sm';
        up.textContent = a.first;
        up.setAttribute('aria-label',a.first+' · '+text);
        up.onclick = ()=>move(true);
        row.append(up);
      }
      return row;
    }));
  }
  return {render,edited,detach,canSwitch};
}
