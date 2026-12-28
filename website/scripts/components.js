// Small pixel icons specific to the gallery. Each drawing uses a 32 × 32 grid.
function cabinetIcon(name){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  canvas.setAttribute('aria-hidden','true');
  const c=canvas.getContext('2d');
  const ink='#101328',gray='#bdc2ce',shade='#686e81',white='#fff',blue='#000080',
    sky='#009aff',teal='#008889',yellow='#ffda39',red='#ef3426';
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  function edge(x,y,w,h,bg=gray){
    box(x,y,w,h,ink);box(x+1,y+1,w-2,h-2,white);
    box(x+2,y+2,w-3,h-3,shade);box(x+2,y+2,w-4,h-4,bg);
  }
  function frame(x,y,w,h,color=blue){
    edge(x,y,w,h);box(x+2,y+2,w-4,5,color);box(x+3,y+4,5,1,white);
    box(x+w-7,y+3,4,3,white);box(x+w-6,y+4,2,1,ink);
  }
  function cursor(x,y){
    for(let i=0;i<14;i++)box(x,y+i,Math.min(i+1,11,28-i*2+1),1,ink);
    for(let i=2;i<=10;i++)box(x+1,y+i,i===10?2:Math.min(i-1,7),1,white);
    for(let i=0;i<7;i++){box(x+3+(i>>1),y+9+i,4,1,ink);if(i<6)box(x+4+(i>>1),y+9+i,2,1,white)}
  }
  function tick(x,y){
    for(let i=0;i<10;i++)box(x+i,y+(i<3?i:6-i),2,3,'#007943');
  }
  switch(name){
    case 'buttons':
      edge(1,6,27,15);
      for(const x of [6,11,15])box(x,10,1,7,blue);
      for(const y of [10,16])box(7,y,4,1,blue);
      for(let i=0;i<4;i++){box(19-i,10+i,1,1,blue);box(16+i,13+i,1,1,blue)}
      cursor(19,15);break;
    case 'text':
      edge(2,7,28,17);box(4,9,24,13,ink);box(5,10,23,12,white);
      for(let i=0;i<9;i++){
        box(10-(i>>1),11+i,2,1,blue);box(10+(i>>1),11+i,2,1,blue);
      }
      box(8,16,6,1,blue);box(21,4,2,23,ink);
      for(const y of [3,27]){box(18,y,3,1,ink);box(23,y,3,1,ink)}
      break;
    case 'menus':
      frame(1,2,29,21);box(3,10,25,10,white);edge(4,7,20,22);
      for(const y of [10,14,22,25])box(7,y,11,1,ink);
      box(6,16,16,5,blue);box(7,18,12,1,white);cursor(20,16);break;
    case 'windows':
      frame(2,3,22,18);box(4,11,18,8,teal);
      frame(9,11,22,18);box(11,19,18,8,white);
      for(const y of [20,22,24])box(13,y,12,1,shade);
      break;
    case 'checks':
      edge(2,3,27,26);
      for(const y of [6,17]){
        box(5,y,8,8,ink);box(6,y+1,6,6,white);
        box(16,y+2,10,1,blue);box(16,y+5,7,1,ink);
      }
      tick(6,8);break;
    case 'progress':
      edge(1,14,30,12);box(3,16,26,8,ink);box(4,17,25,7,white);
      for(let i=0;i<4;i++)box(5+i*4,18,3,5,blue);
      box(15,1,14,2,ink);box(15,15,14,2,ink);
      for(let i=0;i<12;i++){
        const k=Math.min(i,11-i,4);
        box(16+k,3+i,12-2*k,1,ink);box(17+k,3+i,10-2*k,1,i<2||i>8?yellow:'#98eeff');
      }
      box(21,5,2,9,'#ed9422');break;
    case 'table':
      frame(1,3,29,25,teal);box(3,11,25,15,white);
      for(const x of [9,17,25])box(x,11,1,15,shade);
      for(const y of [14,18,22])box(3,y,25,1,shade);
      box(10,15,7,3,sky);box(3,19,25,3,blue);break;
    case 'dialog':
      frame(1,4,30,22);edge(9,18,13,6);
      for(let i=0;i<10;i++)box(3+(i<2?1:0),8+i,11,1,yellow);
      box(8,9,2,5,ink);box(8,15,2,2,ink);
      box(16,11,11,1,ink);box(16,14,7,1,ink);
      break;
    case 'gallery':
      frame(1,2,30,27);box(3,10,26,16,white);
      [blue,red,teal,teal,yellow,blue].forEach((color,i)=>edge(5+i%3*8,11+Math.floor(i/3)*7,6,6,color));
      break;
  }
  return canvas;
}

