import { expect,it } from 'vitest';
import { candidates, suggest, assemble } from './semantic';
import { emptySummary } from './context';

it('skips fenced code, very long lines and exact repeats',()=>{
  expect(candidates('user: Start here.\n~~~js\nDone: false\n~~~\nStart here.\n'+'a'.repeat(601))).toEqual({lines:['Start here.'],skipped:4});
});
it('keeps the start and latest work and accounts for the middle',()=>{
  const {lines,skipped} = candidates(Array.from({length:100},(_,i)=>'item '+i).join('\n'));
  expect(lines).toHaveLength(80);
  expect([lines[11],lines[12],lines[79],skipped]).toEqual(['item 11','item 32','item 99',20]);
});
it('respects explicit status and flags similar wording without suppressing corrections',()=>{
  const v = Float32Array.of(1,0);
  const refs = Array.from({length:14},(_,i)=>i===2?v:Float32Array.of(0,1));
  const rows = suggest(['Send the form','Submit the form','Done: form sent'],[v,v,v],refs);
  expect(rows[1]).toMatchObject({include:false,similar:0});
  expect(assemble(rows)).toEqual({...emptySummary(),next:'Send the form',done:'form sent'});
});
it('leaves low-confidence suggestions for manual review',()=>{
  const v = Float32Array.of(1,0);
  const rows = suggest(['Something else'],[v],Array(14).fill(v));
  expect(rows[0]).toMatchObject({field:'notes',include:false});
  expect(assemble(rows)).toEqual(emptySummary());
  const tasks = suggest(['Bunu yapmamız gerekiyor.', 'Bunu yapmamız gerekmiyor.'],[v,v],Array(14).fill(v));
  expect(assemble(tasks).next).toBe('Bunu yapmamız gerekiyor.');
});
