import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseVerdict, pickRoute, runWorkflow, WorkflowError, type ChatModel, type CompiledMessage, type RunEvent } from '../src/index.js';

const example = (name: string) => readFileSync(new URL(`../../../examples/${name}.upm`, import.meta.url), 'utf8');
const lastUser = (m: CompiledMessage[]) => [...m].reverse().find((x) => x.role === 'user')!.content;

/** Fake model: answers with the first rule whose pattern matches the last user message. */
function fake(rules: [RegExp, string | ((prompt: string, n: number) => string)][], delayMs = 0) {
  const prompts: string[] = [];
  let active = 0;
  let peak = 0;
  const model: ChatModel & { prompts: string[]; peak: () => number } = {
    name: 'fake',
    prompts,
    peak: () => peak,
    async generate(messages, options) {
      const prompt = lastUser(messages);
      prompts.push(prompt);
      active++;
      peak = Math.max(peak, active);
      try {
        if (delayMs) {
          await new Promise<void>((resolve, reject) => {
            const t = setTimeout(resolve, delayMs);
            options?.signal?.addEventListener('abort', () => (clearTimeout(t), reject(options.signal!.reason)), { once: true });
          });
        }
        const n = prompts.filter((p) => p === prompt).length;
        for (const [re, answer] of rules) if (re.test(prompt)) return typeof answer === 'string' ? answer : answer(prompt, n);
        return 'default answer';
      } finally {
        active--;
      }
    },
  };
  return model;
}

const LINEAR = `---
upm: "0.1"
id: linear
name: Linear
variables:
  topic: { type: string }
steps:
  - id: a
  - id: b
    needs: [a]
  - id: c
---

## @goal
Shared goal.

# @step a

## @goal
Write notes on {{topic}}.

# @step b

## @goal
Summarize.

## @context
{{steps.a.output}}

# @step c

## @goal
Independent work.
`;

