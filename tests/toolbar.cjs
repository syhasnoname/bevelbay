// node tests/toolbar.cjs [path to an extracted bevelbay Skill]
'use strict';
const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {launch, engine, viewport} = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'), 'assets');
const url = name => pathToFileURL(join(assets, name)).href;

async function run(browser, name, options, test) {
  const page = await browser.newPage(options);
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(request.url()));
  page.on('request', request => { if (!request.url().startsWith('file:')) errors.push(request.url()); });
  try {
    await test(page);
    assert.deepEqual(errors, []);
    console.log('PASS', engine, name);
  } finally { await page.close(); }
}

async function layout(page, compact) {
  return page.locator('#toolbar').evaluate((bar, compact) => {
    const boxes = [];
    const buttons = [...bar.children];
    for (const button of buttons) {
      const rect = button.getBoundingClientRect();
      const text = button.querySelector('span');
      if (rect.top !== buttons[0].getBoundingClientRect().top || rect.width < 44 ||
          rect.height < (compact ? 44 : 32) || button.scrollWidth > button.clientWidth + 1 ||
          text.getBoundingClientRect().height > parseFloat(getComputedStyle(text).lineHeight) + 1) {
        throw Error('Clipped or undersized ' + button.dataset.command);
      }
      boxes.push([rect.x,rect.y,rect.width,rect.height]);
    }
    if (document.documentElement.scrollWidth > innerWidth || bar.scrollWidth > bar.clientWidth + 1) {
      throw Error('Horizontal overflow');
    }
    return boxes;
  }, compact);
}

// Each synthetic signal starts at the same button. The parent must see the
// original event with its cancellation state intact, even on a held Enter.
async function ignoredKeys(button) {
  await button.evaluate(start => {
    const flags = [{isComposing:true}, {keyCode:229}, {altKey:true}, {ctrlKey:true},
      {metaKey:true}, {shiftKey:true}, {handled:true}];
    const inputs = ['ArrowLeft','ArrowRight','Home','End',' ','Enter'].map(key => ({key}));
    inputs.push({key:'Enter',repeat:true});
    for (const init of flags) {
      for (const input of inputs) {
        start.focus();
        const e = new KeyboardEvent('keydown',{bubbles:true,cancelable:true,...input,...init});
        if (init.keyCode && e.keyCode !== init.keyCode) throw Error('Missing legacy key code');
        if (init.isComposing && !e.isComposing) throw Error('Missing composition flag');
        if (init.handled) e.preventDefault();
        let seen;
        document.addEventListener('keydown', event => { seen = event; }, {once:true});
        start.dispatchEvent(e);
        if (seen !== e || e.defaultPrevented !== !!init.handled ||
            document.activeElement !== start || start.tabIndex !== 0) {
          throw Error('Toolbar intercepted ' + JSON.stringify({input,init}));
        }
      }
    }
  });
}

