const {assert, launch, engine, entry, checkMenuKeys} = require('./site.cjs');
const {guardAudio, checkSilent} = require('./winamp.cjs');

async function checkAddressKeys(input, keyboard) {
  await input.fill('https://example.invalid/');
  const log = await input.evaluateHandle(el => {
    const controller = new AbortController();
    const state = {controller, submits: 0, keys: []};
    el.form.addEventListener('submit', e => {
      e.preventDefault();
      e.stopImmediatePropagation(); // Count submissions without starting navigation.
      state.submits++;
    }, {capture: true, signal: controller.signal});
    el.form.addEventListener('keydown', e => {
      if (e.key === 'Enter') state.keys.push([e.repeat, e.defaultPrevented]);
    }, {signal: controller.signal});
    return state;
  });
  try {
    for (const modifier of ['', 'Shift', 'Control', 'Alt', 'Meta']) {
      if (modifier) await keyboard.down(modifier);
      await keyboard.down('Enter');
      const first = await log.evaluate(s => s.submits);
      await keyboard.down('Enter');
      if (modifier) await keyboard.up(modifier);
      else await keyboard.down('Shift');
      await keyboard.down('Enter');
      if (!modifier) await keyboard.up('Shift');
      await keyboard.up('Enter');
      const {keys, submits} = await log.evaluate(s => {
        const submits = s.submits;
        s.submits = 0;
        return {keys: s.keys.splice(0), submits};
      });
      const label = modifier ? modifier + '+Enter' : 'Enter';
      assert.deepEqual(keys.map(k => k[0]), [false, true, true], label);
      // A modified first press may submit natively, depending on the engine.
      if (modifier) assert.ok(!keys[0][1] && first <= 1, label);
      else assert.equal(first, 1, label);
      assert.equal(submits, first, label + ' repeated submission');
    }
  } finally {
    await log.evaluate(s => s.controller.abort());
    await log.dispose();
  }
}

async function checkEmbeddedNavigation(page, desktop) {
  const target = 'https://www.baidu.com/';
  const input = desktop.locator('.address input');
  const frame = page.locator('.bb-yi-web iframe');
  const home = desktop.locator('.ie-start');
  const controls = desktop.locator('.ie-controls');
  const press = name => controls.getByRole('button', {name}).click();
  let loads = 0;
  const local = route => route.fulfill({contentType: 'text/html', body: 'Local page ' + ++loads});
  await page.route('https://**/*', local);
  const spy = await page.evaluateHandle(() => {
    const calls = [], open = window.open;
    window.open = (url, name) => { calls.push([url, name]); return null; };
    return {calls, restore() { window.open = open; }};
  });
  const online = await input.evaluateHandle(() => {
    Object.defineProperty(navigator, 'onLine', {configurable:true, value:true});
    return navigator;
  });
  async function loaded(number) {
    await frame.contentFrame().getByText('Local page ' + number, {exact:true}).waitFor();
    assert.doesNotMatch(await frame.getAttribute('sandbox'), /allow-popups/);
    assert.equal(await frame.getAttribute('referrerpolicy'), 'no-referrer');
  }
  try {
    await home.waitFor();
    assert.equal(await home.locator('.ie-shortcut').count(), 4);
    await input.fill('www.baidu.com');
    assert.equal(await frame.count(), 0);
    const actions = [
      () => input.press('Enter'),
      () => desktop.locator('.address button').click(),
      () => press('刷新')
    ];
    for (const [i, navigate] of actions.entries()) {
      await navigate();
      await loaded(i + 1);
      assert.equal(await frame.getAttribute('src'), target);
      assert.match(await desktop.locator('.browser .rui-statusbar output').innerText(), /如未显示，请点「新标签页」/);
    }
    await input.fill('像素画 & Windows 98');
    await input.press('Enter');
    await loaded(4);
    const search = new URL(await frame.getAttribute('src'));
    assert.equal(search.origin + search.pathname, 'https://www.bing.com/search');
    assert.equal(search.searchParams.get('q'), '像素画 & Windows 98');
    await press('后退');
    await loaded(5);
    assert.equal(await frame.getAttribute('src'), target);
    await press('前进');
    await loaded(6);
    assert.equal(await frame.getAttribute('src'), search.href);
    await input.fill(new URL('file:/sample.txt').href);
    await input.press('Enter');
    await input.press('Escape');
    assert.equal(await input.inputValue(), search.href);
    assert.deepEqual(await spy.evaluate(s => s.calls), []);
    await controls.locator('.original').click();
    await page.waitForFunction(s => s.calls.length, spy);
    assert.deepEqual(await spy.evaluate(s => s.calls), [[search.href, '_blank']]);
    await press('主页');
    await frame.waitFor({state:'detached'});
    await home.getByText('Windows 98', {exact:true}).click();
    await loaded(7);
    assert.equal(loads, 7);
    assert.equal(new URL(await frame.getAttribute('src')).searchParams.get('q'), 'Windows 98');
    assert.equal(page.context().pages().length, 1);
  } finally {
    await online.evaluate(nav => { delete nav.onLine; });
    await online.dispose();
    await spy.evaluate(s => s.restore());
    await spy.dispose();
    await page.unroute('https://**/*', local);
  }
}

