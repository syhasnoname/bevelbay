// node tests/xp-apps.cjs [path to the extracted bevelbay Skill]
const assert = require('node:assert/strict');
const {join,resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine,launch,viewport} = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname,'../skills/bevelbay'),'assets');
const url = pathToFileURL(join(assets,'examples/index-xp.html')).href;
const apps = ['about','album','files','inbox'];

// Workspace resize, pane layout and scroll restoration run in successive frames.
const settle = page => page.evaluate(()=>new Promise(done=>
  requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));

async function focus(node) {
  assert(await node.evaluate(el=>el.matches(':focus') && !!el.getClientRects().length),'Expected focus on '+node);
}

async function selected(list,id) {
  const state = await list.evaluate(el=>{
    const selected = [...el.querySelectorAll('[aria-selected=true]')];
    const row = document.getElementById(el.getAttribute('aria-activedescendant'));
    const r = row?.getBoundingClientRect(), box = el.getBoundingClientRect();
    return [selected.map(item=>item.dataset.id),row===selected[0] && r.bottom>box.top && r.top<box.bottom];
  });
  assert.deepEqual(state,[[id],true]);
}

async function desktop(page,locale) {
  assert.equal(await page.locator('html').getAttribute('lang'),locale);
  const titles = locale==='en' ? ['About Me','Summer Album - Picture Viewer','File Manager','Bay Mail'] :
    ['关于我','夏日相册 - 图片查看器','文件管理器','海湾信箱'];
  assert.deepEqual(await page.locator('.rui-task').evaluateAll(nodes=>nodes.map(n=>n.dataset.app).sort()),apps);
  const problems = await page.locator('#desktop.rui-theme-cobaltxp').evaluate((root,{apps,titles})=>{
    const errors = [];
    const icon = (selector,name,size)=>{
      if (root.querySelector(selector+' svg')?.outerHTML!==BevelBay.xpIcon(name,size).outerHTML) errors.push(selector);
    };
    apps.forEach((id,i)=>{
      const q = '[data-app='+id+']', name = id==='files' ? 'folder' : id;
      icon('.rui-shortcut'+q,name,32);
      icon('.rui-menu-item'+q,name,28);
      icon('.rui-task'+q,name,16);
      icon('.rui-window'+q+' .rui-titlebar',name,20);
      if (root.querySelector('.rui-window'+q).getAttribute('aria-label')!==titles[i] ||
          root.querySelector('.rui-task'+q).title!==titles[i]) errors.push(id);
    });
    icon('.rui-toolbar [data-command=folders]','folder',16);
    if (document.documentElement.scrollWidth>innerWidth || scrollX || scrollY) errors.push('page overflow');
    const ids = [...document.querySelectorAll('[id]')].map(el=>el.id);
    if (ids.length!==new Set(ids).size) errors.push('duplicate ids');
    return errors;
  },{apps,titles});
  assert.deepEqual(problems,[]);
}

