import { Tokenizer } from '@huggingface/tokenizers';
import { InferenceSession, Tensor, env } from 'onnxruntime-web/wasm';
import mjs from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url';
import wasm from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url';
import { anchors, suggest, type Vector } from '../lib/semantic';

env.wasm.numThreads = 1;
env.wasm.wasmPaths = { mjs: new URL(mjs,self.location.href).href, wasm: new URL(wasm, self.location.href).href };
const base = 'https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/2c4055b12046f11709e9df2c122e59ffbdc2f900/';
async function resource(file:string, digest:string) {
  const response = await fetch(base + file, { credentials:'omit', referrerPolicy:'no-referrer' });
  if (!response.ok) throw Error('download');
  const bytes = await response.arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if (Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('') !== digest) throw Error('integrity');
  return bytes;
}
async function json(file:string, digest:string) {
  return JSON.parse(new TextDecoder().decode(await resource(file,digest)));
}

async function prepare() {
  const [dictionary, config, bytes] = await Promise.all([
    json('tokenizer.json','b60b6b43406a48bf3638526314f3d232d97058bc93472ff2de930d43686fa441'),
    json('tokenizer_config.json','3f5961b9ac86288cccdb97f32fb848d6187c78e1603958c53f3ea1f296b7d8a2'),
    resource('onnx/model_quantized.onnx','66fc00f5f29afcaff34092e1bdd20008ca3918265a82fb9695a551e510cc4ebc'),
  ]);
  const tokenizer = new Tokenizer(dictionary, config);
  const session = await InferenceSession.create(bytes,{executionProviders:['wasm']});
  async function encode(text:string):Promise<Vector> {
    const { ids } = tokenizer.encode(text);
    if (ids.length > 128) ids.splice(127,ids.length-128);
    const tensor = (values:number[]) => new Tensor('int64',BigInt64Array.from(values,BigInt),[1,ids.length]);
    const feeds:Record<string,Tensor> = { input_ids:tensor(ids), attention_mask:tensor(ids.map(()=>1)) };
    if (session.inputNames.includes('token_type_ids')) feeds.token_type_ids = tensor(ids.map(()=>0));
    const output = await session.run(feeds);
    const hidden = output[session.outputNames[0]!]!;
    const data = hidden.data as Float32Array;
    const vector = new Float32Array(hidden.dims[2]!);
    for (let j=0; j<data.length; j++) {
      const k = j % vector.length;
      vector[k] = vector[k]! + data[j]!;
    }
    const norm = Math.hypot(...vector) || 1;
    return vector.map(x=>x/norm);
  }
  const reference:Vector[] = [];
  for (const text of Object.values(anchors).flat()) reference.push(await encode(text));
  return { encode, reference };
}

let ready:ReturnType<typeof prepare> | undefined;
self.onmessage = async ({data}:MessageEvent<string[]>) => {
  try {
    const { encode, reference } = await (ready ??= prepare());
    const vectors:Vector[] = [];
    for (const text of data) {
      vectors.push(await encode(text));
      self.postMessage({progress:vectors.length});
    }
    self.postMessage({rows:suggest(data,vectors,reference)});
  } catch { self.postMessage({error:true}); }
};
