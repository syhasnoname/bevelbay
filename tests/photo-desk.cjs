// Run against an extracted Skill or the standalone Photo Desk file.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { engine, launch, viewport } = require('./browser.cjs');

const root = path.resolve(process.argv[2] || 'skills/bevelbay');
const entry = pathToFileURL(root.endsWith('.html') ? root : path.join(root, 'assets/examples/commands.html'));
const names = { 'zh-CN': ['海风', '晚霞', '星夜'], en: ['Breeze', 'Sunset', 'Stars'] };

async function check(browser, locale, touch) {
  const size = touch ? viewport(320, 640, true) : viewport(1080, 720);
  const page = await browser.newPage({ ...size, locale });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', req => errors.push(req.url()));
  page.on('request', req => { if (!req.url().startsWith('file:')) errors.push(req.url()); });
  await page.goto(entry.href + '?lang=' + locale);
  assert.deepEqual(errors, []);
  const hit = el => touch ? el.tap() : el.click();
  const bar = page.getByRole('menubar');
  const triggers = bar.locator('.rui-menu-group > button');
  const tool = id => page.getByRole('toolbar').locator('[data-command=' + id + ']');
  const item = id => bar.locator('[data-command=' + id + ']');
  const list = page.getByRole('listbox');
  const modal = page.getByRole('dialog');
  const press = key => page.keyboard.press(key);
  async function focused(el) {
    assert(await el.evaluate(node => node === document.activeElement), 'Expected focus on ' + el);
  }
  async function selected(n) {
    assert.equal(await list.getByRole('option', {selected:true}).getAttribute('data-id'), 'P-0' + n);
    assert.equal(await page.locator('#filename').innerText(), names[locale][n - 1] + '.bmp');
    assert.equal(await page.locator('#position').innerText(), 'P-0' + n + ' · ' + n + ' / 3');
    for (const [id, disabled] of [['prev', n === 1], ['next', n === 3], ['open', false]]) {
      assert.equal(await tool(id).isDisabled(), disabled);
      assert.equal(await item(id).getAttribute('aria-disabled'), String(disabled));
    }
    assert.equal(await page.locator('.rui-toolbar [tabindex="0"]').count(), 1);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  let opens = 0;
  await page.evaluate(() => {
    window.openCount = 0;
    const dialog = document.querySelector('dialog');
    const show = dialog.showModal.bind(dialog);
    dialog.showModal = () => { window.openCount++; show(); };
  });
  async function checkOpen(origin) {
    await modal.waitFor();
    assert.equal(await modal.locator('#heading').innerText(), names[locale][2] + '.bmp');
    assert.equal(await page.evaluate(() => window.openCount), ++opens);
    assert.equal(await page.getByRole('menu').count(), 0);
    assert(await page.evaluate(() =>
      document.querySelector('#preview canvas').toDataURL() === document.querySelector('dialog canvas').toDataURL()));
    if (touch) await hit(modal.locator('#close'));
    else await press('Escape');
    await modal.waitFor({state:'hidden'});
    if (!touch) await focused(origin);
    await selected(3);
  }
  await selected(2);
  await hit(tool('prev'));
  await selected(1);
  await hit(triggers.nth(1));
  await focused(item('prev'));
  await press('Enter');
  await selected(1);
  await focused(item('prev'));
  await press('End');
  await press('Enter');
  await selected(2);
  await focused(triggers.nth(1));
  await press('ArrowDown');
  await press('ArrowRight');
  await focused(item('keys'));
  await press('Escape');
  await focused(triggers.last());
  await press('Tab');
  await focused(tool('next'));
  await press('Enter');
  await selected(3);
  assert(await page.evaluate(() => document.activeElement.closest('.rui-toolbar') !== null));
  await press('End');
  await focused(tool('open'));
  if (touch) await hit(tool('open'));
  else await press('Space');
  await checkOpen(tool('open'));
  await hit(triggers.first());
  await hit(item('open'));
  await checkOpen(triggers.first());
  await list.press('Enter');
  await checkOpen(list);
  // Enter repeats on the new focus target, both opening and closing the dialog.
  const close = modal.locator('#close');
  for (const origin of [list, tool('open'), triggers.first()]) {
    await origin.focus();
    if (await origin.evaluate(el => el.matches('[aria-haspopup="menu"]'))) {
      await press('ArrowDown');
      await focused(item('open'));
    }
    for (const open of [true, false]) {
      try {
        await page.keyboard.down('Enter');
        assert.equal(await modal.isVisible(), open);
        await focused(open ? close : origin);
        await page.keyboard.down('Enter');
        assert.equal(await modal.isVisible(), open, 'Held Enter changed preview state');
      } finally {
        await page.keyboard.up('Enter');
      }
      await focused(open ? close : origin);
      assert.equal(await page.getByRole('menu').count(), 0);
    }
    assert.equal(await page.evaluate(() => window.openCount), ++opens);
  }
  await selected(3);
  await hit(page.locator('#language'));
  locale = locale === 'en' ? 'zh-CN' : 'en';
  assert.equal(await page.locator('html').getAttribute('lang'), locale);
  await selected(3);
  await hit(triggers.first());
  await hit(item('info'));
  assert.match(await modal.innerText(), /P-03\s+21:20/);
  await hit(modal.locator('#close'));
  await hit(triggers.last());
  await hit(item('keys'));
  assert.match(await modal.innerText(), /Tab.*Enter.*Esc/);
  await hit(modal.locator('#close'));
  await hit(list.getByRole('option').first());
  await selected(1);
  // Some input methods report 229 alone. Keep Next focused and let the host see both events.
  await hit(list.getByRole('option').nth(1));
  await selected(2);
  const signals = await tool('next').evaluate(button => ['Enter', 'ArrowLeft'].map(key => {
    button.focus();
    const event = new KeyboardEvent('keydown', {key, keyCode:229, repeat:key === 'Enter',
      bubbles:true, cancelable:true});
    let seen;
    document.addEventListener('keydown', e => { seen = e; }, {once:true});
    button.dispatchEvent(event);
    return {key, code:event.keyCode, composing:event.isComposing, bubbled:seen === event,
      prevented:event.defaultPrevented, focus:document.activeElement.dataset.command};
  }));
  assert.deepEqual(signals, ['Enter', 'ArrowLeft'].map(key => ({
    key, code:229, composing:false, bubbled:true, prevented:false, focus:'next'
  })));
  await selected(2);
  await press('Space');
  await selected(3);
  await focused(tool('open'));
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS Photo Desk', engine, size.viewport.width, touch ? 'touch' : 'desktop', 'switched to', locale);
}

(async () => {
  const browser = await launch();
  try {
    for (const locale of ['en', 'zh-CN']) {
      await check(browser, locale, false);
      await check(browser, locale, true);
    }
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