describe('runWorkflow', () => {
  it('passes outputs between steps in dependency order', async () => {
    const model = fake([
      [/Write notes on cats/, 'NOTES-A'],
      [/NOTES-A/, 'SUMMARY-B'],
    ]);
    const events: RunEvent[] = [];
    const r = await runWorkflow(LINEAR, { model, inputs: { topic: 'cats' }, onEvent: (e) => events.push(e) });
    expect(r.finalStep).toBe('c');
    expect(r.steps.map((s) => [s.id, s.output])).toEqual([
      ['a', 'NOTES-A'],
      ['b', 'SUMMARY-B'],
      ['c', 'default answer'],
    ]);
    expect(r.calls).toBe(3);
    expect(events.filter((e) => e.type === 'step:done')).toHaveLength(3);
  });

  it('runs independent steps in parallel up to the concurrency limit', async () => {
    const parallel = fake([], 20);
    await runWorkflow(LINEAR, { model: parallel, inputs: { topic: 'x' } });
    expect(parallel.peak()).toBe(2);
    const serial = fake([], 5);
    await runWorkflow(LINEAR, { model: serial, inputs: { topic: 'x' }, concurrency: 1 });
    expect(serial.peak()).toBe(1);
  });

  it('refuses to start with missing variables', async () => {
    const model = fake([]);
    await expect(runWorkflow(LINEAR, { model })).rejects.toBeInstanceOf(WorkflowError);
    expect(model.prompts).toHaveLength(0);
  });

  it('routes to one branch and skips the others', async () => {
    const model = fake([
      [/exactly one word/, 'İade.'],
      [/İade koşullarını/, 'IADE-TASLAK'],
      [/VERDICT/, 'Sorun yok.\nVERDICT: PASS'],
      [/IADE-TASLAK/, 'SON-YANIT'],
    ]);
    const r = await runWorkflow(example('destek-talebi'), { model, inputs: { talep: 'Ürünü iade etmek istiyorum.', urun: 'Notik' } });
    const status = Object.fromEntries(r.steps.map((s) => [s.id, s.status]));
    expect(status).toEqual({ tur: 'done', hata: 'skipped', iade: 'done', soru: 'skipped', yanit: 'done', denetim: 'done' });
    expect(r.steps.find((s) => s.id === 'tur')!.route).toBe('iade');
    expect(r.output).toBe('SON-YANIT');
    expect(r.steps.find((s) => s.id === 'denetim')).toMatchObject({ verdict: 'pass', output: 'Sorun yok.' });
  });

  it('sends work back to the revised step until the critic passes', async () => {
    let version = 1;
    const model = fake([
      [/exactly one word/, 'soru'],
      [/Soruyu doğrudan/, 'TASLAK'],
      [/reviewer raised/, () => `YANIT-v${++version}`],
      [/VERDICT/, (p) => (p.includes('YANIT-v3') ? 'Tamam.\nVERDICT: PASS' : `1. Eksik.\nVERDICT: REVISE`)],
      [/TASLAK/, 'YANIT-v1'],
    ]);
    const events: RunEvent[] = [];
    const r = await runWorkflow(example('destek-talebi'), {
      model,
      inputs: { talep: 'Fatura nerede?', urun: 'Notik' },
      onEvent: (e) => events.push(e),
    });
    expect(r.output).toBe('YANIT-v3');
    expect(r.steps.find((s) => s.id === 'yanit')).toMatchObject({ revisions: 2, calls: 3 });
    expect(r.steps.find((s) => s.id === 'denetim')).toMatchObject({ verdict: 'pass', calls: 3 });
    expect(events.filter((e) => e.type === 'step:revise').map((e) => (e as { round: number }).round)).toEqual([1, 2]);
    expect(model.prompts.find((p) => p.includes('reviewer raised'))).toContain('Your previous answer:\n<<<\nYANIT-v1');
  });

  it('stops after max_rounds and warns', async () => {
    const model = fake([
      [/exactly one word/, 'hata'],
      [/VERDICT/, 'Kötü.\nVERDICT: REVISE'],
    ]);
    const r = await runWorkflow(example('destek-talebi'), { model, inputs: { talep: 'Çöküyor', urun: 'Notik' } });
    expect(r.steps.find((s) => s.id === 'yanit')!.revisions).toBe(2);
    expect(r.steps.find((s) => s.id === 'denetim')!.verdict).toBe('revise');
    expect(r.warnings.join('\n')).toMatch(/still asks for changes after 2/);
  });

  it('fails clearly when a router names no route', async () => {
    const model = fake([[/exactly one word/, 'Bilmiyorum']]);
    const err = await runWorkflow(example('destek-talebi'), { model, inputs: { talep: 'x', urun: 'y' } }).catch((e) => e);
    expect(err).toBeInstanceOf(WorkflowError);
    expect(err.step).toBe('tur');
    expect(err.message).toMatch(/names none of: hata, iade, soru/);
  });

  it('can be cancelled', async () => {
    const controller = new AbortController();
    const model = fake([], 50);
    const run = runWorkflow(LINEAR, { model, inputs: { topic: 'x' }, signal: controller.signal });
    setTimeout(() => controller.abort(new Error('stop')), 10);
    await expect(run).rejects.toThrow('stop');
    expect(model.prompts.length).toBeLessThan(3);
  });

  it('runs single-step modules as one call', async () => {
    const r = await runWorkflow(example('kod-inceleme'), { model: fake([[/eval/, '{"ok":true}']]), inputs: { kod: 'eval(x)' } });
    expect(r).toMatchObject({ output: '{"ok":true}', finalStep: 'main', calls: 1 });
  });
});

describe('helpers', () => {
  it('picks routes from free-form answers', () => {
    expect(pickRoute('İADE', ['hata', 'iade'])).toBe('iade');
    expect(pickRoute('Bu bir hata kaydı, iade değil', ['hata', 'iade'])).toBe('hata');
    expect(pickRoute('**soru**', ['soru'])).toBe('soru');
    expect(pickRoute('hatalı', ['hata'])).toBeUndefined();
  });
  it('reads the last verdict line', () => {
    expect(parseVerdict('1. X\n\n**VERDICT: REVISE**')).toEqual({ critique: '1. X', verdict: 'revise' });
    expect(parseVerdict('verdict: pass')).toEqual({ critique: '', verdict: 'pass' });
    expect(parseVerdict('no verdict')).toEqual({ critique: 'no verdict' });
  });
});
