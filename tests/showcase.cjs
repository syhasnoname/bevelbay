// Run with node tests/showcase.cjs. Set CHROMIUM_PATH if Chromium is installed separately.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { engine, launch, viewport } = require('./browser.cjs');

const entry = pathToFileURL(path.resolve(__dirname, '../showcase/index.html')).href;
const button = (scope, name) => scope.getByRole('button', { name });

async function checkLayout(page) {
  const overflow = await page.evaluate(() => {
    const failures = [];
    if (document.documentElement.scrollWidth > innerWidth) failures.push('page width');
    for (const el of document.querySelectorAll('.rui-window, .rui-titlebar button, .rui-album-tools button')) {
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1) {
        failures.push(el.className + ' outside viewport');
      }
      if (el.matches('button') && el.scrollWidth > el.clientWidth + 1) failures.push(el.outerHTML);
    }
    return failures;
  });
  assert.deepEqual(overflow, []);
}

async function checkLongTitle(bar) {
  const result = await bar.evaluate(el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let text;
    while ((text = walker.nextNode())) if (text.data.includes('夏日相册')) break;
    if (!text) throw Error('Missing album title');
    const original = text.data;
    text.data = '随笔 · 一个人在海边的夏天，这是一篇用于测试窗口标题栏换行和控件位置的长标题';
    const title = text.parentElement;
    const css = getComputedStyle(title);
    const rect = title.getBoundingClientRect();
    const bounds = el.getBoundingClientRect();
    const controls = el.querySelector('button').getBoundingClientRect();
    const contained = rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1 &&
      rect.right <= controls.left + 1 && title.scrollWidth > title.clientWidth &&
      css.textOverflow === 'ellipsis' && css.whiteSpace === 'nowrap' && css.overflowX !== 'visible';
    text.data = original;
    return contained;
  });
  assert(result, 'Long title should truncate on one line before window controls');
}

