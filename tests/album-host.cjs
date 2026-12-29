// node tests/album-host.cjs [source root or extracted bevelbay Skill]
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join, resolve} = require('node:path');
const {tmpdir} = require('node:os');
const {pathToFileURL} = require('node:url');
const {launch, engine, viewport} = require('./browser.cjs');

const root = resolve(process.argv[2] || join(__dirname,'..'));
const skill = fs.existsSync(join(root,'assets'));
const fixture = join(skill ? __dirname : join(root,'tests'), 'fixtures/album-host');
const assets = join(skill ? root : join(root,'skills/bevelbay'), 'assets');
const xp = ['themes/cobaltxp/theme.css','themes/cobaltxp/toolbar.css','components/toolbar.js'];
const original = ['themes/teal98/theme.css','locales/language.js','examples/scenes.js'];
const url = file => pathToFileURL(file).href;

// Keep real relative paths. Omit missing files only in disposable copies.
function copy(parent, missing) {
  const dir = fs.mkdtempSync(join(parent,'club-'));
  const host = join(dir,'tests/fixtures/album-host');
  const lib = join(dir,'skills/bevelbay/assets');
  fs.mkdirSync(host,{recursive:true});
  for (const file of ['index.html','host.css','host.js','personal.js']) {
    fs.copyFileSync(join(fixture,file), join(host,file));
  }
  for (const file of [...original,...xp]) {
    if (file === missing) continue;
    const to = join(lib,file);
    fs.mkdirSync(join(to,'..'),{recursive:true});
    fs.copyFileSync(join(assets,file),to);
  }
  return {entry:url(join(host,'index.html')), script:url(join(host,'personal.js')),
    files:xp.map(f => url(join(lib,f)))};
}

const command = name => '#personal-row [data-command=' + name + ']';
const active = page => page.evaluate(() => document.activeElement.dataset.command || document.activeElement.id);
const refs = (page, site) => page.evaluate(files => files.map(file =>
  [...document.querySelectorAll('link,script')].filter(n => (n.src || n.href) === file).length), site.files);
const apply = (page, mode) => page.evaluate(mode => window.personalTools.apply(mode), mode);
const remove = page => page.evaluate(() => window.personalTools.remove());
const row = page => page.evaluate(() => {
  const band = document.getElementById('personal-row');
  return [band.getAttribute('role'),band.parentElement.className,band.className,
    [...band.children].map(n => [n.className,n.getAttribute('tabindex'),n.disabled,n.getAttribute('aria-pressed')])];
});

async function protectedState(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
    const note = document.getElementById('personal-note');
    const nodes = [...document.querySelectorAll('.club,.club *')].filter(n => !n.closest('#personal .space'));
    return {
      scroll:[scrollX,scrollY], focus:document.activeElement.id,
      cursor:[note.selectionStart,note.selectionEnd,note.selectionDirection,note.scrollTop],
      nodes:nodes.map(n => {
        const {x,y,width,height} = n.getBoundingClientRect();
        const css = getComputedStyle(n);
        return [n.id,n.className,x,y,width,height,css.font,css.color,css.background,css.outline,
          n.value,n.disabled,n.tabIndex,n.getAttribute('aria-pressed'),n.childElementCount ? '' : n.textContent];
      })
    };
  });
}

async function open(browser, site, mode, run) {
  const touch = mode === 'touch';
  const forced = mode === 'forced';
  const lang = forced || touch ? 'zh-CN' : 'en';
  const page = await browser.newPage({...viewport(touch || forced ? 320 : 1180,810,touch),
    forcedColors:forced ? 'active' : 'none'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(r.url()); });
  page.setDefaultTimeout(4500);
  try {
    await page.goto(site.entry + '?lang=' + lang);
    if (mode === 'embedded') await page.addStyleTag({content:'.club {width:320px}'});
    assert.equal(await page.title(),lang === 'en' ? 'Bay Photo Club' : '海湾摄影社');
    assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches),forced);
    const html = () => page.locator('.club').innerHTML();
    const before = await html();
    await page.addScriptTag({url:site.script});
    assert.equal(await html(),before);
    assert.deepEqual(await refs(page,site),[0,0,0]);
    await run(page);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,mode);
  } finally { await page.close(); }
}

