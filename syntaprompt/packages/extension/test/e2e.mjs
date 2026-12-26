/**
 * End-to-end: loads the dev build into Chromium, opens a local chat-like page with a strict CSP,
 * drops a .upm on it, fills a variable and inserts the compiled prompt. Run: pnpm e2e
 */
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const ext = here('../dist');
const upm = readFileSync(here('../../../examples/kod-inceleme.upm'), 'utf8');
const shots = process.env.SHOTS;

const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Fake chat</title><link rel="stylesheet" href="/s.css"></head>
<body><main><div id="prompt-textarea" contenteditable="true"></div></main><script src="/app.js"></script></body></html>`;
const server = createServer((req, res) => {
  const csp = "default-src 'self'; script-src 'self'; style-src 'self'";
  if (req.url === '/s.css') return res.writeHead(200, { 'content-type': 'text/css' }).end('body{font:16px sans-serif;margin:40px;background:#fff}#prompt-textarea{border:1px solid #999;min-height:120px;padding:8px;width:600px;white-space:pre-wrap}');
  if (req.url === '/app.js') return res.writeHead(200, { 'content-type': 'text/javascript' }).end("window.sent=0;document.addEventListener('keydown',e=>{if(e.key==='Enter')window.sent++});");
  res.writeHead(200, { 'content-type': 'text/html', 'content-security-policy': csp }).end(PAGE);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const profile = mkdtempSync(join(tmpdir(), 'upm-ext-'));
const ctx = await chromium.launchPersistentContext(profile, {
  channel: 'chromium',
  headless: true,
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
  viewport: { width: 1280, height: 860 },
  deviceScaleFactor: shots ? 2 : 1,
});
const failures = [];
const check = (ok, what) => (ok ? console.log(`ok   ${what}`) : (failures.push(what), console.log(`FAIL ${what}`)));
try {
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(url);
  await page.waitForFunction(() => document.readyState === 'complete');
  await page.waitForTimeout(500);

  // Drop the file on the page.
  await page.evaluate((text) => {
    const dt = new DataTransfer();
    dt.items.add(new File([text], 'kod-inceleme.upm', { type: 'text/plain' }));
    const target = document.querySelector('main');
    target.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
    target.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, upm);
  const panel = page.locator('syntaprompt-panel .panel');
  await panel.waitFor({ state: 'visible', timeout: 5000 });
  check(true, 'dropping a .upm opens the panel');
  check((await panel.locator('h2').textContent()) === 'Güvenlik Odaklı Kod İncelemesi', 'panel shows the module name');
  check((await panel.locator('#insert').isDisabled()), 'insert is disabled until required values are given');

  await panel.locator('#v-kod').fill('eval(input())');
  await panel.locator('#v-kod').press('Enter');
  check((await page.evaluate(() => window.sent)) === 0, 'keys typed in the panel do not reach the page');
  await panel.locator('#target').selectOption('claude');
  if (shots) await page.screenshot({ path: join(shots, 'extension-panel.png') });
  await panel.locator('#insert').click();
  const text = await page.locator('#prompt-textarea').innerText();
  check(text.includes('eval(input())') && /<\w+>/.test(text), 'compiled prompt (Claude layout) is in the chat box');
  check(!(await panel.isVisible()), 'panel closes after inserting');
  if (shots) await page.screenshot({ path: join(shots, 'extension-inserted.png') });

  // Reopen through a second drop: the value comes back from the vault.
  await page.evaluate((t) => {
    const dt = new DataTransfer();
    dt.items.add(new File([t], 'kod-inceleme.upm'));
    document.body.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, upm);
  await panel.waitFor({ state: 'visible' });
  check((await panel.locator('#v-kod').inputValue()) === 'eval(input())\n', 'variable value is remembered');

  // Improve what the visitor typed in the chat box.
  await panel.locator('.close').click();
  await page.locator('#prompt-textarea').evaluate((el) => (el.textContent = ''));
  await page.locator('#prompt-textarea').click();
  await page.keyboard.type('Bana yapay zekâ hakkında bir blog yazısı yaz, çok uzun olmasın.');
  const floatBtn = page.locator('syntaprompt-float button');
  await floatBtn.waitFor({ state: 'visible', timeout: 5000 });
  check(true, 'the improve button appears next to the chat box');
  if (shots) await page.screenshot({ path: join(shots, 'extension-float.png') });
  await floatBtn.click();
  await panel.locator('h2', { hasText: 'Improve the prompt' }).waitFor({ timeout: 5000 });
  const missing = await panel.locator('.checks li.miss .pn').allTextContents();
  check(missing.includes('Role') && missing.includes('Output format'), `missing parts are listed (${missing.join(', ')})`);
  if (shots) await page.screenshot({ path: join(shots, 'extension-improve.png') });
  await panel.locator('#replace').click();
  const replaced = await page.locator('#prompt-textarea').innerText();
  check(/<task>/.test(replaced) && replaced.includes('blog'), 'the chat box text is rewritten for the model');
  await panel.locator('#undo').click();
  check((await page.locator('#prompt-textarea').innerText()).trim().startsWith('Bana yapay zekâ'), 'undo puts the original text back');
  await panel.locator('.close').click();
  await page.keyboard.press('Alt+Shift+P');

  // Prompt Meister (real project, no credentials): Community list, saved prompts without a session, options page sign-in.
  await page.evaluate(() => document.dispatchEvent(new Event('syntaprompt-e2e')));
  await page.locator('#prompt-textarea').evaluate((el) => (el.textContent = ''));
  const extId = (ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent('serviceworker'))).url().split('/')[2];
  const sw = ctx.serviceWorkers()[0];
  await sw.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true });
    await chrome.tabs.sendMessage(tab.id, { type: 'syntaprompt:toggle' });
  });
  await panel.locator('[data-meister="community"]').waitFor({ timeout: 5000 });
  await panel.locator('[data-meister="community"]').click();
  await panel.locator('h2', { hasText: 'Community prompts' }).waitFor();
  await page.waitForFunction(() => !document.querySelector('syntaprompt-panel')?.shadowRoot?.textContent?.includes('Loading'), null, { timeout: 15000 });
  const community = (await panel.locator('.body').innerText()).replace(/\s+/g, ' ');
  check(/Nothing has been published yet|—/.test(community), `Community list comes from Prompt Meister (${community.slice(0, 80)})`);
  await panel.locator('#back').click();
  await panel.locator('[data-meister="saved"]').click();
  await panel.locator('#signin').waitFor({ timeout: 15000 });
  check(true, 'saved prompts without a session ask to sign in');
  await panel.locator('#back').click();
  await panel.locator('#diag').click();
  const report = JSON.parse(await panel.locator('#report').innerText());
  check(report.found === 'selector' && report.selector === '#prompt-textarea' && report.site === 'dev', 'diagnostics report the matched selector');
  await panel.locator('#test').click();
  check((await page.locator('#prompt-textarea').innerText()).includes('SyntaPrompt test text'), 'diagnostics test insert reaches the chat box');
  if (shots) await page.screenshot({ path: join(shots, 'extension-diag.png') });
  const options = await ctx.newPage();
  options.on('pageerror', (e) => errors.push('options: ' + e.message));
  await options.goto(`chrome-extension://${extId}/options.html`);
  await options.locator('#login').waitFor({ state: 'visible', timeout: 10000 });
  await options.fill('#login-email', 'syntaprompt-e2e@example.invalid');
  await options.fill('#login-password', 'not-the-password');
  await options.click('#login button[type=submit]');
  await options.waitForFunction(() => document.getElementById('account-status')?.className === 'error', null, { timeout: 15000 });
  check((await options.textContent('#account-status'))?.includes('Wrong e-mail'), 'a wrong password is refused by Prompt Meister and explained');
  check(!(await options.isVisible('#signed-in')), 'the signed-in line stays hidden while signed out');
  if (shots) await options.screenshot({ path: join(shots, 'extension-options.png') });
  const loginFromPage = await page.evaluate(() => new Promise((r) => {
    try { chrome.runtime.sendMessage({ type: 'meister:login', email: 'x', password: 'y' }, r); } catch { r('no runtime in the page'); }
  })).catch(() => 'no runtime in the page');
  check(loginFromPage === 'no runtime in the page' || loginFromPage?.ok === false, 'a web page cannot ask the extension to sign in');

  // Language setting: Türkçe translates the options page at once and the panel on its next view.
  await options.selectOption('#lang', 'tr');
  check((await options.textContent('#h-account')) === 'Prompt Meister hesabı', 'options page switches to Turkish');
  await page.bringToFront();
  await panel.locator('#back').click();
  await panel.locator('#improve', { hasText: 'Kutudaki promptu iyileştir' }).waitFor({ timeout: 5000 });
  check(true, 'panel switches to Turkish');
  if (shots) await page.screenshot({ path: join(shots, 'extension-panel-tr.png') });
  await options.selectOption('#lang', 'auto');

  check(errors.length === 0, `no page errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
} finally {
  await ctx.close();
  server.close();
  rmSync(profile, { recursive: true, force: true });
}
if (failures.length) {
  console.log(`${failures.length} check(s) failed`);
  process.exit(1);
}
