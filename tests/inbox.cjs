// node tests/inbox.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const {join,resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine,launch,viewport} = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname,'../skills/bevelbay'), 'assets');
const url = path => pathToFileURL(join(assets,path)).href;
const sheetsFor = theme => ['theme','tools','collections','tree'].map(name=>'themes/'+theme+'/'+name+'.css')
  .concat('examples/inbox.css','examples/inbox-art.css');
const scripts = ['locales/language.js','components/list.js','components/tree.js',
  'examples/inbox-data.js','examples/inbox.js'];
const settle = page => page.evaluate(() => new Promise(done =>
  requestAnimationFrame(() => requestAnimationFrame(() => done()))));

function controls(page, selector) {
  const root = page.locator(selector);
  return {
    page,root,tree:root.locator('[role=tree]'),list:root.locator('[role=listbox]'),
    article:root.locator('article'),button:id=>root.locator('[data-action="'+id+'"]'),
    key:async (...keys) => {
      for (const key of keys) await page.keyboard.press(key);
      await settle(page);
    }
  };
}

async function focus(el) {
  const got = await el.evaluate(node => node.matches(':focus') && node.getClientRects().length
    ? null : document.activeElement.outerHTML.slice(0,140));
  assert.equal(got,null,'Expected visible focus on '+el+', got '+got);
}

async function tabTo(el) {
  for (let i=0; i<16; i++) {
    if (await el.evaluate(node=>node.matches(':focus'))) return;
    await el.page().keyboard.press('Tab');
  }
  assert.fail('Not reachable by Tab: '+el);
}

async function panes(app, tree, list, article) {
  await settle(app.page);
  const visible = await Promise.all([app.tree,app.list,app.article].map(el=>el.isVisible()));
  assert.deepEqual(visible,[tree,list,article],'Unexpected visible panes');
  const overflow = await app.root.evaluate(root => [
    document.documentElement,root,...root.querySelectorAll('[role=tree],[role=listbox],article')
  ].filter(el=>el.getClientRects().length && el.scrollWidth>el.clientWidth+1)
    .map(el=>[el.tagName,el.id,el.scrollWidth,el.clientWidth]));
  assert.deepEqual(overflow,[],'Horizontal overflow');
  const boxes = await app.root.locator('[role=tree]:visible,[role=listbox]:visible,article:visible')
    .evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
  for (const [i,rect] of boxes.entries()) {
    if (i) assert(boxes[i-1].right<=rect.left && boxes[i-1].bottom>rect.top,'Panes must be side by side');
  }
}

async function selected(widget, id, cursor=id) {
  const state = await widget.evaluate(el=>{
    const ref = el.getAttribute('aria-activedescendant');
    const active = ref && document.getElementById(ref);
    const current = Array.from(el.querySelectorAll('[aria-selected=true]'), node=>node.dataset.id);
    if (active && el.matches(':focus')) {
      const row = active.getBoundingClientRect();
      const area = el.getBoundingClientRect();
      if (row.top>=area.bottom || row.bottom<=area.top) return [current,'offscreen'];
    }
    return [current, !ref ? null : active && el.contains(active) && active.getClientRects().length
      ? active.dataset.id : 'invalid reference'];
  });
  assert.deepEqual(state,[id===null?[]:[id],cursor],'Selection and active row on '+widget);
}

// Wait after each keydown so a repeat really reaches the new focus target.
async function heldEnter(app, target) {
  const {page} = app;
  // A final focus check alone misses a transient stop in the reading pane.
  const trace = await target.evaluateHandle(node=>{
    const stops = [];
    const capture = e=>stops.push(e.target===node ? 'target' : e.target.localName);
    document.addEventListener('focusin',capture);
    return ()=>{document.removeEventListener('focusin',capture); return stops;};
  });
  try {
    for (let i=0;i<2;i++) {
      await page.keyboard.down('Enter');
      await settle(page);
      await focus(target);
    }
  } finally { await page.keyboard.up('Enter'); }
  await settle(page);
  await focus(target);
  assert.deepEqual(await trace.evaluate(finish=>finish()),['target']);
  await trace.dispose();
}

async function openExample(page, locale, theme) {
  const {entry,styles,exampleScripts} = theme;
  await page.goto(url(entry)+'?lang='+locale);
  const sheets = await page.locator('link[rel=stylesheet]').evaluateAll(els=>els.map(el=>el.href));
  const files = await page.locator('script[src]').evaluateAll(els=>els.map(el=>el.src));
  assert.deepEqual(sheets,styles.map(url));
  assert.deepEqual(files.sort(),exampleScripts.map(url).sort());
  assert.equal(await page.locator('html').getAttribute('lang'),locale);
  await settle(page);
  return controls(page,'#inbox');
}

