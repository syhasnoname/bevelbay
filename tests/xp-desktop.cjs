// node tests/xp-desktop.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {engine, launch, viewport} = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname,'../skills/bevelbay'),'assets');
const xp = 'cobaltxp', teal = 'teal98';
const script = (page,file) => page.addScriptTag({path:join(assets,file+'.js')});
const rect = el => el.evaluate(n=>[n.offsetLeft,n.offsetTop,n.offsetWidth,n.offsetHeight]);
const focused = async el => assert(await el.evaluate(n=>document.activeElement===n),'Focus '+el);
const settle = page => page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));

async function setup(page) {
  await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body{margin:0;display:flex} section{width:620px;height:520px;max-width:100%;flex:none} @media(max-width:620px){section:empty{display:none}}</style>
    <section id="cobaltxp" class="rui-theme-cobaltxp"></section><section id="teal98" class="rui98"></section>`);
  await script(page,'locales/language');
  await script(page,'components/desktop');
  await page.evaluate(() => {
    window.desks = {};
    window.stats = {};
    window.mountDesk = theme => {
      const root = document.getElementById(theme);
      const options = {locale:'en',languageButton:true};
      if (theme==='cobaltxp') options.iconProvider = BevelBay.xpIcon;
      const desk = desks[theme] = BevelBay.createDesktop(root,options);
      if (RetroUI.createDesktop(root)!==desk) throw Error('Duplicate desktop');
      const count = stats[theme] = {mounts:0,destroys:0,locales:[],visibility:[]};
      for (const id of ['a','b','c','d','e']) desk.register({
        id, icon:'notes', width:400, height:300, compactHeight:270,
        title:d=>(d.locale==='en'?'Notes ':'笔记 ')+id, x:64,y:45,resizable:id==='a',
        mount(content,d) {
          count.mounts++;
          const button = document.createElement('button');
          button.append(d.icon('folder'), 'Edit');
          const input = document.createElement('input');
          input.setAttribute('aria-label','Draft');
          content.append(button,input);
          return {
            focus:()=>button.focus({preventScroll:true}),
            onLocaleChange:lang=>count.locales.push([id,lang]),
            onVisibility:(visible,why)=>count.visibility.push([id,visible,why]),
            destroy:()=>count.destroys++
          };
        }
      });
    };
  });
}

async function load(page,theme) {
  const base = 'themes/'+theme+'/';
  for (const name of [base+'theme', theme===xp ? base+'desktop' : 'components/desktop']) {
    await page.addStyleTag({path:join(assets,name+'.css')});
  }
  await script(page,base+'icons');
  await page.evaluate(t=>mountDesk(t),theme);
  return page.locator('#'+theme);
}

async function checkIcons(root) {
  const correct = await root.evaluate(el=>{
    const draw = el.id==='cobaltxp' ? BevelBay.xpIcon : BevelBay.icon;
    const matches = (selector,name,size) => el.querySelector(selector+' svg')?.outerHTML===draw(name,size).outerHTML;
    return matches('.rui-start','start',21) && matches('.rui-shortcut','notes',32) &&
      matches('.rui-menu-item','notes',28) && matches('.rui-task','notes',16) &&
      matches('.rui-titlebar','notes',20) && matches('.rui-content','folder',16);
  });
  assert(correct,'Wrong desktop or application icon');
}

const snapshot = root => root.locator('.rui-desktop, .rui-titlebar, button, input').evaluateAll(nodes=>nodes.map(n=>{
  const s=getComputedStyle(n), r=n.getBoundingClientRect();
  return [n.matches('.rui-desktop') ? null : n.textContent,n.value,n.lang,n.getAttribute('aria-pressed'),s.color,s.backgroundImage,s.backgroundColor,
    s.boxShadow,s.font,s.border,s.padding,r.x,r.y,r.width,r.height];
}));

async function together(page,first,second) {
  const a = await load(page,first);
  await a.locator('.rui-shortcut').first().click();
  await a.locator('input').fill('North');
  await checkIcons(a);
  const initial = await snapshot(a);
  const b = await load(page,second);
  await focused(a.locator('input'));
  assert.deepEqual(await snapshot(a),initial);
  await checkIcons(a);
  await b.locator('.rui-shortcut').first().click();
  await b.locator('input').fill('South');
  await checkIcons(b);
  const neighbor = await snapshot(b);
  const start = a.locator('.rui-start'), menu = a.locator('.rui-start-menu');
  await start.focus();
  await page.keyboard.press('ArrowDown');
  await focused(menu.locator('[data-app=a]'));
  assert.equal(await start.getAttribute('aria-expanded'),'true');
  await page.keyboard.press('ArrowUp');
  await focused(menu.locator('[data-app=e]'));
  await page.keyboard.press('Escape');
  await focused(start);
  assert(await menu.isHidden());
  assert.equal(await start.getAttribute('aria-expanded'),'false');
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const frame = id=>a.locator('.rui-window[data-app='+id+']');
  await focused(frame('b').locator('.rui-content button'));
  assert.equal(await frame('b').locator('.rui-resize').count(),0);
  assert(await frame('a').isVisible());
  await a.locator('.rui-language').click();
  assert.equal(await a.locator('.rui-start').innerText(),'开始');
  assert.equal(await frame('a').getAttribute('aria-label'),'笔记 a');
  assert.match(await frame('a').locator('.rui-resize').getAttribute('aria-label'),/调整/);
  await frame('b').locator('[data-action=close]').click();
  const edit = frame('a').locator('.rui-content button');
  await focused(edit);
  await frame('a').locator('[data-action=minimize]').click();
  await focused(a.locator('.rui-task'));
  await page.keyboard.press('Enter');
  await focused(edit);
  await frame('a').locator('[data-action=close]').click();
  const shortcut = a.locator('.rui-shortcut').first();
  await focused(shortcut);
  assert.equal(await a.locator('.rui-task').count(),0);
  await page.keyboard.press('Enter');
  await focused(edit);
  assert.equal(await frame('a').locator('input').inputValue(),'North');
  const stats = await a.evaluate(el=>{
    const desk=desks[el.id], record=window.stats[el.id];
    desk.destroy();
    desk.destroy();
    return record;
  });
  assert.equal(stats.mounts,2);
  assert.equal(stats.destroys,2);
  assert.deepEqual(stats.locales,[['a','zh-CN'],['b','zh-CN']]);
  assert.deepEqual(stats.visibility.filter(([id])=>id==='a'),[
    ['a',true,'open'],['a',false,'minimize'],['a',true,'restore'],['a',false,'close'],['a',true,'open']
  ]);
  assert.equal(await a.locator('.rui-desktop').count(),0);
  await a.evaluate(el=>{mountDesk(el.id);desks[el.id].open('a');});
  assert.equal(await a.locator('input').inputValue(),'');
  await checkIcons(a);
  assert.deepEqual(await snapshot(b),neighbor);
}

async function drag(page,el,dx,dy) {
  const r=await el.boundingBox();
  const x=Math.floor(r.x+r.width/2), y=Math.floor(r.y+r.height/2);
  await page.mouse.move(x,y);
  await page.mouse.down();
  try { await page.mouse.move(x+dx,y+dy,{steps:4}); }
  finally { await page.mouse.up(); }
  await settle(page);
}

async function windows(page,theme) {
  const root=await load(page,theme);
  const one=root.locator('.rui-window[data-app=a]'), two=root.locator('.rui-window[data-app=b]');
  const edit=one.locator('.rui-content button'), grip=one.locator('.rui-resize');
  const zoom=one.locator('[data-action=maximize]');
  await root.locator('.rui-shortcut').first().click();
  await focused(edit);
  await page.keyboard.press('Shift+ArrowRight');
  assert.deepEqual(await rect(one),[80,45,400,300]);
  await page.keyboard.press('Tab');
  await focused(one.locator('input'));
  await page.keyboard.press('Shift+ArrowRight');
  assert.deepEqual(await rect(one),[80,45,400,300]);
  await page.keyboard.press('Tab');
  await focused(grip);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await focused(edit);
  assert.deepEqual(await rect(one),[80,45,400,316]);
  await drag(page,one.locator('.rui-title'),20,10);
  assert.deepEqual(await rect(one),[100,55,400,316]);
  await drag(page,grip,-160,-130);
  assert.deepEqual(await rect(one),[100,55,304,220]);
  await drag(page,grip,60,60);
  const wide=[100,55,364,280];
  assert.deepEqual(await rect(one),wide);
  await zoom.click();
  assert(await grip.isHidden());
  assert.equal(await zoom.getAttribute('aria-label'),'Restore');
  assert.deepEqual(await rect(one),await rect(root.locator('.rui-workspace')));
  await zoom.click();
  assert.deepEqual(await rect(one),wide);
  await root.evaluate(el=>desks[el.id].open('b'));
  // Cross the container breakpoint in both directions on the same wide page.
  for (const w of [561,560,559,320,559,560,561]) {
    await root.evaluate((el,w)=>el.style.width=w+'px',w);
    await settle(page);
    assert.equal(await one.isVisible(),w>560);
    await focused(two.locator('.rui-content button'));
    const [x,y,width,height]=await rect(two);
    assert(x>=0 && y>=0 && x+width<=w);
    assert.equal(height,w>560?300:270);
    if (w===320) {
      await root.locator('.rui-task[data-app=a]').click();
      await focused(edit);
      assert.equal((await rect(one))[2],304);
      await page.keyboard.press('Shift+ArrowLeft');
      await root.locator('.rui-task[data-app=b]').click();
    }
  }
  assert.deepEqual(await rect(one),wide);
  assert.deepEqual(await root.evaluate(el=>stats[el.id].visibility.filter(([id])=>id==='a')),[
    ['a',true,'open'],['a',false,'cover'],['a',true,'open'],['a',false,'cover'],['a',true,'reveal']
  ]);
}

async function overflow(page,forced) {
  const root=await load(page,xp);
  const tap=async selector=>{
    const button=root.locator(selector);
    assert(await button.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.width>=44 && r.height>=44 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),selector);
    await button.tap();
  };
  await tap('.rui-start');
  await tap('.rui-menu-item[data-app=a]');
  await tap('[data-action=maximize]');
  assert(await root.locator('.rui-resize').isHidden());
  await tap('[data-action=maximize]');
  await tap('.rui-resize');
  await tap('.rui-language');
  assert.equal(await root.locator('.rui-desktop').getAttribute('lang'),'zh-CN');
  await root.evaluate(el=>['b','c','d','e'].forEach(id=>desks[el.id].open(id)));
  const tasks=root.locator('.rui-tasks');
  const visible=async id=>{
    await settle(page);
    const selected=tasks.locator('[aria-pressed=true]');
    assert.equal(await selected.getAttribute('data-app'),id);
    assert(await selected.evaluate(el=>{
      const t=el.parentElement,outer=t.getBoundingClientRect(),r=el.getBoundingClientRect();
      return t.scrollWidth>t.clientWidth && r.left>=outer.left-1 && r.right<=outer.right+1 &&
        !scrollX && !scrollY;
    }),'Only the task strip should scroll and reveal '+id);
    if (forced) assert.equal(await selected.evaluate(el=>getComputedStyle(el).borderStyle),'double');
  };
  await visible('e');
  await tap('.rui-task[data-app=e]');
  await visible('d');
  await tap('.rui-start');
  await tap('.rui-menu-item[data-app=a]');
  await visible('a');
  assert.equal(await tasks.evaluate(el=>el.scrollLeft),0);
  await focused(root.locator('.is-active .rui-content button'));
  await tap('.is-active [data-action=close]');
  await visible('d');
}

async function run(browser,label,test,mobile=false,forced=false) {
  const page=await browser.newPage({...viewport(mobile?320:1280,mobile?568:760,mobile),
    forcedColors:forced?'active':'none'});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('request',r=>errors.push(r.url()));
  page.on('pageerror',e=>errors.push(e.message));
  try {
    await setup(page);
    assert.equal(await page.evaluate(()=>matchMedia('(forced-colors: active)').matches),forced);
    await test(page);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,label);
  } catch(error) {
    process.exitCode=1;
    console.error('FAIL',engine,label,errors,error);
  } finally { await page.close(); }
}

(async()=>{
  const browser=await launch();
  try {
    console.log(engine,browser.version());
    for (const [a,b] of [[xp,teal],[teal,xp]]) {
      await run(browser,a+' then '+b,p=>together(p,a,b));
      await run(browser,a+' windows and breakpoints',p=>windows(p,a));
    }
    await run(browser,'320 touch tasks',p=>overflow(p,false),true);
    await run(browser,'320 touch tasks forced colors',p=>overflow(p,true),true,true);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
