// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findComposer, insertText } from '../src/inject.js';
import { MESSAGES, messages, resolveLang } from '../src/i18n.js';
import { loadModule, missingValues } from '../src/panel.js';
import { MATCHES, SITES, siteFor } from '../src/sites.js';
import { Store, type Area } from '../src/store.js';

const example = (n: string) => readFileSync(join(process.cwd(), '../../examples', n), 'utf8');

function memoryArea(): Area & { data: Record<string, unknown> } {
  const data: Record<string, unknown> = {};
  return {
    data,
    get: async (keys) => Object.fromEntries(keys.filter((k) => k in data).map((k) => [k, structuredClone(data[k])])),
    set: async (items) => void Object.assign(data, structuredClone(items)),
    remove: async (keys) => keys.forEach((k) => delete data[k]),
  };
}

describe('sites', () => {
  it('maps chat hosts to target profiles', () => {
    expect(siteFor('chatgpt.com')?.target).toBe('gpt');
    expect(siteFor('CLAUDE.AI')?.target).toBe('claude');
    expect(siteFor('gemini.google.com')?.target).toBe('gemini');
    expect(siteFor('evilclaude.ai')).toBeUndefined();
    expect(siteFor('example.com')).toBeUndefined();
    expect(MATCHES).toHaveLength(SITES.flatMap((s) => s.hosts).length);
    expect(MATCHES.every((m) => m.startsWith('https://'))).toBe(true);
  });
});

describe('inject', () => {
  it('finds the site composer before any other box', () => {
    document.body.innerHTML = '<textarea id="other"></textarea><div id="prompt-textarea" contenteditable="true"></div>';
    expect(findComposer(document, siteFor('chatgpt.com'))?.id).toBe('prompt-textarea');
    expect(findComposer(document, undefined, document.getElementById('other'))?.id).toBe('other');
  });
  it('fills a textarea through the prototype setter and appends to typed text', () => {
    document.body.innerHTML = '<textarea></textarea>';
    const ta = document.querySelector('textarea')!;
    const events: string[] = [];
    ta.addEventListener('input', () => events.push(ta.value));
    expect(insertText(ta, 'one')).toBe(true);
    expect(insertText(ta, 'two')).toBe(true);
    expect(ta.value).toBe('one\n\ntwo');
    expect(events).toEqual(['one', 'one\n\ntwo']);
  });
  it('fills a contenteditable box, keeping line breaks', () => {
    document.body.innerHTML = '<div contenteditable="true"></div>';
    const div = document.querySelector('div')!;
    expect(insertText(div, 'a\n\nb')).toBe(true);
    expect(div.textContent).toContain('a');
    expect(div.textContent).toContain('b');
  });
});

describe('store', () => {
  it('keeps recent modules newest first and values per module', async () => {
    const area = memoryArea();
    const s = new Store(area);
    await s.remember({ id: 'a', name: 'A', source: 'x' }, 1);
    await s.remember({ id: 'b', name: 'B', source: 'y' }, 2);
    await s.remember({ id: 'a', name: 'A', source: 'x2' }, 3);
    expect((await s.recent()).map((r) => [r.id, r.source])).toEqual([['a', 'x2'], ['b', 'y']]);
    await s.saveValues('a', { k: 'v', empty: '' });
    expect(await s.values('a')).toEqual({ k: 'v' });
    await s.forget('a');
    expect(await s.values('a')).toEqual({});
    expect((await s.recent()).map((r) => r.id)).toEqual(['b']);
  });
});

describe('modules', () => {
  it('loads .upm files and raw prompts, and lists missing values', () => {
    const m = loadModule(example('kod-inceleme.upm'));
    expect(m.document.meta.id).toBe('kod-inceleme');
    expect(missingValues(m.document, {})).toEqual(['kod']);
    expect(missingValues(m.document, { kod: 'x' })).toEqual([]);
    const raw = loadModule('Sen bir çevirmensin. {{metin}} metnini İngilizceye çevir.');
    expect(raw.note).toMatch(/Parsed from plain text/);
    expect(loadModule('Sen bir çevirmensin. {{metin}} metnini İngilizceye çevir.', messages('tr')).note).toMatch(/Düzyazıdan ayrıştırıldı/);
    expect(raw.source).toMatch(/^---/);
    expect(() => loadModule('---\nupm: "0.1"\nid: x\nname: X\n---\n## @role\nR\n')).toThrow(/Not a valid .upm/);
  });
});