async function standalone(page, locale, theme) {
  const app = await openExample(page,'en',theme);
  const {root,list,tree,article,button,key} = app;
  await panes(app,true,true,true);
  for (const role of ['tree','listbox','article']) assert.equal(await root.getByRole(role,{name:/\S/}).count(),1);
  await selected(tree,'inbox');
  await selected(list,'M-01');
  assert(await button('prev').isDisabled());
  await tabTo(list);
  await key('ArrowDown');
  await selected(list,'M-02');
  await key('ArrowDown');
  await selected(list,'M-03');
  await focus(list);
  const message = await article.innerText();
  assert.match(message,/M-03/);
  assert.match(message,/Yao Song/);
  assert.match(message,/6:30/);
  assert.match(await root.innerText(),/3 of 6/);
  await button('prev').click();
  await selected(list,'M-02');
  await button('next').click();
  await selected(list,'M-03');
  await button('read').click();
  await focus(article);
  await key('Escape');
  await focus(list);

  await tree.focus();
  await key('End');
  await selected(tree,'inbox','empty');
  await key('Home','ArrowLeft');
  await selected(tree,'inbox','local');
  assert.equal(await tree.getByRole('treeitem').count(),1);
  await selected(list,'M-03');
  assert.equal(await article.innerText(),message);
  await key('ArrowRight','End','Enter');
  await focus(list);
  await selected(tree,'empty');
  await selected(list,null);
  assert.equal(await list.getByRole('option').count(),0);
  assert.doesNotMatch(await root.innerText(),/M-03|Yao Song|3 of 6|6:30/);
  assert.match(await root.innerText(),/0 messages/);
  assert.match(await article.innerText(),/No message/);
  assert.equal(await article.locator('.bb-inbox-stamp:visible').count(),0);
  for (const id of ['prev','next','read']) assert(await button(id).isDisabled(),id+' must be disabled');
  await key('Enter');
  await focus(list);
  await tree.focus();
  await key('Home','ArrowDown','Enter');
  await focus(list);
  await selected(list,'M-03');
  await page.locator('#language').click();
  await selected(list,'M-03');
  assert.match(await article.innerText(),/宋遥/);
  assert.match(await article.innerText(),/六点半/);
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
}

async function pointerToKeys(page, locale, theme) {
  const {list,key} = await openExample(page,locale,theme);
  await list.locator('[data-id="M-01"]').click();
  await key('ArrowDown');
  await selected(list,'M-02');
  await focus(list);
  assert.equal(await list.locator('[aria-selected=true]').evaluate(el=>getComputedStyle(el).outlineStyle),
    'dotted','The selected message needs a focus ring after a click followed by an arrow key');
}

async function phone(page, locale, theme) {
  const app = await openExample(page,locale,theme);
  const {root,list,article,button,key} = app;
  await panes(app,false,true,false);
  const small = await page.locator('button:visible,[role=option]:visible').evaluateAll(els=>
    els.filter(el=>Math.min(el.offsetWidth,el.offsetHeight)<44).map(el=>el.innerText));
  assert.deepEqual(small,[]);
  await list.getByRole('option',{name:/M-03/}).tap();
  await selected(list,'M-03');
  await panes(app,false,true,false);
  await button('read').tap();
  await panes(app,false,false,true);
  await focus(button('back'));
  const back = await button('back').boundingBox();
  assert(Math.min(back.width,back.height)>=44);
  assert.equal(await root.getByRole('article',{name:/\S/}).count(),1);
  assert.match(await article.innerText(),locale==='en'?/Yao Song/:/宋遥/);
  await button('back').tap();
  await focus(list);
  await heldEnter(app,button('back'));
  await heldEnter(app,list);
  await selected(list,'M-03');
  await key('Enter','Tab');
  await focus(article);
  await key('Escape');
  await focus(list);
  await selected(list,'M-03');
  await button('folders').tap();
  await panes(app,true,false,false);
  await app.tree.getByRole('treeitem',{name:locale==='en'?/Unsorted/:/待整理/}).tap();
  await panes(app,false,true,false);
  await selected(list,null);
  assert(await button('read').isDisabled());
  await button('folders').tap();
  await app.tree.getByRole('treeitem',{name:locale==='en'?/Inbox/:/收件箱/}).tap();
  await selected(list,'M-03');
}

