import { expect, it } from 'vitest';
import { continuation, conversations, emptySummary, extract, parseSession } from './context';
import en from '../i18n/en/context';

it('reads Turkish headings, tasks and questions and ignores code', () => {
  const {summary} = extract('## Kararlar\n- Tek dil\n- Tek dil\n- [x] Testler\n- [ ] Menü\nTamamlanmadı\nBitti mi?\n~~~js\nHedef: yanlış\n~~~');
  expect(summary).toEqual({...emptySummary(), decisions:'Tek dil', done:'Testler', next:'Menü\nTamamlanmadı', questions:'Bitti mi?'});
});
it('handles code at the start of a reply and unbulleted sections', () => {
  const {summary} = extract('assistant: ~~~js\nGoal: skip\n~~~\nuser: Hedef:\nMobil tasarım');
  expect(summary).toEqual({...emptySummary(),goal:'Mobil tasarım'});
});
it('takes only the active ChatGPT thread', () => {
  const [chat] = conversations({ mapping: {
    a:{message:{author:{role:'user'},content:{parts:['Goal: ship']}}},
    b:{parent:'a',message:{role:'assistant',text:'Done: obsolete'}},
    c:{parent:'a',message:{role:'assistant',text:'Next: deploy'}},
  }, current_node:'c'});
  expect(extract(chat!.text).summary).toEqual({...emptySummary(),goal:'ship',next:'deploy'});
  expect(() => conversations({mapping:{a:{parent:'a'}},current_node:'a'})).toThrow();
});
it('handles multiple conversations, skips tool messages and preserves the last user request', () => {
  const chats = conversations([{chat_messages:[{sender:'human',text:'redo'},{sender:'assistant',content:[{text:'ok'}]}]},
    {contents:[{role:'model',parts:[{text:'not done'}]},{role:'tool',text:'hidden'}]}]);
  expect(extract(chats[0]!.text).summary.notes).toBe('redo');
  expect(extract(chats[1]!.text).summary.next).toBe('not done');
  expect(() => conversations({messages:[]})).toThrow();
});
it('validates saved work and discards unrelated data', () => {
  const current = {at:'2026-12-15T00:00:00.000Z',title:'X',summary:emptySummary()};
  const session = {format:'prompt-meister/context-1',current,versions:[current],budget:200,style:'text'};
  expect(parseSession({...session,raw:'private'})).toEqual(session);
  for (const bad of [{budget:0},{style:'html'},{versions:Array(11).fill(current)},{current:{...current,summary:{}}}])
    expect(() => parseSession({...session,...bad})).toThrow();
});
it('includes headings in budget, deduplicates and reports excluded lines without clipping', () => {
  const prepare = (budget:number) => continuation({...emptySummary(),goal:'Ship\nShip',notes:'long'.repeat(100)},'X',en,'markdown',budget,s=>s.length);
  const full = prepare(2000);
  expect(prepare(full.total)).toEqual(full);
  const short = prepare(full.total - 1);
  expect(short.text.match(/Ship/g)).toHaveLength(1);
  expect(short.omitted).toHaveLength(1);
  expect(short.tokens).toBeLessThan(full.total);
  expect(prepare(5).text).toBe('');
});
