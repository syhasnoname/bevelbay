// Drawn at device coordinates. All moving parts are separate DOM controls.
(() => {
  const root = document.getElementById('bbBoot');
  const ctx = root.querySelector('.bb-art').getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const edge = '#564037', deep = '#312e35', white = '#fff9db', base = '#ebdfbe', side = '#baaa8e';
  let seed=142;
  const random = n => Math.floor((seed=seed*16807%2147483647)/2147483647*n);
  function block(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function line(x,y,X,Y,color,weight=2) {
    const n=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
    for(let k=0;k<=n;k++) block(x+(X-x)*k/n,y+(Y-y)*k/n,weight,weight,color);
  }
  function rounded(x,y,w,h,r,color) {
    block(x+r,y,w-2*r,h,color);
    block(x,y+r,w,h-2*r,color);
    for(let i=0;i<r;i+=2) {
      const d=Math.round(Math.sqrt(r*r-(r-i-1)**2)/2)*2;
      block(x+r-d,y+i,2*d+w-2*r,2,color);
      block(x+r-d,y+h-i-2,2*d+w-2*r,2,color);
    }
  }
  function shell(x,y,w,h,r=8,face=base) {
    rounded(x,y,w,h,r,edge);
    rounded(x+3,y+3,w-6,h-6,r-2,'#988775');
    rounded(x+3,y+3,w-9,h-11,r-2,side);
    rounded(x+3,y+3,w-12,h-15,r-2,white);
    rounded(x+7,y+8,w-16,h-20,r-2,face);
  }
  function inset(x,y,w,h,face=base) {
    block(x,y,w,h,white);
    block(x,y,w-2,h-2,'#86745f');
    block(x+2,y+3,w-5,h-6,face);
  }
  function label(x,y,str,size,color=edge) {
    ctx.font='bold '+size+'px monospace';
    ctx.fillStyle=color;
    ctx.fillText(str,x,y);
  }

  // Terracotta pot, stems and individual two-tone leaves.
  rounded(21,398,121,15,10,'#85524588');
  for(const [x,y,l] of [[-8,288,46],[2,232,46],[39,209,50],[80,220,48],[113,238,40],[122,278,45],[116,320,44],[17,271,60],[60,242,62],[98,267,46],[38,297,48],[4,333,35],[86,305,46]]) {
    const dx=61-x,dy=357-y, len=Math.hypot(dx,dy);
    line(61,359,x,y,'#405336',3);
    for(let i=0;i<=l;i+=2){
      const u=x+dx*i/len, v=y+dy*i/len, w=Math.round(Math.sin(i/l*Math.PI)*l/4);
      for(let j=-w;j<=w;j+=2) {
        block(Math.round((u-dy*j/len)/2)*2,Math.round((v+dx*j/len)/2)*2,3,3,Math.abs(j)>w-2?'#355337':j<0?i<l/2?'#b7cc59':'#8eb844':i<l*.7?'#519343':'#397441');
      }
    }
  }
  for(let j=0;j<62;j+=2) {
    const x=Math.floor(j/12)*2;
    block(24+x,343+j,76-2*x,2,edge);
    if(j<58) {
      block(27+x,343+j,70-2*x,2,'#a74e39');
      block(28+x,343+j,53-x,2,'#e67446');
      block(33+x,343+j,14,2,'#ffad62');
    }
  }
  shell(17,335,90,22,6,'#ec8150');
  block(20,338,81,10,'#ff9b57');block(18,351,86,6,'#a54d38');

  // CRT stand, bezel, recessed glass and the plastic front badge.
  rounded(130,50,406,332,24,'#8455414a');
  rounded(212,322,220,62,20,edge);
  rounded(217,326,210,54,16,'#97816e');
  block(226,358,192,20,'#b8a68b');block(225,359,24,23,'#e2cfae');
  shell(184,369,270,20);
  shell(120,28,396,334,20);
  rounded(140,48,354,274,26,white);
  rounded(140,48,351,270,24,'#94826e');
  rounded(144,53,346,263,24,'#c8b799');
  rounded(149,59,337,252,18,'#78685a');
  rounded(152,62,332,246,18,deep);
  rounded(156,66,324,238,16,'#0f1c21');
  block(143,329,14,12,'#228480');
  block(157,329,7,12,'#e49741');block(164,329,6,12,'#c84f37');
  label(179,341,'BevelBay',16);
  for(let j=0;j<3;j++)inset(379+j*22,329,15,10,'#bfae91');
  inset(454,328,20,11,'#5e4b36');block(458,331,9,4,'#ffc247');
  for(let j=0;j<5;j++)block(504,124+j*7,4,4,'#998879');

  // A matching horizontal PC with a single 3½ inch drive.
  rounded(89,450,475,40,12,'#75463382');
  block(125,465,48,15,deep); block(454,465,48,15,deep);
  shell(100,379,432,94);
  inset(116,391,66,64,'#b4a389');
  label(187,415,'POWER',12);
  inset(189,423,29,10,'#5e574a');
  for(let i=0;i<6;i++)inset(239+i*9,401,6,43,'#67594b');
  inset(300,391,212,63,'#d8c7a9');
  inset(314,400,177,18,deep);
  block(318,402,168,12,'#191a24');block(318,414,168,2,'#a99573');
  inset(318,429,18,9,'#4d533b');
  label(347,438,'3.5"  HD',11,'#6c5e4c');
  inset(442,423,51,21,'#65594f');
  // Coiled cable, three-dimensional rows of keycaps, two-button mouse.
  for (const [x,y,X,Y] of [[499,472,535,460],[535,460,554,463],[554,463,559,474],[559,474,553,484],[553,484,524,491],[524,491,518,503],[276,472,276,496]]) {
    line(x,y,X,Y,edge,5);line(x,y,X,Y,'#ebd7af',2);
  }
  rounded(94,547,380,23,10,'#78432d66');
  for(let i=0;i<=76;i+=2) {
    const x=109-Math.floor(i/8)*2;
    block(x,486+i,562-x*2,2,edge);
    if(i>0&&i<74)block(x+4,486+i,554-2*x,2,i>62?side:white);
  }
  const rows=[[1,1,1,1,1,1,1,1,1,1,1,1,1,2],[1.5,1,1,1,1,1,1,1,1,1,1,1,1,1.5],[1.8,1,1,1,1,1,1,1,1,1,1,1,2.2],[2.3,1,1,1,1,1,1,1,1,1,1,2.7],[1.5,1.4,1.5,6.2,1.5,1.4,1.5]];
  rows.forEach((row,j)=>{
    let x=117-j*4;
    const y=492+11*j;
    row.forEach((units,i)=>{
      const w=Math.floor(units*(18+j*.46));
      block(x,y,w,11,edge);block(x+1,y,w-2,10,'#b19e7e');
      block(x+2,y,w-4,7,i+j===0?'#ee974b':units===1||units>4?white:'#dfd0ad');
      if(units<=1)block(x+4,y+2,4,2,'#ac987e');
      x+=w;
    });
    for(let k=0;k<3;k++){
      const p=395+j*2+k*16;
      block(p,y,16,11,edge);block(p+1,y,14,10,side);block(p+2,y,12,7,k===2&&j>=3?'#4aa79c':base);
    }
  });
  rounded(489,542,74,23,16,'#79433080');
  shell(488,496,60,64,20);
  block(492,521,50,2,'#887962');block(516,499,2,23,'#887962');

  root.paintDisk = (canvas,d) => {
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled=false;
    function r(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
    const [ink,body,shine,shade] = d.colors;
    g.clearRect(0,0,120,120);
    g.save();
    g.beginPath();g.moveTo(0,2);g.lineTo(2,0);g.lineTo(106,0);g.lineTo(120,14);g.lineTo(120,118);g.lineTo(118,120);g.lineTo(2,120);g.lineTo(0,118);g.closePath();g.clip();
    r(0,0,120,120,ink);r(2,2,116,115,shade);r(2,2,114,112,shine);r(4,4,110,108,body);
    r(104,1,18,15,ink);r(101,7,5,12,body);r(104,14,10,5,body);
    r(14,0,83,46,ink);r(16,0,76,43,shade);
    r(28,0,67,44,'#877e77');r(28,0,65,42,'#e1e4db');r(29,2,64,37,'#abb6b7');
    for(let j=0;j<20;j++)r(30,2+j*2,63,1,'#fafae440');
    r(32,3,1,34,'#fafae4');r(70,4,15,32,'#fffce2');r(69,3,15,32,ink);r(71,6,12,28,shade);
    r(5,10,9,2,shine);r(7,8,5,2,shine);r(9,6,2,2,shine);r(8,12,3,6,shine);
    r(12,51,96,69,ink);r(14,53,92,65,'#fff5cf');
    if(d.app.paintLabel){
      g.save();
      g.translate(17,56);
      d.app.paintLabel(g);
      g.restore();
    }else{
      const cover=new Image();
      cover.onload=()=>g.drawImage(cover,17,56,86,32);
      cover.src=d.app.cover;
    }
    g.fillStyle=ink;g.font='bold 14px monospace';g.fillText(d.label,20,102,81);
    r(18,105,84,2,shade);
    for(let j=0;j<10;j++)r(19+j*3,110,j%2+1,5,ink);
    r(67,110,34,5,body);
    for(const x of [4,110]){r(x,101,7,10,ink);g.clearRect(x+1,103,4,5)}
    g.restore();
  };

  // Monochrome standby scene.
  const screen=root.querySelector('.bb-wait canvas').getContext('2d');
  const p=(x,y,w,h,c='#99edc2')=>{screen.fillStyle=c;screen.fillRect(x,y,w,h)};
  for(let i=0;i<33;i++)p(random(128),random(30),1,1,'#6ebea4');
  for(let i=0;i<16;i++){
    let size=Math.floor(Math.sqrt(64-(i-8)**2));
    p(88-size,i+5,size*2,1,'#78c8a8');
  }
  for(let i=0;i<10;i++)p(i*8,36+(i%3)*2,57,1,'#438f82');
  for(let i=0;i<38;i++)p(random(120),40+random(11),random(13),1,'#448e80');
  for(let i=0;i<21;i++){
    p(58-Math.floor(i*.8),8+i,Math.ceil(i*.8),1);
    if(i>5)p(62,8+i,Math.floor((i-4)*.7),1,'#5eb59d');
  }
  p(60,3,1,30);p(61,4,6,2);p(61,6,3,1);
  p(37,31,43,2);p(40,33,37,2);p(42,35,32,2);
  for(let i=0;i<5;i++)p(42+random(17),38+i*2,random(22),1);
})();