async function demo(page, theme, lang, mode) {
  const xp = theme === 'cobaltxp';
  const touch = mode === 'tap';
  const compact = mode !== 'wide';
  const other = lang === 'en' ? 'zh-CN' : 'en';
  const expected = ['themes/' + theme + '/theme.css', 'themes/' + theme + '/toolbar.css',
    'examples/toolbar-demo.css', 'locales/language.js', 'components/toolbar.js',
    'examples/scenes.js', 'examples/toolbar-demo.js'].map(url);
  await page.goto(url('examples/toolbar' + (xp ? '-xp' : '') + '.html') + '?lang=' + lang);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('link,script')].map(n => n.href || n.src)), expected);
  assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), mode === 'forced');
  assert.equal(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), touch);
  if (mode === 'embedded') await page.addStyleTag({content:'#toolbar-demo {width:320px}'});
  const row = page.getByRole('toolbar');
  assert.equal(await row.count(), 1);
  assert.deepEqual(await row.locator(':scope > button[type=button].rui-btn').evaluateAll(bs =>
    bs.map(b => b.dataset.command)), ['prev','next','favorite']);
  const key = k => page.keyboard.press(k);
  const button = id => row.locator('[data-command=' + id + ']');
  const focus = () => page.evaluate(() => document.activeElement.dataset.command || document.activeElement.id);
  const fav = button('favorite');
  const langButton = page.locator('#language');
  const style = () => fav.evaluate(n => {
    const s = getComputedStyle(n);
    return [s.background,s.boxShadow,s.borderStyle];
  });
  async function check(index, pressed, language = lang) {
    const id = 'P-0' + index;
    const en = language === 'en';
    assert.equal(await page.locator('html').getAttribute('lang'), language);
    assert.equal(await row.getAttribute('aria-label'), en ? 'Photo tools' : '照片工具栏');
    assert.equal(await row.locator('[tabindex="0"]:enabled').count(), 1);
    assert.equal(await page.locator('#photo-id').innerText(), id);
    assert.equal(await page.locator('#position').innerText(), index + ' / 3');
    assert.equal(await page.locator('#filename').innerText(),
      (en ? ['Breeze','Sunset','Stars'] : ['海风','晚霞','星夜'])[index-1] + '.bmp');
    assert(await page.locator('#photo canvas').evaluate((canvas, i) =>
      canvas.toDataURL() === BevelBay.createAlbumScene(i).toDataURL(), index - 1));
    assert.equal(await button('prev').isDisabled(), index === 1);
    assert.equal(await button('next').isDisabled(), index === 3);
    assert.equal(await fav.innerText(), en ? 'Favorite' : '收藏');
    assert.equal(await fav.getAttribute('aria-pressed'), String(pressed));
  }
  await check(2,false);
  const start = await layout(page,compact);
  await row.evaluate(bar => {
    window.clicks = [];
    bar.addEventListener('click', e => clicks.push(e.target.closest('button').dataset.command));
  });
  if (touch) {
    await fav.tap();
    await check(2,true);
    await button('next').tap();
    await check(3,false);
    await langButton.tap();
    await button('prev').tap();
    await check(2,true,other);
    assert.deepEqual(await page.evaluate(() => clicks), ['favorite','next','prev']);
    return;
  }
  for (const [input, dest] of [['Tab','language'],['Tab','prev'],['ArrowLeft','favorite'],
    ['ArrowRight','prev'],['End','favorite'],['Home','prev'],['ArrowRight','next'],
    ['Shift+ArrowLeft','next'],['Shift+Tab','language'],['Tab','next']]) {
    await key(input);
    assert.equal(await focus(), dest, input);
  }
  await ignoredKeys(button('next'));
  await check(2,false);
  await key('End');
  const off = await style();
  await key('Space');
  await check(2,true);
  assert.notDeepEqual(await style(),off);
  assert(await fav.evaluate(b => b.matches(':focus-visible') && getComputedStyle(b).outlineStyle !== 'none'));
  assert.deepEqual(await layout(page,compact),start);
  if (compact) {
    const zoom = await page.addStyleTag({content:'#toolbar-demo .rui-btn{font-size:16.25px;line-height:22.5px}'});
    await layout(page,true);
    await zoom.evaluate(n => n.remove());
  }
  await key('ArrowLeft');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await check(3,false);
  assert.equal(await focus(),'favorite');
  await key('ArrowLeft');
  assert.equal(await focus(),'prev');
  await key('Enter');
  await check(2,true);
  await key('Enter');
  await check(1,false);
  assert.equal(await focus(),'next');
  await key('Enter');
  await check(2,true);
  await key('Shift+Tab');
  await key('Enter');
  assert.equal(await focus(),'language');
  await check(2,true,other);
  await fav.click();
  await check(2,false,other);
  assert.deepEqual(await page.evaluate(() => clicks), ['favorite','next','prev','prev','next','favorite']);
}

