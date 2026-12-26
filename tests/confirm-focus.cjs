// node tests/confirm-focus.cjs [path to the extracted Skill]
'use strict';
const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {engine, launch, viewport} = require('./browser.cjs');

const root = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'));

async function check(page) {
  await page.setContent(`<!doctype html><html lang="en">
    <button id="first">Review first</button><button id="second">Review second</button>
    <button id="shortcut">Review selection</button>
    <input id="target" aria-label="Selection"><input id="backup" aria-label="Search">
    <input id="next" aria-label="Notes">
    <dialog aria-label="Remove selection?">
      <form method="dialog">
        <button value="confirm">Remove</button><button value="cancel" autofocus>Cancel</button>
      </form>
    </dialog></html>`);
  await page.addScriptTag({path:join(root, 'assets/components/confirm.js')});
  await page.evaluate(() => {
    const dialog = document.querySelector('dialog');
    const trigger = document.getElementById('target');
    const fallback = document.getElementById('backup');
    for (const button of document.querySelectorAll('body > button')) {
      button.onclick = async () => {
        const call = window.call = {from:document.activeElement.id};
        call.answer = button.id === 'shortcut'
          ? await BevelBay.confirmAction(dialog, {trigger, fallback})
          : await BevelBay.confirmAction(dialog);
      };
    }
  });

  const dialog = page.locator('dialog');
  const cancel = dialog.locator('[value=cancel]');
  const confirm = dialog.locator('[value=confirm]');
  async function open(id) {
    await page.locator('#' + id).press('Enter');
    assert.equal(await page.evaluate(() => window.call.from), id);
    assert(await cancel.evaluate(n => n === document.activeElement && n.closest('dialog').matches(':modal')));
  }
  async function closed(answer, focus) {
    // Native close may already have focused the opener. Wait for the component's result.
    await page.waitForFunction(() => typeof window.call.answer === 'boolean');
    assert.deepEqual(await page.evaluate(() => [
      window.call.answer, document.activeElement.id, document.querySelector('dialog').open
    ]), [answer, focus, false]);
  }

  // Real key and pointer input. Both entry points share one native dialog.
  for (const id of ['first', 'second', 'shortcut']) {
    const expected = id === 'shortcut' ? 'target' : id;
    await open(id);
    await cancel.click();
    await closed(false, expected);
    await open(id);
    await page.keyboard.press('Escape');
    await closed(false, expected);
  }
  await open('shortcut');
  await confirm.click();
  await closed(true, 'target');
  await open('shortcut');
  await page.locator('#target').evaluate(n => { n.disabled = true; });
  await page.keyboard.press('Escape');
  await closed(false, 'backup');
  await page.locator('#target').evaluate(n => { n.disabled = false; });
  console.log('PASS', engine, 'native Cancel, Escape, confirm, default and explicit focus, disabled target');

  // Controlled timing: move focus in the same task, before the queued close event.
  for (const value of ['cancel', 'confirm']) {
    await open('shortcut');
    await dialog.evaluate((d, value) => {
      d.close(value);
      document.getElementById('next').focus();
    }, value);
    await closed(value === 'confirm', 'next');
  }

  // A retry has its own return target. An accepted first action must suppress the retry.
  for (const value of ['cancel', 'confirm']) {
    await open('shortcut');
    await dialog.evaluate((d, value) => {
      d.close(value);
      BevelBay.confirmAction(d, {trigger:document.getElementById('second')})
        .then(answer => { window.call.retry = answer; });
    }, value);
    if (value === 'cancel') {
      await page.waitForFunction(() => document.activeElement.matches('dialog:modal [value=cancel]'));
      await confirm.click();
    }
    await page.waitForFunction(() => typeof window.call.retry === 'boolean');
    assert.equal(await page.evaluate(() => window.call.retry), value === 'cancel');
    await closed(value === 'confirm', value === 'cancel' ? 'second' : 'target');
  }
  console.log('PASS', engine, 'controlled focus move and immediate retry after cancel and confirm');
}

(async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage(viewport(800, 540));
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await check(page);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
