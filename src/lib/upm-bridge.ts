import {analyzePaste,irToDraft,moduleToUpm,draftVariables,isUpmSource} from './lab-compiler';
import {compile} from './syntaprompt/compiler/index';
import type {IRModule, IRBlock} from './syntaprompt/core/ir';
import {emptySummary,limit,size} from './context';
import {parseWorkflow,startWorkflow,type Workflow} from './workflow';

function read(source:string) {
  if (!isUpmSource(source) || source.length>limit) throw Error('upm');
  const result = analyzePaste(source);
  if (!result.ok || !result.ir) throw Error('upm');
  return result.ir;
}

export function upmText(source:string) {
  return compile(read(source),'generic',{compression:'none'}).text;
}

// Export the current text as a fresh, single-goal module, never as the original metadata.
export function textUpm(text:string) {
  const goal = text.trim();
  if (!goal || goal.length>limit) throw Error('length');
  const source = moduleToUpm({
    meta:{upm:'0.1',id:'prompt-meister',name:'Prompt Meister'},
    variables:Object.fromEntries(draftVariables(goal).usable.map(n=>[n,{type:'text' as const}])),
    shared:{goal,constraints:[],examples:[],extra:[]},steps:[],
  });
  if (read(source).shared.goal?.trim()!==goal) throw Error('lossy');
  return source;
}

export function upmSummary(source:string) {
  const ir = read(source);
  const draft = irToDraft(ir);
  const summary = emptySummary();
  summary.goal = ir.shared.goal || (ir.steps.length ? ir.meta.name : draft.instructions);
  summary.next = ir.steps.map(step=>step.goal?.trim().replace(/\s*\n\s*/g,' ')).filter(Boolean).join('\n');
  summary.rules = draft.constraints;
  summary.notes = [draft.role,draft.context,draft.outputFormat,
    ...draft.examples.map(e=>e.input+'\n→ '+e.output)].filter(Boolean).join('\n\n');
  if (size(summary)>limit) throw Error('size');
  return {summary,title:ir.meta.name.slice(0,120)};
}

function plain(block:IRBlock) {
  return !block.role && !block.context && !block.output && !block.constraints.length &&
    !block.examples.length && !block.extra.length;
}

export function upmFlow(source:string,budget:number) {
  const ir = read(source);
  if (ir.steps.some((s,i)=>s.routes || s.when || s.revise || s.needs.some(id=>id!==ir.steps[i-1]?.id) ||
      (s.final && i!==ir.steps.length-1)) || /\{\{\s*steps\./.test(JSON.stringify([ir.shared,ir.steps]))) throw Error('nonlinear');
  const actions = ir.steps.length && plain(ir.shared) && !ir.shared.goal && ir.steps.every(s=>plain(s) && s.goal)
    ? ir.steps.map(s=>s.goal!)
    : compile(ir,'generic',{compression:'none'}).steps.map(s=>s.text);
  const flow = startWorkflow(actions,budget);
  const budgets = ir.meta['x-pm-budgets'];
  if (Array.isArray(budgets) && budgets.length===actions.length)
    flow.steps.forEach((step,i)=>{step.budget=budgets[i];});
  return parseWorkflow(flow);
}

export function flowUpm(flow:Workflow) {
  const actions = flow.steps.map(s=>s.action.trim());
  if (actions.some(s=>!s)) throw Error('empty');
  const ir:IRModule = {
    meta:{upm:'0.1',id:'prompt-meister',name:'Prompt Meister','x-pm-budgets':flow.steps.map(s=>s.budget)},
    variables:Object.fromEntries(draftVariables(actions.join('\n')).usable.map(n=>[n,{type:'text' as const}])),
    shared:{constraints:[],examples:[],extra:[]},
    steps:actions.map((goal,i)=>({id:'step'+(i+1),needs:i?['step'+i]:[],goal,constraints:[],examples:[],extra:[]})),
  };
  const text = moduleToUpm(ir);
  const restored = upmFlow(text,1500);
  if (restored.steps.length!==actions.length || restored.steps.some((s,i)=>s.action!==actions[i] || s.budget!==flow.steps[i]!.budget)) throw Error('lossy');
  return text;
}
