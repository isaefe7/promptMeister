import {it,expect} from 'vitest';
import {emptySummary} from './context';
import {tasks,moveTask,checkpoints,type Project} from './projects';

it('keeps three older summaries and skips unchanged summaries',()=>{
  const current = {at:new Date().toISOString(),title:'Project',summary:{...emptySummary(),goal:'first'}};
  const project:Project = {id:'id',revision:'rev',backups:[current,current,current],
    session:{format:'prompt-meister/context-1',current,versions:[],budget:64,style:'text'}};
  expect(checkpoints(project,project.session)).toBe(project.backups);
  const next = {...project.session,current:{...current,summary:{...current.summary,goal:'second'}}};
  expect(checkpoints(project,next)).toHaveLength(3);
  expect(checkpoints(null,next)).toEqual([]);
});
it('moves one task by position, retaining duplicates and other fields',()=>{
  const s = {...emptySummary(),next:'A\nB\nA',rules:'one'};
  const moved = moveTask(s,false,2);
  expect(moved).toEqual({...s,next:'A\nB',done:'A'});
  expect(moveTask(moved,true,0)).toEqual(s);
  expect(s.next).toBe('A\nB\nA');
});
it('prioritises a pending task without losing completed work',()=>{
  const s = {...emptySummary(),next:'A\nB\nC',done:'D'};
  expect(moveTask(s,false,2,true)).toEqual({...s,next:'C\nA\nB'});
});
it('uses source line numbers even with blank lines',()=>{
  const s = {...emptySummary(),next:'\n \nabc\n',done:'xyz'};
  expect(tasks(s)).toEqual([{text:'abc',index:2,done:false},{text:'xyz',index:0,done:true}]);
  expect(()=>moveTask(s,false,1)).toThrow();
  expect(tasks(moveTask(s,false,2)).every(t=>t.done)).toBe(true);
});
