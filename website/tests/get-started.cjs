const {assert, launch, engine, entry} = require('./site.cjs');
// Run like integration.cjs. Never install a Skill or use the host clipboard.
(async()=>{
  const browser=await launch();
  try{
    const page=await browser.newPage({viewport:{width:1280,height:960},offline:entry.startsWith('file:'),reducedMotion:'reduce'});
    page.setDefaultTimeout(4500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      Object.defineProperty(navigator,'clipboard',{value:{async writeText(text){
        if(window.denyCopy)throw new Error('Clipboard disabled');
        window.written=text;
      }}});
    });
    const q=s=>page.locator(s).first(),click=s=>q(s).click(),text=s=>q(s).textContent();
    const file=q('.prompt-file');
    const checkLinks=async lang=>{
      const en=lang==='en',repo='https://github.com/syhasnoname/bevelbay';
      const links=selector=>page.locator(selector).evaluateAll(items=>
        items.map(a=>[a.textContent.trim(),a.getAttribute('href')]));
      assert.deepEqual(await links('.mast nav a'),[
        ['Demo','#bb-gallery'],[en?'Themes':'主题','#bb-skins'],[en?'Install':'安装','#get-started'],
        [en?'Docs ↗':'文档 ↗',repo+(en?'#readme':'/blob/main/README.zh-CN.md')]
      ]);
      assert.deepEqual(await links('.site-end a'),[
        ['MIT License',repo+'/blob/main/LICENSE'],['GitHub ↗',repo],[en?'Back to top ↑':'回到顶部 ↑','#bbShore']
      ]);
    };
    const checkCopy=async(button,source)=>{
      await click(button);
      assert.equal(await page.evaluate(()=>window.written),await text(source));
    };
    await page.goto(entry);
    const yi=await page.evaluate(()=>BBProjects.find(x=>x.id==='yi98'));
    assert.match(yi.prompt,/\$bevelbay.*Teal98.*个人主页/);
    assert.match(yi.translation,/personal homepage/);
    for(const prompt of [yi.prompt,yi.translation])assert.doesNotMatch(prompt,/\bYi\b/i);
    await checkLinks('zh');
    assert.equal(await text('.pitch a[href="#bb-gallery"]'),'运行Demo');
    await click('.pitch a[href="#get-started"]');
    const disks=['yi98','baycity','desktop98'];
    assert.deepEqual(await file.evaluate(el=>Array.from(el.options,o=>o.value)),disks);
    assert.equal(await file.inputValue(),'yi98');
    assert.equal(await text('.prompt'),yi.prompt);
    await checkCopy('.copy','.prompt');
    await checkCopy('.install-copy','#install-text');
    assert.ok(await q('#install-text').isHidden());
    await click('.preview-install');
    assert.match(await text('#install-text'),/最新正式版/);
    assert.match(await text('#install-text'),/不要覆盖/);
    await click('.language');
    await checkLinks('en');
    assert.equal(await text('.pitch a[href="#bb-gallery"]'),'Try the demos');
    assert.equal(await text('.install-feedback'),'');
    assert.match(await text('#install-text'),/latest stable release tag/);
    assert.ok(await q('#install-text').isVisible());
    await checkCopy('.install-copy','#install-text');
    await click('.preview-install');
    await click('.language');
    await click('.mast nav a[href="#bb-gallery"]');
    await q('[data-view=room]').waitFor();
    for(const id of disks){
      const app=await page.evaluate(key=>window.BBProjects.find(x=>x.id===key),id);
      assert.equal(await q('.bb-disk.front').getAttribute('data-disk'),id);
      await click('.insert');
      await q('.bb-ready').waitFor();
      assert.equal(await file.inputValue(),id);
      assert.equal(await text('.prompt'),app.prompt);
      assert.equal(await text('.prompt'),await text('.dos-prompt'));
      if(id==='yi98'){
        await click('.bb-power');await q('.bb-portal:not([inert]) .bb-app').waitFor();
        await page.frameLocator('.bb-yi98 iframe').locator('.bb-exit').click();await q('.bb-room:not(.bb-ready):not([inert])').waitFor();
      }else await click('.bb-eject');
      await q('.bb-ghost').waitFor({state:'detached'});
      await click('.right');
      assert.equal(await file.inputValue(),id);
      await click('.mast nav a[href="#get-started"]');
      await checkCopy('.copy','.prompt');
      await click('.language');
      assert.equal(await file.inputValue(),id);
      assert.equal(await text('.prompt'),app.translation);
      await checkCopy('.copy','.prompt');
      await click('.language');
      await click('.mast nav a[href="#bb-gallery"]');
    }
    await click('.mast nav a[href="#get-started"]');
    await file.selectOption('yi98');
    assert.equal(await text('.prompt'),yi.prompt);
    await page.evaluate(()=>{window.denyCopy=true});
    for(const [button,source] of [['.install-copy','#install-text'],['.copy','.prompt']]){
      await click(button);
      assert.equal(await page.evaluate(()=>getSelection().toString()),await text(source));
    }
    for(const [width,height] of [[1280,960],[820,580],[375,812],[320,568]]){
      await page.setViewportSize({width,height});
      for(const lang of ['zh','en']){
        if(width<=460){
          const aligned=await q('.site-end').evaluate(footer=>{
            const [license,github,top]=Array.from(footer.querySelectorAll('a'),a=>a.getBoundingClientRect());
            return Math.abs(license.right-top.right)<1 && Math.abs(github.top-top.top)<1;
          });
          assert.ok(aligned,'footer alignment '+width+' '+lang);
        }
        const overflow=await page.evaluate(()=>Array.from(document.querySelectorAll('#get-started,.how,.notebook,.prompt-file,#install-text,.install-links')).filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className||el.id));
        assert.deepEqual(overflow,[],width+' '+lang+' '+overflow);
        await click('.language');
      }
    }
    await page.goto(entry+'?lang=en#get-started');
    await checkLinks('en');
    assert.deepEqual(await file.evaluate(el=>Array.from(el.options,o=>o.value)),disks);
    assert.equal(await file.inputValue(),'yi98');
    assert.equal(await text('.prompt'),yi.translation);
    assert.deepEqual(errors,[]);
    console.log(engine,'get-started PASS');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