// No demo, scene or language helpers. One ordinary group and two independent toolbars.
async function isolated(page) {
  const group = id => `<div id="${id}" aria-label="${id}" role="group" tabindex="-1">
    <button type="button" data-command="prev" tabindex="0">Previous</button>
    <button type="button" data-command="next">Next</button></div>`;
  await page.setContent('<!doctype html>' + group('plain') + group('one') + group('two') +
    '<input id="notes" value="Draft">');
  await page.addScriptTag({path:join(assets,'components/toolbar.js')});
  const key = k => page.keyboard.press(k);
  const active = () => page.evaluate(() => {
    const n = document.activeElement;
    return n.id || n.parentElement.id + '-' + n.dataset.command;
  });
  await page.evaluate(() => {
    const a = document.querySelector('#one');
    const b = document.querySelector('#two');
    window.start = a.cloneNode(true);
    window.calls = [];
    const onCommand = (id, button) => calls.push([button.parentElement.id,id]);
    a.addEventListener('click', () => calls.push('existing'));
    window.first = BevelBay.createToolbar(a); // Keep the existing owner of the click.
    window.second = BevelBay.createToolbar(b,{onCommand});
    if (BevelBay.createToolbar(a,{onCommand}) !== first) throw Error('Duplicate instance');
  });
  for (const id of ['plain-prev','plain-next','one-prev','two-prev']) {
    await key('Tab');
    assert.equal(await active(),id);
  }
  await ignoredKeys(page.locator('#two [data-command=prev]'));
  await key('ArrowRight');
  await key('Space');
  await key('Shift+Tab');
  assert.equal(await active(),'one-prev');
  await key('Enter');
  assert.deepEqual(await page.evaluate(() => calls), [['two','next'],'existing']);
  // Synchronous removal recovers focus. A later refresh must leave the editor alone.
  await page.evaluate(() => {
    const button = document.activeElement;
    window.removed = button;
    window.following = button.nextSibling;
    button.remove();
    first.refresh();
  });
  assert.equal(await active(),'one-next');
  await page.evaluate(() => {
    const field = document.querySelector('#notes');
    field.focus();
    field.setSelectionRange(1,4,'backward');
    document.querySelector('#one button').disabled = true;
    first.refresh();
  });
  assert.equal(await page.locator('#one [tabindex="0"]').count(),0);
  await page.evaluate(() => {
    const row = document.querySelector('#one');
    row.firstElementChild.disabled = false;
    row.insertBefore(removed,following);
    first.refresh();
    first.destroy();
    first.destroy();
    if (!row.isEqualNode(start)) throw Error('Host attributes not restored');
  });
  assert.equal(await active(),'notes');
  assert.deepEqual(await page.locator('#notes').evaluate(n =>
    [n.value,n.selectionStart,n.selectionEnd,n.selectionDirection]),['Draft',1,4,'backward']);
  await page.locator('#one button').first().focus();
  await key('Tab');
  assert.equal(await active(),'one-next');
  await page.evaluate(() => BevelBay.createToolbar(document.querySelector('#one')).focus());
  await ignoredKeys(page.locator('#one [data-command=next]'));
  await key('Enter');
  await page.evaluate(() => second.focus());
  assert.equal(await active(),'two-next');
  assert.deepEqual(await page.evaluate(() => calls), [['two','next'],'existing','existing']);
}

(async () => {
  const browser = await launch();
  try {
    await run(browser,'ordinary group, two roots and remount',viewport(900,540),isolated);
    for (const theme of ['teal98','cobaltxp']) {
      for (const [mode,lang,width] of [['wide','en',1280],['embedded','zh-CN',960],
        ['narrow','en',320],['tap','zh-CN',320],['forced','en',320]]) {
        const options = {...viewport(width,600,mode === 'tap'), locale:lang === 'en' ? 'zh-CN' : 'en',
          forcedColors:mode === 'forced' ? 'active' : 'none'};
        await run(browser,[theme,mode,lang].join(' '),options,page => demo(page,theme,lang,mode));
      }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
