// node tests/preferences.cjs [path to the extracted bevelbay directory]
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { engine, launch, viewport } = require('./browser.cjs');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../skills/bevelbay'));
const asset = file => pathToFileURL(path.join(root, 'assets', file)).href;
async function open(browser, theme, width, height, touch, locale) {
  const xp = theme === 'CobaltXP';
  const name = xp ? 'preferences-xp' : 'preferences';
  const entry = asset('examples/' + name + '.html');
  const base = 'themes/' + theme.toLowerCase() + '/';
  const sheets = [base + 'theme.css', base + 'forms.css'];
  const scripts = ['locales/language.js', 'examples/preferences.js'];
  if (xp) {
    sheets.push(base + 'tools.css');
    scripts.push('examples/album-meadow.js');
  }
  sheets.push('examples/' + name + '.css');
  const allowed = new Set([entry, ...sheets.map(asset), ...scripts.map(asset),
    entry + '?lang=en', entry + '?lang=zh-CN']);
  const page = await browser.newPage({...viewport(width, height, touch), locale});
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', req => errors.push(req.url()));
  page.on('request', req => { if (!allowed.has(req.url())) errors.push(req.url()); });
  await page.clock.install({ time: new Date('2025-01-01T00:00:00Z') });
  await page.goto(entry);
  assert.deepEqual(await page.evaluate(() => [...document.styleSheets].map(s => s.href)), sheets.map(asset));
  assert.deepEqual(await page.evaluate(() => [...document.scripts].map(s => s.src).sort()), scripts.map(asset).sort());
  const selector = xp ? '.rui-theme-cobaltxp' : '.rui98';
  if (xp) {
    assert.equal(await page.locator('.rui98').count(), 0);
    assert.equal(await page.locator('footer.rui-action-row button.rui-btn').count(), 2);
  }
  assert(await page.locator('#album-preferences').evaluate((f, root) => !!f.closest(root), selector));
  assert.deepEqual(errors, []);
  await page.clock.pauseAt(new Date('2025-01-01T00:01:00Z'));

  const press = control => touch ? control.tap() : control.click();
  const button = name => page.getByRole('button', { name, exact: true });
  const photos = page.locator('.preferences-photos button');
  const status = page.getByRole('status');

  async function checkLayout() {
    const overflow = await page.evaluate(() => [...document.querySelectorAll('html, header, form, fieldset, label, button, output')]
      .filter(el => el.scrollWidth > el.clientWidth + 1)
      .map(el => [el.tagName, el.id, el.scrollWidth, el.clientWidth]));
    assert.deepEqual(overflow, [], 'Horizontal overflow at ' + width);
  }

  async function checkPreview(names, number, lang = 'zh-CN') {
    const progress = page.getByRole('progressbar', { name: lang === 'en' ? 'Slideshow progress' : '放映进度' });
    assert.deepEqual((await photos.allTextContents()).map(text => text.trim()), names);
    const current = names[number - 1];
    assert.equal(await page.locator('.preferences-photos button[aria-pressed="true"]').innerText(), current);
    assert.deepEqual(await progress.evaluate(el => [el.value, el.max]), [number, 3]);
    assert.equal(await progress.getAttribute('aria-valuetext'), lang === 'en'
      ? 'Photo ' + number + ', ' + current : '第 ' + number + ' 张，' + current);
    assert(await page.getByText(number + ' / 3', { exact: true }).isVisible());
  }
  return {entry, page, errors, press, button, status, checkLayout, checkPreview};
}

