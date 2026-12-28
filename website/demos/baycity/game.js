'use strict';
const labelsUI = {
  ...names,
  wind: '风机',
  save: '保存',
  load: '读取存档',
  budget: '预算',
  graph: '人口',
  undo: '撤销',
  pause: '暂停',
  play: '正常',
  fast: '加速',
  mail: '市政电报',
  goals: '通航目标',
  sound: '声音',
  focus: '地图归位',
  grid: '地块网格',
  labels: '地名标注',
  help: '市长手册',
  brochure: '产品介绍',
  about: '关于游戏',
  new: '新建城市',
  exit: '退出游戏',
  in: '放大',
  out: '缩小',
  full: '切换全屏',
  news: '海湾日报',
  grant: '申请周转金',
  locatePort: '定位旧码头',
  locateLamp: '定位灯塔',
  locateHome: '定位渔村',
};
const shortcuts = {
  save: 'Ctrl+S',
  load: 'Ctrl+O',
  undo: 'Ctrl+Z',
  pause: '空格',
  road: 'R',
  inspect: 'I',
  pan: 'M',
  in: '+',
  out: '−',
  help: 'F1',
};
const menus = [
  ['游戏', 'G', ['new', 'save', 'load', 'pause', 'play', 'fast', 'exit']],
  ['建设', 'B', ['road', 'home', 'market', 'wind', 'park', 'erase', 'undo']],
  ['市政', 'C', ['mail', 'goals', 'budget', 'graph', 'grant', 'news']],
  ['视图', 'V', ['pan', 'inspect', 'in', 'out', 'focus', 'grid', 'labels', 'full']],
  ['帮助', 'H', ['help', 'brochure', 'sound', 'about']],
];
const tools = [
  'inspect',
  'pan',
  '|',
  'road',
  'home',
  'market',
  'wind',
  'park',
  'erase',
  '|',
  'undo',
  'save',
  '|',
  'budget',
  'graph',
];
const speeds = ['pause', 'play', 'fast'];
const tips = {
  inspect: '点击地块查看属性',
  pan: '拖动地图',
  road: '拖动铺路 · 松开确认',
  home: '临路建造 · 16 人',
  market: '临路建造 · 32 个岗位',
  wind: '临路建造 · 供电 10 单位',
  park: '沿路建设 · 加快迁入',
  erase: '点击拆除 · 返还一半造价',
};
const titleFor = (id) =>
  labelsUI[id] +
  (prices[id] ? ' ' + cash(prices[id]) : '') +
  (shortcuts[id] ? ' (' + shortcuts[id] + ')' : '');
$('menus').innerHTML = menus
  .map(
    ([name, key, list]) =>
      '<div class="rui-menu-group"><button>' +
      name +
      '<span>(<u>' +
      key +
      '</u>)</span></button><div class="rui-menu" hidden>' +
      list
        .map(
          (id) =>
            '<button data-command="' +
            id +
            '">' +
            (shortcuts[id] ? '<kbd>' + shortcuts[id] + '</kbd>' : '') +
            '<span>' +
            labelsUI[id] +
            '</span></button>'
        )
        .join('') +
      '</div></div>'
  )
  .join('');
const makeButton = (id, small = false) =>
  id === '|'
    ? '<i></i>'
    : '<button class="rui-btn" data-command="' +
      id +
      '" title="' +
      titleFor(id) +
      '" aria-label="' +
      labelsUI[id] +
      '">' +
      icon(id, small ? 20 : 30) +
      (small ? '' : '<span>' + labelsUI[id] + '</span>') +
      '</button>';
$('tools').innerHTML = tools.map((id) => makeButton(id)).join('');
$('speeds').innerHTML = speeds.map((id) => makeButton(id, true)).join('');

document.querySelector('#mail b').innerHTML = icon('mail');
document.querySelector('#goals b').innerHTML = icon('flag', 18);
document.querySelector('#zoom [data-do=focus]').innerHTML = icon('focus');
$('mayor').src = portrait();
const menuBar = BevelBay.createMenuBar($('menus'), { onCommand: command });
const toolBar = BevelBay.createToolbar($('tools'), { onCommand: command });
const speedBar = BevelBay.createToolbar($('speeds'), { onCommand: command });
const panel = $('panel'),
  confirmBox = $('confirm'),
  slot = 'BayCity98.save.v1';
let undo = null,
  exited = false,
  minimized = true,
  sound = true,
  audio = null,
  last = 0,
  lastDraw = 0,
  raf,
  toastTimer,
  previousSpeed = 1;
let newsImage = '',
  newsTimer = 0;
