// Run the starter from the extracted Skill and the interactive guide from the source tree.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { launch, viewport, engine } = require('./browser.cjs');
const skill = path.resolve(process.argv[2] || path.join(__dirname, '../skills/bevelbay'));
const starter = pathToFileURL(path.join(skill, 'assets/examples/index.html')).href;
const showcase = pathToFileURL(path.join(__dirname, '../showcase/index.html')).href;

async function run(browser, url, width) {
  const touch = width < 500;
  const page = await browser.newPage({...viewport(width, touch ? 568 : 800, touch), locale: 'en-US'});
  const faults = [];
  page.setDefaultTimeout(3500);
  page.on('pageerror', error => faults.push(error.message));
  page.on('requestfailed', request => faults.push(request.url()));
  page.on('request', request => { if (!request.url().startsWith('file:')) faults.push(request.url()); });
  const press = node => touch ? node.tap() : node.click();
  const item = selector => page.locator(selector);
  const language = item('.rui-language');
  const album = item('.rui-window[data-app=album]');
  const about = item('.rui-window[data-app=about]');
  const step = name => album.locator('.rui-album-tools ' + name);
  const switchTo = async lang => {
    await press(language);
    assert.deepEqual(await page.evaluate(() => [document.documentElement.lang,
      document.querySelector('.rui-desktop').lang, desk.locale]), [lang, lang, lang]);
    assert.equal(await item('.rui-start span').textContent(), lang === 'en' ? 'Start' : '开始');
  };
  async function fits() {
    const overflow = await page.evaluate(() => {
      const controls = document.querySelectorAll('.rui-shortcut span, .rui-start, .rui-album-tools button, ' +
        '.rui-album-bar button, .rui-language, .rui-guide nav button, .rui-guide-pane, .rui-sample label');
      return [document.documentElement, ...controls].filter(el => el.clientWidth &&
        (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1))
        .map(el => [el.className, el.textContent.slice(0, 40), el.clientWidth, el.scrollWidth, el.clientHeight, el.scrollHeight]);
    });
    assert.deepEqual(overflow, [], 'Check layout at ' + width + 'px: ' + JSON.stringify(overflow));
  }
  try {
    await page.clock.install({time:new Date('2026-01-01T09:10:00Z')});
    await page.goto(url);
    await page.clock.pauseAt(new Date('2026-01-01T09:11:00Z'));
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
    assert.match(await album.getAttribute('aria-label'), /Summer Album/);
    assert.equal(await language.getAttribute('aria-label'), '切换到简体中文');
    if (touch) {
      const size = await language.boundingBox();
      assert(size.width >= 44 && size.height >= 44, 'Language switch should be easy to tap');
    }
    assert.equal(await album.locator('[data-action=close]').getAttribute('title'), 'Close');
    assert.match(await album.locator('.rui-album-picture canvas[role=img]').getAttribute('aria-label'), /Breeze/);
    await fits();
    await press(step('[data-step="1"]'));
    await press(step('[data-play]'));
    await page.clock.runFor(1700);
    await switchTo('zh-CN');
    assert.equal(await step('[data-play]').innerText(), '暂停');
    assert.equal(await album.locator('[data-action=close]').getAttribute('aria-label'), '关闭');
    assert.match(await album.getByRole('status').innerText(), /晚霞/);
    assert.match(await about.textContent(), /小满/);
    await page.clock.runFor(1300);
    assert.match(await album.getByRole('status').innerText(), /星夜/);
    await press(step('[data-play]'));
    await press(album.locator('[data-action=maximize]'));
    await switchTo('en');
    assert.equal(await album.locator('[data-action=maximize]').getAttribute('title'), 'Restore');
    assert.match(await album.getByRole('status').innerText(), /Stars/);
    await press(album.locator('[data-action=maximize]'));
    await press(album.locator('[data-action=minimize]'));
    await switchTo('zh-CN');
    assert(!await album.isVisible());
    assert.equal(await item('.rui-task[data-app=album] span').innerText(), '夏日相册');
    await press(item('.rui-task[data-app=album]'));
    await press(album.locator('[data-action=close]'));
    await switchTo('en');
    assert.equal(await item('.rui-task[data-app=album]').count(), 0);
    assert.match(await about.innerText(), /Xiaoman/);
    await press(item('.rui-start'));
    await press(item('.rui-menu-item[data-app=album]'));
    assert.match(await album.getByRole('status').innerText(), /Stars/);
    assert.equal(await album.count(), 1);
    if (url === showcase) {
      await press(item('.rui-start'));
      await press(item('.rui-menu-item[data-app=guide]'));
      const guide = item('.rui-guide');
      const tab = name => press(guide.locator('[data-tab=' + name + ']'));
      await tab('input');
      await guide.locator('input').fill('sea@example.org');
      await switchTo('zh-CN');
      assert.equal(await guide.locator('input').inputValue(), 'sea@example.org');
      await switchTo('en');
      await tab('forms');
      await fits();
      const checkbox = guide.getByRole('checkbox');
      await press(checkbox);
      await guide.getByRole('combobox').selectOption('5');
      await press(guide.getByRole('radio', {name:'Reverse'}));
      assert.match(await guide.getByRole('link').getAttribute('href'), /[?]lang=en$/);
      await switchTo('zh-CN');
      assert(!await checkbox.isChecked());
      assert.equal(await guide.getByRole('combobox').inputValue(), '5');
      assert(await guide.getByRole('radio', {name:'倒序播放'}).isChecked());
      assert.match(await guide.getByRole('link').getAttribute('href'), /[?]lang=zh-CN$/);
      assert.match(await guide.locator('textarea').inputValue(), /放映设置/);
      await tab('icons');
      await press(guide.locator('[data-icon=notes]'));
      await switchTo('en');
      assert.match(await guide.locator('textarea').inputValue(), /'notes'/);
      assert.equal(await guide.getByRole('button', {name:'Notes'}).getAttribute('aria-pressed'), 'true');
      await fits();
    }
    assert.deepEqual(faults, []);
    console.log('PASS languages', url === showcase ? 'showcase' : 'starter', width);
  } finally { await page.close(); }
}

