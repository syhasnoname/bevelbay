// node tests/album-pair.cjs [path to the extracted Skill]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine, launch, viewport} = require('./browser.cjs');

const assets = path.resolve(process.argv[2] || path.join(__dirname, '../skills/bevelbay'), 'assets');
const example = file => path.join(assets, 'examples', file);
const url = file => pathToFileURL(file).href;
const xp = 'rui-theme-cobaltxp';
const anchors = ['header', '.preferences', '#use-teal', '#use-cobalt', '#shared', '#shared h2',
  '#shared-name', '#shared-automatic', '#shared output', '#shared button[type=submit]', 'footer', '#help'];

async function geometry(page) {
  return page.evaluate(async names => {
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
    return Object.fromEntries(names.map(name => {
      const nodes = document.querySelectorAll(name);
      if (nodes.length !== 1) throw new Error(name);
      const {x, y, width, height} = nodes[0].getBoundingClientRect();
      if (!width || !height) throw new Error(name);
      return [name, [x, y, width, height]];
    }));
  }, anchors);
}

async function layout(page) {
  const overflow = await page.evaluate(() => [...document.querySelectorAll(
    'html, main, header, h1, form, label, small, strong, button, output, footer, .rui-statusbar'
  )].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.id || el.tagName));
  assert.deepEqual(overflow, []);
}

async function hideAndRestore(page, kind) {
  const regions = {
    settings: ['main', '#album-settings', 'header', '.playback', 'footer', '.actions'],
    tool: ['main', '#album-settings', '.rui-tool-title', '.tool-body', '.playback', '.actions',
      '.rui-statusbar', '.rui-status-cell'],
    pair: ['header', '.preferences', '[role=group]', '.albums', '#personal', '#shared', 'footer',
      ...['#personal', '#shared'].flatMap(id => ['.playback', '.summary', '.actions'].map(part => id + ' ' + part))]
  };
  const failures = await page.evaluate(selectors => {
    const errors = [];
    for (const selector of selectors) {
      const el = document.querySelector(selector);
      if (!el || el.hidden || !el.getClientRects().length) throw new Error(selector + ' not visible');
      const before = el.getBoundingClientRect();
      el.hidden = true;
      if (el.getClientRects().length) errors.push(selector + ' still occupies space');
      el.hidden = false;
      const after = el.getBoundingClientRect();
      if (['x', 'y', 'width', 'height'].some(key => before[key] !== after[key])) {
        errors.push(selector + ' did not recover its layout');
      }
    }
    return errors;
  }, regions[kind]);
  assert.deepEqual(failures, [], kind + ' hidden / restored');
}

async function open(browser, kind, locale, width, forced = false) {
  const page = await browser.newPage({...viewport(width, 1050, width === 320),
    locale: locale === 'en' ? 'zh-CN' : 'en', forcedColors: forced ? 'active' : 'none'});
  page.setDefaultTimeout(4000);
  const faults = [];
  page.on('pageerror', error => faults.push(error.message));
  page.on('requestfailed', request => faults.push(request.url()));
  page.on('request', request => {
    if (!request.url().startsWith(url(assets) + '/')) faults.push(request.url());
  });
  await page.goto(url(example('album-' + kind + '.html')) + '?lang=' + locale);
  const expected = ['cobaltxp/theme', 'cobaltxp/forms'];
  if (kind === 'tool') expected.push('cobaltxp/tools');
  if (kind === 'pair') expected.unshift('teal98/theme', 'teal98/forms');
  assert.deepEqual(await page.evaluate(() => [...document.styleSheets]
    .filter(sheet => sheet.href?.includes('/themes/')).map(sheet => sheet.href)),
    expected.map(name => url(path.join(assets, 'themes', name + '.css'))));
  assert.equal(await page.locator('html').getAttribute('lang'), locale);
  assert(await page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll('[id]'), el => el.id);
    return new Set(ids).size === ids.length && [...document.forms].every(form => {
      const {album, automatic} = form.elements;
      const output = form.querySelector('output');
      return album.labels.length && automatic.labels.length &&
        output.htmlFor.contains(album.id) && output.htmlFor.contains(automatic.id) &&
        form.querySelector('.rui-hint').id === album.getAttribute('aria-describedby');
    });
  }));
  await layout(page);
  await hideAndRestore(page, kind);
  return {page, faults, activate: control => width === 320 ? control.tap() : control.click()};
}

