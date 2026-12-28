'use strict';
const $ = (id) => document.getElementById(id);
const map = $('map'),
  view = $('view'),
  ctx = map.getContext('2d');
let s = fresh(),
  m = survey(s),
  tool = 'inspect',
  zoom = 1,
  camX = 0,
  camY = 0,
  scale = 2,
  time = 0,
  fx = 0;
let hover = null,
  drag = null,
  keysStart = null,
  labels = true,
  grid = true,
  dirty = true,
  frameDirty = true;
let scene = surface(W * 2, H * 2),
  live = [],
  tripTime = 4.5;
const screen = (x, y) => [
  round((x - camX) * scale + map.width / 2),
  round((y - camY) * scale + map.height / 2),
];
function world(x, y) {
  return [(x - map.width / 2) / scale + camX, (y - map.height / 2) / scale + camY];
}
function position() {
  const w = map.width,
    h = map.height;
  scale = Math.max(w / (2 * W), h / (2 * H), Math.min(w / 654, h / 353) * zoom);
  const dx = Math.max(0, W - w / (2 * scale)),
    dy = Math.max(0, H - h / (2 * scale));
  camX = Math.max(-dx, Math.min(dx, camX));
  camY = Math.max(-dy, Math.min(dy, camY));
  const points = [
    ['松湾渔村', -4, -73],
    ['旧码头', -227, 69],
    ['北岬灯塔', 216, -162],
  ];
  $('marks').innerHTML = labels
    ? points
        .map(([text, x, y]) => {
          const [a, b] = screen(x, y);
          if (a < 22 || a > map.width - 22 || b < -5) return '';
          return (
            '<span style="left:' +
            Math.max(34, Math.min(map.width - 34, a)) +
            'px;top:' +
            Math.max(20, b) +
            'px">' +
            text +
            '</span>'
          );
        })
        .join('')
    : '';
  frameDirty = true;
}
function resetCamera() {
  if (map.width / map.height < 1.07) {
    zoom = Math.max(
      1,
      map.width / 630 < map.height / 400 ? (Math.min(map.height / 395, map.width / 332) * 630) / map.width : 1
    );
    camX = -96;
    camY = 45;
    if (map.height < 470) {
      zoom = Math.min(zoom, ((map.height / 445) * 654) / map.width);
      camY = -12;
    }
  } else {
    zoom = 1;
    camX = 0;
    camY = map.height < 350 ? -15 : -8;
  }
  position();
}
function resize() {
  if (!view.clientWidth) return;
  map.width = view.clientWidth;
  map.height = view.clientHeight;
  ctx.imageSmoothingEnabled = false;
  resetCamera();
}
function locate(k) {
  [camX, camY] = center(k);
  camY -= 15;
  zoom = Math.max(zoom, 1.22);
  position();
}
function newZoom(f, x = map.width / 2, y = map.height / 2) {
  const [a, b] = world(x, y);
  zoom = Math.min(6, Math.max(0.65, zoom * f));
  position();
  const [u, v] = world(x, y);
  camX += a - u;
  camY += b - v;
  position();
}
function buildScene() {
  dirty = false;
  frameDirty = true;
  g = scene;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(ground.canvas, 0, 0);
  g.translate(W, H);
  const objects = [];
  live = [];
  if (grid)
    for (let i = -27; i <= 27; i++)
      for (let j = -27; j <= 27; j++) {
        const k = site(i, j);
        if (!land(k)) continue;
        const [x, y] = center(k);
        line(x - 24, y, x, y - 12, '#426c342b');
        line(x, y - 12, x + 24, y, '#426c342b');
      }
  for (const [k, v] of Object.entries(s.tiles)) if (v === 'road') paving(k, s.tiles);
  for (const [k, list] of trees)
    if (!s.tiles[k]) for (const [x, y, h, r] of list) objects.push([y, () => tree(x, y, h, r)]);
  for (const [k, v] of Object.entries(s.tiles)) {
    const [x, y] = center(k);
    if (v === 'road') {
      if (!m.dock && (k === '0,1' || k === '0,7'))
        barrier(x + (k === '0,1' ? -8 : 8), y + (k === '0,1' ? 4 : -4));
      continue;
    }
    if (v === 'home') {
      const idx = Object.keys(original).indexOf(k);
      objects.push([
        y,
        () => {
          if (idx >= 0) fence(x - 22, y + 1, 2, 1);
          cottage(x, y, idx < 0 ? floor(hash(...xy(k)) * 4) : idx);
        },
      ]);
    }
    if (v === 'park') objects.push([y, () => pinePark(x, y)]);
    if (v === 'market') objects.push([y, () => market(x, y)]);
    if (v === 'port') objects.push([y, () => pier(x, y, s.repaired, time)]);
    if (v === 'beacon') objects.push([y, () => lighthouse(x, y, m.lit, time)]);
    if (v === 'wind') live.push([x, y]);
  }
  for (const k of ['0,-3', '0,0', '0,7']) {
    const [x, y] = center(k);
    objects.push([y - 6, () => streetLamp(x - 9, y - 5)]);
  }
  objects.sort((a, b) => a[0] - b[0]).forEach(([_, draw]) => draw());
  for (const [k, v] of Object.entries(s.tiles)) {
    const [x, y] = center(k);
    if (['home', 'market', 'wind', 'park'].includes(v)) {
      if (!m.attached(k)) {
        box(x - 4, y - 6, 9, 9, ink);
        box(x - 3, y - 5, 7, 7, '#da3827');
        box(x - 2, y - 2, 5, 1, 'white');
      } else if ((v === 'home' || v === 'market') && !m.powered.has(k)) {
        box(x - 4, y - 7, 10, 11, ink);
        poly(
          [x, y - 6, x + 3, y - 6, x, y - 2, x + 3, y - 2, x - 2, y + 3, x, y - 1, x - 3, y - 1],
          '#ffed37'
        );
      }
    }
  }
  tripTime = Math.min(10, Math.max(3, m.route.length * 0.48));
}
function drawPath(p) {
  for (const k of p.path) {
    const [x, y] = center(k),
      c = p.error ? '#ff4d27' : '#fff899';
    diamond(x, y, 24, 12, p.error ? '#ff412f82' : tool === 'road' ? '#006fe68c' : '#fffdba55');
    line(x - 24, y, x, y - 12, c);
    line(x, y - 12, x + 24, y, c);
    line(x - 24, y, x, y + 12, c);
    line(x, y + 12, x + 24, y, c);
  }
  if (!p.error) {
    const [x, y] = center(p.path.at(-1));
    g.globalAlpha = 0.64;
    if (tool === 'home') cottage(x, y, 0);
    if (tool === 'market') market(x, y);
    if (tool === 'wind') turbine(x, y, time);
    if (tool === 'park') pinePark(x, y);
    g.globalAlpha = 1;
  }
}
function render(target = ctx) {
  if (dirty) buildScene();
  frameDirty = false;
  const { width, height } = target.canvas,
    film = s.won && !s.arrived;
  let [ox, oy] = screen(0, 0),
    ratio = scale;
  if (film) {
    const portrait = width / height < 1.35;
    ratio = portrait
      ? Math.max(width / 480, height / 602)
      : Math.max(width / 1060, Math.min(width / 660, height / 390));
    const pan = portrait ? 155 - 345 * Math.min(1, Math.max(0, (fx - 1) / 5)) : -24;
    ox = round(width / 2 - pan * ratio);
    oy = round(height / 2 + 24 * ratio);
  }
  g = target;
  g.imageSmoothingEnabled = false;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(scene.canvas, ox - W * ratio, oy - H * ratio, W * 2 * ratio, H * 2 * ratio);
  g.setTransform(ratio, 0, 0, ratio, ox, oy);
  for (const [x, y, r, w] of waves) {
    if (
      x * ratio + ox < -10 ||
      x * ratio + ox > width + 10 ||
      y * ratio + oy < -10 ||
      y * ratio + oy > height + 10
    )
      continue;
    let a = Math.sin(r * 21 + time * 2 + x);
    if (a > 0.35) box(x + 2 * a, y, w * a, 1, a > 0.95 ? '#e1fff3' : '#a3fff4aa');
    if (a > 0.98 && w === 5) box(x + 4, y - 1, 1, 3, '#fffee6');
  }
  for (const [x, y, r] of surf) {
    const t = Math.sin(time * 2 + y * 0.2 + x * 0.04);
    if (t + r * 0.15 > 0) box(x + 2 * t, y + t * 2, 1 + r * 0.5, 1, '#ffffffbc');
  }
  villageLife(time);
  for (const [x, y] of live) turbine(x, y, time);
  for (const [x, y] of [
    [-307, 99],
    [-178, 163],
    [312, -62],
    [151, -155],
  ]) {
    oval(x, y, 4, 1, '#dbfff9');
    const h = y + round(Math.sin(time * 2 + x));
    box(x - 2, h - 6, 5, 6, '#c92d22');
    box(x - 2, h - 4, 5, 2, ivory);
    dot(x, h - 7, ink);
  }
  boat(-219, 145, 'fish', time);
  boat(294 + Math.cos(time * 0.09) * 9, -95, 'sail', time);
  boat(-317 + Math.cos(time * 0.08) * 12, 59, 'sail', time);
  if (m.dock && s.trip > 0) {
    let a = (m.route.length - 1) * Math.min(0.999, s.trip / tripTime),
      i = floor(a),
      r = a - i;
    const [x, y] = center(m.route[i]),
      [u, v] = center(m.route[i + 1]);
    truck(x + r * (u - x), y + r * (v - y), u < x ? 1 : -1);
  }
  if (film) evening(-oy / ratio, width / ratio);
  if (s.won) {
    const f = Math.min(1, fx / 8),
      x = -390 + f * 107,
      y = 151 - f * 14;
    if (f < 1)
      for (let i = 0; i < 34; i++) {
        const d = hash(i, round(time * 7)) * 54;
        box(x - 27 - d, y + 3 + (i % 2 ? 1 : -1) * d * 0.14, 3 + hash(1, i) * 6, 1, '#ffecb5aa');
      }
    boat(x, y, 'ferry', time);
  }
  if (m.lit) {
    const [bx, by] = center(beacon),
      x = bx - 4,
      y = by - 54,
      r = time * 1.15;
    poly(
      [
        x,
        y,
        x + 195 * Math.cos(r - 0.13),
        y + 100 * Math.sin(r - 0.13),
        x + 195 * Math.cos(r + 0.13),
        y + 100 * Math.sin(r + 0.13),
      ],
      '#fff79554'
    );
    const glow = g.createRadialGradient(x, y, 1, x, y, 25);
    glow.addColorStop(0, '#fffec4');
    glow.addColorStop(0.25, '#ffde55af');
    glow.addColorStop(1, '#ffe96100');
    g.fillStyle = glow;
    g.fillRect(x - 25, y - 25, 50, 50);
  }
  for (let i = 0; i < 9; i++) {
    const x = round(((time * (12 + (i % 3) * 3) + i * 207 + 334) % 900) - 450);
    const y = round(Math.sin(time * 0.36 + i) * 17 + [-80, 30, -128, 18, -57, 90, 38, 112, -25][i]);
    let h = round(Math.sin(i + time * 5) * 2);
    for (let a of [-1, 1]) {
      line(x, y + 1, x + a * 3, y + h - 1, ink);
      line(x + 3 * a, y + h - 1, x + 5 * a, y + h, ink);
      line(x, y, x + a * 3, y + h - 2, '#fff');
      line(x + a * 3, y + h - 2, x + a * 5, y + h - 1, '#fff');
    }
  }
  if (hover && tool !== 'pan' && !film) drawPath(plan());
}
// A low band of sunset sky moves into view above the headland on opening night.
function evening(top, span) {
  g.save();
  const fade = Math.min(1, fx / 2.4),
    horizon = -169;
  g.globalAlpha = fade;
  g.globalCompositeOperation = 'multiply';
  const shade = g.createLinearGradient(0, horizon, 0, 174);
  shade.addColorStop(0, '#ffa772');
  shade.addColorStop(0.65, '#c37e9d');
  shade.addColorStop(1, '#9069ae');
  g.fillStyle = shade;
  g.fillRect(-W, -H, 2 * W, 2 * H);
  g.globalCompositeOperation = 'source-over';
  const haze = g.createLinearGradient(0, horizon, 0, 155);
  haze.addColorStop(0, '#ff995bca');
  haze.addColorStop(0.32, '#ff844534');
  haze.addColorStop(1, '#63238632');
  g.fillStyle = haze;
  g.fillRect(-W, -H, 2 * W, 2 * H);
  const sky = g.createLinearGradient(0, top, 0, horizon);
  sky.addColorStop(0, '#584694');
  sky.addColorStop(0.3, '#c76392');
  sky.addColorStop(0.68, '#ff9261');
  sky.addColorStop(1, '#ffdf88');
  g.fillStyle = sky;
  g.fillRect(-W, top, 2 * W, horizon - top);
  const sunX = span < 500 ? 89 : 141;
  oval(sunX, -179, 13, 13, '#fff8a9');
  for (let i = 0; i < 48; i++) {
    const x = -415 + hash(i, 201) * 855,
      y = horizon - 3 - hash(i, 39) * (horizon - top - 4);
    box(x, y, 6 + hash(i, 63) * 54, 1 + (i % 2), i % 3 ? '#fc9987a6' : '#ffd483b8');
  }
  for (let x = -W; x < W; x += 2) {
    const h = round(noise(x, 14, 36) * 12 + noise(x, 45, 9) * 5);
    box(x, horizon - h, 2, h + 2, '#985a74');
    box(x, horizon - round(h * 0.52), 2, round(h * 0.52) + 4, '#6f526f');
  }
  for (let i = 0; i < 84; i++) {
    const x = sunX + round(Math.cos(time + hash(i, 0) * 70) * hash(i, 1) * 27),
      y = -164 + (i % 51);
    if (depth[off(x, y)] < -14) box(x, y, hash(i, 3) * 10 + 1, 1, '#ffdd8cbb');
  }
  for (const [k, v] of Object.entries(s.tiles))
    if (v === 'home' && m.powered.has(k)) {
      const [x, y] = center(k);
      box(x + 4, y - 5, 2, 3, '#ffdf47');
      box(x + 11, y - 9, 2, 3, '#fff197');
      box(x - 13, y - 9, 2, 3, '#ffc755');
    }
  g.restore();
}
