'use strict';
// A fixed, illustrated copy of the summer brochure. No game state is read or advanced.
function coverPrint() {
  const save = g;
  const cover = panorama(290, 360, true);
  g = cover.getContext('2d');
  const glyphs = {
    B: [30, 17, 17, 30, 17, 17, 30],
    A: [14, 17, 17, 31, 17, 17, 17],
    Y: [17, 17, 17, 14, 4, 4, 4],
    C: [15, 16, 16, 16, 16, 16, 15],
    I: [31, 4, 4, 4, 4, 4, 31],
    T: [31, 4, 4, 4, 4, 4, 4],
    9: [14, 17, 17, 15, 1, 1, 14],
    8: [14, 17, 17, 14, 17, 17, 14],
  };
  const blocks = [];
  let x = 14;
  for (const ch of 'BAY CITY 98') {
    if (ch === ' ') {
      x += 11;
      continue;
    }
    glyphs[ch].forEach((row, y) => {
      for (let i = 0; i < 5; i++) if (row & (16 >> i)) blocks.push([x + i * 4, 31 + y * 5, ch, y]);
    });
    x += 27;
  }
  for (const [a, b] of blocks) box(a - 2, b - 2, 10, 15, '#102c58');
  for (const [a, b, ch, y] of blocks)
    box(a, b, 6, 5, isNaN(+ch) ? (y < 4 ? '#fffde6' : '#c5f5ff') : y < 4 ? '#ffec72' : '#ffac36');
  g = save;
  return cover.toDataURL();
}
function illustration(type) {
  const old = g;
  g = surface(188, 72);
  const n = rand(291);
  box(0, 0, 188, 72, '#9fd062');
  for (let i = 0; i < 530; i++) box(n() * 188, n() * 72, n() * 2 + 1, 1, i % 3 ? '#8abd4f' : '#c5df73');
  const portside = type === 'pier';
  if (portside) {
    poly([0, 0, 84, 0, 56, 28, 91, 39, 188, 14, 188, 72, 0, 72], '#ffdd8c');
    poly([0, 0, 79, 0, 50, 29, 90, 44, 188, 19, 188, 72, 0, 72], '#fff7c2');
    poly([0, 0, 74, 0, 45, 30, 90, 47, 188, 22, 188, 72, 0, 72], '#21c4cc');
    for (let i = 0; i < 200; i++) {
      const x = n() * 185,
        y = n() * 72;
      if (y > 52 || x < 39) box(x, y, n() * 5, 1, i % 4 ? '#64e6dd' : '#fff');
    }
  }
  const roads = {};
  for (let y = -5; y <= 5; y++) roads[site(0, y)] = 'road';
  g.save();
  g.translate(portside ? 145 : 96, 10 + (portside ? 0 : 31));
  for (let i = -5; i <= (portside ? 1 : 5); i++) paving(site(0, i), roads);
  g.restore();
  if (portside) {
    tree(90, 16, 24, 0.5);
    tree(105, 10, 23, 0.1);
    pier(100, 29, true, 0);
    boat(26, 53, 'fish', 0);
    truck(138, 12, 1);
    boat(162, 55, 'sail', 0);
  } else {
    for (let [x, y] of [
      [2, 32],
      [16, 18],
      [36, 34],
      [56, 18],
      [11, 58],
      [166, 65],
      [185, 46],
      [175, 34],
    ])
      tree(x, y, 18 + n() * 17, n());
    cottage(121, 11, 0);
    cottage(70, 30, 1);
    cottage(142, 42, 2);
    cottage(98, 65, 3);
    streetLamp(111, 27);
    truck(77, 51, 1);
    fence(36, 49, 3, 1);
    fence(115, 65, 4, -1);
  }
  const url = g.canvas.toDataURL();
  g = old;
  return url;
}
function mountBook(container) {
  container.classList.add('reader');
  container.innerHTML =
    '<div class="binding"><div id="spread"></div></div><nav class="pages" aria-label="阅读控制"><button id="prev" class="rui-btn">◀ 上一页</button><output aria-live="polite" id="folio"></output><button id="next" class="rui-btn">下一页 ▶</button><button class="rui-btn" id="launch">' +
    icon('ship') +
    '<span>进入游戏</span></button></nav>';
  const heading = (number, section, headline) =>
    '<header><b>BAY CITY 98</b><span>' +
    section +
    '　/　0' +
    number +
    '</span></header><h2>' +
    headline +
    '</h2>';
  const photo = (id, alt) => '<img class="print" src="' + illustration(id) + '" alt="' + alt + '">';
  const row = (id, label, body) =>
    '<div class="entry">' +
    icon(id, 32) +
    '<div><strong>' +
    label +
    '</strong><p>' +
    body +
    '</p></div></div>';
  const pages = [
    '<div class="cover"><img src="' +
      coverPrint() +
      '" alt="Bay City 98 · 北岬灯塔与海湾渡轮"><div class="edition">海 湾 市　·　城 市 经 营 游 戏</div><footer>产品介绍 <small>1998　SUMMER</small></footer></div>',
    heading(2, '游戏故事', '等一声归航的汽笛') +
      '<p>1998 年夏天，松湾渔村只剩下 24 位居民。旧码头的木板已经松动，北岬灯塔也暗了好些年。</p>' +
      photo('village', '彩顶住宅之间，货车开上了松湾主街') +
      '<p>你是今天到任的市长。用手里的 ¥8,000，铺一条运鱼的路，给新来的居民安个家。等到渡轮靠岸，码头上会有多少人迎接它？</p>' +
      '<div class="stamp">单人经营　·　等距像素地图　·　离线畅玩</div>',
    heading(3, '港口经济', '让鱼货先出港') +
      photo('pier', '码头上的货箱、渔船和运鱼的小货车') +
      '<p>港务长的第一封电报里藏着一笔生意。拖动「道路」连起两处路障，松手前就能看见路线和报价。</p>' +
      '<div class="invoice"><div>道路施工　5 格 × ¥50 <b>−¥250</b></div><div>首批鱼货抵港 <b>+¥650</b></div><div>本次净收入 <b>+¥400</b></div></div>' +
      '<p>修好栈桥，港口就能雇用更多工人。别忘了每月翻看预算，路和房子都要维护。</p>',
    heading(4, '建设图鉴', '一条街，四种选择') +
      row('home', '住宅　¥450', '一栋通电的住宅可以住 16 人。附近有工作，新居民才会搬来。') +
      row('market', '鱼市　¥800', '营业后提供 32 个岗位，每月还能收取 ¥160 摊租。') +
      row('wind', '风力发电机　¥900', '接通村口路网后可供电 10 单位。记得给灯塔留 1 单位。') +
      row('park', '公园　¥180', '树荫下多一处休憩的地方，每月最多能多迎来 4 位居民。'),
    heading(5, '通航纪念', '你的海湾，登上头版') +
      '<div class="ticket"><b>松湾港　首航船票</b><span>NO. 0001</span><hr>' +
      icon('ship', 42) +
      '<strong>海湾市 ⇄ 外海群岛</strong></div>' +
      '<p>人口达到 <b>100 人</b>、码头接通城区、灯塔通电，傍晚的海面就会传来一声长笛。</p><p>《海湾日报》会把你建成的小镇印上号外，记下通航日期、人口和财政结余。</p><p>航线恢复以后，留在海湾继续建设。下一条街，由你决定它通向哪里。</p>',
    heading(6, '操作指南', '市长的随身便笺') +
      row('pan', '移动地图', '选择「平移」后拖动，或按住鼠标右键拖动。手机上可横滑工具栏。') +
      row('inspect', '检查地块', '点建筑查看断路、缺电的原因。修码头和点亮灯塔也在这里办理。') +
      row('budget', '资金告急', '余额不足 ¥900 时，从「市政」菜单申请周转金。每月可领一次。') +
      row('save', '保存与返回', '最小化会暂停游戏。退出前请保存，再次打开后在「游戏」菜单里读取存档。'),
  ];
  const spread = $('spread'),
    prev = $('prev'),
    next = $('next');
  let current = 0,
    step = 0;
  const draw = () => {
    if (!container.clientWidth) return;
    step = container.clientWidth < 685 ? 1 : 2;
    current -= current % step;
    spread.classList.toggle('single', step === 1);
    spread.innerHTML = pages
      .slice(current, current + step)
      .map(
        (html, i) =>
          '<article class="leaf ' +
          (i + current === 0 ? 'front' : '') +
          '" aria-label="第 ' +
          (current + i + 1) +
          ' 页">' +
          html +
          '</article>'
      )
      .join('');
    $('folio').textContent = current + 1 + (step === 2 ? '–' + (current + 2) : '') + ' / 6';
    prev.disabled = current === 0;
    next.disabled = current + step >= 6;
    container.querySelector('.binding').scrollTop = 0;
  };
  function turn(delta) {
    const page = current + delta * step;
    if (page < 0 || page >= pages.length) return;
    const source = document.activeElement;
    current = page;
    draw();
    if (source.disabled) (delta === 1 ? prev : next).focus({ preventScroll: true });
  }
  prev.onclick = () => turn(-1);
  next.onclick = () => turn(1);
  $('launch').onclick = () => desk.open('city');
  container.parentElement.addEventListener('keydown', (e) => {
    if (
      e.defaultPrevented ||
      e.isComposing ||
      e.keyCode === 229 ||
      e.shiftKey ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.target.matches('.rui-resize')
    )
      return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      turn(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  const observer = new ResizeObserver(() => {
    if ((container.clientWidth < 685 ? 1 : 2) !== step) draw();
  });
  observer.observe(container);
  draw();
  return {
    destroy() {
      observer.disconnect();
    },
  };
}