async function run(browser, theme, width, height, touch = false) {
  const {entry, page, errors, press, button, status, checkLayout, checkPreview} =
    await open(browser, theme, width, height, touch, 'zh-CN');
  const automatic = page.getByRole('checkbox', { name: '自动放映' });
  const seconds = page.getByRole('combobox', { name: '间隔' });
  const order = name => page.getByRole('radio', { name });
  const forward = ['海风', '晚霞', '星夜'];
  const reverse = [...forward].reverse();
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
  assert.match(await page.title(), /相册设置/);
  const help = button('帮助');
  const tips = page.locator('#preferences-tips');
  assert(await help.evaluate(el => !el.closest('.rui98')));
  assert(!await tips.isVisible());
  await press(help);
  assert.equal(await help.getAttribute('aria-expanded'), 'true');
  assert(await tips.isVisible());
  await checkLayout();
  await press(help);
  assert.equal(await help.getAttribute('aria-expanded'), 'false');
  assert(!await tips.isVisible());

  assert(await automatic.isChecked());
  assert(await seconds.isEnabled());
  assert.equal(await seconds.inputValue(), '3');
  assert(await order('顺序播放').isChecked());
  await checkPreview(forward, 1);
  await seconds.selectOption('2');
  if (touch) await automatic.tap();
  else await automatic.press('Space');
  assert(await seconds.isDisabled());
  await press(button('晚霞'));
  await checkPreview(forward, 2);
  await press(button('下一张'));
  await checkPreview(forward, 3);
  await press(button('下一张'));
  await checkPreview(forward, 1);
  await press(order('倒序播放'));
  await checkPreview(reverse, 1);

  // Save three non-default settings, edit all three, then restore the saved snapshot.
  await press(button('保存'));
  assert.equal(await status.innerText(), '已保存到本页');
  await checkLayout();
  await press(automatic);
  assert(await seconds.isEnabled());
  await seconds.selectOption('5');
  await press(order('顺序播放'));
  await checkPreview(forward, 1);
  assert.equal(await status.innerText(), '更改未保存');
  await press(button('还原'));
  assert.equal(await status.innerText(), '已还原设置');
  assert(!await automatic.isChecked());
  assert(await seconds.isDisabled());
  assert.equal(await seconds.inputValue(), '2');
  assert(await order('倒序播放').isChecked());
  await checkPreview(reverse, 1);

  // A paused clock makes both edges of the selected interval deterministic.
  await press(automatic);
  await press(button('开始预览'));
  await page.clock.runFor(1999);
  await checkPreview(reverse, 1);
  await page.clock.runFor(1);
  await checkPreview(reverse, 2);
  await press(button('暂停预览'));
  await page.clock.runFor(5000);
  await checkPreview(reverse, 2);
  await press(button('开始预览'));
  await page.clock.runFor(2000);
  await checkPreview(reverse, 3);
  await press(button('重新预览'));
  await checkPreview(reverse, 1);
  await press(automatic);
  await page.clock.runFor(2000);
  await checkPreview(reverse, 1);
  await checkLayout();
  if (!touch) {
    await page.goto(entry + '?lang=en');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert(await button('Save').isVisible());
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS', theme, 'preferences zh-CN', width, height, touch ? 'touch' : 'mouse + keyboard');
}

async function runBilingual(browser, theme, width, height, touch = false) {
  const {entry, page, errors, press, button, status, checkLayout, checkPreview} =
    await open(browser, theme, width, height, touch, 'en-US');
  const language = page.locator('button.rui-language');
  if (touch) {
    // Firefox can lose a fraction of a pixel when Playwright subtracts the two edges.
    const size = await language.evaluate(el => el.getBoundingClientRect().toJSON());
    assert(size.width >= 44 && size.height >= 44, 'Language switch should be easy to tap');
  }
  const tips = page.locator('#preferences-tips');
  const automatic = page.getByRole('checkbox');
  const seconds = page.getByRole('combobox');
  const forward = ['Sea Breeze', 'Sunset', 'Starry Night'];
  const reverse = [...forward].reverse();
  const reverseZh = ['星夜', '晚霞', '海风'];

  async function checkLanguage(lang) {
    const en = lang === 'en';
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.equal(await page.title(), (en ? 'Album Settings' : '相册设置') + ' · BevelBay ' + theme);
    assert.equal(await page.locator('h1').innerText(), en ? 'Summer Album' : '夏日相册');
    assert(await page.getByRole('checkbox', {name: en ? 'Autoplay' : '自动放映'}).isVisible());
    assert(await page.getByRole('combobox', {name: en ? 'Interval' : '间隔'}).isVisible());
    assert.deepEqual(await seconds.locator('option').allTextContents(),
      en ? ['2 sec', '3 sec', '5 sec'] : ['2 秒', '3 秒', '5 秒']);
    assert.equal(await button(en ? 'Help' : '帮助').getAttribute('aria-expanded'), 'true');
    assert(await tips.isVisible());
    assert.match(await tips.innerText(), en ? /Restore/ : /还原/);
    if (en) assert.doesNotMatch(await page.locator('form').textContent(), /\p{Script=Han}/u);
    await checkLayout();
  }

  assert(await button('Help').evaluate(el => !el.closest('.rui98')));
  await press(button('Help'));
  await checkLanguage('en');
  await checkPreview(forward, 1, 'en');
  assert.equal(await status.innerText(), 'Default settings');
  await seconds.selectOption('2');
  await press(automatic);
  await press(page.getByRole('radio', {name:'Reverse'}));
  await press(button('Next photo'));
  await checkPreview(reverse, 2, 'en');
  await press(button('Save'));
  assert.equal(await status.innerText(), 'Settings saved');

  // Edit the English snapshot in Chinese, then restore it in English.
  await press(language);
  await checkLanguage('zh-CN');
  assert.equal(await status.innerText(), '已保存到本页');
  assert(await seconds.isDisabled());
  assert.equal(await seconds.inputValue(), '2');
  assert(await page.getByRole('radio', {name:'倒序播放'}).isChecked());
  await checkPreview(reverseZh, 2);
  await press(automatic);
  await seconds.selectOption('5');
  await press(page.getByRole('radio', {name:'顺序播放'}));
  await press(language);
  await checkLanguage('en');
  assert.equal(await status.innerText(), 'Unsaved changes');
  assert.equal(await seconds.inputValue(), '5');
  assert(await page.getByRole('radio', {name:'Forward'}).isChecked());
  await press(button('Restore'));
  assert.equal(await status.innerText(), 'Settings restored');
  assert(!await automatic.isChecked());
  assert(await seconds.isDisabled());
  assert.equal(await seconds.inputValue(), '2');
  assert(await page.getByRole('radio', {name:'Reverse'}).isChecked());
  await checkPreview(reverse, 1, 'en');

  // Switch halfway through a frame. Only the original remaining time may elapse.
  await press(automatic);
  await press(button('Start preview'));
  await page.clock.runFor(1000);
  await press(language);
  await checkLanguage('zh-CN');
  assert(await button('暂停预览').isVisible());
  await page.clock.runFor(999);
  await checkPreview(reverseZh, 1);
  await page.clock.runFor(1);
  await checkPreview(reverseZh, 2);
  await press(language);
  await press(button('Pause preview'));
  await press(language);
  await page.clock.runFor(3000);
  await checkPreview(reverseZh, 2);
  await press(button('开始预览'));
  await page.clock.runFor(2000);
  await press(language);
  await checkPreview(reverse, 3, 'en');
  assert(await button('Replay').isVisible());
  await checkLanguage('en');
  if (!touch) {
    await page.goto(entry + '?lang=zh-CN');
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
    assert(await button('保存').isVisible());
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS', theme, 'preferences en + language switching', width, height);
}

(async () => {
  const browser = await launch();
  try {
    console.log(engine, browser.version());
    for (const theme of ['Teal98', 'CobaltXP']) {
      for (const [width, height, touch] of [[1280, 800, false], [360, 740, true], [320, 568, true]]) {
        await run(browser, theme, width, height, touch);
        await runBilingual(browser, theme, width, height, touch);
      }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
