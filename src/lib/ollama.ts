export const LOCAL_TEMPERATURE = 0.2;
const origin = 'http://127.0.0.1:11434/api/';
type Json = Record<string, unknown>;
const local = (name:string)=>!!name && !/cloud/i.test(name);
const obj = (v:unknown):v is Json => !!v && typeof v==='object' && !Array.isArray(v);

async function request(path:'tags'|'show'|'generate',signal:AbortSignal,body?:Json):Promise<Json> {
  const response = await fetch(origin+path,{
    method:body?'POST':'GET', signal, credentials:'omit', redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
    ...(body ? {headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {}),
  });
  if (!response.ok) throw Error('offline');
  const data:unknown = await response.json();
  if (!obj(data) || data.error) throw Error('offline');
  return data;
}

export async function localModels(signal:AbortSignal) {
  const {models} = await request('tags',signal);
  if (!Array.isArray(models)) throw Error('offline');
  return models.flatMap((item:unknown)=>obj(item) && !item.remote_model && !item.remote_host &&
    typeof item.name==='string' && local(item.name) ? [item.name] : []);
}

export async function modelCapacity(model:string,signal:AbortSignal) {
  if (!local(model)) throw Error('unsupported');
  const data = await request('show',signal,{model});
  if (data.remote_model || data.remote_host || !obj(data.model_info) ||
      !Array.isArray(data.capabilities) || !data.capabilities.includes('completion')) throw Error('unsupported');
  const capacity = Object.entries(data.model_info).find(([key])=>key.endsWith('.context_length'))?.[1];
  if (typeof capacity!=='number' || !Number.isInteger(capacity) || capacity<512) throw Error('unsupported');
  return Math.min(8192,capacity);
}

export async function generateLocal(model:string,prompt:string,capacity:number,output:number,signal:AbortSignal) {
  if (!local(model) || !Number.isInteger(output) || output<32 || output>2048) throw Error('unsupported');
  const data = await request('generate',signal,{model,prompt,stream:false,keep_alive:'2m',
    options:{num_ctx:capacity,num_predict:output,temperature:LOCAL_TEMPERATURE}});
  if (data.done!==true || typeof data.response!=='string' || !data.response.trim()) throw Error('empty');
  if (data.response.length>20000) throw Error('large');
  return {text:data.response.trim(),complete:data.done_reason==='stop',
    input:typeof data.prompt_eval_count==='number'?data.prompt_eval_count:0,
    output:typeof data.eval_count==='number'?data.eval_count:0};
}
