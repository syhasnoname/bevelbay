// node tests/bay-album.cjs [path to an extracted bevelbay Skill]
'use strict';
const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {launch, engine, viewport} = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'), 'assets');
const url = name => pathToFileURL(join(assets, name)).href;
const id = n => 'P-0' + n;
const thumb = n => '#strip [data-id="' + id(n) + '"]';
const active = page => page.evaluate(() => {
  const n = document.activeElement;
  return n.id || n.dataset.command || n.dataset.id;
});
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));

async function check(page, current, order = '123', saved = '', notes = {}) {
  const state = await page.evaluate(() => {
    const get = key => document.getElementById(key);
    const rows = [...get('strip').children];
    const buttons = [...get('toolbar').children];
    const shown = node => !!node.getClientRects().length;
    return {
      current:get('photo-id').textContent, file:get('filename').textContent,
      position:get('position').textContent, note:get('note').value,
      scene:get('photo').firstElementChild.toDataURL() ===
        BevelBay.createAlbumScene(Number(get('photo-id').textContent.at(-1))-1).toDataURL(),
      pressed:buttons[2].getAttribute('aria-pressed'), count:Number(get('count').value.match(/\d+/)[0]),
      disabled:[buttons[0],buttons[1],get('earlier'),get('later')].map(b => b.disabled),
      stops:buttons.filter(b => !b.disabled && b.tabIndex === 0).length,
      rows:rows.map(b => [b.dataset.id,b.querySelector('.thumb-id').textContent,
        b.getAttribute('aria-current') === 'true',shown(b.querySelector('.mark-fav')),
        shown(b.querySelector('.mark-note')),b.getAttribute('aria-label').includes(b.dataset.id)])
    };
  });
  const index = order.indexOf(current);
  assert.deepEqual(state, {
    current:id(current), file:current === 3 ? 'Stars.bmp' : 'Bay.bmp', position:(index+1) + ' / 3',
    note:notes[current] ?? '', scene:true, pressed:String(saved.includes(current)), count:saved.length,
    disabled:[index===0,index===2,index===0,index===2], stops:1,
    rows:[...order].map(n => [id(n),id(n),Number(n) === current,saved.includes(n),!!notes[n],true])
  });
}

async function editing(page) {
  const note = page.locator('#note');
  const key = k => page.keyboard.press(k);
  // Same words, two empty notes and different words must all have separate histories.
  for (const [here,there] of [['surf','surf'],['',''],['surf','other']]) {
    await page.reload();
    await note.focus();
    if (here) await page.keyboard.type(here);
    await page.locator(thumb(1)).click();
    await note.focus();
    await page.keyboard.type(there + '!');
    await key('Backspace');
    assert.equal(await note.inputValue(),there);
    await page.locator(thumb(2)).click();
    await note.focus();
    for (const command of ['Control+z','Control+z','Control+Shift+z','Control+Shift+z','Control+y']) {
      await key(command);
      assert.equal(await note.inputValue(),here,'Cross-photo history on ' + command);
    }
    await page.locator(thumb(1)).click();
    assert.equal(await note.inputValue(),there);
    await page.locator(thumb(2)).click();
    assert.equal(await note.inputValue(),here);
  }

  // Keep the current editing session through language, order and same-photo changes.
  await page.reload();
  await note.focus();
  await page.keyboard.type('x');
  await page.locator('#language').click();
  await page.evaluate(() => {
    document.querySelector('#earlier').click();
    document.querySelector('[aria-current=true]').click();
  });
  assert.equal(await active(page),'note');
  await key('Control+z');
  assert.equal(await note.inputValue(),'');
  await key('Control+Shift+z');
  assert.equal(await note.inputValue(),'x');
  await key('Space');
  await key('Enter');
  await page.keyboard.type('end');
  await key('Home');
  await key('Shift+ArrowRight');
  assert.deepEqual(await note.evaluate(n => [n.value,n.selectionStart,n.selectionEnd]),['x \nend',3,4]);
  await key('End');
  await key('ArrowLeft');
  assert.equal(await note.evaluate(n => n.selectionStart),5);

  const value = '  海湾\n' + 'Line of text\n'.repeat(32) + '  ';
  await note.fill(value);
  await note.evaluate(n => {
    window.editor = n;
    n.setSelectionRange(4,45,'backward');
  });
  await settle(page);
  await note.evaluate(n => { n.scrollTop = 90; });
  await settle(page);
  const cursor = () => note.evaluate(n => [document.activeElement === n,n === window.editor,n.selectionStart,
    n.selectionEnd,n.selectionDirection,n.scrollTop]);
  const before = await cursor();
  assert(before[5] > 0);
  await page.locator('#language').click();
  await settle(page);
  assert.deepEqual(await cursor(),before);
  await page.evaluate(() => document.querySelector('#language').click());
  await settle(page);
  assert.deepEqual(await cursor(),before);
  await check(page,2,'213','',{2:value});
  // Explicit focus transfer after the language action must win.
  await page.evaluate(() => {
    document.querySelector('#language').click();
    document.querySelector('#viewer').focus();
  });
  await settle(page);
  assert.equal(await active(page),'viewer');
}

