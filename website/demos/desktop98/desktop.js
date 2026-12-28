(() => {
  const root = document.querySelector('#desktop');
  const desk = BevelBay.createDesktop(root, {locale:'zh-CN'});
  const select = s => root.querySelector(s);
  const area = select('.rui-workspace');
  const icons = select('.rui-icons');
  const tasks = select('.rui-tasks');

  // A waving flag on a shear grid, with a trail of individual pixels.
  function flag() {
    const point = (x,y) => [110 + x - y*.31, 21 + y + 12*Math.sin((x-7)*Math.PI/69)];
    function pane(x,y,w,h,color) {
      const n=Math.ceil(w/3);
      const row=offset=>Array.from({length:n+1},(_,i)=>point(x+i*w/n,y+offset));
      const coords=[...row(0),...row(h).reverse()].map(p=>p.map(v=>v.toFixed(1)).join(','));
      return `<polygon points="${coords.join(' ')}" fill="${color}"/>`;
    }
    let shapes=pane(0,0,136,118,'#080808');
    const colors=['#ff3416','#7bc700','#00a4ff','#ffcf00'];
    for(let i=0;i<4;i++) shapes+=pane(12+(i%2)*62,11+Math.floor(i/2)*53,50,43,colors[i]);
    for(let i=1;i<=7;i++) {
      const size=12-i;
      for(let j=0;j<9;j++) {
        if(i===7 && j%3===1) continue;
        const fill = (j===0||j===4||j===8||i===1||i===4) ? '#080808':colors[j<4?0:2];
        shapes+=pane(-i*11, j*13.4+(12-size)/2,size,size,fill);
      }
    }
    return `<svg aria-hidden="true" viewBox="-7 5 260 150">${shapes}</svg>`;
  }
  const emblem=flag();
  area.insertAdjacentHTML('afterbegin',`<div class="wallpaper" aria-hidden="true">${emblem}
    <div class="brand"><small>Microsoft<sup>®</sup></small><b>Windows</b><sup>®</sup><span>98</span></div>
  </div>`);
  select('.rui-start svg').outerHTML=emblem;
  root.addEventListener('keydown',e=>{
    if(e.key==='Enter' && e.repeat && !e.isComposing && e.keyCode!==229 && e.target.closest('button,form')) e.preventDefault();
  },true);
  const programs = [
    ['pc','我的电脑',500,370], ['docs','我的文档',450,330], ['net','网上邻居',430,310],
    ['ie','Internet Explorer',630,474], ['trash','回收站',410,295], ['dos','MS-DOS',520,360],
    ['qq','OICQ',184,504], ['amp','Winamp',368,matchMedia('(pointer:coarse)').matches?472:434], ['dict','金山词霸',420,300],
    ['paint','画图',560,445], ['note','记事本',460,330], ['calc','计算器',310,360],
    ['mines','扫雷',346,500], ['cards','翻牌配对',388,506], ['snake','贪吃蛇',376,548],
    ['five','五子棋',426,546], ['bricks','打砖块',382,540], ['maze','走迷宫',390,544]
  ];
  const mounts={...window.software,...window.games};
  const names = Object.fromEntries(programs.map(([id,title])=>[id,title]));
  function launchButton(id, label=names[id],size=30) {
    const b=document.createElement('button');
    b.type='button';
    b.title=label;
    b.append(BevelBay.icon(id,size),label);
    b.onclick=()=>desk.open(id);
    return b;
  }
  programs.forEach(([id,title,width,height],i)=>{
    const compactHeight = id==='amp' ? 472 : window.games[id] ? height+36 : height;
    desk.register({id,icon:id,title,width,height,compactHeight,resizable:!['calc','amp','qq'].includes(id),
      x:id==='qq' ? Math.max(0,area.clientWidth-width-50) : Math.max(18,(area.clientWidth-width)/2 + (i%3)*25),
      y:Math.max(8,(area.clientHeight-height)/2 + (i%4-2)*20),
      mount: el=>mounts[id](el,{desk,launchButton,names})});
  });

  function iconButton(id,label,action){
    const b=launchButton(id,'',18);
    b.title=label;
    b.setAttribute('aria-label',label);
    b.onclick=action;
    return b;
  }
  function showDesktop(){
    root.querySelectorAll('.rui-window:not([hidden])').forEach(w=>desk.minimize(w.dataset.app));
  }
  const quick=document.createElement('div');
  quick.className='quick';
  quick.append(iconButton('pc','显示桌面',showDesktop),iconButton('ie','启动 Internet Explorer',()=>desk.open('ie')),
    iconButton('amp','启动 Winamp',()=>desk.open('amp')));
  tasks.before(quick);
  const tray=document.createElement('div');
  tray.className='tray';
  const clock=select('.rui-clock');
  const net=iconButton('net','网上邻居',()=>desk.open('net'));
  const volume=iconButton('speaker','静音',()=>{
    const muted=volume.getAttribute('aria-pressed')!=='true';
    volume.setAttribute('aria-pressed',muted);
    volume.title=muted?'取消静音':'静音';
    root.dispatchEvent(new CustomEvent('sound',{detail:muted}));
  });
  volume.id='mute';
  volume.setAttribute('aria-pressed','false');
  tray.innerHTML='<strong title="中文（中国）">CH</strong>';
  clock.before(tray);
  tray.append(net,volume,clock);

  const popup=document.createElement('div');
  popup.className='popup rui-panel';
  popup.hidden=true;
  popup.innerHTML='<button>显示桌面</button><button>刷新</button><hr><button>切换背景色</button><button>隐藏徽标</button>';
  area.append(popup);
  const [hide,refresh,colors,logo]=popup.querySelectorAll('button');
  hide.onclick=showDesktop;
  refresh.onclick=()=>icons.animate([{opacity:0},{opacity:1}],200);
  const palette=['#008080','#284b83','#334452','#46265f'];
  let color=0;
  colors.onclick=()=>root.style.setProperty('--rui-desk',palette[++color%palette.length]);
  logo.onclick=()=>{const el=select('.wallpaper');el.hidden=!el.hidden;logo.textContent=el.hidden?'显示徽标':'隐藏徽标'};
  icons.oncontextmenu=e=>{
    if(e.target!==icons)return;
    e.preventDefault();
    popup.hidden=false;
    popup.style.left=Math.min(e.clientX,area.clientWidth-popup.offsetWidth)+'px';
    popup.style.top=Math.min(e.clientY,area.clientHeight-popup.offsetHeight)+'px';
    hide.focus({preventScroll:true});
  };
  popup.onclick=()=>popup.hidden=true;
  popup.onfocusout=e=>{if(!popup.contains(e.relatedTarget))popup.hidden=true};
  document.addEventListener('pointerdown',e=>{if(!popup.contains(e.target))popup.hidden=true},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')popup.hidden=true});
})();
