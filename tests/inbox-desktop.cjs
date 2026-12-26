// node tests/inbox-desktop.cjs [path to the extracted bevelbay Skill]
const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine,launch,viewport} = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname,'../skills/bevelbay'),'assets');
const title = locale => locale==='en' ? 'Bay Mail' : '海湾信箱';

// Workspace resize can schedule another layout inside the window.
const settle = page => page.evaluate(()=>new Promise(done=>
  requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
async function key(page,...keys) {
  for (const k of keys) await page.keyboard.press(k);
  await settle(page);
}

function mail(page) {
  const frame = page.locator('.rui-window[data-app=inbox]');
  return {
    page,frame,list:frame.getByRole('listbox'),tree:frame.getByRole('tree'),
    article:frame.getByRole('article'),handle:frame.locator('.rui-resize'),
    button:id=>frame.locator('[data-action="'+id+'"]'),
    task:page.locator('.rui-task[data-app=inbox]'),
    shortcut:page.locator('.rui-shortcut[data-app=inbox]'),
    other:page.locator('.rui-window[data-app=notes]'),
    workspace:page.locator('.rui-workspace')
  };
}

async function setup(page,locale,touch) {
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<body style="margin:0"><main class="rui98" id="desk" style="height:'+(touch?'100vh':'620px')+'"></main>'+
    (touch?'':'<aside class="rui98" style="width:680px;height:238px"></aside>'));
  for (const name of ['themes/teal98/theme','themes/teal98/tools','themes/teal98/collections','themes/teal98/tree',
    'components/desktop','examples/inbox','examples/inbox-art']) await page.addStyleTag({path:join(assets,name+'.css')});
  for (const name of ['locales/language','themes/teal98/icons','components/desktop','components/list','components/tree',
    'examples/inbox-data','examples/inbox']) await page.addScriptTag({path:join(assets,name+'.js')});
  const descriptor = await page.evaluate(locale=>{
    const {bayMail,createDesktop,mountInbox} = BevelBay;
    const {id,icon,width,height,compactHeight,resizable} = bayMail;
    const aside = document.querySelector('aside');
    if (aside) window.sibling = mountInbox(aside,{locale:'zh-CN'});
    window.makeDesk = ()=>{
      const desk = createDesktop(document.querySelector('#desk'),{locale,languageButton:true});
      desk.register(bayMail);
      desk.register({id:'notes',title:'Notes',mount(root) {
        const input = document.createElement('input');
        input.id = 'memo';
        input.setAttribute('aria-label','Notes');
        root.append(input);
        return {focus:()=>input.focus()};
      }});
      return desk;
    };
    window.desk = makeDesk();
    return {id,icon,width,height,compactHeight,resizable};
  },locale);
  assert.deepEqual(descriptor,{id:'inbox',icon:'inbox',width:976,height:448,compactHeight:448,resizable:true});
  const app = mail(page);
  if (touch) await app.shortcut.tap();
  else {
    await app.shortcut.focus();
    await page.keyboard.press('Enter');
  }
  await settle(page);
  await active(app,locale);
  await focus(app.list);
  await selected(app.list,'M-01');
  return app;
}

async function focus(el) {
  assert(await el.evaluate(node=>node.matches(':focus')&&node.getClientRects().length>0),'Expected focus on '+el);
}

async function active({page,task,frame},locale) {
  await settle(page);
  assert.equal(await page.getByRole('dialog',{name:title(locale),exact:true}).count(),1);
  assert.equal(await task.getAttribute('aria-pressed'),'true');
  assert.equal(await frame.locator('.bb-inbox').count(),1);
  assert.equal(await frame.locator('.bb-inbox').getAttribute('lang'),locale);
  assert(await frame.evaluate(el=>el.classList.contains('is-active')));
  const duplicates = await page.locator('[id]').evaluateAll(els=>els.length-new Set(els.map(el=>el.id)).size);
  assert.equal(duplicates,0);
}

async function selected(el,id,cursor=id) {
  const state = await el.evaluate(root=>{
    const row = root.ownerDocument.getElementById(root.getAttribute('aria-activedescendant'));
    const active = row && root.contains(row) && row.getClientRects().length ? row.dataset.id : null;
    const ids = [...root.querySelectorAll('[aria-selected=true]')].map(n=>n.dataset.id);
    return [ids,active];
  });
  assert.deepEqual(state,[id?[id]:[],cursor]);
}

async function visibleRow(app,id) {
  await selected(app.list,id);
  const metrics = await app.list.evaluate(el=>{
    const row = el.querySelector('[aria-selected=true]').getBoundingClientRect();
    const pane = el.getBoundingClientRect();
    return {visible:row.bottom>pane.top+1 && row.top<pane.bottom-1,top:el.scrollTop};
  });
  assert(metrics.visible,id+' is scrolled out of view');
  return metrics.top;
}

async function size(page,w,h) {
  await page.locator('#desk').evaluate((el,[w,h])=>Object.assign(el.style,{width:w+'px',height:h+'px'}),[w,h]);
  await settle(page);
}

async function setPassage(app) {
  await app.article.evaluate(el=>{
    const p = [...el.querySelectorAll('p')].find(n=>/missing reel|丢的那卷胶片/.test(n.innerText));
    el.scrollTop += p.getBoundingClientRect().top-el.getBoundingClientRect().top+7;
  });
  await settle(app.page);
  await passage(app);
}

async function passage(app) {
  const state = await app.article.evaluate(el=>{
    const p = [...el.querySelectorAll('p')].find(n=>/missing reel|丢的那卷胶片/.test(n.innerText));
    const rect = p?.getBoundingClientRect();
    const pane = el.getBoundingClientRect();
    return {id:el.innerText.includes('M-06'),top:el.scrollTop,
      inView:!!rect && rect.bottom>pane.top && rect.top<pane.bottom};
  });
  assert(state.id && state.top>0 && state.inView,'Lost M-06 passage '+JSON.stringify(state));
}

async function lifecycle(app) {
  const {page,list,tree,frame,button,task,other,article} = app;
  const memo = page.locator('#memo');
  const independent = page.locator('aside [role=listbox]');
  await independent.focus();
  await key(page,'ArrowDown');
  await list.focus();
  await key(page,'ArrowDown','ArrowDown');
  await selected(list,'M-03');
  assert.match(await article.innerText(),/Yao Song/);
  await tree.focus();
  await key(page,'End');
  await selected(tree,'inbox','empty');
  await button('minimize').click();
  assert(await frame.isHidden());
  await task.click();
  await active(app,'en');
  await focus(tree);
  await selected(tree,'inbox','empty');
  await selected(list,'M-03');
  await key(page,'Enter');
  await focus(list);
  await selected(tree,'empty');
  await selected(list,null);
  assert(await button('read').isDisabled());
  await tree.focus();
  await key(page,'Home','ArrowDown','Enter');
  await selected(list,'M-03');

  await size(page,1130,330);
  await key(page,'End');
  const saved = await visibleRow(app,'M-06');
  assert(saved>0);
  await page.evaluate(()=>desk.open('notes'));
  await memo.fill('Draft');
  assert(await frame.isVisible(),'Wide background window should stay visible');
  assert.equal(await other.locator('.rui-resize').count(),0);
  await size(page,510,345);
  assert(await frame.isHidden(),'Compact background window should be hidden');
  await page.evaluate(()=>desk.setLocale('zh-CN'));
  await focus(memo);
  await task.click();
  await active(app,'zh-CN');
  await focus(list);
  assert(await visibleRow(app,'M-06')>0);
  await key(page,'Enter');
  await focus(button('back'));
  await key(page,'Tab');
  await focus(article);
  await setPassage(app);
  await task.click();
  assert(await frame.isHidden());
  await focus(memo);
  await size(page,1130,330);
  await page.evaluate(()=>desk.setLocale('en'));
  await focus(memo);
  assert(await frame.isHidden());
  await task.click();
  await active(app,'en');
  await focus(article);
  await passage(app);
  await key(page,'Escape');
  await focus(list);
  const restored = await visibleRow(app,'M-06');
  assert(Math.abs(restored-saved)<=2,'List offset '+saved+' became '+restored);
  await key(page,'Enter');
  await setPassage(app);
  await button('close').click();
  assert.equal(await task.count(),0);
  await focus(memo);
  await size(page,350,370);
  await page.evaluate(()=>desk.setLocale('zh-CN'));
  await focus(memo);
  await page.evaluate(()=>desk.open('inbox'));
  await active(app,'zh-CN');
  await focus(article);
  await passage(app);
  await key(page,'Escape');
  await focus(list);
  await visibleRow(app,'M-06');
  assert.equal(await memo.inputValue(),'Draft');
  await selected(independent,'M-02');
  assert.match(await page.locator('aside article').innerText(),/林舟/);
}

async function geometry(app) {
  await settle(app.page);
  const frame = await app.frame.boundingBox();
  const area = await app.workspace.boundingBox();
  assert(frame && frame.x>=area.x && frame.y>=area.y &&
    frame.x+frame.width<=area.x+area.width+1 && frame.y+frame.height<=area.y+area.height+1,
    'Outside workspace '+JSON.stringify({frame,area}));
  const over = await app.frame.evaluate(el=>[document.documentElement,el,...el.querySelectorAll(
    '.rui-content,.bb-inbox,[role=listbox],[role=tree],article')]
    .filter(n=>n.clientWidth && n.scrollWidth>n.clientWidth+1).map(n=>n.className));
  assert.deepEqual(over,[],'Horizontal overflow');
  return frame;
}

async function drag(app,dx,dy) {
  const grip = await app.handle.boundingBox();
  assert(grip && grip.width>0 && grip.height>0,'Resize grip must be visible');
  const x = Math.floor(grip.x+grip.width/2);
  const y = Math.floor(grip.y+grip.height/2);
  const {mouse} = app.page;
  // Keep the pointer inside the browser while the window reaches the workspace edge.
  const viewport = app.page.viewportSize();
  assert(x+dx>=0 && x+dx<viewport.width && y+dy>=0 && y+dy<viewport.height);
  await mouse.move(x,y);
  await mouse.down();
  try { await mouse.move(x+dx,y+dy,{steps:4}); }
  finally { await mouse.up(); }
  return geometry(app);
}

async function resizing(app) {
  const {page,list,article,tree,button,workspace,handle} = app;
  const initial = await geometry(app);
  assert.deepEqual([initial.width,initial.height],[976,448]);
  await key(page,'Shift+ArrowRight');
  const moved = {...initial,x:initial.x+16};
  assert.deepEqual(await geometry(app),moved);
  await selected(list,'M-01');
  await key(page,'End','Enter');
  await focus(article);
  await setPassage(app);
  await key(page,'Tab');
  await focus(handle);
  assert.match(await handle.getAttribute('aria-label'),/resize/i);
  await key(page,'ArrowLeft','ArrowUp');
  assert.deepEqual(await geometry(app),{...moved,width:960,height:432});
  await key(page,'ArrowRight','ArrowDown');
  assert.deepEqual(await geometry(app),moved);
  await key(page,'Escape');
  await focus(article);
  await passage(app);
  assert.deepEqual(await drag(app,-368,-120),{...moved,width:608,height:328});
  assert(!await tree.isVisible() && await list.isVisible());
  await passage(app);
  assert.equal((await drag(app,-1,0)).width,607);
  assert(!await tree.isVisible() && !await list.isVisible());
  await passage(app);
  const minimum = await drag(app,-400,-170);
  assert.deepEqual(minimum,{...moved,width:304,height:220});
  await passage(app);
  await button('maximize').click();
  assert.deepEqual(await geometry(app),await workspace.boundingBox());
  assert(await handle.isHidden());
  await passage(app);
  await button('maximize').click();
  assert.deepEqual(await geometry(app),minimum);
  assert(await handle.isVisible());
  await passage(app);
  const area = await workspace.boundingBox();
  const grip = await handle.boundingBox();
  const large = await drag(app,page.viewportSize().width-2-Math.floor(grip.x+grip.width/2),420);
  assert.deepEqual(large,{...moved,width:area.x+area.width-moved.x,height:area.y+area.height-moved.y});
  assert(await tree.isVisible() && await list.isVisible());
  await passage(app);
  await size(page,298,250);
  const tiny = await geometry(app);
  assert(tiny.width<=298 && tiny.height<220);
  await size(page,1220,620);
  assert.deepEqual(await geometry(app),large);
  await page.evaluate(()=>desk.setLocale('zh-CN'));
  assert.match(await handle.getAttribute('aria-label'),/调整/);
}

async function remount(app,locale) {
  const {page,list,button,article,frame} = app;
  const sibling = page.locator('aside [role=listbox]');
  await sibling.focus();
  await key(page,'ArrowDown','ArrowDown');
  await list.focus();
  await key(page,'End','Enter');
  await setPassage(app);
  await page.evaluate(()=>{
    const host = document.getElementById('desk');
    host.style.width='360px';
    const old = desk;
    old.destroy();
    old.destroy();
    if (host.childElementCount) throw new Error('Desktop survived destroy');
    host.style.width='100%';
    window.desk = makeDesk();
    desk.open('inbox');
    old.setLocale('en');
    old.destroy();
  });
  await active(app,locale);
  await focus(list);
  await selected(list,'M-01');
  assert.equal(await article.evaluate(el=>el.scrollTop),0);
  await button('next').click();
  await selected(list,'M-02');
  await key(page,'ArrowDown');
  await selected(list,'M-03');
  await key(page,'Enter');
  await focus(article);
  assert.match(await article.innerText(),/宋遥/);
  await page.evaluate(()=>{desk.close('inbox');desk.open('inbox');desk.open('inbox');});
  await active(app,locale);
  await focus(article);
  assert.equal(await frame.count(),1);
  assert.equal(await app.task.count(),1);
  await key(page,'Escape','ArrowDown');
  await selected(list,'M-04');
  await selected(sibling,'M-03');
  await page.evaluate(()=>{desk.destroy();desk.destroy();});
  assert.equal(await page.locator('.rui-desktop').count(),0);
  await sibling.focus();
  await key(page,'ArrowDown');
  await selected(sibling,'M-04');
}

async function phone(app,locale) {
  const {page,list,article,button,task,frame,handle,shortcut} = app;
  const normal = await geometry(app);
  assert.equal(normal.height,448);
  assert(normal.width>=304);
  const grip = await handle.boundingBox();
  assert(grip && Math.min(grip.width,grip.height)>=44);
  await list.getByRole('option',{name:/M-03/}).tap();
  await selected(list,'M-03');
  assert(await article.isHidden());
  await button('read').tap();
  await focus(button('back'));
  assert.match(await article.innerText(),locale==='en'?/Yao Song/:/宋遥/);
  await button('back').tap();
  await focus(list);
  await list.getByRole('option',{name:/M-06/}).tap();
  assert(await visibleRow(app,'M-06')>0);
  await button('read').tap();
  await key(page,'Tab');
  await focus(article);
  await setPassage(app);
  await button('maximize').tap();
  assert.deepEqual(await geometry(app),await app.workspace.boundingBox());
  assert(await handle.isHidden());
  await passage(app);
  await button('maximize').tap();
  assert.deepEqual(await geometry(app),normal);
  await button('minimize').tap();
  assert(await frame.isHidden());
  await page.locator('.rui-language').tap();
  await task.tap();
  const next = locale==='en'?'zh-CN':'en';
  await active(app,next);
  await focus(article);
  await passage(app);
  await button('close').tap();
  assert.equal(await task.count(),0);
  await shortcut.tap();
  await active(app,next);
  await focus(article);
  await passage(app);
  await button('back').tap();
  await focus(list);
  await visibleRow(app,'M-06');
  await geometry(app);
}

async function check(browser,test,locale='en',width=1220,height=900,touch=false) {
  const page = await browser.newPage({...viewport(width,height,touch),locale});
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  page.on('request',r=>{if (!r.url().startsWith(pathToFileURL(assets+'/').href)) errors.push(r.url());});
  try {
    const app = await setup(page,locale,touch);
    await test(app,locale);
    assert.deepEqual(errors,[]);
    console.log(engine,'inbox desktop',test.name,locale,width,'passed');
  } catch (error) {
    console.error(engine,test.name,locale,width,errors,error);
    process.exitCode=1;
  } finally { await page.close(); }
}

(async()=>{
  const browser = await launch();
  try {
    await check(browser,lifecycle);
    await check(browser,resizing);
    await check(browser,remount,'zh-CN');
    await check(browser,phone,'zh-CN',320,568,true);
    await check(browser,phone,'en',360,640,true);
  } finally { await browser.close(); }
})().catch(error=>{ console.error(error); process.exitCode=1; });
