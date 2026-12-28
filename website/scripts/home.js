(() => {
  'use strict';
  const root=document.getElementById('bbShore');
  const q=(s,el=root)=>el.querySelector(s), all=(s,el=root)=>[...el.querySelectorAll(s)];
  const head=q('.headland'),stage=q('#bbBoot');
  const promptFile=q('.prompt-file'), prompt=q('.prompt'), instructions=q('#install-text');
  for(const demo of stage.demoPrompts){
    const option=new Option(demo.name[0]+'.txt',demo.id);
    option.dataset.en=demo.name[1]+'.txt';
    promptFile.add(option);
  }
  const localized=all('[data-en]').map(el=>[el,el.textContent,el.dataset.en]);
  const params=new URLSearchParams(location.search);
  let lang=params.get('lang')==='en'?'en':'zh';
  let skin=params.get('theme')==='cobaltxp'?'xp':'98',paused=false;
  const tr=(zh,en)=>lang==='zh'?zh:en;
  const pressed=(b,on)=>b.setAttribute('aria-pressed',String(on));
  const doc='https://github.com/syhasnoname/bevelbay';
  for(const i of all('[data-icon]')){
    i.setAttribute('aria-hidden','true');
    i.append(BevelBay.icon(i.dataset.icon,20));
  }
  const labels={
    dawn:['清晨','Dawn'],day:['白天','Day'],dusk:['傍晚','Dusk'],night:['夜间','Night'],
    auto:['跟随当地时间','Use local time']
  };
  const coast=window.BBCoast(q('.ocean'),state=>{
    paused=state.paused;
    root.dataset.still=paused;
    const time=[state.now.getHours(),state.now.getMinutes()].map(v=>String(v).padStart(2,'0')).join(':');
    q('time').textContent=time;
    head.dataset.period=state.period;
    stage.dataset.period=state.period;
    head.setAttribute('aria-label',tr('像素海岸','Pixel coast')+' · '+tr(...labels[state.period]));
    q('.sky-panel').setAttribute('aria-label',tr('海湾时段','Time of day'));
    for(const b of all('[data-sky]')){
      const k=b.dataset.sky;
      pressed(b,k===state.follow);b.dataset.now=k===state.period;
      b.setAttribute('aria-label',tr(...labels[k])+(k==='auto'?' '+time+' · '+tr(...labels[state.period]):''));
    }
    q('.motion').setAttribute('aria-label',paused?tr('播放动效','Play animation'):tr('暂停动效','Pause animation'));
    q('.motion path').setAttribute('d',paused?'M5 2L17 10L5 18Z':'M4 3h4v14H4zM12 3h4v14h-4z');
  });
  const sample=q('.sample-window');
  const cabinet=initComponentGallery(q('#bb-components'),tr);
  function showTheme(){
    const xp=skin==='xp';
    q('#bb-skins').dataset.skin=skin;
    q('.skin-era').textContent=xp?tr('Windows XP 风格','Inspired by Windows XP'):tr('Windows 98 风格','Inspired by Windows 98');
    q('#theme-name').textContent=xp?'CobaltXP':'Teal98';
    for(const p of all('[data-story]'))p.setAttribute('aria-hidden',String(p.dataset.story!==skin));
    q('.skin-choices').setAttribute('aria-label',tr('选择主题','Choose a theme'));
    for(const b of all('[data-style]'))pressed(b,b.dataset.style===skin);
    sample.classList.toggle('rui98',!xp);
    sample.classList.toggle('rui-theme-cobaltxp',xp);
    cabinet.sync(xp);
  }
  // Interactive samples stay local. Changing theme or language keeps the selected sample.
  const action=q('.sample-tools button');
  const dial=q('[data-viewer=dial]'),files=q('[data-viewer=files]');
  for(const [panel,icon] of [[dial,'about'],[files,'folder']]){
    const pair=q('.pair',panel);
    pair.prepend(BevelBay.icon(icon,64));
    pair.append(BevelBay.icon(icon,64));
  }
  q('.route',files).append(BevelBay.icon('notes',32));
  let active='dial',connected=false,running=false,percent=36,phase=0;
  let timer,frame,lastTick;
  const ctx=q('[data-viewer=ribbons] canvas').getContext('2d');
  function draw(){
    const bounce=t=>1-Math.abs(t%2-1);
    ctx.clearRect(0,0,320,108);
    for(let i=0;i<16;i++){
      const t=phase+i*.022;
      ctx.strokeStyle='hsl('+((t*250)%360)+' 100% 64%)';
      ctx.beginPath();
      ctx.moveTo(4+312*bounce(.13+t*.9),4+100*bounce(.71+t*1.3));
      ctx.lineTo(4+312*bounce(.97+t*.61),4+100*bounce(.11+t*.82));
      ctx.lineTo(4+312*bounce(.31+t*1.2),4+100*bounce(.85+t*.51));
      ctx.lineTo(4+312*bounce(.8+t*.4),4+100*bounce(.91+t*1.8));
      ctx.closePath();ctx.stroke();
    }
  }
  function animate(now){
    phase+=Math.min(now-lastTick,100)/2200;
    lastTick=now;
    draw();
    frame=requestAnimationFrame(animate);
  }
  function syncAnimation(){
    cancelAnimationFrame(frame);
    if(active==='ribbons' && running && inView && !document.hidden){
      lastTick=performance.now();
      frame=requestAnimationFrame(animate);
    }
  }
  let inView=true;
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    syncAnimation();
  }).observe(sample);
  document.addEventListener('visibilitychange',syncAnimation);
  function updateSample(){
    q('.wire',dial).classList.toggle('busy',active==='dial'&&running);
    q('.route',files).classList.toggle('busy',active==='files'&&running);
    if(active==='dial'){
      q('.wire',dial).classList.toggle('active',connected);
      q('[role=status]',dial).textContent=connected?tr('已连接 · 56.0 Kbps','Connected · 56.0 Kbps'):
        running?tr('正在拨号…','Dialing…'):tr('电话线空闲','Line ready');
      action.textContent=connected?tr('断开','Disconnect'):running?tr('取消','Cancel'):tr('拨号','Dial');
    }else if(active==='files'){
      const finished=percent===100;
      const status=q('[role=status]',files);
      const name=finished?tr('复制完毕','Copy complete'):['SEA.BMP','TRAM.BMP','NIGHT.BMP'][Math.floor(percent/34)];
      if(status.textContent!==name)status.textContent=name;
      q('.percent',files).textContent=percent+'%';
      q('.track i',files).style.width=percent+'%';
      action.textContent=finished?tr('再复制一次','Copy again'):running?tr('暂停','Pause'):tr('继续复制','Resume');
    }else{
      draw();
      action.textContent=running?tr('停止','Stop'):tr('预览','Preview');
    }
  }
  function showSample(){
    const title={
      dial:tr('拨号网络 · 海湾在线','Dial-up · Bay Online'),
      files:tr('复制文件','Copy files'),
      ribbons:tr('显示属性','Display Properties')
    };
    q('#sample-title').replaceChildren(BevelBay.icon(active==='files'?'folder':'about',20),title[active]);
    q('.picker').setAttribute('aria-label',tr('示例窗口','Sample window'));
    for(const b of all('[data-sample]'))pressed(b,b.dataset.sample===active);
    for(const v of all('[data-viewer]'))v.hidden=v.dataset.viewer!==active;
    updateSample();
  }
  function stopSample(){
    running=false;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  }
  function copyStep(){
    percent++;
    if(percent===100)running=false;
    else timer=setTimeout(copyStep,85);
    updateSample();
  }
  action.onclick=()=>{
    if(running)stopSample();
    else if(active==='dial'&&connected)connected=false;
    else{
      running=true;
      if(active==='dial'){
        timer=setTimeout(()=>{connected=true;running=false;updateSample()},1800);
      }else if(active==='files'){
        if(percent===100)percent=0;
        timer=setTimeout(copyStep,85);
      }else syncAnimation();
    }
    updateSample();
  };
  const installStatus=q('.install-feedback'), promptStatus=q('.note-actions small');
  const copyRequests=new Map();
  function resetFeedback(status){
    copyRequests.delete(status);
    status.textContent='';
  }
  function showPrompt(){
    const {app}=stage.demoPrompts[promptFile.selectedIndex];
    prompt.textContent=tr(app.prompt,app.translation);
    resetFeedback(promptStatus);
  }
  // Some browsers keep :focus-visible on a select after pointer selection.
  promptFile.addEventListener('pointerdown',()=>promptFile.classList.add('pointer-focus'));
  for(const type of ['blur','keydown']){
    promptFile.addEventListener(type,()=>promptFile.classList.remove('pointer-focus'));
  }
  promptFile.addEventListener('change',showPrompt);
  stage.addEventListener('bb-disk-inserted',event=>{
    promptFile.value=event.detail;
    showPrompt();
  });
  function previewInstall(open){
    instructions.hidden=!open;
    const toggle=q('.preview-install');
    toggle.setAttribute('aria-expanded',String(open));
    q('span',toggle).textContent=open?tr('收起指令','Hide'):tr('查看指令','Preview');
  }
  function translate(){
    root.lang=tr('zh-CN','en');
    if(document.documentElement.hasAttribute('data-bevelbay-site')){
      document.documentElement.lang=root.lang;
      document.title='BevelBay · '+tr('从海岸到电脑室','From coast to computer room');
    }
    for(const [el,zh,en] of localized)el.textContent=tr(zh,en);
    q('.language').setAttribute('aria-label',tr('English','简体中文'));
    all('[data-doc]').forEach(el=>el.href=doc+tr('/blob/main/README.zh-CN.md','#readme'));
    resetFeedback(installStatus);
    previewInstall(!instructions.hidden);
    showPrompt();
    stage.setGalleryLanguage(lang);
    coast.sync();
    showTheme();
    showSample();
  }
  async function copy(el,feedback){
    const request=Symbol();
    copyRequests.set(feedback,request);
    try{
      await navigator.clipboard.writeText(el.textContent);
      if(copyRequests.get(feedback)!==request)return;
      feedback.textContent=el===instructions?tr('已复制，粘贴到 Codex 后发送。','Copied. Paste into Codex and send.'):tr('已复制','Copied');
    }catch{
      if(copyRequests.get(feedback)!==request)return;
      if(el===instructions)previewInstall(true);
      const range=new Range();
      range.selectNodeContents(el);
      const selection=getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent=tr('已选中，请手动复制。','Selected. Copy the text manually.');
    }
  }
  root.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b||b.closest('.bb-portal,.bb-room'))return;
    const d=b.dataset;
    if(d.sky){coast.select(d.sky);return}
    if(b.matches('.motion'))coast.motion(!paused);
    else if(b.matches('.language')){
      lang=tr('en','zh');
      translate();
    }else if(b.matches('.copy'))copy(prompt,promptStatus);
    else if(b.matches('.install-copy'))copy(instructions,installStatus);
    else if(b.matches('.preview-install'))previewInstall(instructions.hidden);
    else if(d.style){skin=d.style;showTheme()}
    else if(d.sample&&active!==d.sample){
      stopSample();
      active=d.sample;
      showSample();
    }
  });
  translate();
})();