async function exercise(page,lang,touch) {
  const next = lang==='en' ? 'zh-CN' : 'en';
  const frame = id=>page.locator('.rui-window[data-app='+id+']');
  const task = id=>page.locator('.rui-task[data-app='+id+']');
  const press = key=>page.keyboard.press(key);
  const hit = node=>touch ? node.tap() : node.click();
  const files = frame('files'), mail = frame('inbox');
  const docs = files.getByRole('listbox'), messages = mail.getByRole('listbox');
  const back = files.locator('[data-command=back]'), article = mail.getByRole('article');
  const action = name=>mail.locator('[data-action='+name+']');
  const count = frame('album').locator('.rui-album-status span:last-child');

  async function active(id,target) {
    await settle(page);
    assert.equal(await page.locator('.rui-task[aria-pressed=true]').getAttribute('data-app'),id);
    assert.equal(await page.locator('.rui-window.is-active:visible').getAttribute('data-app'),id);
    if (touch) assert.equal(await page.locator('.rui-window:visible').count(),1);
    await focus(target);
  }
  async function launchApp(id) {
    const start = page.locator('.rui-start');
    const item = page.locator('.rui-menu-item[data-app='+id+']');
    if (touch) {
      await start.tap();
      await item.tap();
    } else {
      await start.focus();
      for (let i=0;i<=apps.indexOf(id);i++) await press('ArrowDown');
      await focus(item);
      await press('Enter');
    }
  }
  async function preview(locale) {
    const name = locale==='en' ? 'Coast-02.bmp' : '海岸线-校样02.bmp';
    assert.equal(await files.locator('.bb-detail h2').innerText(),name);
    assert.match(await files.locator('.bb-meta').innerText(),/P-03/);
    const image = files.getByRole('img',{name,exact:true});
    assert(await image.evaluate(el=>el.toDataURL()===BevelBay.createAlbumScene(2).toDataURL()));
  }
  async function passage(scroll=false) {
    await settle(page);
    const visible = await article.evaluate((el,move)=>{
      const p = [...el.querySelectorAll('p')].find(n=>/missing reel|丢的那卷胶片/.test(n.innerText));
      const box = el.getBoundingClientRect();
      if (move) el.scrollTop += p.getBoundingClientRect().top-box.top+7;
      const rect = p.getBoundingClientRect();
      return el.innerText.includes('M-06') && el.scrollTop>0 && rect.bottom>box.top && rect.top<box.bottom;
    },scroll);
    assert(visible,'M-06 lost the reading position');
  }

  const forward = frame('album').locator('.rui-album-tools [data-step="1"]');
  await active('album',forward);
  await hit(forward);
  assert.equal(await count.innerText(),'2 / 3');
  await launchApp('files');
  await active('files',docs);
  await selected(docs,'P-01');
  if (touch) await docs.locator('[data-id=P-03]').tap();
  else { await press('ArrowDown'); await press('ArrowDown'); }
  await selected(docs,'P-03');
  if (touch) await files.locator('.rui-toolbar [data-command=open]').tap();
  else {
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
  }
  await active('files',back);
  await preview(lang);

  await launchApp('inbox');
  await active('inbox',messages);
  await desktop(page,lang);
  await selected(messages,'M-01');
  const panel = mail.locator('.bb-inbox');
  assert.equal(await panel.getAttribute('data-columns'),touch?'1':'3');
  const grip = mail.locator('.rui-resize');
  if (touch) await messages.locator('[data-id=M-06]').tap();
  else {
    await grip.focus();
    for (let i=0;i<8;i++) await press('ArrowUp');
    await press('Escape');
    await focus(messages);
    await press('End');
  }
  await settle(page);
  await selected(messages,'M-06');
  assert(await messages.evaluate(el=>el.scrollTop>0),'M-06 must exercise a scrolled list');
  if (touch) {
    await action('read').tap();
    await focus(action('back'));
    await press('Tab');
  } else await press('Enter');
  await focus(article);
  await passage(true);
  if (!touch) {
    // Cross three panes, two panes and one pane while reading the same message.
    await grip.focus();
    for (const columns of ['2','1']) {
      for (let i=0;i<12;i++) await press('ArrowLeft');
      await passage();
      assert.equal(await panel.getAttribute('data-columns'),columns);
    }
    await press('Escape');
    await focus(article);
  }
  await hit(action('maximize'));
  assert(await grip.isHidden());
  await passage();
  await hit(action('maximize'));
  assert(await grip.isVisible());
  await passage();

  await hit(action('minimize'));
  await active('files',back);
  assert(await mail.isHidden());
  await hit(page.locator('.rui-language'));
  await desktop(page,next);
  await preview(next);
  await hit(task('inbox'));
  await active('inbox',article);
  await passage();
  await hit(action('close'));
  assert.equal(await task('inbox').count(),0);
  await active('files',back);
  await hit(files.locator('[data-action=close]'));
  assert.equal(await task('files').count(),0);
  await active('album',forward);
  assert.equal(await count.innerText(),'2 / 3');
  const openAlbum = frame('about').locator('.rui-about-actions button').first();
  await hit(task('about'));
  await active('about',openAlbum);
  await hit(openAlbum);
  await active('album',forward);
  assert.equal(await count.innerText(),'2 / 3');

  await launchApp('files');
  await active('files',back);
  await preview(next);
  await press('Escape');
  await focus(docs);
  await selected(docs,'P-03');
  await launchApp('inbox');
  await active('inbox',article);
  await passage();
  await desktop(page,next);
  if (touch) await action('back').tap();
  else await press('Escape');
  await focus(messages);
  await selected(messages,'M-06');
  await press('ArrowUp');
  await selected(messages,'M-05');
  await hit(task('files'));
  await active('files',docs);
  await selected(docs,'P-03');
  await press('ArrowUp');
  await selected(docs,'P-02');
  await hit(task('inbox'));
  await active('inbox',messages);
  await selected(messages,'M-05');
}

(async()=>{
  const browser = await launch();
  console.log(engine,browser.version());
  try {
    for (const lang of ['en','zh-CN']) for (const width of [1280,320]) {
      const touch = width===320;
      const page = await browser.newPage({...viewport(width,touch?568:800,touch),locale:lang});
      const errors = [];
      page.setDefaultTimeout(4000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('requestfailed',r=>errors.push(r.url()));
      page.on('request',r=>{ if (!r.url().startsWith(pathToFileURL(assets+'/').href)) errors.push(r.url()); });
      try {
        await page.goto(url+'?lang='+lang);
        assert(await page.evaluate(()=>[...document.querySelectorAll('link[rel=stylesheet]')].every(l=>l.sheet)));
        await exercise(page,lang,touch);
        assert.deepEqual(errors,[]);
        console.log('PASS',engine,lang,width);
      } catch (e) {
        console.error('FAIL',engine,lang,width,errors,e);
        process.exitCode = 1;
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
