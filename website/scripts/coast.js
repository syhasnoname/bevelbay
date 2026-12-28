// Original artwork © BevelBay contributors · MIT
// Static skies and terrain are cached at pixel resolution. Only moving sprites are redrawn.
(() => {
function makeScene(w,h,period){
  // Reserve foreground below the tide line for the clock on small screens.
  const mobile=w/h<1.39, H=mobile?383:204, W=Math.max(1,Math.round(H*w/h)), off=mobile?139:0;
  const surface=()=>{const a=document.createElement('canvas');a.width=W;a.height=H;return a};
  const water=surface(), cliff=surface(), frame=surface();
  let c=water.getContext('2d'); c.translate(0,off);
  const n=period==='night', dawn=period==='dawn', d=period==='dusk', lit=n||d||dawn;
  const pick=(day,set,night,rise=day)=>n?night:d?set:dawn?rise:day;
  let seed=4102;
  const rand=(a,b)=>{seed=seed*16807%2147483647;return Math.floor(a+(b-a+1)*seed/2147483647)};
  const rect=(x,y,u,v,t)=>{c.fillStyle=t;c.fillRect(Math.round(x),Math.round(y),Math.round(u),Math.round(v))};
  const stroke=(x,y,X,Y,t,size=1)=>{
    const l=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
    for(let i=0;i<=l;i++)rect(x+(X-x)*i/l,y+(Y-y)*i/l,size,size,t)
  };
  const ball=(x,y,rx,ry,t)=>{for(let i=-ry;i<=ry;i++){const j=Math.round(Math.sqrt(1-(i*i)/(ry*ry))*rx);rect(x-j,y+i,j*2+1,1,t)}};
  const grad=(x,y,u,v,p,hor=false)=>{
    const g=c.createLinearGradient(x,y,hor?x+u:x,hor?y:y+v);
    p.forEach((t,i)=>g.addColorStop(i/(p.length-1),t));rect(x,y,u,v,g)
  };
  const L=Math.round(W*(mobile ? .68 : .777)),sea=147;
  const line=pick('#163046','#432538','#100e36'),white=pick('#fffee8','#fff4c5','#c5dfff'),
     red=pick('#e7412d','#d93c2e','#b03546'),brick=pick('#8c2d29','#92243a','#4f2454');
  grad(0,-off,W,148+off,pick(['#52b6eb','#97dcfe','#c7f2fe','#fff4c9'],['#be93df','#fcadb2','#ffbb85','#ffdb88'],['#0c193f','#162b58','#274777','#6075ad'],['#95b5ec','#ebc8d8','#ffe8b0','#fffbd3']));
  grad(0,-off,mobile?W:W*.74,148+off,pick(['#def5f6','#d7f5ffdb','#a5eaff00'],['#ffdec4','#ffdebfde','#ffd2b600'],['#111939ff','#122449bb','#21396700'],['#fce1d9','#ffefdecc','#f1c0dd00']),true);
  if(n)for(let i=0;i<W*.38;i++){
    const x=rand(0,W),y=rand(-off,127);
    if(x<W*.52&&y<125-off*.42)continue;
    rect(x,y,1,1,i%3?'#a3daff':'#fff1b4');
    if(!(i%14)){rect(x-1,y,3,1,white);rect(x,y-1,1,3,white)}
  }
  const sun=mobile?W*.26:W*(dawn ? .68 : .62);
  if(lit){
    const y=n ? (mobile?49:23):dawn?116:99,r=n ? 10:18;
    ball(sun,y,r+6,r+6,'#ffe7a22a');ball(sun,y,r,r,'#fffcd4');
    if(n)ball(sun+5,y-4,r-2,r-2,'#203a67');
  }
  function cloud(x,y,s){
    const bases=pick(['#91d5f5','#d5f1ff','#fffef2'],['#e99aba','#ffd1a1','#fff1c5'],['#293868','#364b88','#536ca3']);
    const group=[[-32,6,12,4],[-20,1,11,9],[-8,-6,13,14],[6,-12,15,18],[19,-4,12,13],[30,3,15,7],[42,7,11,3]];
    for(let j=0;j<3;j++){
      for(const [a,b,rx,ry] of group){
        const k=rand(0,2);
        ball(x+(a-j)*s,y+(b+4-j*2)*s,Math.max(1,Math.round((rx-j)*s)),Math.max(1,Math.round((ry-k)*s)),bases[j])
      }
      rect(x-46*s,y+(10-j*2)*s,102*s,2,bases[j]);
    }
    for(let i=0;i<16;i++)rect(x+rand(-55,44)*s,y+rand(8,17)*s,rand(1,19)*s,1,bases[rand(0,2)]);
  }
  cloud(W*.975,59,1.53);cloud(W*.55,108,.8);cloud(W*.97,103,.85);cloud(-7,124,.85);
  if(!mobile)cloud(W*.48,28,.42);
  if(mobile)cloud(6,65,.43);
  for(let i=0;i<26;i++){
    const x=rand(0,W),y=rand(-off+4,136);
    if((mobile&&y<30)||(x<W*.5&&y<108))continue;
    rect(x,y,rand(3,24),1,n ? '#afceff45':'#fffce38f');
  }
  function ridge(level,amp,t,z){
    for(let x=0;x<W;x++){
      const a=Math.sin(x*.054+z)+Math.sin(x*.093+z*2)*.66+Math.sin(x*.27)*.24+rand(-8,8)*.03;
      const y=level+Math.round(a*amp)+Math.round(6*Math.sin((x/W)*Math.PI));
      if(y<sea)rect(x,y,1,sea-y,t)
    }
  }
  ridge(133,5,pick('#83c4d3','#d78587','#344d7d','#ae94b8'),3);
  ridge(140,4,pick('#4a97b0','#a86077','#273865','#807aa4'),1);
  for(let x=0;x<W;x+=rand(5,14)){
    if(x>W*.24&&x<W*.66)continue;
    const h=rand(1,6);
    rect(x,sea-h,rand(2,6),h,pick('#b3d3cc','#c07066','#33396c'));
    rect(x+1,sea-h+1,1,1,white)
  }
  grad(0,sea,W,59,pick(['#3599b1','#55d5d0','#1498ac','#126a8c'],['#c36977','#ff9961','#bb5f71','#6b4867'],['#27376e','#405ca6','#14265d','#111e48'],['#9c8fc0','#ffc197','#859dbd','#376995']));
  for(let i=0;i<W*2.2;i++){
    let x=rand(0,W),y=rand(sea,204),len=rand(2,12);
    let col=i%2?'#effff850':'#07296942';
    if(Math.abs(x-sun)<rand(1,3+(y-145)*.65))col=n ? '#a8cfff99':'#fffadf';
    rect(x,y,len,1,col)
  }
  c=cliff.getContext('2d'); c.translate(0,off);
  const green=pick(['#083f4c','#0f695f','#46a457','#a9d64c','#f9ef69'],['#472c4b','#815051','#b97643','#f8bb4d','#feeb71'],['#111637','#163a5d','#187079','#4f94a0','#f6bc72']);
  const rock=pick(['#122f46','#23526a','#48717d','#90a08e'],['#301e46','#613750','#a2564b','#d48c55'],['#07132e','#10274c','#203b5e','#325579']);
  function high(x){let i=Math.max(0,L-x);return Math.round(120+Math.max(i-10,0)*.52+Math.sin(x*.133)*1.3+Math.sin(x*.059)*2)}
  const edge=L-82;
  for(let x=edge;x<W;x++){
     const y=high(x)+rand(-1,1),base=158+Math.floor((x-edge)*.22)+rand(0,2);
     rect(x,base-1,1,4,'#e0fff7ad');
     rect(x,y,1,base-y,rock[0]);
     const band=Math.sin(x*.39)+Math.cos(x*.21)+Math.sin(x*.86);
     rect(x,y,1,Math.max(1,base-y-rand(4,10)-Math.abs(band)*2),rock[band<-.5?0:band<.6?1:2]);
     if(band>.6)rect(x,y,1,rand(7,19),rock[3]);
     rect(x,y-1,1,rand(4,8),green[1]);rect(x,y-2,1,rand(2,5),green[2]);rect(x,y-2,1,2,green[3])
  }
  for(let i=0;i<112;i++){
    const x=rand(edge,W),y=rand(136,175);
    if(y<high(x)+9||y>154+(x-edge)*.22)continue;
    stroke(x,y,x-rand(1,5),y+rand(1,4),rock[rand(0,2)],rand(1,3))
  }
  function pine(x,y,h){
    rect(x-1,y-h,2,h,line);
    for(let i=0;i<4;i++){
      let k=i*h*.16;
      for(let j=0;j<.32*h;j++){
        const r=Math.floor((j*.43+i*.85)+rand(-1,1));
        rect(x-r,y-h+k+j,2*r+1,1,green[0]);
        if(j%3)rect(x-r,y-h+k+j,r,1,green[1]);
        if(j%4===2)rect(x-r-1,y-h+k+j,2,1,green[2])
      }
    }
  }
  for(let x=L+45;x<W+8;x+=6)pine(x,high(x),rand(16,44));
  for(let x=L-54;x<L-27;x+=5)pine(x,high(x),rand(8,18));
  const t=L;
  for(let y=60;y<121;y++){
    let r=10+Math.floor((y-60)*.103);
    const stripe=y>=75&&y<=90||y>107;
    rect(t-r,y,r*2+1,1,line);
    rect(t-r+2,y,2*r-3,1,stripe?red:white);
    rect(t+4,y,r-5,1,stripe?brick:pick('#a0bdd2','#d58b7d','#727bb2'));
    rect(t-r+2,y,2,1,stripe?'#ff8250':white);
  }
  rect(t-18,119,38,3,line);
  for(const y of [66,82,98,111]){
    const size=y===111?7:4;
    rect(t-3,y,size,size+3,line);
    rect(t-2,y+1,size-2,size,n||y===82?'#ffcd60':'#5ca9c2')
  }
  rect(t-13,54,27,8,line);rect(t-9,41,19,14,line);rect(t-16,57,33,3,line);
  rect(t-7,43,15,10,lit?'#ffb323':'#2e7292');rect(t-5,43,9,10,lit?'#fff8ba':'#8bd4df');rect(t-3,44,5,7,lit?'#fff':'#def6ee');
  rect(t+5,43,1,11,brick);rect(t-5,43,1,11,brick);
  rect(t-12,39,25,3,line);rect(t-1,23,2,12,line);
  for(let j=0;j<9;j++){
    rect(t-j-2,30+j,(j+2)*2+1,1,line);
    if(j>=2){rect(t-j,30+j,j*2,1,red);rect(t+2,30+j,j-2,1,brick)}
  }
  for(let a=-15;a<=15;a+=3)rect(t+a,51,1,7,line);
  rect(t-15,51,31,1,line);rect(t-13,58,23,1,'#86a0b9');
  function cottage(x,y){
    rect(x,y-14,29,15,line);rect(x+1,y-13,27,13,white);rect(x+15,y-12,13,12,n ? '#716486':'#edaf73');rect(x+21,y-24,4,9,line);
    for(let j=0;j<11;j++){
      rect(x+7-j,y-23+j,15+2*j,1,line);
      if(j>0&&j<9)rect(x+8-j,y-23+j,13+2*j,1,red)
    }
    rect(x+4,y-9,5,9,line);
    for(let a of [11,19]){rect(x+a,y-9,5,6,line);rect(x+a+1,y-8,3,4,lit ? '#ffcf69':'#649cb1')}
  }
  cottage(t+13,120);
  for(let x=L-66;x<W;x+=4){
    const y=high(x);if(x>L-20&&x<L+42)continue;
    ball(x,y-1,rand(4,8),rand(1,4),green[1]);rect(x-3,y-3,4,2,green[3])
  }
  for(let i=0;i<64;i++){
    let x=rand(0,W);
    if(x<W*.4&&x>W*.06)continue;
    rect(x,rand(183,204),rand(1,9),1,'#fffbc875')
  }
  for(let x=0;x<W;x++){
    const y=198+Math.round(Math.sin(x*.059)*3)-Math.max(0,Math.round((x-W*.68)*.205))-Math.max(0,Math.round((W*.17-x)*.31));
    const rise=rand(0,5);
    rect(x,y-rise,1,94,green[0]);rect(x,y-rise,1,rand(0,5),green[1]);
    if(x%2===0)stroke(x,y+6,x+rand(-6,5),y-rise-1,green[rand(1,3)]);
    if(x%5===0){rect(x,y-rise,2,2,x%3?green[4]:'#fff6cb');rect(x+1,y-rise+2,1,1,red)}
  }
  const flecks=Array.from({length:64},()=>[rand(0,W),rand(0,35),rand(1,6),rand(0,60)]);
  const stars=Array.from({length:26},()=>[rand(0,W),rand(-off,95),rand(0,63)]);
  const {sin,cos,PI,round,abs}=Math;
  const loop=(x,p)=>((x%p)+p)%p;
  function boat(x,y,k,time){
    x=round(x);y+=round(sin(time*2+x*.04)*k);
    const mast=round(sin(time*1.75)*k);
    for(let j=1;j<=5;j++){
      const dx=round(sin(time*2.6-j)*2);
      rect(x-6*k+dx,y+3+j*1.6,13*k-j,1,j%2?'#f4ffcfa6':'#102f6e66');
      rect(x-12*k-j*3,y+1+sin(time*2-j),2*k,1,'#ffffffb0')
    }
    stroke(x,y+1,x+mast,y-17*k,line);
    for(let j=0;j<13*k;j++) {
      let r=Math.floor(j*.56);
      rect(x-r-1+mast,y-15*k+j,r+1,1,n?'#e5e3f2':white);
      if(j<11*k)rect(x+mast+2,y-12*k+j,r,1,d?'#ffec94':'#ffca63');
    }
    rect(x+mast+1,y-17*k,4*k,1,red);rect(x+mast+4*k,y-17*k+sin(time*6),1,1,red);
    rect(x-9*k,y,18*k,1,line);rect(x-7*k,y+1,14*k,2*k,line);
    rect(x-6*k,y-1,12*k,1,white);rect(x-6*k,y+1,11*k,1,brick);
    if(lit)rect(x-4*k,y-3*k,2,2,'#ffe183')
  }
  function petrel(x,y,size,index,time){
    const f=time*3.4+index*2.7;
    const z=cos(f*.31)>.15?sin(f)*2.35:-.9;
    const shade=n?'#c3d4ed':'#142e46';
    const k=size,band=size>1.6?2:1;
    for(const side of [-1,1]){
      const a=x+side*2.4*k,b=y-(1.6-z*.41)*k;
      stroke(x,y,a,b,shade,band);
      stroke(a,b,x+side*5*k,y+(z-.9)*k,shade);
    }
    rect(x-1,y,2*k,1,shade);
  }
  function sweep(time){
    if(!lit)return;
    const phase=time*PI/5+.32, azimuth=cos(phase);
    const length=Math.min(mobile?106:148,W*.32)*(1-.24*sin(phase));
    const reach=abs(azimuth)*length, direction=azimuth<0?1:-1;
    for(let i=0;i<reach;i++){
      const distance=i/length;
      const half=Math.round(2+distance*18);
      const cy=48+round(i*.18*sin(phase));
      c.globalAlpha=(1-distance)*(.33+.16*azimuth**2)*(n?1:d?.76:.49);
      rect(L+i*direction,cy-half,1,half*2,'#ffeeb5');
      rect(L+i*direction,cy-round(half*.52),1,half,'#fff5ca');
    }
    c.globalAlpha=1;
  }
  c=frame.getContext('2d');
  c.translate(0,off);
  function draw(time){
    c.drawImage(water,0,-off);
    if(n)for(const [x,y,p] of stars){
      const z=sin(time*1.5+p);
      if(z<.32||(!mobile&&x<W*.5)||mobile&&y<28)continue;
      c.globalAlpha=z*.85;rect(x,y,1,1,white);
      if(z>.97){rect(x-1,y,3,1,white);rect(x,y-1,1,3,white)}
    }
    for(const [x,y,len,p] of flecks){
      const fx=loop(x+time*(1+y*.07),W);
      c.globalAlpha=.38+.3*sin(p+time*2.5);
      rect(fx,sea+y+sin(p+time*2),len,1,n?'#9fd5ff':'#feffd8');
    }
    c.globalAlpha=1;
    const span=edge+40;
    boat(loop(Math.min(edge-5,(mobile ? .27 : .54)*W)+15-time*2.2,span)-15,155,.61,time);
    boat(loop((mobile ? .14 : .428)*W+15+time*4.1,span)-15,174,1.08,time);
    sweep(time);
    // Stagger the paths through the open sky, away from the lettering.
    for(let i=0;i<4;i++){
      const phase=time*.18+i*.53-.94;
      const x=mobile?W*(.38+.21*sin(phase)):W*(.66+.12*sin(phase))+i*6;
      const y=(mobile?72:60)+sin(time*.54+i)*6+cos(phase)*7+(i%3)*9;
      petrel(x,y,[1.55,1,.85,.7][i],i,time);
    }
    c.drawImage(cliff,0,-off);
    for(let i=0;i<11;i++)rect(L+1+i,24+sin(i*.54-time*4)*i*.105,1,i>8?3:4,red);
    if(lit){
      const glint=(sin(time*PI/5+.32)+1)/2;
      c.globalAlpha=.19+.4*glint**7;
      ball(L,47,10,7,'#ffb83d');ball(L,47,7,5,'#fff9cf');
      c.globalAlpha=1;rect(L-2,44,5,6,'#fffde5');
    }
    return frame;
  }
  return {draw,W,H};
}

function byTime(now){
  const h=now.getHours();
  return h<5||h>=19?'night':h<7?'dawn':h<17?'day':'dusk';
}

window.BBCoast=function(canvas,announce){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ctx=canvas.getContext('2d');
  let follow='auto',period='',paused=reduced.matches,scene,last=0,t=0,visible=true,raf=0;
  let width=0,height=0,blend=0,previous;
  const active=()=>visible&&!document.hidden&&!paused;
  function paint(){
    if(!scene)return;
    const dest=scene.draw(t);
    ctx.globalAlpha=1;
    if(previous&&blend>0){
      ctx.drawImage(previous,0,0);
      ctx.globalAlpha=1-blend*blend*(3-2*blend)
    }
    ctx.drawImage(dest,0,0);ctx.globalAlpha=1;
  }
  function tick(ms){
    raf=0;
    if(!active())return;
    if(!last)last=ms;
    if(ms-last>=52){
      const dt=Math.min(.16,(ms-last)/1000);
      last=ms;t+=dt;blend=Math.max(0,blend-dt*1.65);
      if(!blend)previous=null;
      paint();
    }
    raf=requestAnimationFrame(tick);
  }
  function run(){
    if(raf)cancelAnimationFrame(raf);
    last=0;
    if(active())raf=requestAnimationFrame(tick);
    else{previous=null;blend=0;paint()}
  }
  function sync(){
    const now=new Date(),next=follow==='auto'?byTime(now):follow;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w&&h&&(period!==next||w!==width||h!==height)){
      const change=scene&&next!==period&&w===width&&h===height&&active()&&!reduced.matches;
      blend=change?1:0;
      if(change){
        previous=document.createElement('canvas');previous.width=canvas.width;previous.height=canvas.height;
        previous.getContext('2d').drawImage(canvas,0,0)
      }else previous=null;
      width=w;height=h;period=next;
      scene=makeScene(w,h,period);
      canvas.width=scene.W;canvas.height=scene.H;
      paint()
    }
    announce({follow,period:next,paused,now});
  }
  const resize=new ResizeObserver(sync);resize.observe(canvas);
  const view=new IntersectionObserver(list=>{visible=list[0].isIntersecting;sync();run()});view.observe(canvas);
  document.addEventListener('visibilitychange',()=>{sync();run()});
  window.addEventListener('pageshow',sync);
  const motion=value=>{paused=value;sync();run()};
  reduced.addEventListener('change',()=>motion(reduced.matches));
  function updateMinute(){
    sync();
    setTimeout(updateMinute,60020-(Date.now()%60000));
  }
  updateMinute();run();
  return {sync,motion,select(value){follow=value;sync()}};
};
})();
