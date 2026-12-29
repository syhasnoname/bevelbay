// node tests/teal-focus.cjs [path to the extracted bevelbay Skill]
'use strict';
const assert = require('node:assert/strict');
const {join,resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine,launch,viewport} = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname,'../skills/bevelbay'),'assets');

const boxes = nodes => nodes.evaluateAll(items=>items.map(n=>[n.offsetLeft,n.offsetTop,n.offsetWidth,n.offsetHeight]));
const key = (page,k) => page.keyboard.press(k);

async function radios(page, touch, forced) {
  const inputs = page.locator('[name=order]');
  const before = await boxes(inputs);
  const check = async (selected, focused=true) => {
    const states = await inputs.evaluateAll(nodes=>nodes.map(n=>{
      const s = getComputedStyle(n);
      return {checked:n.checked, focus:n===document.activeElement, visible:n.matches(':focus-visible'),
        outline:s.outlineStyle, width:parseFloat(s.outlineWidth), native:s.appearance!=='none',
        dot:getComputedStyle(n,'::before').content};
    }));
    assert.equal(states.length,2);
    for (const [i,r] of states.entries()) {
      assert.equal(r.checked,i===selected);
      assert.equal(r.focus,focused && r.checked);
      assert.equal(r.outline!=='none' && r.width>0,r.focus,'Radio focus '+JSON.stringify(r));
      if (forced) assert(r.native,'Keep the native forced-color radio');
      else if (r.checked) assert.notEqual(r.dot,'none','Missing checked dot');
    }
    assert.deepEqual(await boxes(inputs),before);
  };
  await page.locator('[name=seconds]').focus();
  await key(page,'Tab');
  await check(0);
  await key(page,'ArrowRight');
  await check(1);
  await key(page,'ArrowLeft');
  await check(0);
  await key(page,'Tab');
  await check(0,false);
  if (touch) {
    assert(before.every(([, ,w,h])=>w>=44 && h>=44));
    await inputs.last().tap();
    assert(await inputs.last().isChecked());
  }
}

async function listKeys(page,list,prefix,touch,forced) {
  const rows = list.getByRole('option');
  const before = await boxes(rows);
  const check = async (id,focused=true) => {
    const state = await list.evaluate(el=>{
      const selected = [...el.querySelectorAll('[aria-selected=true]')];
      const row = selected[0], s = getComputedStyle(row);
      return {focus:el===document.activeElement,visible:el.matches(':focus-visible'),
        ids:selected.map(n=>n.dataset.id), active:document.getElementById(el.getAttribute('aria-activedescendant'))===row,
        outline:s.outlineStyle, width:parseFloat(s.outlineWidth), color:s.outlineColor, background:s.backgroundColor,
        stale:[...el.querySelectorAll('[aria-selected=false]')].some(n=>getComputedStyle(n).outlineStyle==='dotted')};
    });
    assert.equal(state.focus,focused);
    assert.deepEqual(state.ids,[prefix+id]);
    assert(state.active && !state.stale);
    // Forced colors use a solid selection marker after blur, distinct from keyboard focus.
    assert.equal(state.outline,focused?'dotted':forced?'solid':'none','List focus '+list+' '+JSON.stringify(state));
    if (focused) assert(state.width>0 && state.color!==state.background);
    assert.deepEqual(await boxes(rows),before);
  };
  if (touch) {
    assert(before.every(([, ,w,h])=>w>=44 && h>=44));
    await rows.first().tap();
  } else await rows.first().click();
  await key(page,'ArrowDown');
  await check('02');
  await key(page,'ArrowUp');
  await check('01');
  await key(page,'ArrowDown');
  await page.locator('#language').focus();
  await check('02',false);
}

// Add Teal98 beside a running XP root and plain host controls, without application CSS.
async function isolated(page,touch,forced) {
  const group = id => '<input type="radio" class="rui-radio" name="'+id+'" checked>'+
    '<input type="radio" class="rui-radio" name="'+id+'" disabled>'+
    '<input type="radio" class="rui-radio" name="'+id+'"><div class="list"></div>';
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<button id="language">Outside</button><div id="plain">'+group('plain')+'</div>'+
    '<div class="rui-theme-cobaltxp">'+group('xp')+'</div>'+
    '<div class="rui98"><div><input type="radio"></div><input type="checkbox" class="rui-check" checked>'+group('teal')+'</div>');
  async function styles(theme) {
    for (const file of ['theme','forms','collections']) {
      await page.addStyleTag({path:join(assets,'themes',theme,file+'.css')});
    }
  }
  await styles('cobaltxp');
  await page.addScriptTag({path:join(assets,'components/list.js')});
  await page.evaluate(()=>{
    for (const root of document.querySelectorAll('.list')) {
      BevelBay.createList(root,{items:[{id:'A01',label:'First'},{id:'A02',label:'Second'}]});
    }
  });
  // Exercise the base XP list before Teal98 loads. Application CSS used to mask missing focus.
  await listKeys(page,page.locator('.rui-theme-cobaltxp .list'),'A',touch,forced);
  const neighbors = page.locator('#plain *, .rui-theme-cobaltxp *, .rui98 input:not([class])');
  const snapshot = () => neighbors.evaluateAll(nodes=>nodes.map(n=>{
    const s=getComputedStyle(n),r=n.getBoundingClientRect();
    return [r.x,r.y,r.width,r.height,s.outline,s.background,s.color,s.appearance,n.checked,n===document.activeElement];
  }));
  await page.locator('[name=xp]').first().focus();
  const before = await snapshot();
  await styles('teal98');
  assert.deepEqual(await snapshot(),before);
  const radios = page.locator('[name=teal]');
  await page.locator('.rui-check').focus();
  await key(page,'Tab');
  await key(page,'ArrowRight');
  assert(await radios.last().evaluate(n=>n.checked && n.matches(':focus') && getComputedStyle(n).outlineStyle!=='none'));
  assert(await radios.nth(1).evaluate(n=>n.disabled && !n.checked && getComputedStyle(n).outlineStyle==='none'));
  assert(await page.locator('.rui-check').isChecked());
  await listKeys(page,page.locator('.rui98 .list'),'A',touch,forced);
}

(async()=>{
  const browser = await launch();
  console.log(engine,browser.version());
  try {
    for (const mode of ['wide','forced','touch']) {
      const touch = mode==='touch', forced = mode==='forced';
      const page = await browser.newPage({...viewport(touch?320:1180,810,touch),forcedColors:forced?'active':'none'});
      page.setDefaultTimeout(3500);
      const errors = [];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(!r.url().startsWith('file:')) errors.push(r.url());});
      try {
        assert.equal(await page.evaluate(()=>matchMedia('(forced-colors: active)').matches),forced);
        for (const name of ['isolated','preferences','files','inbox','preferences-xp','files-xp','inbox-xp']) {
          try {
            if (name==='isolated') await isolated(page,touch,forced);
            else {
              await page.goto(pathToFileURL(join(assets,'examples',name+'.html')).href+'?lang='+(touch?'zh-CN':'en'));
              if (name.startsWith('preferences')) await radios(page,touch,forced);
              else await listKeys(page,page.getByRole('listbox'),name.startsWith('files')?'P-':'M-',touch,forced);
            }
            assert.deepEqual(errors.splice(0),[]);
            console.log('PASS',engine,mode,name);
          } catch (e) {
            console.error('FAIL',engine,mode,name,errors.splice(0),e);
            process.exitCode=1;
          }
        }
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
