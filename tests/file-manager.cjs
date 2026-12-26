// Exercise the actual standalone album, including the language switch outside the controller.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { engine, launch, viewport } = require('./browser.cjs');
const root = path.resolve(process.argv[2] || 'skills/bevelbay');
const entry = pathToFileURL(root.endsWith('.html') ? root : path.join(root, 'assets/examples/files.html'));

async function check(browser, width, height, locale, touch) {
  const page = await browser.newPage(viewport(width, height, touch));
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', r => errors.push(r.url()));
  page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(r.url()); });
  const act = el => touch ? el.tap() : el.click();
  const app = page.locator('.bb-files');
  const list = app.getByRole('listbox');
  const toolbar = app.getByRole('toolbar');
  const open = toolbar.locator('[data-command=open]');
  const fileMenu = app.locator('[aria-haspopup=menu]').first();
  const menuOpen = app.locator('[role=menu] [data-command=open]');
  const back = app.locator('[data-command=back]');
  const detail = app.locator('.bb-detail');
  const selected = () => list.getByRole('option', {selected:true}).getAttribute('data-id');
  const name = lang => lang === 'en' ? 'Coast-02.bmp' : '海岸线-校样02.bmp';
  const next = locale === 'en' ? 'zh-CN' : 'en';
  async function photo(lang) {
    await detail.locator('canvas').waitFor();
    assert.equal(await app.getAttribute('lang'), lang);
    assert.match(await detail.locator('.bb-meta').innerText(), /P-03/);
    assert((await detail.locator('h2').innerText()).includes(name(lang)));
    assert(await detail.locator('canvas').evaluate(el =>
      el.toDataURL() === window.BevelBay.createAlbumScene(2).toDataURL()));
  }
  try {
    await page.goto(entry.href + '?lang=' + locale);
    await list.waitFor();
    assert.deepEqual(errors, []);
    assert.equal(await selected(), 'P-01');
    await act(list.locator('[data-id="P-03"]'));
    await act(fileMenu);
    await act(menuOpen);
    await photo(locale);
    await act(page.locator('#language'));
    await photo(next);
    await act(back);
    assert.equal(await selected(), 'P-03');
    assert(await list.evaluate(el => el === document.activeElement));
    assert.match(await app.locator('.rui-statusbar').innerText(), /P-03/);
    await act(open);
    await photo(next);
    await page.keyboard.press('Escape');
    await list.press('Enter');
    await photo(next);
    await act(back);

    const narrow = await app.evaluate(el => el.clientWidth < 640);
    if (narrow) await act(toolbar.locator('[data-command=folders]'));
    const tree = app.getByRole('tree');
    await tree.press('ArrowDown');
    assert.match(await app.locator('.bb-location').innerText(), /Summer|夏日/);
    // The same button now enters the highlighted folder instead of opening P-03.
    await act(open);
    await list.waitFor();
    assert.match(await app.locator('.bb-location').innerText(), /Winter|冬日/);
    assert.equal(await list.getByRole('option').count(), 0);
    assert(await open.isDisabled());
    await act(fileMenu);
    assert(await menuOpen.isDisabled());
    await page.keyboard.press('Escape');
    if (narrow) await act(toolbar.locator('[data-command=folders]'));
    await act(tree.locator('[data-id=summer] > .rui-tree-row > .rui-tree-label'));
    assert.equal(await selected(), 'P-03');
    await list.press('End');
    await list.press('Enter');
    assert.equal(await detail.locator('canvas').count(), 0);
    assert.match(await detail.locator('.bb-content').innerText(),
      next === 'en' ? /July 18, 1998/ : /1998 年 7 月 18 日/);
    await act(back);
    assert.equal(await selected(), 'T-04');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(errors, []);
    console.log('PASS File Manager', engine, width, locale, touch ? 'touch' : 'mouse');
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await launch();
  try {
    await check(browser, 1280, 800, 'en', false);
    await check(browser, 768, 720, 'zh-CN', false);
    await check(browser, 360, 740, 'zh-CN', true);
    await check(browser, 320, 568, 'en', true);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
