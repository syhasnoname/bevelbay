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
  function receive(event){
    if(event.source!==frame.contentWindow)return;
    const msg=event.data;
    if(typeof msg?.type!=='string'||!msg.type.startsWith(id+':'))return;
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
    quiet(){ send('stop') },
    dispose(){ window.removeEventListener('message',receive);desk.remove() }
  };
};
