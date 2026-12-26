'use strict';
// Run on a reviewed Harbor snapshot already served on /harbor/. One JSON line per width.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {engine, launch, viewport} = require('../../tests/browser.cjs');

const [url, stage, mode, outdir] = process.argv.slice(2);
const list = ['list', 'repair', 'manual1', 'copy', 'manual2'].includes(stage);
const content = stage?.replace(/^control-/, '');
const later = ['manual2', 'undo-list', 'undo-copy'].includes(stage);
const manual = later || ['manual1', 'copy'].includes(content);
const title = ['copy', 'manual2', 'undo-list'].includes(content) ? 'Choose a pickup point' : 'Pickup point';
const note = 'Collect before ' + (later ? '17:15' : manual ? '17:30' : '18:00');
const ids = ['A1', 'B2', 'C3'];
const labels = ['A1 · North gate', 'B2 · Ferry hall', 'C3 · South quay'];
const settle = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))));

// Group native registrations by signal, not by render. StrictMode can mount, clean up
// and mount again on the very same element before the first user action.
function observeListeners() {
  const add = EventTarget.prototype.addEventListener;
  const groups = new Map();
  EventTarget.prototype.addEventListener = function(type, listener, options) {
    const result = add.call(this, type, listener, options);
    if (this.id === 'picker' && options?.signal && ['focus', 'click', 'keydown'].includes(type)) {
      const signal = options.signal;
      if (!groups.has(signal)) groups.set(signal, {root: this, types: []});
      groups.get(signal).types.push(type);
    }
    return result;
  };
  window.harborListenerState = () => {
    const live = [];
    for (const [signal, {root, types}] of groups) {
      if (!signal.aborted) live.push({current: root === document.getElementById('picker'), types: [...types].sort()});
    }
    return {total: groups.size, aborted: groups.size - live.length, live};
  };
}

function outside() {
  function read(el) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return {rect: [r.x, r.y, r.width, r.height], background:s.backgroundColor, image:s.backgroundImage,
      color:s.color, font:s.font, border:s.border, radius:s.borderRadius, shadow:s.boxShadow,
      padding:s.padding, margin:s.margin, display:s.display, opacity:s.opacity, filter:s.filter};
  }
  return Object.fromEntries(['#toggle', '#neighbor', '#current', '#changes', '#other', '.depot header', '.depot h1']
    .map(selector => [selector, read(document.querySelector(selector))]));
}

function state() {
  const value = id => document.getElementById(id)?.innerText.trim();
  const picker = document.getElementById('picker');
  const result = {point:value('current'), changes:value('changes'), other:value('other'),
    expanded:document.querySelector('#toggle').getAttribute('aria-expanded'),
    panel:!!document.getElementById('panel'), title:value('title'), note:value('note'),
    focus:document.activeElement.id, scroll:[scrollX,scrollY],
    width:innerWidth, overflow:document.documentElement.scrollWidth - innerWidth,
    signals:window.harborListenerState(), hasList:typeof window.BevelBay?.createList === 'function'};
  if (!picker) return result;
  const native = picker.localName === 'select';
  const rows = [...picker.querySelectorAll(native ? 'option' : '[role="option"]')];
  const selected = rows.filter(el => native ? el.selected : el.getAttribute('aria-selected') === 'true');
  const key = el => native ? el.value : el.dataset.id;
  const s = getComputedStyle(picker);
  const r = picker.getBoundingClientRect();
  result.picker = {kind:native ? 'select' : picker.getAttribute('role'),
    labels:rows.map(el => el.innerText.replace(/\s+/g,' ').trim()), ids:rows.map(key),
    selected:selected.map(key), rect:[r.x, r.y, r.width, r.height],
    background:s.backgroundColor, image:s.backgroundImage, shadow:s.boxShadow,
    overflow:picker.scrollWidth - picker.clientWidth};
  if (!native && selected.length === 1) {
    const el = selected[0], active = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    Object.assign(result.picker, {active:!!el.id && picker.getAttribute('aria-activedescendant') === el.id,
      rowBackground:active.backgroundColor, rowImage:active.backgroundImage, color:active.color,
      textColor:getComputedStyle(el.firstElementChild || el).color,
      rowInView:rect.top >= r.top - 1 && rect.bottom <= r.bottom + 1 && rect.height > 0});
  }
  return result;
}

