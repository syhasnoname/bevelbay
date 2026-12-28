'use strict';
// Pixel drawing primitives. All scene coordinates are in the original pixel grid.
function surface(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d');
}
let g;
const round = Math.round,
  floor = Math.floor;
function box(x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(round(x), round(y), round(w), round(h));
}
function dot(x, y, c) {
  box(x, y, 1, 1, c);
}
function line(x, y, u, v, c, w = 1) {
  const n = Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y))) || 1;
  for (let i = 0; i <= n; i++) box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, w, w, c);
}
function poly(p, c) {
  let ys = p.filter((_, i) => i % 2);
  for (let y = floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    let a = [];
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      if (p[i + 1] > y !== p[j + 1] > y)
        a.push(round(p[i] + ((y - p[i + 1]) * (p[j] - p[i])) / (p[j + 1] - p[i + 1])));
    }
    a.sort((x, y) => x - y);
    for (let i = 0; i < a.length; i += 2) box(a[i], y, a[i + 1] - a[i] + 1, 1, c);
  }
}
function oval(x, y, w, h, c) {
  for (let i = -h; i <= h; i++) {
    let a = round(w * Math.sqrt(1 - (i * i) / (h + 0.3) ** 2));
    box(x - a, y + i, a * 2 + 1, 1, c);
  }
}
function diamond(x, y, w, h, c) {
  poly([x - w, y, x, y - h, x + w, y, x, y + h], c);
}
function rand(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function hash(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, n) {
  const a = floor(x / n),
    b = floor(y / n),
    u = x / n - a,
    v = y / n - b;
  return (
    (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) +
    (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v
  );
}
const W = 560,
  H = 346;
const coast = [
  [-530, -240],
  [-350, -220],
  [-230, -260],
  [10, -246],
  [69, -178],
  [89, -130],
  [125, -106],
  [174, -91],
  [229, -110],
  [260, -92],
  [255, -69],
  [206, -45],
  [157, -33],
  [147, -8],
  [174, 16],
  [232, 21],
  [308, 46],
  [385, 28],
  [491, 52],
  [530, 139],
  [390, 250],
  [164, 304],
  [55, 235],
  [42, 165],
  [3, 121],
  [-50, 103],
  [-109, 121],
  [-164, 107],
  [-201, 123],
  [-226, 103],
  [-221, 79],
  [-179, 45],
  [-150, 13],
  [-180, -13],
  [-264, -26],
  [-329, -67],
  [-411, -51],
  [-524, -95],
];
function distance(x, y) {
  let inside = false,
    dist = 1e6;
  for (let i = 0, j = coast.length - 1; i < coast.length; j = i++) {
    const [a, b] = coast[i],
      [c, d] = coast[j],
      dx = c - a,
      dy = d - b;
    if (b > y !== d > y && x < a + (dx * (y - b)) / dy) inside = !inside;
    let u = Math.min(1, Math.max(0, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)));
    dist = Math.min(dist, (x - a - u * dx) ** 2 + (y - b - u * dy) ** 2);
  }
  let edge = Math.sqrt(dist) * (inside ? 1 : -1);
  return (
    edge + (noise(x, y * 1.5, 28) - 0.5) * 23 + (noise(x, y * 1.5, 8) - 0.5) * 8 + (hash(x, y) - 0.5) * 1.7
  );
}
const ground = surface(W * 2, H * 2),
  depth = new Float32Array(4 * W * H),
  waves = [],
  surf = [],
  trees = new Map(),
  rocks = [];
const off = (x, y) => (round(y) + H) * W * 2 + round(x) + W;
const land = (k) => {
  const [x, y] = center(k);
  return Math.abs(x) < W - 28 && Math.abs(y) < H - 20 && depth[off(x, y)] >= 10;
};
function landscape() {
  g = ground;
  g.translate(W, H);
  const rnd = rand(456),
    image = g.createImageData(W * 2, H * 2),
    buffer = new Uint32Array(image.data.buffer);
  const colors = {};
  function color(n) {
    return colors[n] ?? (colors[n] = 0xff000000 | ((n & 255) << 16) | (n & 65280) | (n >> 16));
  }
  for (let y = -H; y < H; y++)
    for (let x = -W; x < W; x++) {
      const i = off(x, y),
        d = (depth[i] = distance(x, y));
      let c;
      const light = noise(x, y * 1.6, 46) * 0.62 + noise(x, y * 1.6, 11) * 0.23 + rnd() * 0.15;
      if (d > 0) {
        c = light < 0.32 ? 0x80bf51 : light < 0.47 ? 0x8ecc58 : light < 0.62 ? 0x99d45e : 0xa7db64;
        if (d < 2) c = 0xb7df65;
      } else {
        const cliff = 5 + floor(noise(x, y, 48) * 10);
        const wall = depth[i - cliff * W * 2] > 0;
        const t = light + noise(x * 2, y, 7) * 0.25;
        if (wall)
          c =
            depth[i - 2 * W * 2] > 0
              ? 0x538e40
              : t < 0.54
                ? 0x966342
                : t < 0.68
                  ? 0xb67b49
                  : t < 0.77
                    ? 0xd59b5b
                    : 0xe2b971;
        else {
          let s = d + light * 6;
          if (s > -10) c = s > -4 ? 0xffe398 : 0xffefb0;
          else if (s > -12) c = 0xfffcd5;
          else if (s > -16) c = 0x9df3db;
          else if (s > -23) c = 0x5fe4d3;
          else if (s > -34) c = 0x35d6d0;
          else if (s > -51) c = 0x22cacc;
          else if (s > -80) c = 0x19bdca;
          else if (s > -112) c = 0x18b4c9;
          else c = 0x13a9c6;
          if (s < -11 && s > -16 && rnd() < 0.085) surf.push([x, y, rnd() * 7]);
          if (s < -17 && rnd() < 0.009) waves.push([x, y, rnd() * 7, 1 + floor(rnd() * 5)]);
        }
      }
      buffer[i] = color(c);
    }
  g.putImageData(image, 0, 0);
  for (let i = 0; i < 51000; i++) {
    const x = floor(rnd() * W * 2 - W),
      y = floor(rnd() * H * 2 - H),
      d = depth[off(x, y)],
      r = rnd();
    if (d < -20) {
      box(x, y, r * 8 + 1, 1, rnd() < 0.5 ? '#a0fff834' : '#087fa922');
      if (r > 0.95) box(x + 5, y + 2, 4, 1, '#adfff852');
    } else if (d > 2) {
      box(x, y, 1 + r * 2, 1, rnd() < 0.5 ? '#d2ed753e' : '#60a64346');
      if (r < 0.12) {
        line(x, y, x - 1, y - 1, '#65aa43');
        dot(x + 1, y - 1, '#599f45');
        dot(x + 2, y - 2, '#cbee74');
        if (r < 0.018) {
          box(x, y - 2, 2, 1, '#fff8c2');
          dot(x + 3, y, '#ffe55e');
        }
      }
    }
  }
  // Roadworks and paired ruts mark the missing stretch.
  for (let i = 0; i < 1800; i++) {
    let a = rnd() * 138 + 29,
      b = rnd() * 12 - 6;
    box(-a, a / 2 + b, 2, 1, Math.abs(b) > 4 ? '#e7db8370' : rnd() > 0.5 ? '#d4bf70' : '#e5d68b');
  }
  for (let i = 0; i < 6; i++) {
    const a = 34 + i * 24;
    line(-a, a / 2 + 3, -a - 16, a / 2 + 11, '#baa258');
    line(-a, a / 2 - 3, -a - 16, a / 2 + 5, '#baa258');
  }
  for (let i = 0; i < 360; i++) {
    const x = floor(rnd() * W * 2 - W),
      y = floor(rnd() * H * 2 - H),
      d = depth[off(x, y)];
    if (d < -10 && d > -36 && Math.abs(x + 216) + Math.abs(y - 121) > 65)
      rocks.push([x, y, 2 + floor(rnd() * 6)]);
  }
  for (const [x, y] of [
    [-294, 20],
    [-316, 35],
    [-70, 148],
    [289, -38],
    [105, -160],
    [275, -160],
    [-273, 162],
  ]) {
    for (let i = 0; i < 6; i++)
      rocks.push([x + floor(rnd() * 34), y + floor(rnd() * 14), 2 + floor(rnd() * 10)]);
  }
  rocks.sort((a, b) => a[1] - b[1]).forEach((r) => rock(...r));
  const groves = [
    [-226, -76, 137, 65],
    [-119, -135, 108, 99],
    [-120, -47, 48, 36],
    [-106, 2, 29, 21],
    [-197, 58, 25, 20],
    [52, -88, 40, 27],
    [115, -67, 38, 22],
    [177, -60, 19, 13],
    [83, 45, 35, 24],
    [225, 69, 56, 44],
    [315, 103, 78, 65],
    [54, 141, 68, 31],
    [-77, 91, 28, 15],
    [6, -209, 85, 72],
    [-356, -112, 85, 42],
    [168, 209, 80, 89],
  ];
  for (const [cx, cy, w, h] of groves)
    for (let i = 0; i < (w * h) / 88; i++) {
      const x = round(cx + (rnd() * 2 - 1) * w),
        y = round(cy + (rnd() * 2 - 1) * h),
        k = tileAt(x, y);
      if (
        !land(k) ||
        original[k] ||
        xy(k)[0] === 0 ||
        depth[off(x, y)] < 4 ||
        ((x - cx) / w) ** 2 + ((y - cy) / h) ** 2 > 1
      )
        continue;
      if (!trees.has(k)) trees.set(k, []);
      const list = trees.get(k);
      if (!list.some((p) => Math.abs(p[0] - x) < 8 && Math.abs(p[1] - y) < 6))
        list.push([x, y, 12 + floor(rnd() * 20), rnd()]);
    }
}
function rock(x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(1, 1);
  oval(0, 1, s + 2, round(s * 0.36), '#d9fff2');
  oval(1, 0, s + 1, round(s * 0.38), '#458e94');
  const p = [-s, 0, -s * 0.65, -s * 0.6, -s * 0.2, -s * 0.88, s * 0.56, -s * 0.7, s, 0, s * 0.2, s * 0.3];
  poly(p, '#465866');
  poly(
    [-s, -1, -s * 0.65, -s * 0.6, -s * 0.2, -s * 0.88, s * 0.56, -s * 0.7, 0, -s * 0.32, -s * 0.4, 0],
    '#abb4a4'
  );
  poly([0, -s * 0.32, s * 0.56, -s * 0.7, s * 0.75, -1, 0, s * 0.25], '#75838b');
  line(-s * 0.6, -s * 0.6, -s * 0.2, -s * 0.85, '#e0ddbf');
  g.restore();
}
function tree(x, y, h, r) {
  oval(x + 4, y, round(h * 0.4), round(h * 0.12), '#275c454f');
  box(x - 1, y - 7, 3, 8, '#584632');
  box(x - 1, y - 6, 1, 6, '#b6864b');
  const pal =
    r < 0.36
      ? ['#154c43', '#18654c', '#278651', '#5aa951', '#94c951']
      : r < 0.68
        ? ['#124c48', '#16634f', '#1a8158', '#38a45c', '#74c950']
        : ['#174a43', '#216749', '#37854b', '#65ae48', '#aed653'];
  for (let i = 0; i < 3; i++) {
    const b = y - 3 - round(i * h * 0.22),
      w = round(h * (0.31 - i * 0.048)),
      t = y - h + round((2 - i) * h * 0.21);
    poly([x - w, b - 2, x, t, x + w, b - 2, x + 3, b, x, b + 1], pal[0]);
    poly([x - w, b - 3, x, t, x + w - 2, b - 4, x + 1, b - 2, x - 1, b - 1], pal[1]);
    poly([x - w + 1, b - 3, x, t, x + 1, b - 4, x - 2, b - 3, x - 3, b - 2], pal[2]);
    line(x, t, x - w + 1, b - 4, pal[3]);
    line(x - 1, t + 2, x - 2, b - 4, pal[3]);
    box(x - 1, t + 1, 2, 2, pal[4]);
    dot(x - w + 1, b - 3, pal[4]);
    dot(x + 2, b - 4, pal[2]);
  }
}
const ink = '#233749',
  ivory = '#fff7d6';
const roofs = [
  ['#7e3330', '#c34332', '#ec5935', '#ff9860'],
  ['#183e71', '#23619a', '#318bcd', '#79d6f2'],
  ['#8f4d23', '#dc7e23', '#ffb632', '#ffed79'],
  ['#186151', '#218579', '#2cab91', '#7cdd94'],
];
function windowPane(x, y) {
  box(x - 1, y - 1, 6, 7, ivory);
  box(x, y, 4, 5, '#50433b');
  box(x + 1, y + 1, 2, 3, '#4482a0');
  dot(x + 1, y + 1, '#b8f4ff');
  box(x - 1, y + 5, 6, 1, '#997547');
}
function cottage(x, y, id, small = false) {
  g.save();
  g.translate(x, y);
  if (small) g.scale(0.72, 0.72);
  const c = roofs[id % 4];
  oval(3, 0, 20, 7, '#315f5159');
  poly([-16, -17, 0, -9, 0, 7, -16, -1], '#594331');
  poly([-15, -16, -1, -9, -1, 5, -15, -2], id === 1 ? '#ffe18d' : '#ffefc2');
  poly([0, -9, 16, -17, 16, -1, 0, 7], '#473c3a');
  poly([0, -9, 15, -16, 15, -2, 0, 5], '#c69566');
  for (let j = 0; j < 4; j++) {
    line(-15, -3 - j * 3, -1, 4 - j * 3, '#daaa7055');
    line(1, 4 - j * 3, 14, -3 - j * 3, '#83583952');
  }
  box(-8, -6, 6, 10, '#75402c');
  box(-7, -5, 4, 8, '#aa5930');
  dot(-4, 0, '#ffce50');
  windowPane(-14, -10);
  windowPane(3, -6);
  windowPane(10, -10);
  line(-9, 2, -3, 5, '#706455', 2);
  line(-10, 3, -4, 6, '#e6d6ac', 2);
  poly([-18, -14, -9, -28, 2, -10, -18, -16], ivory);
  poly([-20, -15, -10, -29, 7, -37, 19, -19, 1, -9, -10, -26, -18, -13], ink);
  poly([-19, -16, -10, -29, 7, -37, -1, -24], c[1]);
  poly([-10, -28, 7, -36, 18, -20, 1, -11], c[1]);
  poly([-10, -28, 7, -36, 16, -22, 0, -14], c[2]);
  for (let i = 0; i < 5; i++) line(-9 + i * 2, -27 + i * 3, 6 + i * 2, -34 + i * 3, c[1]);
  for (let i = 0; i < 5; i++) line(-9 + i * 4, -28 - i * 2, -1 + i * 4, -15 - i * 2, c[3] + '9e');
  line(-10, -29, 7, -37, c[3], 2);
  line(-19, -16, -10, -29, c[3]);
  line(-10, -28, 0, -12, c[0], 2);
  line(1, -11, 18, -20, c[0]);
  line(-16, -14, -10, -24, '#fffbed');
  line(-10, -24, -2, -11, '#fffbed');
  box(-11, -19, 4, 5, '#9e694a');
  box(-10, -18, 2, 3, '#395576');
  box(7, -35, 4, 8, '#703c33');
  box(7, -35, 2, 7, '#d78758');
  box(6, -36, 6, 2, '#634437');
  box(6, -36, 5, 1, '#ffcca1');
  if (!small)
    for (const [u, v] of [
      [-16, 0],
      [12, 2],
      [15, 0],
    ]) {
      oval(u, v, 3, 2, '#387744');
      oval(u - 1, v - 1, 2, 2, '#69ad43');
      dot(u - 1, v - 2, '#fae94b');
      dot(u + 1, v - 1, '#ff775a');
    }
  g.restore();
}
function fence(x, y, n, d) {
  for (let j = 0; j < 2; j++) {
    line(x, y - 2 - j * 2, x + n * 6, y - 2 + n * 3 * d - j * 2, '#876641', 2);
    line(x, y - 2 - j * 2, x + n * 6, y - 2 + n * 3 * d - j * 2, '#ffecb4');
  }
  for (let i = 0; i <= n; i++) {
    box(x + i * 6, y + i * 3 * d - 5, 2, 7, '#947251');
    box(x + i * 6, y + i * 3 * d - 6, 1, 6, ivory);
    dot(x + i * 6 + 1, y + i * 3 * d - 6, ivory);
  }
}
function pinePark(x, y) {
  diamond(x, y, 23, 11, '#68a645');
  diamond(x, y, 19, 9, '#c4e776');
  tree(x + 5, y - 3, 28, 0.2);
  tree(x - 8, y, 20, 0.55);
  fence(x + 2, y + 8, 2, -1);
  box(x - 5, y + 3, 6, 2, '#ff9d4f');
  for (let i = 0; i < 9; i++) box(x - 2 + i, y + 2 - (i % 3), 1, 1, i % 2 ? '#f84258' : '#fffced');
}
function market(x, y) {
  g.save();
  g.translate(x, y);
  oval(2, 1, 21, 7, '#315f5159');
  poly([-18, -16, 0, -6, 17, -16, 17, 0, 0, 8, -18, 0], ink);
  poly([-16, -14, 0, -7, 0, 6, -16, -1], '#cf8651');
  poly([1, -8, 15, -14, 15, -1, 1, 6], '#674136');
  for (let side of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const a = side * 2 * i,
        b = -i;
      box(a, b - 5, 2, 7, i % 3 ? '#397692' : ink);
      box(a, b, 2, 4, '#ba743c');
      box(a, b, 2, 1, '#ffcf80');
      dot(a, b - 1, '#d9ffef');
    }
  poly([-21, -17, -2, -28, 20, -18, 0, -6], ink);
  poly([-20, -17, -2, -27, 18, -18, 0, -8], '#28678a');
  for (let j = 0; j < 6; j++) line(-17 + j * 3, -17 - j * 1.6, 0 + j * 3, -9 - j * 1.6, '#4f9fc2');
  for (let side of [-1, 1])
    for (let i = 0; i < 10; i++) {
      const a = side * 2 * i,
        b = -9 - i;
      box(a, b, 2, 5, ink);
      box(a, b, 2, 4, i % 2 ? '#f23426' : '#fffde4');
      dot(a, b, '#fff7a4');
    }
  box(-8, -32, 17, 10, ink);
  box(-7, -31, 15, 8, '#1882ad');
  oval(-1, -28, 4, 2, '#eefdf7');
  poly([3, -28, 6, -30, 6, -25], ivory);
  dot(-3, -28, ink);
  box(-2, -27, 3, 1, '#ffd183');
  g.restore();
}
function turbine(x, y, time) {
  oval(x + 3, y, 11, 3, '#27344d55');
  oval(x, y, 6, 3, '#737984');
  poly([x - 4, y, x - 1, y - 41, x + 1, y - 41, x + 4, y], ink);
  line(x - 2, y - 1, x - 1, y - 41, '#ecf6ec', 3);
  line(x + 1, y - 1, x + 1, y - 40, '#9cbbce');
  oval(x + 1, y - 39, 5, 4, ink);
  oval(x + 1, y - 40, 4, 3, ivory);
  for (let i = 0; i < 3; i++) {
    let a = time * 1.8 + (i * Math.PI * 2) / 3,
      x1 = x + Math.cos(a) * 22,
      y1 = y - 40 + Math.sin(a) * 22;
    line(x, y - 40, x1, y1, '#4d6a83', 3);
    line(x, y - 41, x1, y1 - 1, 'white', 2);
    line(x1, y1 - 1, x1 - Math.cos(a) * 4, y1 - 1 - Math.sin(a) * 4, '#fa6244', 2);
  }
  oval(x, y - 40, 3, 3, ink);
  oval(x, y - 41, 2, 2, '#f24029');
}
function lighthouse(x, y, on, time) {
  g.save();
  g.translate(x, y);
  oval(6, 1, 25, 7, '#27435255');
  fence(-17, 6, 3, 1);
  fence(1, 15, 4, -1);
  cottage(15, 0, 0, true);
  oval(-2, 0, 14, 6, '#495565');
  oval(-2, -2, 13, 5, '#bbbcb0');
  g.translate(-3, 0);
  for (let i = 0; i < 43; i++) {
    const r = 11 - floor(i / 9),
      red = floor((i + 2) / 9) % 2;
    const c = red
      ? ['#852b2c', '#b6342b', '#e93829', '#ff7450']
      : ['#4b5668', '#9fa9b0', '#dedfd1', '#fffce4'];
    const y = -i - 2;
    box(-r, y - 2, r * 2 + 1, 1, c[0]);
    box(-r + 1, y - 1, r * 2 - 1, 1, c[1]);
    box(-r + 1, y - 1, r + 4, 1, c[3]);
    box(-r + 3, y, r + 7, 1, c[1]);
    box(-r + 3, y, r + 3, 1, c[2]);
    box(-r + 3, y, 4, 1, c[3]);
  }
  box(-5, -10, 6, 10, '#473438');
  box(-4, -9, 4, 8, '#81412d');
  dot(-2, -5, '#dec382');
  for (let y of [-17, -27, -37]) {
    box(-3, y, 4, 6, '#57383c');
    box(-2, y + 1, 2, 3, '#275577');
    dot(-2, y + 1, '#87dcff');
  }
  oval(0, -45, 11, 4, ink);
  oval(0, -47, 11, 3, '#6e7a7b');
  oval(0, -48, 10, 2, '#ddded3');
  box(-7, -59, 15, 12, ink);
  box(-6, -57, 12, 9, on ? '#ffdd54' : '#456680');
  box(-5, -57, 3, 8, on ? '#fffeac' : '#8fb6bc');
  box(2, -57, 1, 10, ink);
  box(-2, -57, 1, 10, ink);
  for (let x = -10; x <= 10; x += 4) box(x, -50 + round(2 - Math.abs(x) / 4), 1, 5, ink);
  line(-10, -51, 0, -49, ink);
  line(0, -49, 10, -51, ink);
  oval(0, -59, 9, 2, ink);
  poly([-9, -60, 0, -68, 9, -60], '#762631');
  poly([-8, -60, 0, -68, 5, -60], '#df392d');
  line(-6, -61, -1, -66, '#ff9763', 2);
  box(0, -73, 1, 7, ink);
  box(-1, -70, 3, 3, '#70212a');
  dot(0, -73, '#fbe05b');
  if (on) {
    oval(-1, -54, 4, 4, '#ffef59');
    oval(-2, -55, 2, 2, '#fffceb');
  }
  g.restore();
}
function crate(x, y) {
  box(x, y, 8, 8, '#563d32');
  box(x + 1, y + 1, 6, 6, '#c47c39');
  line(x + 1, y + 1, x + 6, y + 6, '#ffcb69');
  line(x + 1, y + 6, x + 6, y + 1, '#ffcb69');
  box(x, y, 7, 1, '#fff0a0');
}
function pier(x, y, fixed, time) {
  g.save();
  g.translate(x, y);
  poly([-56, 25, -39, 35, 19, 6, -1, -5], '#107b8d8c');
  for (let i = 0; i < 16; i++) {
    const a = 5 - i * 3,
      b = -3 + i * 1.5;
    line(a - 10, b - 2, a + 9, b + 7, '#583833', 5);
    line(a - 10, b - 4, a + 9, b + 5, fixed ? '#ebaa60' : i % 3 ? '#bd8956' : '#cf9e69', 3);
    line(a - 10, b - 4, a + 9, b + 5, '#fbd591');
    dot(a - 8, b - 2, '#694934');
    dot(a + 8, b + 6, '#764628');
  }
  for (let i = 0; i < 4; i++)
    for (let j of [-1, 1]) {
      let a = 4 - i * 15 + j * 10,
        b = -1 + i * 7.5 + j * 5;
      box(a, b - 5, 4, 12, '#4d3531');
      box(a, b - 4, 2, 10, '#89543b');
      box(a, b - 6, 4, 2, '#e7b975');
      if (fixed) box(a, b - 5, 4, 2, ivory);
    }
  cottage(-18, -4, fixed ? 0 : 1, true);
  crate(-35, 10);
  crate(-27, 13);
  crate(-29, 6);
  box(-39, -4, 2, 22, '#4a3731');
  box(-39, -8, 2, 9, ivory);
  poly([-37, -8, -28, -6, -37, -3], '#e74b29');
  for (let i = 0; i < 2; i++) {
    box(6 + i * 4, 4 - i * 2, 4, 6, ink);
    box(6 + i * 4, 4 - i * 2, 4, 2, '#ffa731');
  }
  g.restore();
}
function boat(x, y, type, time) {
  const ferry = type === 'ferry',
    sail = type === 'sail';
  g.save();
  g.translate(round(x), round(y + Math.sin(time * 2 + x) * 1.1));
  if (ferry) g.scale(1.6, 1.6);
  oval(0, 4, 22, 3, '#14698769');
  line(-20, 2, 1, 7, '#fffcd9');
  line(5, 6, 21, 2, '#80faf0', 2);
  poly([-20, -5, 19, -5, 15, 2, 1, 6, -14, 3], ink);
  poly([-18, -4, 18, -4, 14, 1, 0, 4, -13, 2], sail ? '#fffdd7' : ferry ? '#e5f6ef' : '#de3f29');
  line(-19, -5, 1, -2, ivory, 2);
  line(2, -2, 18, -5, ivory, 2);
  if (sail) {
    box(0, -34, 1, 31, ink);
    poly([-16, -9, -1, -32, -1, -6], '#fffde5');
    poly([2, -31, 14, -8, 2, -6], '#daeaf2');
    poly([2, -23, 9, -12, 2, -11], '#fd6b3f');
    line(-13, -11, -2, -27, '#fff');
    poly([1, -34, 8, -32, 1, -30], '#ff4333');
  } else {
    box(-6, -17, 2, 14, ink);
    box(-7, -21, 3, 6, '#e74624');
    box(-7, -21, 3, 2, ink);
    box(-11, -12, 23, 10, ink);
    box(-11, -11, 22, 8, ivory);
    for (let i = -10; i < 10; i += 4) {
      box(i, -10, 3, 4, '#284d65');
      box(i, -10, 2, 2, '#6abbdb');
    }
    box(-12, -13, 25, 2, ferry ? '#1c64a2' : '#eda634');
    if (ferry) {
      box(-3, -19, 13, 6, ivory);
      box(-2, -18, 11, 3, '#366484');
      box(-4, -20, 15, 2, '#f05424');
      box(-14, 0, 28, 2, '#ef562e');
    }
    box(4, -26, 1, 14, ink);
    line(-6, -14, 4, -25, '#a48861');
    poly([5, -26, 12, -24, 5, -22], '#fe532f');
    oval(-9, -3, 2, 2, ink);
    dot(-9, -3, '#bbb');
    oval(9, -2, 2, 2, ink);
    dot(9, -2, '#bbb');
  }
  g.restore();
}
function paving(k, t) {
  const [x, y] = center(k);
  for (const [r, c] of [
    [19, '#9d864f'],
    [17, '#d4c99b'],
    [14, '#555865'],
    [12, '#797c80'],
    [2, '#f8d777'],
  ]) {
    if (r > 2) diamond(x, y, r, round(r / 2), c);
    for (const n of neighbors(k)) {
      if (t[n] !== 'road' && n !== port) continue;
      const [u, v] = center(n),
        dx = (u - x) / 2,
        dy = (v - y) / 2;
      const a = (Math.sign(dx) * r) / 2,
        b = (-Math.sign(dy) * r) / 4;
      if (r === 2) {
        line(x + dx * 0.35, y + dy * 0.35, x + dx * 0.8, y + dy * 0.8, c);
        continue;
      }
      poly([x - a, y - b, x + dx - a, y + dy - b, x + dx + a, y + dy + b, x + a, y + b], c);
    }
  }
}
function streetLamp(x, y) {
  oval(x + 2, y, 4, 1, '#24544450');
  box(x - 1, y - 14, 2, 15, ink);
  box(x - 2, y - 17, 5, 5, ink);
  box(x - 1, y - 16, 3, 3, '#fffab5');
  box(x, y - 18, 1, 2, ink);
  dot(x - 1, y - 16, '#fff');
}
function villageLife(t) {
  for (const [k, i] of [
    ['-1,0', 1],
    ['-1,-2', 0],
    ['1,-1', 2],
    ['1,1', 3],
  ]) {
    const [x, y] = center(k);
    for (let j = 0; j < 3; j++) {
      const r = (t * 0.46 + i * 0.5 + j / 3) % 1;
      oval(
        x + 9 + round(r * 6),
        y - 37 - round(r * 14),
        1 + round(r * 2),
        1 + round(r * 2),
        r < 0.4 ? '#fffbe3aa' : r < 0.8 ? '#fffbe366' : '#ffffff33'
      );
    }
  }
  for (let i = 0; i < 2; i++) {
    const d = Math.sin(t * 0.33 + i) * 0.74 - (i ? 1.8 : 0.25),
      x = round(-d * 24) - 7,
      y = round(d * 12) - 3;
    oval(x + 1, y, 3, 1, '#25354666');
    box(x - 1, y - 4, 1, 4, ink);
    box(x + 1, y - 3, 1, 3 + round(Math.sin(t * 10)), ink);
    box(x - 2, y - 6, 5, 4, i ? '#1a518d' : '#e45629');
    box(x - 1, y - 8, 3, 2, '#ffce86');
    box(x - 2, y - 10, 5, 2, i ? ivory : '#59332a');
  }
}
function barrier(x, y) {
  for (let a of [-5, 5]) box(x + a, y + a * 0.5 - 5, 2, 8, '#614832');
  for (let i = -7; i <= 7; i++) {
    box(x + i, y + floor(i * 0.5) - 6, 1, 5, ink);
    box(x + i, y + floor(i * 0.5) - 6, 1, 4, floor(i / 3) % 2 ? '#fff7d9' : '#f76022');
  }
  box(x - 5, y - 12, 3, 3, '#ec6d0e');
  box(x - 5, y - 12, 2, 2, '#fff860');
}
function truck(x, y, dir) {
  g.save();
  g.translate(round(x), round(y));
  g.scale(dir, 1);
  oval(1, 1, 11, 3, '#26343c60');
  box(-9, -6, 18, 7, ink);
  box(-10, -7, 8, 7, '#e84322');
  box(-9, -10, 7, 4, '#f85b2a');
  box(-9, -9, 5, 3, '#94d8ed');
  box(-2, -10, 11, 9, '#f9f7d9');
  box(-1, -8, 10, 4, '#5baabb');
  box(-10, -3, 2, 2, '#fffb84');
  for (let i of [-6, 6]) {
    oval(i, 0, 2, 2, ink);
    dot(i, 0, '#bbb');
  }
  g.restore();
}
