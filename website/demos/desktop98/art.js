// 32 × 32 desktop sprites. Keep the small taskbar versions free of shortcut badges.
(() => {
  const black='#101018', gray='#bfbfbf', white='#fff', blue='#000080';
  const rect=(x,y,w,h,c=black)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const path=(d,c=black,s='none',w=1)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
  const oval=(x,y,w,h,c=black,s='none')=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}" stroke="${s}"/>`;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const bevel=(x,y,w,h,c=gray)=>rect(x,y,w,h)+rect(x+1,y+1,w-2,h-2,white)+rect(x+2,y+2,w-3,h-3,'#777')+rect(x+2,y+2,w-4,h-4,c);
  const monitor=bevel(3,22,26,8)+rect(19,25,7,1)+rect(6,25,3,2,'#008000')+
    bevel(10,19,12,5)+bevel(3,1,25,21)+rect(6,4,19,15,'#666')+rect(7,5,18,14)+rect(8,6,16,12,'#000084')+
    path('M8 6h16v2L11 18H8z','#0083ce')+path('M8 6h9l-9 7z','#42ffff')+rect(22,20,2,1,'lime');
  const paper=path('M6 1H21L27 7V30H6Z',white,black)+path('M21 1V7H27','#ddd',black);
  const art={
    pc:monitor,
    net:'<g transform="translate(11 0) scale(.72)">'+monitor+'</g><g transform="translate(0 9) scale(.72)">'+monitor+'</g>'+
      path('M20 27H26V21M23 23H29','none',black,3)+path('M20 27H26V21M23 23H29','none','#ffea44'),
    docs:path('M1 6H11L14 9H28V28H1Z','#ffb42d',black)+path('M2 8H11L14 11H26','none',white)+
      path('M5 20L7 4L24 2L26 16Z',white,black)+path('M8 8L21 6M8 11L23 9M8 14L18 13','none','#4681ef')+
      path('M1 28L5 13H31L27 28Z','#ffdf69',black)+path('M2 27L6 14H30','none','#ffffc0',2)+path('M3 27H26L30 15','none','#bd7400'),
    ie:path('M31 17H10Q10 25 17 25Q22 25 23 21H31Q28 30 17 30Q4 30 4 17Q4 4 18 4Q31 4 31 17M10 13H24Q22 8 18 8Q12 8 10 13','#002e90')+
      path('M30 16H9Q9 23 16 24Q21 24 22 20H30Q27 29 16 29Q3 29 3 16Q3 3 17 3Q30 3 30 16M9 12H23Q21 7 17 7Q11 7 9 12','#007cf4')+
      path('M4 18Q3 5 16 4Q24 3 28 10M10 16H29','none','#60ddff')+
      path('M14 24C-9 41 6 12 23 4Q35 -2 27 12Q33 1 23 6C9 15 -6 39 14 24','#75eaff','#0caaff'),
    trash:path('M4 7L8 28Q16 32 24 28L28 7Z',gray,black)+path('M6 8L10 28L16 29L15 9Z',white)+
      path('M25 9L22 28L24 27L28 8Z','#787878')+oval(16,7,12,4,white,black)+oval(16,7,10,2,'#67676a')+
      path('M10 18L14 12L17 12L20 16L16 17L15 14L13 19Z M20 17L23 22L21 24H17V21H20L18 19Z M16 24H11L9 21L11 19L14 20L13 22H16Z','#009639'),
    dos:bevel(1,3,30,26)+rect(3,5,26,22)+rect(3,5,26,4,blue)+rect(4,6,3,2,white)+rect(25,6,3,2,gray)+
      path('M5 14H10M5 15V21H10M12 15L17 18L12 21M18 22H25','none',white,2),
    qq:oval(10,27,7,3,'#ff9900',black)+oval(22,27,7,3,'#ff9900',black)+
      path('M6 13Q6 1 16 1Q26 1 26 13Q33 27 26 23Q23 29 16 28Q8 29 6 23Q-2 28 6 13')+
      oval(16,20,8,7,white)+oval(12,9,2.5,3.5,white)+oval(19,9,2.5,3.5,white)+oval(13,10,1,2)+oval(18,10,1,2)+
      oval(16,13,6,2,'#ffb000')+path('M6 14Q16 18 26 14V18L12 19V24H8V18H6Z','#fa1c1c',black)+rect(7,16,7,1,'#ffa595'),
    amp:path('M1 15L16 1L31 16L16 31Z','#33333a',black)+path('M3 15L16 3L29 16L16 29Z','none','#dfdfdf',2)+
      path('M19 0H30L19 11H27L4 32L14 17H6Z','#ff9200',black)+path('M20 1H27L14 13H22L10 25L16 16H8Z','#ffef32'),
    dict:path('M2 6L19 0L29 6V26L11 32L2 26Z','#9c0101',black)+path('M3 6L19 1L27 6L11 11Z','#ff5555')+
      path('M4 8L11 12L28 7V10L11 15L4 11Z',white)+path('M11 16L28 11V25L11 30Z','#df0000')+path('M5 13V26M8 15V28','none','#ff8080')+
      path('M14 26L18 15L20 14L24 23L22 24L21 22L17 23L16 26Z M18 21L20 20L19 18Z','#ffe875'),
    paint:oval(14,18,13,11,'#ffcc79',black)+oval(20,25,4,3,'#8d4e12')+oval(20,26,3,2,'#008080')+
      ['#f00','#083aea','#03a32b','#ffe300','#fff'].map((c,i)=>oval(...[[6,16],[8,22],[13,26],[10,11],[16,11]][i],2,2,c,black)).join('')+
      path('M11 21Q14 19 14 16L18 14L28 1Q32 -1 30 4L20 16Q20 22 11 21','#8d3b14',black)+
      path('M15 16L18 13L21 16L18 19Z',white)+path('M11 21Q15 20 15 17L18 19Q17 22 11 21','#ff1f00'),
    note:bevel(4,3,24,28,'#8adfff')+rect(6,7,19,21,white)+repeat(6,i=>bevel(6+i*3,1,2,5))+
      repeat(6,i=>rect(8,10+i*3,i===5?9:15,1,'#4192bc'))+path('M21 28L25 24V28Z','#777'),
    calc:bevel(5,1,22,30)+rect(8,4,16,6)+rect(9,5,14,4,'#bbd5ae')+rect(20,5,2,4,'#424d3a')+
      repeat(16,i=>rect(8+i%4*4,12+Math.floor(i/4)*4,3,3)+rect(8+i%4*4,12+Math.floor(i/4)*4,2,2,i%4===3?'#fa3322':i<4?'#3235af':white)),
    mines:repeat(8,i=>`<g transform="rotate(${i*45} 16 16)">${rect(15,1,3,8)}${rect(14,1,5,2)}</g>`)+
      oval(16,16,11,11)+oval(15,15,9,9,'#3a3b46')+oval(18,18,8,8)+oval(12,12,4,4,'#aaa')+rect(10,9,4,4,white)+rect(24,2,2,5,'#ff3114')+rect(22,4,6,1,'#fff200'),
    cards:'<g transform="rotate(-15 12 16)">'+rect(4,2,17,24)+rect(5,3,15,22,white)+path('M12 7L7 14L17 14Z M12 12L9 18H15Z')+'</g>'+
      '<g transform="rotate(13 20 17)">'+rect(11,6,18,24)+rect(12,7,16,22,white)+path('M20 14Q14 9 14 16L20 23L26 16Q26 9 20 14M14 9H17V12H14Z M23 24H26V27H23Z','#ea0101')+'</g>',
    snake:path('M7 7H20V15H6V25H26V18','none','#001a00',8)+path('M7 7H20V15H6V25H26V18','none','#04ba23',6)+
      path('M8 5H21M4 13H17M4 14V25M10 23H24','none','#acff39',2)+oval(9,7,7,6,'#74da00',black)+
      oval(13,5,2,2,white,black)+rect(14,5,1,2)+path('M14 10h7l2 -2M21 10l2 2','none','#ef1313')+oval(26,12,4,4,'red',black)+rect(24,10,2,2,white),
    five:bevel(1,2,30,28,'#f5b941')+repeat(5,i=>path(`M${4+i*6} 4V28M3 ${4+i*6}H29`,'none','#995700'))+
      [[10,10],[16,16],[22,22],[16,10],[10,16],[22,10]].map(([x,y],i)=>oval(x,y,4,4,i>2?gray:black,black)+oval(x-1,y-1,2,2,i>2?white:'#666')+rect(x-2,y-2,1,1,white)).join(''),
    bricks:repeat(12,i=>bevel(1+i%3*10,2+Math.floor(i/3)*5,10,5,['red','orange','#2aff21','#05bfff'][Math.floor(i/3)]))+
      bevel(7,27,19,5,'#1987fe')+oval(20,23,3,3,white,black),
    maze:bevel(1,1,30,30,blue)+path('M4 4H27V17H22V10H15V16H4V4M10 4V10M4 21H16V27H4M21 21V27H27V22','none','#80ffff',2)+oval(9,22,4,4,'#ffe000',black)+rect(9,20,1,2),
  };
  const shortcut=rect(0,21,11,11)+rect(1,22,9,9,white)+path('M2 23H9V30L7 28L4 31L2 29L5 26Z',blue);
  const fallback=BevelBay.icon;
  BevelBay.icon=(id,size=16)=>{
    if(!art[id]) return fallback(id,size);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 32 32');
    svg.setAttribute('width',size);
    svg.setAttribute('height',size);
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('shape-rendering','crispEdges');
    svg.innerHTML=art[id]+(size===32&&!['pc','docs','net','trash','ie'].includes(id)?shortcut:'');
    return svg;
  };
})();
