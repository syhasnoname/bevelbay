// node tests/tools.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {engine, launch, viewport} = require('./browser.cjs');

const root = process.argv[2] || path.join(__dirname, '../skills/bevelbay');
const css = name => readFileSync(path.join(root, 'assets/themes/teal98', name), 'utf8');
const word = 'ABCDEFGHIJ'.repeat(8);
const chinese = '等待处理的文件'.repeat(8);
const icon = '<svg width="20" height="20" aria-hidden="true"></svg>';
const fixture = `<!doctype html><html lang="en">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body { margin: 0; }
  form, section { width: min(320px, 100%); }
  #find { flex: 1 1 100px; }
  #second { --rui-title-bg: linear-gradient(90deg, navy, purple); }
</style>
<form class="rui98" id="first">
  <header class="rui-tool-title">
    <h1>${icon}<span>${word}</span></h1>
    <button type="button" class="rui-btn" id="language">中</button>
  </header>
  <div class="rui-action-row" role="search">
    <label for="find">Find</label><input id="find" name="term" class="rui-field" type="search">
    <button type="button" class="rui-btn" disabled>Unavailable</button>
    <button type="button" class="rui-btn" hidden>Hidden</button>
    <button class="rui-btn" id="send">${word}</button>
  </div>
  <footer class="rui-statusbar">
    <output class="rui-status-cell">${word}</output>
    <span id="plain">Ready</span>
    <button class="rui-btn" type="reset" id="reset">Reset</button>
  </footer>
  <dialog class="rui-confirm">Host</dialog>
</form>
<section class="rui98" id="second" lang="zh-CN">
  <h1 class="rui-tool-title">${icon}${chinese}</h1>
  <div class="rui-action-row"><button class="rui-btn" aria-pressed="true" id="sort">${chinese}</button></div>
  <footer class="rui-statusbar"><span class="rui-status-cell">${chinese}</span></footer>
</section>
<aside>
  <header class="rui-tool-title"><h1>Host</h1></header>
  <div class="rui-action-row"><button class="rui-btn">Host</button></div>
  <footer class="rui-statusbar"><output class="rui-status-cell">Host</output></footer>
</aside>
<article class="rui98">
  <header><h1>Host</h1></header><div><input class="rui-field"></div>
  <footer><output>Host</output><button class="rui-btn">Host</button></footer>
</article></html>`;

const hostStyles = page => page.locator('aside *, article *').evaluateAll(nodes => nodes.map(el => {
  const s = getComputedStyle(el);
  return [s.display, s.font, s.background, s.color, s.boxShadow, s.padding, s.margin, s.border, s.gap];
}));

async function checkLayout(page) {
  const problems = await page.evaluate(() => {
    const problems = [];
    const touch = matchMedia('(pointer: coarse), (max-width: 480px)').matches;
    for (const root of document.querySelectorAll('form,section')) {
      if (root.offsetWidth !== 320) problems.push('Incorrect host width: ' + root.id);
      for (const el of root.querySelectorAll('*:not([hidden], dialog, svg)')) {
        const {width, height} = el.getBoundingClientRect();
        if (!width || !height || el.scrollWidth > el.clientWidth + 1 ||
            el.scrollHeight > el.clientHeight + 1 ||
            (touch && el.matches('button,input') && Math.min(width, height) < 44)) {
          problems.push([root.id, el.id || el.className || el.tagName, width, height, el.scrollWidth, el.scrollHeight]);
        }
      }
    }
    for (const svg of document.querySelectorAll('h1 svg')) {
      if (svg.getBoundingClientRect().width !== 20) problems.push('Squashed icon');
    }
    return problems;
  });
  assert.deepEqual(problems, [], 'Clipped content or small touch targets');
}

