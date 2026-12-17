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
    await page.click('.guides a[href*="sample=upm"]');
    await page.waitForFunction(()=>document.querySelector('#lab-x-source').value.includes('## @goal'));
    await page.goto(home+(lang==='tr'?'is-akislari/':'workflows/'));
    await check(lang+'/workflows');
    await page.selectOption('[data-topic]','2');
    assert.equal(await page.locator('[data-entry]:visible').count(),2);
    await page.fill('[data-query]','xyzxyzxyz');
    assert.ok(await page.isVisible('[data-empty]'));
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
    await page.goto(origin + '/' + lang + '/' + community + '/');
    await check(community);
    assert.ok(!scripts.some(url => url.includes('/lab-compiler.')));
    await page.goto(origin + '/' + lang + '/' + lab + '/?template=toplanti-notlarindan-aksiyon-listesi');
    await page.waitForSelector('[data-lab-workspace]');
    await check(lab);
    const menu = page.locator('[data-lab-nav-mobile]');
    await menu.click();
    await page.waitForSelector('[data-lab-nav-link]:focus');
    await page.keyboard.press('Escape');
    assert.ok(await menu.evaluate(el => el === document.activeElement));
    for (const section of ['paste', 'adapt', 'cost', 'saved', 'cost']) {
      await menu.click();
      await page.click('[data-lab-nav-link="' + section + '"]');
      await page.waitForSelector('#' + section + ' h2:focus');
      if (section === 'cost') await page.waitForSelector('[data-lab-x-levels] tr');
      await check(lang + '/' + section);
      assert.equal(tokens(), ['paste', 'adapt'].includes(section) ? 0 : 1);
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
