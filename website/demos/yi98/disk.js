BBProjects.push({
  id:'yi98', theme:'Teal98', model:'GPT-6.3 Astra',
  colors:['#0f4b48','#188d81','#54ccae','#11605c'], label:'Yi OS 98',
  desc:['插入软盘，启动系统。','Insert disk to boot.'],
  title:['Yi OS 98','Yi OS 98'],
  prompt:'用 $bevelbay 的 Teal98 主题，帮我做一个有特色的个人主页。',
  translation:'Use the Teal98 theme from $bevelbay to build a personal homepage with its own character.',
  paintLabel(g){
    const ink='#172651', paper='#fffdf2';
    const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
    box(0,0,86,32,ink);
    box(1,1,84,30,'#86dfff');
    box(1,26,84,5,'#3995ce');
    for(const [x,y,w] of [[1,26,6],[36,29,15],[58,27,12],[74,30,9]])box(x,y,w,1,'#b7fbff');
    g.drawImage(pixels.portrait(),5,3,28,28);
    // Pixel speech bubble, with a tail pointing back to Yi.
    box(36,5,36,21,'#3886bd');
    box(34,5,38,17,ink);
    box(36,3,34,21,ink);
    box(32,18,6,6,ink);
    box(30,22,6,4,ink);
    box(36,5,34,17,paper);
    box(34,20,4,2,paper);
    box(32,22,4,2,paper);
    // Draw “Hi!” by hand so the tiny label stays sharp without a font.
    box(41,8,3,11,ink);box(48,8,3,11,ink);box(44,12,4,3,ink);
    box(54,8,3,2,ink);box(54,12,3,7,ink);
    box(61,8,3,7,'#e44634');box(61,17,3,2,'#e44634');
    for(const [x,y,r] of [[78,11,3],[75,20,1],[4,5,1]]){
      box(x-r,y,2*r+1,1,paper);box(x,y-r,1,2*r+1,paper);
      if(r>1)box(x-1,y-1,3,3,'#ffe04f');
    }
  },
  embedded:/* yi98 document */null, permissions:['allow-forms','allow-popups']
});
