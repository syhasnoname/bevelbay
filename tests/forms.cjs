// node tests/forms.cjs · browser.cjs 通过 playwright-core 读取 ENGINE、BROWSER_PATH、CHROMIUM_PATH。
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { engine, launch, viewport } = require('./browser.cjs');
const root = process.argv[2] || join(__dirname, '../skills/bevelbay');
const css = name => readFileSync(join(root, 'assets/themes/teal98', name), 'utf8');

const fixture = `<!doctype html><html lang="zh-CN">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body { margin: 8px; font: 16px/1.5 sans-serif; }
  form { max-width: 400px; }
  #album { display: grid; gap: 9px; }
  #album label { display: block; }
  #album select { width: 100%; }
</style>
<form class="rui98">
  <fieldset id="album" class="rui-group">
    <legend>放映选项 · Summer 1998</legend>
    <label><input class="rui-check" id="loop" type="checkbox" name="loop" required>循环播放</label>
    <label><input class="rui-check" id="all" type="checkbox" checked>全部照片</label>
    <label><input class="rui-check" id="locked" type="checkbox" checked disabled name="locked">原始文件</label>
    <label><input class="rui-radio" type="radio" name="mode" id="fit" value="fit" checked>适应窗口</label>
    <label><input class="rui-radio" type="radio" name="mode" id="full" value="full">原始大小</label>
    <label><input class="rui-radio" type="radio" name="mode" id="off" value="off" disabled>不可用</label>
    <label for="scene">起始画面</label>
    <select id="scene" class="rui-select" name="scene" required>
      <option value="">请选择</option>
      <option value="day">海风.bmp</option>
      <option value="night">星夜 · 一个人在海边的夏天，沿海岸线看灯塔和月亮的最后一个夜晚.bmp</option>
    </select>
    <progress class="rui-progress" aria-label="载入相册" max="8" value="4"></progress>
  </fieldset>
  <fieldset class="rui-group" disabled>
    <legend>默认设置</legend>
    <select class="rui-select" id="fixed" name="fixed" size="1"><option>3 秒</option></select>
  </fieldset>
  <button type="submit">保存</button>
</form>
<aside>
  <input type="checkbox" class="rui-check"><input type="radio" class="rui-radio">
  <select class="rui-select"><option>宿主</option></select>
  <progress class="rui-progress" value="0.25"></progress>
  <fieldset class="rui-group"><legend>宿主</legend></fieldset>
</aside>
<div class="rui98" id="plain">
  <input type="checkbox"><input type="radio"><input type="text" class="rui-check">
  <select class="rui-select" multiple><option>多选</option></select>
  <select class="rui-select" size="3"><option>列表</option></select>
  <progress></progress><fieldset><legend>普通分组</legend></fieldset>
</div></html>`;

const unstyled = page => page.evaluate(() => {
  return [...document.querySelectorAll('aside *, #plain *, form button')].map(el => {
    const s = getComputedStyle(el);
    return [s.font, s.color, s.background, s.appearance, s.margin, s.padding,
      s.border, s.borderRadius, s.boxShadow, s.width, s.height];
  });
});

