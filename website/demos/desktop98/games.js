(() => {
  const games=window.games={};
  const random=n=>Math.floor(Math.random()*n);
  function shuffle(a){
    for(let i=a.length-1;i>0;i--){
      const j=random(i+1);
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  function game(el,help){
    el.classList.add('game');
    el.innerHTML=`<header><output class="rui-well" aria-live="polite"></output><button class="rui-btn">新一局</button></header>
      <div class="board"></div><div class="pad"></div><footer>${help}</footer>`;
    const [header,board,pad]=el.children, info=header.firstChild, restart=header.lastChild;
    function control(label,action){
      const b=document.createElement('button');
      b.className='rui-btn';b.textContent=label;b.onclick=action;pad.append(b);return b;
    }
    function keys(actions){
      el.parentElement.addEventListener('keydown',e=>{
        if(e.shiftKey||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.keyCode===229||e.defaultPrevented)return;
        if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
      });
    }
    function cells(n,click){
      board.style.setProperty('--n',n);
      return Array.from({length:n*n},(_,i)=>{
        const b=document.createElement('button');
        b.type='button';b.onclick=()=>click(i);
        b.setAttribute('aria-label',`第${Math.floor(i/n)+1}行第${i%n+1}列`);
        board.append(b);return b;
      });
    }
    return {board,info,restart,control,keys,cells};
  }

  games.mines=el=>{
    const {board,info,restart,control,cells}=game(el,'左键翻开，右键插旗。触屏可切换插旗模式。');
    board.classList.add('minefield');
    const n=9, total=10;
    const mines=new Set(), flags=new Set(), open=new Set();
    let finished,marking;
    function neighbors(i){
      const out=[];
      for(let r=-1;r<=1;r++)for(let c=-1;c<=1;c++){
        const j=i+r*n+c;
        if((c||r)&&j>=0&&j<n*n&&Math.abs(j%n-i%n)<=1)out.push(j);
      }
      return out;
    }
    const buttons=cells(n,i=>marking?flag(i):reveal(i));
    const flagMode=control('⚑ 插旗模式',()=>{
      marking=!marking;
      flagMode.setAttribute('aria-pressed',marking);
    });
    function count(){info.textContent='剩余雷数　'+(total-flags.size)}
    function flag(i){
      if(finished||open.has(i))return;
      if(flags.has(i))flags.delete(i);
      else if(flags.size<total)flags.add(i);
      buttons[i].textContent=flags.has(i)?'⚑':'';
      count();
    }
    buttons.forEach((b,i)=>b.oncontextmenu=e=>{e.preventDefault();flag(i)});
    function reveal(i){
      if(finished||flags.has(i)||open.has(i))return;
      if(!mines.size){
        const safe=new Set([i,...neighbors(i)]);
        shuffle(buttons.map((_,k)=>k).filter(k=>!safe.has(k))).slice(0,total).forEach(k=>mines.add(k));
      }
      if(mines.has(i)){
        finished=true;
        for(const k of mines)buttons[k].replaceChildren(BevelBay.icon('mines',20));
        buttons[i].style.background='red';
        info.textContent='踩到雷了！';return;
      }
      open.add(i);
      const near=neighbors(i), num=near.filter(k=>mines.has(k)).length;
      const b=buttons[i];
      b.className='revealed';b.textContent=num||'';
      b.style.color=['','blue','green','red','navy','maroon','teal','#111','gray'][num];
      b.setAttribute('aria-label',num+' 颗相邻地雷');
      if(!num)near.forEach(reveal);
      if(open.size===n*n-total){finished=true;info.textContent='排雷成功！'}
    }
    const labels=buttons.map(b=>b.ariaLabel);
    restart.onclick=()=>{
      mines.clear();flags.clear();open.clear();finished=false;marking=false;
      flagMode.setAttribute('aria-pressed','false');
      buttons.forEach((b,i)=>{b.className='';b.removeAttribute('style');b.textContent='';b.ariaLabel=labels[i]});
      count();
    };
    restart.click();
  };

  games.cards=el=>{
    const {info,board,restart,cells}=game(el,'翻开两张牌，找到全部 8 对相同的花色和点数。');
    board.classList.add('memory');
    let deck,first,turns,left,delay;
    const buttons=cells(4,i=>{
      const b=buttons[i];
      if(delay||b.className)return;
      b.className='flipped';b.textContent=deck[i];b.ariaLabel=deck[i];
      b.style.color=/♥|♦/.test(deck[i])?'#bc1515':'black';
      if(first===null){first=i;return}
      turns++;
      const other=buttons[first];
      if(deck[first]===deck[i]){
        b.className=other.className='matched';left--;
      }else delay=setTimeout(()=>{hide(b);hide(other);delay=null},750);
      first=null;
      info.textContent=left?'翻牌 '+turns+' 次　剩 '+left+' 对':'配对完成！共 '+turns+' 次';
    });
    function hide(b){b.className='';b.textContent='';b.ariaLabel='未翻开'}
    restart.onclick=()=>{
      clearTimeout(delay);delay=first=null;turns=0;left=8;
      const faces=['A♠','K♥','Q♦','J♣','7♠','8♦','9♥','5♣'];
      deck=shuffle([...faces,...faces]);
      buttons.forEach(hide);info.textContent='请选择两张牌';
    };
    restart.click();
  };

  games.five=el=>{
    const {info,board,restart,cells}=game(el,'你执黑子先手，横、竖或斜向连成五子即可获胜。');
    const n=13, lines=[[1,0],[0,1],[1,1],[-1,1]];
    board.classList.add('go');
    let pieces,done;
    const buttons=cells(n,play);
    function score(i,side){
      let best=0;
      for(const [dx,dy] of lines){
        let count=1,ends=0;
        for(const dir of [-1,1]){
          let x=i%n,y=Math.floor(i/n);
          while(true){
            x+=dx*dir;y+=dy*dir;
            if(x<0||y<0||x>=n||y>=n)break;
            const p=pieces[y*n+x];
            if(p!==side){if(!p)ends++;break}
            count++;
          }
        }
        if(count>=5)return 1e6;
        best+=ends*10**count;
      }
      return best;
    }
    function place(i,side){
      pieces[i]=side;
      board.querySelector('.last')?.classList.remove('last');
      buttons[i].className=(side===1?'black':'white')+' last';
      buttons[i].ariaLabel=side===1?'黑子':'白子';
      if(score(i,side)>=1e6){info.textContent=side===1?'你赢了！':'电脑获胜';done=true}
      else if(!pieces.includes(0)){info.textContent='平局';done=true}
    }
    function play(i){
      if(done||pieces[i])return;
      place(i,1);
      if(done)return;
      let high=-1,next;
      pieces.forEach((p,k)=>{
        if(p)return;
        const v=Math.max(score(k,2)*1.1,score(k,1))+Math.random();
        if(v>high){high=v;next=k}
      });
      place(next,2);
      if(!done)info.textContent='轮到你了（黑）';
    }
    restart.onclick=()=>{
      pieces=Array(n*n).fill(0);done=false;info.textContent='黑子先行';
      buttons.forEach((b,i)=>{b.className='';b.ariaLabel=`第${Math.floor(i/n)+1}行第${i%n+1}列`});
    };
    restart.click();
  };

  function arcade(el,size,help){
    const g=game(el,help);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    canvas.setAttribute('aria-label',help);
    g.board.append(canvas);
    g.ctx=canvas.getContext('2d');
    g.arrows=(go,dirs=[-1,-size,size,1])=>{
      const actions={};
      ['Left','Up','Down','Right'].forEach((key,i)=>{
        const b=g.control('←↑↓→'[i],()=>go(dirs[i]));
        b.ariaLabel='左上下右'[i]+'移';
        actions['Arrow'+key]=b.onclick;
      });
      g.keys(actions);
    };
    return g;
  }
  function timerGame(el,g,step,ms){
    let timer,finished=false;
    const toggle=g.control('开始',()=>timer?pause():start());
    function pause(){
      clearInterval(timer);timer=null;
      if(!finished)toggle.textContent='继续';
    }
    function start(){
      if(finished||timer)return;
      timer=setInterval(step,ms);toggle.textContent='暂停';
    }
    function reset(){pause();finished=false;toggle.disabled=false;toggle.textContent='开始'}
    function end(msg){pause();finished=true;toggle.textContent='结束';toggle.disabled=true;g.info.textContent=msg}
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer)pause()});
    // Pause when another window takes the keyboard, even if this one is still visible.
    new MutationObserver(()=>{if(!el.parentElement.classList.contains('is-active')&&timer)pause()})
      .observe(el.parentElement,{attributes:true,attributeFilter:['class']});
    return {reset,start,end,hooks:{onVisibility(visible){if(!visible&&timer)pause()}}};
  }
  games.snake=el=>{
    const g=arcade(el,320,'用方向键或下方按钮控制方向，吃掉红点，避开墙壁和自己。');
    const {ctx,info}=g,n=20;
    let snake,dir,next,food;
    const clock=timerGame(el,g,step,155);
    function draw(){
      ctx.fillStyle='#061d13';ctx.fillRect(0,0,320,320);
      for(let i=0;i<n*n;i++){
        ctx.fillStyle=i===food?'#ff5446':i===snake[0]?'#efff50':snake.includes(i)?'#77e538':'#143327';
        ctx.fillRect(i%n*16+1,Math.floor(i/n)*16+1,14,14);
      }
      info.textContent='得分　'+(snake.length-4)*10;
    }
    function feed(){do{food=random(n*n)}while(snake.includes(food))}
    function step(){
      dir=next;
      const head=snake[0],p=head+dir;
      if(p<0||p>=n*n||Math.abs(p%n-head%n)>1||snake.slice(0,-1).includes(p)){
        clock.end('游戏结束　'+(snake.length-4)*10+' 分');return;
      }
      snake.unshift(p);
      if(p!==food)snake.pop();
      else if(snake.length===n*n){clock.end('全部吃完了！');return}
      else feed();
      draw();
    }
    g.arrows(d=>{if(d!==-dir)next=d;clock.start()},[-1,-n,n,1]);
    g.restart.onclick=()=>{clock.reset();snake=[210,209,208,207];dir=next=1;feed();draw()};
    g.restart.click();
    return clock.hooks;
  };

  games.bricks=el=>{
    const g=arcade(el,320,'用左右键或在球场上移动鼠标、滑动手指来接球。');
    const {ctx,info}=g;
    let x,y,vx,vy,paddle,blocks,finished;
    const clock=timerGame(el,g,step,16);
    const clamp=x=>Math.max(0,Math.min(x,254));
    function draw(){
      ctx.fillStyle='#10112d';ctx.fillRect(0,0,320,320);
      for(const b of blocks){
        ctx.fillStyle=['#ef5454','#ff972b','#f7d828','#63d868','#43aeff'][b.row];
        ctx.fillRect(b.x,b.y,36,13);
        ctx.fillStyle='#ffffff80';ctx.fillRect(b.x,b.y,36,2);
      }
      ctx.fillStyle='#7edfff';ctx.fillRect(paddle,297,66,9);
      ctx.fillStyle='white';ctx.fillRect(paddle,297,66,2);
      ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.fill();
      info.textContent='得分　'+(40-blocks.length)*10;
    }
    function step(){
      x+=vx;y+=vy;
      if((x<5&&vx<0)||(x>315&&vx>0))vx=-vx;
      if(y<=5&&vy<0)vy=-vy;
      if(y>=292&&y<302&&vy>0&&x>=paddle-4&&x<=paddle+70){
        vx=(x-paddle-33)*.09;vy=-3.2;
      }
      if(y>325){finished=true;clock.end('游戏结束　'+(40-blocks.length)*10+' 分');return}
      const index=blocks.findIndex(b=>x>b.x-5&&x<b.x+41&&y>b.y-5&&y<b.y+18);
      if(index>=0){
        const [b]=blocks.splice(index,1);
        if(x-vx<=b.x-5||x-vx>=b.x+41)vx=-vx;
        else vy=-vy;
      }
      draw();
      if(!blocks.length){finished=true;clock.end('过关！400 分')}
    }
    const move=d=>{if(!finished){paddle=clamp(paddle+d);draw()}};
    g.keys({ArrowLeft:()=>move(-22),ArrowRight:()=>move(22)});
    g.control('←',()=>move(-24));g.control('→',()=>move(24));
    ctx.canvas.onpointermove=ctx.canvas.onpointerdown=e=>{
      const rect=ctx.canvas.getBoundingClientRect();
      move((e.clientX-rect.left)*320/rect.width-33-paddle);
    };
    g.restart.onclick=()=>{
      clock.reset();finished=false;paddle=127;x=160;y=282;vx=1.9;vy=-3;
      blocks=Array.from({length:40},(_,i)=>({row:i>>3,x:i%8*39+5,y:(i>>3)*17+14}));
      draw();
    };
    g.restart.click();
    return clock.hooks;
  };

  games.maze=el=>{
    const n=21,g=arcade(el,n*16,'用方向键或下方按钮，把黄色圆点移到右下角的红旗。');
    const {ctx,info}=g,goal=n*n-n-2;
    let path,pos,steps;
    function carve(p){
      path.add(p);
      for(const d of shuffle([-1,1,n,-n])){
        const q=p+2*d;
        if(q<n||q>=n*n-n||q%n<1||q%n>=n-1||Math.abs(q%n-p%n)>2||path.has(q))continue;
        path.add(p+d);carve(q);
      }
    }
    function draw(){
      ctx.fillStyle='#394ead';ctx.fillRect(0,0,n*16,n*16);
      ctx.fillStyle='#0d1033';
      for(const i of path)ctx.fillRect(i%n*16,Math.floor(i/n)*16,16,16);
      ctx.fillStyle='#ff5555';ctx.fillRect(306,306,12,7);ctx.fillRect(306,307,2,12);
      ctx.fillStyle='#fff01b';ctx.beginPath();ctx.arc(pos%n*16+8,Math.floor(pos/n)*16+8,6,0,Math.PI*2);ctx.fill();
      info.textContent=(pos===goal?'到达终点！':'步数　')+steps;
    }
    g.arrows(d=>{if(pos!==goal&&path.has(pos+d)){pos+=d;steps++;draw()}},[-1,-n,n,1]);
    g.restart.onclick=()=>{path=new Set();pos=n+1;steps=0;carve(pos);draw()};
    g.restart.click();
  };
})();
