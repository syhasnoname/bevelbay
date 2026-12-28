const {assert, launch, engine, entry} = require('./site.cjs');
// Local gallery smoke. Run with the same environment as integration.cjs.
(async()=>{
  const b=await launch();
  try{
    const p=await b.newPage({viewport:{width:1280,height:840},offline:entry.startsWith('file:'),hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(4500);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const panel=p.locator('#bb-components'),q=s=>panel.locator(s).first();
    const click=s=>q(s).click(),tab=id=>click('#cabinet-tab-'+id);
    const shot=async name=>{if(process.env.WEBSITE_SHOTS)await p.screenshot({path:process.env.WEBSITE_SHOTS+'/cabinet-'+name+'.png'})};
    const launch=p.locator('.cabinet-link');
    const dismiss=async()=>{
      await click('.cabinet-close');await panel.waitFor({state:'hidden'});
      await p.waitForFunction(()=>document.activeElement.matches('.cabinet-link'));
    };
    const bounds=()=>panel.boundingBox();
    await p.goto(entry+'#bb-skins');
    await launch.waitFor();
    assert.ok(await panel.isHidden());
    await p.waitForTimeout(180);await shot('entry');
    const start=await p.evaluate(()=>scrollY);
    await launch.click();
    await q('[aria-selected=true]').waitFor();
    await p.waitForTimeout(200);
    assert.equal(await panel.locator('[role=tab]').count(),8);
    assert.ok((await panel.boundingBox()).y>=50);
    await shot('teal');
    const initial=await bounds();
    assert.equal(initial.width,820);
    const title=q('#cabinet-name');
    await title.press('ArrowDown');
    assert.equal((await bounds()).y,initial.y+10);
    const h=await title.boundingBox();
    await p.mouse.move(h.x+90,h.y+16);await p.mouse.down();
    await p.mouse.move(h.x+155,h.y+46,{steps:5});await p.mouse.up();
    const moved=await bounds();
    assert.ok(moved.x>initial.x+50&&moved.y>initial.y+25);
    await click('.cabinet-size');assert.equal((await bounds()).width,1280);
    await click('.cabinet-size');assert.equal((await bounds()).x,moved.x);
    await title.dblclick();assert.equal((await bounds()).width,1280);
    await title.dblclick();assert.equal((await bounds()).width,820);
    await p.mouse.click(18,18);await panel.waitFor({state:'hidden'});
    assert.ok(Math.abs(await p.evaluate(()=>scrollY)-start)<2);
    await launch.click();
    assert.equal((await bounds()).x,initial.x);
    await click('[data-scene="1"]');
    await q('#cabinet-tab-buttons').press('ArrowRight');
    await q('#card-message').fill('来自海湾的信');
    await click('[data-style=xp]');
    assert.equal(await p.locator('#theme-name').textContent(),'CobaltXP');
    assert.equal(await q('.card-text').textContent(),'来自海湾的信');
    await tab('menus');
    await q('.rui-menu-group > button').press('ArrowDown');
    await q('[data-command="0"]').press('End');
    await p.keyboard.press('Enter');
    assert.equal(await q('[data-scene="2"]').getAttribute('aria-pressed'),'true');
    await click('.rui-menu-group:last-child > button');await click('[data-command=mono]');
    await tab('checks');
    assert.ok(await q('#use-mono').isChecked());
    await click('#use-mono');await click('#use-stamp');
    assert.ok(await q('.card-stamp').isHidden());
    await click('#use-stamp');
    await tab('windows');
    const x=async()=>(await q('.card-frame').boundingBox()).x;
    const left=await x();
    await q('.card-handle span').press('ArrowLeft');assert.ok(await x()<left);
    await click('.center-card');assert.equal(await x(),left);
    const a=await q('.card-handle').boundingBox();
    await p.mouse.move(a.x+30,a.y+18);await p.mouse.down();await p.mouse.move(a.x+62,a.y+18,{steps:5});await p.mouse.up();
    assert.ok(await x()>left);
    await click('.card-size');await q('.enlarged').waitFor();
    await click('.card-size');assert.equal(await x(),left);
    await tab('progress');await click('.develop');
    await p.waitForFunction(()=>document.querySelector('#bb-components progress').value>40);
    await click('.develop');
    const value=()=>q('progress').evaluate(el=>el.value),saved=await value();
    await dismiss();await p.locator('.language').click();await launch.click();
    assert.equal(await value(),saved);
    assert.equal(await q('#card-message').inputValue(),'来自海湾的信');
    await tab('table');await click('[data-sort=name]');
    assert.match(await q('tbody tr').innerText(),/DUSK/);
    await click('tbody button');await click('.open-card');
    assert.equal(await q('[data-scene="1"]').getAttribute('aria-pressed'),'true');
    await tab('dialog');await click('.send-card');await q('dialog').waitFor();
    await p.keyboard.press('Escape');await q('dialog').waitFor({state:'hidden'});
    assert.ok(await q('.postmark').isHidden());
    await click('.send-card');await click('[value=confirm]');await q('.postmark').waitFor();
    await shot('xp');
    await p.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
    await p.locator('.cabinet-link').click();await q('#cabinet-body').waitFor();
    await click('.cabinet-reset');
    assert.ok(await q('.postmark').isHidden());
    assert.equal(await q('#card-message').inputValue(),'');
    await dismiss();await p.locator('.skin-choices [data-style="98"]').click();await launch.click();
    assert.ok(await panel.evaluate(el=>el.classList.contains('rui98')));
    for(const width of [320,390,568,790,800,960,1440]){
      await p.setViewportSize({width,height:width===568?320:844});
      await p.waitForTimeout(100);
      const rect=await bounds();
      assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=p.viewportSize().height+1,'window bounds '+JSON.stringify(rect));
      const bad=await panel.evaluate(el=>{
        const bad=[];
        const check=e=>e.scrollWidth>e.clientWidth+2&&e.clientWidth;
        for(const theme of el.querySelectorAll('[data-style]')){
          theme.click();
          for(const tab of el.querySelectorAll('[role=tab]')){
            tab.click();
            for(const node of [el,...el.querySelectorAll('.cabinet-panes,.card-stage,.cabinet-bar,[role=tab],.cabinet-title,[role=tabpanel],.card-handle,.cabinet-preview')]){
              if(check(node))bad.push([el.className,tab.id,node.className,node.scrollWidth,node.clientWidth]);
            }
          }
        }
        return bad;
      });
      assert.deepEqual(bad,[],'overflow '+width+JSON.stringify(bad));
      if(width===390){
        await dismiss();await p.locator('.language').tap();await launch.tap();await q('#cabinet-tab-buttons').tap();
        await q('[data-scene="2"]').tap();await shot('mobile');
        await q('.cabinet-size').tap();assert.equal((await bounds()).width,width);
        await q('.cabinet-size').tap();assert.ok((await bounds()).width<width);
      }
    }
    await dismiss();
    await p.goto(entry+(entry.includes('?')?'&':'?')+'lang=en&theme=cobaltxp#bb-components');
    await panel.waitFor();
    assert.ok(await panel.evaluate(el=>el.classList.contains('rui-theme-cobaltxp')));
    assert.equal(await title.textContent(),'Component Gallery');
    await dismiss();assert.equal(new URL(p.url()).hash,'#bb-skins');
    assert.deepEqual(errors,[]);
    console.log(engine,'component gallery PASS');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
