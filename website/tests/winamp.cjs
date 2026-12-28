const {assert, launch, engine, entry} = require('./site.cjs');

// Both disks are self-contained. Observe play() too, since a blocked source
// may never reach the network and Yi's Audio object is outside the DOM.
async function guardAudio(page, errors) {
  await page.context().route('**/*', route => {
    const req = route.request(), url = req.url();
    if (url.startsWith('blob:') || url.startsWith('data:') ||
        (req.isNavigationRequest() && url.split(/[?#]/)[0] === entry.split(/[?#]/)[0])) {
      return route.continue();
    }
    errors.push(req.resourceType() + ' ' + url.slice(0, 100));
    return route.abort();
  });
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    window.audioCalls = [];
    HTMLMediaElement.prototype.play = function () {
      window.audioCalls.push({audio: this, local: this.src.startsWith('blob:')});
      return play.call(this);
    };
  });
}

async function checkSilent(panel) {
  assert.equal(await panel.locator('.playlist button, .amp-list button').count(), 0);
  assert.equal(await panel.locator('a[href], a:visible').count(), 0);
  const state = await panel.evaluate(el => {
    const audio = el.querySelector('audio') || window.audioCalls.at(-1)?.audio;
    return {
      disabled: ['上一首', '播放', '暂停', '停止', '下一首'].every(label => el.querySelector('[aria-label="'+label+'"]')?.disabled),
      source: audio?.getAttribute('src') ?? null,
      idle: !audio || (audio.paused && audio.currentTime === 0),
      nonLocalCalls: window.audioCalls.filter(call => !call.local).length
    };
  });
  assert.deepEqual(state, {disabled:true, source:null, idle:true, nonLocalCalls:0});
  assert.doesNotMatch(await panel.innerText(), /30\s*秒试听|试听中|试听失败|无法播放/);
}
module.exports = {guardAudio, checkSilent};

// Offline playlist check for disk 03.
if (require.main === module) (async()=>{
 const b=await launch();
 try{
 const p=await b.newPage({viewport:{width:1280,height:900},offline:entry.startsWith('file:'),reducedMotion:'reduce'});
 p.setDefaultTimeout(9000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await guardAudio(p,errors);
 await p.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{throw Error('Tab mode')}});
 const q=s=>p.locator(s).first(),f=p.frameLocator('.bb-desktop98 iframe');
 const shot=async name=>{if(process.env.WEBSITE_SHOTS)await f.locator('.rui-window[data-app=amp]').screenshot({path:process.env.WEBSITE_SHOTS+'/win98-'+name+'.png'})};
 await p.goto(entry+(entry.includes('?')?'&':'?')+'disk=desktop98#bb-gallery');
 await q('[data-view=room]').waitFor();await q('.insert').click();await q('.bb-ready').waitFor();await q('.bb-power').click();
 await f.locator('.rui-shortcut[data-app=amp]').click();
 const panel=f.locator('.amp');
 await panel.locator('.playlist').waitFor({state:'attached'});
 await checkSilent(panel);
 await shot('open');
 await p.setViewportSize({width:360,height:800});await p.waitForTimeout(250);await shot('mobile');
 await checkSilent(panel);
 assert.deepEqual(errors,[]);console.log(engine,'PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
