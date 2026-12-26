// node tests/cobaltxp.cjs [path to the extracted bevelbay directory]
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine, launch, viewport} = require('./browser.cjs');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../skills/bevelbay'));
const asset = file => path.join(root, 'assets', file);
const url = file => pathToFileURL(asset(file)).href;
const entry = url('examples/album-settings.html');
const css = ['themes/cobaltxp/theme.css', 'themes/cobaltxp/forms.css', 'examples/album-settings.css'];
const scripts = ['locales/language.js', 'examples/album-settings.js', 'examples/album-meadow.js'];
const allowed = new Set([entry, ...css.map(url), ...scripts.map(url)]);
const style = (control, property) => control.evaluate((el, key) => getComputedStyle(el)[key], property);

async function checkLayout(page) {
  const overflow = await page.evaluate(() => [...document.querySelectorAll(
    'html, main, form, header, h1, label, button, small, strong, output, footer'
  )].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.id || el.tagName));
  assert.deepEqual(overflow, []);
}

async function fieldSizing(browser) {
  for (const touch of [false, true]) {
    const page = await browser.newPage(viewport(1280, 720, touch));
    await page.goto(entry);
    for (const width of touch ? [1280, 320] : [1280, 481, 480, 320]) {
      await page.setViewportSize({width, height:720});
      const large = touch || width <= 480;
      const sizes = await page.evaluate(() => ['#album-name', '#save', '#album-settings'].map(selector => {
        const css = getComputedStyle(document.querySelector(selector));
        return [css.fontSize, css.lineHeight];
      }));
      assert.deepEqual(sizes, [large ? ['16px','22px'] : ['13px','18px'],
        ['13px','18px'], ['13px','18px']], 'Field, button and panel at ' + width + ' touch=' + touch);
    }
    await page.close();
  }
  console.log('PASS field sizing', engine, '320/480/481/1280 and coarse pointer');
}

async function exercise(browser, lang, width) {
  const touch = width === 320;
  const en = lang === 'en';
  const page = await browser.newPage({...viewport(width, touch ? 530 : 800, touch), locale: en ? 'zh-CN' : 'en'});
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', req => errors.push(req.url()));
  page.on('request', req => { if (!allowed.has(req.url().split('?')[0])) errors.push(req.url()); });
  await page.goto(entry + '?lang=' + lang);
  assert.deepEqual(await page.evaluate(() => [...document.styleSheets].map(s => s.href)), css.map(url));
  assert.deepEqual(await page.evaluate(() => [...document.scripts].map(s => s.src)), scripts.map(url));
  assert.equal(await page.locator('form.rui-theme-cobaltxp.rui-panel').count(), 1);
  assert.equal(await page.locator('.rui98').count(), 0);
  const field = page.locator('#album-name');
  const automatic = page.locator('#automatic');
  const language = page.locator('.rui-language');
  const restore = page.locator('#restore');
  const save = page.locator('#save');
  const status = page.locator('output');
  const error = page.locator('.rui-error');
  const activate = el => touch ? el.tap() : el.click();
  const initial = en ? 'Summer Album' : '夏日相册';
  const focused = el => el.evaluate(node => node === document.activeElement);
  const selection = () => field.evaluate(el => [el.selectionStart, el.selectionEnd, el.selectionDirection]);
  assert.equal(await field.inputValue(), initial);
  assert.equal(await page.getByLabel(en ? 'Album name' : '相册名称', {exact:true}).count(), 1);
  assert(await restore.isDisabled() && await automatic.isChecked() && await error.isHidden());
  assert.equal(await style(field, 'borderTopColor'), 'rgb(85, 119, 155)');
  await checkLayout(page);
  if (touch) {
    assert.equal(await page.evaluate(() => matchMedia('(hover: hover)').matches), false);
    for (const control of [field, automatic, language, save, restore]) {
      const box = await control.boundingBox();
      assert(box.height >= 44 && box.width >= 44);
    }
  }

  await page.evaluate(() => {
    window.saves = 0;
    document.querySelector('form').addEventListener('submit', () => window.saves++);
  });
  for (const value of ['', ' 　']) {
    await field.fill(value);
    if (value) await activate(save);
    else await field.press('Enter');
    assert(await focused(field) && await error.isVisible() && await restore.isEnabled());
    assert.equal(await field.getAttribute('aria-describedby'), await error.getAttribute('id'));
    assert.equal(await field.getAttribute('aria-invalid'), 'true');
    assert.equal(await style(field, 'outlineWidth'), '2px');
    assert.equal(await style(field, 'borderTopColor'), 'rgb(161, 37, 22)');
  }
  assert.equal(await page.evaluate(() => window.saves), 0);
  const firstError = await error.textContent();
  await activate(language);
  assert.notEqual(await error.textContent(), firstError);
  assert(await error.isVisible());
  await activate(restore);
  assert(await focused(field) && await restore.isDisabled() && await error.isHidden());
  assert.equal(await field.inputValue(), initial);
  await activate(language);
  await field.fill('Dunes 海岸');
  if (touch) await activate(automatic);
  else {
    await field.press('Tab');
    assert(await focused(automatic));
    assert.notEqual(await style(automatic, 'outlineStyle'), 'none');
    await page.keyboard.press('Space');
  }
  assert(!(await automatic.isChecked()));
  await field.focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  assert.equal(await page.evaluate(() => window.saves), 1);
  assert.equal(await status.textContent(), en ? 'Settings saved' : '已保存到本页');
  assert(await restore.isDisabled());
  await field.fill('changed');
  await field.fill('Dunes 海岸');
  assert(await restore.isDisabled());
  assert.equal(await status.textContent(), en ? 'No changes' : '无新更改');

  await activate(automatic);
  await field.fill('New title');
  await field.evaluate(el => el.setSelectionRange(1, 5, 'backward'));
  await activate(language);
  assert.deepEqual(await selection(), [1, 5, 'backward']);
  assert.equal(await field.inputValue(), 'New title');
  assert.equal(await page.title(), (en ? '相册设置' : 'Album Settings') + ' · BevelBay');
  assert(await automatic.isChecked() && await restore.isEnabled());
  await activate(restore);
  assert(await focused(field) && await restore.isDisabled() && !(await automatic.isChecked()));
  assert.equal(await field.inputValue(), 'Dunes 海岸');
  await field.fill('');
  await activate(save);
  await field.fill('Corrected');
  assert(await error.isHidden());
  assert.equal(await field.getAttribute('aria-invalid'), null);
  await activate(save);
  assert.equal(await page.evaluate(() => window.saves), 2);
  await checkLayout(page);
  await page.reload();
  assert.equal(await field.inputValue(), initial);
  assert(await automatic.isChecked() && await restore.isDisabled());
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS CobaltXP', engine, lang, width);
}