async function checkStyles(page) {
  const titles = () => page.locator('.rui98 .rui-tool-title').evaluateAll(nodes =>
    nodes.map(el => getComputedStyle(el).backgroundImage));
  const active = await titles();
  for (const bg of active) assert.match(bg, /gradient/);
  assert.notEqual(active[0], active[1], 'The second host supplies its own title gradient');
  await page.locator('dialog').evaluate(el => el.showModal());
  assert.deepEqual(await titles(), active, 'Layout CSS must not listen to dialogs');
  await page.locator('dialog').evaluate(el => el.close());

  const shadows = await page.evaluate(() => {
    const shadow = selector => getComputedStyle(document.querySelector(selector)).boxShadow;
    return ['.rui98 .rui-status-cell', '#plain', '#reset', '#sort', 'article button'].map(shadow);
  });
  const [cell, plain, reset, pressed, raised] = shadows;
  assert.match(cell, /inset/);
  assert.equal(plain, 'none');
  assert.equal(reset, raised, 'The status button must keep the theme bevel');
  assert.notEqual(pressed, raised, 'Pressed action lost its inset bevel');

  const visible = await page.evaluate(() => {
    const failures = [];
    for (const el of document.querySelectorAll('form > :not(dialog), section > *, header > h1, .rui-status-cell')) {
      el.hidden = true;
      if (el.getClientRects().length) failures.push(el.className || el.tagName);
      el.hidden = false;
    }
    return failures;
  });
  assert.deepEqual(visible, [], 'Layout CSS overrides hidden');
  assert(await page.locator('button[hidden]').isHidden());
}

async function longLabels(page) {
  // Appending a second text node exposed a separate WebKit overflow in the title span.
  await page.locator('#first h1 span').evaluate((el, suffix) => el.append(suffix), word);
  await checkLayout(page);
  // An unbroken action label used to reduce the adjacent h1 to zero width.
  await page.locator('#language').evaluate((el, label) => { el.textContent = label; }, word);
  const heading = await page.locator('#first h1').boundingBox();
  const label = await page.locator('#first h1 span').boundingBox();
  const action = await page.locator('#language').boundingBox();
  assert(heading.width > 0 && label.width > 0 && action.width > 0, 'Collapsed title or action');
  assert(heading.x + heading.width <= action.x + 1 || heading.y + heading.height <= action.y + 1,
    'The title and its action overlap');
  await checkLayout(page);
  // Adjacent text nodes inside a flex button can overflow even when a single label wraps.
  await page.locator('#send').evaluate(el => {
    el.textContent = 'Send';
    el.append('LongTitle'.repeat(10));
  });
  await checkLayout(page);
}

async function keyboard(page) {
  const key = name => page.keyboard.press(name);
  async function tab(id, reverse = false) {
    await key(reverse ? 'Shift+Tab' : 'Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), id);
    assert(await page.locator('#' + id).evaluate(el =>
      el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'), id + ' has no focus ring');
  }
  await tab('language');
  await tab('find');
  await page.keyboard.insertText('alpha');
  await tab('send');
  await key('Enter');
  assert.equal(await page.locator('form').getAttribute('data-term'), 'alpha');
  await tab('reset');
  await key('Space');
  assert.equal(await page.locator('#find').inputValue(), '');
  await tab('sort');
  await tab('reset', true);
}

async function run(browser, width, touch) {
  const page = await browser.newPage(viewport(width, width === 320 ? 568 : 800, touch));
  const errors = [];
  page.on('request', req => errors.push(req.url()));
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(4000);
  try {
    await page.setContent(fixture);
    await page.locator('form').evaluate(form => {
      form.onsubmit = event => {
        event.preventDefault();
        form.dataset.term = new FormData(form).get('term');
      };
    });
    await page.addStyleTag({content: css('theme.css')});
    const before = await hostStyles(page);
    await page.addStyleTag({content: css('tools.css')});
    assert.deepEqual(await hostStyles(page), before, 'Styles leaked outside the selected controls');
    await checkLayout(page);
    if (touch) {
      await page.locator('#find').fill('alpha');
      await page.locator('#send').tap();
      assert.equal(await page.locator('form').getAttribute('data-term'), 'alpha');
    } else await keyboard(page);
    await checkStyles(page);
    await longLabels(page);
    if (engine === 'chromium' && width === 320) {
      await page.emulateMedia({forcedColors:'active'});
      assert(await page.evaluate(() => matchMedia('(forced-colors: active)').matches));
      const visibleBorders = await page.locator('.rui98 :is(.rui-tool-title,.rui-action-row,.rui-status-cell)')
        .evaluateAll(nodes => nodes.every(el => parseFloat(getComputedStyle(el).borderBottomWidth) > 0));
      assert(visibleBorders, 'Missing forced-color boundaries');
      await checkLayout(page);
    }
    assert.deepEqual(errors, []);
    const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
    console.log('PASS', engine, browser.version(), 'tools', width, touch ? 'touch' : 'keyboard', {coarse});
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    await run(browser, 1280, false);
    await run(browser, 768, true);
    await run(browser, 320, true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
