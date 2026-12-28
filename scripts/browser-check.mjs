// Offline smoke tests against the actual static build. Use installed Chrome, no server or remote accounts.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const origin = 'http://localhost:4199';
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 320, height: 800 } });
  context.setDefaultTimeout(15000);
  await context.addInitScript({ path: createRequire(import.meta.url).resolve('axe-core/axe.min.js') });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const path = resolve('dist', '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!path.startsWith(resolve('dist') + sep) || !existsSync(path)) return route.abort();
    return route.fulfill({ path });
  });

  const errors = [];
  for (const [lang, lab, community, colorScheme] of [
    ['tr', 'prompt-laboratuvari', 'topluluk', 'light'],
    ['en', 'prompt-lab', 'community', 'dark'],
  ]) {
    const page = await context.newPage();
    await page.emulateMedia({ colorScheme });
    const scripts = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', req => {
      if (req.resourceType() === 'script') scripts.push(req.url());
    });
    const tokens = () => scripts.filter(url => url.includes('/tokens.')).length;
    const check = async label => {
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ': overflow');
      const issues = await page.evaluate(async () => {
        const runOnly = { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] };
        return (await window.axe.run({ runOnly })).violations.map(v => [v.id, v.nodes[0].target]);
      });
      if (issues.length) errors.push(label + ': ' + JSON.stringify(issues));
    };
    const home = origin+'/'+lang+'/';
    await page.setViewportSize({ width: 1360, height: 850 });
    for (const route of lang === 'tr' ? ['prompt-kutuphanesi/', 'ogren/'] : ['prompt-library/', 'learn/']) {
      await page.goto(home + route);
      const card = page.locator('.card-lift').first();
      await card.hover();
      const offset = el => new DOMMatrix(getComputedStyle(el).transform).m42;
      assert.equal(await card.evaluate(offset), 0);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.waitForFunction(() => {
        const style = getComputedStyle(document.querySelector('.card-lift'));
        return new DOMMatrix(style.transform).m42 === -6 && style.boxShadow.includes('17px 36px');
      });
      await page.evaluate(() => document.documentElement.dataset.motion = 'reduce');
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.card-lift')).transform === 'none');
      await page.emulateMedia({ reducedMotion: 'reduce' });
    }
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(home + (lang === 'tr' ? 'hesabim/' : 'account/'));
    await page.locator('[data-account-signed-out]').waitFor();
    assert.equal(await page.locator('#account-connections').isVisible(), false);
    assert.deepEqual(await page.locator('[data-connect]').evaluateAll(nodes =>
      nodes.map(node => [node.dataset.connect, node.disabled])), [['google', true], ['github', true]]);
    await page.goto(home+'upm/');
    await check(lang+'/upm');
    await page.click('[data-lang-toggle]');
    const flags = await page.locator('[data-lang-switcher] .flag').evaluateAll(nodes =>
      nodes.map(node => {
        const { width, height } = node.getBoundingClientRect();
        return [width, height];
      }),
    );
    assert.deepEqual(flags, [[24, 16], [24, 16], [24, 16]]);
    await page.keyboard.press('Escape');
    // Exercise the drawer without signing in. Only expose its trigger in this test page.
    await page.evaluate(() => document.querySelector('[data-site-header]').dataset.authState = 'user');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    for (const [trigger, surface, duration] of [
      ['[data-lang-toggle]', '[data-lang-panel]', 160],
      ['[data-authnav-toggle]', '[data-account-drawer]', 220],
    ]) {
      const panel = page.locator(surface);
      await page.click(trigger);
      await panel.waitFor();
      assert.equal(await panel.evaluate(el => parseFloat(getComputedStyle(el).transitionDuration) * 1000), duration);
      await page.waitForFunction(sel => getComputedStyle(document.querySelector(sel)).opacity === '1', surface);
      await page.keyboard.press('Escape');
      assert.equal(await panel.evaluate(el => el.inert), true);
      await panel.waitFor({ state: 'hidden' });
      assert.ok(await page.locator(trigger).evaluate(el => el === document.activeElement));
    }
    await page.evaluate(() => document.querySelector('[data-site-header]').dataset.authState = 'guest');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.click('.guides a[href*="sample=upm"]');
    await page.waitForFunction(()=>document.querySelector('#lab-x-source').value.includes('## @goal'));
    await page.goto(home+(lang==='tr'?'is-akislari/':'workflows/'));
    await check(lang+'/workflows');
    await page.selectOption('[data-topic]','2');
    assert.equal(await page.locator('[data-entry]:visible').count(),2);
    await page.fill('[data-query]','xyzxyzxyz');
    assert.ok(await page.isVisible('[data-empty]'));
    await page.click('.writing-search .writing-action');
    assert.equal(await page.inputValue('[data-query]'), '');
    assert.equal(await page.locator('[data-entry]:visible').count(), 2);
    await page.click('[data-reset]');
    assert.equal(await page.locator('[data-entry]:visible').count(),6);
    const [asset]=await Promise.all([page.waitForEvent('download'),page.click('[data-entry="study"] a[download]')]);
    assert.equal(asset.suggestedFilename(),lang+'-study.upm');
    await page.goto(home+(lang==='tr'?'baslangic/':'getting-started/'));
    await check(lang+'/start');
    await page.locator('.guides a[href*="workflow=study"]').first().click();
    await page.waitForFunction(()=>{
      const heading=document.querySelector('#wf-title').getBoundingClientRect();
      return heading.top>0 && heading.bottom<innerHeight;
    });
    await page.click('#wf-demo summary');
    await page.click('#wf-insert');
    const demo = await page.inputValue('#wf-reply');
    assert.ok(demo.includes('45'));
    await page.click('#wf-advance');
    await page.waitForSelector('#wf-prompt');
    assert.ok((await page.inputValue('#wf-prompt')).includes('45'));
    scripts.length=0;
    await page.goto(home + (lang === 'tr' ? 'prompt-kutuphanesi/toplanti-notlarindan-aksiyon-listesi/' :
      'prompt-library/action-items-from-meeting-notes/'));
    await page.click('[data-workbench-examples]');
    await page.locator('[data-var-input]').first().fill('arena-private-value');
    const expected = await page.textContent('[data-prompt-text]');
    assert.ok(expected.includes('arena-private-value'));
    const [tab] = await Promise.all([page.waitForEvent('popup'), page.click('[data-arena-transfer]')]);
    await tab.waitForFunction(value => document.querySelector('#arena-prompt')?.value === value, expected);
    assert.ok(tab.url().endsWith('#arena') && !tab.url().includes('arena-private-value'));
    await tab.close();
    await page.goto(origin + '/' + lang + '/' + community + '/');
    await check(community);
    assert.ok(!scripts.some(url => url.includes('/lab-compiler.')));
    await page.goto(origin + '/' + lang + '/' + lab + '/?template=toplanti-notlarindan-aksiyon-listesi');
    await page.waitForSelector('[data-lab-workspace]');
    await check(lab);
    const expandRole = page.locator('.writing-editor:has(#lab-role) .writing-tools button').first();
    // Hold Space to inspect the pressed state before the dialog opens.
    await expandRole.focus();
    await page.keyboard.down('Space');
    assert.equal(await expandRole.evaluate(el => getComputedStyle(el).scale), 'none');
    await page.keyboard.up('Space');
    await page.waitForSelector('.writing-dialog[open]');
    await page.keyboard.press('Escape');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expandRole.focus();
    await page.keyboard.down('Space');
    await page.waitForFunction(() => getComputedStyle(document.activeElement).scale === '0.96');
    await page.keyboard.up('Space');
    await page.waitForSelector('.writing-dialog[open]');
    await page.keyboard.press('Escape');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const originalRole = await page.inputValue('#lab-role');
    await expandRole.click();
    await page.fill('.writing-dialog textarea', 'Test');
    await page.keyboard.press('Escape');
    assert.equal(await page.inputValue('#lab-role'), originalRole);
    await expandRole.click();
    await page.fill('.writing-dialog[open] textarea', 'Test');
    await page.click('.writing-dialog[open] button:last-child');
    assert.equal(await page.inputValue('#lab-role'), 'Test');
    assert.equal(await page.textContent('.writing-editor:has(#lab-role) [data-char-counter]'), '4/3000');
    await page.fill('#lab-role', originalRole);
    // Simulate both clipboard outcomes without touching the system clipboard.
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: { writeText: async text => { window.testCopy = text; } },
      });
    });
    const outputView = page.locator('[data-lab-view="output"]');
    const editView = page.locator('[data-lab-view="edit"]');
    await outputView.click();
    assert.equal(await expandRole.isVisible(), false);
    const copyPrompt = page.locator('.lab-output-card [data-copy]');
    const copyLabel = await copyPrompt.innerText();
    await copyPrompt.click();
    await copyPrompt.click();
    const notice = page.locator('.copy-notice');
    await notice.waitFor();
    assert.equal(await notice.count(), 1);
    assert.equal(await copyPrompt.innerText(), copyLabel);
    assert.equal(await page.evaluate(() => window.testCopy), await page.textContent('[data-lab-output]'));
    assert.ok(await notice.evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= innerWidth &&
        rect.bottom <= document.querySelector('.lab-output-card [data-copy]').getBoundingClientRect().top;
    }));
    await notice.waitFor({ state: 'detached', timeout: 4500 });
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new Error('Blocked'); };
      document.execCommand = () => false;
    });
    await editView.click();
    await page.locator('.writing-editor:has(#lab-role) .writing-tools button').last().click();
    await page.locator('.copy-notice[data-error] button').click();
    assert.equal(await notice.count(), 0);
    await page.evaluate(() => {
      delete navigator.clipboard;
      delete document.execCommand;
      delete window.testCopy;
    });
    const menu = page.locator('[data-lab-nav-mobile]');
    await menu.click();
    await page.waitForSelector('[data-lab-nav-link]:focus');
    await page.keyboard.press('Escape');
    assert.ok(await menu.evaluate(el => el === document.activeElement));
    // Exercise Arena without contacting an actual Ollama server.
    const arena = page.locator('#arena');
    const calls = [];
    const endpoint = 'http://127.0.0.1:11434/api/**';
    await page.route(endpoint, route => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      const body = req.postDataJSON();
      const headers = { 'access-control-allow-origin': origin };
      if (path.endsWith('/tags')) return route.fulfill({ headers, json: {
        models: [{name:'alpha'}, {name:'remote',remote_host:'example'}, {name:'beta'}],
      }});
      if (path.endsWith('/show')) return route.fulfill({headers, json: {
        capabilities:['completion'], model_info:{'test.context_length':body.model === 'alpha' ? 8192 : 4096},
      }});
      calls.push(body);
      return route.fulfill({headers, json: {
        done:true, done_reason:body.model === 'alpha' ? 'stop' : 'length',
        response:'<b>' + body.model + '</b>', prompt_eval_count:20, eval_count:12,
      }});
    });
    await outputView.click();
    await page.click('[data-to-arena="build"]:visible');
    assert.equal(await arena.locator('textarea').first().inputValue(), await page.textContent('[data-lab-output]'));
    await arena.locator('[data-manual] textarea').first().fill('Manual answer');
    await check(lang + '/arena/manual');
    const startReview = arena.locator('[data-review-manual]');
    const review = arena.locator('dialog[data-review]');
    assert.ok(await startReview.isDisabled());
    await arena.locator('[data-manual] textarea').last().fill('Second answer');
    await arena.locator('[data-manual] input').first().fill('FirstModel');
    await arena.locator('[data-manual] article').last().locator('input').first().fill('SecondModel');
    await startReview.click();
    await review.waitFor();
    assert.ok(!(await review.innerText()).includes('FirstModel'));
    assert.ok(await review.locator('[data-reveal]').isDisabled());
    await check(lang + '/arena/blind');
    const texts = await review.locator('[data-content]').allTextContents();
    assert.deepEqual([...texts].sort(),['Manual answer','Second answer']);
    for (const [i,field] of (await review.locator('fieldset').all()).entries()) {
      await field.locator('input').nth(i < 4 ? 2 : 0).check();
    }
    await review.locator('[data-reveal]').click();
    const identities = await review.locator('[data-identity]').allTextContents();
    assert.deepEqual(identities,texts.map((text,i) =>
      (text === 'Manual answer' ? 'FirstModel' : 'SecondModel') + (i ? ' · 0/8' : ' · 8/8')));
    await check(lang + '/arena/scores');
    await page.keyboard.press('Escape');
    await review.waitFor({state:'hidden'});
    await startReview.click();
    assert.equal(await review.locator('input:checked').count(),0);
    assert.deepEqual(await review.locator('[data-identity]').allTextContents(),['','']);
    await review.locator('[data-end]').click();
    await arena.locator('[data-mode="1"]').click();
    await arena.locator('[data-find]').click();
    await arena.locator('[data-run]:enabled').waitFor();
    assert.equal(await arena.locator('select').first().locator('option').count(),2);
    await arena.locator('select').last().selectOption('alpha');
    assert.ok(await arena.locator('[data-run]').isDisabled());
    await arena.locator('select').last().selectOption('beta');
    assert.equal(calls.length, 0);
    await arena.locator('[data-blind]').check();
    await arena.locator('[data-run]').click();
    await review.waitFor();
    assert.ok(await arena.locator('[data-comparison]').isHidden());
    assert.equal(await review.locator('[data-warning]:visible').count(),1);
    assert.deepEqual((await review.locator('[data-content]').allTextContents()).sort(),['<b>alpha</b>','<b>beta</b>']);
    for (const field of await review.locator('fieldset').all()) await field.locator('input').nth(1).check();
    await review.locator('[data-reveal]').click();
    assert.ok((await review.locator('[data-identity]').allTextContents()).every(text => text.endsWith('4/8')));
    await review.locator('[data-end]').click();
    await arena.locator('[data-answer]').last().waitFor();
    assert.deepEqual(calls.map(c => c.model), ['alpha','beta']);
    assert.equal(calls[0].prompt, calls[1].prompt);
    assert.deepEqual(calls[0].options, {num_ctx:4096,num_predict:1024,temperature:0.2});
    assert.deepEqual(calls[0].options, calls[1].options);
    assert.equal(await arena.locator('[data-answer]').last().textContent(),'<b>beta</b>');
    assert.ok(await arena.locator('[data-state]').last().textContent());
    await check(lang + '/arena/local');
    await page.setViewportSize({width:1440,height:900});
    const columns = await arena.locator('[data-comparison] article').evaluateAll(nodes =>
      nodes.map(node => node.getBoundingClientRect().left));
    assert.ok(columns[1] > columns[0]);
    await check(lang + '/arena/desktop');
    await page.setViewportSize({width:320,height:800});
    await arena.locator('[data-mode="0"]').click();
    assert.equal(await arena.locator('[data-manual] textarea').first().inputValue(), 'Manual answer');
    await page.unroute(endpoint);
    const api = origin + '/api/arena/';
    const requests = [];
    await page.route(api, route => {
      requests.push(route.request().method());
      return route.fulfill({json:{models:[{provider:'openai',model:'a'},{provider:'gemini',model:'b'}]}});
    });
    assert.equal(tokens(),0);
    await arena.locator('[data-mode="2"]').click();
    await arena.locator('.estimate:visible').first().waitFor();
    assert.equal(await arena.locator('.estimate:visible').count(),2);
    const originalCost = await arena.locator('[data-total]').textContent();
    assert.ok(originalCost.includes('≈'));
    const initialReserve = await arena.locator('[data-reserve]').textContent();
    assert.match(initialReserve, /[0-9]+[,.][0-9]{6}/);
    assert.ok(await arena.locator('[data-run]').isHidden());
    await arena.locator('select').last().selectOption('openai/gpt-5.4-nano');
    await arena.locator('.estimate:visible').last().waitFor();
    assert.notEqual(await arena.locator('[data-total]').textContent(),originalCost);
    assert.notEqual(await arena.locator('[data-reserve]').textContent(),initialReserve);
    assert.deepEqual(requests,[]);
    await check(lang + '/arena/prices');
    await arena.locator('[data-find]').click();
    await arena.locator('select:enabled').first().waitFor();
    assert.ok(await arena.locator('[data-run]').isDisabled());
    await arena.locator('[data-consent]').check();
    await arena.locator('[data-run]').click();
    await arena.locator('[data-run]:disabled').waitFor();
    assert.deepEqual(requests,['GET']);
    assert.ok(!(await arena.locator('[data-consent]').isChecked()));
    await check(lang + '/arena/cloud');
    await page.unroute(api);
    for (const section of ['paste', 'adapt', 'cost', 'saved', 'cost']) {
      await menu.click();
      await page.click('[data-lab-nav-link="' + section + '"]');
      await page.waitForSelector('#' + section + ' h2:focus');
      if (section === 'cost') await page.waitForSelector('[data-lab-x-levels] tr');
      await check(lang + '/' + section);
      assert.equal(tokens(),1);
    }
    await menu.click();
    await page.click('[data-lab-nav-link="optimize"]');
    await page.click('#optimize [data-example]');
    await page.waitForSelector('#optimize [data-results]');
    const opt = page.locator('#optimize');
    assert.ok(Number(await opt.locator('[data-before]').textContent()) > Number(await opt.locator('[data-after]').textContent()));
    await opt.locator('[data-size]').fill('12');
    await opt.locator('[data-split]').click();
    await opt.locator('[data-next]').click();
    await check(lang + '/optimize');
    await menu.click();
    await page.click('[data-lab-nav-link="context"]');
    const upm = {name:'sample.UPM',mimeType:'text/plain',buffer:Buffer.from('---\nupm: "0.1"\nid: demo\nname: Demo\n---\n## @goal\nReview the draft\n')};
    for (const field of ['#ctx-file','#wf-file','#optimize [data-file]']) {
      assert.ok((await page.getAttribute(field,'accept')).startsWith('.upm'));
    }
    await page.setInputFiles('#ctx-file',upm);
    await page.waitForFunction(()=>document.querySelector('#ctx-goal').value==='Review the draft');
    await page.setInputFiles('#wf-file',upm);
    await page.waitForSelector('#wf-action');
    assert.ok((await page.inputValue('#wf-action')).includes('Review the draft'));
    const [moduleFile] = await Promise.all([page.waitForEvent('download'),page.click('#wf-upm')]);
    assert.ok(moduleFile.suggestedFilename().endsWith('.upm'));
    page.once('dialog',d=>d.accept());
    await page.click('#ctx-clear');
    await page.click('#ctx-example');
    assert.ok(!scripts.some(url => url.includes('semantic.worker')));
    await page.click('.semantic summary');
    await page.click('#ai-run');
    await page.waitForFunction(() => !document.querySelector('#ai-run').disabled);
    assert.ok(await page.textContent('#ai-status'));
    assert.ok(await page.isHidden('#ai-review'));
    await page.click('#ctx-extract');
    const task = await page.inputValue('#ctx-next');
    assert.ok(task);
    await page.click('#ctx-snapshot');
    await page.fill('#ctx-next', 'different task');
    page.on('dialog', dialog => dialog.accept());
    await page.click('#ctx-restore');
    assert.equal(await page.inputValue('#ctx-next'), task);
    await page.fill('#ctx-name', 'Project ' + lang);
    await page.check('#ctx-plan');
    await page.click('#ctx-generate');
    await page.waitForSelector('#ctx-out');
    const handover = await page.inputValue('#ctx-out');
    assert.ok(handover.includes('1. ' + task));
    for (const section of ['projects','source','summary','tasks','workflow','handover']) {
      await page.selectOption('#ctx-destination',section);
      await page.click('#ctx-go');
      const active = await page.evaluate(() => {
        const heading = document.activeElement;
        if (heading.getBoundingClientRect().top < document.querySelector('#ctx-nav').getBoundingClientRect().bottom) return null;
        return heading.closest('[data-ctx-place]')?.dataset.ctxPlace;
      });
      assert.equal(active,section);
    }
    assert.equal(await page.inputValue('#ctx-out'), handover);
    assert.ok(await page.isVisible('#ctx-result'));
    await check(lang + '/context');
    await page.click('#wf-start');
    assert.equal(await page.inputValue('#wf-action'), task);
    await page.fill('#wf-reply', '1. Draft the report\n2. Verify the figures');
    await page.click('#wf-expand');
    await page.waitForSelector('#wf-prompt');
    assert.equal(await page.inputValue('#wf-action'), 'Draft the report');
    assert.ok((await page.inputValue('#wf-prompt')).includes('Verify the figures'));
    await page.fill('#wf-budget','512');
    await page.fill('#wf-reply','unsent draft');
    await check(lang + '/workflow');
    await page.click('#pm-start');
    await page.waitForSelector('#pm-delete');
    await page.waitForSelector('#ctx-save-state');
    await page.locator('#pm-tasks input').first().click();
    await page.waitForSelector('#pm-undo');
    assert.ok((await page.inputValue('#ctx-done')).includes(task));
    await check(lang + '/projects');
    await page.reload();
    await page.click('#pm-list');
    await page.click('#pm-open');
    await page.waitForFunction(()=>document.activeElement?.id==='wf-title');
    await page.waitForSelector('#pm-undo');
    assert.equal(await page.inputValue('#ctx-source'), '');
    assert.equal(await page.inputValue('#ctx-next'), '');
    assert.ok(await page.isChecked('#ctx-plan'));
    assert.equal(await page.inputValue('#wf-budget'),'512');
    assert.equal(await page.inputValue('#wf-reply'),'unsent draft');
    await page.click('#wf-advance');
    await page.waitForSelector('#wf-prompt');
    assert.ok((await page.inputValue('#wf-prompt')).includes('unsent draft'));
    await page.waitForFunction(() => document.querySelector('#pm-status').textContent.includes('·'));
    await page.click('#pm-revert');
    await page.waitForFunction(() => document.querySelector('#pm-backups').options.length === 2);
    assert.equal(await page.inputValue('#ctx-next'), task);
    await page.click('#pm-delete');
    await page.waitForSelector('#pm-start');
    await page.click('#ctx-generate');
    await page.waitForSelector('#ctx-out');
    await page.click('#ctx-optimise');
    await page.waitForSelector('#optimize [data-results]');
    assert.equal(await page.inputValue('#opt-input'), handover);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('Mobile layout, keyboard navigation, accessibility and lazy loading passed.');
} finally {
  await browser.close();
}
