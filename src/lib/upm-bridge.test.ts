import {it,expect} from 'vitest';
import {textUpm,upmFlow,upmText,upmSummary,flowUpm} from './upm-bridge';
import {startWorkflow} from './workflow';

const sample='---\nupm: "0.1"\nid: test\nname: Sample\n---\n## @role\nEditor\n## @goal\nReview text\n## @constraints\n- MUST NOT: Invent numbers\n';
it('reads the same .upm in context, optimiser and workflow',()=>{
  const {summary,title} = upmSummary(sample);
  expect(title).toBe('Sample');
  expect(upmSummary(textUpm('Özetle {{metin}}')).summary.goal).toBe('Özetle {{metin}}');
  expect(summary.goal).toBe('Review text');
  expect(summary.rules).toContain('MUST NOT');
  expect(upmText(sample)).toContain('Editor');
  expect(upmFlow(sample,222).steps[0]!.action).toContain('Review text');
  expect(()=>upmText('plain')).toThrow();
  expect(()=>upmSummary(sample.split('## @goal')[0]!)).toThrow();
});
it('round-trips workflow templates without replies',()=>{
  const flow=startWorkflow(['Özetle {{metin}}','Düzelt'],567);
  flow.steps[0]!.output='private';
  flow.steps[1]!.budget=234;
  const text=flowUpm(flow);
  expect(text).not.toContain('private');
  flow.steps[0]!.output='';
  expect(upmFlow(text,64)).toEqual(flow);
  expect(flowUpm(startWorkflow(['one'],300))).toContain('one');
});
