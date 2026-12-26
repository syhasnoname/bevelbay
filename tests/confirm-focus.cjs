// node tests/confirm-focus.cjs [path to the extracted Skill]
'use strict';
const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {engine, launch, viewport} = require('./browser.cjs');

const root = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'));

async function check(page) {
  await page.setContent(`<!doctype html><html lang="en">
    <div id="choices" aria-label="Choices"></div>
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

  // The editor keeps focus on success. Only cancellation returns to the offscreen list.
  await page.setViewportSize({width:800, height:240});
  await page.addScriptTag({path:join(root, 'assets/components/list.js')});
  await dialog.evaluate(d => {
    const choices = document.getElementById('choices');
    choices.style.marginBottom = '125vh';
    const list = BevelBay.createList(choices, {items:[{id:'a', label:'A'}, {id:'b', label:'B'}]});
    const editor = document.getElementById('target');
    choices.onfocus = () => { window.call.visits++; };
    editor.onkeydown = async e => {
      if (e.key !== 'Enter' || e.repeat || e.isComposing) return;
      e.preventDefault();
      const call = window.call = {visits:0};
      const accepted = await BevelBay.confirmAction(d, {trigger:editor});
      if (!accepted && !d.open && d.returnValue !== 'confirm' && document.activeElement === editor) {
        list.focus();
      }
      call.answer = accepted;
    };
  });
  const choices = page.locator('#choices');
  for (const action of ['cancel', 'escape', 'confirm', 'move']) {
    await page.locator('#target').focus();
    const y = await page.evaluate(() => { window.scrollTo(0, document.body.scrollHeight); return scrollY; });
    assert(await choices.evaluate(n => n.getBoundingClientRect().bottom < 0));
    await page.keyboard.press('Enter');
    assert(await cancel.evaluate(n => n === document.activeElement));
    if (action === 'cancel' || action === 'escape') {
      if (action === 'cancel') await cancel.click();
      else await page.keyboard.press('Escape');
      await closed(false, 'choices');
      await page.keyboard.press(action === 'cancel' ? 'ArrowDown' : 'ArrowUp');
      assert.equal(await choices.locator('[aria-selected=true]').getAttribute('data-id'), action === 'cancel' ? 'b' : 'a');
    } else {
      if (action === 'confirm') {
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Enter');
      } else await dialog.evaluate(d => { d.close('cancel'); document.getElementById('next').focus(); });
      const field = action === 'confirm' ? 'target' : 'next';
      await closed(action === 'confirm', field);
      assert.equal(await page.evaluate(() => window.call.visits), 0, 'Unexpected focus detour through the list');
      assert.equal(await page.evaluate(() => scrollY), y);
      await page.keyboard.type('x');
      assert.equal(await page.locator('#' + field).inputValue(), 'x');
    }
  }
  console.log('PASS', engine, 'separate cancel and confirm destinations, focus path and scroll position');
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
