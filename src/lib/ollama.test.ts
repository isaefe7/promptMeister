import {afterEach,it,expect,vi} from 'vitest';
import {generateLocal,localModels,modelCapacity} from './ollama';

const signal = new AbortController().signal;
afterEach(()=>vi.unstubAllGlobals());
function stub(payload:unknown) {
  const fetch = vi.fn(async (_url:string,_init:RequestInit)=>Response.json(payload));
  vi.stubGlobal('fetch',fetch);
  return fetch;
}
it('offers local models only and checks aliases before generation',async()=>{
  stub({models:[{name:'example'},{name:'x:cloud'},{name:'other',remote_model:'remote'}]});
  expect(await localModels(signal)).toEqual(['example']);
  stub({remote_host:'remote',capabilities:['completion'],model_info:{'llama.context_length':4096}});
  await expect(modelCapacity('example',signal)).rejects.toThrow('unsupported');
});
it('uses bounded context and no redirects',async()=>{
  const request=stub({capabilities:['completion'],model_info:{'llama.context_length':65000}});
  expect(await modelCapacity('example',signal)).toBe(8192);
  expect(request.mock.calls[0]).toEqual(['http://127.0.0.1:11434/api/show',expect.objectContaining({redirect:'error',credentials:'omit'})]);
});
it('marks partial responses and rejects empty replies',async()=>{
  stub({done:true,done_reason:'length',response:'draft',eval_count:32});
  expect(await generateLocal('example','hello',2048,32,signal)).toMatchObject({complete:false,text:'draft',output:32});
  stub({done:true,response:''});
  await expect(generateLocal('example','hello',2048,32,signal)).rejects.toThrow('empty');
});
