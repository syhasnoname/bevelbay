'use strict';
// 地块坐标沿两条等距轴增加。地标占用的地块永久保留。
const site = (x, y) => x + ',' + y;
const xy = (k) => k.split(',').map(Number);
const project = (x, y) => [(x - y) * 24, (x + y) * 12];
const center = (k) => project(...xy(k));
const tileAt = (u, v) => site(Math.round(u / 48 + v / 24), Math.round(v / 24 - u / 48));
const neighbors = (k) => {
  const [x, y] = xy(k);
  return [site(x + 1, y), site(x - 1, y), site(x, y + 1), site(x, y - 1)];
};
const port = '0,9',
  beacon = '1,-8',
  core = '0,0';
const prices = { road: 50, home: 450, market: 800, wind: 900, park: 180, erase: 0, port: 600, beacon: 250 };
const names = {
  road: '道路',
  home: '住宅',
  market: '鱼市',
  wind: '风力发电机',
  park: '公园',
  erase: '拆除',
  port: '旧码头',
  beacon: '北岬灯塔',
  pan: '平移',
  inspect: '检查',
  grass: '草地',
  water: '海湾',
  tree: '松林',
};
const original = {
  '-1,-2': 'home',
  '-1,0': 'home',
  '1,-1': 'home',
  '1,1': 'home',
  [port]: 'port',
  [beacon]: 'beacon',
};
for (let i of [-3, -2, -1, 0, 1, 7, 8]) original[site(0, i)] = 'road';
function fresh() {
  return {
    version: 1,
    tiles: { ...original },
    funds: 8000,
    pop: 24,
    month: 0,
    day: 0,
    repaired: false,
    lamp: false,
    first: false,
    trip: 0,
    cooldown: 0,
    won: null,
    arrived: false,
    history: [24],
    ledger: [],
    grant: -1,
    speed: 1,
  };
}
function monthName(m) {
  return 1998 + Math.floor((m + 6) / 12) + '年' + (((m + 6) % 12) + 1) + '月';
}
const monthDays = (m) => new Date(1998, 7 + m, 0).getDate();
function dateName(s) {
  return monthName(s.month) + (1 + Math.floor(s.day)) + '日';
}
function cash(n) {
  return (n < 0 ? '−' : '') + '¥' + Math.abs(n).toLocaleString('en-US');
}
// A single municipal road network starts at the village square.
function survey(s) {
  const t = s.tiles,
    roads = new Map([[core, null]]);
  for (const k of roads.keys())
    for (const n of neighbors(k)) {
      if (t[n] === 'road' && !roads.has(n)) roads.set(n, k);
    }
  const attached = (k) => neighbors(k).some((n) => roads.has(n));
  const find = (type) => Object.keys(t).filter((k) => t[k] === type);
  const active = (type) => find(type).filter(attached);
  const homes = active('home'),
    markets = active('market'),
    parks = active('park'),
    wind = active('wind');
  const route = [];
  let end = neighbors(port).find((k) => roads.has(k));
  while (end) {
    route.unshift(end);
    end = roads.get(end);
  }
  if (route.length) route.push(port);
  const dock = !!route.length;
  // The old village generator serves four houses. Extra loads get power in order.
  const supply = 4 + wind.length * 10;
  const loads = [...homes, ...markets, ...(s.lamp ? [beacon] : [])];
  const powered = new Set(loads.slice(0, supply)),
    demand = loads.length;
  const lit = powered.has(beacon);
  const capacity = homes.filter((k) => powered.has(k)).length * 16;
  const shops = markets.filter((k) => powered.has(k)).length;
  const jobs = 24 + (dock ? (s.repaired ? 32 : 12) : 0) + shops * 32;
  const target = Math.min(capacity, jobs + parks.length * 4);
  const breakdown = [
    ['居民税', s.first ? s.pop * 2 : 0],
    ['鱼市摊租 × ' + shops, shops * 160],
    ['码头货运', dock && s.first ? (s.repaired ? 240 : 100) : 0],
    ['道路维护 × ' + find('road').length, -find('road').length * 2],
    ['住宅维护 × ' + find('home').length, -find('home').length * 6],
    ['鱼市维护 × ' + find('market').length, -find('market').length * 25],
    ['风机维护 × ' + find('wind').length, -find('wind').length * 30],
    ['公园维护 × ' + find('park').length, -find('park').length * 10],
    ['港务维护', -(s.repaired ? 30 : 0) - (s.lamp ? 10 : 0)],
  ];
  return {
    roads,
    attached,
    route,
    dock,
    capacity,
    jobs,
    shops,
    supply,
    demand,
    powered,
    lit,
    target,
    growth: 12 + parks.length * 4,
    breakdown,
    net: breakdown.reduce((sum, r) => sum + r[1], 0),
  };
}
function ledger(s, label, value, detail) {
  s.funds += value;
  s.ledger.unshift({ date: dateName(s), label, value, balance: s.funds, detail });
  if (s.ledger.length > 600) s.ledger.length = 600;
}
function settle(s, m) {
  s.day = monthDays(s.month) - 1;
  ledger(s, '月末结算', m.net, m.breakdown);
  if (s.funds < 0) ledger(s, '应急周转金', -s.funds);
  s.month++;
  s.day = 0;
  s.pop += Math.max(-8, Math.min(m.growth, m.target - s.pop));
  s.history.push(s.pop);
  if (s.history.length > 60) s.history.shift();
}
function telegram(s, m) {
  if (!m.dock)
    return s.first
      ? '港口断了路，沿村口的主街把货运线接回码头。'
      : '把渔村和旧码头之间的路修好，第一批鱼货就能出港了。';
  if (!s.first) return '鱼货已经装车，等小货车开到码头就能收到货款。';
  if (m.demand > m.supply) return '电力不够了，在通往村口的路旁建一座风机吧。';
  if (!s.repaired) return '鱼货出港了！点击旧码头，修好栈桥就能增加工作岗位。';
  if (m.supply === 4) return '老发电机只能供四户用电，在路旁建一座风机吧。';
  if (m.shops < 2 && m.jobs < 100) return '沿主路开两家鱼市，让更多人能在海湾找到工作。';
  if (m.capacity < 100) return '沿路增建住宅，每栋能住 16 人，月底就会有新邻居搬来。';
  if (!m.lit) return '点击北岬灯塔接通电源，为归航的渡轮指路。';
  if (!s.won) return '通航在望！居民每月搬入，修建公园能吸引更多人。';
  return '渡轮已复航！港口的未来，就交给市长自由规划了。';
}
// Choose the more direct of the two bends, preferring paved cells.
function roadLine(a, b, t, valid) {
  const [x, y] = xy(a),
    [u, v] = xy(b);
  function path(first) {
    let i = x,
      j = y,
      p = [a];
    while (i !== u || j !== v) {
      if (i !== u && (first || j === v)) i += Math.sign(u - i);
      else j += Math.sign(v - j);
      p.push(site(i, j));
    }
    return p;
  }
  const score = (p) => p.reduce((n, k) => n + (t[k] === 'road' ? 0 : !t[k] && valid(k) ? 1 : 1000), 0);
  const p = path(true),
    q = path(false);
  return score(p) <= score(q) ? p : q;
}