async function checkAPI(browser) {
  const page = await browser.newPage({offline:true, locale:'zh-CN'});
  try {
    await page.goto(starter);
    assert.equal(await page.evaluate(() => desk.locale), 'zh-CN');
    await page.goto(starter + '?lang=en');
    assert.equal(await page.evaluate(() => desk.locale), 'en');
    const result = await page.evaluate(() => {
      const host = document.createElement('div');
      host.className = 'rui98';
      host.style.cssText = 'width:760px;height:600px';
      document.body.append(host);
      const custom = BevelBay.createHome(host, { name:'Lee', bio:'$&', message:'<b>mine</b>' }, [], {
        locale:'zh-CN', messages:{ en:{start:'Go'}, 'zh-CN':{ start:'菜单' } }
      });
      const snapshot = () => [custom.locale, custom.t('start'), host.querySelector('.rui-start span').textContent,
        host.querySelector('.rui-about fieldset p').textContent, host.querySelector('.rui-about h2').textContent];
      const first = snapshot();
      custom.setLocale('en-GB');
      const second = snapshot();
      custom.setLocale('zh');
      const independent = [desk.locale, custom.locale];
      custom.setLocale('xx-XX');
      const fallback = custom.locale;
      custom.destroy();
      const legacy = RetroUI.createDesktop(host);
      const original = legacy.locale;
      legacy.destroy();
      return {first, second, independent, fallback, original};
    });
    assert.deepEqual(result, {
      first:['zh-CN','菜单','菜单','<b>mine</b>','你好，我是Lee！'],
      second:['en','Go','Go','<b>mine</b>','Hi, I’m Lee!'],
      independent:['en','zh-CN'], fallback:'en', original:'zh-CN'
    });
    console.log('PASS browser language, URL, user content, isolation and legacy defaults');
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    console.log(engine, browser.version());
    await checkAPI(browser);
    for (const width of [1280, 768, 360, 320]) await run(browser, showcase, width);
    await run(browser, starter, 320);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
