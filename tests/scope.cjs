// node tests/scope.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {engine, launch, viewport} = require('./browser.cjs');

const root = process.argv[2] || join(__dirname, '../skills/bevelbay');
const read = file => readFileSync(join(root, file), 'utf8');
const theme = read('assets/themes/teal98/theme.css');
function snippets(lang) {
  const guide = read('references/controls' + (lang === 'en' ? '' : '.zh-CN') + '.md');
  const js = guide.match(/```js\r?\n([\s\S]*?)```/)?.[1];
  const [css, inline] = Array.from(guide.matchAll(/```css\r?\n([\s\S]*?)```/g), match => match[1]);
  assert(js && css && inline, 'Missing control examples in ' + lang);
  return {js, css, inline};
}

const style = button => button.evaluate(el => {
  const s = getComputedStyle(el);
  const {x, y, width, height} = el.getBoundingClientRect();
  return {classes: el.className, bg: s.backgroundColor, color: s.color, shadow: s.boxShadow,
    border: s.border, outline: s.outlineStyle, bounds: [x, y, width, height]};
});

async function run(browser, lang, touch, layout) {
  const {js, css, inline} = snippets(lang);
  const page = await browser.newPage(viewport(touch ? 320 : 960, 640, touch));
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', req => errors.push(req.url()));
  const label = lang === 'en' ? 'Favorite' : '收藏';
  const photo = (id, themed = false) =>
    `<button class="favorite local${themed ? ' rui-btn' : ''}" data-photo="${id}" aria-pressed="false">${label}</button>`;
  try {
    await page.setContent(`<!doctype html><html lang="${lang}"><meta name="viewport" content="width=device-width,initial-scale=1">
      <style>${theme}
        #main { --rui-face: rgb(185, 218, 225); --rui-light: rgb(220, 241, 248); }
        #other { --rui-face: ivory; --rui-text: maroon; }
        ${layout === 'flex' ? '.gallery { display: flex; gap: 4px; }' : ''}
        .gallery .local { box-sizing: border-box; width: 96px; min-height: 44px; }
        .gallery .favorite:hover { background-color: gold; }
      </style>
      <div id="main" class="gallery rui98">${photo('a')}${photo('b')}${photo('c', true)}</div>
      <div id="other" class="gallery rui98">${photo('a', true)}</div>`);
    const buttons = page.locator('button');
    const target = buttons.first();
    if (!touch) await target.hover();
    const before = await style(target);
    if (!touch) assert.equal(before.bg, 'rgb(255, 215, 0)', 'Missing host hover conflict');
    const neighbors = async () => {
      const states = [];
      for (const i of [1, 2, 3]) {
        const button = buttons.nth(i);
        if (!touch) await button.hover();
        states.push(await style(button));
      }
      return states;
    };
    const original = await neighbors();
    const bounds = () => buttons.evaluateAll(nodes => nodes.map(el => {
      const {x, y, width, height} = el.getBoundingClientRect();
      return [x, y, width, height];
    }));
    const baseline = await bounds();
    await page.addScriptTag({content: js});
    await page.addStyleTag({content: css});
    await page.evaluate(() => {
      const base = Array.from(document.querySelectorAll('button'), el => [el, [...el.classList]]);
      window.render = target => {
        for (const [el, names] of base) {
          el.className = favoriteClasses(names, el.parentNode.id, el.dataset.photo, target);
        }
      };
      window.clicks = [];
      document.addEventListener('click', ({target: el}) => {
        if (!el.matches('button')) return;
        clicks.push(el.dataset.photo);
        el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true'));
      });
      render({viewId: 'main', photoId: 'a'});
    });
    // The original hover example leaves inline alignment to the host. Measure before correcting it.
    if (layout === 'inline') {
      const shift = (await style(target)).bounds[1] - before.bounds[1];
      if (shift) console.log(engine, lang, 'inline shift before correction (px)', shift);
      await page.addStyleTag({content: inline});
    }
    const checkBounds = async () => assert.deepEqual(await bounds(), baseline, 'Button moved or resized');
    const checkNeighbors = async () => assert.deepEqual(await neighbors(), original, 'Neighbor changed');
    await checkNeighbors();
    assert.equal(await page.locator('.gallery-accent').count(), 1);
    await checkBounds();
    assert.equal(await target.getAttribute('class'), 'favorite local rui-btn gallery-accent');
    if (!touch) {
      await page.keyboard.press('Tab');
      assert(await target.evaluate(el => el.matches(':focus-visible')));
      assert.notEqual((await style(target)).outline, 'none');
      await target.hover();
    }
    const normal = await style(target);
    assert.equal(normal.bg, 'rgb(185, 218, 225)');
    if (touch) await target.tap();
    else await page.keyboard.press('Space');
    const selected = await style(target);
    assert.equal(selected.bg, 'rgb(220, 241, 248)');
    assert.notEqual(selected.shadow, normal.shadow);
    await checkBounds();
    await target.evaluate(el => { el.disabled = true; el.click(); });
    const disabled = await style(target);
    assert.equal(disabled.bg, selected.bg);
    assert.notEqual(disabled.color, selected.color);
    for (const i of [1, 2, 3]) {
      const button = buttons.nth(i);
      if (touch) await button.tap();
      else await button.click();
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      if (!touch) assert.equal((await style(button)).bg, before.bg, 'Selected neighbor lost its hover');
    }
    assert.deepEqual(await page.evaluate(() => clicks), ['a', 'b', 'c', 'a']);
    await checkBounds();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    if (!touch && engine === 'chromium') {
      // The same comparison must catch an override widened to every themed button.
      await buttons.evaluateAll(nodes => nodes.forEach(el => el.setAttribute('aria-pressed', 'false')));
      await checkNeighbors();
      const wide = await page.addStyleTag({content: css.replaceAll('.gallery-accent', '')});
      await assert.rejects(checkNeighbors, /Neighbor changed/);
      await wide.evaluate(el => el.remove());
      await page.emulateMedia({forcedColors: 'active'});
      await target.evaluate(el => { el.disabled = false; el.setAttribute('aria-pressed', 'true'); });
      await buttons.nth(1).focus();
      await page.keyboard.press('Shift+Tab');
      assert(await target.evaluate(el => el.matches(':focus-visible')));
      assert.match((await style(target)).border, /dashed/);
      assert.notEqual((await style(target)).outline, 'none');
      await page.emulateMedia({forcedColors: 'none'});
    }
    await page.evaluate(() => render({viewId: 'other', photoId: 'a'}));
    assert.equal(await target.getAttribute('class'), before.classes);
    assert.equal(await page.locator('#other .rui-btn.gallery-accent').count(), 1);
    await checkBounds();
    await page.evaluate(() => render(null));
    assert.equal(await buttons.last().getAttribute('class'), original[2].classes);
    assert.deepEqual(errors, []);
    console.log('PASS', engine, 'scope', layout, lang, touch ? '320 touch' : '960 keyboard');
  } finally { await page.close(); }
}

(async () => {
  assert.deepEqual(snippets('en'), snippets('zh-CN'));
  const browser = await launch();
  try {
    for (const layout of ['inline', 'flex']) for (const lang of ['en', 'zh-CN']) {
      for (const touch of [false, true]) await run(browser, lang, touch, layout);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
