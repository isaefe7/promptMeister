import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { main, VERSION, type IO } from '../src/main.js';

const example = (name: string) => readFileSync(new URL(`../../../examples/${name}`, import.meta.url), 'utf8');

function memory(files: Record<string, string> = {}) {
  const fs = new Map(Object.entries(files));
  let out = '';
  let err = '';
  const io: IO = {
    stdout: (t) => void (out += t),
    stderr: (t) => void (err += t),
    read: (p) => {
      if (!fs.has(p)) throw Object.assign(new Error(`ENOENT: ${p}`), { code: 'ENOENT' });
      return fs.get(p)!;
    },
    write: (p, c) => void fs.set(p, c),
    exists: (p) => fs.has(p),
  };
  const run = async (...argv: string[]) => {
    out = '';
    err = '';
    const code = await main(argv, io);
    return { code, out, err };
  };
  return { fs, run, io };
}

describe('upm cli', () => {
  it('prints help and version', async () => {
    const { run } = memory();
    expect((await run('--help')).out).toContain('Usage: upm <command>');
    expect((await run('--version')).out).toBe(`${VERSION}\n`);
    expect((await run()).code).toBe(2);
    expect((await run('nope')).err).toMatch(/Unknown command "nope"/);
    expect((await run('compile', '--bogus', 'x')).code).toBe(2);
  });

  it('parses a prompt to .upm', async () => {
    const { fs, run } = memory({ '-': 'Lütfen [konu] hakkında 3 maddelik bir özet yaz. Asla emoji kullanma.' });
    const r = await run('parse', '-', '-o', 'out.upm');
    expect(r.code).toBe(0);
    expect(r.err).toMatch(/^confidence 0\.\d+ \(goal: cue, language: tr\) → out\.upm/);
    expect(fs.get('out.upm')).toContain('## @goal\n{{konu}} hakkında 3 maddelik bir özet yaz.');
    const j = JSON.parse((await run('parse', '-', '--json')).out);
    expect(j.lang).toBe('tr');
    expect((await run('parse', '-', '--lang', 'de')).code).toBe(2);
  });

  it('validates files with exit codes', async () => {
    const bad = example('kod-inceleme.upm').replace('## @goal', '## @goal\n{{nope}}');
    const { run } = memory({ 'a.upm': example('kod-inceleme.upm'), 'b.upm': bad, 'c.upm': example('kod-inceleme.upm').replace(/^# UPM.*\n/gm, '') });
    const ok = await run('validate', 'a.upm');
    expect(ok).toMatchObject({ code: 0, out: 'ok   a.upm\n' });
    const fail = await run('validate', 'a.upm', 'b.upm');
    expect(fail.code).toBe(1);
    expect(fail.out).toContain('FAIL b.upm');
    expect(fail.err).toMatch(/error E_UNDEFINED_VARIABLE b\.upm line \d+/);
    expect((await run('validate', 'c.upm')).code).toBe(0); // missing preamble is only a warning
    expect((await run('validate', '--strict', 'c.upm')).code).toBe(1);
    expect(JSON.parse((await run('validate', '--json', 'a.upm')).out)[0].ok).toBe(true);
  });

  it('compiles for a target with variables, compression and formats', async () => {
    const { run } = memory({ 'k.upm': example('kod-inceleme.upm'), 'vars.json': '{"kod": "eval(x)"}' });
    const r = await run('compile', 'k.upm', '-t', 'claude', '--var', 'kod=eval(input())');
    expect(r.code).toBe(0);
    expect(r.out).toContain('<task>');
    expect(r.out).toContain('eval(input())');
    const msgs = JSON.parse((await run('compile', 'k.upm', '-t', 'gpt', '--vars', 'vars.json', '--format', 'messages')).out);
    expect(msgs.map((m: { role: string }) => m.role)).toEqual(['system', 'user']);
    const tpl = await run('compile', 'k.upm');
    expect(tpl.out).toContain('{{kod}}');
    expect((await run('compile', 'k.upm', '-c', 'huge')).code).toBe(2);
    expect((await run('compile', 'k.upm', '-t', 'nope')).err).toMatch(/Unknown target "nope"/);
  });

  it('reports missing variables and compiles raw prompts and single steps', async () => {
    const { run } = memory({ 'm.upm': example('musteri-sikayet-yaniti.upm'), 'w.upm': example('arastirma-raporu.upm'), 'raw.txt': 'Write a haiku about autumn. Never rhyme.' });
    const missing = await run('compile', 'm.upm', '--var', 'ton=resmi');
    expect(missing.code).toBe(1);
    expect(missing.err).toMatch(/E_MISSING_VARIABLE.*sikayet, sirket/);
    expect((await run('compile', 'raw.txt')).out).toContain('- MUST NOT: Rhyme.');
    const step = await run('compile', 'w.upm', '--step', 'denetim');
    expect(step.out).toContain('Hakemlik yapan');
    expect(step.out).not.toContain('Denetim bulgularını uygulayarak');
    expect((await run('compile', 'w.upm', '--step', 'x')).err).toMatch(/No step "x"/);
  });

  it('fills a copy without sensitive values', async () => {
    const { fs, run } = memory({ 'm.upm': example('musteri-sikayet-yaniti.upm') });
    const r = await run('fill', 'm.upm', '--var', 'sirket=Acme', '--var', 'siparis_no=TR-9', '-o', 'acme.upm');
    expect(r.code).toBe(0);
    expect(r.err).toMatch(/W_SENSITIVE_NOT_EMBEDDED/);
    expect(fs.get('acme.upm')).toContain('Acme müşteri deneyimi');
    expect(fs.get('acme.upm')).not.toContain('TR-9');
    expect((await run('validate', 'acme.upm')).code).toBe(0);
    expect((await run('fill', 'm.upm')).code).toBe(2);
  });

  it('counts tokens', async () => {
    const { run } = memory({ 'k.upm': example('kod-inceleme.upm'), 'raw.txt': 'Please could you write a very short poem about the sea, thanks!' });
    const r = await run('count', 'k.upm', '--targets', 'gpt,claude');
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/^gpt\s+\d+/m);
    expect(r.out).toMatch(/^claude ~\s+\d+/m);
    const j = JSON.parse((await run('count', 'raw.txt', '--json', '--targets', 'gpt')).out);
    expect(j.raw.tokens).toBeGreaterThan(0);
    expect(j.targets[0].savedVsRaw).toBeDefined();
  });

  it('exports the upload-safe copy, inits starters and lists targets', async () => {
    const { fs, run } = memory({ 'k.upm': example('kod-inceleme.upm') });
    expect((await run('export', 'k.upm')).code).toBe(0);
    expect(fs.get('k.upm.md')).toBe(fs.get('k.upm'));
    expect((await run('init')).code).toBe(0);
    expect((await run('validate', 'prompt.upm')).code).toBe(0);
    expect((await run('init')).code).toBe(2); // exists
    expect((await run('init', 'wf.upm', '--workflow', '--name', 'Blog Workflow')).code).toBe(0);
    expect(fs.get('wf.upm')).toContain('id: blog-workflow');
    expect((await run('validate', '--strict', 'wf.upm', 'prompt.upm')).code).toBe(0);
    const t = await run('targets');
    expect(t.out.split('\n').filter(Boolean)).toHaveLength(10);
  });

  it('runs a workflow against an OpenAI-compatible server', async () => {
    const { run, io } = memory({ 'flow.upm': example('destek-talebi.upm') });
    const bodies: { messages: { role: string; content: string }[]; model: string }[] = [];
    io.fetch = (async (_url: string, init: { body: string }) => {
      const body = JSON.parse(init.body);
      bodies.push(body);
      const prompt: string = body.messages.at(-1).content;
      const content = /exactly one word/.test(prompt) ? 'iade' : /VERDICT/.test(prompt) ? 'VERDICT: PASS' : /IADE/.test(prompt) ? 'Merhaba, iade başlatıldı.' : 'IADE';
      return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await run('run', 'flow.upm', '--url', 'http://x/v1', '--model', 'm', '--var', 'talep=İade istiyorum', '--var', 'urun=Notik');
    expect(r.code).toBe(0);
    expect(r.out).toBe('Merhaba, iade başlatıldı.\n');
    expect(r.err).toMatch(/✓ tur → iade/);
    expect(r.err).toMatch(/– hata skipped/);
    expect(r.err).toMatch(/done: 4 model call/);
    expect(bodies[0]!.model).toBe('m');

    const j = await run('run', 'flow.upm', '--url', 'http://x/v1', '--model', 'm', '--var', 'talep=x', '--var', 'urun=y', '--json', '-q');
    expect(j.err).toBe('');
    expect(JSON.parse(j.out).steps.map((s: { id: string }) => s.id)).toEqual(['tur', 'hata', 'iade', 'soru', 'yanit', 'denetim']);
  });

  it('reports run errors and usage errors', async () => {
    const { run, io } = memory({ 'flow.upm': example('destek-talebi.upm') });
    io.fetch = (async () => new Response(JSON.stringify({ choices: [{ message: { content: '?' } }] }))) as unknown as typeof fetch;
    expect((await run('run', 'flow.upm')).code).toBe(2);
    expect((await run('run', 'flow.upm', '--url', 'http://x')).err).toMatch(/--url needs --model/);
    const missing = await run('run', 'flow.upm', '--url', 'http://x', '--model', 'm');
    expect(missing.code).toBe(1);
    expect(missing.err).toMatch(/talep/);
    const bad = await run('run', 'flow.upm', '--url', 'http://x', '--model', 'm', '--var', 'talep=x', '--var', 'urun=y');
    expect(bad.code).toBe(1);
    expect(bad.err).toMatch(/step "tur": Router "tur" answered "\?"/);
  });
});