async function keyboard(page, lang) {
  const key = k => page.keyboard.press(k);
  const press = async (k, dest) => { await key(k); assert.equal(await active(page),dest,k); };
  const held = async dest => {
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal(await active(page),dest);
  };
  const ignored = () => page.evaluate(() => {
    const n = document.activeElement;
    for (const init of [{isComposing:true},{keyCode:229},{ctrlKey:true},{shiftKey:true},{handled:true}]) {
      const e = new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true,...init});
      if (init.handled) e.preventDefault();
      let seen;
      document.addEventListener('keydown', event => { seen = event; }, {once:true});
      n.dispatchEvent(e);
      if (seen !== e || document.activeElement !== n || e.defaultPrevented !== !!init.handled) throw Error('Unexpected key handling');
    }
  });
  const language = page.locator('#language');
  const other = lang === 'en' ? 'zh-CN' : 'en';
  await press('Tab','language');
  await press('Enter','language');
  assert.equal(await page.locator('html').getAttribute('lang'),other);
  await press('Tab','viewer');
  await ignored();
  await check(page,2);
  await press('ArrowLeft','viewer');
  await check(page,1);
  await press('ArrowRight','viewer');
  await press('Tab','next');
  await press('Home','prev');
  await ignored();
  await press('ArrowLeft','favorite');
  await press('Home','prev');
  await press('End','favorite');
  await press('ArrowLeft','next');
  await check(page,2);
  await language.click();
  assert.equal(await active(page),'next');
  assert.equal(await page.locator('html').getAttribute('lang'),lang);
  await held('favorite');
  await check(page,3);
  await press('ArrowLeft','prev');
  await press('Enter','prev');
  await held('next');
  await check(page,1);
  await press('Enter','next');
  await press('Tab','P-01');
  for (const target of ['P-02','P-03','earlier','later','note']) await press('Tab',target);
  await ignored();
  await check(page,2);
  await editing(page);
}

async function album(page, touch) {
  const activate = sel => touch ? page.locator(sel).tap() : page.locator(sel).press('Enter');
  const favorite = '[data-command=favorite]';
  const note = page.locator('#note');
  const notes = {2:'  Pier\n晚霞！  '};
  await page.evaluate(() => { window.thumbs = [...document.querySelectorAll('#strip button')]; });
  await note.fill(notes[2]);
  await activate(favorite);
  await check(page,2,'123','2',notes);
  await activate(thumb(1));
  notes[1] = '   ';
  await note.fill(notes[1]);
  await activate(favorite);
  await check(page,1,'123','12',notes);
  await activate(favorite);
  await check(page,1,'123','2',notes);
  await activate(thumb(2));
  if (touch) await activate('#earlier');
  else {
    assert.equal(await active(page),'P-02');
    await page.locator('#earlier').focus();
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal(await active(page),'later');
  }
  await check(page,2,'213','2',notes);
  await activate('#later');
  await activate('#later');
  if (!touch) assert.equal(await active(page),'earlier');
  await check(page,2,'132','2',notes);
  await activate('#language');
  await check(page,2,'132','2',notes);
  await activate('[data-command=prev]');
  await check(page,3,'132','2',notes);
  await activate(thumb(1));
  await check(page,1,'132','2',notes);
  await activate(thumb(2));
  await activate(favorite);
  await check(page,2,'132','',notes);
  assert(await page.evaluate(() => window.thumbs.every(b => b.isConnected)));
  await page.reload();
  await check(page,2);
}

async function run(browser, theme, lang, mode) {
  const touch = mode === 'touch';
  const narrow = touch || mode === 'forced';
  const xp = theme === 'cobaltxp';
  const page = await browser.newPage({...viewport(narrow ? 320 : 1120,820,touch),
    locale:lang === 'en' ? 'zh-CN' : 'en', forcedColors:mode === 'forced' ? 'active' : 'none'});
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', r => errors.push(r.url()));
  page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(r.url()); });
  try {
    await page.goto(url('examples/bay-album' + (xp ? '-xp' : '') + '.html') + '?lang=' + lang);
    const css = ['theme','tools','toolbar'].map(name => 'themes/' + theme + '/' + name + '.css');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('link,script')].map(n => n.href || n.src)),
      [...css,'examples/bay-album.css','locales/language.js','components/toolbar.js','examples/scenes.js','examples/bay-album.js'].map(url));
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('h1').innerText(),lang === 'en' ? 'Bay Album' : '海湾相册');
    assert.equal(await page.locator('#scene').innerText(),lang === 'en' ? 'Sunset' : '晚霞');
    assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches),mode === 'forced');
    assert.equal(await page.evaluate(() => matchMedia('(pointer: coarse)').matches),touch);
    if (mode === 'embedded') await page.addStyleTag({content:'#bay-album {width:320px}'});
    await check(page,2);
    const layout = () => page.evaluate(compact => {
      const nodes = [...document.querySelectorAll('html,main,#viewer,#strip,#toolbar,button,.rui-statusbar')];
      return nodes.filter(n => n.scrollWidth > n.clientWidth + 1 ||
        (compact && n.matches('button') && Math.min(n.offsetWidth,n.offsetHeight) < 44))
        .map(n => n.id || n.dataset.command || n.tagName);
    }, mode !== 'wide');
    assert.deepEqual(await layout(),[]);
    if (mode === 'wide') await keyboard(page,lang);
    else if (touch) await album(page,true);
    else {
      await page.locator('#note').fill('Field notes');
      await page.locator('[data-command=favorite]').press('Space');
      await check(page,2,'123','2',{2:'Field notes'});
      assert(await page.locator('[aria-pressed=true]').evaluate(n =>
        n.matches(':focus-visible') && getComputedStyle(n).outlineStyle !== 'none'));
      await page.addStyleTag({content:'#bay-album .rui-btn {font-size:16.25px; line-height:22.5px}'});
      assert.deepEqual(await layout(),[]);
      await page.reload();
      await album(page,false);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS', engine, theme, lang, mode);
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    for (const theme of ['teal98','cobaltxp']) {
      for (const [lang,mode] of [['en','wide'],['zh-CN','touch'],['zh-CN','embedded'],['en','forced']]) {
        await run(browser,theme,lang,mode);
      }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