async function host(page,{rootClass,styles},locale='en',height=407) {
  await page.setContent('<!doctype html><body class="'+rootClass+'" style="margin:0">'+
    '<input id="outside" aria-label="Search"><div id="a"></div><div id="b"></div>');
  for (const path of styles) await page.addStyleTag({path:join(assets,path)});
  for (const path of scripts) await page.addScriptTag({path:join(assets,path)});
  const same = await page.evaluate(({locale,height})=>{
    const root = document.getElementById('a');
    root.style.cssText = 'width:968px;height:'+height+'px';
    const data = BevelBay.inboxSample();
    window.inboxA = BevelBay.mountInbox(root,{locale,data,currentId:data.currentId});
    return BevelBay.mountInbox(root) === window.inboxA;
  },{locale,height});
  assert(same,'Repeated mount must reuse the instance');
  await settle(page);
  return controls(page,'#a');
}

async function resize(app,width) {
  await app.root.evaluate((el,w)=>{ el.style.width = w+'px'; },width);
  await settle(app.page);
  assert.equal(await app.root.evaluate(el=>el.clientWidth),width);
}

const scroll = el => el.evaluate(node=>node.scrollTop);
async function changes(page,locale,theme) {
  const app = await host(page,theme);
  const {root,list,article,key,button} = app;
  await page.evaluate(()=>{
    const b = document.getElementById('b');
    b.style.cssText = 'width:968px;height:340px';
    BevelBay.mountInbox(b,{locale:'zh-CN',data:BevelBay.inboxSample()});
  });
  const other = controls(page,'#b');
  await settle(page);
  assert(await page.evaluate(()=>{
    const ids = [...document.querySelectorAll('[id]')].map(el=>el.id);
    return new Set(ids).size === ids.length;
  }),'Duplicate document IDs');
  await button('next').click();
  await selected(list,'M-02');
  await list.focus();
  await key('ArrowDown');
  await selected(list,'M-03');
  await page.evaluate(()=>{
    const data = BevelBay.inboxSample();
    [data.messages[1],data.messages[2]] = [data.messages[2],data.messages[1]];
    inboxA.setData(data);
  });
  await settle(page);
  await focus(list);
  await selected(list,'M-03');
  assert.equal(await list.getByRole('option').nth(1).getAttribute('data-id'),'M-03');
  assert.match(await article.innerText(),/Yao Song/);
  await page.evaluate(()=>{
    const data = BevelBay.inboxSample();
    data.messages.find(m=>m.id==='M-03').body = '<em>New & revised</em>\n\nSecond paragraph.';
    inboxA.setData(data);
  });
  await settle(page);
  await selected(list,'M-03');
  assert.match(await article.innerText(),/<em>New & revised<\/em>\s+Second paragraph\./);
  assert.doesNotMatch(await article.innerText(),/6:30/);
  assert.equal(await article.locator('em').count(),0);
  const before = await root.innerText();
  for (const error of ['duplicate message','duplicate folder','orphan','cycle','missing folder']) {
    const rejected = await page.evaluate(error=>{
      const data = BevelBay.inboxSample();
      const {nodes,messages} = data;
      if (error==='duplicate message') messages.push({...messages[2],folderId:'club'});
      if (error==='duplicate folder') nodes.push({...nodes[1]});
      if (error==='orphan') nodes[1].parentId = 'unknown';
      if (error==='cycle') nodes[0].parentId = nodes[1].id;
      if (error==='missing folder') messages[0].folderId = 'unknown';
      try { inboxA.setData(data); } catch { return true; }
      return false;
    },error);
    assert(rejected,error);
    await settle(page);
    assert.equal(await root.innerText(),before,error);
    await selected(list,'M-03');
    await focus(list);
  }
  await resize(app,296);
  await key('Enter');
  await focus(button('back'));
  await page.evaluate(()=>{
    const data = BevelBay.inboxSample();
    data.messages = data.messages.filter(m=>m.id!=='M-03');
    inboxA.setData(data);
  });
  await panes(app,false,true,false);
  await focus(list);
  assert.doesNotMatch(await root.innerText(),/M-03/);
  const fallback = await list.getByRole('option',{selected:true}).getAttribute('data-id');
  await resize(app,968);
  assert((await article.innerText()).includes(fallback));
  await page.evaluate(()=>{
    const data = BevelBay.inboxSample();
    data.nodes = data.nodes.filter(n=>n.id!=='inbox');
    data.messages = data.messages.filter(m=>m.folderId!=='inbox');
    inboxA.setData(data);
  });
  await settle(page);
  assert.doesNotMatch(await root.innerText(),/M-0[1-6]/);
  await page.evaluate(()=>inboxA.setData({nodes:[],messages:[]}));
  await settle(page);
  await selected(app.tree,null);
  await selected(list,null);
  for (const id of ['prev','next','read']) assert(await button(id).isDisabled());
  await page.evaluate(()=>{
    inboxA.destroy();
    inboxA.destroy();
    window.inboxA = BevelBay.mountInbox(document.getElementById('a'),{locale:'en'});
  });
  await settle(page);
  await button('next').click();
  await selected(list,'M-02');
  await selected(other.list,'M-01');
  assert.match(await other.article.innerText(),/沈青/);
}

