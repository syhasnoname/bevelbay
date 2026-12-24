// node tests/brand.cjs [解压后的 bevelbay 目录]
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { launch, engine } = require('./browser.cjs');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../skills/bevelbay'));
const assets = path.join(root, 'assets');
const entry = pathToFileURL(path.join(assets, 'examples/index.html')).href;
const icons = path.join(assets, 'themes/teal98/icons.js');

async function checkTitle(page) {
  await page.goto(entry + '?lang=zh-CN');
  const title = await page.title();
  assert(title.includes('BevelBay') && title.includes('Teal98'),
    '首页标题应同时包含 BevelBay 和 Teal98，实际为「' + title + '」');
}

async function checkHome(page) {
  await page.goto(entry + '?lang=zh-CN');
  assert(await page.evaluate(() => !!window.BevelBay && window.BevelBay === window.RetroUI),
    'BevelBay 和 RetroUI 应引用同一对象');
  assert(await page.evaluate(() => {
    const root = document.getElementById('desktop');
    return window.RetroUI.createDesktop(root) === window.BevelBay.createDesktop(root);
  }), '同一根节点应复用桌面管理器');

  const call = (api, method, id) => page.evaluate(([api, method, id]) => {
    const desk = window[api].createDesktop(document.getElementById('desktop'));
    desk[method](id);
  }, [api, method, id]);
  const about = page.locator('.rui-window[data-app="about"]');
  const album = page.locator('.rui-window[data-app="album"]');
  await call('RetroUI', 'open', 'about');
  assert(await about.isVisible());
  assert.equal(await page.locator('.rui-window.is-active').getAttribute('data-app'), 'about');
  await call('RetroUI', 'minimize', 'about');
  assert(await about.isHidden());
  await call('BevelBay', 'restore', 'about');
  assert(await about.isVisible());

  await call('BevelBay', 'open', 'album');
  await album.getByRole('button', {name: '下一张', exact: true}).click();
  assert.match(await album.getByRole('status').innerText(), /晚霞/);
  await call('RetroUI', 'close', 'album');
  assert(await album.isHidden());
  assert.equal(await page.locator('.rui-task[data-app="album"]').count(), 0);
  await call('RetroUI', 'open', 'album');
  assert(await album.isVisible());
  assert.match(await album.getByRole('status').innerText(), /晚霞/);
  assert.equal(await page.locator('#desktop .rui-desktop').count(), 1);
  for (const id of ['about', 'album']) {
    for (const selector of ['.rui-window', '.rui-task', '.rui-shortcut']) {
      assert.equal(await page.locator(selector + '[data-app="' + id + '"]').count(), 1, selector + ' ' + id);
    }
  }
}

// 在两个独立空白页中只注入图标脚本。保留加载前的引用，检测整个对象被替换的情况。
async function checkIcons(page, separate) {
  const host = await page.evaluateHandle(separate => {
    window.RetroUI = {previous: 98};
    if (separate) {
      window.RetroUI.icon = '宿主原有图标';
      window.BevelBay = {current: 'host'};
    }
    return {old: window.RetroUI, primary: window.BevelBay || window.RetroUI};
  }, separate);
  await page.addScriptTag({path: icons});
  const state = await page.evaluate(({old, primary}) => ({
    oldPreserved: window.RetroUI === old,
    primaryPreserved: window.BevelBay === primary,
    previous: window.RetroUI.previous,
    shared: window.RetroUI === window.BevelBay,
    hostIcon: old === primary ? null : window.RetroUI.icon,
    current: old === primary ? null : window.BevelBay.current,
    svg: typeof window.BevelBay?.icon === 'function' && window.BevelBay.icon('album', 16) instanceof SVGSVGElement,
  }), host);
  assert.deepEqual(state, {
    oldPreserved: true, primaryPreserved: true, previous: 98, shared: !separate, svg: true,
    hostIcon: separate ? '宿主原有图标' : null, current: separate ? 'host' : null,
  });
}

(async () => {
  const browser = await launch();
  try {
    console.log(engine, browser.version(), root);
    for (const [name, check] of [
      ['首页品牌与主题标题', checkTitle],
      ['桌面新旧 API 与已有应用', checkHome],
      ['图标沿用已有 RetroUI', page => checkIcons(page, false)],
      ['图标保留两个独立宿主对象', page => checkIcons(page, true)],
    ]) {
      const page = await browser.newPage({offline: true, viewport: {width: 1120, height: 760}});
      page.setDefaultTimeout(3000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('requestfailed', req => errors.push(req.url()));
      page.on('request', req => { if (!req.url().startsWith('file:')) errors.push(req.url()); });
      try {
        await check(page);
        assert.deepEqual(errors, []);
        console.log('PASS', name);
      } catch (error) {
        console.error('FAIL', name, error, errors);
        process.exitCode = 1;
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
