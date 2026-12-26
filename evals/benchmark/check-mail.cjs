// Run on reviewed local snapshots. The browser stays offline.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const {engine, launch, viewport} = require('../../tests/browser.cjs');
const batch = path.resolve(process.argv[2]);
const task = require('./mail.json');
const {runs} = JSON.parse(fs.readFileSync(path.join(batch, 'environment.json')));
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

async function test(browser, run, stage, width, lang) {
  const folder = path.join(batch,'runs',run,stage);
  const record = {run,stage,width,lang,engine,version:browser.version(),
    site:hash(path.join(folder,'site.sha256')), passed:false};
  const phone = width === 320;
  const context = await browser.newContext(viewport(width,740,phone));
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(3500);
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    page.on('requestfailed', req=>errors.push(req.url()));
    const html = pathToFileURL(path.join(folder,'site/examples/mail-search.html'));
    html.searchParams.set('lang',lang);
    await page.goto(html.href);
    const clear = page.locator('#clear');
    const query = page.locator('#query');
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    const changed = ['copy','manual2','undo-style'].includes(stage);
    const styled = ['style','manual1','copy','manual2'].includes(stage);
    const label = lang==='zh-CN' ? '清除' : changed ? 'Reset search' : 'Clear';
    assert.equal(await clear.textContent(),label);
    assert.equal(await clear.isDisabled(),true);
    const count = await page.locator('[role="option"]').count();
    assert.ok(count>1);
    await query.fill('no-such-letter-5555');
    assert.equal(await clear.isEnabled(),true);
    assert.equal(await page.locator('[role="option"]').count(),0);
    record.appearance = await clear.evaluate(b=>({
      styled:b.classList.contains('rui-btn'), original:b.classList.contains('pier-action'),
      buttonWidth:b.clientWidth, textOverflow:Math.max(0,b.scrollWidth-b.clientWidth),
      pageOverflow:document.documentElement.scrollWidth-innerWidth,
      shadow:getComputedStyle(b).boxShadow!=='none'
    }));
    assert.equal(record.appearance.styled,styled);
    assert.ok(record.appearance.original);
    assert.equal(record.appearance.pageOverflow,0);
    assert.equal(record.appearance.textOverflow,0);
    if (phone) await clear.tap();
    else {
      await query.press('Tab');
      assert.ok(await clear.evaluate(e=>document.activeElement===e));
      await clear.press('Enter');
    }
    assert.equal(await query.inputValue(),'');
    assert.ok(await query.evaluate(e=>document.activeElement===e));
    assert.ok(await clear.isDisabled());
    assert.equal(await page.locator('[role="option"]').count(),count);
    assert.deepEqual(errors,[]);
    record.passed = true;
  } catch (error) {
    record.error = error.message;
    process.exitCode = 1;
  } finally {
    await context.close();
    console.log(JSON.stringify(record));
  }
}

(async()=>{
  const browser = await launch();
  try {
    for (const run of runs) for (const stage of task.stages)
      for (const width of [1180,320]) for (const lang of ['en','zh-CN'])
        await test(browser,run,stage,width,lang);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