describe('improve', () => {
  it('finds missing parts and rewrites for the target', async () => {
    const { improve } = await import('../src/improve.js');
    expect(improve('merhaba', 'gpt')).toBeUndefined();
    const r = improve('Bana yapay zekâ hakkında bir blog yazısı yaz, çok uzun olmasın.', 'claude')!;
    expect(r.present.goal).toBe(true);
    expect(r.missing).toContain('role');
    expect(r.missing).toContain('output');
    expect(r.text).toMatch(/<\w+>/);
    const full = improve('Sen deneyimli bir editörsün. {{metin}} metnini özetle. Okur yöneticiler. En fazla 100 kelime. Çıktıyı madde listesi olarak ver.', 'gpt')!;
    expect(full.missing).toEqual([]);
    expect(full.variables).toEqual(['metin']);
  });
});

describe('read and replace the message box', () => {
  it('reads and replaces a textarea through the prototype setter', async () => {
    const { readText, replaceText } = await import('../src/inject.js');
    document.body.innerHTML = '<textarea>eski metin</textarea>';
    const ta = document.querySelector('textarea')!;
    const seen: string[] = [];
    ta.addEventListener('input', () => seen.push(ta.value));
    expect(readText(ta)).toBe('eski metin');
    expect(replaceText(ta, 'yeni\nmetin')).toBe(true);
    expect(seen).toEqual(['yeni\nmetin']);
  });
  it('replaces the whole content of a contenteditable box', async () => {
    const { readText, replaceText } = await import('../src/inject.js');
    document.body.innerHTML = '<div contenteditable="true"><p>eski</p><p>metin</p></div>';
    const div = document.querySelector('div')!;
    expect(readText(div)).toContain('eski');
    expect(replaceText(div, 'satır bir\nsatır iki')).toBe(true);
    expect(div.textContent).not.toContain('eski');
    expect(div.textContent).toContain('satır iki');
  });
});

describe('settings', () => {
  it('defaults to showing the button and saves changes', async () => {
    const area = memoryArea();
    const s = new Store(area);
    expect(await s.settings()).toEqual({ floatButton: true, lang: 'auto' });
    await s.saveSettings({ floatButton: false });
    expect((await s.settings()).floatButton).toBe(false);
    await s.saveSettings({ lang: 'tr' });
    expect(await s.settings()).toEqual({ floatButton: false, lang: 'tr' });
  });
});

describe('diagnose', () => {
  it('reports which selector found the box, without the text', async () => {
    const { diagnose } = await import('../src/inject.js');
    document.body.innerHTML = '<div id="prompt-textarea" class="ProseMirror" contenteditable="true">gizli metin</div>';
    const d = diagnose(document, siteFor('chatgpt.com'), null);
    expect(d.found).toBe('selector');
    expect(d.selector).toBe('#prompt-textarea');
    expect(d.element).toMatchObject({ tag: 'div', editable: 'contenteditable', editor: 'ProseMirror' });
    expect(d.textLength).toBe('gizli metin'.length);
    expect(JSON.stringify(d)).not.toContain('gizli');
    document.body.innerHTML = '';
    expect(diagnose(document, siteFor('claude.ai'), null).found).toBe('none');
  });
});

describe('i18n', () => {
  it('has the same keys in English and Turkish', () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v).map((x) => `${k}.${x}`) : [k])).sort();
    expect(keys(MESSAGES.tr)).toEqual(keys(MESSAGES.en));
  });

  it('uses the chosen language, else the browser language', () => {
    expect(resolveLang('tr')).toBe('tr');
    expect(resolveLang('en')).toBe('en');
    expect(['en', 'tr']).toContain(resolveLang('auto'));
  });
});
