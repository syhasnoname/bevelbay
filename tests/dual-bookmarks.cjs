// node tests/dual-bookmarks.cjs [path to the extracted Skill]
const assert = require('node:assert/strict');
const {resolve, join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine, launch, viewport} = require('./browser.cjs');

const assets = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'), 'assets');
const url = name => pathToFileURL(join(assets, name)).href;
const scripts = ['themes/teal98/icons.js', 'locales/language.js', 'components/list.js',
  'components/confirm.js', 'examples/bookmarks.js'].map(url);
const sheets = xp => ['theme', 'tools', 'collections'].map(part =>
  url('themes/' + (xp ? 'cobaltxp' : 'teal98') + '/' + part + '.css'))
  .concat(url('examples/bookmarks' + (xp ? '-xp' : '') + '.css'));
const all = ['press', 'latin', 'han', 'journal', 'sounds'];
const fonts = ['latin', 'han'];
const address = {latin:'https://type.example/latin', han:'https://type.example/han'};

async function checkLayout(page, touch) {
  assert.deepEqual(await page.evaluate(touch => [...document.querySelectorAll(
    'html,main,header,h1,section,.rui-action-row,input,button,footer,#list,dialog[open]'
  )].filter(el => el.getClientRects().length && (el.scrollWidth > el.clientWidth + 1 ||
    (touch && el.matches('input, button') && Math.min(el.offsetWidth,el.offsetHeight) < 44)))
    .map(el => el.id || el.tagName), touch), []);
}

async function checkSearch(page, touch) {
  const query = page.locator('#query');
  const panel = page.locator('main.bookmarks');
  const original = page.viewportSize();
  await page.evaluate(() => document.fonts.ready);
  const locale = await page.locator('html').getAttribute('lang');
  const boundary = Array.from({length: 14}, (_, i) => 556 + i);
  let previousWidth = 0;
  await query.fill('fonts');
  for (const width of [320, 480, 481, ...boundary, 600, 700, 720, 1280]) {
    await page.setViewportSize({width, height:640});
    assert(await query.evaluate(n => n === document.activeElement && n.value === 'fonts'),
      'Search lost focus or text on resize to ' + width);
    const start = await query.boundingBox();
    const box = await panel.boundingBox();
    assert(box.width >= previousWidth, 'Panel got narrower on resize to ' + width);
    previousWidth = box.width;
    const stacked = await panel.evaluate(el =>
      el.querySelector('.details').offsetTop > el.querySelector('#list').offsetTop);
    assert.equal(stacked, width <= 568, 'Unexpected pane layout at ' + width);
    if (!stacked) assert(Math.abs(box.y + box.height / 2 - 320) < 1, 'Panel lost vertical centering');
    for (const lang of [locale, locale === 'en' ? 'zh-CN' : 'en']) {
      const context = [width, lang, touch ? 'touch' : 'mouse'].join(' ');
      assert.equal(await page.locator('html').getAttribute('lang'), lang);
      assert.equal(await page.locator('#list [aria-selected=true]').getAttribute('data-id'), 'latin');
      assert.equal((await query.boundingBox()).y, start.y, 'Search moved after language change at ' + context);
      await query.fill('no-match-444');
      assert(await page.locator('.details').isHidden());
      assert.equal((await query.boundingBox()).y, start.y, 'Search moved on empty results at ' + context);
      if (stacked) assert((await panel.boundingBox()).height < box.height, 'Hidden details still occupy space');
      await query.fill('fonts');
      assert.equal((await query.boundingBox()).y, start.y, 'Search moved restoring results at ' + context);
      assert(await query.evaluate(n => n === document.activeElement));
      // Toggle in place so that the check also catches unintended focus changes.
      await page.locator('#language').evaluate(button => button.click());
      assert(await query.evaluate(n => n === document.activeElement));
    }
    assert.deepEqual(await query.boundingBox(), start);
    const font = await query.evaluate(n => [getComputedStyle(n).fontSize, getComputedStyle(n).lineHeight]);
    assert.deepEqual(font, touch || width <= 480 ? ['16px','22px'] : ['13px','18px']);
  }
  await query.fill('');
  await page.setViewportSize(original);
}

// The original entry must also survive accidental inclusion of the XP sheets.
async function extraStyles(page) {
  const snapshot = () => page.evaluate(() => [...document.querySelectorAll('body,main *,dialog,dialog *')].map(n => {
    const {x,y,width,height} = n.getBoundingClientRect();
    const c = getComputedStyle(n);
    return [x,y,width,height,c.color,c.background,c.font,c.padding,c.border,c.display,c.boxShadow];
  }));
  const old = await snapshot();
  for (const href of sheets(true)) await page.addStyleTag({url:href});
  assert.deepEqual(await snapshot(), old);
}

