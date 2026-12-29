// node tests/xp-foundations.cjs [path to the extracted bevelbay directory]
const assert = require('node:assert/strict');
const {isDeepStrictEqual} = require('node:util');
const {join} = require('node:path');
const {engine, launch, viewport} = require('./browser.cjs');

const root = process.argv[2] || join(__dirname, '../skills/bevelbay');
const add = (page, name, theme = 'cobaltxp') =>
  page.addStyleTag({path:join(root, 'assets/themes', theme, name + '.css')});
const long = 'Harbor'.repeat(12);
const sample = `<div class="rui-well">Status</div>
  <fieldset class="rui-group"><legend>Settings</legend>
    <input class="rui-radio" type="radio" checked>
    <select class="rui-select"><option>Day</option></select>
    <progress class="rui-progress" value="0.5"></progress>
  </fieldset>
  <div class="rui-action-row"><button class="rui-btn" aria-pressed="true">Keep</button></div>`;
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>body {margin:0} section,form,aside {width:320px;max-width:100%}</style>
  <aside>${sample}</aside>
  <section class="rui98">${sample}</section>
  <section id="plain" class="rui-theme-cobaltxp">
      <input type="radio"><input type="checkbox" class="rui-radio">
      <select><option>Plain</option></select>
      <select class="rui-select" multiple><option>A</option></select>
      <select class="rui-select" size="3"><option>B</option></select>
      <fieldset><legend>Host</legend></fieldset><progress value=".5"></progress>
  </section>
  <div id="outer" class="rui-theme-cobaltxp rui-well">Read</div>
  <form class="rui-theme-cobaltxp">
    <div id="well" class="rui-well" tabindex="0">https://example.test/${long}</div>
    <div id="row" class="rui-action-row" role="group" aria-label="Actions">
      <button type="button" class="rui-btn" id="pin" aria-pressed="false">Pin</button>
      <button type="button" class="rui-btn" disabled>Busy</button>
      <button type="button" class="rui-btn" hidden>Hidden</button>
      <button type="button" class="rui-btn" id="next">下一张 ${long}</button>
    </div>
    <fieldset id="set" class="rui-group">
      <legend>Display</legend>
      <label><input type="radio" class="rui-radio" id="day" name="scene" value="day" checked>Day</label>
      <label><input type="radio" class="rui-radio" id="night" name="scene" value="night">Night</label>
      <select class="rui-select" id="pick" name="pick" required aria-label="Photo">
        <option value="">Choose</option><option value="boat">${long}</option>
      </select>
      <progress class="rui-progress" id="bar" aria-label="Loaded" max="2" value="1"></progress>
    </fieldset>
    <div class="rui-toolbar"><button class="rui-btn" type="button" id="fav" aria-pressed="false">Favorite</button></div>
  </form>`;

// Compare actual rendering with the native control before its optional sheet.
// Do not count the browser's own working radio/select/progress as theme support.
const paint = node => node.evaluate(el => {
  const s = getComputedStyle(el);
  return {appearance:s.appearance, image:s.backgroundImage, face:s.backgroundColor, shadow:s.boxShadow, edge:s.borderTopStyle,
    radius:s.borderRadius, color:s.color, before:getComputedStyle(el,'::before').content};
});
const snapshot = nodes => nodes.evaluateAll(els => els.map(el => {
  const s = getComputedStyle(el), r = el.getBoundingClientRect();
  return [s.font,s.backgroundColor,s.backgroundImage,s.border,s.color,s.boxShadow,s.appearance,s.padding,s.display,
    r.x,r.y,r.width,r.height,el.value,el.checked];
}));

async function foundations(page) {
  const by = id => page.locator('#' + id);
  const before = await paint(by('well'));
  await add(page, 'theme');
  const gaps = [];
  const check = (name, ok) => { if (!ok) gaps.push(name); };
  const changed = async (node, old) => !isDeepStrictEqual(await paint(node), old);
  const pin = by('pin'), off = await paint(pin);
  await pin.evaluate(b => b.setAttribute('aria-pressed','true'));
  check('pressed', await changed(pin, off));
  check('well', await changed(by('well'),before));
  const fields = [['day','radio'],['pick','select'],['set','group'],['bar','progress']];
  const native = await Promise.all(fields.map(([id]) => paint(by(id))));
  const plain = page.locator('#plain *'), original = await snapshot(plain);
  await add(page, 'forms');
  for (const [i,[id,name]] of fields.entries()) check(name, await changed(by(id), native[i]));
  assert.deepEqual(await snapshot(plain), original, 'Unmarked controls, mismatched input, multiple or list select changed');
  await add(page, 'tools');
  check('action-row', await by('row').evaluate(row => {
    const s = getComputedStyle(row);
    return s.display === 'flex' && s.flexWrap === 'wrap';
  }));
  assert.deepEqual(gaps, [], 'Missing XP styles: ' + gaps.join(', '));
  await pin.evaluate(b => b.setAttribute('aria-pressed','false'));
  assert.deepEqual(await paint(by('outer')),await paint(by('well')));
  for (const size of ['0','1']) {
    await by('pick').evaluate((s,n) => s.setAttribute('size',n),size);
    assert(await changed(by('pick'),native[1]), 'Single select size=' + size);
  }
  await by('pick').evaluate(s => s.removeAttribute('size'));
}

async function pressed(button, forced) {
  for (const disabled of [false,true]) {
    await button.evaluate((b,d) => { b.disabled=d; b.setAttribute('aria-pressed','false'); }, disabled);
    const off = await paint(button);
    const box = await button.boundingBox();
    await button.evaluate(b => b.setAttribute('aria-pressed','true'));
    const on = await paint(button);
    assert.notDeepEqual(on, off, 'Pressed state lost, disabled=' + disabled);
    if (forced) assert.notEqual(on.edge, off.edge,'Forced colors need a distinct border style');
    assert.deepEqual(await button.boundingBox(), box);
  }
  await button.evaluate(b => { b.disabled=false; b.setAttribute('aria-pressed','false'); });
}

async function exercise(page, touch, forced) {
  const by = id => page.locator('#' + id), pin = by('pin');
  const key = k => page.keyboard.press(k);
  // WebKit may drop :focus-visible after a native radio arrow move. Check the actual ring.
  const ring = async id => assert(await by(id).evaluate(el => {
    const s = getComputedStyle(el);
    return document.activeElement === el && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
  }), id + ' must have keyboard focus and a visible outline');
  assert.equal(await page.getByRole('group',{name:'Display'}).count(),1);
  assert.equal(await page.getByRole('combobox',{name:'Photo'}).count(),1);
  assert.equal(await page.getByRole('progressbar',{name:'Loaded'}).count(),1);
  assert.equal(await page.locator('#row [hidden]').isVisible(),false);
  await page.locator('form').evaluate(form => {
    window.hits = [];
    form.addEventListener('click', e => {
      if (e.target.closest('#row')) hits.push(e.target.id);
      if (e.target.id === 'pin') e.target.setAttribute('aria-pressed', e.target.getAttribute('aria-pressed') !== 'true');
    });
  });
  if (touch) {
    for (const id of ['pin','next','day','pick']) {
      const box = await by(id).evaluate(el => el.getBoundingClientRect().toJSON());
      assert(box.width >= 44 && box.height >= 44, id + ' touch target');
    }
    await pin.tap(); await by('next').tap(); await by('night').tap();
  } else {
    await by('well').focus();
    await key('Tab'); await ring('pin');
    await key('Shift+Tab'); await ring('well');
    await key('Tab'); await ring('pin');
    await key('ArrowRight'); await ring('pin');
    const off = await paint(pin);
    await key('Space'); await ring('pin');
    assert.notDeepEqual(await paint(pin), off, 'Selected + focused');
    await key('Tab'); await ring('next');
    assert.notDeepEqual(await paint(pin), off, 'Selected + blurred');
    await key('Enter');
    await key('Tab'); await ring('day');
    await key('ArrowRight'); await ring('night');
    await key('Tab'); await ring('pick');
  }
  assert.deepEqual(await page.evaluate(() => hits),['pin','next']);
  assert.equal(await pin.getAttribute('aria-pressed'),'true');
  assert(await by('night').isChecked() && !await by('day').isChecked());
  const data = () => page.locator('form').evaluate(f => [...new FormData(f)]);
  assert(await by('pick').evaluate(s => s.validity.valueMissing));
  await by('pick').selectOption('boat');
  assert.deepEqual(await data(),[['scene','night'],['pick','boat']]);
  await by('set').evaluate(s => {
    s.querySelector('legend').innerHTML += '<button type="button" id="unlock">Edit</button>';
    s.disabled=true;
  });
  assert(await by('unlock').isEnabled());
  assert(await by('pick').isDisabled() && await by('night').isDisabled());
  assert.deepEqual(await data(),[]);
  if (!forced) {
    const night = await paint(by('night'));
    assert.equal(night.radius,'50%');
    assert.notEqual(night.before,'none','Disabled radio must retain its dot');
    assert.match((await paint(by('pick'))).image,/gradient|url\(/, 'Disabled select arrow');
  }
  await by('set').evaluate(s => {s.disabled=false; s.form.reset();});
  assert.deepEqual(await data(),[['scene','day'],['pick','']]);
  if (forced) {
    for (const id of ['day','pick','bar']) assert.notEqual((await paint(by(id))).appearance,'none',id);
  } else if (!touch) {
    const radio = by('day');
    const dot = await radio.screenshot();
    await radio.evaluate(r => { r.checked=false; });
    assert(!dot.equals(await radio.screenshot()),'Missing radio dot');
    const frames = new Set();
    for (const value of [0,1,2,3,null]) {
      const position = await by('bar').evaluate((el,v) => {
        el.max=3;
        if (v === null) el.removeAttribute('value'); else el.value=v;
        return el.position;
      },value);
      assert.equal(position,value === null ? -1 : value/3);
      frames.add((await by('bar').screenshot()).toString('base64'));
    }
    assert.equal(frames.size,5,'Progress 0/1/2/3 of 3 and unknown');
  }
}

async function run(browser, mode) {
  const touch = mode === 'touch', forced = mode === 'forced';
  const page = await browser.newPage({...viewport(touch ? 320 : 1280,800,touch),
    forcedColors:forced ? 'active' : 'none'});
  const errors = [];
  page.on('request', req => errors.push(req.url()));
  page.on('pageerror', err => errors.push(err.message));
  page.setDefaultTimeout(3500);
  try {
    await page.setContent(html);
    assert.equal(await page.evaluate(() => matchMedia('(forced-colors:active)').matches), forced);
    const neighbor = page.locator('aside, aside *, .rui98, .rui98 *');
    const teal = [];
    for (const file of ['theme','forms','tools']) teal.push(await add(page,file,'teal98'));
    const original = await snapshot(neighbor);
    for (const sheet of teal) await sheet.evaluate(s => {s.disabled=true;});
    if (forced) {
      for (const file of ['theme','forms','tools']) await add(page,file);
    } else await foundations(page);
    const pin = page.locator('#pin');
    await pressed(pin,forced);
    await pin.evaluate(b => b.classList.add('rui-primary'));
    await pressed(pin,forced);
    await pin.evaluate(b => b.classList.remove('rui-primary'));
    const ordinary = await snapshot(page.locator('#row *'));
    await add(page,'toolbar');
    assert.deepEqual(await snapshot(page.locator('#row *')),ordinary);
    await pressed(page.locator('#fav'),forced);
    await exercise(page,touch,forced);
    const row = page.locator('#row');
    assert.equal(await page.locator('#outer').evaluate(n => n.tabIndex), -1);
    assert.notEqual((await paint(page.locator('#well'))).edge, 'none');
    await row.evaluate(n => {n.hidden=true;});
    assert(await row.isHidden());
    await row.evaluate(n => {n.hidden=false;});
    const bounds = await page.evaluate(() => {
      const legend = document.querySelector('#set legend');
      legend.textContent = '设置'.repeat(12) + 'Album'.repeat(20);
      return [...document.querySelectorAll('html, form, #set, #set legend, #well, #row, #row button')]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.id || n.tagName);
    });
    assert.deepEqual(bounds,[],'Horizontal overflow');
    await page.evaluate(() => {document.activeElement.blur(); window.scrollTo(0,0);});
    const xp = page.locator('form, form *, #plain, #plain *, #outer');
    for (const sheet of teal) await sheet.evaluate(s => {s.disabled=false;});
    assert.deepEqual(await snapshot(neighbor),original);
    const target = await snapshot(xp);
    for (const sheet of teal) await sheet.evaluate(s => { document.head.append(s); });
    assert.deepEqual(await snapshot(xp),target);
    assert.deepEqual(await snapshot(neighbor),original);
    assert.deepEqual(errors,[]);
    console.log('PASS XP foundations', engine, mode);
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    const failures = [];
    for (const mode of ['embedded','touch','forced']) {
      try { await run(browser,mode); }
      catch (error) { console.error(engine,mode,error); failures.push(mode); }
    }
    assert.deepEqual(failures, [], 'Failed XP foundations: ' + failures.join(', '));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
