import { reserveMicroUSD } from '../src/lib/arena-budget';
import { OUTPUT_LIMIT, rateFor } from '../src/lib/arena-pricing';
import { callProvider, KEY_NAMES } from '../scripts/prompt-test/providers';

type Provider = keyof typeof KEY_NAMES;
type Env = {
  ASSETS: { fetch(request: Request): Promise<Response> };
  ARENA_BUDGET_KEY?: string;
  ARENA_ENABLED?: string;
  ARENA_SUPABASE_URL?: string;
  ARENA_SUPABASE_ANON_KEY?: string;
} & Partial<Record<(typeof KEY_NAMES)[Provider] | Uppercase<`${Provider}_model`>, string>>;

const params = { max_output_tokens: OUTPUT_LIMIT };
const json = (status: number, data: unknown = {}) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

function configured(env: Env) {
  const providers: Provider[] = ['anthropic', 'gemini', 'openai'];
  return providers.flatMap(provider => {
    const model = env[(provider.toUpperCase() + '_MODEL') as Uppercase<`${Provider}_model`>];
    const key = env[KEY_NAMES[provider]];
    return typeof key === 'string' && key.trim() && model && rateFor(provider + '/' + model)
      ? [{provider, model}] : [];
  });
}

async function compare(request: Request, env: Env, network: typeof fetch) {
  const url = new URL(request.url);
  const models = configured(env);
  const base = env.ARENA_SUPABASE_URL;
  const apikey = env.ARENA_SUPABASE_ANON_KEY;
  const budgetKey = env.ARENA_BUDGET_KEY;
  if (!budgetKey || !/^[a-f0-9]{64}$/.test(budgetKey)) return json(503);
  if (env.ARENA_ENABLED !== 'true' || models.length < 2 || !base || !apikey) return json(503);
  if (request.method === 'GET') return json(200, {models, params});
  if (request.method !== 'POST') return json(405);
  if (request.headers.get('origin') !== url.origin) return json(403);
  const authorization = request.headers.get('authorization') ?? '';
  if (!/^Bearer [\w.-]{1,8192}$/.test(authorization)) return json(401);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return json(415);
  if (!request.body || Number(request.headers.get('content-length')) > 32768) return json(413);
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let raw = '', bytes = 0;
  while (true) {
    const {value,done} = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 32768) return json(413);
    raw += decoder.decode(value,{stream:true});
  }
  let body;
  try { body = JSON.parse(raw + decoder.decode()); } catch { return json(400); }
  const prompt = body?.prompt;
  const pair = body?.models;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 6000 ||
      !Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1]) return json(400);
  // Require the exact displayed model, even if configuration changed after discovery.
  const selected = pair.map(id => models.find(m => id === m.provider + '/' + m.model));
  if (!selected[0] || !selected[1]) return json(400);

  const amount = reserveMicroUSD(pair,prompt);
  if (!amount) return json(400);

  const auth = { headers: { apikey, authorization }, redirect: 'error' as const,
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]) };
  const user = await network(base + '/auth/v1/user', auth);
  if (!user.ok) return json(user.status >= 500 ? 503 : 401);
  const identity = await user.json();
  if (!identity?.id || !identity.email_confirmed_at || identity.is_anonymous) return json(401);
  const quota = await network(base + '/rest/v1/rpc/reserve_arena', {
    ...auth, method:'POST', headers:{...auth.headers, 'content-type':'application/json','x-arena-key':budgetKey},
    body:JSON.stringify({p_microusd:amount}),
  });
  if (!quota.ok) return json(503);
  const allowed = await quota.json();
  if (allowed === 'budget' || allowed === 'quota') return json(429,{reason:allowed});
  if (allowed !== 'reserved') return json(503);

  const results = await Promise.all(selected.map(async item => {
    const {provider,model} = item!;
    try {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(45000)]);
      const name = KEY_NAMES[provider];
      const result = await callProvider(provider, model, prompt, params,
        { [name]: env[name] },
        (input,init) => network(input,{...init, redirect:'error',signal}));
      if (typeof result.output !== 'string' || !result.output.trim() || result.output.length > 20000) return null;
      return {...result, complete:['stop','STOP','end_turn'].includes(result.finishReason)};
    } catch {
      // Never return provider error bodies, request data or credentials.
      return null;
    }
  }));
  return json(200, {results, params});
}

export async function handle(request: Request, env: Env, network: typeof fetch) {
  if (new URL(request.url).pathname !== '/api/arena/') return env.ASSETS.fetch(request);
  try { return await compare(request, env, network); }
  catch { return json(503); }
}

export default {
  fetch(request: Request, env: Env) { return handle(request, env, fetch); },
};
