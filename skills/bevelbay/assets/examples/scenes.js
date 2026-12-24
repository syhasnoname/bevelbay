// Original BevelBay artwork, 320 × 154. 0 = 海风, 1 = 晚霞, 2 = 星夜.
window.BevelBay ||= window.RetroUI || {};
window.RetroUI ||= window.BevelBay;
window.BevelBay.createAlbumScene = function createAlbumScene(n){
  const out=document.createElement('canvas');
  out.width=320;out.height=154;
  const c=out.getContext('2d',{willReadFrequently:true});
  const day=n===0,dusk=n===1,night=n===2;
  let seed=193+n;
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  const rand=(lo,hi)=>Math.floor(lo+random()*(hi-lo+1));
  const color=(a,b,d)=>[a,b,d][n];
  const ink=color('#112c51','#312145','#10152f');
  function rect(x,y,w,h,col){
    c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function line(x,y,X,Y,col,w=1){
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
    for(let i=0;i<=steps;i++)rect(x+(X-x)*i/steps,y+(Y-y)*i/steps,w,w,col);
  }
  function oval(x,y,w,h,col){
    for(let i=-h;i<=h;i++){
      const r=Math.round(Math.sqrt(1-i*i/(h*h))*w);
      rect(x-r,y+i,r*2+1,1,col);
    }
  }
  function grad(y,h,colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    rect(0,y,320,h,g);
  }
  grad(0,90,color(['#1267c1','#409cf0','#78d4ff','#c5f6fb'],['#563c9a','#d161ad','#ff8777','#ffdb83'],['#0c123b','#19377a','#3063b6','#c0cffa']));
  if(!day){
    const x=night?104:220,y=night?29:66;
    const g=c.createRadialGradient(x,y,4,x,y,night?45:75);
    g.addColorStop(0,night?'#9ae3ff88':'#ffe48ea6');g.addColorStop(1,'#ffffff00');
    rect(0,0,320,89,g);
    if(night){
      for(let i=0;i<144;i++){
        const a=rand(0,319),b=rand(1,71);
        rect(a,b,1,1,random()>.5?'#ffffffaa':'#88ccff99');
        if(i%16===0){rect(a-1,b,3,1,'#e2fdffa0');rect(a,b-1,1,3,'#ecffffed')}
      }
      line(154,33,184,19,'#c4faff77');line(154,33,164,28,'#fbfbff');rect(154,32,2,2,'#fff');
    }
    const r=night?12:17;
    oval(x,y,r,r,night?'#dffcff':'#fff6ac');
    if(night){oval(x+6,y-4,4,2,'#c8eafd');oval(x-7,y+1,3,4,'#c8eafd');rect(x-5,y+6,5,2,'#caedfe')}
  }
  function cloud(x,y,s){
    const lights=color(['#9edbfa','#c7f0ff','#fefefe'],['#8a569d','#e67e9a','#ffb68b'],['#344583','#465f9c','#5484c3']);
    const lumps=[];
    for(const [dx,dy,r] of [[-42,-1,5],[-31,-4,10],[-19,-8,11],[-13,-17,8],[-5,-17,12],[4,-24,13],[13,-32,13],[23,-31,17],[33,-20,15],[48,-13,13],[61,-6,9],[74,-3,5]]){
      const a=Math.round(x+s*dx),b=Math.round(y+s*dy),k=Math.ceil(s*r);
      lumps.push([a,b,k]);
      for(let j=0;j<4;j++)lumps.push([a+rand(-k,k),b+rand(-k,1),Math.ceil(k*random()*.48)+1]);
    }
    for(const [a,b,k] of lumps)oval(a,b,k,k,lights[2]);
    for(const [a,b,k] of lumps){
      const h=Math.max(1,Math.round(k*.72));
      oval(a+Math.ceil(k*.24),b+Math.ceil(k*.32),h,h,lights[1]);
    }
    for(const [a,b,k] of lumps)if(random()>.38)oval(a+1,b+Math.ceil(.6*k),k,Math.max(1,Math.round(k*.34)),lights[0]);
    for(let i=0;i<32;i++)rect(x+rand(-50,55)*s,y-rand(-2,10)*s,rand(5,21),1,lights[rand(0,2)]);
  }
  if(day){
    cloud(46,74,.69);cloud(247,63,1.12);cloud(206,74,.54);cloud(140,82,.25);
    cloud(317,72,.62);cloud(-5,30,.43);
  }else if(dusk){cloud(61,61,.67);cloud(300,64,.69);cloud(160,78,.27)}
  else{cloud(11,77,.61);cloud(258,66,.48);cloud(142,80,.22)}
  for(let i=0;i<50;i++){
    const y=rand(12,84);
    rect(rand(0,300),y,rand(2,22),1,color('#ebfeff55','#ffbec861','#aacfff26'));
  }
  function hill(x,length,base,height,col){
    for(let i=0;i<length;i++){
      const h=Math.sin(Math.PI*i/length)*height*(.83+.12*Math.sin(i/7)+.08*Math.cos(i/3));
      rect(x+i,base,1,-Math.ceil(h+random()*1.4),col);
    }
  }
  hill(173,119,89,10,color('#6eaed0','#ac6594','#4a589e'));
  hill(228,136,89,22,color('#4d99bc','#834f8a','#363c80'));
  hill(-45,164,89,20,color('#519bbd','#99527f','#354078'));
  hill(-53,145,90,34,color('#2b7797','#69396c','#262e67'));
  grad(89,45,color(['#0a83bb','#28bdd3','#68e5d5','#69cbd4'],['#bd6694','#ff9888','#b95d8c','#754788'],['#163679','#345fa8','#204284','#152a5e']));
  rect(0,89,320,1,color('#e5ffef','#ffca95','#7995db'));
  for(let i=0;i<400;i++){
    const x=rand(0,318),y=rand(90,131);
    rect(x,y,rand(1,y<100?6:10),1,random()>.48?'#f9fffb4d':'#043e902e');
  }
  if(!day)for(let i=0;i<118;i++){
    const y=rand(89,130),w=1+Math.round((y-84)*.5);
    rect((night?104:220)+rand(-w,w)-3,y,rand(2,9),1,night?'#bcfaffcc':'#ffeb8bde');
  }
  function town(x,y,len){
    for(let j=x;j<x+len;j+=rand(4,10)){
      const w=rand(4,9),h=rand(3,10);
      rect(j,y-h,w,h,color('#cdffff','#f29580','#2d3366'));
      rect(j-1,y-h,w+2,2,color('#417893','#863963','#222856'));
      rect(j,y-h+2,2,h-2,color('#729caf','#a45675','#131d4a'));
      for(let i=3;i<w;i+=3)rect(j+i,y-h+3,1,2,color('#21749c','#ffe18a','#ffdb78'));
    }
    rect(x,y,len,2,ink);
  }
  town(-5,93,76);
  if(night)town(-2,97,68);
  town(269,91,55);
  if(day){
    const boat=(x,y,s)=>{
      for(let i=0;i<s;i++){
        rect(x-Math.floor(i*.55),y-s+i,Math.floor(i*.55)+1,1,'#fffef0');
        if(i>3)rect(x+2,y-s+i,Math.ceil((i-3)*.42),1,'#e9f8ff');
      }
      rect(x+1,y-s,1,s+1,'#31608c');rect(x-7,y+1,14,1,ink);rect(x-5,y+2,10,1,'#f78d63');rect(x-9,y+3,22,1,'#fff');
    };
    boat(163,99,14);
    for(let i=0;i<22;i++){
      const x=rand(81,316),y=rand(93,117);
      rect(x-2,y,5,1,'#dfffff');rect(x,y-1,1,3,'#fff');
    }
  }
  const bird=(x,y,r)=>{
    line(x-r,y-2,x-2,y-1,ink);line(x-2,y-1,x,y+1,ink);
    line(x,y+1,x+2,y-2,ink);line(x+2,y-2,x+r,y-3,ink);
  };
  if(!night){bird(139,43,5);bird(152,39,3);bird(160,47,4);bird(193,28,3)}
  const green=color('#225d53','#572950','#191f49');
  if(night){
    hill(174,180,103,25,'#1a2351');hill(200,175,106,17,'#151c42');
    const beam=c.createLinearGradient(129,0,236,0);
    beam.addColorStop(0,'#fffaba00');beam.addColorStop(1,'#fffbc6ad');
    for(let i=0;i<105;i++){
      const k=Math.ceil((105-i)*.095)+2;
      rect(132+i,41-k,1,2*k+1,beam);
    }
    for(let i=0;i<38;i++){
      const w=Math.floor(5+i/10);
      rect(241-w,47+i,w*2,1,'#566395');
      rect(241-w,47+i,w,1,'#e0ddea');
      if(i>10&&i<18)rect(241-w,47+i,w*2,1,'#cf537a');
    }
    rect(230,46,22,3,ink);rect(234,36,14,10,ink);rect(236,38,10,7,'#fff4ad');
    rect(237,40,6,3,'white');rect(241,27,1,8,ink);
    for(let i=0;i<6;i++)rect(241-i*2,31+i,i*4+1,1,'#1e2044');
    rect(241,27,1,2,'#ff8291');rect(240,53,3,4,ink);rect(240,72,3,4,'#fff2b3');
    rect(249,76,20,10,ink);rect(247,74,24,3,'#27224d');rect(252,78,4,4,'#ffe5a0');
  }
  function shrub(x,y,w,h){
    for(let i=0;i<w*2;i++){
      const a=rand(x,x+w),b=Math.round(y-h*(.74+.14*Math.cos(a/5)+.21*Math.sin(a/12)))+rand(-3,4);
      rect(a,b,4,y-b+1,green);
      rect(a,b,rand(2,5),rand(2,5),color('#428a55','#ac475c','#25336b'));
      if(i%2)rect(a,b,rand(1,4),2,color('#a8d853','#ff9e5d','#42558d'));
    }
  }
  if(!dusk){
    for(let x=3;x<322;x+=31){
      rect(x,111,3,18,ink);rect(x+2,110,1,18,'#79a5a9');
    }
    rect(0,110,320,3,ink);rect(0,110,320,1,color('#f2fcdf','#ec8b79','#647bbe'));
    rect(0,119,320,1,ink);
    shrub(-3,126,93,14);shrub(270,130,58,18);
  }
  rect(0,126,320,28,ink);
  rect(0,127,320,24,color('#737c94','#762f57','#2a3561'));
  rect(0,128,320,3,color('#f7edcf','#f9945f','#596498'));
  rect(0,131,320,2,ink);
  for(let i=0;i<150;i++)rect(rand(0,317),rand(133,150),rand(1,4),1,'#1b255966');
  for(let i=0;i<2;i++){
    rect(0,137+i*10,320,4,ink);rect(0,137+i*10,320,1,color('#efc69f','#ff8b66','#767daa'));
  }
  if(dusk){
    for(let i=0;i<2;i++){
      const x=27+106*i;
      rect(x,67,27,7,ink);line(x+40,70,x+55,57,ink,2);line(x+55,57,x+42,49,ink,2);
    }
    rect(0,49,320,1,ink);
    for(let x=-62;x<174;x+=119){
      rect(x,75,117,52,ink);rect(x+4,71,109,60,ink);
      rect(x+2,75,113,47,'#b32d42');rect(x+4,74,108,2,'#ff9b63');
      rect(x+3,78,111,28,'#ffb676');rect(x+3,107,111,1,'#ff9965');
      for(let i=0;i<6;i++){
        const a=x+7+i*18;
        rect(a,82,15,19,ink);rect(a+1,83,13,16,i===5?'#ac6177':'#f2775e');
        rect(a+1,83,13,5,'#ffc377');rect(a+1,95,13,4,'#814269');
        if(i%2===0){oval(a+6,93,3,3,ink);rect(a+3,95,7,4,ink)}
      }
      rect(x+21,77,1,45,ink);rect(x+38,77,1,45,ink);rect(x+107,110,5,3,'#fff6be');
      rect(x+1,120,114,2,'#e55643');rect(x+32,124,31,5,'#623052');
      oval(x+26,131,6,6,ink);oval(x+93,131,6,6,ink);
    }
    shrub(271,130,57,11);
  }
  function cable(x,y,X,Y,sag,col){
    for(let j=x;j<X;j++){
      const f=(j-x)/(X-x);
      rect(j,y+f*(Y-y)+4*f*(1-f)*sag,1,1,col);
    }
  }
  function pole(x,y,h){
    rect(x-2,y,5,h,ink);rect(x-1,y,1,h,color('#536d7a','#9f526c','#31335d'));
    for(const a of [y+7,y+15]){
      rect(x-12,a,26,2,ink);
      for(let b=-10;b<=11;b+=7){rect(x+b,a-5,2,5,ink);rect(x+b-1,a-4,4,1,ink)}
    }
    line(x-10,y+9,x,y+19,ink);line(x+11,y+9,x,y+19,ink);rect(x-5,y+21,5,9,ink);
  }
  if(day||dusk){
    pole(34,4,128);
    for(let i=0;i<3;i++){
      const a=24+i*8,b=7+i*4;
      cable(-20,0,a,b,3,ink);cable(a,b,342,-21+i*18,22+i*2,ink);
    }
    cable(34,29,102,-3,6,ink);cable(34,28,127,-4,8,ink);
    if(day){
      rect(71,41,6,102,ink);
      for(let i=0;i<13;i++)rect(72,48+i*7,3,4,'#f9b62b');
      for(const d of [1,-1]){
        for(let i=-14;i<=14;i++)rect(71+i*d,44+i,6,6,ink);
      }
      for(const d of [1,-1]){
        for(let i=-14;i<=14;i++)if(Math.floor((i+15)/5)%2===0)rect(72+i*d,45+i,4,4,'#ffbf24');
      }
      rect(58,64,31,4,ink);
      for(const a of [63,84]){
        oval(a,66,8,8,ink);oval(a,67,5,5,'#071a36');rect(a-6,60,13,2,'#0c233f');
        oval(a,67,4,4,a===63?'#f94132':'#623447');rect(a-2,65,3,2,a===63?'#ffbe84':'#995157');
      }
      rect(66,83,15,23,ink);rect(68,85,11,18,'#e6b450');rect(69,87,8,14,'#3c4353');
      rect(71,89,1,9,'#f1d891');rect(74,92,1,7,'#f1d891');
      rect(66,117,14,24,ink);
    }
  }
  if(!dusk){
    const x=day?235:155;
    rect(x-6,124,14,4,ink);oval(x,121,5,6,ink);oval(x+1,115,4,4,ink);
    for(let i=0;i<3;i++){rect(x-3,109+i,i+1,1,ink);rect(x+4-i,109+i,i+1,1,ink)}
    line(x-4,125,x-11,125,ink,2);line(x-11,125,x-15,121,ink,2);
  }
  shrub(-2,153,60,26);shrub(264,154,59,12);
  for(let i=0;i<80;i++){
    const x=i%2?rand(0,95):rand(236,319);
    const h=rand(1,10);
    line(x,154,x+rand(-4,4),154-h,green,2);
    if(i%4===0)rect(x,154-h,2,2,color('#ffed83','#ff925c','#b094e1'));
  }
  return out;
};