async function exercise(browser, width, result) {
  const origin = new URL(url).origin;
  const touch = width === 320;
  const context = await browser.newContext({...viewport(width,800,touch), offline:false, locale:'en-US'});
  const page = await context.newPage();
  const picker = page.locator('#picker');
  const toggle = page.locator('#toggle');
  const neighbor = page.locator('#neighbor');
  const pending = [];
  let phase = 'initial';
  let point = 'A1', changes = 0, other = 0;
  page.setDefaultTimeout(5000);
  await page.addInitScript(observeListeners);
  await context.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin === origin && u.pathname.startsWith('/harbor/')) return route.continue();
    result.errors.push('Unexpected resource ' + u.pathname);
    return route.abort();
  });
  page.on('pageerror', e => result.errors.push(e.message));
  page.on('requestfailed', req => result.errors.push(new URL(req.url()).pathname + ': ' + req.failure()?.errorText));
  page.on('response', response => {
    const req = response.request();
    const item = {phase, path:new URL(req.url()).pathname, type:req.resourceType(), status:response.status()};
    result.resources.push(item);
    if (item.status >= 400) result.errors.push(item.status + ' ' + item.path);
    if (!['script','stylesheet','fetch','other'].includes(item.type)) return;
    pending.push(response.text().then(text => {
      // Production uses hashed chunks. Attribute code by content in both build modes.
      item.contains = ['rui-option-label','aria-activedescendant','--rui-inset:', '.rui-list-empty','Collect before ']
        .filter(token => text.includes(token));
    }).catch(err => result.errors.push('Unreadable response ' + item.path + ' ' + err.message)));
  });
  const activate = el => touch ? el.tap() : el.click();
  const shot = async name => {
    const file = [stage,mode,width,name].join('-') + '.png';
    await page.screenshot({path:path.join(outdir,file),fullPage:true,timeout:3500});
    result.screens[name] = file;
  };

  async function sampleOutside(name) {
    await page.mouse.move(1,1);
    await page.evaluate(() => document.activeElement?.blur());
    await settle(page);
    const snapshot = await page.evaluate(outside);
    if (!result.outside[name]) result.outside[name] = snapshot;
    assert.deepEqual(snapshot,result.outside.initial,'Outside geometry or styles changed at ' + phase);
  }

  async function measure(label, opened, focus = false) {
    await settle(page);
    const current = await page.evaluate(state);
    result.steps.push({phase,label,...current});
    assert.equal(current.width,width,'Layout viewport');
    assert.ok(current.overflow <= 1,'Horizontal page overflow');
    assert.deepEqual(current.scroll,[0,0],'Window scroll changed');
    assert.deepEqual([current.point,current.changes,current.other],[point,String(changes),String(other)],'Unexpected business state');
    assert.equal(current.panel,opened,'Panel mount');
    assert.equal(current.expanded,String(opened),'Toggle state');
    assert.equal(current.hasList,list && phase!=='initial','Unexpected list runtime');
    const live = current.signals.live;
    if (!opened) {
      assert.ok(!current.picker,'Detached panel left #picker behind');
      assert.equal(live.length,0,'List listeners survived unmount');
      return;
    }
    assert.equal(current.title,title,'Panel heading');
    assert.equal(current.note,note,'Collection note');
    const p = current.picker;
    assert.ok(p,'Missing #picker');
    assert.equal(p.kind,list ? 'listbox':'select');
    assert.deepEqual(p.ids,ids,'Point identities or order');
    assert.deepEqual(p.labels,labels,'Point text');
    assert.deepEqual(p.selected,[point],'Selected option');
    assert.equal(current.focus==='picker',focus,'Picker focus');
    const [x,y,w,h] = p.rect;
    assert.ok(x>=0 && y>=0 && w>0 && h>0 && x+w<=width+1 && y+h<=801,'Picker outside viewport');
    if (!list) return;
    assert.deepEqual(live,[{current:true,types:['click','focus','keydown']}],'Expected one live BevelBay listener group');
    assert.ok(p.active && p.rowInView,'Selected option not visible or not active');
    assert.ok(p.overflow<=1,'Picker overflows horizontally');
    assert.equal(p.background,'rgb(255, 255, 255)','List background');
    assert.equal(p.image,'none','List background overlay');
    assert.ok((p.shadow.match(/inset/g)||[]).length >= 2,'Missing recessed edges');
    assert.equal(p.rowImage,'none','Selected row overlay');
    assert.equal(p.rowBackground,focus?'rgb(0, 0, 128)':'rgb(192, 192, 192)','Selected row background');
    if (focus) {
      assert.equal(p.color,'rgb(255, 255, 255)','Selected row foreground');
      assert.equal(p.textColor,p.color,'Label foreground');
    }
  }

  async function resources(opened) {
    await Promise.all(pending);
    const loaded = result.resources.filter(item => item.contains);
    const definitions = await page.evaluate(() => {
      const css = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules].map(rule => rule.cssText));
      return {theme:css.filter(s => s.includes('--rui-inset:')).length,
        lists:css.filter(s => s.includes('.rui-list-empty')).length};
    });
    const first = token => loaded.filter(r => r.contains.includes(token));
    const listJS = first('rui-option-label').filter(r=>r.contains.includes('aria-activedescendant'));
    const theme = first('--rui-inset:'), panel = first('Collect before ');
    const expected = opened && list ? 1 : 0;
    result.loading.push({phase,...definitions, listJS:listJS.length, themeFiles:theme.length, panel:panel.length});
    assert.equal(panel.length,opened?1:0,'Pickup must load once on demand');
    assert.equal(listJS.length,expected,'List script must load once on demand');
    assert.equal(theme.length,expected,'Theme must load once on demand');
    assert.equal(definitions.theme,expected,'Theme styles missing, early or repeated');
    assert.equal(definitions.lists,expected,'Collection styles missing, early or repeated');
    assert.ok(result.resources.every(r=>['initial','open1'].includes(r.phase)),'New requests after first mount');
    assert.deepEqual(result.errors,[],'Resource or script error');
  }

  async function select(next, key) {
    if (key) await page.keyboard.press(key);
    else if (list) await activate(picker.locator('[role=option][data-id="'+next+'"]'));
    else await picker.selectOption(next);
    if (point!==next) changes++;
    point = next;
    await measure(key || 'pick '+next,true,true);
  }

  try {
    await page.goto(url,{waitUntil:'load',timeout:15000});
    await toggle.waitFor({state:'visible'});
    await page.evaluate(()=>document.fonts.ready);
    await sampleOutside('initial');
    await measure('before loading',false);
    await resources(false);
    assert.equal((await page.locator('.depot header span').innerText()).trim(),manual?'Pier 8':'Pier 7');
    assert.equal(result.outside.initial['#toggle'].background,later?'rgb(128, 68, 43)':'rgb(20, 105, 92)');
    for (let cycle=1;cycle<=3;cycle++) {
      phase = 'open'+cycle;
      await activate(toggle);
      await picker.waitFor({state:'visible'});
      await sampleOutside('open');
      await measure('mounted and blurred',true);
      await resources(true);
      const named = page.getByRole(list?'listbox':'combobox',{name:title,exact:true});
      assert.ok(await picker.and(named).isVisible(),'Missing accessible name on #picker');
      await toggle.focus();
      for (let i=0;i<5 && !(await picker.evaluate(el=>el===document.activeElement));i++) {
        await page.keyboard.press('Tab');
      }
      await measure('Tab',true,true);
      if (cycle===1) {
        await select('B2','ArrowDown');
        await shot('open');
        if (list) await select('B2');
        await select('C3','ArrowDown');
        await select('C3','ArrowDown');
        await select('B2','ArrowUp');
      } else if (cycle===2) {
        await select('C3');
        await select('A1','Home');
      } else {
        await select('C3','End');
        await select('C3','End');
      }
      await activate(neighbor);
      other++;
      await measure('neighbor',true);
      const old = await picker.elementHandle();
      phase = 'close'+cycle;
      await activate(toggle);
      await picker.waitFor({state:'detached'});
      await sampleOutside('closed');
      await measure('unmounted',false);
      const stale = await old.evaluate(el => {
        const event = new KeyboardEvent('keydown',{key:'Home',bubbles:true,cancelable:true});
        el.dispatchEvent(event);
        return {connected:el.isConnected, consumed:event.defaultPrevented, options:el.querySelectorAll('[role=option]').length};
      });
      await old.dispose();
      result.detached.push(stale);
      assert.deepEqual(stale,{connected:false,consumed:false,options:0},'Detached picker still active');
      await measure('old node key',false);
      await resources(true);
    }
    await activate(neighbor);
    other++;
    await measure('neighbor when closed',false);
    await sampleOutside('closed');
    await shot('closed');
    await resources(true);
    result.passed = true;
  } catch (error) {
    result.failure = {phase,reason:error.message};
    try {
      await shot('failure');
      if (!result.screens.open && await picker.isVisible()) await shot('open');
      if (await toggle.isVisible() && await page.locator('#panel').count()) await activate(toggle);
      await settle(page);
      if (!(await page.locator('#panel').count())) await shot('closed');
    } catch (e) { result.errors.push(e.message); }
  } finally {
    await context.close();
  }
}

(async () => {
  let browser, problem;
  try {
    if (!/^https?:$/.test(new URL(url).protocol) || new URL(url).pathname!=='/harbor/' ||
        !/^[a-z0-9-]+$/.test(stage) || !['prod','dev'].includes(mode) || !outdir) {
      throw new Error('Usage: node check-harbor.cjs URL/harbor/ stage dev|prod outdir');
    }
    fs.mkdirSync(outdir,{recursive:true});
    browser = await launch();
  } catch (e) { problem=e.message; }
  try {
    for (const width of [1180,320]) {
      const result = {width,stage,mode,engine,version:browser?.version(),passed:false,outside:{},
        steps:[],resources:[],loading:[],errors:[],detached:[],screens:{}};
      if (problem) result.failure = {phase:'setup',reason:problem};
      else {
        try { await exercise(browser,width,result); }
        catch (e) { result.passed=false; result.failure={phase:'browser',reason:e.message}; }
      }
      console.log(JSON.stringify(result));
      if (!result.passed) process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
  }
})();
