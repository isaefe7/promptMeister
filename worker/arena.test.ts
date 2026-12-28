import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import {expect, it, vi} from 'vitest';
import {handle} from './arena';

const origin = 'https://example.test';
const endpoint = origin + '/api/arena/';
const env = {
  ASSETS:{fetch:async () => new Response('asset',{status:404})},
  ARENA_BUDGET_KEY:'a'.repeat(64), ARENA_ENABLED:'true', ARENA_SUPABASE_URL:'https://db.example.test', ARENA_SUPABASE_ANON_KEY:'public',
  OPENAI_API_KEY:'hidden-key', OPENAI_MODEL:'gpt-5.4-nano',
  GEMINI_API_KEY:'second-key', GEMINI_MODEL:'gemini-3.1-flash-lite',
  ANTHROPIC_API_KEY:'third-key', ANTHROPIC_MODEL:'claude-haiku-5-5',
};
const pair = ['openai/gpt-5.4-nano','gemini/gemini-3.1-flash-lite'];
function post(models=pair,prompt='compare',authorization='Bearer token') {
  return new Request(endpoint,{method:'POST',headers:{authorization,origin,'content-type':'application/json'},
    body:JSON.stringify({models,prompt})});
}
const user = {id:'test',email_confirmed_at:'2026-01-01'};
function mock(allowed='reserved') {
  return vi.fn(async (input:RequestInfo | URL, _init?:RequestInit) => {
    const url = String(input);
    if (url.endsWith('/user')) return Response.json(user);
    if (url.endsWith('/reserve_arena')) return Response.json(allowed);
    if (url.includes('openai.com')) return Response.json({model:'version',choices:[{message:{content:'A'},finish_reason:'stop'}]});
    if (url.includes('googleapis.com')) return Response.json({candidates:[{content:{parts:[{text:'B'}]},finishReason:'MAX_TOKENS'}]});
    return new Response('third-key private error',{status:500});
  });
}

it('keeps static routing, gates the API and lists no secrets', async () => {
  const network = mock();
  expect((await handle(new Request(origin+'/missing'),env,network)).status).toBe(404);
  expect((await handle(post(),{...env,ARENA_ENABLED:undefined},network)).status).toBe(503);
  const response = await handle(new Request(endpoint),env,network);
  expect(await response.text()).not.toContain('-key');
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(network).not.toHaveBeenCalled();
});
it('rejects missing auth, duplicate or unknown models and oversized inputs before I/O',async () => {
  const network = mock();
  for (const req of [post(pair,'hello',''),post([pair[0],pair[0]]),post(['unknown',pair[1]]),
    post(pair,'x'.repeat(6001)),post(pair,'x'.repeat(33000))]) {
    expect((await handle(req,env,network)).status).toBeGreaterThanOrEqual(400);
  }
  expect(network).not.toHaveBeenCalled();
});
it('fails closed before provider calls',async () => {
  const network = mock('quota');
  expect((await handle(post(),env,network)).status).toBe(429);
  expect(network).toHaveBeenCalledTimes(2);
  expect(JSON.parse(String(network.mock.calls[1][1]?.body))).toEqual({p_microusd:3281});
  expect(new Headers(network.mock.calls[1][1]?.headers).get('x-arena-key')).toBe(env.ARENA_BUDGET_KEY);
  network.mockResolvedValueOnce(Response.json({id:'unverified'}));
  expect((await handle(post(),env,network)).status).toBe(401);
  network.mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json({ok:true}));
  expect((await handle(post(),env,network)).status).toBe(503);
});
it('uses the same input and limits, without forwarding login credentials',async () => {
  const network = mock();
  const result = await (await handle(post(),env,network)).json();
  expect(result.results).toMatchObject([{output:'A',complete:true},{output:'B',complete:false}]);
  const calls = network.mock.calls.slice(2).map(c => c[1]!);
  expect(JSON.stringify(calls)).not.toContain('Bearer token');
  expect(JSON.stringify(calls)).not.toContain(env.ARENA_BUDGET_KEY);
  const [a,b] = calls.map(c => JSON.parse(String(c.body)));
  expect(a.messages[0].content).toBe(b.contents[0].parts[0].text);
  expect(a.max_completion_tokens).toBe(b.generationConfig.maxOutputTokens);
  expect(a.max_completion_tokens).toBe(1024);
  expect(a).not.toHaveProperty('temperature');
  expect(b.generationConfig).not.toHaveProperty('temperature');
});
it('preserves the successful side and redacts failures',async () => {
  const network = mock();
  const response = await handle(post(['anthropic/claude-haiku-5-5',pair[0]]),env,network);
  const payload = JSON.parse(String(network.mock.calls[2][1]?.body));
  expect(payload).not.toHaveProperty('temperature');
  expect(payload.max_tokens).toBe(1024);
  const data = await response.json();
  expect(data.results).toMatchObject([null,{output:'A'}]);
  expect(JSON.stringify(data)).not.toContain('private error');
});

it('rejects missing budget configuration and unpriced models before I/O',async () => {
  const network = mock();
  expect((await handle(post(),{...env,ARENA_BUDGET_KEY:''},network)).status).toBe(503);
  expect((await handle(post(),{...env,OPENAI_MODEL:'new-model'},network)).status).toBe(400);
  expect(network).not.toHaveBeenCalled();
});

it('stops at the global limit without sending a provider request', async () => {
  const network = mock('budget');
  const response = await handle(post(),env,network);
  expect(response.status).toBe(429);
  expect(await response.json()).toEqual({reason:'budget'});
  expect(network).toHaveBeenCalledTimes(2);
});

it('only dispatches one pair when simultaneous accounts compete for the last reservation',async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema pm_internal; grant usage on schema pm_internal to authenticated;
      create schema auth;
      create table auth.users (id uuid primary key,email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable
        as $$ select current_setting('test.uid')::uuid $$;`);
    for (const name of ['20261227173000_arena_quota','20261227180000_arena_budget']) {
      await db.exec(readFileSync('supabase/migrations/' + name + '.sql','utf8'));
    }
    const ids = ['10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002'];
    for (const id of ids) await db.query('insert into auth.users values ($1,now())',[id]);
    await db.query("update pm_internal.arena_budget set daily_limit=3281, worker_key_hash=sha256(convert_to($1,'UTF8'))",[env.ARENA_BUDGET_KEY]);
    const providers = mock();
    const network:typeof fetch = async (input,init) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      const id = headers.get('authorization')?.slice(7);
      if (url.endsWith('/user')) return Response.json({...user,id});
      if (!url.endsWith('/reserve_arena')) return providers(url,init);
      return db.transaction(async tx => {
        await tx.exec('set local role authenticated');
        await tx.query("select set_config('test.uid',$1,true),set_config('request.headers',$2,true)",
          [id,JSON.stringify({'x-arena-key':headers.get('x-arena-key')})]);
        const amount = JSON.parse(String(init?.body)).p_microusd;
        const result = await tx.query<{status:string}>('select public.reserve_arena($1) as status',[amount]);
        return Response.json(result.rows[0].status);
      });
    };
    const responses = await Promise.all(ids.map(id => handle(post(pair,'compare','Bearer '+id),env,network)));
    expect(responses.map(r=>r.status).sort()).toEqual([200,429]);
    expect(providers).toHaveBeenCalledTimes(2);
    expect((await db.query('select reserved::int from pm_internal.arena_budget')).rows).toEqual([{reserved:3281}]);
    expect((await db.query('select comparisons from pm_internal.arena_quota')).rows).toEqual([{comparisons:1}]);
  } finally {
    await db.close();
  }
},30000);
