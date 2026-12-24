// node tests/collections.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { engine, launch, viewport } = require('./browser.cjs');

const assets = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'), 'assets');

async function fixture(page, script, html) {
  await page.setContent(`<!doctype html><html lang="en">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <main class="rui98">${html}</main></html>`);
  for (const sheet of ['theme.css', 'collections.css']) {
    await page.addStyleTag({ path: join(assets, 'themes/teal98', sheet) });
  }
  // Each component must work on its own, without a desktop or the other script.
  await page.addScriptTag({ path: join(assets, 'components', script) });
}

async function list(page, touch) {
  await fixture(page, 'list.js', `
    <input id="before" aria-label="Filter">
    <div id="primary" aria-label="Results"></div>
    <input id="after" aria-label="Notes">
    <span id="other-title">Other</span><div id="other" aria-labelledby="other-title"></div>`);
  await page.evaluate(() => {
    window.items = [
      { id: 'east', label: '同名', description: 'East' },
      { id: 'west', label: '同名', description: 'West' },
      { id: 'last', label: '<em>Last</em>' }
    ];
    window.changes = [];
    window.primaryList = BevelBay.createList(document.querySelector('#primary'), {
      items, selectedId: 'west', emptyText: 'No results',
      onChange: item => changes.push(item === null ? null : item.id)
    });
    window.otherList = BevelBay.createList(document.querySelector('#other'), { items });
  });
  const root = page.getByRole('listbox', { name: 'Results' });
  const options = root.getByRole('option');
  const other = page.getByRole('listbox', { name: 'Other' });
  assert.equal(await options.count(), 3);
  assert.equal(await options.nth(2).textContent(), '<em>Last</em>');
  assert.equal(await options.locator('em').count(), 0);
  assert.deepEqual(await page.evaluate(() => changes), []);

  async function selected(id, text) {
    assert.equal(await page.evaluate(() => primaryList.selectedId), id);
    const current = root.getByRole('option', { selected: true });
    assert.equal(await current.count(), 1);
    assert((await current.textContent()).includes(text));
    assert(await current.evaluate(el => {
      const box = el.closest('[role=listbox]');
      return el === document.activeElement || (box === document.activeElement &&
        document.getElementById(box.getAttribute('aria-activedescendant')) === el);
    }), 'Keyboard focus must identify the selected option in this list');
  }

  if (touch) {
    assert((await options.last().boundingBox()).height >= 44);
    await options.first().tap();
    await selected('east', 'East');
    await options.nth(1).tap();
    await selected('west', 'West');
    assert.deepEqual(await page.evaluate(() => changes), ['east', 'west']);
    return;
  }

  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await selected('west', 'West');
  for (const [key, id, text] of [
    ['ArrowUp', 'east', 'East'], ['ArrowDown', 'west', 'West'],
    ['End', 'last', 'Last'], ['Home', 'east', 'East'], ['Home', 'east', 'East']
  ]) {
    await page.keyboard.press(key);
    await selected(id, text);
  }
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'after');
  await page.evaluate(() => {
    primaryList.select('west');
    primaryList.select('west');
    primaryList.setItems([...items].reverse());
  });
  assert.equal(await page.evaluate(() => document.activeElement.id), 'after');
  await page.evaluate(() => primaryList.focus());
  await selected('west', 'West');
  assert.deepEqual(await page.evaluate(() => changes), ['east', 'west', 'last', 'east', 'west']);

  // Reorder equal labels, refresh their text, then reject ambiguous IDs atomically.
  await page.evaluate(() => primaryList.setItems([{ ...items[1], description: 'Updated' }, items[0]]));
  await selected('west', 'Updated');
  await assert.rejects(page.evaluate(() => primaryList.setItems([items[0], items[0]])));
  await assert.rejects(page.evaluate(() => primaryList.setItems([{ id: '', label: 'Invalid' }])));
  assert.equal(await options.count(), 2);
  await selected('west', 'Updated');
  await page.evaluate(() => primaryList.setItems([items[0]]));
  await selected('east', 'East');
  await page.evaluate(() => primaryList.setItems([]));
  assert.equal(await page.evaluate(() => primaryList.selectedId), null);
  assert.equal(await options.count(), 0);
  assert.equal(await root.locator('.rui-list-empty').innerText(), 'No results');
  await page.evaluate(() => primaryList.setItems(items, 'last'));
  await selected('last', 'Last');
  assert.equal(await page.evaluate(() => otherList.selectedId), 'east');
  assert.match(await other.getByRole('option', { selected: true }).innerText(), /East/);
  const expected = ['east', 'west', 'last', 'east', 'west', 'east', null, 'last'];
  assert.deepEqual(await page.evaluate(() => changes), expected);
  await page.evaluate(() => {
    primaryList.destroy();
    const many = Array.from({ length: 25 }, (_, i) => ({ id: String(i), label: 'Item ' + i }));
    window.primaryList = BevelBay.createList(document.querySelector('#primary'), {
      items: many, selectedId: '23'
    });
  });
  const inView = () => root.getByRole('option', { selected: true }).evaluate(el => {
    const list = el.parentElement.getBoundingClientRect();
    const row = el.getBoundingClientRect();
    return row.top >= list.top - 1 && row.bottom <= list.bottom + 1;
  });
  assert(await inView(), 'Initial selection hidden below the list');
  await page.evaluate(() => primaryList.focus());
  await page.keyboard.press('ArrowDown');
  await selected('24', 'Item 24');
  await page.keyboard.press('Home');
  assert(await inView(), 'Home must reveal the first item');
  assert.deepEqual(await page.evaluate(() => changes), expected, 'Destroyed listener still active');
}

