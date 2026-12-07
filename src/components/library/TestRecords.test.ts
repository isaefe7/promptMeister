import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import tr from '../../i18n/tr/library.ts';
import { evidenceSchema, type ShownRecord } from '../../lib/prompt-evidence.ts';
import TestRecords from './TestRecords.astro';

const copy = tr.detail.tests;

function shown(id: string, stale: boolean, output: string, finishReason: string): ShownRecord {
  const run = { output, inputTokens: 10, outputTokens: 20, finishReason, latencyMs: 5 };
  return {
    id,
    stale,
    record: evidenceSchema.parse({
      prompt: 'problemi-adim-adim-coz',
      locale: 'tr',
      provider: 'openai',
      model: 'model-x',
      version: 'model-x-2026',
      date: '2026-12-07',
      parameters: { temperature: 0.7, max_output_tokens: 4096 },
      promptSha256: 'a'.repeat(64),
      input: 'Gönderilen <b>metin</b>',
      runs: [run, { ...run, finishReason: 'stop' }],
      verdict: 'ok',
    }),
  };
}

async function render(records: ShownRecord[]): Promise<string> {
  const container = await AstroContainer.create();
  return container.renderToString(TestRecords, { props: { records } });
}

describe('TestRecords', () => {
  it('prints model output as text, never as HTML', async () => {
    const html = await render([shown('a', false, '<script>alert(1)</script>\n  indented', 'length')]);
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;b&gt;metin&lt;/b&gt;');
  });

  it('puts the input and every output in an expandable section per record', async () => {
    const html = await render([shown('a', false, 'Bir', 'stop'), shown('b', true, 'İki', 'stop')]);
    expect(html.match(/<details/g)).toHaveLength(2);
    expect(html.match(/class="tests__output"/g)?.length).toBeGreaterThanOrEqual(6);
  });

  it('notes a cut-off output and a stale test', async () => {
    const html = await render([shown('a', true, 'Kesik', 'length')]);
    expect(html).toContain(copy.truncated);
    expect(html).toContain(copy.stale);
  });

  it('says so when the model returned nothing', async () => {
    const html = await render([shown('a', false, '', 'SAFETY')]);
    expect(html).toContain(copy.emptyOutput);
  });

  it('keeps the untested view when there are no records', async () => {
    expect(await render([])).toContain(copy.untested);
  });
});
