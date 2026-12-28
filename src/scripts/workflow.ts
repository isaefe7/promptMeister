import { refreshFieldCount } from './text-fields';
import {expandPlan,fromTemplate,maxSteps,nextWorkflow,previousWorkflow,startWorkflow,stepPrompt,template,type Workflow} from '../lib/workflow';
import {limit,size,type Summary} from '../lib/context';
import type tr from '../i18n/tr/context';
import {localModels,modelCapacity,generateLocal} from '../lib/ollama';
import { copyWithNotice } from './clipboard';

export function initWorkflow(root:HTMLElement,t:typeof tr,summary:()=>Summary,changed:()=>void,
  download:(name:string,text:string,type:string)=>void) {
  const w = t.flow;
  const q = <T extends HTMLElement = HTMLElement>(id:string)=>root.querySelector<T>('#wf-'+id)!;
  const area = (id:string)=>q<HTMLTextAreaElement>(id);
  const kind = q<HTMLSelectElement>('kind');
  const action = area('action');
  const reply = area('reply');
  const budget = q<HTMLInputElement>('budget');
  const base = root.querySelector<HTMLInputElement>('#ctx-budget')!;
  const preview = area('prompt');
  const info = q('info');
  const status = q('status');
  const file = q<HTMLInputElement>('file');
  let flow:Workflow|undefined;
  let generation = 0;
  let studyDemo = false;
  q('insert').onclick = () => {
    if (!studyDemo || flow?.cursor!==0 || (reply.value && !confirm(t.confirm))) return;
    reply.value = q('demo').querySelector('p')!.textContent ?? '';
    refreshFieldCount(reply);
    reply.dispatchEvent(new Event('input',{bubbles:true}));
    reply.focus();
  };

  const local = w.local;
  const state = q('state');
  const model = q<HTMLSelectElement>('model');
  const maximum = q<HTMLInputElement>('max');
  let controller:AbortController|undefined;

  function busy(on:boolean) {
    for (const key of ['connect','run','auto','model','max','advance','expand','prepare','add','back']) {
      q<HTMLButtonElement>(key).disabled = on;
    }
    q('stop').hidden = !on;
  }
  function stop() {
    if (!controller) return;
    controller.abort();
    controller = undefined;
    busy(false);
    state.textContent = local.stopped;
  }
  q('stop').onclick = stop;
  window.addEventListener('pagehide',stop);
  async function execute(fn:(signal:AbortSignal)=>Promise<void>) {
    if (controller) return;
    const active = controller = new AbortController();
    busy(true);
    try { await fn(active.signal); }
    catch (e) {
      if (active.signal.aborted) return;
      const errors:Record<string,string> = {large:local.large,empty:local.empty,unsupported:local.unsupported};
      state.textContent = e instanceof Error ? errors[e.message] ?? local.offline : local.offline;
    } finally {
      if (controller===active) { controller = undefined; busy(false); }
    }
  }
  q('connect').onclick = ()=>execute(async signal=>{
    state.textContent = local.connecting;
    q('controls').hidden = true;
    model.replaceChildren();
    const names = await localModels(AbortSignal.any([signal,AbortSignal.timeout(10000)]));
    signal.throwIfAborted();
    model.replaceChildren(...names.map(name=>new Option(name,name)));
    q('controls').hidden = !names.length;
    state.textContent = names.length ? '' : local.none;
  });

  function run(all:boolean) {
    if (!flow || !flow.steps[flow.cursor] || !model.value || !budget.reportValidity() || !maximum.reportValidity()) return;
    if ((reply.value && !confirm(local.replace)) || (all && !confirm(local.confirm))) return;
    const selected = model.value;
    const outputLimit = maximum.valueAsNumber;
    void execute(async signal=>{
      let input = 0, output = 0;
      q('usage').textContent = '';
      state.textContent = local.connecting;
      const {countTokens} = await import('../lib/syntaprompt/compiler/tokens');
      signal.throwIfAborted();
      while (flow && flow.cursor<flow.steps.length) {
        const step = flow.steps[flow.cursor]!;
        const s = summary();
        if (!step.action.trim()) { state.textContent = local.missing; return; }
        if (size(s)>limit) { state.textContent = t.large; return; }
        const prompt = stepPrompt(flow,s,{...w,fields:t.fields});
        if (/\{\{[^{}]+\}\}/.test(prompt)) { state.textContent = local.missing; return; }
        const count = countTokens(prompt,'gpt').tokens;
        if (count>step.budget) { state.textContent = count+' / '+step.budget+' · '+w.over; return; }
        state.textContent = local.running+' · '+(flow.cursor+1)+' / '+flow.steps.length;
        const capacity = await modelCapacity(selected,AbortSignal.any([signal,AbortSignal.timeout(10000)]));
        signal.throwIfAborted();
        // Conservative byte bound leaves room for the model's chat template.
        if (new TextEncoder().encode(prompt).length+outputLimit+256>capacity) throw Error('large');
        const result = await generateLocal(selected,prompt,capacity,outputLimit,AbortSignal.any([signal,AbortSignal.timeout(300000)]));
        signal.throwIfAborted();
        input+=result.input;
        output+=result.output;
        q('usage').textContent = local.usage+' · '+input+' / '+output;
        step.output = reply.value = result.text;
        refreshFieldCount(reply);
        if (!all || !result.complete) {
          changed();
          outline();
          state.textContent = result.complete ? local.review : local.partial;
          return;
        }
        flow = nextWorkflow(flow);
        changed();
        render(true);
      }
      state.textContent = w.completed;
      q('controls').hidden = q('connect').hidden = true;
    });
  }
  q('run').onclick = ()=>run(false);
  q('auto').onclick = ()=>run(true);

  function invalidate(internal=false) {
    if (!internal) stop();
    generation++;
    q('preview').hidden = true;
    preview.value = '';
    q('count').textContent = '';
    q<HTMLButtonElement>('copy').disabled = false;
  }
  function outline() {
    const index = flow?.cursor;
    q('steps').replaceChildren(...(flow?.steps ?? []).map((step,i)=>{
      const li = document.createElement('li');
      li.textContent = step.action+' · '+step.budget+' token'+(step.output ? '\n'+step.output : '');
      if (i===index) li.setAttribute('aria-current','step');
      return li;
    }));
  }
  function render(internal=false) {
    invalidate(internal);
    if (!internal) {
      state.textContent = q('usage').textContent = '';
      q('connect').hidden = false;
      q('controls').hidden = !model.value;
      q('local').hidden = !flow || flow.cursor===flow.steps.length;
    }
    info.textContent = status.textContent = '';
    q('panel').hidden = !flow;
    root.querySelector<HTMLElement>('#ctx-resume')!.hidden = !flow;
    q('demo').hidden = !studyDemo || flow?.cursor!==0;
    outline();
    action.value = reply.value = budget.value = '';
    refreshFieldCount(action);
    if (!flow) return;
    const {cursor,steps} = flow;
    const step = steps[cursor];
    q('title').textContent = step ? w.step+' '+(cursor+1)+' / '+steps.length : w.completed;
    q('jump').textContent = step ? t.sections.resume : t.sections.review;
    root.querySelector<HTMLElement>('#ctx-resume-step')!.textContent = q('title').textContent;
    const bar = q<HTMLProgressElement>('bar');
    bar.max = steps.length;
    bar.value = cursor;
    q('editor').hidden = q('advance').hidden = q('hint').hidden = !step;
    q('carry').hidden = !!step;
    q('expand').hidden = !step || steps.length>=maxSteps;
    q('add').hidden = steps.length>=maxSteps;
    q('back').hidden = cursor===0;
    q('caption').textContent = step ? w.reply : w.result;
    reply.readOnly = !step;
    reply.value = (step ?? steps[steps.length-1]!).output;
    refreshFieldCount(reply);
    if (step) {
      action.value = step.action;
      refreshFieldCount(action);
      budget.value = String(step.budget);
      q('advance').textContent = cursor===steps.length-1 ? w.finish : w.advance;
    }
  }
  function set(value:Workflow|undefined) {
    stop();
    flow = value;
    changed();
    render();
    (flow ? q('title') : q('heading')).focus();
  }
  function replace(value:Workflow) {
    if (!flow || confirm(w.replace)) { studyDemo = false; q('preset').hidden = true; set(value); }
  }
  q('start').onclick = ()=>{
    if (!base.reportValidity()) return;
    const s = summary();
    const key = kind.value as 'tasks'|keyof typeof w.actions;
    if (key!=='tasks' && !s.goal.trim()) { info.textContent = w.missing; return; }
    const actions = key==='tasks' ? s.next.split('\n').map(x=>x.trim()).filter(Boolean) : w.actions[key];
    if (!actions.length) { info.textContent = w.noTasks; return; }
    try { replace(startWorkflow(actions,base.valueAsNumber)); }
    catch { info.textContent = w.limit; }
  };
  for (const field of [action,reply]) {
    field.addEventListener('paste',event=>{
      const text = event.clipboardData?.getData('text/plain') ?? '';
      const kept = field.value.length - (field.selectionEnd-field.selectionStart);
      if (kept + text.replace(/\r\n/g,'\n').length > field.maxLength) {
        event.preventDefault();
        status.textContent = field===reply ? w.replyHint : w.limit;
        status.scrollIntoView({block:'nearest'});
      }
    });
  }
  for (const control of [action,reply,budget]) {
    control.oninput = ()=>{
      if (!flow) return;
      const step = flow.steps[flow.cursor];
      if (!step) return;
      status.textContent = '';
      stop();
      if (control!==reply) invalidate();
      if (control===budget && !budget.validity.valid) return;
      step.action = action.value;
      step.output = reply.value;
      if (budget.validity.valid) step.budget = budget.valueAsNumber;
      outline();
      changed();
    };
  }
  budget.onchange = ()=>{
    const step = flow?.steps[flow.cursor];
    if (step && !budget.validity.valid) {
      budget.value = String(step.budget);
      status.textContent = w.budget;
    }
  };
  q('prepare').onclick = async()=>{
    if (!flow || !budget.reportValidity()) return;
    if (!action.value.trim()) { status.textContent = w.instruction; action.focus(); return; }
    invalidate();
    const ticket = generation;
    try {
      const s = summary();
      if (size(s)>limit) { q('count').textContent = t.large; return; }
      const text = stepPrompt(flow,s,{...w,fields:t.fields});
      const {countTokens} = await import('../lib/syntaprompt/compiler/tokens');
      if (ticket!==generation) return;
      const count = countTokens(text,'gpt').tokens;
      const over = count>budget.valueAsNumber;
      q('count').textContent = count+' / '+budget.value+' token'+(over ? ' · '+w.over : '');
      q<HTMLButtonElement>('copy').disabled = over;
      preview.value = text;
      q('preview').hidden = false;
    } catch { if (ticket===generation) q('count').textContent = t.error; }
  };
  q('copy').onclick = async()=>{
    const ok = await copyWithNotice(q('copy'), preview.value, t.copied, t.failed);
    if (!ok) preview.select();
  };
  q('advance').onclick = ()=>{
    if (!flow || !budget.reportValidity()) return;
    if (!action.value.trim() || !reply.value.trim()) { status.textContent = w.empty; return; }
    advance(flow);
  };
  function advance(value:Workflow) {
    const next = nextWorkflow(value);
    set(next);
    if (next.steps[next.cursor]?.action.trim()) q('prepare').click();
  }
  q('expand').onclick = ()=>{
    if (!flow || !budget.reportValidity()) return;
    if (!action.value.trim() || !reply.value.trim()) { status.textContent = w.empty; return; }
    try {
      const expanded = expandPlan(flow);
      if (!expanded) { status.textContent = w.noList; return; }
      const added = expanded.steps.slice(flow.cursor+1,flow.cursor+1+expanded.steps.length-flow.steps.length);
      if (confirm(w.insert+'\n\n'+added.map(s=>'• '+s.action.slice(0,100)).join('\n'))) advance(expanded);
    } catch { status.textContent = w.limit; }
  };
  q('back').onclick = ()=>{
    if (flow && (!flow.steps[flow.cursor]?.output || confirm(w.rewind))) set(previousWorkflow(flow));
  };
  q('add').onclick = ()=>{
    if (!flow || flow.steps.length>=maxSteps || !base.reportValidity()) return;
    set({...flow,steps:[...flow.steps,{action:'',budget:base.valueAsNumber,output:''}]});
  };
  q('carry').onclick = ()=>{
    const s = summary();
    const notes = root.querySelector<HTMLTextAreaElement>('#ctx-notes')!;
    if (notes.value!==reply.value && !notes.value.endsWith('\n'+reply.value)) {
      s.notes = [s.notes,reply.value].filter(Boolean).join('\n');
      if (size(s)>limit) { status.textContent = t.large; return; }
      notes.value = s.notes;
      notes.dispatchEvent(new Event('input',{bubbles:true}));
    }
    status.textContent = w.added;
  };
  q('clear').onclick = ()=>{ if (confirm(w.remove)) set(undefined); };
  q('download').onclick = ()=>root.querySelector<HTMLButtonElement>('#ctx-save')!.click();
  q('upm').onclick = async()=>{
    if (!flow) return;
    const ticket = generation;
    try {
      const {flowUpm} = await import('../lib/upm-bridge');
      if (ticket===generation) download('prompt-meister.upm',flowUpm(flow),'text/plain');
    } catch { status.textContent = t.upmExportError; }
  };
  q('template').onclick = ()=>{
    if (flow) download('prompt-meister-template.json',JSON.stringify(template(flow)),'application/json');
  };
  q('open').onclick = ()=>file.click();
  file.onchange = async()=>{
    const item = file.files?.[0];
    file.value = '';
    if (!item) return;
    const ticket = generation;
    try {
      if (item.size>1024*1024) throw Error('file');
      const text = await item.text();
      const imported = /\.upm$/i.test(item.name) ? (await import('../lib/upm-bridge')).upmFlow(text,base.valueAsNumber) : fromTemplate(JSON.parse(text));
      if (ticket===generation) replace(imported);
    } catch { info.textContent = /\.upm$/i.test(item.name) ? t.upmFlowError : w.invalid; }
  };
  q('jump').onclick = ()=>{
    const target = flow ? q('title') : q('heading');
    target.focus();
    target.scrollIntoView({block:'start',behavior:'instant'});
  };
  // Deep links select a bundled template only. No URL text becomes a prompt.
  const params = new URLSearchParams(location.search);
  if (location.hash==='#context' && params.has('workflow') && !params.has('community')) {
    const builtins:{id:string;title:string;steps:string[];budget:number}[] =
      JSON.parse(root.querySelector<HTMLElement>('#workflow')!.dataset.presets!);
    const selected = builtins.find(item=>item.id===params.get('workflow'));
    if (selected) {
      requestAnimationFrame(()=>{
        if (flow || generation || location.hash!=='#context') return;
        studyDemo = selected.id==='study';
        flow = startWorkflow(selected.steps,selected.budget);
        render();
        const name = root.querySelector<HTMLInputElement>('#ctx-name')!;
        if (!name.value) name.value = selected.title;
        q('preset').textContent = selected.title;
        q('preset').hidden = false;
        // Wait for the browser's initial #context jump before positioning the first task.
        const reveal = () => requestAnimationFrame(()=>requestAnimationFrame(()=>{
          if (location.hash==='#context' && flow?.cursor===0 && !q('preset').hidden) {
            q('title').focus({preventScroll:true});
            q('panel').scrollIntoView({block:'start',behavior:'instant'});
          }
        }));
        if (document.readyState==='complete') reveal();
        else window.addEventListener('load',reveal,{once:true});
      });
    }
  }
  return {
    get:()=>flow,
    restore(value?:Workflow) { studyDemo = false; q('preset').hidden = true; flow = value; render(); },
    invalidate,
  };
}
