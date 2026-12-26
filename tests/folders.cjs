// Check the actual bilingual example from an extracted Skill or a standalone file.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { engine, launch, viewport } = require('./browser.cjs');
const root = path.resolve(process.argv[2] || 'skills/bevelbay');
const entry = pathToFileURL(root.endsWith('.html') ? root : path.join(root, 'assets/examples/folders.html'));
const titles = {
  'zh-CN': {summer:'夏日', winter:'冬日', first:'海风.bmp', second:'晚霞.bmp', empty:'这个目录是空的。'},
  en: {summer:'Summer', winter:'Winter', first:'Breeze.bmp', second:'Sunset.bmp', empty:'This folder is empty.'}
};

async function check(browser, width, lang, touch) {
  const page = await browser.newPage(viewport(width, width === 320 ? 568 : 740, touch));
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', req => errors.push(req.url()));
  page.on('request', req => { if (!req.url().startsWith('file:')) errors.push(req.url()); });
  await page.goto(entry.href + '?lang=' + lang);
  assert.deepEqual(errors, []);
  const tree = page.getByRole('tree');
  const key = name => page.keyboard.press(name);
  const click = el => touch ? el.tap() : el.click();
  const part = (id, name) => tree.locator('[data-id="' + id + '"] > .rui-tree-row > .rui-tree-' + name);
  const open = page.locator('#open');
  const filename = page.locator('#filename');
  const pathLabel = page.locator('#path');
  const image = () => page.locator('#preview canvas').evaluate(el => el.toDataURL());
  const height = () => tree.evaluate(el => el.clientHeight);
  async function state(cursor, selected) {
    const result = await tree.evaluate(el => {
      const active = document.getElementById(el.getAttribute('aria-activedescendant'));
      const rect = active.querySelector('.rui-tree-row').getBoundingClientRect();
      const box = el.getBoundingClientRect();
      return [active.dataset.id, el.querySelector('[aria-selected="true"]').dataset.id,
        rect.height > 0 && rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1,
        Math.max(document.documentElement.scrollWidth - innerWidth, el.scrollWidth - el.clientWidth)];
    });
    assert.deepEqual(result, [cursor, selected, true, 0], engine + ' ' + width + ' ' + lang);
  }

  await state('summer', 'summer');
  const original = await image();
  const dialog = page.getByRole('dialog');
  await open.focus();
  // A new Enter closes the preview. Holding it must not reopen the preview.
  for (const visible of [true, false]) {
    const target = visible ? page.locator('#close') : open;
    try {
      await page.keyboard.down('Enter');
      assert.equal(await dialog.isVisible(), visible);
      assert(await target.evaluate(el => el === document.activeElement));
      await page.keyboard.down('Enter');
      assert.equal(await dialog.isVisible(), visible, 'Held Enter changed preview state');
    } finally {
      await page.keyboard.up('Enter');
    }
    assert(await target.evaluate(el => el === document.activeElement));
  }
  await page.locator('#print canvas').waitFor({state:'detached'});
  const initialHeight = await height();
  const summerPath = await pathLabel.innerText();
  assert(summerPath.endsWith('1998 / ' + titles[lang].summer));
  await tree.press('ArrowDown');
  await state('winter', 'summer');
  assert.equal(await pathLabel.innerText(), summerPath);
  assert.equal(await image(), original);
  await key('ArrowLeft');
  await key('ArrowLeft');
  await state('1998', 'summer');
  assert(await part('summer', 'label').isHidden());
  assert.equal(await image(), original);

  await click(page.locator('#language'));
  lang = lang === 'en' ? 'zh-CN' : 'en';
  assert.equal(await page.locator('html').getAttribute('lang'), lang);
  assert(await part('summer', 'label').isHidden(), 'Relabeling should preserve a collapsed branch');
  assert.equal(await filename.innerText(), titles[lang].first);
  assert.equal(await image(), original);
  await state('1998', 'summer');
  await click(page.locator('#locate'));
  await state('summer', 'summer');
  assert(await tree.evaluate(el => el === document.activeElement));
  await key('ArrowDown');
  await key('Enter');
  await state('winter', 'winter');
  assert((await pathLabel.innerText()).endsWith('1998 / ' + titles[lang].winter));
  assert.equal(await page.locator('#preview').innerText(), titles[lang].empty);
  assert.equal(await filename.innerText(), '');
  assert.equal(await page.locator('canvas').count(), 0);
  assert(await open.isDisabled());

  await click(part('1999', 'toggle'));
  await state('1999', 'winter');
  assert(await open.isDisabled());
  assert(Math.abs(initialHeight - await height()) <= 2, 'Opening a branch must not resize the window');
  await click(part('again', 'label'));
  await state('again', 'again');
  assert((await pathLabel.innerText()).endsWith('1999 / ' + titles[lang].summer));
  assert.equal(await filename.innerText(), titles[lang].second);
  assert(await open.isEnabled());
  assert.notEqual(await image(), original);
  if (touch) await click(open);
  else await open.press('Enter');
  await dialog.waitFor();
  assert.equal(await dialog.locator('h2').innerText(), titles[lang].second);
  assert.equal(await dialog.locator('canvas').evaluate(el => el.toDataURL()), await image());
  if (touch) await click(dialog.locator('#close'));
  else await key('Escape');
  await dialog.waitFor({state:'hidden'});
  await page.locator('#print canvas').waitFor({state:'detached'});
  await state('again', 'again');
  await click(part('albums', 'toggle'));
  await state('albums', 'again');
  await click(page.locator('#locate'));
  await state('again', 'again');
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS Album Folders', engine, width, touch ? 'touch' : 'keyboard', 'switched to', lang);
}

(async () => {
  const browser = await launch();
  try {
    for (const [width, locale, touch] of [[1280,'en',false], [640,'zh-CN',false],
      [639,'en',false], [360,'zh-CN',true], [320,'en',true]]) {
      await check(browser, width, locale, touch);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
