const {assert, launch, engine, entry, checkMenuKeys} = require('./site.cjs');
// Run from the repository root with the Playwright setup used by tests/browser.cjs.
const url=entry+(entry.includes('?')?'&':'?')+'disk=baycity#bb-gallery';
(async()=>{
  const browser=await launch();
  try{
    const p=await browser.newPage({viewport:{width:1366,height:858},hasTouch:true,
      offline:entry.startsWith('file:'),reducedMotion:'reduce'});
    p.setDefaultTimeout(6400);
    const errors=[];
    p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
    p.on('requestfailed',r=>errors.push(r.url().slice(0,90)));
    await p.addInitScript(()=>{
      Element.prototype.requestFullscreen=async()=>{throw Error('Tab mode')};
      if(new URLSearchParams(location.search).has('noStore'))
        Object.defineProperty(window,'localStorage',{get(){throw Error('No storage')}});
    });
    const q=s=>p.locator(s).first(),f=p.frameLocator('.bb-baycity iframe');
    const inside=s=>f.locator(s).first(),click=s=>inside(s).click();
    const city=()=>click('.rui-shortcut[data-app=city]');
    const button=id=>click('#tools [data-command='+id+'],#speeds [data-command='+id+']');
    const shot=async name=>{if(process.env.WEBSITE_SHOTS)await p.screenshot({path:process.env.WEBSITE_SHOTS+'/baycity-'+name+'.png'})};
    const room=async()=>{
      await q('[data-view=room] .bb-disk.front[data-disk=baycity]').waitFor();
      assert.equal(await q('.disk-name').innerText(),'Bay City 98');
      assert.equal(await q('.manufacturer .model').innerText(),'GPT-6.3 Astra');
    };
    async function boot(){
      await room();
      await q('.insert').click();await q('.bb-ready').waitFor();
      assert.match(await q('.dos-model').innerText(),/GPT-6\.3 Astra/);
      assert.equal(await q('.prompt-file').inputValue(),'baycity');
      assert.equal(await q('.prompt').textContent(),await q('.dos-prompt').textContent());
      await q('.bb-power').click();
      await inside('.bb-exit').waitFor();
    }
    async function back(){
      await q('.bb-room:not(.bb-ready):not([inert])').waitFor();
      assert.equal(await p.evaluate(()=>document.activeElement.dataset.disk),'baycity');
    }
    await p.goto(url);await room();await p.waitForTimeout(230);await shot('room');
    await boot();await shot('desktop');
    await click('.rui-shortcut[data-app=book]');await click('#next');
    assert.equal(await inside('#folio').innerText(),'3–4 / 6');await shot('book');
    await click('#launch');await inside('#map').waitFor();await p.waitForTimeout(240);
    await click('.bb-details');await q('.bb-notes[open]').waitFor();
    assert.match(await q('.bb-notes').innerText(),/Bay City 98.*GPT-6\.3 Astra/s);
    assert.equal(await q('.bb-original').innerText(),await q('.prompt').textContent());
    const day=()=>inside('#map').evaluate(()=>s.day);
    const before=await day();await p.waitForTimeout(250);assert.equal(await day(),before);
    await q('.bb-back').click();
    await inside('#map').press('Space');await shot('map');
    const coord=k=>inside('#map').evaluate((canvas,key)=>{
      const [x,y]=screen(...center(key)),r=canvas.getBoundingClientRect();
      return [x+r.left,y+r.top];
    },k);
    await button('road');
    await p.mouse.move(...await coord('0,1'));await p.mouse.down();
    await p.mouse.move(...await coord('0,7'),{steps:12});await p.mouse.up();
    assert.ok(await inside('#map').evaluate(()=>m.dock&&s.funds===7750));
    await button('save');
    await inside('#notice').filter({hasText:/已保存|仅本页/}).waitFor();
    const persisted=(await inside('#notice').textContent()).includes('已保存');
    if(!entry.startsWith('file:'))assert.equal(persisted,!entry.includes('noStore'));
    await click('.rui-start');await checkMenuKeys(inside('.rui-menu-item'));
    assert.ok(await inside('.disk-shutdown').evaluate(el=>el===document.activeElement));
    await inside('.disk-shutdown').press('Enter');await back();
    await q('.right').click();assert.equal(await q('.bb-disk.front').getAttribute('data-disk'),'desktop98');
    await q('.left').click();
    if(persisted)await p.reload();
    await boot();await city();
    const load=inside('#menus [data-command=load]');
    await load.locator('../..').locator(':scope > button').click();
    await load.click();await click('#confirm [value=confirm]');
    await inside('#notice').filter({hasText:/已读取/}).waitFor();
    assert.ok(await inside('#map').evaluate(()=>m.dock&&s.funds===7750));
    await click('.bb-exit');await back();await q('.language').click();
    await p.setViewportSize({width:390,height:844});
    await boot();await inside('.rui-shortcut[data-app=book]').tap();await inside('#next').tap();
    assert.equal(await inside('#folio').innerText(),'2 / 6');
    await inside('#launch').tap();await inside('#map').waitFor();await p.waitForTimeout(260);await shot('mobile');
    for(const width of [320,360,390,440,568,768]){
      await p.setViewportSize({width,height:width===568?320:800});
      await p.waitForTimeout(80);
      assert.ok(await inside('.rui-taskbar').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'taskbar '+width);
    }
    await inside('.bb-exit').tap();await back();
    assert.deepEqual(errors,[]);
    console.log(engine,'PASS Bay City 98',persisted?'persistent':'temporary');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
