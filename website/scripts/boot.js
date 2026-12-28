(() => {
  const root = document.getElementById('bbBoot');
  const $ = selector => root.querySelector(selector);
  const room=$('.bb-room'), glass=$('.bb-glass'), slot=$('.bb-slot'), portal=$('.bb-portal');
  const list=$('.bb-list'), power=$('.bb-power'), eject=$('.bb-eject'), call=$('.bb-call');
  const terminal=$('.bb-dos'), output=$('.dos-output'), standby=$('.bb-wait');
  const copyButton=$('.bb-mouse-copy'), copyTip=$('.bb-copy-tip span'), manual=$('.bb-copy-manual');
  const lines=terminal.querySelectorAll('div:not(.dos-output)');
  new ResizeObserver(()=>{output.scrollTop=output.scrollHeight}).observe(output);
  // Keep each running session separate from its disk description.
  const disks=BBProjects.map(app=>({
    app, id:app.id, name:app.title, desc:app.desc, colors:app.colors, label:app.label, draft:{}
  }));
  const options = {duration:1000, speed:1};
  const requested=new URLSearchParams(location.search).get('disk');
  let active=Math.max(0,disks.findIndex(d=>d.id===requested)),lang=0, selected=null, phase='idle', drag=null, session;
  const t=(zh,en)=>lang?en:zh;
  const motion=()=>document.getElementById('bbShore').dataset.still!=='true'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,motion()?ms/options.speed:0));
  const ease='cubic-bezier(.22,.74,.19,1)';
  async function move(node,frames,ms,easing=ease) {
    if(!motion() || !node.animate)return;
    const a=node.animate(frames,{duration:ms/options.speed,easing});
    await a.finished.catch(()=>{});
  }
  let typingTimer, feedbackTimer, copyRequest=0;
  const promptText=app=>t(app.prompt,app.translation);
  const copyLabel=()=>t('点击复制提示词','Copy prompt');
  async function copyPrompt(){
    if(!selected||phase!=='idle'||terminal.hidden)return;
    const request=++copyRequest;
    const text=promptText(selected.app);
    clearTimeout(feedbackTimer);
    try{
      await navigator.clipboard.writeText(text);
      if(request!==copyRequest)return;
      copyTip.textContent=t('已复制提示词','Prompt copied');
      feedbackTimer=setTimeout(()=>{copyTip.textContent=copyLabel()},1800);
    }catch{
      if(request!==copyRequest)return;
      copyTip.textContent=copyLabel();
      const field=$('#bb-copy-text');
      field.value=text;
      $('#bb-copy-help').textContent=t('请手动复制以下提示词','Copy this prompt manually');
      $('.bb-copy-manual button').textContent=t('关闭','Close');
      manual.showModal();
      field.focus();
      field.select();
    }
  }
  copyButton.onclick=copyPrompt;
  glass.onclick=copyPrompt;
  function clearTerminal(){
    clearTimeout(typingTimer);
    clearTimeout(feedbackTimer);
    copyRequest++;
    copyButton.hidden=true;
    terminal.hidden=true;
    call.hidden=true;
    for(const line of lines){
      line.classList.remove('typing');
      line.textContent='';
    }
  }
  function readDisk(animate){
    clearTerminal();
    standby.hidden=!!selected;
    if(!selected)return;
    const app=selected.app;
    const drive='C:\\>';
    const text=[
      drive+' TYPE README.TXT',
      t('作品名称：','Demo: ')+selected.name[lang],
      t('应用模型：','App model: ')+app.model,
      t('创作提示词：','Prompt (translated):'),
      promptText(app),
      drive
    ];
    terminal.hidden=false;
    call.hidden=false;
    copyTip.textContent=copyLabel();
    copyButton.setAttribute('aria-label',copyLabel());
    copyButton.hidden=false;
    let row=0, column=0;
    function type(){
      const instant=!animate||!motion();
      while(row<lines.length){
        const line=lines[row], value=text[row];
        line.classList.add('typing');
        column=instant?value.length:column+1;
        line.textContent=value.slice(0,column);
        if(line.parentElement===output)output.scrollTop=output.scrollHeight;
        if(column<value.length){
          const delay=row===0?55:row===4?(lang?15:37):30;
          typingTimer=setTimeout(type,/[。！？]/.test(value[column-1])?180:delay);
          return;
        }
        if(row===lines.length-1)return;
        line.classList.remove('typing');
        row++;
        column=0;
        if(!instant){
          typingTimer=setTimeout(type,row===1?270:130);
          return;
        }
      }
    }
    type();
  }
  function refresh(){
    const current=disks[active];
    room.classList.toggle('bb-ready',!!selected);
    room.setAttribute('aria-label',t('海湾电脑室 · AI 作品廊','Computer room · AI showcase'));
    $('.bb-guide').textContent=selected
      ? t(selected.name[0]+'已就位，按下绿色电源键。',selected.name[1]+' is ready. Press power.')
      : t('左右翻盘，点击软盘或拖到主机','Pick a disk, then click or drag it in.');
    $('.disk-name').textContent=current.name[lang];
    $('.model').textContent=current.app.model;
    $('.number').textContent='0'+(active+1)+' / 03';
    $('.bb-wait strong').textContent=current.name[lang];
    $('.bb-wait small').textContent=current.desc[lang];
    $('.insert').textContent=selected?t('弹出软盘','Eject'):t('插入软盘','Insert');
    $('.left').setAttribute('aria-label',t('上一张软盘','Previous disk'));
    $('.right').setAttribute('aria-label',t('下一张软盘','Next disk'));
    power.setAttribute('aria-label',t('按下电源开机','Power on'));
    eject.setAttribute('aria-label',t('弹出软盘','Eject disk'));
    call.textContent=t('按下电源','Power on');
    eject.disabled=!selected;
    slot.style.setProperty('--disk-color',selected?selected.colors[2]:'transparent');
    disks.forEach((d,i)=>{
      const b=d.button;
      b.classList.toggle('front',i===active);
      b.classList.toggle('prev',(i+1)%3===active);
      b.classList.toggle('next',(i+2)%3===active);
      b.setAttribute('aria-pressed',String(d===selected));
      b.setAttribute('aria-label',(i===active?t('插入','Insert '):t('翻到','Preview '))+d.name[lang]);
    });
  }
  async function preview(i){
    if(phase!=='idle'||drag)return;
    if(selected)await choose(null);
    active=i;
    refresh();
    move($('.bb-wait canvas'),[{opacity:.25},{opacity:1}],260);
  }
  const flip=by=>preview((active+by+3)%3);
  $('.left').onclick=()=>flip(-1);
  $('.right').onclick=()=>flip(1);
  $('.insert').onclick=()=>choose(disks[active]);
  $('.crate').onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||drag||phase!=='idle')return;
    e.preventDefault();
    flip(e.key==='ArrowRight'?1:-1).then(()=>{
      if(e.target.closest('.bb-disk'))disks[active].button.focus({preventScroll:true});
    });
  };
  // Ghost coordinates stay relative to the room so scrolling cannot move the drive.
  function lift(d) {
    const original=d.button.querySelector('canvas');
    const r=original.getBoundingClientRect(), base=root.getBoundingClientRect();
    const ghost=original.cloneNode();
    ghost.getContext('2d').drawImage(original,0,0);
    ghost.className='bb-ghost';
    Object.assign(ghost.style,{width:original.offsetWidth+'px',left:r.left-base.left+(r.width-original.offsetWidth)/2+'px',top:r.top-base.top+(r.height-original.offsetWidth)/2+'px'});
    root.append(ghost);
    d.button.classList.add('bb-lift');
    return ghost;
  }
  function drop(d,ghost) {
    ghost.remove();
    d.button.classList.remove('bb-lift');
  }
  async function slide(d,ghost,out=false) {
    const port=slot.getBoundingClientRect(), base=root.getBoundingClientRect();
    const dx=port.left+port.width/2-base.left-ghost.offsetLeft-ghost.offsetWidth/2;
    const dy=port.top+port.height/2-base.top-ghost.offsetTop;
    const scale=port.width*.86/ghost.offsetWidth;
    const approach='translate('+dx+'px,'+dy+'px) scale('+scale+') ';
    const frames=[
      {transform:ghost.style.transform||'rotate(-4deg)',clipPath:'inset(0)',offset:0},
      {transform:approach+'rotateX(61deg)',clipPath:'inset(0)',offset:.62},
      {transform:approach+'rotateX(61deg) translateY(-97%)',clipPath:'inset(97% 0 0 0)',offset:1}
    ];
    if(out)frames.reverse().forEach(f=>f.offset=1-f.offset);
    await move(ghost,frames,out?470:740,'cubic-bezier(.35,.1,.35,1)');
    drop(d,ghost);
  }
  async function choose(d,ghost) {
    if (phase!=='idle'||drag)return;
    phase='loading';
    const old=selected;
    if(old){
      selected=null;
      readDisk(false);
      refresh();
      await slide(old,lift(old),true);
    }
    if(d && old!==d){
      await slide(d,ghost||lift(d));
      selected=d;
      refresh();
      readDisk(true);
      root.dispatchEvent(new CustomEvent('bb-disk-inserted',{detail:d.id}));
      power.focus({preventScroll:true});
    } else old?.button.focus({preventScroll:true});
    phase='idle';
  }
  disks.forEach(d=>{
    const b=document.createElement('button');
    b.type='button';b.className='bb-disk cursor-interaction';b.dataset.disk=d.id;
    b.style.setProperty('--disk-ink',d.colors[0]);
    b.innerHTML='<canvas aria-hidden="true" width="120" height="120"></canvas>';
    d.button=b;
    const canvas=b.querySelector('canvas');
    root.paintDisk(canvas,d);
    let suppress=false;
    b.onclick=e=>{if(!suppress||!e.detail){if(d===disks[active])choose(d);else preview(disks.indexOf(d))}};
    canvas.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||phase!=='idle'||drag||d===selected||d!==disks[active])return;
      suppress=false;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
      if(!drag.ghost && Math.hypot(dx,dy)<6)return;
      if(!drag.ghost){
        drag.ghost=lift(d);
        room.classList.add('bb-drop');
      }
      drag.ghost.style.transform='translate('+dx+'px,'+dy+'px) rotate(-4deg)';
    };
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      if(drag?.id!==e.pointerId)return;
      const ghost=drag.ghost,dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      drag=null;
      room.classList.remove('bb-drop');
      if(!ghost)return;
      suppress=true;
      setTimeout(()=>{suppress=false},400);
      const m=$('.bb-machine').getBoundingClientRect();
      const x=(e.clientX-m.left)/m.width,y=(e.clientY-m.top)/m.height;
      if(e.type==='pointerup'&&x>.12&&x<.94&&y>.57&&y<.86)choose(d,ghost);
      else {
        phase='returning';
        move(ghost,[{transform:ghost.style.transform},{transform:'none'}],260).then(()=>{
          drop(d,ghost);phase='idle';if(e.type==='pointerup'&&Math.abs(dx)>44&&Math.abs(dy)<Math.abs(dx)*.48)flip(dx>0?-1:1);
        });
      }
    };
    list.append(b);
  });
  root.demoPrompts=disks.map(({id,name,app})=>({id,name,app}));
  eject.onclick=()=>choose(null);

  async function travel(back=false){
    // Clip and scale about the real CRT center, with uniform scale for the desktop.
    const g=glass.getBoundingClientRect(), box=portal.getBoundingClientRect();
    const dx=g.left+g.width/2-box.left-box.width/2, dy=g.top+g.height/2-box.top-box.height/2;
    const radius=g.width*.055;
    const clip=[g.top-box.top,box.right-g.right,box.bottom-g.bottom,g.left-box.left].map(v=>v+'px').join(' ');
    const scale=Math.max(g.width/box.width,g.height/box.height);
    const frame=[{clipPath:'inset('+clip+' round '+radius+'px)'},{clipPath:'inset(0px 0px 0px 0px round 0px)'}];
    const inner=[{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'},{transform:'translate(0,0) scale(1)'}];
    const r=room.getBoundingClientRect();
    room.style.transformOrigin=(g.left+g.width/2-r.left)+'px '+(g.top+g.height/2-r.top)+'px';
    const lens=[{transform:'none',filter:'brightness(1)'},{transform:'translate('+(-dx)+'px,'+(-dy)+'px) scale('+(1/scale)+')',filter:'brightness(.35)'}];
    const effects=[[portal,frame],[portal.firstElementChild,inner],[room,lens]];
    await Promise.all(effects.map(([el,frames])=>move(el,back?frames.reverse():frames,back?690:options.duration,'cubic-bezier(.58,.02,.23,1)')));
  }
  async function off(){
    if(phase!=='on')return;
    phase='shutdown';
    portal.inert=true;
    session.quiet();
    await travel(true);
    portal.hidden=true;
    session.dispose();session=null;
    $('.bb-logo').hidden=true;
    standby.hidden=false;
    await window.BBDisplay?.leave(root);
    room.inert=false;
    phase='idle';
    await choose(null);
  }
  power.onclick=async()=>{
    if(phase!=='idle'||drag)return;
    if(!selected){
      $('.bb-guide').textContent=t('请先点「插入软盘」。','Press Insert first.');
      move(list,[{transform:'translateX(0)'},{transform:'translateX(-6px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],360);
      disks[active].button.focus({preventScroll:true});
      return;
    }
    phase='starting';
    room.inert=true;
    clearTerminal();
    const expanded=window.BBDisplay?.enter(root);
    const logo=$('.bb-logo');
    standby.hidden=true;
    logo.hidden=false;
    logo.querySelector('span').textContent=selected.name[lang];
    await Promise.all([
      expanded,
      move(logo,[{transform:'scale(.15,.015)',filter:'brightness(3)'},{transform:'scale(1,.025)',offset:.4,filter:'brightness(2)'},{transform:'scale(1)',filter:'brightness(1)'}],330)
    ]);
    await move(logo.querySelector('i'),[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],730,'steps(11)');
    await wait(100);
    portal.hidden=false;
    portal.inert=true;
    session=mountDiskDesktop(portal,selected,lang,off);
    await travel();
    phase='on';
    portal.inert=false;
    session.focus();
  };
  root.setGalleryLanguage=value=>{
    lang=Number(value==='en');
    refresh();
    if(selected&&phase==='idle')readDisk(false);
  };
  refresh();
})();
