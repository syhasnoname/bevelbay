// Exercise the desktop and album shipped in the extracted Skill.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { engine, launch, viewport } = require('./browser.cjs');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../skills/bevelbay'));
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

async function run(browser, theme, width, height, touch = false) {
  const file = theme === 'CobaltXP' ? 'index-xp.html' : 'index.html';
  const entry = pathToFileURL(path.join(root, 'assets/examples', file)).href;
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
  const checkScene = async i => {
    assert.match(await album.getByRole('status').innerText(), [/海风/, /晚霞/, /星夜/][i]);
    assert(await album.locator('.rui-album-picture canvas').evaluate((canvas, i) =>
      canvas.toDataURL() === window.BevelBay.createAlbumScene(i).toDataURL(), i));
  };
  await page.goto(entry + '?lang=zh-CN');
  assert.deepEqual(errors, []);
  assert.match(await page.title(), new RegExp('BevelBay.*' + theme));
  await album.waitFor();
  if (!touch) await app('about').waitFor();
  await checkLayout(page);
  await checkScene(0);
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
  console.log('PASS starter desktop', theme, width, height, touch ? 'touch' : 'mouse + keyboard');
}

(async () => {
  const browser = await launch();
  try {
    console.log(engine, browser.version());
    for (const theme of ['Teal98', 'CobaltXP']) {
      await run(browser, theme, 1280, 800);
      await run(browser, theme, 768, 1024);
      await run(browser, theme, 360, 740, true);
      await run(browser, theme, 320, 568, true);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
