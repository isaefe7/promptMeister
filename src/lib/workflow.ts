import type {Summary} from './context';

export const maxSteps = 20;
export const maxAction = 4000;
export const maxOutput = 20000;
export type Step = {action:string; budget:number; output:string};
export type Workflow = {cursor:number; steps:Step[]};
export type Instructions = {
  step:string; previous:string; directive:string;
  fields:Pick<Record<keyof Summary,string>,'goal'|'rules'|'decisions'>;
};

function record(value:unknown):value is Record<string,unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
export function parseWorkflow(raw:unknown):Workflow {
  if (!record(raw) || !Array.isArray(raw.steps) || !raw.steps.length || raw.steps.length>maxSteps ||
      typeof raw.cursor!=='number' || !Number.isInteger(raw.cursor) || raw.cursor<0 || raw.cursor>raw.steps.length) throw Error('workflow');
  const cursor = raw.cursor;
  const steps = raw.steps.map((s:unknown,i:number)=>{
    if (!record(s) || typeof s.action!=='string' || s.action.length>maxAction ||
        typeof s.output!=='string' || s.output.length>maxOutput ||
        typeof s.budget!=='number' || !Number.isInteger(s.budget) || s.budget<64 || s.budget>100000 ||
        (i<cursor && (!s.output.trim() || !s.action.trim())) || (i>cursor && s.output)) throw Error('step');
    return {action:s.action,budget:s.budget,output:s.output};
  });
  return {cursor,steps};
}

export function startWorkflow(actions:string[],budget:number) {
  return parseWorkflow({cursor:0,steps:actions.map(action=>({action,budget,output:''}))});
}

// Only explicit list items become tasks. Preserve the existing tail of the chain.
export function expandPlan(flow:Workflow) {
  const current = flow.steps[flow.cursor];
  if (!current) throw Error('finished');
  const actions = current.output.split(/\r?\n/).map(line=>
    line.match(/^\s*(?:[-*+] |\d+[.)]\s+)(?:\[ \]\s*)?(.+)$/)?.[1]?.trim()
  ).filter((s):s is string=>!!s && !/^\[[xX]\]/.test(s));
  if (!actions.length) return null;
  const added = startWorkflow(actions,current.budget).steps;
  const pos = flow.cursor+1;
  return parseWorkflow({...flow,steps:[...flow.steps.slice(0,pos),...added,...flow.steps.slice(pos)]});
}

export function nextWorkflow(flow:Workflow) {
  return parseWorkflow({...flow,cursor:flow.cursor+1});
}

export function previousWorkflow(flow:Workflow) {
  const cursor = flow.cursor-1;
  return parseWorkflow({cursor,steps:flow.steps.map((s,i)=>i>cursor ? {...s,output:''} : s)});
}

// A template deliberately excludes replies, progress and the project summary.
export function template(flow:Workflow) {
  return {format:'prompt-meister/template-1',steps:flow.steps.map(({action,budget})=>({action,budget}))};
}
export function fromTemplate(raw:unknown) {
  if (!record(raw) || raw.format!=='prompt-meister/template-1' || !Array.isArray(raw.steps) || raw.steps.length>maxSteps) throw Error('template');
  return parseWorkflow({cursor:0,steps:raw.steps.map((s:unknown)=>record(s) ? {action:s.action,budget:s.budget,output:''} : null)});
}

export function stepPrompt(flow:Workflow,summary:Summary,t:Instructions) {
  const step = flow.steps[flow.cursor];
  if (!step?.action.trim()) throw Error('empty');
  const previous = flow.steps[flow.cursor-1]?.output;
  return [
    t.step+' '+(flow.cursor+1)+' / '+flow.steps.length,
    ...(['goal','rules','decisions'] as const).map(key=>summary[key].trim() && t.fields[key]+'\n'+summary[key].trim()),
    previous && t.previous+'\n'+JSON.stringify(previous),
    t.directive,
    step.action.trim(),
  ].filter(Boolean).join('\n\n');
}
