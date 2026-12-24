// node tests/bookmarks.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { engine, launch, viewport } = require('./browser.cjs');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../skills/bevelbay'));
const asset = name => pathToFileURL(path.join(root, 'assets', name)).href;
const entry = asset('examples/bookmarks.html');
const sheets = ['themes/teal98/theme.css', 'themes/teal98/tools.css',
  'themes/teal98/collections.css', 'examples/bookmarks.css'].map(asset);
const allowed = new Set([
  entry + '?lang=en', entry + '?lang=zh-CN', ...sheets,
  asset('examples/bookmarks.js'), asset('locales/language.js'), asset('themes/teal98/icons.js'),
  asset('components/list.js'), asset('components/confirm.js')
]);
const latin = 'https://type.example/latin';
const han = 'https://type.example/han';

async function run(browser, width, height, touch, lang) {
  const other = lang === 'en' ? 'zh-CN' : 'en';
  const term = lang === 'en' ? 'fonts' : '字体';
  const page = await browser.newPage({...viewport(width, height, touch), locale:other});
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(request.url()));
  page.on('request', request => { if (!allowed.has(request.url())) errors.push(request.url()); });
  const query = page.getByRole('searchbox');
  const list = page.getByRole('listbox');
  const options = list.getByRole('option');
  const selected = list.getByRole('option', {selected:true});
  const remove = page.locator('#remove');
  const dialog = page.getByRole('dialog');
  const cancel = dialog.getByRole('button', {name:lang === 'en' ? 'Cancel' : '取消'});
  const confirm = dialog.getByRole('button', {name:lang === 'en' ? 'Delete' : '删除'});
  const key = name => page.keyboard.press(name);
  const title = page.locator('header.rui-tool-title');
  const background = () => title.evaluate(el => getComputedStyle(el).backgroundImage);
  let active;

  async function count(shown, total, locale = lang) {
    const output = page.locator('.rui-statusbar > output.rui-status-cell#count');
    assert(await output.isVisible());
    assert.equal(await output.innerText(), locale === 'en'
      ? shown + ' of ' + total + ' shown' : '显示 ' + shown + ' 条，共 ' + total + ' 条');
  }

  async function layout() {
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll('html,main,header,h1,section,button,footer,[role=listbox],dialog[open],.rui-action-row,.rui-status-cell')]
        .filter(el => el.scrollWidth > el.clientWidth + 1)
        .map(el => [el.tagName, el.id, el.scrollWidth, el.clientWidth]));
    assert.deepEqual(overflow, [], 'Horizontal overflow at ' + width);
    assert((await query.boundingBox()).width >= 44, 'Search field collapsed');
    if (touch) {
      const small = await page.locator('button:visible, input:visible').evaluateAll(nodes =>
        nodes.filter(el => Math.min(el.offsetWidth, el.offsetHeight) < 44).map(el => el.id || el.value));
      assert.deepEqual(small, [], 'Small touch targets');
    }
  }

  // Use the real tab sequence. Locator.press() would move focus for us and hide a broken tab order.
  async function tab(id, reverse = false) {
    await key(reverse ? 'Shift+Tab' : 'Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), id);
  }

  async function checkSelected(locale, address) {
    assert.equal(await page.locator('html').getAttribute('lang'), locale);
    assert.equal(await query.inputValue(), term);
    assert.equal(await options.count(), 2);
    await count(2, 5, locale);
    assert.equal(await selected.count(), 1);
    assert.equal(await selected.getAttribute('id'), await list.getAttribute('aria-activedescendant'));
    assert.equal(await selected.locator('.rui-option-description').innerText(), address);
    assert.equal(await page.locator('#url').innerText(), address);
    const title = locale === 'en' ? 'Pixel Fonts' : '像素字体';
    assert.deepEqual(await list.locator('.rui-option-label').allTextContents(), [title, title]);
    assert.equal(await page.locator('#title').textContent(), title);
    assert((await page.locator('#note').innerText()).length > 0);
    await layout();
  }

  async function ask(address, shortcut = false) {
    if (touch) await remove.tap();
    else await key(shortcut ? 'Delete' : 'Enter');
    await dialog.waitFor();
    const inactive = await background();
    assert.match(inactive, /gradient/);
    assert.notEqual(inactive, active);
    assert.equal(await dialog.locator('#target').innerText(), address);
    assert(await cancel.evaluate(el => el === document.activeElement));
    await layout();
  }

  async function closed(focus) {
    await dialog.waitFor({state:'hidden'});
    await page.waitForFunction(id => document.activeElement.id === id, focus);
    assert.equal(await background(), active);
  }

  async function accept(focus) {
    const address = await dialog.locator('#target').innerText();
    if (touch) await confirm.tap();
    else {
      await key('Shift+Tab');
      assert(await confirm.evaluate(el => el === document.activeElement));
      await key('Enter');
    }
    await closed(focus);
    // Native focus restoration can precede the asynchronous close handler.
    await list.getByText(address, {exact:true}).waitFor({state:'detached'});
  }

  try {
    await page.goto(entry + '?lang=' + lang);
    assert.deepEqual(errors, []);
    assert.deepEqual(await page.evaluate(() => Array.from(document.styleSheets, s => s.href)), sheets);
    assert.equal(await page.getByRole('toolbar').count(), 0);
    assert.equal(await page.getByRole('search').locator('.rui-field#query').count(), 1);
    assert.equal(await page.locator('.rui-action-row[role=search] #clear').count(), 1);
    assert.equal(await page.locator('.rui-statusbar > button#reset:not(.rui-status-cell)').count(), 1);
    assert.equal(await title.getByRole('heading', {level:1}).count(), 1);
    active = await background();
    assert.match(active, /gradient/);
    await count(5, 5);
    assert.equal(await options.count(), 5);
    assert(await page.locator('#reset').isDisabled());
    await layout();
    if (touch) await query.tap();
    else { await tab('language'); await tab('query'); }
    await page.keyboard.insertText(term);
    if (touch) await options.nth(1).tap();
    else { await tab('clear'); await tab('list'); await key('ArrowDown'); }
    await checkSelected(lang, han);
    const note = await page.locator('#note').innerText();

    if (!touch) for (const id of ['clear', 'query', 'language']) await tab(id, true);
    for (const locale of [other, lang]) {
      if (touch) await page.locator('#language').tap();
      else await key('Enter');
      await checkSelected(locale, han);
      assert.equal(await page.locator('#note').innerText() === note, locale === lang);
    }
    if (!touch) {
      for (const id of ['query', 'clear', 'list']) await tab(id);
      await ask(han, true);
      await key('Escape');
      await closed('list');
      await checkSelected(lang, han);
      await tab('remove');
    }
    await ask(han);
    if (touch) await cancel.tap();
    else await key('Enter');
    await closed('remove');
    await checkSelected(lang, han);
    // The original same-title failure occurred only on the keyboard deletion path.
    if (!touch) await tab('list', true);
    await ask(han, true);
    await accept('list');
    assert.equal(await options.count(), 1);
    await count(1, 4);
    assert(await page.locator('#reset').isEnabled());
    assert.equal(await page.locator('#url').innerText(), latin);
    assert.equal(await query.inputValue(), term);

    await query.fill('no-such-bookmark');
    assert.equal(await options.count(), 0);
    await count(0, 4);
    assert(await list.getByRole('status').isVisible());
    assert(await remove.isDisabled());
    assert(await page.locator('#info').isHidden());
    await layout();
    if (touch) await page.locator('#clear').tap();
    else { await tab('clear'); await key('Enter'); }
    assert(await query.evaluate(el => el === document.activeElement));
    assert.equal(await query.inputValue(), '');
    assert.equal(await options.count(), 4);
    await count(4, 4);
    assert.equal(await options.getByText(han, {exact:true}).count(), 0);
    if (touch) await page.locator('#reset').tap();
    else { for (const id of ['list', 'remove', 'reset']) await tab(id); await key('Enter'); }
    assert.equal(await options.count(), 5);
    await count(5, 5);
    assert(await list.evaluate(el => el === document.activeElement));
    assert(await page.locator('#reset').isDisabled());

    // Delete the only visible result. The filter receives focus, and reload restores all samples.
    await query.fill('journal');
    assert.equal(await options.count(), 1);
    if (!touch) { await tab('clear'); await tab('list'); }
    await ask('https://bay.example/diary', true);
    await accept('query');
    assert.equal(await options.count(), 0);
    await page.reload();
    assert.equal(await options.count(), 5);
    assert.equal(await query.inputValue(), '');
    assert.deepEqual(errors, []);
    console.log('PASS', engine, 'bookmarks', lang, width, touch ? 'touch' : 'keyboard');
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    for (const [width, height, touch] of [[1280,800,false], [360,740,true], [320,568,true], [320,568,false]]) {
      for (const lang of ['en', 'zh-CN']) await run(browser, width, height, touch, lang);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
