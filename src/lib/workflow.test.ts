import {it,expect} from 'vitest';
import {emptySummary,parseSession} from './context';
import {expandPlan,startWorkflow,nextWorkflow,previousWorkflow,stepPrompt,template,fromTemplate,parseWorkflow} from './workflow';
import tr from '../i18n/tr/context';

it('carries just the preceding output, current goal, decisions and rules',()=>{
  const flow = startWorkflow(['one','two','three'],1500);
  flow.steps[0]!.output = 'not-relevant';
  const second = nextWorkflow(flow);
  second.steps[1]!.output = 'latest reply\n"quoted"';
  const third = nextWorkflow(second);
  const text = stepPrompt(third,{...emptySummary(),goal:'goal!',rules:'rules!',decisions:'decided!',notes:'excluded!'},
    {...tr.flow,fields:tr.fields});
  for (const line of ['goal!','rules!','decided!','latest reply','three']) expect(text).toContain(line);
  for (const line of ['not-relevant','excluded!']) expect(text).not.toContain(line);
});
it('keeps drafts and budgets when resuming but excludes replies from templates',()=>{
  const flow = startWorkflow(['one','two'],1500);
  flow.steps[0]!.output = 'private reply';
  flow.steps[1]!.budget = 333;
  const second = nextWorkflow(flow);
  second.steps[1]!.output = 'unfinished';
  const session = {format:'prompt-meister/context-1',style:'text',budget:1500,versions:[],
    current:{title:'project',at:new Date().toISOString(),summary:emptySummary()}};
  expect(parseSession(session).workflow).toBeUndefined();
  expect(parseSession(JSON.parse(JSON.stringify({...session,workflow:second}))).workflow).toEqual(second);
  const reusable = template(second);
  expect(JSON.stringify(reusable)).not.toContain('private reply');
  expect(fromTemplate(reusable)).toEqual({cursor:0,steps:[{action:'one',budget:1500,output:''},{action:'two',budget:333,output:''}]});
});
it('expands a numbered plan while retaining later checks',()=>{
  const flow = startWorkflow(['plan','review'],500);
  flow.steps[0]!.output='Plan\n1. Learn\n- [ ] Practise\n- [x] Done';
  const expanded = expandPlan(flow)!;
  expect(expanded.steps.map(s=>s.action)).toEqual(['plan','Learn','Practise','review']);
  expect(flow.steps).toHaveLength(2);
  flow.steps[0]!.output='plain text';
  expect(expandPlan(flow)).toBeNull();
});

it('requires a reply to advance, reopens the final step and drops later drafts on rewind',()=>{
  const flow = startWorkflow(['first','last'],64);
  expect(()=>nextWorkflow(flow)).toThrow();
  flow.steps[0]!.output='first reply';
  const second=nextWorkflow(flow);
  second.steps[1]!.output='second reply';
  const complete=nextWorkflow(second);
  expect(previousWorkflow(complete)).toEqual(second);
  expect(previousWorkflow(second)).toEqual(flow);
  expect(()=>nextWorkflow(complete)).toThrow();
});
it('rejects invalid imports and inconsistent progress',()=>{
  const flow=startWorkflow(['first'],64);
  for (const cursor of [-1,1,2,0.5]) expect(()=>parseWorkflow({...flow,cursor})).toThrow();
  for (const budget of [63,100001,90.5]) expect(()=>startWorkflow(['a'],budget)).toThrow();
  expect(()=>startWorkflow(Array(21).fill('task'),64)).toThrow();
  expect(()=>startWorkflow(['a'.repeat(4001)],64)).toThrow();
  expect(()=>fromTemplate(flow)).toThrow();
  flow.steps[0]!.output = 'x'.repeat(20001);
  expect(()=>parseWorkflow(flow)).toThrow();
});