async function setup(page) {
  await page.setContent(fixture);
  await page.addStyleTag({ content: css('theme.css') });
  const before = await unstyled(page);
  await page.addStyleTag({ content: css('forms.css') });
  assert.deepEqual(await unstyled(page), before, '根外、未换肤或类型不符的控件发生变化');
  await page.evaluate(() => {
    document.querySelector('#all').indeterminate = true;
    window.saves = [];
    document.querySelector('form').onsubmit = event => {
      event.preventDefault();
      window.saves.push([...new FormData(event.target)]);
    };
  });
  assert.equal(await page.getByRole('group', { name: '放映选项 · Summer 1998' }).count(), 1);
  assert.equal(await page.getByRole('checkbox', { name: '循环播放' }).count(), 1);
  assert.equal(await page.getByRole('combobox', { name: '起始画面' }).count(), 1);
  assert.ok(await page.locator('#album').evaluate(el => getComputedStyle(el).borderTopStyle === 'groove'));
  for (const id of ['locked', 'off', 'fixed']) {
    const disabled = page.locator('#' + id);
    assert.ok(await disabled.isDisabled());
    assert.equal(await disabled.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(192, 192, 192)');
  }
}

async function visual(page) {
  const check = page.locator('#all');
  const mixed = await check.screenshot();
  await check.evaluate(el => { el.indeterminate = false; });
  const checked = await check.screenshot();
  await check.evaluate(el => { el.checked = false; });
  const empty = await check.screenshot();
  assert.ok(!mixed.equals(checked) && !mixed.equals(empty) && !checked.equals(empty), '半选、选中和空白应可辨认');
  await check.evaluate(el => { el.indeterminate = true; });
  assert.ok(mixed.equals(await check.screenshot()), '半选标记应独立于 checked');
  await check.evaluate(el => { el.checked = true; });
  const radio = page.locator('#fit');
  assert.equal(await radio.evaluate(el => getComputedStyle(el).borderRadius), '50%');
  const dot = await radio.screenshot();
  await radio.evaluate(el => { el.checked = false; });
  assert.ok(!dot.equals(await radio.screenshot()), '单选按钮缺少标记');
  await radio.evaluate(el => { el.checked = true; });
  assert.match(await page.locator('#scene').evaluate(el => getComputedStyle(el).backgroundImage), /gradient/);

  const bar = page.getByRole('progressbar', { name: '载入相册' });
  const shots = new Set();
  for (const value of [0, 4, 8, null]) {
    const position = await bar.evaluate((el, v) => {
      if (v === null) el.removeAttribute('value');
      else el.value = v;
      return el.position;
    }, value);
    assert.equal(position, value === null ? -1 : value / 8);
    shots.add((await bar.screenshot()).toString('base64'));
  }
  assert.equal(shots.size, 4, '进度 0%、50%、100% 和未知总量应可辨认');
}

async function keyboard(page) {
  const key = name => page.keyboard.press(name);
  const ring = selector => page.locator(selector).evaluate(el => {
    const s = getComputedStyle(el);
    return el.matches(':focus-visible') && ['dotted', 'solid'].includes(s.outlineStyle);
  });
  await key('Tab');
  assert.ok(await ring('#loop'), '复选框缺少可见焦点');
  await key('Space');
  assert.ok(await page.locator('#loop').isChecked());
  await key('Tab');
  await key('Space');
  assert.ok(await page.locator('#all').evaluate(el => !el.checked && !el.indeterminate));
  await key('Tab');
  assert.ok(await ring('#fit'), '应跳过禁用复选框，进入单选组');
  await key('ArrowRight');
  assert.ok(await page.locator('#full').isChecked());
  assert.ok(!await page.locator('#fit').isChecked());
  await key('Tab');
  assert.ok(await ring('#scene'), '下拉框缺少可见焦点');
  await page.locator('form').evaluate(form => form.requestSubmit());
  assert.deepEqual(await page.evaluate(() => window.saves), [], '必选项为空时不应提交');
  await page.locator('#scene').selectOption('night');
  await page.locator('form button').click();
  assert.deepEqual(await page.evaluate(() => window.saves), [[['loop', 'on'], ['mode', 'full'], ['scene', 'night']]]);
  await page.locator('form').evaluate(form => form.reset());
  assert.ok(!await page.locator('#loop').isChecked());
  assert.ok(await page.locator('#fit').isChecked());
  assert.equal(await page.locator('#scene').inputValue(), '');
}

async function touch(page) {
  const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  if (coarse) {
    for (const id of ['loop', 'full', 'scene']) {
      const box = await page.locator('#' + id).boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44, id + ' 触摸区不足');
    }
    assert.equal(await page.locator('#loop').evaluate(el => el.clientWidth), 20, '触摸区内部保留 20px 标记');
    const box = await page.locator('#loop').boundingBox();
    await page.touchscreen.tap(box.x + 4, box.y + box.height / 2);
    assert.ok(await page.locator('#loop').isChecked(), '透明边框也应可轻触');
  } else {
    console.log('SKIP', engine, '当前触摸模拟未切换 pointer: coarse，未测热区');
  }
  await page.locator('#full').tap();
  assert.ok(await page.locator('#full').isChecked());
  await page.locator('#all').tap();
  assert.ok(await page.locator('#all').evaluate(el => !el.indeterminate));
  await page.locator('#scene').selectOption('night');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function contrast(page) {
  await page.emulateMedia({ forcedColors: 'active' });
  if (!await page.evaluate(() => matchMedia('(forced-colors: active)').matches)) {
    console.log('SKIP', engine, '当前引擎未启用强制颜色模拟');
    return;
  }
  const custom = await page.locator('#album :is(input, select, progress)').evaluateAll(nodes =>
    nodes.filter(el => {
      const s = getComputedStyle(el);
      return s.appearance === 'none' || s.backgroundImage !== 'none' || s.boxShadow !== 'none';
    }).map(el => el.className));
  assert.deepEqual(custom, [], '强制颜色下应由浏览器绘制');
  await page.locator('#loop').press('Space');
  assert.ok(await page.locator('#loop').isChecked());
}

(async () => {
  const browser = await launch();
  try {
    for (const width of [1280, 768, 360, 320]) {
      const mobile = width <= 360;
      const page = await browser.newPage(viewport(width, 800, mobile));
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('request', req => errors.push(req.url()));
      page.setDefaultTimeout(4000);
      await setup(page);
      if (width === 1280 || width === 360) await visual(page);
      if (mobile) await touch(page);
      else await keyboard(page);
      if (width === 1280) await contrast(page);
      assert.deepEqual(errors, []);
      await page.close();
      console.log('PASS forms', engine, browser.version(), width, mobile ? 'touch' : 'keyboard');
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
