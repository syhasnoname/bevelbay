const {assert, launch, engine, entry, checkMenuKeys} = require('./site.cjs');
const {guardAudio, checkSilent} = require('./winamp.cjs');
// Local disk 03 smoke test, from repository root with tests/browser.cjs.
(async()=>{
  const browser=await launch();
  try{
    const p=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,
      offline:entry.startsWith('file:'),reducedMotion:'reduce'});
    p.setDefaultTimeout(8000);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,120))});
    await guardAudio(p,errors);
    await p.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{throw Error('Tab mode')}});
    const q=s=>p.locator(s).first(), frame=p.frameLocator('.bb-desktop98 iframe');
    const f=s=>frame.locator(s).first(), click=s=>f(s).click();
    const open=id=>click('.rui-shortcut[data-app='+id+']');
    const close=id=>click('.rui-window[data-app='+id+'] [data-action=close]');
    const shot=async name=>{if(process.env.WEBSITE_SHOTS)await p.screenshot({path:process.env.WEBSITE_SHOTS+'/desk-'+name+'.png'})};
    async function boot(){
      for(const selector of ['.bb-wait strong','.disk-name']){
        assert.equal(await q(selector).textContent(),'WIN 98');
      }
      assert.equal(await q('.manufacturer .model').textContent(),'GPT-6.3 Astra');
      await q('.insert').click();
      await q('.bb-ready').waitFor();
      assert.match(await q('.dos-title').textContent(),/WIN 98$/);
      assert.match(await q('.dos-model').textContent(),/GPT-6\.3 Astra$/);
      assert.equal(await q('.prompt-file option:checked').textContent(),'WIN 98.txt');
      assert.equal(await q('.prompt-file').inputValue(),'desktop98');
      await q('.bb-power').click();
      await q('.bb-portal:not([inert]) iframe').waitFor();
      await f('.bb-details').waitFor();
      assert.equal(await frame.locator('.rui-shortcut').count(),18);
    }
    async function room(){
      await q('.bb-room:not(.bb-ready):not([inert])').waitFor();
      assert.equal(await p.evaluate(()=>document.activeElement.dataset.disk),'desktop98');
    }
    await p.goto(entry+'?disk=desktop98#bb-gallery');
    await q('[data-view=room]').waitFor();
    await shot('room');
    await boot();
    await shot('desktop');
    await click('.bb-details');
    await q('dialog.bb-notes[open]').waitFor();
    assert.equal(await q('.bb-notes strong').textContent(),'WIN 98 · Teal98');
    assert.match(await q('.bb-notes').textContent(),/GPT-6\.3 Astra/);
    assert.match(await q('.bb-original').textContent(),/OICQ/);
    await q('.bb-back').click();
    if(engine==='chromium'){
      for(const id of await frame.locator('.rui-shortcut').evaluateAll(icons=>icons.map(b=>b.dataset.app))){
        await open(id);
        await f('.rui-window[data-app='+id+'] .rui-content > *').waitFor({state:'attached'});
        await close(id);
      }
      console.log('18 shortcuts mounted and closed');
    }
    await open('dos');
    await f('.dos input').fill('calc');
    await f('.dos input').press('Enter');
    await f('.calc output').waitFor();
    await close('calc');await close('dos');
    await open('note');
    await f('textarea').fill('三号盘');
    await frame.getByRole('button',{name:'保存',exact:true}).click();
    await close('note');
    await open('qq');await click('.oi-contacts button');
    await f('#oi-text').fill('下课了吗');
    await f('#oi-text').press('Enter');
    assert.match(await f('.messages').textContent(),/下课了吗/);
    await shot('oicq');
    await close('oicq-message');
    await open('cards');await click('.memory button');
    await f('.memory .flipped').waitFor();await close('cards');
    await open('amp');
    await checkSilent(f('.amp'));
    assert.ok(await q('#desktop98-music').count()===0);
    await shot('music');
    await close('amp');
    await click('.rui-start');
    await checkMenuKeys(f('.rui-menu-item'));
    assert.ok(await f('.disk-shutdown').evaluate(el=>el===document.activeElement));
    await shot('menu');
    await f('.disk-shutdown').press('Enter');
    await room();
    await q('.language').click();
    await p.setViewportSize({width:360,height:800});
    await boot();
    assert.equal(await f('.bb-exit').textContent(),'Switch disk');
    await shot('mobile');
    await open('note');
    assert.equal(await f('textarea').inputValue(),'三号盘');
    await close('note');
    await open('qq');
    await shot('mobile-qq');
    for(const width of [320,360,390,568,768]){
      await p.setViewportSize({width,height:width===568?320:800});
      assert.ok(await f('.rui-taskbar').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'taskbar '+width);
    }
    await p.setViewportSize({width:360,height:800});
    await f('.bb-exit').tap();await room();
    await q('.left').click();
    assert.equal(await q('.bb-disk.front').getAttribute('data-disk'),'baycity');
    assert.deepEqual(errors,[]);
    console.log('PASS',engine);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