// From the repository root, using the same environment as tests/browser.cjs.
(async()=>{
  const b=await launch();
  try{
    // Firefox blocks routed requests in offline mode and cannot display the
    // routed HTTPS subframe from file:. Serve the same bytes at a test origin.
    const file = entry.startsWith('file:');
    const routed = file && engine === 'firefox';
    const start = routed ? 'https://yi98.example.test/' : entry;
    const p=await b.newPage({viewport:{width:1280,height:920},offline:file && !routed,hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(6500);
    // The full-page suite covers real fullscreen. Keep this window resizable.
    await p.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{throw Error('Tab mode')}});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,160))});
    await guardAudio(p,errors);
    if (routed) {
      // guardAudio still rejects every other network request outside the mock pages.
      await p.route(start, route => route.fulfill({
        path: require('node:url').fileURLToPath(entry), contentType:'text/html; charset=utf-8'
      }));
    }
    const host=s=>p.locator(s).first(), desktop=p.frameLocator('.bb-yi98 iframe.bb-app');
    const q=s=>desktop.locator(s).first(), click=s=>q(s).click();
    const open=async id=>{await click('.rui-start');await click('.rui-menu-item[data-app='+id+']')};
    const close=id=>click('.rui-window[data-app='+id+'] [data-action=close]');
    const shot=async name=>{if(process.env.WEBSITE_SHOTS)await p.screenshot({path:process.env.WEBSITE_SHOTS+'/yi98-'+name+'.png'})};
    async function boot(){
      assert.equal(await host('.disk-name').textContent(),'Yi OS 98');
      assert.equal(await host('.model').textContent(),'GPT-6.3 Astra');
      await host('.insert').click();await host('.bb-ready').waitFor();
      assert.match(await host('.dos-title').textContent(),/Yi OS 98$/);
      assert.match(await host('.dos-model').textContent(),/GPT-6\.3 Astra$/);
      assert.equal(await host('.prompt-file').inputValue(),'yi98');
      assert.equal(await host('.prompt').textContent(),await host('.dos-prompt').textContent());
      await host('.bb-power').click();await host('.bb-portal:not([inert]) iframe').waitFor();
      await q('.bb-details').waitFor();
      assert.equal(await q('.greeting p').textContent(),'你好，我是 Yi');
      assert.equal(await desktop.locator('.rui-menu-item[data-app]').count(),10);
    }
    async function back(){
      await host('.bb-room:not(.bb-ready):not([inert])').waitFor();
      assert.equal(await p.evaluate(()=>document.activeElement.dataset.disk),'yi98');
    }
    await p.goto(start+'#bb-gallery');
    await host('[data-view=room]').waitFor();
    await shot('room');await boot();await shot('desktop');
    assert.ok(await q('.readme .paper').evaluate(el=>el.scrollHeight<=el.clientHeight+1),'README clipped');
    await click('.bb-details');
    assert.match(await host('.bb-notes[open]').innerText(),/GPT-6\.3 Astra/);
    await host('.bb-back').click();
    await desktop.getByRole('button',{name:'打开终端',exact:true}).click();
    for(const cmd of ['whoami','cat']){
      await q('.terminal input').fill(cmd);await q('.terminal input').press('Enter');
    }
    assert.match(await q('.terminal [role=log]').textContent(),/Yi[\s\S]+喵/);
    await shot('terminal');await close('dos');
    for(const id of ['computer','notes','bin','tasks','contact','home','music']){
      await open(id);
      await q('.rui-window[data-app='+id+'] .rui-content > *').waitFor({state:'attached'});
      if(id==='home'){
        await checkAddressKeys(q('.address input'),p.keyboard);
        await checkEmbeddedNavigation(p,desktop);
      }
      if(id==='notes'){
        await click('.pager button:last-child');
        assert.match(await q('.sheet').innerText(),/拨号/);
      }
      if(id==='music'){
        const panel=q('.player');
        await checkSilent(panel);
        if(engine==='chromium'){
          // Two seconds of silent mono PCM. No dependency on another disk's music.
          const wav=Buffer.alloc(44+16000,128);
          wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
          wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
          wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28);
          wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);
          wav.write('data',36);wav.writeUInt32LE(16000,40);
          await q('.player input[type=file]').setInputFiles({name:'test.wav',mimeType:'audio/wav',buffer:wav});
          await desktop.locator('.player .scope time').filter({hasText:/00:0[1-9]/}).waitFor();
          assert.equal(await panel.locator('a[href], a:visible').count(),0);
          assert.ok(await panel.evaluate(()=>window.audioCalls.at(-1)?.local));
          await shot('player');
        }
      }
      await close(id);
      if(id==='home')await p.locator('.bb-yi-web').waitFor({state:'detached'});
    }
    await open('guest');
    await q('.guest textarea').fill('你好，海湾！');await click('.guest button');
    await click('.rui-start');await checkMenuKeys(q('.rui-menu-item'));
    assert.ok(await q('.disk-shutdown').evaluate(el=>document.activeElement===el));
    await q('.disk-shutdown').press('Enter');await back();
    await host('.language').click();await p.setViewportSize({width:375,height:812});
    await boot();await shot('mobile');
    assert.equal(await q('.bb-exit').textContent(),'Switch disk');
    assert.equal(await q('.counter span').textContent(),'000002');
    await open('guest');
    assert.match(await q('.entries').textContent(),/你好，海湾！/);await close('guest');
    for(const width of [320,360,390,568,768]){
      await p.setViewportSize({width,height:width===568?320:800});
      assert.ok(await q('.rui-taskbar').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'taskbar '+width);
    }
    await q('.bb-exit').tap();await back();
    await host('.right').click();
    assert.equal(await host('.bb-disk.front').getAttribute('data-disk'),'baycity');
    assert.deepEqual(errors,[]);
    console.log(engine,'Yi OS 98 PASS');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
