(() => {
  const software=window.software={};
  const button=(text,click)=>{
    const b=document.createElement('button');
    b.type='button'; b.className='rui-btn'; b.textContent=text; b.onclick=click;
    return b;
  };
  const status=(el,text)=>{const s=document.createElement('div');s.className='status';s.textContent=text;el.append(s);return s};
  function folders(el,{launchButton},groups){
    el.classList.add('column');
    const content=document.createElement('div');
    content.className='rui-well directory';
    el.append(content);
    for(const [label,ids] of groups){
      const line=document.createElement('h4');
      line.textContent=label;
      content.append(line,...ids.map(id=>Array.isArray(id)?launchButton(...id):launchButton(id)));
    }
    status(el,'共 '+groups.flatMap(g=>g[1]).length+' 个对象');
  }
  software.pc=(el,ctx)=>folders(el,ctx,[
    ['本地磁盘 (C:)',['docs','net','trash','dos']],
    ['常用程序',['ie','qq','amp','dict','paint','note','calc']],
    ['游戏',['mines','cards','snake','five','bricks','maze']]
  ]);
  software.docs=(el,ctx)=>folders(el,ctx,[
    ['我的文档',[['note','随手记.txt'],['paint','涂鸦.bmp']]],
    ['我的音乐',[['amp','夏日歌单.m3u']]]
  ]);
  software.net=(el,ctx)=>folders(el,ctx,[
    ['WORKGROUP · 模拟局域网',[['docs','共享文档'],['amp','音乐共享']]],
    ['通信与网络',['qq','ie']]
  ]);
  software.trash=el=>{
    el.classList.add('column');
    el.innerHTML='<div class="row"></div><div class="rui-well bin"></div>';
    const bin=el.children[1];
    const info=status(el,'');
    const files=['旧版课表.txt','安装日志.log','临时文件.tmp'];
    const render=()=>{
      bin.replaceChildren();
      for(const file of files){
        const p=document.createElement('p');
        p.append(BevelBay.icon('note',18),file);
        bin.append(p);
      }
      if(!files.length) bin.textContent='回收站为空';
      info.textContent=files.length+' 个对象 · 仅模拟文件';
      clear.disabled=!files.length; undo.disabled=!!files.length;
    };
    const backup=files.slice();
    const clear=button('清空回收站',()=>{files.length=0;render()});
    const undo=button('撤销清空',()=>{files.push(...backup);render()});
    el.firstChild.append(clear,undo);
    render();
  };
  software.dos=(el,{desk,names})=>{
    el.innerHTML='<div class="dos"><div>Microsoft Windows 98 [Version 4.10.1998]\n(C)Copyright Microsoft Corp 1981-1998.\n\n输入 HELP 查看可用命令。\n</div><form>C:\\&gt;<input aria-label="命令" autocomplete="off" spellcheck="false"></form></div>';
    const [out,form]=el.firstChild.children, input=form.elements[0];
    const focus=()=>input.focus();
    el.firstChild.onclick=focus;
    form.onsubmit=e=>{
      e.preventDefault();
      const cmd=input.value.trim().toLowerCase();
      input.value='';
      out.append('C:\\>'+cmd+'\n');
      if(cmd==='cls') out.textContent='';
      else if(cmd==='exit') return desk.close('dos');
      else if(cmd==='dir') out.append(Object.keys(names).map(k=>k.toUpperCase().padEnd(10)+'.EXE    '+names[k]).join('\n')+'\n');
      else if(cmd==='help') out.append('DIR  应用目录    CLS   清屏\nVER  系统版本    TIME  时间\nEXIT 退出        输入程序名即可运行\n');
      else if(cmd==='ver') out.append('Windows 98 [Version 4.10.1998]\n');
      else if(cmd==='time') out.append(new Date().toLocaleTimeString('zh-CN')+'\n');
      else if(Object.hasOwn(names,cmd.replace(/\.exe$/,''))) desk.open(cmd.replace(/\.exe$/,''));
      else if(cmd) out.append('Bad command or file name\n');
      el.scrollTop=el.scrollHeight;
    };
    return {focus};
  };
  software.ie=(el,{launchButton,names})=>{
    el.classList.add('column');
    el.innerHTML=`<form class="row"><label for="url">地址</label><input class="rui-field" id="url" value="http://www.1999.cn/"><button class="rui-btn">转到</button></form>
      <div class="portal rui-well"><header>千禧在线 <em>1999.cn</em></header>
      <p>新闻速递　·　电脑世界　·　休闲娱乐</p><form class="row"><input class="rui-field" aria-label="搜索站内应用" placeholder="查找桌面软件和游戏"><button class="rui-btn">搜索</button></form>
      <nav></nav><article>★ 今日推荐　用画图制作你的第一张电脑壁纸<br>★ 网上冲浪　拨号上网时别忘了留意电话费！<br>★ 新手上路　在桌面空白处点右键可切换背景色</article></div>`;
    const [address,search]=el.querySelectorAll('form');
    const nav=el.querySelector('nav');
    const info=status(el,'完成　|　本地模拟站点');
    function show(query=''){
      const ids=Object.keys(names).filter(k=>(names[k]+k).toLowerCase().includes(query.toLowerCase()));
      nav.replaceChildren(...ids.map(id=>launchButton(id,undefined,16)));
      if(!ids.length) nav.textContent='没有匹配的程序。';
    }
    search.onsubmit=e=>{e.preventDefault();show(search.elements[0].value.trim())};
    address.onsubmit=e=>{
      e.preventDefault();
      const isHome=/^(https?:\/\/)?(www\.)?1999\.cn\/?$/i.test(address.elements[0].value);
      info.textContent=isHome?'完成　|　本地模拟站点':'当前为脱机模式，只能访问本地主页。';
      address.elements[0].value='http://www.1999.cn/';
      search.reset();show();
    };
    show();
  };
  software.dict=el=>{
    const words={computer:'计算机，电脑',internet:'互联网',window:'窗户，窗口',windows:'窗户（复数），视窗系统',game:'游戏，比赛',hello:'你好',world:'世界',desktop:'桌面',music:'音乐',mouse:'老鼠，鼠标',keyboard:'键盘',memory:'记忆，内存',love:'爱，喜爱',friend:'朋友',summer:'夏天',star:'星星'};
    el.classList.add('column');
    el.innerHTML='<form class="row"><input class="rui-field" aria-label="查询单词" value="computer"><button class="rui-btn">查词</button></form><div class="rui-well lexicon"><h2></h2><p></p><hr></div>';
    const form=el.firstChild, input=form.elements[0], box=el.children[1];
    function lookup(word){
      input.value=word;
      box.firstChild.textContent=word;
      box.querySelector('p').textContent=Object.hasOwn(words,word)?words[word]:'本地小词库暂未收录，请试试下方的词条。';
    }
    for(const k in words) box.append(button(k,()=>lookup(k)));
    form.onsubmit=e=>{e.preventDefault();lookup(input.value.toLowerCase().trim())};
    status(el,'迷你离线词库 · '+Object.keys(words).length+' 词');lookup('computer');
  };
  function download(url,name){
    const a=document.createElement('a');
    a.href=url;a.download=name;a.click();
  }
  software.note=el=>{
    el.classList.add('column');
    el.innerHTML='<div class="row"></div><textarea class="rui-field" aria-label="文本内容" spellcheck="false"></textarea>';
    const input=el.children[1];
    input.value=window.savedNote||'';
    const info=status(el,'');
    input.oninput=()=>info.textContent=input.value.length+' 字符';
    input.oninput();
    el.firstChild.append(button('保存',()=>{
      window.savedNote=input.value;
      if(window!==parent)parent.postMessage({type:'desktop98:note',note:input.value},'*');
      info.textContent='已保存，刷新网页后清空';
    }),button('另存为…',()=>download('data:text/plain;charset=utf-8,'+encodeURIComponent(input.value),'随手记.txt')),
    button('全选',()=>input.select()));
    return {focus:()=>input.focus()};
  };
  software.calc=el=>{
    el.classList.add('calc');
    el.innerHTML='<output class="rui-well">0</output>';
    const out=el.firstChild;
    let left=0,op='',fresh=true;
    function key(k){
      if(k==='C'||out.value==='错误'){out.value='0';left=0;op='';fresh=true;return}
      if(k==='←'){if(!fresh)out.value=out.value.slice(0,-1).replace(/^-?$/,'0');return}
      if(k==='±'){out.value=String(-Number(out.value));return}
      if(/[0-9.]/.test(k)){
        if(fresh)out.value='0';
        fresh=false;
        if(k==='.'&&out.value.includes('.'))return;
        if(out.value.length<14)out.value=out.value==='0'&&k!=='.'?k:out.value+k;
        return;
      }
      const n=Number(out.value);
      if(op&&!fresh){
        const value={'+':left+n,'−':left-n,'×':left*n,'÷':left/n}[op];
        out.value=Number.isFinite(value)?String(+value.toPrecision(12)):'错误';
      }
      left=Number(out.value);op=k==='='?'':k;fresh=true;
    }
    for(const k of 'C←±÷789×456−123+0.=')el.append(button(k,()=>key(k)));
    el.parentElement.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing||e.keyCode===229)return;
      if(e.key==='Enter'&&e.target.closest('button'))return;
      const k=({'/':'÷','*':'×','-':'−',Backspace:'←',Escape:'C',Enter:'='})[e.key]||e.key;
      if(k.length===1&&'C←±÷789×456−123+0.='.includes(k)){e.preventDefault();if(!e.repeat)key(k)}
    });
  };
  software.paint=el=>{
    el.classList.add('column');
    el.innerHTML='<div class="row paints"></div><div class="canvas-wrap rui-well"><canvas width="800" height="460" aria-label="画布"></canvas></div><div class="row"></div>';
    const canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d');
    let color='#000',drawing=false;
    const history=[];
    const remember=()=>{if(history.length>=10)history.shift();history.push(ctx.getImageData(0,0,800,460))};
    const clear=()=>{ctx.fillStyle='white';ctx.fillRect(0,0,800,460)};
    clear();
    for(const [c,label] of Object.entries({'#000':'黑','#777':'灰','#950000':'深红','#f22':'红','#f90':'橙','#ff0':'黄','#008040':'绿','#00f':'蓝','#0cf':'天蓝','#9046ad':'紫','#fff':'橡皮'})){
      const b=button('',()=>{color=c;el.querySelector('[aria-pressed=true]').setAttribute('aria-pressed',false);b.setAttribute('aria-pressed',true)});
      b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',c===color);b.style.background=c;
      el.firstChild.append(b);
    }
    function stroke(e){
      if(!drawing)return;
      const r=canvas.getBoundingClientRect();
      ctx.lineTo((e.clientX-r.left)*800/r.width,(e.clientY-r.top)*460/r.height);ctx.stroke();
    }
    canvas.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      remember();canvas.setPointerCapture(e.pointerId);drawing=true;
      ctx.lineWidth=color==='#fff'?32:6;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;
      ctx.beginPath();stroke(e);stroke(e);
    };
    canvas.onpointermove=stroke;
    canvas.onlostpointercapture=()=>drawing=false;
    el.lastChild.append(button('撤销',()=>{if(history.length)ctx.putImageData(history.pop(),0,0)}),
      button('清空',()=>{remember();clear()}),button('保存 PNG',()=>download(canvas.toDataURL(),'涂鸦.png')));
  };
  software.amp=el=>{
    el.classList.add('amp');
    el.innerHTML=`<header>◈　 W I N A M P　 ◈</header>
      <div class="lcd"><strong>00:00</strong><span></span></div>
      <div class="bars" aria-hidden="true"></div>
      <input class="seek" type="range" aria-label="播放进度" min="0" step="0.1" value="0" disabled>
      <div class="row"><input aria-label="音量" type="range" value="35" min="0" max="100"></div>
      <div class="pl-title"><b>华语金曲</b><span>WINAMP PLAYLIST</span><span></span></div>
      <div class="playlist" role="group" aria-label="华语金曲"></div>
      <footer><output aria-live="polite"></output>
        <a target="_blank" rel="noopener noreferrer">Apple Music ↗</a></footer>`;
    const [,lcd,bars,seek,row,heading,list,footer]=el.children;
    const [status,link]=footer.children;
    const volume=row.firstChild, mute=document.querySelector('#mute');
    const player=new Audio();
    const supportsPreview=player.canPlayType('audio/mp4; codecs="mp4a.40.2"')!=='';
    player.preload='none';
    el.append(player);
    let track=0,attempt=0,watchdog;
    const transport=[];
    const canPlay=()=>supportsPreview&&!!win98Songs[track]?.preview;
    const clock=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':');
    const number=i=>String(i+1).padStart(2,'0');
    function level(){
      player.muted=mute.getAttribute('aria-pressed')==='true';
      player.volume=volume.value/100;
    }
    document.querySelector('#desktop').addEventListener('sound',level);
    volume.oninput=level;
    level();
    for(let i=0;i<33;i++)bars.append(document.createElement('i'));
    function display(){
      const {duration,currentTime}=player;
      lcd.firstChild.textContent=clock(currentTime);
      seek.disabled=!Number.isFinite(duration)||!duration;
      seek.max=seek.disabled?1:duration;
      seek.value=currentTime;
      seek.title=seek.disabled?clock(currentTime):clock(currentTime)+' / '+clock(duration);
      seek.setAttribute('aria-valuetext',seek.title);
      const playing=!player.paused&&player.readyState>=3;
      for(const bar of bars.children)bar.style.height=(playing?Math.random()*90+10:6)+'%';
    }
    seek.oninput=()=>{
      player.currentTime=Number(seek.value);
      display();
    };
    function pause(){
      clearTimeout(watchdog);
      attempt++;
      player.pause();
      status.textContent='已暂停';
      display();
    }
    function stop(){
      pause();
      if(player.hasAttribute('src')){
        player.removeAttribute('src');
        player.load();
      }
      for(const b of transport)b.disabled=!canPlay();
      status.textContent=!win98Songs.length?'':canPlay()?'在线试听 · 约 30 秒':'不支持试听，请点右侧链接';
      display();
    }
    function reveal(){
      if(!win98Songs.length||!list.clientHeight)return;
      const active=list.children[track];
      if(active.offsetTop<list.scrollTop||active.offsetTop+active.offsetHeight>list.scrollTop+list.clientHeight)
        list.scrollTop=active.offsetTop-(list.clientHeight-active.offsetHeight)/2;
    }
    new ResizeObserver(reveal).observe(list);
    function select(i){
      if(!win98Songs.length)return;
      track=(i+win98Songs.length)%win98Songs.length;
      stop();
      const song=win98Songs[track];
      lcd.lastChild.textContent=song.name+' - '+song.artist;
      heading.lastChild.textContent=number(track)+' / '+win98Songs.length;
      link.href='https://music.apple.com/us/song/'+song.id;
      link.title='在 Apple Music 打开《'+song.name+'》';
      [...list.children].forEach((b,j)=>b.setAttribute('aria-current',track===j));
      reveal();
    }
    function failed(){
      if(!player.hasAttribute('src'))return;
      stop();
      status.textContent='试听失败，请重试或换歌';
    }
    function buffering(){
      clearTimeout(watchdog);
      status.textContent='缓冲中…';
      watchdog=setTimeout(failed,12000);
    }
    function play(i){
      if(i!==undefined)select(i);
      if(!canPlay())return;
      if(!player.paused&&!player.error)return;
      // A selection alone never contacts Apple. Load the preview on play.
      if(!player.hasAttribute('src'))player.src=win98Songs[track].preview;
      const request=++attempt;
      buffering();
      player.play().catch(err=>{
        if(request!==attempt||err.name==='AbortError')return;
        if(err.name==='NotAllowedError'){
          pause();status.textContent='请点播放';
        }else failed();
      });
    }
    player.onplaying=()=>{
      if(player.paused||player.error)return;
      clearTimeout(watchdog);
      status.textContent=Number.isFinite(player.duration)?'试听中 · '+clock(Math.round(player.duration)):'试听中';
      display();
    };
    player.onwaiting=()=>{if(!player.paused&&!player.error)buffering()};
    player.ontimeupdate=player.ondurationchange=display;
    player.onended=()=>{
      if(!player.ended)return;
      if(track+1<win98Songs.length)play(track+1);
      else stop();
    };
    player.onerror=()=>{if(player.error)failed()};
    for(const [key,title,fn] of [['◀◀','上一首',()=>play(track-1)],['▶','播放',()=>play()],['Ⅱ','暂停',pause],['■','停止',stop],['▶▶','下一首',()=>play(track+1)]]){
      const b=button(key,fn);b.title=title;b.setAttribute('aria-label',title);row.insertBefore(b,volume);
      if(!['上一首','下一首'].includes(title))transport.push(b);
    }
    win98Songs.forEach(({name,artist},i)=>{
      const b=button(number(i)+'. '+name,()=>play(i));
      const by=document.createElement('span');
      by.textContent=artist;
      b.append(by);
      list.append(b);
    });
    window.addEventListener('desktop-shutdown',stop,{once:true});
    if(win98Songs.length)select(0);
    else{
      link.remove();
      for(const b of row.querySelectorAll('button'))b.disabled=true;
    }
    return {onVisibility(visible,reason){
      if(reason==='close')stop();
      else if(visible)reveal();
    }};
  };
})();
