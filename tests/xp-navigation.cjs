// node tests/xp-navigation.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const {resolve, join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine, launch, viewport} = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'), 'assets');
const css = (page, theme, file) => page.addStyleTag({path:join(assets,'themes',theme,file+'.css')});
const js = (page, file) => page.addScriptTag({path:join(assets,file+'.js')});
const xp = 'cobaltxp', teal = 'teal98';
const roots = {[xp]:'rui-theme-cobaltxp', [teal]:'rui98'};
const menu = `<div class="rui-menubar" aria-label="File">
  <div class="rui-menu-group"><button>File</button><div class="rui-menu" hidden>
    <button data-command="open">Open</button>
    <button data-command="locked" aria-disabled="true">Locked</button>
  </div></div></div>`;
const tree = '<div class="folders" aria-label="相册"></div>';
const tools = `<div class="rui-toolbar" aria-label="Tools">
  <button class="rui-btn" data-command="open">Open</button>
  <button class="rui-btn" data-command="pin" aria-pressed="true">Pin</button></div>`;
const panel = (theme, body) => `<section id="${theme}" class="${roots[theme] || ''}">${body}</section>`;

async function setup(page, html, ...components) {
  await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body{margin:0;display:flex;align-items:start} section{width:320px;max-width:100%;flex:none}</style>${html}`);
  for (const name of components) await js(page, 'components/'+name);
  await page.evaluate(() => {
    window.calls = [];
    for (const section of document.querySelectorAll('section')) {
      const get = name => section.querySelector('.'+name);
      const log = source => id => calls.push([section.id, source, id]);
      if (get('rui-menubar')) BevelBay.createMenuBar(get('rui-menubar'), {onCommand:log('menu')});
      if (get('rui-toolbar')) BevelBay.createToolbar(get('rui-toolbar'), {onCommand:log('tools')});
      if (get('folders')) {
        const folders = BevelBay.createTree(get('folders'), {
          nodes:[{id:'root',parentId:null,label:'Album'}, {id:'a',parentId:'root',label:'海湾'},
            {id:'b',parentId:'root',label:'海湾'}, {id:'c',parentId:null,label:'Harbor'.repeat(10)}],
          currentId:'a', onActivate(id) {
            log('tree')(id);
            if (id !== 'b') folders.setCurrent(id);
          }
        });
      }
    }
  });
}

const focus = async (page, selector) =>
  assert(await page.evaluate(s => document.activeElement.matches(s), selector), 'Expected focus on '+selector);
async function key(page, name, selector) {
  await page.keyboard.press(name);
  if (selector) await focus(page, selector);
}
async function heldEnter(page) {
  for (let i=0; i<3; i++) await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
}
async function protectedArrow(page) {
  assert(await page.evaluate(() => {
    const target = document.activeElement, before = document.body.innerHTML;
    return [{keyCode:229},{isComposing:true},{shiftKey:true}].every(init =>
      target.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true,...init})) &&
      target === document.activeElement && before === document.body.innerHTML);
  }));
}
const paint = locator => locator.evaluate(el => {
  const s = getComputedStyle(el);
  return [s.backgroundColor,s.color,s.backgroundImage,s.boxShadow,s.outline,s.borderTopStyle];
});
const outline = async locator => assert.notEqual(await locator.evaluate(e => getComputedStyle(e).outlineStyle),'none');
const cursor = async (root, active, current) => {
  assert.deepEqual(await root.evaluate(t => {
    const item = document.getElementById(t.getAttribute('aria-activedescendant'));
    return [document.activeElement===t, t.contains(item) && item.dataset.id,
      ...Array.from(t.querySelectorAll('[aria-selected=true]'), e=>e.dataset.id)];
  }), [true,active,current]);
};

async function standaloneMenu(page) {
  await setup(page, panel(xp, menu+'<input>'), 'menubar');
  await css(page,xp,'theme');
  const trigger = '.rui-menu-group > button', popup = page.getByRole('menu');
  const before = await paint(page.locator(trigger));
  await css(page,xp,'menubar');
  assert.notDeepEqual(await paint(page.locator(trigger)), before);
  await key(page,'Tab',trigger);
  await protectedArrow(page);
  await heldEnter(page);
  await focus(page,'[data-command=open]');
  assert.equal(await popup.getAttribute('aria-labelledby'),await page.locator(trigger).getAttribute('id'));
  await outline(page.locator('[data-command=open]'));
  await key(page,'End','[data-command=locked]');
  await key(page,'Enter','[data-command=locked]');
  assert.deepEqual(await page.evaluate(()=>calls),[]);
  await key(page,'Escape',trigger);
  assert(await popup.isHidden());
  await key(page,'ArrowDown','[data-command=open]');
  await heldEnter(page);
  await focus(page,trigger);
  assert.deepEqual(await page.evaluate(()=>calls),[[xp,'menu','open']]);
  await key(page,'ArrowUp','[data-command=locked]');
  await key(page,'Tab','input');
  assert(await popup.isHidden());
}

async function standaloneTree(page) {
  await setup(page,panel(xp,tree),'tree');
  await css(page,xp,'theme');
  const root = page.getByRole('tree'), row = id => root.locator('[data-id='+id+'] .rui-tree-label');
  const before = await paint(root);
  await css(page,xp,'tree');
  assert.notDeepEqual(await paint(root),before);
  await key(page,'Tab','[role=tree]');
  await cursor(root,'a','a');
  await protectedArrow(page);
  await key(page,'ArrowDown');
  await heldEnter(page);
  await cursor(root,'b','a'); // Application rejected the second same-named item.
  await outline(row('b'));
  assert.notDeepEqual(await paint(row('a')),await paint(row('c')));
  await key(page,'ArrowLeft');
  await key(page,'ArrowLeft');
  await cursor(root,'root','a');
  assert(await row('a').isHidden());
  await key(page,'End');
  await heldEnter(page);
  await cursor(root,'c','c');
  assert.deepEqual(await page.evaluate(()=>calls),[[xp,'tree','b'],[xp,'tree','c']]);
  assert(await root.evaluate(el=>el.scrollWidth<=el.clientWidth));
}

// Load each provider first, then reload both while keeping the original consumers.
async function icons(page, order) {
  const load = theme => js(page,'themes/'+theme+'/icons');
  const names = order.map(theme => theme===xp ? 'xpIcon' : 'icon');
  await page.evaluate(()=>{ window.RetroUI={host:true}; });
  await load(order[0]);
  assert(await page.evaluate(([a,b]) => BevelBay===RetroUI && BevelBay.host && typeof BevelBay[a]==='function' &&
    BevelBay[b]===undefined,names));
  await page.evaluate(a => window.firstProvider=BevelBay[a],names[0]);
  await load(order[1]);
  assert(await page.evaluate(a => BevelBay[a]===firstProvider,names[0]));
  await page.evaluate(() => {
    window.original = [BevelBay.icon,BevelBay.xpIcon];
    for (const draw of original) document.body.append(draw('folder'));
  });
  for (const theme of order) await load(theme);
  const checks = await page.evaluate(() => original.map((draw,i) => {
    const fresh = i ? RetroUI.xpIcon : RetroUI.icon;
    const names = ['about','album','start','folder','notes','help','speaker','code','inbox'];
    const sample = draw('folder');
    const markup = sample.outerHTML;
    sample.replaceChildren();
    const sizes = [16,20,28,32].every(size => {
      const all = names.map(name=>fresh(name,size));
      return new Set(all.map(s=>s.innerHTML)).size===names.length && all.every((svg,j) =>
        svg instanceof SVGSVGElement && svg.hasChildNodes() && svg.getAttribute('aria-hidden')==='true' &&
        svg.getAttribute('focusable')==='false' && svg.width.baseVal.value===size && svg.height.baseVal.value===size &&
        svg.outerHTML===draw(names[j],size).outerHTML);
    });
    return sizes && markup===fresh('folder',16).outerHTML && markup===document.querySelectorAll('svg')[i].outerHTML &&
      fresh('unknown',-1).outerHTML===fresh('help').outerHTML;
  }));
  assert.deepEqual(checks,[true,true]);
  assert(await page.evaluate(()=>BevelBay.icon('folder').innerHTML!==BevelBay.xpIcon('folder').innerHTML));
}

const snapshot = root => root.locator('*').evaluateAll(nodes=>nodes.map(el=>{
  const s=getComputedStyle(el), r=el.getBoundingClientRect();
  return [el.className,el.textContent,el.tabIndex,el.getAttribute('aria-selected'),s.display,s.font,s.padding,
    s.color,s.backgroundColor,s.backgroundImage,s.boxShadow,s.border,s.outline,r.x,r.y,r.width,r.height];
}));

async function mixed(page, [first,second]) {
  const body = menu+tools+tree;
  await setup(page,panel(first,body)+panel(second,body)+panel('host',body),'menubar','toolbar','tree');
  const root = id => page.locator('#'+id);
  const load = async theme => {
    for (const name of ['theme','menubar','toolbar','tree']) await css(page,theme,name);
  };
  const outside = await snapshot(root('host')), plain = await snapshot(root(second));
  await load(first);
  assert.deepEqual(await snapshot(root(second)),plain);
  await key(page,'Tab','#'+first+' .rui-menu-group > button');
  await key(page,'ArrowDown','#'+first+' [data-command=open]');
  const open = await snapshot(root(first));
  await load(second);
  assert.deepEqual(await snapshot(root(first)),open);
  await key(page,'Enter','#'+first+' .rui-menu-group > button');
  const neighbor = await snapshot(root(second));
  await key(page,'Tab','#'+first+' .rui-toolbar [data-command=open]');
  await key(page,'ArrowRight','#'+first+' [data-command=pin]');
  await key(page,'Space');
  await key(page,'Tab','#'+first+' .folders');
  await key(page,'End');
  await key(page,'Enter');
  await cursor(root(first).getByRole('tree'),'c','c');
  assert.deepEqual(await snapshot(root(second)),neighbor);
  await key(page,'Tab','#'+second+' .rui-menu-group > button');
  await key(page,'ArrowDown','#'+second+' [data-command=open]');
  await key(page,'Escape','#'+second+' .rui-menu-group > button');
  assert.deepEqual(await page.evaluate(()=>calls),[[first,'menu','open'],[first,'tools','pin'],[first,'tree','c']]);
  assert.deepEqual(await snapshot(root('host')),outside);
}

async function touch(page) {
  await setup(page,panel(xp,menu+tree),'menubar','tree');
  for (const name of ['theme','menubar','tree']) await css(page,xp,name);
  const tap = async selector => {
    const el = page.locator(selector);
    await el.scrollIntoViewIfNeeded();
    assert(await el.evaluate(e=>{
      const r=e.getBoundingClientRect();
      return r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth &&
        e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),selector);
    await el.tap();
  };
  await page.locator('[data-command=open]').evaluate(el=>el.textContent='File'.repeat(20));
  await tap('.rui-menu-group > button');
  await tap('[data-command=open]');
  const toggle = '[data-id=root] > .rui-tree-row > .rui-tree-toggle';
  await tap(toggle);
  assert(await page.locator('[data-id=a]').isHidden());
  await tap(toggle);
  await tap('[data-id=b] .rui-tree-label');
  await cursor(page.getByRole('tree'),'b','a');
  assert.deepEqual(await page.evaluate(()=>calls),[[xp,'menu','open'],[xp,'tree','b']]);
}

const tool = name => '#toolbar [data-command='+name+']';
const item = name => '#menubar [data-command='+name+']';
async function stop(page, id, saved, pressed) {
  const state = await page.evaluate(() => {
    const get = s=>document.querySelector(s);
    const selected = get('#tree [aria-selected=true]');
    return [get('#entry').dataset.id,selected.dataset.id,selected.getAttribute('aria-label')===get('#place').textContent,
      ...get('#position').textContent.match(/\d+/g),get('#saved').textContent.match(/\d+/)[0],
      get('#toolbar [aria-pressed]').getAttribute('aria-pressed'),document.documentElement.scrollWidth<=innerWidth];
  });
  const n = ['bay','pier','sail','jetty','cape','light','stars'].indexOf(id)+1;
  assert.deepEqual(state,[id,id,true,String(n),'7',String(saved),String(pressed),true]);
}

async function journal(page, theme, mobile) {
  const file = theme===xp ? 'navigation-xp.html' : 'navigation.html';
  const lang = mobile ? 'zh-CN' : 'en';
  const el = s=>page.locator(s);
  const url = pathToFileURL(join(assets,'examples',file)).href+'?lang='+lang;
  // Firefox does not report file: requests. Check DOM order, successful loads
  // and the actual behavior of the scene, language, icons and controllers.
  await page.addInitScript(() => {
    window.resourceErrors = [];
    addEventListener('error', e=>resourceErrors.push(e.target.src || e.target.href || e.message),true);
  });
  await page.goto(url);
  const resources = ['theme','tools','menubar','toolbar','tree'].map(n=>'themes/'+theme+'/'+n+'.css');
  resources.push('examples/navigation.css','themes/'+theme+'/icons.js','locales/language.js',
    'components/menubar.js','components/toolbar.js','components/tree.js','examples/scenes.js','examples/navigation.js');
  const used = await page.evaluate(()=>Array.from(document.querySelectorAll('link[rel=stylesheet],script'),
    el=>el.src || (el.sheet && !el.sheet.disabled && el.sheet.href)));
  assert.deepEqual(used,resources.map(r=>pathToFileURL(join(assets,r)).href));
  assert.deepEqual(await page.evaluate(()=>resourceErrors),[]);
  assert(await el('#photo canvas').isVisible());
  assert.equal(await el('html').getAttribute('lang'),lang);
  assert(await el('main.'+roots[theme]).isVisible());
  assert(await page.evaluate(isXP=>{
    const draw = isXP ? BevelBay.xpIcon : BevelBay.icon;
    const icon = document.querySelector('h1 svg');
    return icon.outerHTML===draw('notes',icon.width.baseVal.value).outerHTML && !BevelBay.createDesktop;
  },theme===xp));
  await stop(page,'sail',0,false);
  const initial = await el('#note').innerText();
  const favorite = tool('favorite'), next = tool('next'), jump = item('next-favorite');
  if (mobile) {
    await el(favorite).tap();
    await el(next).tap();
    await stop(page,'jetty',1,false);
    await el('#favorites').tap();
    await el(jump).tap();
    await focus(page,'#favorites');
    await stop(page,'sail',1,true);
    await el('#tree [data-id=cape] > .rui-tree-row > .rui-tree-toggle').tap();
    await cursor(el('#tree'),'cape','sail');
    await el('#language').tap();
  } else {
    await key(page,'Tab','#language');
    await key(page,'Tab','#go');
    await key(page,'ArrowRight','#favorites');
    await key(page,'ArrowUp',jump);
    await key(page,'Enter',jump); // No other favorite to visit yet.
    await key(page,'Escape','#favorites');
    await key(page,'Tab',tool('prev'));
    await key(page,'End',favorite);
    await key(page,'Space',favorite);
    await key(page,'ArrowLeft',next);
    await heldEnter(page);
    await stop(page,'jetty',1,false);
    await key(page,'Shift+Tab','#favorites');
    await key(page,'ArrowUp',jump);
    await key(page,'Enter','#favorites');
    await stop(page,'sail',1,true);
    await key(page,'Tab',next);
    await key(page,'Tab','#tree');
    await key(page,'End');
    await key(page,'ArrowRight');
    await cursor(el('#tree'),'cape','sail');
    for (const target of [next,'#favorites','#language']) await key(page,'Shift+Tab',target);
    await key(page,'Space','#language');
  }
  assert.equal(await el('html').getAttribute('lang'),mobile?'en':'zh-CN');
  assert.notEqual(await el('#note').innerText(),initial);
  await stop(page,'sail',1,true);
  assert(await el('#tree [data-id=stars]').isVisible());
  if (mobile) {
    await el('#tree [data-id=stars] .rui-tree-label').tap();
  } else {
    for (const target of ['#favorites',next,'#tree']) await key(page,'Tab',target);
    await cursor(el('#tree'),'cape','sail');
    await key(page,'ArrowDown');
    await key(page,'Enter','#tree');
    await stop(page,'light',1,false);
    await key(page,'Shift+Tab',next);
    await key(page,'Enter',favorite); // Next disabled itself.
  }
  await stop(page,'stars',1,false);
  assert(await el(next).isDisabled());
  assert.equal(await el(item('last')).getAttribute('aria-disabled'),'true');
  if (!mobile) {
    await key(page,'Shift+Tab','#favorites');
    await key(page,'ArrowUp',jump);
    await key(page,'Enter','#favorites');
    await stop(page,'sail',1,true);
    await key(page,'ArrowDown',item('favorite'));
    await key(page,'Enter','#favorites');
    await stop(page,'sail',0,false);
    await key(page,'ArrowLeft','#go');
    await key(page,'ArrowUp',item('last'));
    await key(page,'ArrowUp',item('first'));
    await key(page,'Enter','#go');
    await stop(page,'bay',0,false);
    assert(await el(tool('prev')).isDisabled());
    assert.equal(await el(item('first')).getAttribute('aria-disabled'),'true');
  }
  await page.reload();
  await stop(page,'sail',0,false);
}

async function run(browser, label, check, mobile=false, forced=false) {
  const page = await browser.newPage({...viewport(mobile?320:1280,mobile?568:800,mobile), forcedColors:forced?'active':'none'});
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  page.on('request',r=>{ if (!r.url().startsWith('file:')) errors.push(r.url()); });
  try {
    assert.equal(await page.evaluate(()=>matchMedia('(forced-colors: active)').matches),forced);
    await check(page);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,label);
  } catch(error) {
    console.error('FAIL',engine,label,errors,error);
    process.exitCode=1;
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    console.log(engine,browser.version());
    for (const order of [[xp,teal],[teal,xp]]) {
      await run(browser,'icons '+order.join(' → '),p=>icons(p,order));
      await run(browser,'mixed '+order.join(' → '),p=>mixed(p,order));
    }
    for (const check of [standaloneMenu,standaloneTree]) {
      await run(browser,check.name,check);
      await run(browser,check.name+' forced colors',check,false,true);
    }
    await run(browser,'320 touch',touch,true);
    for (const theme of [teal,xp]) {
      await run(browser,theme+' journal en → zh-CN',p=>journal(p,theme,false));
      await run(browser,theme+' journal 320 touch zh-CN → en',p=>journal(p,theme,true),true);
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