// The outer window and the postcard window move within their own bounds.
function bindWindowHandle(handle,move,toggleSize,canMove){
  let pointer;
  handle.ondblclick=toggleSize;
  handle.onpointerdown=e=>{
    if(!canMove()||e.button!==0||!e.isPrimary)return;
    handle.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  handle.onpointermove=e=>{
    if(e.pointerId!==pointer?.id)return;
    move(e.clientX-pointer.x,e.clientY-pointer.y);
    pointer.x=e.clientX;pointer.y=e.clientY;
  };
  handle.onlostpointercapture=()=>pointer=null;
  handle.onkeydown=e=>{
    if(!canMove()||e.target!==handle||!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    move(e.key==='ArrowLeft'?-10:e.key==='ArrowRight'?10:0,
         e.key==='ArrowUp'?-10:e.key==='ArrowDown'?10:0);
  };
}

function initGalleryWindow(root,tr,onClose){
  const launch=document.querySelector('.cabinet-link');
  const title=root.querySelector('#cabinet-name');
  const maximize=root.querySelector('.cabinet-size'),close=root.querySelector('.cabinet-close');
  const body=root.querySelector('#cabinet-body');
  launch.prepend(cabinetIcon('gallery'));
  title.prepend(cabinetIcon('gallery'));
  let full=false,x=0,y=0;
  function move(dx=0,dy=0){
    if(!root.open)return;
    if(full){root.style.translate="none";return}
    const boundX=Math.max(0,(document.documentElement.clientWidth-root.offsetWidth)/2-2);
    const boundY=Math.max(0,(window.innerHeight-root.offsetHeight)/2-2);
    x=Math.min(boundX,Math.max(-boundX,x+dx));
    y=Math.min(boundY,Math.max(-boundY,y+dy));
    root.style.translate=x+'px '+y+'px';
  }
  function labels(){
    close.title=tr('关闭','Close');
    maximize.title=full?tr('还原窗口','Restore window'):tr('最大化','Maximize');
    title.title=tr('拖动或用方向键移动，双击切换大小','Drag or use the arrow keys to move. Double-click to resize.');
    for(const b of [maximize,close])b.setAttribute('aria-label',b.title);
  }
  function toggleSize(){
    full=!full;
    root.classList.toggle('maximized',full);
    labels();move();
  }
  bindWindowHandle(title,move,toggleSize,()=>!full);
  maximize.onclick=toggleSize;
  new ResizeObserver(()=>move()).observe(root);
  window.addEventListener('resize',()=>move());

  function open(){
    if(root.open)return;
    x=y=0;
    if(full)toggleSize();
    root.showModal();
    body.scrollTop=0;
    move();
  }
  launch.onclick=open;
  close.onclick=()=>root.close();
  root.onclose=()=>{
    if(root.open)return;
    onClose();
    if(location.hash==='#bb-components')history.replaceState(null,'','#bb-skins');
    launch.focus({preventScroll:true});
  };
  // A drag ending outside the window must never dismiss it.
  function outside(e){
    const rect=root.getBoundingClientRect();
    return e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom;
  }
  let backdrop=false;
  root.onpointerdown=e=>backdrop=e.target===root&&outside(e)&&e.button===0;
  root.onclick=e=>{
    if(backdrop&&e.target===root&&outside(e))root.close();
    backdrop=false;
  };
  function followLink(){
    if(location.hash==='#bb-components'){
      document.querySelector('#bb-skins').scrollIntoView({behavior:'instant'});
      open();
    }else if(root.open){
      root.querySelector('dialog[open]')?.close();
      root.close();
    }
  }
  window.addEventListener('hashchange',followLink);
  window.addEventListener('load',followLink,{once:true});
  return labels;
}

function initComponentGallery(root,tr){
  const q=s=>root.querySelector(s);
  const all=s=>[...root.querySelectorAll(s)];
  const ui=window.BevelBay;
  const icons=q('.cabinet-icons');
  const preview=q('.cabinet-preview'),stage=q('.card-stage'),card=q('.card-frame');
  const handle=q('.card-handle'),size=q('.card-size'),message=q('#card-message');
  const stamp=q('#use-stamp'),mono=q('#use-mono'),send=q('.send-card');
  const progress=q('progress'),develop=q('.develop'),table=q('table');
  const tabs=[
    ['buttons','按钮','Buttons','按下按钮，换一张海湾风景。','Press a button to change the view.'],
    ['text','输入框','Text field','在明信片上写一句话。','Write a message on the postcard.'],
    ['menus','菜单','Menus','打开菜单，换一张风景或调色。','Open a menu to change the scene or colors.'],
    ['windows','窗口','Windows','拖动标题栏，或用方向键移动窗口。','Drag the title bar or use the arrow keys to move the window.'],
    ['checks','选择控件','Checks','勾选或取消勾选，看看明信片的变化。','Check the boxes to change the postcard.'],
    ['progress','进度条','Progress','让底片慢慢显影，随时可以暂停。','Develop the photo. Pause whenever you like.'],
    ['table','表格','Table','点表头排序，选一张照片打开。','Sort by a column, then open a photo.'],
    ['dialog','对话框','Dialog','试着寄一张明信片，仅在本页模拟。','Try sending a postcard. Nothing leaves this page.']
  ];
  const files=[['SEA.BMP','12:00'],['DUSK.BMP','18:20'],['NIGHT.BMP','21:05']];
  let current=0,scene=0,tone='color',timer=null,sort='time',ascending=true,large=false;
  let dx=0,dy=0;
  q('.rui-confirm-body').prepend(ui.icon('inbox',48));
  const pictures=files.map((_,i)=>ui.createAlbumScene(i));
  const buttons=tabs.map(([id],i)=>{
    const tab=document.createElement('button'),panel=q('[data-example='+id+']');
    tab.id='cabinet-tab-'+id;
    tab.setAttribute('role','tab');
    panel.id='cabinet-panel-'+id;
    panel.setAttribute('role','tabpanel');
    panel.setAttribute('aria-labelledby',tab.id);
    tab.setAttribute('aria-controls',panel.id);
    tab.append(cabinetIcon(id),document.createElement('span'));
    tab.onclick=()=>select(i);
    icons.append(tab);
    return tab;
  });
  icons.onkeydown=e=>{
    const steps={ArrowRight:1,ArrowLeft:-1,ArrowUp:-4,ArrowDown:4,Home:-current,End:7-current};
    if(!Object.hasOwn(steps,e.key))return;
    e.preventDefault();
    select((current+steps[e.key]+8)%8);
    buttons[current].focus();
  };
  function select(i){
    if(current!==i){pause();menu.close()}
    current=i;
    buttons.forEach((tab,j)=>{
      tab.tabIndex=i===j?0:-1;
      tab.setAttribute('aria-selected',String(i===j));
      q('#'+tab.getAttribute('aria-controls')).hidden=i!==j;
    });
    const [id,,,zh,en]=tabs[i];
    preview.dataset.active=id;
    stage.hidden=id==='table';
    handle.hidden=id!=='windows';
    q('.cabinet-tip').textContent=tr(zh,en);
    position();
  }
  function picture(i){
    scene=i;
    q('.card-art').replaceChildren(pictures[i]);
    for(const b of all('[data-scene]'))b.setAttribute('aria-pressed',String(Number(b.dataset.scene)===i));
    for(const row of table.tBodies[0].rows)row.querySelector('button').setAttribute('aria-pressed',String(+row.dataset.index===i));
    handle.firstElementChild.textContent=files[i][0];
    describeCard();
  }
  function describeCard(){
    q('.postcard').setAttribute('role','img');
    q('.postcard').setAttribute('aria-label',[q('[data-scene="'+scene+'"]').textContent,message.value].filter(Boolean).join(' · '));
  }
  function tint(value){
    tone=value;
    mono.checked=value==='mono';
    q('.card-art').dataset.tone=value;
  }
  for(const b of all('[data-scene]'))b.onclick=()=>picture(+b.dataset.scene);
  stamp.onchange=()=>q('.card-stamp').hidden=!stamp.checked;
  mono.onchange=()=>tint(mono.checked?'mono':'color');
  message.oninput=()=>{
    q('.card-text').textContent=message.value;
    describeCard();
  };
  const menu=ui.createMenuBar(q('.rui-menubar'),{
    onCommand:value=>/^\d$/.test(value)?picture(+value):tint(value)
  });

  const windowLabels=initGalleryWindow(root,tr,()=>{pause();menu.close()});

  function position(){
    if(handle.hidden||!root.open)return;
    const maxX=Math.max(0,(stage.clientWidth-card.offsetWidth)/2-3);
    const maxY=Math.max(0,(stage.clientHeight-card.offsetHeight)/2-3);
    dx=Math.min(maxX,Math.max(-maxX,dx));
    dy=Math.min(maxY,Math.max(-maxY,dy));
    card.style.setProperty('--offset',dx+'px '+dy+'px');
  }
  new ResizeObserver(position).observe(stage);
  function resize(maximized){
    large=maximized;
    stage.classList.toggle('enlarged',large);
    size.classList.toggle('restore',large);
    size.setAttribute('aria-label',large?tr('还原窗口','Restore window'):tr('最大化','Maximize'));
    handle.firstElementChild.tabIndex=large?-1:0;
    dx=dy=0;position();
  }
  size.onclick=()=>resize(!large);
  q('.center-card').onclick=()=>resize(false);
  // Only the title text is a handle, so a resize click never starts a drag.
  bindWindowHandle(handle.firstElementChild,(x,y)=>{dx+=x;dy+=y;position()},size.onclick,()=>!large);
  function updateProgress(){
    const value=progress.value+'%';
    q('.develop-percent').textContent=value;
    preview.style.setProperty('--developed',value);
    develop.textContent=timer?tr('暂停','Pause'):progress.value===100?tr('重来','Again'):tr('显影','Develop');
  }
  function pause(){
    clearInterval(timer);timer=null;
    updateProgress();
  }
  develop.onclick=()=>{
    if(timer)return pause();
    if(progress.value===100)progress.value=0;
    timer=setInterval(()=>{
      progress.value++;
      if(progress.value>=100)pause();else updateProgress();
    },65);
    updateProgress();
  };
  function sortPhotos(){
    const column=sort==='name'?0:1;
    for(const b of all('[data-sort]')){
      if(b.dataset.sort===sort)b.parentElement.setAttribute('aria-sort',ascending?'ascending':'descending');
      else b.parentElement.removeAttribute('aria-sort');
    }
    const indices=[0,1,2].sort((a,b)=>files[a][column].localeCompare(files[b][column])*(ascending?1:-1));
    for(const i of indices)table.tBodies[0].append(q('tr[data-index="'+i+'"]'));
  }
  files.forEach(([name,time],i)=>{
    const row=table.tBodies[0].insertRow();
    row.dataset.index=i;
    const pick=document.createElement('button');
    pick.append(ui.icon('album',20),name);
    pick.onclick=()=>picture(i);
    row.insertCell().append(pick);
    row.insertCell().textContent=time;
    row.onclick=e=>{if(!pick.contains(e.target))pick.click()};
  });
  for(const b of all('[data-sort]'))b.onclick=()=>{
    ascending=sort!==b.dataset.sort||!ascending;sort=b.dataset.sort;sortPhotos();
  };
  q('.open-card').onclick=()=>{select(0);buttons[0].focus()};
  send.onclick=async()=>{
    const confirmed=await ui.confirmAction(q('dialog'),{trigger:send});
    if(confirmed)q('.postmark').hidden=false;
    q('.cabinet-tip').textContent=confirmed?tr('已盖上邮戳，模拟投递完成。','Postmarked. Simulated delivery complete.'):tr('已取消投递。','Delivery canceled.');
  };
  q('.cabinet-reset').onclick=()=>{
    pause();progress.value=40;updateProgress();
    message.value='';message.oninput();
    stamp.checked=true;stamp.onchange();tint('color');
    sort='time';ascending=true;sortPhotos();
    q('.postmark').hidden=true;
    resize(false);picture(0);select(current);
  };
  function sync(xp){
    root.classList.toggle('rui98',!xp);
    root.classList.toggle('rui-theme-cobaltxp',xp);
    buttons.forEach((tab,i)=>tab.lastElementChild.textContent=tr(tabs[i][1],tabs[i][2]));
    handle.firstElementChild.title=tr('用方向键移动窗口','Move window using arrow keys');
    message.placeholder=tr('见字如面。','Wish you were here.');
    send.textContent=tr('寄明信片…','Send postcard…');
    progress.setAttribute('aria-label',tr('显影进度','Photo development'));
    q('.rui-menubar').setAttribute('aria-label',tr('明信片菜单','Postcard menu'));
    size.setAttribute('aria-label',large?tr('还原窗口','Restore window'):tr('最大化','Maximize'));
    windowLabels();picture(scene);select(current);updateProgress();
  }
  resize(false);
  return {sync};
}