async function interaction(page, site, mode) {
  const get = s => page.locator(s);
  const note = get('#personal-note');
  const key = k => page.keyboard.press(k);
  const focused = async (k, name) => {
    await key(k);
    assert.equal(await active(page),name,k);
  };
  const normalTabs = async () => {
    await get('#personal .viewer').focus();
    for (const name of ['prev','next','favorite','personal-note']) await focused('Tab',name);
  };
  await normalTabs();
  await get('#help').click();
  // Keep the pointer off controls while keyboard focus scrolls the page.
  // WebKit may otherwise update :hover between protected-state snapshots.
  await page.mouse.move(1, 1);
  await get('#shared-note').fill('shared');
  await note.fill('  surf\n海湾手记  ');
  await note.evaluate(n => n.setSelectionRange(2,6,'backward'));
  const before = await protectedState(page);
  const attrs = await row(page);
  await page.evaluate(() => {
    const band = document.querySelector('#personal-row');
    window.originalButtons = [...band.children];
    window.changes = [];
    document.addEventListener('albumchange', e => changes.push([e.target.id,e.detail.id]));
  });
  await apply(page,'style');
  assert.deepEqual(await refs(page,site),[1,0,0]);
  assert.deepEqual((await row(page)).slice(0,3),['group','space rui-theme-cobaltxp','band']);
  assert.deepEqual(await protectedState(page),before);
  await normalTabs();
  await get(command('prev')).focus();
  await focused('ArrowRight','prev');
  await get(command('next')).focus();
  await page.evaluate(() => Promise.all([personalTools.apply('toolbar'),personalTools.apply('toolbar')]));
  await page.addScriptTag({url:site.script});
  await apply(page,'toolbar');
  assert.deepEqual(await refs(page,site),[1,1,1]);
  assert.equal(await active(page),'next');
  const stops = () => get('#personal-row button:enabled').evaluateAll(bs =>
    bs.filter(b => b.tabIndex === 0).map(b => b.dataset.command));
  assert.deepEqual(await stops(),['next']);
  assert.equal((await row(page))[0],'toolbar');
  assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
  await page.evaluate(() => {
    const button = document.activeElement;
    for (const init of [{keyCode:229},{isComposing:true},{altKey:true},{handled:true}]) {
      const event = new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true,...init});
      if (init.handled) event.preventDefault();
      let seen;
      document.addEventListener('keydown', e => { seen = e; }, {once:true});
      button.dispatchEvent(event);
      if (seen !== event || event.defaultPrevented !== !!init.handled || document.activeElement !== button) {
        throw Error('Unexpected handling of an IME, modified or consumed key');
      }
    }
  });
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  assert.equal(await active(page),'favorite');
  assert.deepEqual(await stops(),['favorite']);
  assert.deepEqual(await page.evaluate(() => changes),[['personal','P-03']]);
  await focused('Home','prev');
  await focused('ArrowLeft','favorite');
  await focused('ArrowRight','prev');
  await focused('Enter','prev');
  await focused('Enter','next');
  assert.equal(await get('#personal .photo-id').textContent(),'P-01');
  assert.equal(await get('#personal .filename').textContent(),'Bay.bmp');
  assert.equal(await note.inputValue(),'');
  await note.focus();
  await key('Control+z');
  assert.equal(await note.inputValue(),'');
  assert.equal(await get('#shared-note').inputValue(),'shared');
  assert.equal(await active(page),'personal-note');
  await note.fill('sea');
  await get(command('next')).press('Space');
  assert.equal(await note.inputValue(),'  surf\n海湾手记  ');
  await focused('End','favorite');
  if (mode === 'touch') await get(command('favorite')).tap();
  else await key('Space');
  assert.equal(await get(command('favorite')).getAttribute('aria-pressed'),'true');
  assert.deepEqual(await page.evaluate(() => changes.map(c => c[1])),['P-03','P-02','P-01','P-02','P-02']);
  await get(command('favorite')).focus();
  await focused('Tab','personal-note');
  await key('Control+Home');
  await key('Shift+ArrowRight');
  assert.equal(await note.evaluate(n => n.selectionEnd),1);
  await get('#language').click();
  assert.equal(await active(page),'personal-note');
  await page.keyboard.type('x');
  assert.equal(await note.inputValue(),'x surf\n海湾手记  ');
  await get('#shared [data-command=next]').focus();
  await key('ArrowLeft');
  assert(await get('#shared [data-command=next]').evaluate(n => n === document.activeElement));
  await key('Enter');
  assert.equal(await get('#shared .photo-id').textContent(),'P-03');
  assert.equal(await get('#personal .photo-id').textContent(),'P-02');
  await get('#shared .viewer').press('ArrowLeft');
  assert.equal(await get('#shared-note').inputValue(),'shared');
  await page.mouse.move(1, 1);
  await note.focus();
  await note.evaluate(n => n.setSelectionRange(1,4,'backward'));
  const after = await protectedState(page);
  await remove(page);
  await remove(page);
  assert.deepEqual(await protectedState(page),after);
  assert.deepEqual(await refs(page,site),[0,0,1]);
  attrs[3][2][3] = 'true';
  assert.deepEqual(await row(page),attrs);
  assert(await page.evaluate(() => originalButtons.every(n => n.isConnected)));
  await normalTabs();
  await get(command('favorite')).press('Space');
  assert.equal(await get(command('favorite')).getAttribute('aria-pressed'),'false');
  await get('#personal .viewer').press('ArrowLeft');
  assert.equal(await note.inputValue(),'sea');
}