function unlock() {
  if (!sound || exited || minimized) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch {}
}
function ring(notes = [550], length = 0.09, type = 'triangle') {
  if (!audio || !sound || exited || minimized) return;
  notes.forEach((n, i) => {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      start = audio.currentTime + i * length * 0.8;
    osc.type = type;
    osc.frequency.value = n;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.065, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + length + 0.01);
  });
}
function silence() {
  if (audio) {
    audio.close().catch(() => {});
    audio = null;
  }
}
function toast(text) {
  $('notice').textContent = text;
  $('notice').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('notice').hidden = true), 3200);
}
function update() {
  const restoreFocus = document.activeElement?.closest('#status button,#checklist button')?.dataset.do;
  m = survey(s);
  dirty = true;
  if (!m.dock) {
    s.trip = 0;
    s.cooldown = 0;
  }
  for (const [id, el, label] of [
    ['foldMail', 'letter', '市政电报'],
    ['foldGoals', 'checklist', '通航目标'],
  ]) {
    const b = document.querySelector('[data-do="' + id + '"]'),
      folded = $(el).hidden;
    b.className = 'rui-btn cap ' + (folded ? 'max' : 'min');
    b.setAttribute('aria-label', (folded ? '展开' : '收起') + label);
  }
  if (!s.won && s.first && m.lit && m.dock && s.pop >= 100) {
    s.won = { date: dateName(s), pop: s.pop, funds: s.funds };
    fx = 0;
    undo = null;
    s.speed = 1;
    $('view').classList.add('cinema');
    $('notice').hidden = true;
    clearDrag();
    ring([220, 330, 440, 550], 0.38);
  }
  const gates = [
    [s.pop >= 100, 'pop', '人口', s.pop + ' / 100', 'graph'],
    [m.dock, 'ship', '码头', m.dock ? '已接通' : '未接通', 'locatePort'],
    [m.lit, 'lamp', '灯塔', m.lit ? '已通电' : '未通电', 'locateLamp'],
  ];
  $('count').textContent = gates.filter((a) => a[0]).length + ' / 3';
  $('checklist').innerHTML = gates
    .map(
      ([ok, id, label, val, action]) =>
        '<button data-do="' +
        action +
        '">' +
        icon(id) +
        label +
        '<strong class="' +
        (ok ? 'ok' : '') +
        '">' +
        (ok ? '✓ ' : '') +
        val +
        '</strong></button>'
    )
    .join('');
  const message = telegram(s, m);
  $('message').textContent = message;
  if (!s.first && !m.dock && map.width >= 840) {
    const parts = message.split('，');
    $('message').replaceChildren(parts[0] + '，', document.createElement('br'), parts[1]);
  }
  $('date').innerHTML = icon('calendar') + dateName(s);
  $('status').innerHTML =
    [
      ['cash', '资金', cash(s.funds), 'budget'],
      ['pop', '人口', s.pop + ' 人', 'graph'],
      ['job', '岗位', m.jobs, 'graph'],
      ['power', '用电', m.demand + ' / ' + m.supply, 'power'],
    ]
      .map(
        ([id, label, val, action]) =>
          '<button class="rui-status-cell ' +
          id +
          '" data-do="' +
          action +
          '" title="' +
          label +
          '">' +
          icon(id) +
          '<em style="font-style:normal">' +
          label +
          '</em><b class="' +
          (id === 'power' && m.supply < m.demand ? 'loss' : '') +
          '">' +
          val +
          '</b></button>'
      )
      .join('') +
    '<span class="rui-status-cell help"><span>' +
    names[tool] +
    '　' +
    tips[tool] +
    (prices[tool] ? ' · ' + cash(prices[tool]) : '') +
    '</span></span>' +
    '<button class="rui-status-cell dateShort" data-do="speed" title="切换速度">' +
    icon(s.speed === 0 ? 'pause' : s.speed === 1 ? 'play' : 'fast', 16) +
    '<b id="speedText"></b></button>' +
    '<button class="rui-status-cell" data-do="sound" aria-label="声音" title="声音">' +
    icon(sound ? 'sound' : 'mute') +
    '</button>';
  clockText();
  document.querySelectorAll('#tools button').forEach((b) => {
    let id = b.dataset.command;
    if (tips[id]) b.setAttribute('aria-pressed', String(id === tool));
    if (id === 'undo') b.disabled = !undo;
  });
  document
    .querySelectorAll('#speeds button')
    .forEach((b, i) => b.setAttribute('aria-pressed', String([0, 1, 4][i] === s.speed)));
  for (const [id, val] of Object.entries({
    grid,
    labels,
    sound,
    mail: !$('mail').hidden,
    goals: !$('goals').hidden,
  })) {
    const el = document.querySelector('#menus [data-command="' + id + '"] span');
    el.textContent = (val ? '✓ ' : '') + labelsUI[id];
  }
  for (const [id, off] of [
    ['undo', !undo],
    ['news', !s.arrived],
  ]) {
    document.querySelector('#menus [data-command="' + id + '"]').setAttribute('aria-disabled', String(off));
  }
  map.style.cursor = tool === 'pan' ? 'grab' : tool === 'inspect' ? 'default' : 'crosshair';
  menuBar.refresh();
  toolBar.refresh();
  speedBar.refresh();
  if (restoreFocus)
    document.querySelector('[data-do="' + restoreFocus + '"]')?.focus({ preventScroll: true });
}
function clockText() {
  if (!$('speedText')) return;
  $('date').lastChild.textContent = dateName(s);
  $('speedText').textContent = window.matchMedia('(pointer:coarse),(max-width:480px)').matches
    ? ((1998 + floor((6 + s.month) / 12)) % 100) + '/' + (((s.month + 6) % 12) + 1) + '/' + (floor(s.day) + 1)
    : s.speed
      ? s.speed + '×'
      : '暂停';
}
function choose(id) {
  clearDrag();
  tool = id;
  update();
  ring([420], 0.06);
  if (matchMedia('(pointer:coarse),(max-width:840px)').matches)
    toast(names[id] + ' · ' + tips[id] + (prices[id] ? ' · ' + cash(prices[id]) : ''));
}
function plan() {
  const path = tool === 'road' ? roadLine(drag?.start || keysStart || hover, hover, s.tiles, land) : [hover];
  let error = '',
    value = 0;
  if (tool === 'inspect' || tool === 'pan') return { path, value, error };
  for (let k of path) {
    let v = s.tiles[k];
    if (tool === 'erase') {
      if (!v) error = '这里没有建筑';
      else if (original[k]) error = '渔村原有设施受保护';
      else value = -prices[v] / 2;
    } else if (v === 'road' && tool === 'road') continue;
    else if (v) error = '地块已占用';
    else if (!land(k)) error = '请在内陆建设';
    else value += prices[tool];
  }
  if (value > s.funds) error = '资金不足，还差 ' + cash(value - s.funds);
  return { path, error, value };
}
function transact(label, value, action) {
  undo = { tiles: { ...s.tiles }, lamp: s.lamp, repaired: s.repaired, label, value };
  ledger(s, label, -value);
  action();
  update();
  ring([330, 492]);
}
function commit() {
  if (!hover) return;
  const v = s.tiles[hover];
  if (
    tool === 'inspect' ||
    (v === 'port' && tool === 'road' && drag?.start === '0,8') ||
    (v && tool !== 'erase' && !(tool === 'road' && (v === 'road' || drag?.start !== hover)))
  ) {
    inspect(hover);
    return;
  }
  const { path, error, value } = plan();
  if (error) {
    if (value > s.funds) shortfall(value);
    else toast(error);
    ring([190]);
    return;
  }
  if (tool === 'road' && !value) {
    toast('沿路端拖到空地，松开铺路');
    return;
  }
  const wasConnected = m.dock;
  const label =
    tool === 'erase' ? '拆除' + names[v] : '修建' + names[tool] + (tool === 'road' ? ' × ' + value / 50 : '');
  transact(label, value, () => {
    for (let k of path)
      if (tool === 'erase') delete s.tiles[k];
      else s.tiles[k] = tool;
  });
  if (!wasConnected && m.dock) {
    s.trip = 0.001;
    $('mail').hidden = false;
    $('letter').hidden = false;
    toast(s.speed ? '道路已接通，鱼货正在运往码头。' : '道路已接通，恢复时间即可发车。');
  } else if (wasConnected && !m.dock) toast('道路中断，码头已停运。');
  else if (['wind', 'park', 'market', 'home'].includes(tool) && !m.attached(hover))
    toast('未接通村口，请在相邻地块铺路。');
  else if (m.supply < m.demand) toast('电力不足，检查地块或沿路建造风机。');
  else toast(label + '　' + (value < 0 ? '+' : '−') + cash(Math.abs(value)));
}
function revert() {
  if (!undo) return;
  if (-undo.value > s.funds) return shortfall(-undo.value);
  const { label, value, tiles, repaired, lamp } = undo;
  Object.assign(s, { tiles, repaired, lamp });
  ledger(s, '撤销 · ' + label, value);
  undo = null;
  update();
  toast('已撤销' + label);
  ring([390, 290]);
}
function tick(dt) {
  if (s.won && !s.arrived) {
    if (!s.speed) return;
    fx += dt * (s.speed === 4 ? 2 : 1);
    time += dt;
    if (fx > 6 && newsTimer === 0) {
      newsTimer = 1;
      ring([175, 220, 175], 0.65, 'sine');
    }
    if (fx >= 8.6) {
      const photo = surface(1320, 780);
      render(photo);
      newsImage = photo.canvas.toDataURL();
      s.arrived = true;
      newsTimer = 0;
      $('view').classList.remove('cinema');
      resetCamera();
      update();
      paper();
    }
    return;
  }
  if (!s.speed) return;
  time += dt;
  s.day += dt * s.speed;
  if (m.dock) {
    s.cooldown -= dt * s.speed;
    if (s.cooldown <= 0) s.trip += dt * (s.first ? Math.sqrt(s.speed) : 1);
    if (s.trip >= tripTime) {
      s.trip = 0;
      s.cooldown = 11;
      if (!s.first) {
        s.first = true;
        ledger(s, '首批鱼货', 650);
        toast('首批鱼货出港　+¥650');
        ring([523, 659, 784, 1047], 0.15);
        $('mail').hidden = false;
        $('letter').hidden = false;
        update();
      }
    }
  }
  if (s.day >= monthDays(s.month)) {
    settle(s, m);
    update();
    if (!s.won || s.arrived)
      toast(
        s.ledger[0].detail
          ? '月末结算　' + (s.ledger[0].value >= 0 ? '+' : '') + cash(s.ledger[0].value)
          : '赤字已由应急周转金补齐'
      );
  } else if (floor(s.day) !== floor(s.day - dt * s.speed)) clockText();
}
function loop(now) {
  if (exited || minimized) return;
  const dt = last ? Math.min(0.2, (now - last) / 1000) : 0;
  last = now;
  const running = !window.bayDisk?.paused && $('game').closest('.is-active') && !document.hidden && !panel.open && !confirmBox.open;
  if (running) tick(dt);
  if ((dirty || frameDirty || (running && (s.speed || (s.won && !s.arrived)))) && now - lastDraw > 33) {
    render();
    lastDraw = now;
  }
  raf = requestAnimationFrame(loop);
}
function dialog(title, html, actions = [], symbol = 'ship', news = false) {
  clearDrag();
  $('notice').hidden = true;
  panel.classList.toggle('news', news);
  $('panelTitle').innerHTML = icon(symbol) + title;
  $('content').innerHTML = html;
  $('buttons').innerHTML = actions
    .concat([['close', news ? '继续建设' : '关闭']])
    .map(([id, label]) => '<button class="rui-btn" data-do="' + id + '">' + label + '</button>')
    .join('');
  if (!panel.open) panel.showModal();
  $('content').scrollTop = 0;
  $('buttons').lastElementChild.focus({ preventScroll: true });
}
async function confirmAction(title, note) {
  $('confirmTitle').textContent = title;
  $('note').textContent = note;
  return BevelBay.confirmAction(confirmBox, { trigger: document.activeElement, fallback: map });
}
const well = (html) => '<div class="rui-well">' + html + '</div>';
function table(rows, money = false) {
  return (
    '<table>' +
    rows
      .map(
        ([a, b]) =>
          '<tr><td>' +
          a +
          '</td><td class="' +
          (money ? (b < 0 ? 'loss' : b > 0 ? 'gain' : '') : '') +
          '">' +
          (money ? (b > 0 ? '+' : '') + cash(b) : b) +
          '</td></tr>'
      )
      .join('') +
    '</table>'
  );
}
function helpMoney() {
  return s.funds < 900
    ? '余额低于 ¥900 时，每月可领一次 ¥900 周转金。' +
        (s.grant === s.month ? '本月已领，请等下月或拆除自建项目回收资金。' : '')
    : '拆除自建项目能收回一半造价。余额低于 ¥900 时可申请周转金。';
}
function shortfall(cost) {
  dialog(
    '资金不足',
    well(
      table([
        ['本次需要', cash(cost)],
        ['财政结余', cash(s.funds)],
        ['仍差', cash(cost - s.funds)],
      ])
    ) +
      '<p>' +
      helpMoney() +
      '</p>',
    [
      ['grant', '申请周转金'],
      ['budget', '查看预算'],
    ],
    'cash'
  );
}
function budget() {
  const rows = s.ledger
    .map((r) => {
      const line = r.date + '　' + r.label + '　' + (r.value > 0 ? '+' : '') + cash(r.value);
      const end = '<small>结余 ' + cash(r.balance) + '</small>';
      return r.detail
        ? '<details><summary>' + line + '　' + end + '</summary>' + table(r.detail, true) + '</details>'
        : '<div>' + line + '　' + end + '</div>';
    })
    .join('');
  dialog(
    '市政预算 · ' + monthName(s.month),
    well(
      table([
        ['财政结余', cash(s.funds)],
        ['预计月结', cash(m.net)],
      ])
    ) +
      '<h3>本月收支预估</h3>' +
      well(table(m.breakdown, true)) +
      '<h3>财政流水 · 点击月结展开</h3>' +
      well(
        rows +
          '<div>' +
          (s.ledger.length >= 600 ? '仅保留最近 600 笔' : '1998年7月1日　建市拨款　¥8,000') +
          '</div>'
      ) +
      '<p>' +
      helpMoney() +
      ' 月末赤字由应急周转金补齐。</p>',
    [['grant', '申请周转金']],
    'budget'
  );
}
function graph() {
  const reason =
    m.target > s.pop
      ? '每月最多迁入 ' + m.growth + ' 人。'
      : m.capacity <= m.jobs
        ? '沿路增建住宅，检查供电。'
        : '沿路建鱼市或修复码头可增加岗位。';
  dialog(
    '人口曲线',
    well(
      '<canvas id="trend" width="360" height="128" role="img" aria-label="历月人口 ' +
        s.history.join('、') +
        '"></canvas>'
    ) +
      '<p>最近 ' +
      s.history.length +
      ' 个月 · 当前 ' +
      s.pop +
      ' 人</p>' +
      well(
        table([
          ['通电住房容量', m.capacity + ' 人'],
          ['就业岗位', m.jobs + ' 个'],
          ['通电鱼市', m.shops + ' 家'],
          ['当前可容纳', m.target + ' 人'],
        ])
      ) +
      '<p>' +
      reason +
      ' 每座联网公园可多吸引 4 人，月迁入上限增加 4 人。</p>',
    [
      ['home', '建设住宅'],
      ['market', '开设鱼市'],
    ],
    'graph'
  );
  const c = $('trend').getContext('2d'),
    hist = s.history,
    max = Math.max(100, Math.ceil(Math.max(...hist) / 20) * 20);
  c.fillStyle = '#0c3036';
  c.fillRect(0, 0, 360, 128);
  c.font = '12px Arial';
  c.fillStyle = '#abcfbe';
  for (let i = 0; i <= 4; i++) {
    const y = 107 - i * 24;
    c.fillText(round((max * i) / 4), 4, y + 4);
    c.fillRect(34, y, 320, 1);
  }
  c.fillText(monthName(s.month - hist.length + 1), 35, 123);
  if (hist.length > 1) c.fillText(monthName(s.month), 275, 123);
  c.strokeStyle = '#f7e55a';
  c.lineWidth = 2;
  c.beginPath();
  hist.forEach((v, i) => {
    let x = 36 + (i * 313) / Math.max(1, hist.length - 1),
      y = 107 - (v / max) * 96;
    c.lineTo(x, y);
    c.fillStyle = '#fff392';
    c.fillRect(x - 2, y - 2, 5, 5);
  });
  c.stroke();
}
function inspect(k) {
  const v = s.tiles[k] || (land(k) ? (trees.has(k) ? 'tree' : 'grass') : 'water');
  const road = v === 'road' ? m.roads.has(k) : m.attached(k);
  const rows = [['地块坐标', k]],
    actions = [];
  let msg = '';
  if (v === 'port') {
    rows.push(
      ['货运道路', m.dock ? '已连接' : '中断'],
      ['栈桥', s.repaired ? '已修复' : '待修复'],
      ['月货运收入', cash(s.first && m.dock ? (s.repaired ? 240 : 100) : 0)]
    );
    msg = !m.dock
      ? '道路中断。沿土路补齐两处路障之间的道路，接回松湾渔村。'
      : !s.first
        ? '货车尚未卸货，请恢复时间并等待首批鱼货到账。'
        : '鱼货出港正常。';
    if (!s.repaired) {
      msg += ' 修复栈桥后，港口岗位增至 32 个，月收入增至 ¥240。';
      actions.push(['repair', '修复码头 ¥600']);
    }
    if (!m.dock) actions.push(['road', '铺路']);
  } else if (v === 'beacon') {
    rows.push(
      ['电网', s.lamp ? '已接入' : '待接入'],
      ['灯塔', m.lit ? '已点亮' : '未通电'],
      ['全市用电 / 供电', m.demand + ' / ' + m.supply]
    );
    msg = m.lit ? '灯塔正在为海上船只指引方向。' : '灯塔经地下电缆供电，需 1 单位余电。';
    if (!s.lamp) actions.push(['light', '接电点灯 ¥250']);
    if (!m.lit && m.demand >= m.supply) {
      msg += ' 电力不足，请在已连通村口的路旁建风机。';
      actions.push(['wind', '建设风机']);
    }
  } else if (s.tiles[k]) {
    rows.push(['村口路网', road ? '已接通' : '未接通']);
    if (['market', 'home'].includes(v))
      rows.push(['供电', !road ? '未接入' : m.powered.has(k) ? '正常' : '缺电']);
    msg = {
      home: '每栋通电住宅可容纳 16 人。',
      market: '营业时提供 32 个岗位和每月 ¥160 摊租。',
      wind: '接通主路后为全市提供 10 单位电力。',
      park: '居民可以在这里野餐，每月多吸引 4 人。',
      road: k === core ? '村口广场是全市路网的起点。' : '每格道路每月维护费 ¥2。',
    }[v];
    if (!road) {
      msg =
        '道路中断。将' + (v === 'road' ? '此路段' : '地块任一侧的道路') + '连回松湾渔村主街，斜角不相通。';
      actions.push(['road', '铺路']);
    } else if (['home', 'market'].includes(v) && !m.powered.has(k)) {
      msg = '缺电，当前用电 ' + m.demand + '，供电 ' + m.supply + '。沿已连通道路建造风机即可恢复。';
      actions.push(['wind', '建设风机']);
    }
    if (!original[k]) actions.push(['erase', '拆除工具']);
  } else {
    msg =
      v === 'water'
        ? '海岸与浅滩不能建设。'
        : '可自由规划，建筑需与村口路网相邻。' + (v === 'tree' ? '施工会自动清理松树。' : '');
    if (v !== 'water') actions.push(['road', '铺路'], ['home', '建住宅']);
  }
  if (s.funds < 900) {
    msg += ' ' + helpMoney();
    actions.push(['grant', '申请周转金']);
  }
  dialog(
    '地块属性 · ' + names[v],
    well(table(rows)) + '<p>' + msg + '</p>',
    actions,
    { port: 'ship', beacon: 'lamp', tree: 'park', water: 'ship', grass: 'inspect' }[v] || v
  );
}
function paper() {
  const w = s.won;
  if (!w || !s.arrived) return;
  dialog(
    '海湾日报 · 通航号外',
    '<h2>海湾日报<b>号外</b><small>' +
      w.date +
      '</small></h2><h1>汽笛重响，首班渡轮驶入海湾</h1><img alt="通航当天的海湾市" src="' +
      newsImage +
      '"><p>傍晚，北岬灯塔的光束扫过松湾。守候在旧码头的渔民挥动草帽，迎接停航多年来第一批乘船到访的旅客。</p>' +
      well(
        table([
          ['通航日期', w.date],
          ['常住人口', w.pop + ' 人'],
          ['财政结余', cash(w.funds)],
        ])
      ),
    [],
    'ship',
    true
  );
}
function storeCity() {
  try {
    const str = JSON.stringify({ s, newsImage });
    if (window.bayDisk) return window.bayDisk.save(str);
    localStorage.setItem(slot, str);
    if (localStorage.getItem(slot) !== str) throw Error();
    toast('海湾市已保存 · ' + dateName(s));
    ring([523, 784]);
  } catch {
    dialog('未能保存', '请允许浏览器使用本地存储，并检查可用空间。当前城市仍在运行。');
  }
}
function restore(data) {
  $('view').classList.remove('cinema');
  s = data.s;
  newsImage = data.newsImage || '';
  fx = s.arrived ? 9 : 0;
  newsTimer = 0;
  undo = null;
  $('goals').hidden = $('mail').hidden = $('letter').hidden = false;
  $('checklist').hidden = matchMedia('(max-width:680px)').matches;
  resetCamera();
  choose('inspect');
  update();
}
function gameVisibility(visible, reason) {
  if (!visible) {
    clearDrag();
    cancelAnimationFrame(raf);
    silence();
    clearTimeout(toastTimer);
    $('notice').hidden = true;
    exited = reason === 'close';
    minimized = true;
    return;
  }
  const restart = exited;
  exited = minimized = false;
  if (map.width !== view.clientWidth || map.height !== view.clientHeight) resize();
  if (restart) restore({ s: fresh() });
  else update();
  last = 0;
  raf = requestAnimationFrame(loop);
}
async function command(id) {
  if (exited || minimized || confirmBox.open) return;
  if (s.won && !s.arrived && !['exit', 'min', 'sound', 'pause', 'play', 'fast', 'speed'].includes(id)) {
    toast('渡轮正在进港。');
    return;
  }
  if (panel.open) panel.close();
  if (tips[id]) return choose(id);
  switch (id) {
    case 'pause':
    case 'play':
    case 'fast':
    case 'speed':
      if (s.speed) previousSpeed = s.speed;
      s.speed =
        id === 'pause'
          ? 0
          : id === 'play'
            ? 1
            : id === 'fast'
              ? 4
              : s.speed === 0
                ? 1
                : s.speed === 1
                  ? 4
                  : 0;
      update();
      ring([s.speed ? 522 : 262]);
      break;
    case 'sound':
      sound = !sound;
      syncSpeaker();
      if (sound) {
        unlock();
        ring();
      } else silence();
      update();
      break;
    case 'undo':
      revert();
      break;
    case 'new':
      if (await confirmAction('新建城市', '放弃未保存的进度，从 1998 年夏天开始？已有存档会保留。'))
        restore({ s: fresh() });
      break;
    case 'save':
      storeCity();
      break;
    case 'load': {
      let data;
      try {
        const raw = window.bayDisk ? window.bayDisk.city : localStorage.getItem(slot);
        if (!raw) {
          toast('尚无存档，请先保存城市。');
          break;
        }
        data = JSON.parse(raw);
        if (data.s.version !== 1 || !data.s.tiles || !data.s.history || !data.s.ledger) throw Error();
      } catch {
        dialog('无法读档', '存档不可用，请检查浏览器本地存储。');
        break;
      }
      if (
        await confirmAction(
          '读取存档',
          '读取 ' + dateName(data.s) + ' 的海湾市（' + data.s.pop + ' 人）？未保存的进度将被替换。'
        )
      ) {
        restore(data);
        toast('已读取海湾市 · ' + dateName(s));
      }
      break;
    }
    case 'exit':
      if (await confirmAction('退出游戏', '退出后计时与声音将停止，未保存的城市进度将丢失。'))
        desk.close('city');
      break;
    case 'min':
      desk.minimize('city');
      break;
    case 'full':
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        toast('浏览器不支持全屏显示。');
      }
      break;
    case 'mail':
    case 'goals': {
      const el = $(id),
        body = $(id === 'mail' ? 'letter' : 'checklist');
      if ($('game').closest('.rui-window').clientHeight <= 493 && id === 'mail' && map.width >= 550) {
        el.hidden = !el.hidden && !body.hidden;
        body.hidden = false;
        update();
        break;
      }
      if ($('game').closest('.rui-window').clientHeight <= 493) {
        if (id === 'mail') dialog('市政电报', well(telegram(s, m)), [], 'mail');
        else
          dialog(
            '通航目标',
            well(
              table([
                ['人口', s.pop + ' / 100'],
                ['码头', m.dock ? '已接通' : '未接通'],
                ['灯塔', m.lit ? '已通电' : '未通电'],
              ])
            ),
            [
              ['locatePort', '旧码头'],
              ['locateLamp', '灯塔'],
            ],
            'flag'
          );
        break;
      }
      el.hidden = !el.hidden && !body.hidden;
      body.hidden = false;
      update();
      break;
    }
    case 'foldMail':
    case 'foldGoals': {
      const isMail = id === 'foldMail',
        el = $(isMail ? 'letter' : 'checklist');
      el.hidden = !el.hidden;
      update();
      break;
    }
    case 'in':
    case 'out':
      newZoom(id === 'in' ? 1.25 : 0.8);
      break;
    case 'focus':
      resetCamera();
      break;
    case 'grid':
      grid = !grid;
      update();
      break;
    case 'labels':
      labels = !labels;
      position();
      update();
      break;
    case 'budget':
      budget();
      break;
    case 'graph':
      graph();
      break;
    case 'news':
      paper();
      break;
    case 'power':
      dialog(
        '城市电网',
        well(
          table([
            ['用电', m.demand],
            ['供电', m.supply],
            ['老发电机', 4],
            ['联网风机', m.supply - 4],
          ])
        ) +
          '<p>住宅、鱼市和灯塔各耗电 1 单位，按此顺序供电。风机需建在连接村口的路旁，每座供电 10 单位。</p>',
        [['wind', '建设风机']],
        'power'
      );
      break;
    case 'locatePort':
      locate(port);
      inspect(port);
      break;
    case 'locateLamp':
      locate(beacon);
      inspect(beacon);
      break;
    case 'grant':
      if (s.funds >= 900 || s.grant === s.month)
        dialog('市政周转金', '当前结余 ' + cash(s.funds) + '。' + helpMoney(), [], 'cash');
      else {
        ledger(s, '市政周转金', 900);
        s.grant = s.month;
        update();
        toast('市政周转金到账　+¥900');
        ring([523, 784]);
      }
      break;
    case 'repair':
    case 'light': {
      const repair = id === 'repair',
        cost = repair ? 600 : 250;
      if (repair ? s.repaired : s.lamp) return;
      if (s.funds < cost) return shortfall(cost);
      transact(repair ? '修复码头' : '灯塔接电', cost, () => {
        if (repair) s.repaired = true;
        else s.lamp = true;
      });
      if (!s.won || s.arrived)
        toast(repair ? '栈桥修复完毕。' : m.lit ? '北岬灯塔已点亮。' : '电缆已接好，沿路建设风机即可点灯。');
      break;
    }
    case 'brochure':
      desk.open('book');
      break;
    case 'help':
      dialog(
        '市长手册',
        '<h3>从两处路障开始</h3><p>选「道路」，在土路两端之间拖动，松手前查看费用。沿路盖住宅、开鱼市，风机也需临路。点「检查」查看路网和电力。</p><p>选「平移」拖地图，或用鼠标右键拖动。滚轮或左下角按钮缩放。手机可横滑工具栏，点底栏日期切换速度。</p><p>R 铺路，M 平移，I 检查，空格暂停或恢复，Esc 取消。地图聚焦后可用方向键移动，回车操作。每秒一天，4 倍速可加快迁入。</p><p>通航需要 100 人、码头接通城区、灯塔通电。市政菜单可重开电报、查看目标和申领周转金。</p>',
        [],
        'mail'
      );
      break;
    case 'about':
      dialog(
        '关于 Bay City 98',
        '<p>海湾市 · 1998 年夏</p><p>原创像素城市经营游戏。界面采用 BevelBay 1.0.0 · Teal98。</p><p>© 2026 BevelBay contributors · MIT License</p>'
      );
      break;
  }
}
function clearDrag() {
  drag = null;
  hover = null;
  keysStart = null;
  frameDirty = true;
  $('hint').hidden = true;
}
function pointer(e) {
  const r = map.getBoundingClientRect(),
    x = e.clientX - r.left,
    y = e.clientY - r.top;
  const [u, v] = world(x, y);
  let k = tileAt(u, v);
  if (tool !== 'pan') {
    const [lx, ly] = center(beacon),
      [px, py] = center(port);
    if (Math.abs(u - lx) < 13 && v - ly >= -73 && v - ly <= 5) k = beacon;
    if (u >= px - 51 && u <= px + 6 && v >= py - 28 && v <= py + 29) k = port;
  }
  if (tool === 'inspect' || tool === 'erase') {
    let closest = -Infinity;
    for (const [key, type] of Object.entries(s.tiles)) {
      if (type === 'road') continue;
      const [a, b] = center(key),
        dx = u - a,
        dy = v - b;
      const hit =
        type === 'beacon'
          ? dx >= -16 && dx <= 13 && dy >= -73 && dy <= 4
          : type === 'port'
            ? dx >= -51 && dx <= 10 && dy >= -30 && dy <= 31
            : type === 'wind'
              ? Math.abs(dx) <= 7 && dy >= -44 && dy <= 4
              : Math.abs(dx) <= 15 && dy >= -31 + Math.abs(dx) * 0.5 && dy <= 6 - Math.abs(dx) * 0.35;
      if (hit && b > closest) {
        k = key;
        closest = b;
      }
    }
  }
  if (tool === 'road' && k === port && drag && drag.start !== '0,8') k = '0,8';
  return { x, y, k };
}
function preview(x, y) {
  frameDirty = true;
  const hint = $('hint');
  if (tool === 'inspect' || tool === 'pan' || !hover) {
    hint.hidden = true;
    return;
  }
  const { error, value } = plan();
  hint.textContent =
    error ||
    (tool === 'road'
      ? '铺路 ' + value / 50 + ' 格 · '
      : tool === 'erase'
        ? '拆除回收 +'
        : names[tool] + ' · ') + cash(Math.abs(value));
  hint.hidden = false;
  hint.style.left = Math.max(0, Math.min(map.width - hint.offsetWidth, x + 16)) + 'px';
  hint.style.top = Math.max(1, Math.min(map.height - hint.offsetHeight, y - 54)) + 'px';
}
map.oncontextmenu = (e) => e.preventDefault();
map.onpointerdown = (e) => {
  if (drag || (s.won && !s.arrived)) return;
  e.preventDefault();
  map.focus({ preventScroll: true });
  map.setPointerCapture(e.pointerId);
  const { x, y, k } = pointer(e);
  const pan = tool === 'pan' || e.button === 2 || e.button === 1;
  drag = { start: tool === 'road' && k === port ? '0,8' : k, x, y, cx: camX, cy: camY, pan, id: e.pointerId };
  keysStart = null;
  hover = pan ? null : k;
  preview(x, y);
};
map.onpointermove = (e) => {
  if ((drag && drag.id !== e.pointerId) || (s.won && !s.arrived)) return;
  const { x, y, k } = pointer(e);
  if (drag?.pan) {
    camX = drag.cx + (drag.x - x) / scale;
    camY = drag.cy + (drag.y - y) / scale;
    position();
    return;
  }
  hover = k;
  preview(x, y);
};
map.onpointerup = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const { x, y, k } = pointer(e);
  if (!drag.pan && x >= 0 && x < map.width && y >= 0 && y < map.height) {
    hover = k;
    commit();
  }
  clearDrag();
};
map.onpointercancel = clearDrag;
map.onpointerleave = () => {
  if (!drag) clearDrag();
};
map.onwheel = (e) => {
  e.preventDefault();
  if (!drag) newZoom(e.deltaY < 0 ? 1.13 : 1 / 1.13, e.offsetX, e.offsetY);
};
// Keep native menu and toolbar key handling separate from map shortcuts.
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key === 'Enter' && e.repeat) {
    e.preventDefault();
    return;
  }
  if (
    !e.target.closest('.rui-window[data-app="city"].is-active') ||
    exited ||
    minimized ||
    panel.open ||
    confirmBox.open ||
    (s.won && !s.arrived && e.key !== ' ') ||
    e.defaultPrevented ||
    document.querySelector('.rui-menu:not([hidden])')
  )
    return;
  const key = e.key.toLowerCase();
  if (e.altKey) {
    const index = menus.findIndex((a) => a[1].toLowerCase() === key);
    if (index >= 0) {
      e.preventDefault();
      document.querySelectorAll('.rui-menu-group>button')[index].click();
    }
    return;
  }
  if (e.target === map && (key.startsWith('arrow') || key === 'enter')) {
    e.preventDefault();
    hover ??= tileAt(camX, camY);
    if (key === 'enter') {
      if (tool === 'road' && !keysStart) keysStart = hover;
      else {
        commit();
        clearDrag();
        return;
      }
    } else {
      const d = { arrowup: 3, arrowdown: 2, arrowleft: 1, arrowright: 0 }[key];
      hover = neighbors(hover)[d];
    }
    const [x, y] = screen(...center(hover));
    if (x < 25 || y < 25 || x > map.width - 25 || y > map.height - 25) locate(hover);
    preview(...screen(...center(hover)));
    return;
  }
  if (key === ' ' && e.target.closest('button')) return;
  const id =
    e.ctrlKey || e.metaKey
      ? { s: 'save', o: 'load', z: 'undo' }[key]
      : {
          i: 'inspect',
          m: 'pan',
          r: 'road',
          ' ': 'pause',
          escape: 'inspect',
          '+': 'in',
          '=': 'in',
          '-': 'out',
          f1: 'help',
        }[key];
  if (id) {
    e.preventDefault();
    if (!e.repeat) {
      if (key === ' ' && !s.speed) command(previousSpeed === 4 ? 'fast' : 'play');
      else command(id);
    }
  }
});
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-do]');
  if (button) command(button.dataset.do);
});
$('game').addEventListener('pointerdown', unlock, true);
$('game').addEventListener('keydown', unlock, true);
document.addEventListener('visibilitychange', () => {
  last = 0;
  if (document.hidden) silence();
});
window.addEventListener('blur', clearDrag);
window.addEventListener('pagehide', (e) => {
  silence();
  if (!e.persisted) {
    cancelAnimationFrame(raf);
    menuBar.destroy();
    toolBar.destroy();
    speedBar.destroy();
  }
});
