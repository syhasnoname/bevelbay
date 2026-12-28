// OICQ 2000-style local messenger. Only the main panel has a desktop launcher.
(() => {
  const ink='#181321', white='#fff', gold='#ffda21', peach='#ffcc94';
  const path=(d,fill,stroke=ink)=>`<path d="${d}" fill="${fill}" stroke="${stroke}"/>`;
  const oval=(x,y,rx,ry,fill,stroke=ink)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}"/>`;
  const shine=(x,y)=>oval(x,y,1,1,white,'none');
  const eyes=(x,y,space=6)=>[x,x+space].map(a=>oval(a,y,2,3,white)+oval(a+1,y+1,1,2,ink,'none')+shine(a,y-1)).join('');
  const head=(hair,style)=>oval(12,13,9,9,peach)+path(style,hair)+eyes(9,13)+path('M10 18q3 4 6-1','none');
  const art={
    boy:head('#633321','M4 14L1 8L5 9L3 3L10 5L14 1L15 4L21 3L19 6L23 7L20 13L17 8L12 10L14 6L6 10Z'),
    girl:head('#a22c14','M5 14L8 9L13 10L12 6L19 10L20 15L23 17L21 6L16 2H8L3 6L1 19L6 17Z')+path('M5 6L1 3V9L8 5L9 2Z','#ff425a'),
    bird:oval(12,10,9,9,gold)+path('M5 6L2 2M7 4L6 1M15 19L17 22H7L9 18',gold)+eyes(9,10)+path('M9 15L13 13L17 15L13 18Z','#ff811b')+shine(6,6),
    cat:path('M3 11L2 2L9 6L16 5L22 2L21 12Q25 21 12 22Q0 21 3 11Z','#ffe3b4')+path('M4 8V5L7 7M17 7L20 5V9','#ff8787','none')+eyes(8,12,8)+path('M0 15L6 16L0 18M24 15L18 16L24 18M9 16L12 18L15 16Z','#f04b53'),
    bear:oval(5,6,4,4,'#ac6327')+oval(19,6,4,4,'#ac6327')+oval(12,13,10,9,'#e9a444')+eyes(8,11,8)+oval(12,17,6,4,'#ffe3bb')+oval(12,15,2,1,ink)+path('M12 16V18L10 19M12 18L14 19','none'),
    rabbit:oval(7,7,3,7,white)+oval(16,7,3,7,white)+path('M7 2V9M16 2V9','none','#ff7171')+oval(12,15,10,7,white)+eyes(9,14)+path('M10 18L12 20L14 18Z','#d23f42'),
    cool:head('#191934','M3 12L1 5L6 6L11 2L19 3L22 7L20 13L15 7L5 10Z')+path('M4 11H21L19 16H15L12 13L10 16H6Z','#1a224d')+shine(8,12)+shine(17,12),
    fish:path('M17 12L22 6V19L17 15L9 21V5Z','#ff8d15')+oval(10,12,9,7,'#6be2ff')+oval(6,10,3,4,white)+oval(5,10,1,2,ink)+path('M2 14H6M13 8L16 12L13 16','#1688ff'),
    friends:oval(15,6,4,4,peach)+path('M9 17V13Q15 7 21 13V18Z','#538cec')+oval(8,9,4,4,peach)+path('M2 21V16Q8 10 14 16V21Z','#149fa3')+path('M4 19V16L8 15','none',white),
    globe:oval(12,12,10,10,'#64baff')+path('M3 8L7 4L12 3L9 7L14 11L9 12L8 16L4 14M19 6L15 7L16 13L12 15L14 21L19 17Z','#8ec949','#276247')+path('M1 16Q9 22 23 8','none',white),
    phone:path('M7 3V1H9V6H18V22H6V5H7Z','#777e8a')+path('M8 7H16V12H8Z','#cdedbb')+path('M9 15H15M9 18H15','none',white),
    search:path('M3 4H16V20H3Z','#edf5ff')+path('M6 7H14M6 10H13M6 13H10','none','#004580')+path('M16 14L23 20L21 23L14 16Z','#996537')+oval(13,11,6,6,'#76ddfc')+path('M9 12L10 9L13 7','none',white),
    bubble:path('M10 18L16 22L15 17Q24 16 22 9Q20 2 11 3Q0 4 1 11Q2 18 10 18Z','#fff25c')+path('M5 8H18M5 11H18M7 14H15','none'),
    smile:oval(12,12,10,10,gold)+eyes(9,10)+path('M6 14Q12 24 18 14','none'),
    pin:path('M7 3H17L15 6V12L20 15H4L9 12V6Z','#6c8ad0')+path('M12 15V22M7 3H17','none')+shine(10,7)
  };
  function icon(id,size=21){
    if(!art[id])return BevelBay.icon(id,size);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('width',size);svg.setAttribute('height',size);
    svg.setAttribute('shape-rendering','crispEdges');
    svg.setAttribute('aria-hidden','true');
    svg.innerHTML=art[id];
    return svg;
  }
  function button(title,fn,picture,label=title){
    const b=document.createElement('button');
    b.className='rui-btn'; b.type='button'; b.title=title;
    b.setAttribute('aria-label',title);
    if(picture)b.append(icon(picture));
    if(label)b.append(label);
    b.onclick=fn;
    return b;
  }
  const logo=`<svg class="oi-logo" viewBox="0 0 88 25" aria-hidden="true">
    <g fill="#f7f7ed" stroke="#191923" stroke-width="1.3" fill-rule="evenodd">
      <path d="M2 18Q3 8 14 3Q23 0 24 12Q24 23 12 23Q1 24 2 18M9 17Q14 20 17 14Q19 7 15 9Q10 11 9 17Z"/>
      <path d="M24 22L31 3Q36 0 39 5L32 21Z"/>
      <path d="M59 6Q48 -2 39 10Q28 25 53 22L56 16Q40 20 49 11L57 10Z"/>
      <path d="M57 17Q61 4 70 3Q81 2 79 15L86 20L82 24L76 20Q52 28 57 17M65 16Q72 19 73 12Q71 5 65 16Z"/>
    </g></svg>`;

  window.software.qq=(el,{desk})=>{
    const people=[
      ['蓝色天空','168520','boy','在吗？今天终于拨上号了！','我这边才 56K，下载一首歌得等好久。','晚上聊天室见，先下线啦，爸妈要打电话了。'],
      ['追风少年','280661','cool','来一盘五子棋？','我先手，你可得小心啦。','明天机房见！'],
      ['小雨点','306712','bird','我换了个新网名，好听吗？','送你一朵小花 @>--','周末一起去买磁带吧！'],
      ['水晶之恋','518928','girl','听过《红日》吗？','我正用 Winamp 听呢。'],
      ['流浪的猫','917852','cat','喂，你的主页做好了吗？','给我留个言呀！'],
      ['小熊维尼','279533','bear','我的软盘又读不出来了。','等会儿去机房试试。'],
      ['风铃草','990735','rabbit','你那里下雨了吗？','我在听收音机。'],
      ['鱼丸','167309','fish','下次再聊，拜拜～','收到你的留言啦！'],
      ['大海','772851','qq','你好，交个朋友吧！','我是从聊天室来的。'],
      ['mable','189714','girl','你的网名很有意思。','回头见！'],
      ['听海','553603','qq','好久不见，最近好吗？','我也刚放假。'],
      ['小飞侠','110725','boy','星期天还去图书馆吗？','下午两点见。']
    ].map(([name,id,avatar,...lines],i)=>({
      name,id,avatar,lines,group:i===8||i===9?1:0,online:i<5||i===8,
      draft:'',log:[{text:lines[0],time:timeStamp(),mine:false}]
    }));
    function timeStamp(){return new Date().toTimeString().slice(0,8)}
    const workspace=el.closest('.rui-workspace');
    const frame=el.parentElement;
    const title=frame.querySelector('.rui-title');
    const myNumber='10000';
    title.textContent=myNumber;title.title='OICQ 2000 · '+myNumber;
    const pin=button('窗口置顶',()=>{
      pin.setAttribute('aria-pressed',frame.classList.toggle('oi-pinned'));
    },'pin','');
    pin.setAttribute('aria-pressed','false');
    pin.classList.add('oi-pin');
    title.after(pin);

    let selected=people[0],group=0,tab=0,presence=0,large=false;
    let panel,returnTo,menuAnchor;
    const labels=['我的好友','陌生人','黑名单'];
    const states=['在线','离开','隐身','离线'];
    el.classList.add('oi-main');
    el.innerHTML='<div class="oi-tabs"></div><div class="oi-body"></div><div class="oi-tools"></div><div class="oi-menu" hidden></div>';
    const [tabs,body,tools,menu]=el.children;
    const tabNames=['我的好友','资讯通','移动 OICQ'];
    const contactList=document.createElement('div');
    contactList.className='oi-contacts';
    const scroll=document.createElement('div');
    scroll.className='oi-scroll';
    const listBox=document.createElement('div');
    listBox.className='oi-listbox';
    listBox.append(contactList,scroll);
    const scrollBy=step=>contactList.scrollBy(0,step*(contactList.firstElementChild?.offsetHeight||0));
    const up=button('向上滚动',()=>scrollBy(-3),null,'▲');
    const down=button('向下滚动',()=>scrollBy(3),null,'▼');
    scroll.append(up,down);
    function scrollState(){
      up.disabled=contactList.scrollTop<=0;
      down.disabled=contactList.scrollTop+contactList.clientHeight>=contactList.scrollHeight-1;
    }
    contactList.onscroll=scrollState;
    const observer=new ResizeObserver(scrollState);
    observer.observe(contactList);
    function popup(anchor,items){
      menuAnchor=anchor;
      menu.replaceChildren(...items.map(([label,fn,pic])=>button(label,()=>{
        menu.hidden=true;anchor.focus();fn();
      },pic)));
      menu.hidden=false;
      const a=anchor.getBoundingClientRect(),r=el.getBoundingClientRect();
      menu.style.top=Math.max(0,Math.min(a.bottom-r.top,el.clientHeight-menu.offsetHeight-2))+el.scrollTop+'px';
      menu.querySelector('button').focus();
    }
    menu.onfocusout=e=>{if(!menu.contains(e.relatedTarget))menu.hidden=true};
    menu.onkeydown=e=>{
      if(e.key==='Escape'){menu.hidden=true;menuAnchor.focus()}
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();
        (e.key==='ArrowDown'?e.target.nextElementSibling||menu.firstChild:e.target.previousElementSibling||menu.lastChild).focus();
      }
    };
    function friendButton(person){
      const b=button(person.name,()=>chat(person),null,'');
      b.dataset.id=person.id;
      b.className='oi-friend';
      b.append(icon(person.avatar,large?40:22),person.name);
      b.classList.toggle('oi-away',!person.online);
      b.title=person.name+' ('+person.id+') '+(person.online?'在线':'离线');
      b.setAttribute('aria-pressed',person===selected&&!!panel&&!panel.parentElement.hidden);
      b.oncontextmenu=e=>{
        e.preventDefault();
        popup(b,[
          ['发送消息',()=>chat(person),'bubble'],
          ['查看资料',()=>profile(person),'notes'],
          [large?'小头像':'大头像',()=>{large=!large;drawList()},'friends']
        ]);
      };
      return b;
    }
    function drawList(){
      tabs.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',tab===i));
      body.replaceChildren();
      if(tab===1){
        body.append(button('资讯通',()=>desk.open('ie')),button('音乐之声',()=>desk.open('amp')));
        return;
      }
      if(tab===2){
        body.append(button('移动OICQ',()=>search('移动OICQ')),button('BP机短讯',()=>search('BP机短讯')));
        return;
      }
      labels.forEach((name,i)=>{
        const header=button(name,()=>{group=i;drawList();body.querySelectorAll(':scope > button')[i].focus()});
        header.className='rui-btn oi-group';
        header.setAttribute('aria-expanded',group===i);
        body.append(header);
        if(group!==i)return;
        body.append(listBox);
        contactList.classList.toggle('oi-large',large);
        contactList.replaceChildren(...people.filter(p=>p.group===i).map(friendButton));
        contactList.scrollTop=0;
        scrollState();
      });
    }
    ['friends','globe','phone'].forEach((name,i)=>{
      tabs.append(button(tabNames[i],()=>{tab=i;drawList()},name,''));
    });
    const aboutButton=button('关于 OICQ',about,null,'');
    aboutButton.innerHTML=logo;
    const tray=button('OICQ · 在线',()=>desk.open('qq'),'qq','');
    tray.className='oi-tray';
    document.querySelector('.tray time').before(tray);
    const state=button('在线',()=>popup(state,states.map((s,i)=>[s,()=>{
      presence=i;
      state.title=s;state.setAttribute('aria-label',s);state.dataset.presence=i;
      tray.title='OICQ · '+s;tray.setAttribute('aria-label',tray.title);tray.dataset.presence=i;
    },'qq'])),'qq','');
    tools.append(button('发送消息',()=>chat(selected),'bubble',''),button('查找用户',()=>search('查找用户'),'search','查 找'),
      button('打开资讯通',()=>desk.open('ie'),'ie',''),button('消息管理器',history,'speaker','消 息'),
      aboutButton,state);
    drawList();

    // Reuse the desktop window manager so the two windows can move and minimize independently.
    const child='oicq-message';
    desk.register({id:child,title:'发送消息',label:'OICQ 消息',icon:'qq',width:460,height:436,
      compactHeight:524,resizable:true,x:Math.max(0,frame.offsetLeft-482),y:Math.max(0,frame.offsetTop+32),
      mount(content){
        panel=content;panel.classList.add('oi-dialog');
        panel.parentElement.addEventListener('keydown',e=>{
          if(e.key==='Escape'&&!e.isComposing&&!e.defaultPrevented&&!e.target.closest('.rui-resize,select')){
            e.preventDefault();close();
          }
        });
        return {
          focus(){panel.querySelector('textarea,input[type=search]')?.focus({preventScroll:true})},
          onVisibility(shown){
            highlight(shown);
          }
        };
      }
    });
    for(const selector of ['.rui-shortcut','.rui-menu-item']){
      document.querySelector(selector+'[data-app="'+child+'"]').remove();
    }
    function close(){desk.close(child)}
    function highlight(shown){
      for(const b of contactList.children)b.setAttribute('aria-pressed',shown&&b.dataset.id===selected.id);
    }
    function show(name,html){
      if(frame.contains(document.activeElement))returnTo=document.activeElement;
      desk.open(child);
      const w=panel.parentElement;
      w.querySelector('.rui-title').textContent=name;
      w.querySelector('.rui-title').title=name;
      w.setAttribute('aria-label',name);
      panel.innerHTML=html;
      panel.scrollTop=0;
      highlight(true);
    }
    function info(person){
      return `<fieldset class="oi-info"><legend>对方用户信息</legend>
        <div><span>OICQ#</span><b>${person.id}</b><span>昵称</span><b>${person.name}</b>
        <button type="button" class="rui-btn oi-avatar" title="查看资料" aria-label="查看资料"></button></div></fieldset>`;
    }
    function showLog(box,person){
      box.replaceChildren();
      for(const entry of person.log){
        const p=document.createElement('p'),name=document.createElement('span');
        name.textContent=(entry.mine?'我':person.name)+'　'+entry.time;
        if(entry.mine)name.className='oi-mine';
        p.append(name,entry.text);
        box.append(p);
      }
    }
    function chat(person){
      selected=person;
      show('发送消息',`${info(person)}
        <fieldset class="oi-history"><legend>消息内容</legend><div class="rui-well messages" role="log" aria-label="消息内容"></div></fieldset>
        <div class="oi-write"><label for="oi-text">输入消息</label></div>
        <textarea id="oi-text" aria-label="消息" class="rui-field" maxlength="500"></textarea>
        <div class="oi-actions"></div>`);
      const avatar=panel.querySelector('.oi-avatar');
      avatar.append(icon(person.avatar,32));avatar.onclick=()=>profile(person);
      const textarea=panel.querySelector('textarea'),box=panel.querySelector('.messages');
      textarea.value=person.draft;
      textarea.oninput=()=>person.draft=textarea.value;
      const write=panel.querySelector('.oi-write');
      const faces=['^_^',':-)',':-P','T_T','@>--'];
      const face=button('插入表情',()=>{
        const next=face.nextElementSibling;
        next.hidden=!next.hidden;
        if(!next.hidden)next.firstChild.focus();
      },'smile','');
      const choices=document.createElement('div');
      choices.hidden=true;
      choices.append(...faces.map(text=>button(text,()=>{
        textarea.setRangeText(text,textarea.selectionStart,textarea.selectionEnd,'end');
        textarea.oninput();choices.hidden=true;textarea.focus();
      })));
      write.append(face,choices);
      const note=document.createElement('small');note.textContent='离线模拟';write.append(note);
      function render(){
        showLog(box,person);
        box.scrollTop=box.scrollHeight;
      }
      function send(){
        const text=textarea.value.trim();
        if(!text)return textarea.focus();
        const mine=person.log.filter(m=>m.mine).length;
        person.log.push({mine:true,text,time:timeStamp()});
        if(person.group!==2&&presence!==3&&person.online){
          person.log.push({mine:false,text:person.lines[(mine+1)%person.lines.length],time:timeStamp()});
        }else note.textContent='本地留言';
        textarea.value=person.draft='';render();textarea.focus();
      }
      textarea.onkeydown=e=>{
        if(e.key!=='Enter'||e.isComposing||e.keyCode===229||e.shiftKey||e.metaKey||e.altKey)return;
        e.preventDefault();if(!e.repeat)send();
      };
      const sendButton=button('发送',send,'bubble','发送(S)');
      sendButton.title='回车发送，Shift + 回车换行';
      panel.lastChild.append(button('聊天记录',()=>records(person)),button('关闭',close),sendButton);
      render();textarea.focus();
    }
    function showPage(title,legend){
      show(title,`<fieldset class="oi-page"><legend>${legend}</legend><div class="rui-well"></div></fieldset><div class="oi-actions"></div>`);
      panel.lastChild.append(button('关闭',close));
      return panel.querySelector('.rui-well');
    }
    function profile(person){
      selected=person;
      const box=showPage('用户详细资料','基本资料');
      box.classList.add('oi-profile');
      box.append(icon(person.avatar,48));
      for(const [key,value] of [['OICQ 号码',person.id],['昵称',person.name],['状态',person.online?'在线':'离线'],['分组',labels[person.group]]]){
        const p=document.createElement('p');p.textContent=key+'　'+value;box.append(p);
      }
      function move(i){
        person.group=i;tab=0;group=i;drawList();profile(person);
      }
      panel.lastChild.prepend(button(person.group?'加为好友':'移至陌生人',()=>move(person.group?0:1)),
        button(person.group===2?'移出黑名单':'加入黑名单',()=>move(person.group===2?1:2)),
        button('发送消息',()=>chat(person)));
    }
    function records(person){
      selected=person;
      const box=showPage('聊天记录',person.name+' ('+person.id+')');
      box.classList.add('messages');
      showLog(box,person);
      panel.lastChild.prepend(button('发送消息',()=>chat(person)),button('全部消息',history));
    }
    function history(){
      const box=showPage('消息管理器','本地消息记录');
      for(const person of people)box.append(button(person.name,()=>records(person),person.avatar,
        person.name+' ('+person.id+')　'+person.log.length+' 条'));
    }
    function search(title){
      const box=showPage(title,'本地通讯录');
      const input=document.createElement('input');
      input.className='rui-field';input.type='search';input.placeholder='输入 OICQ 号码或昵称';
      input.setAttribute('aria-label',input.placeholder);
      box.before(input);
      function filter(){
        const q=input.value.trim().toLowerCase();
        const matches=people.filter(p=>p.name.toLowerCase().includes(q)||p.id.includes(q));
        box.replaceChildren(...matches.map(p=>button(p.name,()=>title==='查找用户'?profile(p):chat(p),p.avatar,
          p.name+' ('+p.id+')　'+labels[p.group])));
        if(!matches.length)box.textContent='没有找到符合条件的用户。';
      }
      input.oninput=filter;filter();input.focus();
    }
    function about(){
      const box=showPage('关于 OICQ','OICQ 2000');
      box.classList.add('oi-about');
      box.innerHTML=`<div>${logo}</div><p>我的号码 ${myNumber}</p>
        <section class="oi-timeline">
          <h3>QQ 发展简史</h3>
          <p><b>1999 年</b>腾讯推出 OICQ，用户可以发消息、传文件，还能在公共聊天室里结识新朋友。</p>
          <p><b>2000 年</b>OICQ 正式更名为 QQ。</p>
          <p><b>2005 年</b>QQ 空间上线，好友之间可以分享照片、写日志、互相留言。</p>
        </section>`;
      box.firstChild.prepend(icon('qq',52));
    }
    return {
      focus(){
        if(returnTo?.isConnected&&!frame.contains(document.activeElement))returnTo.focus({preventScroll:true});
      },
      onVisibility(visible,reason){
        if(!visible)menu.hidden=true;
        if(visible)tray.hidden=false;
        if(reason==='close'){tray.hidden=true;close()}
      },
      destroy(){observer.disconnect();tray.remove()}
    };
  };
})();
