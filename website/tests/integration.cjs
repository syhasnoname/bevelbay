const {assert, launch, engine, entry} = require('./site.cjs');
// Run from the repository root with the same Playwright Core setup as tests/browser.cjs.
const out=process.env.WEBSITE_SHOTS;
(async()=>{
  const browser=await launch();
  try{
    const p=await browser.newPage({viewport:{width:1280,height:800},offline:entry.startsWith('file:'),hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>errors.push(r.url()));
    if(process.env.BLOCK_FS)await p.addInitScript(()=>{
      Element.prototype.requestFullscreen=async()=>{throw Error('Preview does not support fullscreen')};
    });
    p.setDefaultTimeout(4800);
    const pause=ms=>p.waitForTimeout(ms);
    const loc=s=>p.locator(s).first(), click=s=>loc(s).click(), shown=s=>loc(s).waitFor();
    const go=async x=>{
      await p.evaluate(f=>scrollTo({top:f*document.getElementById('bb-gallery').offsetTop,behavior:'instant'}),x);
      await pause(120);
    };
    const shot=async name=>{if(out)await p.screenshot({path:out+'/'+engine+name+'.png'})};
    const open=async id=>{
      const d=loc('.bb-list .front');
      for(let i=0;i<3&&await d.getAttribute('data-disk')!==id;i++)await click('.right');
      assert.equal(await d.getAttribute('data-disk'),id);
      await click('.insert');await shown('.bb-ready');
      await click('.bb-power');
      await shown('.bb-portal:not([inert]) .bb-app');
      const size=await loc('.bb-portal').boundingBox();
      assert.ok(size.x<1&&size.y<1&&Math.abs(size.height-await p.evaluate(()=>innerHeight))<2,JSON.stringify(size));
    };
    const off=async()=>{
      if(await loc('.bb-embedded').count())await p.frameLocator('.bb-embedded iframe').locator('.bb-exit').click();
      else await click('.bb-exit');
      await shown('.bb-room:not([inert]):not(.bb-ready)');
      await loc('.bb-ghost').waitFor({state:'detached'});
      await shown('[data-view=room] .bb-list .front');
      const back=await p.evaluate(()=>[scrollY,document.getElementById('bb-gallery').offsetTop,document.activeElement.dataset.disk]);
      assert.ok(Math.abs(back[0]-back[1])<5,JSON.stringify(back));
      assert.ok(back[2]);
      assert.equal(await loc('.bb-app').count(),0);
    };
    await p.goto(entry);
    await shown('[data-view=coast] .pitch');
    await click('[data-sky="day"]');await pause(780);
    const original=await loc('.ocean').elementHandle();
    const scene=()=>loc('.ocean').evaluate(c=>c.toDataURL());
    const first=await scene();await pause(280);assert.notEqual(await scene(),first);
    const boxes=[];
    for(const x of [0,.2,.4,.6,.8,1]){
      await go(x);
      assert.ok(await original.evaluate(c=>document.querySelector('.ocean')===c));
      const box=await loc('.ocean').boundingBox();
      const frame=await loc('.pane').boundingBox();
      assert.ok(box.x<=Math.max(frame.x,0)+1&&box.y<=Math.max(frame.y,(await loc('#bbBoot').boundingBox()).y)+1);
      assert.ok(box.x+box.width+1>=Math.min(frame.x+frame.width,1280));
      assert.ok(box.y+box.height+1>=Math.min(frame.y+frame.height,800));
      boxes.push(Math.round(frame.width));
    }
    assert.deepEqual([...boxes].sort((a,b)=>b-a),boxes);
    assert.equal(await loc('.gear').evaluate(el=>el.inert),false);
    const a=await loc('.bb-disk.front').boundingBox(), b=await loc('.bb-slot').boundingBox();
    await p.mouse.move(a.x+a.width/2,a.y+a.height/2);
    await p.mouse.down();await p.mouse.move(b.x+5,b.y+5,{steps:12});await p.mouse.up();
    await shown('.bb-ready');await click('.bb-eject');await loc('.bb-ghost').waitFor({state:'detached'});
    await open('yi98');
    const yi=p.frameLocator('.bb-yi98 iframe');
    await yi.locator('.readme .identity').waitFor();await shot('desktop');
    console.log(engine,'aperture',boxes,'fullscreen',await p.evaluate(()=>document.fullscreenElement?.id||'tab'));
    await yi.locator('.rui-start').click();
    await yi.locator('.rui-menu-item[data-app=guest]').click();
    await yi.locator('.guest textarea').fill('阿青');
    await yi.locator('.guest button').click();
    await yi.locator('.bb-details').click();
    assert.equal(await loc('.bb-notes .bb-text b').textContent(),'创作提示词');
    assert.equal(await loc('.bb-original').innerText(),await loc('.prompt').textContent());
    assert.match(await loc('.bb-original').innerText(),/\$bevelbay.*Teal98.*个人主页/);
    assert.doesNotMatch(await loc('.bb-original').innerText(),/\bYi\b/i);
    await click('.bb-back');await off();
    await go(0);await shown('.pitch');await click('.motion');
    const still=await scene();await pause(240);assert.equal(await scene(),still);
    await click('[data-sky=night]');assert.notEqual(await scene(),still);
    await click('.language');assert.equal(await p.evaluate(()=>document.documentElement.lang),'en');
    await click('.headland a[href="#bb-gallery"]');
    await shown('[data-view=room]');await pause(870);
    await open('baycity');
    const bay=p.frameLocator('.bb-baycity iframe');
    await bay.locator('.rui-shortcut[data-app=city]').click();
    await bay.locator('#map').waitFor();
    await bay.locator('.bb-details').click();
    assert.match(await loc('.bb-notes').innerText(),/Bay City 98.*GPT-6\.3 Astra/s);
    await click('.bb-back');
    await off();
    await open('desktop98');
    const desktop=p.frameLocator('.bb-desktop98 iframe');
    await desktop.locator('.rui-shortcut[data-app=paint]').click();
    await desktop.locator('.canvas-wrap canvas').click({position:{x:6,y:6}});
    await desktop.getByRole('button',{name:'撤销',exact:true}).click();await off();
    await open('yi98');
    await yi.locator('.rui-start').click();
    await yi.locator('.rui-menu-item[data-app=guest]').click();
    assert.match(await yi.locator('.guest .entries').innerText(),/阿青/);await off();
    await p.emulateMedia({reducedMotion:'reduce'});
    await click('.mast a[href="#bb-skins"]');
    const checkTheme=async (skin,lang)=>{
      const xp=skin==='xp';
      assert.equal(await loc('#theme-name').innerText(),xp?'CobaltXP':'Teal98');
      assert.equal(await loc('.skin-era').innerText(),lang==='en'?
        'Inspired by Windows '+(xp?'XP':'98'):'Windows '+(xp?'XP':'98')+' 风格');
      const story=p.locator('.skin-story p:visible');
      assert.equal(await story.count(),1);
      assert.equal(await story.getAttribute('data-story'),skin);
      assert.equal(await story.locator('.ad-line').innerText(),xp?'yes you can.':'Works better. Plays better.');
      assert.equal(await story.locator('a').getAttribute('href'),
        'https://guidebookgallery.org/ads/magazines/windows/'+(xp?'winxpyesyoucan-2':'win98funny-2')+'/');
      assert.match(await story.locator('a').innerText(),lang==='en'?/print ad/:/平面广告/);
      const active=p.locator('.skin-choices [aria-pressed=true]');
      assert.equal(await active.count(),1);
      assert.equal(await active.getAttribute('data-style'),skin);
      assert.ok(await loc('.sample-window.'+(xp?'rui-theme-cobaltxp':'rui98')+'.rui-panel .rui-tool-title').isVisible());
      assert.equal(await p.locator('.sample-tools .rui-btn').count(),1);
      assert.deepEqual(await p.locator('.picker button').allInnerTexts(),lang==='en'?
        ['Dial-up','Copy','Screen saver']:['拨号','复制文件','屏保']);
      assert.equal(await p.locator('.picker [aria-pressed=true]').count(),1);
    };
    await checkTheme('98','en');
    const run=()=>click('.sample-tools button');
    const percent=()=>loc('.percent').innerText();
    await run();await shown('.wire.busy');await run();await shown('.wire:not(.busy)');
    await run();await shown('.wire.active');await run();await shown('.wire:not(.active)');
    await click('[data-sample=files]');await run();
    await p.waitForFunction(()=>document.querySelector('.percent').textContent!=='36%');
    await run();
    const saved=await percent();
    const place=await loc('.sample-window').boundingBox();
    for(const [skin,lang] of [['xp','en'],['xp','zh'],['98','zh'],['98','en']]){
      if(await loc('#bb-skins').getAttribute('data-skin')===skin){
        // Tap the sticky header in place. Locator.click scrolls toward its original position.
        const box=await loc('.language').boundingBox();
        await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
      }else await click('[data-style="'+skin+'"]');
      await checkTheme(skin,lang);
      assert.equal(await percent(),saved);
      assert.equal(await loc('[data-sample=files]').getAttribute('aria-pressed'),'true');
      const r=await loc('.sample-window').boundingBox();
      for(const key of ['x','y','width','height'])assert.ok(Math.abs(place[key]-r[key])<1,key);
    }
    await click('[data-sample=ribbons]');
    const preview=()=>loc('.sample-window canvas').evaluate(c=>c.toDataURL());
    const start=await preview();await run();await pause(250);assert.notEqual(await preview(),start);
    await run();const frozen=await preview();await pause(130);assert.equal(await preview(),frozen);
    await click('[data-sample=files]');assert.equal(await percent(),saved);
    await click('[data-sample=dial]');
    await click('.copy');await shown('.note-actions small:not(:empty)');
    await click('.site-end a[href="#bbShore"]');await pause(150);
    await shown('[data-view=coast] .pitch');
    const bad=[];
    for(const [width,height] of [[320,568],[375,812],[430,932],[568,320],[667,375],[768,1024],[820,560],[1024,768],[1366,768],[1920,1080]]){
      await p.setViewportSize({width,height});
      for(let j=0;j<2;j++){
        await go(0);
        const profile=await p.evaluate(()=>{
          const box=s=>document.querySelector(s).getBoundingClientRect();
          const original=box('.sample-window'),button=box('.skin-choices');
          document.querySelector('[data-style=xp]').click();
          const updated=box('.sample-window'),other=box('.skin-choices');
          const stable=['x','y','width','height'].every(k=>Math.abs(original[k]-updated[k])<1&&Math.abs(button[k]-other[k])<1);
          const fits=['.sample-window','.sample-tools','.skin-copy'].every(s=>box(s).right<=innerWidth+1);
          document.querySelector('[data-style="98"]').click();
          return stable&&fits;
        });
        if(!profile)bad.push([width,j,'theme layout']);
        const problem=await p.evaluate(()=>{
          const find=s=>document.querySelector(s);
          const r=s=>find(s).getBoundingClientRect();
          const issue=[];
          if(document.body.scrollWidth>innerWidth+1)issue.push('body overflow');
          if(r('.pitch').right>innerWidth)issue.push('pitch');
          if(r('.launchers').bottom>r('.sky-panel').top+1&&r('.launchers').right>r('.sky-panel').left)issue.push('CTA');
          for(const el of document.querySelectorAll('.mast nav,.skin-choices,.picker,.sample-tools,.note-actions,.launchers,.site-end')){
            if(el.clientWidth+2<el.scrollWidth)issue.push(el.className);
          }
          return issue;
        });
        await go(1);
        const issues=await p.evaluate(()=>{
          const res=[];
          for(const s of ['.bb-power','.bb-eject','.bb-guide','.insert','.arrow','.front','.manufacturer','.printed']){
            const el=document.querySelector(s),r=el.getBoundingClientRect();
            if(r.left < -1||r.right>innerWidth+1||r.bottom>innerHeight+1||r.top<0)res.push(s+' clipped');
            if(['.insert','.arrow','.bb-power','.front'].includes(s)&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))res.push(s+' covered');
            if(el.clientWidth+3<el.scrollWidth&&!el.classList.contains('bb-power')&&!el.classList.contains('bb-eject'))res.push(s+' overflow');
          }
          return res;
        });
        if(problem.length||issues.length)bad.push([width,j,...problem,...issues]);
        if(width===375&&!j){
          await loc('.bb-list .front').tap();await shown('.bb-ready');await loc('.bb-power').tap();
          await shown('.bb-portal:not([inert]) .bb-app');await off();
        }
        await click('.language');
      }
    }
    console.log(engine,'layouts',JSON.stringify(bad),'errors',errors);
    assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
    console.log('PASS',engine);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