async function run(browser, xp, lang, w, h, touch, forced = false) {
  const page = await browser.newPage({...viewport(w,h,touch), locale: lang === 'en' ? 'zh-CN' : 'en',
    forcedColors: forced ? 'active' : 'none'});
  const theme = xp ? 'CobaltXP' : 'Teal98';
  const entry = url('examples/bookmarks' + (xp ? '-xp' : '') + '.html') + '?lang=' + lang;
  const errors = [];
  const allowed = new Set([entry, ...scripts, ...sheets(xp)]);
  page.setDefaultTimeout(4500);
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', r => errors.push(r.url()));
  page.on('request', r => { if (!allowed.has(r.url())) errors.push(r.url()); });
  const query = page.locator('#query');
  const list = page.locator('#list');
  const dialog = page.locator('.bookmarks + dialog.rui-confirm');
  const remove = page.locator('#remove');
  const language = page.locator('#language');
  const current = list.getByRole('option', {selected:true});
  const transcript = [];
  const key = k => page.keyboard.press(k);
  const activate = button => touch ? button.tap() : button.press('Enter');
  const focus = id => page.waitForFunction(id => (document.activeElement.id || document.activeElement.value) === id, id);

  async function state(ids, total, selected, locale = lang) {
    const snapshot = await page.evaluate(() => {
      const get = id => document.getElementById(id);
      const list = get('list');
      const chosen = list.querySelector('[aria-selected=true]');
      return {
        ids: [...list.querySelectorAll('[role=option]')].map(n => n.dataset.id),
        selected: chosen?.dataset.id || null, active: chosen ? chosen.id === list.getAttribute('aria-activedescendant')
          : !list.hasAttribute('aria-activedescendant'),
        title: get('title').textContent, url: get('url').textContent, note: get('note').textContent,
        lang: document.documentElement.lang, count: get('count').textContent, query: get('query').value,
        empty: list.querySelector('[role=status]')?.textContent
      };
    });
    assert.deepEqual(snapshot.ids, ids);
    assert.equal(snapshot.selected, selected);
    assert(snapshot.active);
    assert.equal(snapshot.lang, locale);
    assert.equal(snapshot.count, locale === 'en' ? ids.length + ' of ' + total + ' shown' :
      '显示 ' + ids.length + ' 条，共 ' + total + ' 条');
    assert.equal(await page.title(), (locale === 'en' ? 'Bookmark Manager' : '书签管理器') + ' · ' + theme);
    assert.equal(await remove.isDisabled(), !selected);
    assert.equal(await remove.isVisible(), !!selected);
    if (selected) {
      assert.equal(await current.count(), 1);
      assert.equal(await current.locator('.rui-option-label').innerText(), snapshot.title);
      assert.equal(await current.locator('.rui-option-description').innerText(), snapshot.url);
      assert(snapshot.note);
      if (fonts.includes(selected)) {
        assert.equal(snapshot.url, address[selected]);
        assert.match(snapshot.note, selected === 'han' ? /Chinese|中文/ : /Latin|英文/);
      }
      assert(await current.evaluate(n => {
        const box = n.parentNode.getBoundingClientRect(), row = n.getBoundingClientRect();
        return row.top >= box.top-1 && row.bottom <= box.bottom+1;
      }));
    } else {
      assert(snapshot.empty && !snapshot.url && !snapshot.note && !snapshot.title);
      assert(await page.locator('#info').isHidden());
    }
    transcript.push(snapshot);
    return snapshot;
  }

  async function opened(id) {
    await dialog.waitFor();
    await focus('cancel');
    assert(await dialog.evaluate(n => n.matches(':modal')));
    assert.equal(await dialog.locator('#target').innerText(), address[id] || await page.locator('#url').innerText());
    assert((await dialog.locator('#question').innerText()).includes(await page.locator('#title').innerText()));
    await checkLayout(page, touch);
  }

  async function accept(id, nextFocus) {
    if (touch) await dialog.locator('[value=confirm]').tap();
    else {
      await key('Shift+Tab');
      await focus('confirm');
      await page.keyboard.down('Enter');
    }
    await list.locator('[data-id="' + id + '"]').waitFor({state:'detached'});
    await focus(nextFocus);
    if (!touch) {
      await page.keyboard.down('Enter');
      await page.keyboard.up('Enter');
      await focus(nextFocus);
    }
    assert(!await dialog.isVisible());
  }

  try {
    await page.goto(entry);
    assert.deepEqual(await page.evaluate(() => [...document.styleSheets].map(s => s.href)), sheets(xp));
    assert.deepEqual(await page.evaluate(() => [...document.scripts].map(s => s.src)), scripts);
    await state(all, 5, 'press');
    await checkLayout(page, touch);
    if (xp && !forced && h >= 640) await checkSearch(page, touch);
    if (!touch) {
      await list.press('End');
      await state(all, 5, 'sounds');
      await key('Home');
      await state(all, 5, 'press');
    }
    await query.fill('fonts');
    assert.deepEqual(await list.locator('.rui-option-label').allTextContents(),
      Array(2).fill(lang === 'en' ? 'Pixel Fonts' : '像素字体'));
    if (touch) await list.locator('[data-id=han]').tap();
    else {
      await query.evaluate(node => {
        for (const key of ['Escape','Enter','ArrowDown']) {
          node.dispatchEvent(new KeyboardEvent('keydown', {key, keyCode:229, bubbles:true}));
        }
      });
      await focus('query');
      assert.equal(await query.inputValue(), 'fonts');
      await key('Enter');
      await focus('list');
      await key('ArrowDown');
    }
    await state(fonts, 5, 'han');
    const other = lang === 'en' ? 'zh-CN' : 'en';
    for (const locale of [other, lang]) {
      await activate(language);
      assert.equal((await state(fonts, 5, 'han', locale)).query, 'fonts');
    }
    if (!touch) {
      await key('Tab');
      await key('Tab');
      await key('Tab');
      await focus('list');
      await list.evaluate(node => {
        for (const args of [{keyCode:229},{repeat:true},{isComposing:true},{ctrlKey:true},{shiftKey:true},{}]) {
          const e = new KeyboardEvent('keydown', {key:'Delete', bubbles:true, cancelable:true, ...args});
          if (!Object.keys(args).length) e.preventDefault();
          node.dispatchEvent(e);
        }
        node.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowUp', keyCode:229, bubbles:true, cancelable:true}));
      });
      assert(!await dialog.isVisible());
      await page.keyboard.down('Delete');
      await page.keyboard.down('Delete');
      await page.keyboard.up('Delete');
      await opened('han');
      await key('Escape');
      await focus('list');
      await state(fonts, 5, 'han');
      await key('Tab');
      await focus('remove');
      await page.keyboard.down('Enter');
      await page.keyboard.down('Enter');
      await page.keyboard.up('Enter');
    } else await remove.tap();
    await opened('han');
    await activate(dialog.locator('[value=cancel]'));
    await focus('remove');
    await state(fonts, 5, 'han');
    if (touch) await remove.tap();
    else {
      // A cancel may still be queued when the same button opens the next dialog.
      await page.evaluate(() => {
        const button = document.getElementById('remove');
        button.click();
        document.querySelector('.rui-confirm').close('cancel');
        button.click();
      });
      await opened('han');
      await dialog.evaluate(d => {
        const closed = new Promise(resolve => d.addEventListener('close', () => resolve(), {once:true}));
        d.close('cancel');
        document.getElementById('query').focus();
        return closed;
      });
      await focus('query');
      await list.press('Delete');
    }
    await opened('han');
    // A later selection change must not change the pending operation's ID.
    if (!touch) await list.evaluate(n => BevelBay.createList(n).select('latin'));
    await accept('han', 'list');
    assert.equal((await state(['latin'], 4, 'latin')).query, 'fonts');
    await activate(language);
    await state(['latin'], 4, 'latin', other);
    await activate(language);
    if (touch) await remove.tap();
    else await list.press('Delete');
    await opened('latin');
    await accept('latin', 'query');
    const noMatch = await state([], 3, null);
    assert.equal(noMatch.query, 'fonts');
    await activate(page.locator('#clear'));
    await focus('query');
    const remaining = ['press', 'journal', 'sounds'];
    await state(remaining, 3, 'press');
    await query.fill(lang === 'en' ? '声音' : 'recordings');
    await state(['sounds'], 3, 'sounds');
    await key('Escape');
    await state(remaining, 3, 'sounds');
    if (lang === 'en') {
      await list.press('Home');
      while (remaining.length) {
        const id = remaining.shift();
        if (touch) await remove.tap();
        else await key('Delete');
        await opened(id);
        await accept(id, remaining.length ? 'list' : 'query');
        await state(remaining, remaining.length, remaining[0] || null);
      }
      assert.notEqual(transcript.at(-1).empty, noMatch.empty);
    }
    await activate(page.locator('#reset'));
    await focus('list');
    await state(all, 5, 'press');
    assert(await page.locator('#reset').isDisabled());
    if (!touch) {
      // An intentional focus move after native close must survive an accepted action too.
      await key('Delete');
      await opened('press');
      await dialog.evaluate(d => {
        d.close('confirm');
        document.getElementById('language').focus();
      });
      await list.locator('[data-id=press]').waitFor({state:'detached'});
      await focus('language');
    }
    if (!xp && lang === 'en' && !forced) {
      for (const sheet of sheets(true)) allowed.add(sheet);
      await extraStyles(page);
    }
    assert.deepEqual(errors, []);
    return transcript;
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    const cases = [[1280,800,false], [320,640,true], [320,240,false]];
    if (engine === 'chromium') cases.push([320,640,false,true]);
    for (const lang of ['en','zh-CN']) for (const args of cases) {
      const teal = await run(browser, false, lang, ...args);
      const cobalt = await run(browser, true, lang, ...args);
      assert.deepEqual(cobalt, teal);
      console.log('PASS', engine, lang, args[0], args[1], args[2] ? 'touch' : 'keyboard',
        args[3] ? 'forced colors' : 'normal', teal.length, 'matched states');
    }
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