async function edit(page, selector, activate, locale) {
  const form = page.locator(selector);
  const field = form.locator('[name=album]');
  const check = form.locator('[name=automatic]');
  const restore = form.locator('[type=reset]');
  const save = form.locator('[type=submit]');
  const status = form.locator('output');
  const error = form.locator('.rui-error');
  const savedName = selector === '#shared' ? 'Hiking 山间' : 'Seaside 海边';
  const initialCheck = await check.isChecked();
  assert(await restore.isDisabled());
  await form.evaluate(el => {
    el.dataset.saves = '0';
    el.addEventListener('submit', () => el.dataset.saves++);
  });
  await field.fill(' 　');
  await activate(save);
  assert(await error.isVisible() && await field.evaluate(el => el === document.activeElement));
  assert.equal(await field.getAttribute('aria-describedby'), await error.getAttribute('id'));
  assert.equal(await form.getAttribute('data-saves'), '0');
  if (selector === '#personal') {
    await page.locator('#use-teal').evaluate(el => el.click());
    assert(await error.isVisible() && await field.evaluate(el => el === document.activeElement));
    await page.locator('#use-cobalt').evaluate(el => el.click());
  }

  await field.fill(savedName);
  assert(await error.isHidden());
  await activate(check);
  assert.equal(await check.isChecked(), !initialCheck);
  await field.focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  assert.equal(await form.getAttribute('data-saves'), '1');
  assert.equal(await status.textContent(), locale === 'en' ? 'Settings saved' : '已保存到本页');
  assert(await restore.isDisabled());

  await field.fill('Draft');
  await check.press('Space');
  await activate(restore);
  assert.equal(await status.textContent(), locale === 'en' ? 'Settings restored' : '已还原设置');
  assert.equal(await field.inputValue(), savedName);
  assert.equal(await check.isChecked(), !initialCheck);
  assert(await restore.isDisabled() && await field.evaluate(el => el === document.activeElement));
}

async function tool(browser, locale, width, forced) {
  const {page, faults, activate} = await open(browser, 'tool', locale, width, forced);
  const title = page.locator('.rui-tool-title');
  assert(await title.locator('h1').isVisible());
  assert(await page.locator('.rui-statusbar > output.rui-status-cell').isVisible());
  assert((await title.boundingBox()).height >= (width === 320 ? 50 : 34));
  await edit(page, '#album-settings', activate, locale);
  await activate(page.locator('.rui-language'));
  assert.equal(await page.locator('output').textContent(), locale === 'en' ? '已还原设置' : 'Settings restored');
  await page.locator('canvas').evaluate(el => el.remove());
  await page.addStyleTag({content: 'main { width: 320px }'});
  await page.locator('h1').evaluate(el => el.textContent = 'Title'.repeat(30));
  await page.locator('output').evaluate(el => el.value = 'Status'.repeat(30));
  await layout(page);
  assert.deepEqual(faults, []);
  await page.close();
}