async function controls(browser, forced) {
  const page = await browser.newPage({...viewport(1080, 800), forcedColors: forced ? 'active' : 'none'});
  await page.setContent(`<!doctype html><button class="rui-btn" id="outside">Outside</button>
    <div class="rui-theme-cobaltxp"><form class="rui-panel" style="width:320px">
    <input name="id" class="rui-field" readonly value="A" aria-invalid="true">
    <fieldset disabled><input type="checkbox" checked class="rui-check" name="flag">
    <button class="rui-btn rui-primary">Disabled</button></fieldset>
    <button type="button" class="rui-btn rui-primary" id="primary">Save</button>
    <button type="button" class="rui-btn" id="secondary">Save</button>
    <small hidden class="rui-error">Error</small></form></div>`);
  const outside = page.locator('#outside');
  const signature = () => outside.evaluate(el => {
    const c = getComputedStyle(el);
    return [c.font, c.color, c.background, c.border, c.padding, c.boxShadow];
  });
  const before = await signature();
  for (const sheet of css.slice(0, 2)) await page.addStyleTag({content: readFileSync(asset(sheet), 'utf8')});
  assert.deepEqual(await signature(), before);
  const primary = page.locator('#primary');
  const secondary = page.locator('#secondary');
  const field = page.locator('[readonly]');
  const locked = page.locator('[name=flag]');
  assert(await locked.isChecked() && await locked.isDisabled());
  assert(await page.locator('.rui-error').isHidden());
  assert.equal(await style(page.locator('button:disabled'), 'boxShadow'), 'none');
  assert.deepEqual(await page.evaluate(() => [...new FormData(document.forms[0])]), [['id','A']]);
  await field.focus();
  assert.notEqual(await style(field, 'outlineStyle'), 'none');
  assert.notEqual(await style(field, 'borderTopColor'), 'rgb(161, 37, 22)');
  if (forced) {
    assert(await page.evaluate(() => matchMedia('(forced-colors: active)').matches));
    assert.equal(await style(primary, 'borderTopStyle'), 'double');
    assert.notEqual(await style(locked, 'appearance'), 'none');
  } else {
    assert.notEqual(await style(primary, 'boxShadow'), await style(secondary, 'boxShadow'));
    assert.notEqual(await locked.evaluate(el => getComputedStyle(el, '::before').content), 'none');
    const resting = await style(primary, 'boxShadow');
    const rect = await primary.boundingBox();
    await primary.hover();
    assert.notEqual(await style(primary, 'boxShadow'), resting);
    await page.mouse.down();
    assert.deepEqual(await primary.boundingBox(), rect);
    assert.equal(await style(primary, 'backgroundColor'), 'rgb(224, 222, 206)');
    await page.mouse.up();
  }
  await checkLayout(page);
  await page.close();
  console.log('PASS controls', engine, forced ? 'forced colors' : '320px container');
}

(async () => {
  const browser = await launch();
  try {
    await fieldSizing(browser);
    for (const lang of ['en', 'zh-CN']) for (const width of [1280, 320]) await exercise(browser, lang, width);
    await controls(browser, false);
    if (engine === 'chromium') await controls(browser, true);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