async function shortcuts(el,key) {
  const handled = await el.evaluate((node,key)=>['isComposing','altKey','shiftKey','ctrlKey','metaKey'].filter(flag=>
    !node.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,[flag]:true}))),key);
  assert.deepEqual(handled,[],'Unexpectedly handled '+key);
  await focus(el);
}

async function reflow(page,locale,theme) {
  const app = await host(page,theme,locale,locale==='en'?407:230);
  const {tree,list,article,key} = app;
  await list.focus();
  await key('End');
  await selected(list,'M-06');
  await shortcuts(list,'Enter');
  await shortcuts(list,'ArrowUp');
  await selected(list,'M-06');
  for (const target of ['tree','list','article','outside']) {
    if (target==='tree') {
      await tree.focus();
      await key('End');
    } else if (target==='list') await list.focus();
    else if (target==='article') {
      await key('Enter');
      await focus(article);
      await shortcuts(article,'Escape');
      await article.evaluate(el=>{el.scrollTop = (el.scrollHeight-el.clientHeight)*0.45;});
      await settle(page);
    } else await page.locator('#outside').fill('pier');
    const reading = target==='article'||target==='outside';
    for (const width of [968,880,879,600,599,320,296,968]) {
      await resize(app,width);
      const showTree = target==='tree'||width>=880;
      const showList = width>=880 || target==='list' || (reading&&width>=600);
      await panes(app,showTree,showList,reading||width>=600);
      await focus(target==='outside'?page.locator('#outside'):app[target]);
      if (target==='tree') await selected(tree,'inbox','empty');
      if (showList) await selected(list,'M-06');
      if (reading) assert(await scroll(article)>0,target+' lost reading position at '+width);
    }
  }
  assert.equal(await page.locator('#outside').inputValue(),'pier');
  await page.evaluate(()=>inboxA.onVisibility(false));
  await resize(app,0);
  await resize(app,968);
  await page.evaluate(()=>inboxA.onVisibility(true));
  await settle(page);
  await focus(page.locator('#outside'));
  assert(await scroll(article)>0,'Hidden instance lost reading position');
  await list.focus();
  await key('ArrowUp');
  await selected(list,'M-05');
  assert.equal(await scroll(article),0);
  // Removal in a wide layout leaves a visible fallback letter. Narrowing must follow its focus.
  await key('Enter');
  await page.evaluate(()=>{
    const {nodes,messages} = BevelBay.inboxSample();
    inboxA.setData({nodes,messages:messages.filter(m=>m.id!=='M-05')});
  });
  await settle(page);
  await focus(article);
  assert.doesNotMatch(await article.innerText(),/M-05/);
  await resize(app,296);
  await panes(app,false,false,true);
  await focus(article);
}

async function run(browser,theme,name,width,height,touch,test,locale) {
  const page = await browser.newPage({...viewport(width,height,touch),locale:locale==='en'?'zh-CN':'en'});
  page.setDefaultTimeout(3500);
  const errors = [];
  const allowed = [...theme.styles,...theme.exampleScripts,theme.entry].map(url);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',req=>errors.push(req.url()));
  page.on('request',req=>{ if (!allowed.includes(req.url().split('?')[0])) errors.push(req.url()); });
  try {
    await test(page,locale,theme);
    assert.deepEqual(errors,[]);
    console.log(engine,theme.entry,name,'passed');
  } catch (error) {
    console.error(engine,theme.entry,name,errors,error);
    process.exitCode = 1;
  } finally { await page.close(); }
}

(async()=>{
  const browser = await launch();
  try {
    for (const theme of [
      {entry:'examples/inbox.html',rootClass:'rui98',styles:sheetsFor('teal98'),exampleScripts:scripts},
      {entry:'examples/inbox-xp.html',rootClass:'rui-theme-cobaltxp',styles:sheetsFor('cobaltxp'),
        exampleScripts:[...scripts,'themes/cobaltxp/icons.js']}
    ]) {
      await run(browser,theme,'inbox keyboard',1180,760,false,standalone,'en');
      if (theme.rootClass === 'rui-theme-cobaltxp') {
        await run(browser,theme,'inbox pointer to keys',1180,760,false,pointerToKeys,'en');
      }
      await run(browser,theme,'inbox 320 touch',320,568,true,phone,'zh-CN');
      await run(browser,theme,'inbox 360 touch',360,640,true,phone,'en');
      await run(browser,theme,'inbox data and remount',1180,900,false,changes,'en');
      await run(browser,theme,'inbox reflow',1180,760,false,reflow,'en');
      await run(browser,theme,'inbox short reflow',1180,760,false,reflow,'zh-CN');
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