async function pair(browser, locale, width, forced) {
  const {page, faults, activate} = await open(browser, 'pair', locale, width, forced);
  assert.equal(await page.locator('canvas, .rui-statusbar, .rui-tool-title').count(), 0);
  const personal = page.locator('#personal');
  const field = personal.locator('[name=album]');
  const shared = page.locator('#shared [name=album]');
  const teal = page.locator('#use-teal');
  const cobalt = page.locator('#use-cobalt');
  assert(await cobalt.isEnabled());
  assert.equal(await page.locator('#personal.' + xp + ':not(.rui98)').count(), 1);
  const before = await geometry(page);
  await shared.fill('Shared draft');
  await edit(page, '#personal', activate, locale);
  assert.equal(await shared.inputValue(), 'Shared draft');
  await activate(page.locator('#shared [type=reset]'));
  await field.fill('Personal draft');
  await edit(page, '#shared', activate, locale);
  assert.equal(await field.inputValue(), 'Personal draft');
  await field.focus();
  await field.evaluate(el => {
    el.setSelectionRange(1, 6, 'backward');
    el.form.classList.add('my-layout');
    el.form.dataset.owner = 'home';
  });
  const node = await field.elementHandle();
  const protect = await geometry(page);
  for (const target of [teal, cobalt, teal, cobalt]) {
    await target.evaluate(el => el.click());
    assert.equal(await target.getAttribute('aria-pressed'), 'true');
    assert(await node.evaluate(el => document.activeElement === el && el.isConnected &&
      el.selectionStart === 1 && el.selectionEnd === 6 && el.selectionDirection === 'backward'));
    assert.equal(await personal.getAttribute('data-owner'), 'home');
    const theme = target === cobalt ? xp : 'rui98';
    assert.equal(await page.locator('#personal.my-layout.' + theme).count(), 1);
    assert.equal(await page.locator('.rui98.' + xp).count(), 0);
    assert.equal(await page.locator('#shared.rui98').count(), 1);
    assert.deepEqual(await geometry(page), protect);
  }
  await activate(teal);
  await activate(cobalt);
  await activate(page.locator('.rui-language'));
  assert.equal(await field.inputValue(), 'Personal draft');
  assert.deepEqual(await field.evaluate(el => [el.selectionStart, el.selectionEnd]), [1, 6]);
  await activate(personal.locator('[type=reset]'));
  assert.equal(await field.inputValue(), 'Seaside 海边');
  assert.equal(await shared.inputValue(), 'Hiking 山间');
  assert.equal(await page.locator('#personal-automatic').isChecked(), false);
  assert.equal(await page.locator('#shared-automatic').isChecked(), true);
  await activate(page.locator('.rui-language'));
  assert.deepEqual(await geometry(page), before);
  await page.addStyleTag({content: 'main {width:320px}'});
  await page.locator('#help').focus();
  const narrow = await geometry(page);
  await teal.evaluate(el => el.click());
  assert.equal(await page.evaluate(() => document.activeElement.id), 'help');
  assert.deepEqual(await geometry(page), narrow);
  await layout(page);
  assert.deepEqual(faults, []);
  await page.close();
}

// Change only stylesheet references in temporary, offline copies.
async function variants(browser) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'album-pair-'));
  try {
    for (const name of ['themes/teal98', 'themes/cobaltxp', 'locales/language.js',
      'examples/album-settings.js', 'examples/album-pair.js', 'examples/album-pair.css']) {
      fs.cpSync(path.join(assets, name), path.join(temp, name), {recursive: true});
    }
    const source = fs.readFileSync(example('album-pair.html'), 'utf8');
    const links = source.match(/  <link [^>]*\/themes\/[^>]+>\n/g);
    assert.equal(links.length, 4);
    const page = await browser.newPage(viewport(320, 1080, true));
    let baseline;
    for (const [name, selected] of [['old', [0,1]], ['base-only', [0,1,2]], ['forms-only', [0,1,3]],
      ['reverse', [2,3,0,1]], ['normal', [0,1,2,3]]]) {
      const file = path.join(temp, 'examples', name + '.html');
      fs.writeFileSync(file, source.replace(links.join(''), selected.map(i => links[i]).join('')));
      await page.goto(url(file) + '?lang=en');
      const ready = selected.length === 4;
      assert.equal(await page.locator('#personal.' + xp).count(), Number(ready), name);
      assert.equal(await page.locator('#theme-error').isVisible(), !ready, name);
      const measured = await geometry(page);
      if (!baseline) baseline = measured;
      assert.deepEqual(measured, baseline, name);
      await page.locator('#personal-name').fill('Saved');
      await page.locator('#personal-name').press('Enter');
      assert.equal(await page.locator('#personal output').textContent(), 'Settings saved');
    }
    await page.close();
  } finally {
    fs.rmSync(temp, {recursive: true, force: true});
  }
}

(async () => {
  const browser = await launch();
  try {
    for (const locale of ['en', 'zh-CN']) {
      for (const width of [1280, 320]) {
        await tool(browser, locale, width);
        await pair(browser, locale, width);
        const {page, faults} = await open(browser, 'settings', locale, width);
        assert.deepEqual(faults, []);
        await page.close();
        console.log('PASS tool and pair, hidden / restored on all three pages', engine, locale, width);
      }
    }
    if (engine === 'chromium') {
      await tool(browser, 'en', 320, true);
      await pair(browser, 'en', 320, true);
      console.log('PASS forced colors');
    }
    await variants(browser);
    console.log('PASS loading order and fallback', engine);
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1;});