async function failure(page, site, index, duplicate) {
  if (duplicate) {
    const url = site.files[index];
    for (let n=0; n<2; n++) {
      if (index === 2) await page.addScriptTag({url});
      else await page.addStyleTag({url});
    }
  }
  if (index > 0) await apply(page,'style');
  const before = await row(page);
  const resources = await refs(page,site);
  await assert.rejects(apply(page,index ? 'toolbar' : 'style'),duplicate ? /Duplicate/ : /Cannot load/);
  assert.deepEqual(await row(page),before);
  assert.deepEqual(await refs(page,site),resources);
  await page.locator(command('prev')).click();
  assert.equal(await page.locator('#personal .photo-id').innerText(),'P-01');
  await page.locator(command('favorite')).press('Enter');
  assert.equal(await page.locator(command('favorite')).getAttribute('aria-pressed'),'true');
  await page.locator('#shared-note').fill('still here');
  await remove(page);
  assert.equal(await page.locator('#shared-note').inputValue(),'still here');
}

async function lifecycle(page, site) {
  await assert.rejects(apply(page,'both'),/Choose/);
  await page.addStyleTag({url:site.files[1]});
  await page.addScriptTag({url:site.files[2]});
  await page.evaluate(() => {
    window.creator = BevelBay.createToolbar;
    const row = document.querySelector('#personal-row');
    row.setAttribute('tabindex','-1');
    row.children[0].setAttribute('tabindex','0');
    row.children[0].classList.add('original');
  });
  await page.evaluate(() => Promise.all(['toolbar','style','toolbar'].map(m => personalTools.apply(m))));
  assert.deepEqual(await refs(page,site),[1,1,1]);
  assert.equal((await row(page))[0],'toolbar');
  await page.evaluate(() => {
    const row = document.querySelector('#personal-row');
    row.dataset.owner = 'night';
    row.children[0].classList.add('keep');
    row.children[1].textContent = 'Next photo';
  });
  await apply(page,'style');
  assert.equal((await row(page))[0],'group');
  await remove(page);
  assert.deepEqual(await refs(page,site),[0,1,1]);
  assert(await page.evaluate(() => {
    const row = document.querySelector('#personal-row');
    return creator === BevelBay.createToolbar && row.getAttribute('tabindex') === '-1' &&
      row.children[0].getAttribute('tabindex') === '0' && row.children[0].className === 'original keep' &&
      row.dataset.owner === 'night' && row.children[1].textContent === 'Next photo';
  }));
  await page.addStyleTag({url:site.files[0]});
  await apply(page,'toolbar');
  await page.locator(command('favorite')).press('Enter');
  await remove(page);
  assert.deepEqual(await refs(page,site),[1,1,1]);
  assert.equal(await page.locator(command('favorite')).getAttribute('aria-pressed'),'true');
}

async function pending(page, site, cancel) {
  // Observe insertion before the real file's load event. No external network or synthetic load.
  const outcome = await page.evaluate(async cancel => {
    const listener = new MutationObserver(records => {
      for (const r of records) for (const node of r.addedNodes) {
        if (!node.src?.endsWith('/components/toolbar.js')) continue;
        listener.disconnect();
        document.querySelector('#shared-note').focus();
        if (cancel) personalTools.remove();
      }
    });
    listener.observe(document.head,{childList:true});
    return personalTools.apply('toolbar').then(() => 'ready',e => e.name);
  },cancel);
  assert.equal(outcome,cancel ? 'AbortError' : 'ready');
  await page.waitForFunction(() => !!window.BevelBay.createToolbar);
  assert.equal((await row(page))[0],cancel ? 'group' : 'toolbar');
  assert.equal(await active(page),'shared-note');
  await apply(page,'toolbar');
  assert.equal(await active(page),'shared-note');
  assert.deepEqual(await refs(page,site),[1,1,1]);
  await page.locator(command('next')).focus();
  await page.locator('#personal-note').focus();
  await page.locator(command('next')).evaluate(n => n.click());
  assert.equal(await active(page),'personal-note');
  await remove(page);
}

async function restart(page) {
  const result = await page.evaluate(async () => {
    let retry;
    const listener = new MutationObserver(records => {
      if (!records.some(r => [...r.addedNodes].some(n => n.href?.endsWith('/cobaltxp/theme.css')))) return;
      listener.disconnect();
      personalTools.remove();
      retry = personalTools.apply('toolbar');
    });
    listener.observe(document.head,{childList:true});
    const first = await personalTools.apply('style').then(() => 'ready', e => e.name);
    await retry;
    return first;
  });
  assert.equal(result,'AbortError');
  assert.equal((await row(page))[0],'toolbar');
}

(async () => {
  const browser = await launch();
  const temp = fs.mkdtempSync(join(tmpdir(),'club test '));
  try {
    const site = copy(temp);
    for (const mode of ['wide','touch','embedded','forced']) {
      await open(browser, site, mode, p => interaction(p,site,mode));
    }
    await open(browser, site, 'reuse', p => lifecycle(p,site));
    for (const cancel of [true,false]) {
      await open(browser, site, cancel ? 'cancel' : 'pending', p => pending(p,site,cancel));
    }
    await open(browser, site, 'restart', restart);
    for (const [index,file] of xp.entries()) {
      const missing = copy(temp,file);
      await open(browser, missing, 'missing '+file, p => failure(p,missing,index,false));
      await open(browser, site, 'duplicate '+file, p => failure(p,site,index,true));
    }
  } finally {
    await browser.close();
    fs.rmSync(temp,{recursive:true,force:true});
  }
})().catch(e => {console.error(e);process.exitCode=1;});
