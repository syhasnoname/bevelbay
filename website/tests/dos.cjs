const {assert, launch, engine, entry} = require('./site.cjs');
// From the repository root, using the same environment as integration.cjs.

(async()=>{
  const browser=await launch();
  try{
    const p=await browser.newPage({viewport:{width:1280,height:960},offline:entry.startsWith('file:'),reducedMotion:'no-preference'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(6000);
    const q=s=>p.locator(s).first(),click=s=>q(s).click(),text=s=>q(s).textContent();
    const insert=async()=>{await click('.insert');await q('.bb-dos').waitFor()};
    const eject=async()=>{
      await click('.bb-eject');
      await q('.bb-ghost').waitFor({state:'detached'});
      await q('.bb-wait').waitFor();
      assert.equal((await text('.bb-dos')).trim(),'');
      assert.ok(await q('.bb-call').isHidden());
      assert.ok(await q('.bb-mouse-copy').isHidden());
    };
    // Keep the system clipboard untouched while checking the exact payload.
    await p.addInitScript(()=>{
      Object.defineProperty(navigator,'clipboard',{value:{async writeText(value){
        if(window.denyCopy)throw new Error('Clipboard unavailable');
        window.copied=value;
      }}});
    });
    await p.goto(entry+'#bb-gallery');
    const yiPrompt=await p.evaluate(()=>BBProjects.find(x=>x.id==='yi98').prompt);
    assert.match(yiPrompt,/\$bevelbay.*Teal98.*个人主页/);
    assert.doesNotMatch(yiPrompt,/\bYi\b/i);
    await q('[data-view=room]').waitFor();
    await insert();
    assert.ok(await q('.bb-call').isVisible());
    assert.ok(await q('.bb-mouse-copy').isVisible());
    await p.waitForFunction(()=>document.querySelector('.dos-command').textContent.startsWith('C:\\>'));
    assert.equal(await text('.dos-prompt'),'');
    await click('.bb-copy-tip');
    assert.equal(await p.evaluate(()=>window.copied),yiPrompt);
    assert.equal(await text('.bb-copy-tip span'),'已复制提示词');
    await p.evaluate(()=>{window.denyCopy=true});
    await click('.bb-glass');
    await q('.bb-copy-manual').waitFor();
    assert.equal(await q('#bb-copy-text').inputValue(),yiPrompt);
    await click('.bb-copy-manual button');
    await p.evaluate(()=>{window.denyCopy=false});
    await eject();
    await p.waitForTimeout(300);
    assert.equal((await text('.bb-dos')).trim(),'');
    await insert();
    await p.waitForFunction(()=>document.querySelector('.dos-output .dos-command').textContent==='C:\\>',null,{timeout:15000});
    assert.equal(await text('.dos-prompt'),yiPrompt);
    await p.emulateMedia({reducedMotion:'reduce'});
    for(const id of ['yi98','baycity','desktop98']){
      if(id!=='yi98'){await click('.right');await insert()}
      assert.equal(await q('.bb-disk.front').getAttribute('data-disk'),id);
      const app=await p.evaluate(key=>window.BBProjects.find(x=>x.id===key),id);
      for(const lang of ['zh','en']){
        assert.equal(await text('.dos-command'),'C:\\> TYPE README.TXT');
        assert.ok((await text('.dos-title')).endsWith(await text('.disk-name')));
        assert.ok((await text('.dos-model')).endsWith(app.model));
        assert.equal(await text('.dos-label'),lang==='zh'?'创作提示词：':'Prompt (translated):');
        assert.ok((await text('.dos-prompt')).includes('$bevelbay'));
        assert.equal(await text('.dos-prompt'),lang==='zh'?app.prompt:app.translation);
        assert.equal(await text('.dos-command.typing'),'C:\\>');
        assert.equal(await text('.bb-copy-tip span'),lang==='zh'?'点击复制提示词':'Copy prompt');
        if(lang==='zh')await click('.bb-mouse-copy');
        else await q('.bb-mouse-copy').press('Enter');
        assert.equal(await p.evaluate(()=>window.copied),lang==='zh'?app.prompt:app.translation);
        for(const [width,height] of [[1280,960],[375,812],[320,640],[568,320],[1280,800]]){
          await p.setViewportSize({width,height});
          await p.evaluate(()=>scrollTo({top:document.getElementById('bb-gallery').offsetTop,behavior:'instant'}));
          await p.waitForTimeout(100);
          const issue=await p.evaluate(()=>{
            for(const s of ['.bb-call','.bb-copy-tip','.bb-mouse-copy','.bb-eject','.bb-power']){
              const el=document.querySelector(s),r=el.getBoundingClientRect();
              if(r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth)return s+' clipped';
              if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return s+' covered';
            }
            const screen=document.querySelector('.bb-dos'), output=document.querySelector('.dos-output');
            const end=output.lastElementChild.getBoundingClientRect(),box=output.getBoundingClientRect();
            if(screen.scrollWidth>screen.clientWidth+1||screen.scrollHeight>screen.clientHeight+1||
               output.scrollWidth>output.clientWidth+1||end.top<box.top-1||end.bottom>box.bottom+1||
               output.clientHeight<2*end.height-1)
              return [screen.clientWidth,screen.scrollWidth,screen.clientHeight,screen.scrollHeight,
                output.clientHeight,output.scrollHeight,output.scrollTop,end.top-box.top,end.bottom-box.bottom];
          });
          if(issue)errors.push([id,lang,width,height,issue]);
        }
        await click('.language');
      }
      await eject();
    }
    console.log(engine,JSON.stringify(errors));
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
