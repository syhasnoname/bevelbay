// Disk scripts register in the same order as the gallery and prompt menu.
window.BBProjects=[];

// Only the currently mounted desktop can send actions to this host.
window.mountDiskDesktop=function(portal,disk,lang,off){
  const {app:project,id}=disk;
  const {embedded,permissions}=project;
  const t=(zh,en)=>lang?en:zh;
  const desk=document.createElement('div');
  desk.className='bb-desktop bb-98 bb-embedded bb-'+id;
  desk.innerHTML=`
    <iframe class="bb-app" sandbox="allow-scripts" title="${project.title[lang]} · ${project.theme}"></iframe>
    <button class="bb-ok bb-exit">${t('关机换盘','Switch disk')}</button>
    <dialog class="bb-notes" aria-labelledby="disk-caption">
      <div class="bb-wtitle"><b id="disk-caption">${t('模型与提示词','Model & prompt')}</b>
        <button class="bb-back" aria-label="${t('关闭','Close')}">×</button></div>
      <div class="bb-text">
        <strong>${project.title[lang]} · ${project.theme}</strong>
        <p>${t('内置应用由 ','App built with ')}${project.model}</p>
        <b>${t('创作提示词','Prompt (translated)')}</b>
        <p class="bb-original" tabindex="0"></p>
        <button class="bb-ok bb-copy" autofocus>${t('复制提示词','Copy prompt')}</button>
        <span role="status"></span>
      </div>
    </dialog>`;
  const q=s=>desk.querySelector(s);
  const frame=q('iframe'), fallback=q('.bb-exit'), notes=q('dialog');
  const prompt=q('.bb-original'), status=q('[role=status]');
  if(permissions)frame.sandbox.add(...permissions);
  prompt.textContent=t(project.prompt,project.translation);
  fallback.onclick=off;
  q('.bb-back').onclick=()=>notes.close();
  q('.bb-copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(prompt.textContent);
      status.textContent=t('已复制','Copied');
    }catch{
      prompt.focus();
      getSelection().selectAllChildren(prompt);
      status.textContent=t('请手动复制','Copy the selection');
    }
  };
  // Keep the sandboxed city separate from the standalone game's own save.
  const cityKey='BevelBay.BayCity98.save.v1';
  const send=action=>frame.contentWindow?.postMessage({
    type:id+':'+action, lang, ...(action==='start'?disk.draft:{})
  },'*');
  notes.onclose=()=>send('resume');
  const browser=id==='yi98' ? mountYiBrowser(desk, frame) : null;
  function receive(event){
    if(event.source!==frame.contentWindow)return;
    const msg=event.data;
    if(typeof msg?.type!=='string'||!msg.type.startsWith(id+':'))return;
    if (browser && msg.type.startsWith('yi98:web-')) { browser.show(msg); return; }
    switch(msg.type.slice(id.length+1)){
      case 'ready':
        if(id==='yi98')disk.draft.visits=(disk.draft.visits||0)+1;
        if(id==='baycity' && disk.draft.city===undefined){
          try{disk.draft.city=localStorage.getItem(cityKey)}catch{disk.draft.city=null}
        }
        send('start');
        break;
      case 'loaded': fallback.hidden=true; break;
      case 'exit': off(); break;
      case 'notes': status.textContent=''; notes.showModal(); break;
      case 'journal':
        if(id==='yi98'&&Array.isArray(msg.entries))disk.draft.entries=msg.entries;
        break;
      case 'note': if(typeof msg.note==='string')disk.draft.note=msg.note; break;
      case 'save':
        if(id!=='baycity'||typeof msg.city!=='string')return;
        disk.draft.city=msg.city;
        try{
          localStorage.setItem(cityKey,msg.city);
          send('saved');
        }catch{send('temporary')}
        break;
    }
  }
  window.addEventListener('message',receive);
  if(embedded)frame.srcdoc=embedded;
  else frame.src='demos/'+id+'/index.html';
  portal.append(desk);
  return {
    focus(){ frame.focus({preventScroll:true});send('focus') },
    quiet(){ browser?.stop(); send('stop') },
    dispose(){ browser?.stop(); window.removeEventListener('message',receive);desk.remove() }
  };
};

// Called only from the current Yi disk's source-checked message handler.
function mountYiBrowser(desk, desktop) {
  let layer,
    web,
    ended = false;
  function destination(href) {
    if (typeof href !== 'string') return;
    try {
      const u = new URL(href);
      if (['https:', 'http:'].includes(u.protocol) && !u.username && !u.password) return u;
    } catch {}
  }
  function remove() {
    layer?.remove();
    layer = web = null;
  }
  function show(message) {
    if (ended || !desk.isConnected || !desktop.contentWindow) return;
    if (message.type === 'yi98:web-remove') return remove();
    const url = destination(message.href);
    if (!url) return;
    if (message.type === 'yi98:web-tab') {
      if (
        navigator.userActivation.isActive &&
        !desk.closest('[inert]') &&
        !desk.querySelector('dialog[open]')
      )
        window.open(url.href, '_blank', 'noopener,noreferrer');
      return;
    }
    if (message.type !== 'yi98:web-view') return;
    if (
      url.origin === location.origin ||
      (location.protocol === 'https:' && url.protocol === 'http:')
    )
      return;
    const { rect, scale, clips, active } = message;
    if (!rect) {
      if (layer) layer.hidden = true;
      return;
    }
    const valid = (a) => Array.isArray(a) && a.length === 4 && a.every(Number.isFinite);
    if (
      !valid(rect) ||
      ![1, 0.85, 0.72].includes(scale) ||
      !Array.isArray(clips) ||
      !clips.length ||
      clips.length > 96 ||
      !clips.every(valid)
    )
      return;
    const [x, y, w, h] = rect;
    if (w < 1 || h < 1 || w > desk.clientWidth + 2 || h > desk.clientHeight + 2) return;
    if (web && web.src !== url.href) remove();
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'bb-yi-web';
      layer.style.cssText = 'position:absolute;overflow:hidden;background:white';
      web = document.createElement('iframe');
      web.title = url.host;
      web.referrerPolicy = 'no-referrer';
      web.sandbox = 'allow-scripts allow-same-origin allow-forms';
      web.allowFullscreen = true;
      web.style.background = 'white';
      web.src = url.href;
      layer.append(web);
      desk.append(layer);
    }
    layer.hidden = false;
    Object.assign(layer.style, {
      left: x + 'px',
      top: y + 'px',
      width: w + 'px',
      height: h + 'px',
      clipPath:
        'path("' +
        clips
          .map(([l, t, r, b]) => 'M' + l + ' ' + t + 'H' + r + 'V' + b + 'H' + l + 'Z')
          .join(' ') +
        '")',
      pointerEvents: active ? 'auto' : 'none',
    });
    web.inert = !active;
    web.style.zoom = scale;
  }
  return {
    show,
    stop() {
      ended = true;
      remove();
    },
  };
}