async function run(browser, width, height, touch = false) {
  const page = await browser.newPage(viewport(width, height, touch));
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('requestfailed', req => errors.push(req.url()));
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
  const press = control => touch ? control.tap() : control.click();
  const app = id => page.locator(`.rui-window[data-app="${id}"]`);
  const task = name => button(page.locator('.rui-taskbar'), name);
  const album = app('album');
  const title = album.locator('.rui-titlebar');
  await page.clock.install();
  // Exercise both paths without changing the developer's system clipboard.
  await page.addInitScript(deny => {
    Object.defineProperty(navigator, 'clipboard', {value:{
      async writeText(value) {
        if (deny) throw new Error('Clipboard disabled for test');
        window.copied = value;
      }
    }});
  }, touch);
  const checkScene = async i => {
    assert.match(await album.getByRole('status').innerText(), [/海风/, /晚霞/, /星夜/][i]);
    assert(await album.locator('.rui-album-picture canvas').evaluate((canvas, i) =>
      canvas.toDataURL() === window.BevelBay.createAlbumScene(i).toDataURL(), i));
  };
  await page.goto(entry + '?lang=zh-CN');
  assert.deepEqual(errors, []);
  assert.match(await page.title(), /BevelBay.*Teal98/);
  assert(await page.evaluate(async () => {
    const url = document.querySelector('link[rel="icon"]').href;
    const mark = new Image();
    mark.src = url;
    await mark.decode();
    const shortcut = document.querySelector('.rui-shortcut[data-app=guide]');
    return mark.naturalWidth > 0 && getComputedStyle(shortcut, '::before').backgroundImage.includes(url);
  }), 'The component shortcut should load the same lighthouse as the site icon');
  await album.waitFor();
  if (!touch) await app('about').waitFor();
  await checkLayout(page);
  await checkScene(0);
  if (touch) {
    assert(await page.locator('.rui-shortcut[data-app=guide]').evaluate(el => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
    }), 'Initial album must not cover the guide shortcut');
  }

  const next = button(album, /^下一张$/);
  if (touch) await next.tap();
  else {
    await next.press('Enter');
    await page.keyboard.press('ArrowLeft');
    await checkScene(0);
    await page.keyboard.press('ArrowRight');
  }
  await checkScene(1);
  const active = () => title.evaluate(el => getComputedStyle(el).background);
  const foreground = await active();
  await press(task(/关于我/));
  await app('about').waitFor();
  if (touch) assert(!await album.isVisible(), 'Only the active window should show on mobile');
  else assert.notEqual(await active(), foreground, 'Album should lose focus');
  await press(task(/夏日相册/));
  await album.waitFor();
  assert.equal(await active(), foreground);
  await checkLongTitle(title);

  await press(button(title, /最小化/));
  assert(!await album.isVisible());
  await press(task(/夏日相册/));
  await checkScene(1);
  await press(button(title, /关闭/));
  assert(!await task(/夏日相册/).isVisible());
  await press(button(page, /开始/).first());
  await press(page.getByText('夏日相册', { exact: true }).filter({ visible: true }).last());
  await checkScene(1);
  assert.equal(await album.count(), 1);

  // Reveal the desktop even when a maximized narrow-screen app covers its shortcuts.
  await press(button(title, /最小化/));
  if (await app('about').isVisible()) await press(button(app('about').locator('.rui-titlebar'), /最小化/));
  await press(button(page, /组件示例/).first());
  const guide = app('guide');
  await guide.waitFor();
  const tab = name => press(guide.getByRole('button', {name, exact:true}));
  await tab('按钮');
  await tab('确定');
  assert(await button(guide, /已确认/).isVisible());
  assert(await button(guide, /应用/).isDisabled());
  await tab('输入框');
  const input = guide.locator('input');
  await input.fill('hello@example.org');
  await tab('保存');
  assert(await button(guide, /已保存/).isVisible());
  await tab('表单');
  const auto = guide.getByRole('checkbox', {name:'自动放映'});
  await press(auto);
  assert(!await auto.isChecked());
  await guide.getByRole('combobox').selectOption('5');
  await press(guide.getByRole('radio', {name:'倒序播放'}));
  assert(await guide.getByRole('radio', {name:'倒序播放'}).isChecked());
  assert.match(await guide.locator('textarea').inputValue(), /class="rui-group"/);
  const settings = guide.getByRole('link', {name:/相册设置/});
  assert.equal(await settings.evaluate(a => a.href), new URL('../skills/bevelbay/assets/examples/preferences.html?lang=zh-CN', entry).href);
  assert(await guide.locator('.rui-guide').evaluate(root => {
    const pane = root.querySelector('.rui-guide-pane');
    return pane.scrollWidth <= pane.clientWidth + 1 && pane.scrollHeight <= pane.clientHeight + 1 &&
      [...root.querySelectorAll('label')].every(label => label.scrollWidth <= label.clientWidth + 1);
  }), 'Form controls, code and copy action must fit together');
  await tab('列表');
  const list = guide.getByRole('listbox');
  await press(list.getByRole('option').last());
  assert.equal(await list.getByRole('option', {selected:true}).getAttribute('data-id'), 'han');
  assert(await guide.locator('.rui-guide-pane').evaluate(pane =>
    pane.scrollWidth <= pane.clientWidth + 1 && pane.scrollHeight <= pane.clientHeight + 1));
  assert.match(await guide.locator('textarea').inputValue(), /BevelBay\.createList/);
  await tab('窗口');
  await tab('列表');
  assert.equal(await list.getByRole('option', {selected:true}).getAttribute('data-id'), 'han');
  await checkLayout(page);
  await tab('图标');
  assert(await guide.locator('.rui-guide').evaluate(root => {
    const code = root.querySelector('textarea').getBoundingClientRect();
    const copy = root.querySelector('.rui-guide-actions button').getBoundingClientRect();
    return [...root.querySelectorAll('.rui-sample button')].every(el =>
      el.getBoundingClientRect().bottom <= code.top + 1) &&
      copy.bottom <= root.getBoundingClientRect().bottom + 1;
  }), 'Icon buttons, code and copy action must not overlap or require scrolling');
  await tab('随笔');
  const code = guide.locator('textarea');
  assert.match(await code.inputValue(), /'notes'/);
  await tab('复制代码');
  if (touch) {
    assert.match(await guide.locator('output').innerText(), /手动复制/);
    assert(await code.evaluate(el => el.selectionStart === 0 && el.selectionEnd === el.value.length));
  } else assert.equal(await page.evaluate(() => window.copied), await code.inputValue());
  await tab('窗口');
  await checkLayout(page);
  await tab('打开夏日相册');
  await checkScene(1);
  if (touch && engine === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    const photo = await album.locator('.rui-album-picture').boundingBox();
    // Give the gesture a 240 ms timeline. Sending a whole flick in one frame can
    // suppress the next emulated tap even on a plain page with no gesture handler.
    const start = Date.now() / 1000 - 0.24;
    const swipe = (type, seconds, x) => cdp.send('Input.dispatchTouchEvent', {
      type, timestamp: start + seconds,
      touchPoints: x ? [{x:photo.x + x, y:photo.y + photo.height / 2}] : []
    });
    await swipe('touchStart', 0, 200);
    await swipe('touchMove', 0.06, 140);
    await swipe('touchMove', 0.12, 60);
    await swipe('touchEnd', 0.24);
    await checkScene(2);
  }
  await press(album.locator('.rui-album-tools [aria-controls]'));
  await press(album.locator('[data-scene="0"]'));
  await checkScene(0);
  await press(album.locator('.rui-album-tools [data-play]'));
  await page.clock.fastForward(3100);
  await checkScene(1);
  await press(button(title, /最小化/));
  await page.clock.fastForward(6400);
  await press(task(/夏日相册/));
  await checkScene(1);
  await page.clock.fastForward(3100);
  await checkScene(2);
  await page.keyboard.press('Escape');
  await page.clock.fastForward(3100);
  await checkScene(2);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS F03', width, height, touch ? 'touch' : 'mouse + keyboard');
}

(async () => {
  const browser = await launch();
  try {
    console.log(engine, browser.version());
    await run(browser, 1280, 800);
    await run(browser, 768, 1024);
    await run(browser, 360, 740, true);
    await run(browser, 320, 568, true);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