async function confirm(page, touch) {
  await fixture(page, 'confirm.js', `
    <button id="trigger">Review</button><button id="next">Next</button>
    <input id="fallback" aria-label="Filter">
    <dialog class="rui-confirm" aria-labelledby="title">
      <h2 class="rui-confirm-title" id="title">Remove item?</h2>
      <div class="rui-confirm-body"><div>${'long-record-name'.repeat(6)}</div></div>
      <form method="dialog" class="rui-confirm-actions">
        <button class="rui-btn" value="confirm">OK</button>
        <button class="rui-btn" value="cancel" autofocus>Cancel</button>
      </form>
    </dialog>`);
  const dialog = page.getByRole('dialog', { name: 'Remove item?' });
  const cancel = dialog.getByRole('button', { name: 'Cancel' });
  async function open() {
    await page.evaluate(() => {
      window.answer = undefined;
      window.ask = () => BevelBay.confirmAction(document.querySelector('dialog'), {
        trigger: document.querySelector('#trigger'), fallback: document.querySelector('#fallback')
      });
      ask().then(result => { window.answer = result; });
    });
    await dialog.waitFor();
    assert(await cancel.evaluate(el => el === document.activeElement));
  }
  async function closed(result, focus) {
    await dialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => window.answer !== undefined);
    assert.deepEqual(await page.evaluate(() => [answer, document.activeElement.id]), [result, focus]);
  }
  await open();
  if (touch) {
    assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.offsetWidth <= innerWidth));
    assert((await cancel.boundingBox()).height >= 44);
    await cancel.tap();
    return closed(false, 'trigger');
  }
  await page.evaluate(() => {
    Promise.resolve().then(ask).then(() => { window.rejected = false; }, () => { window.rejected = true; });
  });
  await page.waitForFunction(() => window.rejected !== undefined);
  assert(await page.evaluate(() => window.rejected), 'Concurrent confirmation was accepted');
  await dialog.getByRole('button', { name: 'OK' }).click();
  await closed(true, 'trigger');
  // Native focus restoration is synchronous. Tab can move on before the queued close event.
  await open();
  await page.evaluate(() => {
    document.querySelector('dialog').close('cancel');
    document.querySelector('#next').focus();
  });
  await closed(false, 'next');
  // The supplied trigger still wins over a different element focused before opening.
  await open();
  await page.keyboard.press('Escape');
  await closed(false, 'trigger');
  // Reopen in the same task, before the browser dispatches the first close event.
  await page.evaluate(() => {
    const modal = document.querySelector('dialog');
    const first = ask();
    modal.close('cancel');
    const second = ask();
    window.responses = Promise.all([first, second]);
  });
  await dialog.waitFor();
  await dialog.getByRole('button', {name:'OK'}).click();
  assert.deepEqual(await page.evaluate(() => responses), [false, true]);
  assert.deepEqual(await page.evaluate(async () => {
    const first = ask();
    document.querySelector('dialog').close('confirm');
    const second = ask();
    return Promise.all([first, second]);
  }), [true, false]);
  assert(!await dialog.isVisible());
  await open();
  await page.locator('#trigger').evaluate(el => el.remove());
  await cancel.click();
  await closed(false, 'fallback');
}

async function main() {
  const browser = await launch();
  try {
    for (const touch of [false, true]) {
      for (const check of [list, confirm]) {
        const page = await browser.newPage(touch ? viewport(320, 568, true) : viewport(1280, 800));
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on('pageerror', err => errors.push(err.message));
        page.on('requestfailed', req => errors.push(req.url()));
        try {
          await check(page, touch);
          assert.deepEqual(errors, []);
          console.log('PASS', engine, check.name, touch ? 'touch' : 'keyboard');
        } finally { await page.close(); }
      }
    }
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
