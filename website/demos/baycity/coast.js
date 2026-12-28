'use strict';
// 北岬，海面视角。按屏幕宽高重排远山、渡轮和灯塔，保留固定像素高度。
function panorama(width, height = 360, cover = false) {
  const old = g;
  g = surface(width, height);
  const w = width,
    h = height,
    R = rand(831),
    sea = h - 151,
    cape = round(w * 0.785);
  const small = w < 460;
  const bright = '#fffdeb',
    navy = '#122d4c';
  function bands(y1, y2, from, to, n) {
    const blend = (a, b, f) => round(a + (b - a) * f);
    for (let y = y1; y < y2; y++) {
      const u = floor((n * (y - y1)) / (y2 - y1)) / n;
      box(0, y, w, 1, 'rgb(' + from.map((a, i) => blend(a, to[i], u)).join(',') + ')');
    }
  }
  bands(0, sea, [32, 117, 204], [129, 222, 248], 48);
  // Shaded banks of cumulus with scalloped, sunlit tops.
  function cloud(x, base, size) {
    const lobes = [];
    for (const [a, b, r] of [
      [-1.23, 0.18, 0.24],
      [-0.86, 0.39, 0.39],
      [-0.47, 0.55, 0.46],
      [0, 0.74, 0.7],
      [0.55, 0.58, 0.49],
      [0.92, 0.27, 0.33],
      [1.36, 0.18, 0.23],
      [1.57, 0.12, 0.16],
    ]) {
      const v = 0.8 + R() * 0.35;
      lobes.push([a, b * v, r * v]);
      for (let i = 0; i < 9; i++) {
        const t = R() * 6.28;
        lobes.push([
          a + r * v * 0.83 * Math.cos(t),
          b * v + r * v * 0.82 * Math.sin(t),
          r * (0.11 + R() * 0.26),
        ]);
      }
    }
    const radius = round(2 * size),
      top = round(1.9 * size),
      stride = 2 * radius;
    const field = new Float32Array(stride * (top + 8));
    for (const [a, b, r] of lobes) {
      const cx = round(radius + a * size),
        cy = round(top - b * size),
        rad = Math.ceil(r * size);
      for (let j = Math.max(0, cy - rad); j <= Math.min(top + 7, cy + rad); j++)
        for (let i = Math.max(0, cx - rad); i <= Math.min(stride - 1, cx + rad); i++) {
          const d = rad - Math.hypot(i - cx, j - cy);
          field[j * stride + i] = Math.max(field[j * stride + i], d);
        }
    }
    const offset = Math.max(2, round(size * 0.12));
    for (let j = 0; j < top + 5; j++)
      for (let i = 0; i < stride; i++) {
        const k = j * stride + i;
        if (field[k] <= 0 || j > top + 2 * noise(i, j, 12)) continue;
        const light = field[k] - field[k - offset * stride - offset] + noise(i, j, 7) * 1.8;
        const z = (top - j) / size;
        const color =
          light > offset * 0.7 || z > 1.08
            ? '#fffef4'
            : light > 0 || z > 0.75
              ? '#effcff'
              : z > 0.32
                ? '#d1efff'
                : z > 0.1
                  ? '#b4dffb'
                  : '#96ceef';
        dot(x + i - radius, base + j - top, color);
      }
    for (let j = 0; j < 26; j++)
      box(x + (R() * 3 - 1.6) * size, base + R() * 6 - 2, 2 + R() * size * 0.56, 1, '#ddf5ff');
  }
  for (let i = 0; i < 35; i++) {
    const x = R() * w,
      y = R() * sea * 0.8;
    box(x, y, R() * 38, 1, '#a8ecff55');
    box(x + 11, y - 1, R() * 23, 1, '#a8ecff40');
  }
  for (let i = -30; i <= w + 40; i += 48) cloud(i, sea - 9 - R() * 9, 10 + R() * 17);
  cloud(w * 0.58, sea - 18, 33);
  cloud(w * 0.05, sea - 32, 42);
  cloud(w * 0.235, sea - 39, small ? 38 : 66);
  cloud(w * 0.38, sea - 35, 34);
  cloud(w * 0.98, sea - 34, small ? 43 : 74);
  if (!cover) cloud(w * 0.51, sea - 145, 12);
  cloud(w * 0.62, sea - 92, 8);
  // The far shore recedes in blue layers.
  for (let i = 0; i < w; i++) {
    const peak = 3 + noise(i, 2, 48) * 26 + noise(i, 6, 15) * 8 + R() * 2;
    box(i, sea - peak, 1, peak, '#669cd1');
    const d = peak * 0.54 + 7 * noise(i, 18, 25);
    box(i, sea - d, 1, d, '#438cc5');
  }
  bands(sea, h, [31, 153, 203], [14, 98, 172], 30);
  for (let i = 0; i < round(w * 8.2); i++) {
    const x = R() * w,
      y = R() * (h - sea),
      lit = noise(x, y * 3, 39) + 0.22 * R(),
      l = R() * (6 + y * 0.061);
    const c =
      lit > 0.95
        ? '#b4f9fd'
        : lit > 0.74
          ? '#4ad6e8'
          : lit > 0.52
            ? '#1eb4da'
            : lit > 0.33
              ? '#147dba'
              : '#0d67a4';
    box(x, sea + y, l, 1 + (R() > 0.91), c);
    if (R() < 0.064) {
      box(x, sea + y, 1 + l * 0.65, 1, bright);
      if (R() > 0.77) box(x + 2, sea + y - 1, 1, 3, bright);
    }
  }
  box(0, sea, w, 1, '#96e5f1');
  for (let i = 0; i < round(w * 0.44); i++) {
    const ht = round(4 + Math.max(0, 1 - i / (w * 0.43)) * (19 + noise(i, 1, 38) * 47) + R() * 3);
    box(i, sea + 8 - ht, 1, ht, '#347d9a');
    box(i, sea + 8 - round(ht * 0.72), 1, round(ht * 0.72), '#206787');
    if (i % 2 === 0) box(i, sea + 8 - round(ht * 0.76), 2, 3, '#438e83');
  }
  // Hillside houses and the village's jetty.
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < w * 0.345 - j * 10; i += 5 + floor(R() * 7)) {
      let a = round(sea - 12 + j * 9 + (14 * i) / w + R() * 6),
        b = 4 + floor(R() * 6);
      box(i, a - b, b, b, R() > 0.4 ? '#f7e6bd' : '#b5d8d9');
      box(i + b - 3, a - b, 3, b, '#7796ad');
      poly(
        [i - 1, a - b + 1, i + 2, a - b - 2, i + b - 2, a - b - 2, i + b + 1, a - b + 1],
        R() < 0.55 ? '#b14936' : '#e87845'
      );
      box(i + 2, a - b + 2, 2, 2, '#315b80');
      if (R() < 0.45) oval(i + b, a, 3, 4, '#296879');
    }
  }
  for (let i = 0; i < w * 0.37; i++) {
    const y = sea + 23 - round((i / w) * 8);
    box(i, y - 3, 1, 4, '#254e71');
    if (i % 4 < 2) box(i, y + 1, 4, 1, '#addfe3');
  }
  for (let i = 0; i < 6; i++) {
    const x = round(w * (0.03 + R() * 0.49)),
      y = sea + 30 + R() * 15;
    poly([x - 4, y - 1, x, y - 10, x, y - 1], bright);
    box(x + 1, y - 5, 2, 4, '#deebf4');
    box(x - 4, y, 8, 1, navy);
  }
  // A two-deck car ferry crossing the channel.
  function liner(x, y) {
    g.save();
    g.translate(x, y);
    const white = '#fffbe5',
      shadow = '#91bfd8';
    for (let i = 0; i < 110; i++)
      box(-80 + R() * 132, R() * 6, 1 + R() * 9, 1, i % 3 ? '#b9f9ef' : '#fffbe9');
    box(-42, -12, 85, 12, navy);
    poly([-49, -14, -26, -14, 54, -18, 42, 0, -36, 0], navy);
    poly([-48, -13, 52, -17, 47, -9, -44, -8], white);
    line(-40, -4, 44, -5, '#f2402b', 3);
    line(-37, -1, 42, -2, '#ff8840');
    box(-36, -24, 71, 10, white);
    box(-27, -30, 56, 7, white);
    box(9, -36, 19, 7, white);
    box(6, -37, 25, 2, navy);
    box(-17, -40, 13, 10, '#f34326');
    box(-17, -41, 13, 3, navy);
    box(-17, -34, 13, 2, white);
    box(-38, -25, 76, 2, navy);
    box(-29, -31, 60, 2, '#32587c');
    box(-36, -15, 71, 2, shadow);
    for (let i = -32; i <= 32; i += 6) {
      box(i, -21, 4, 4, navy);
      box(i, -21, 3, 1, '#437da0');
      box(i, -11, 2, 2, navy);
    }
    for (let i = -24; i < 27; i += 5) box(i, -28, 3, 3, '#234f72');
    for (let i = 11; i <= 25; i += 5) box(i, -34, 3, 3, navy);
    line(-29, -30, -29, -44, navy);
    line(-44, -15, -29, -43, shadow);
    line(16, -37, 16, -51, navy);
    box(10, -46, 13, 1, navy);
    box(16, -51, 7, 4, '#fb3c24');
    for (let i = 0; i < 3; i++) {
      oval(-24 + i * 9, -24, 3, 2, '#992b22');
      box(-26 + i * 9, -25, 5, 2, '#ff7b35');
    }
    for (let i = 0; i < 40; i++) box(31 + R() * 19, -R() * 3, 1 + R() * 4, 1, '#ebfff6');
    g.restore();
  }
  liner(round(w < 300 ? w * 0.255 : w * 0.29), sea + 72);
  // Stratified granite and grass on the near headland.
  const foot = h - 111;
  const ridge = (x) =>
    round(
      foot -
        7 +
        (cape - x) * 0.19 +
        Math.max(0, cape - x - 55) * 0.84 +
        noise(x, 3, 39) * 6 +
        noise(x, 1, 7) * 3
    );
  for (let x = 0; x < w; x++) {
    const y = ridge(x);
    if (y > h) continue;
    const blade = round(3 + noise(x, 1, 17) * 9 + R() * 3);
    box(x, y, 1, h - y, '#244565');
    box(x, y, 1, blade, '#517832');
    box(x, y, 1, blade * 0.66, '#82b832');
    box(x, y, 1, 2, '#c8d551');
  }
  for (let j = 0; j < 4; j++)
    for (let x = cape - 180; x < w; x += 10 + round(R() * 20)) {
      const y = ridge(x) + 13 + j * 26 + R() * 5;
      const a = round(R() * 10 + 10),
        b = round(R() * 15 + 20);
      if (y >= h) continue;
      poly(
        [x - a, y + 7, x - 4, y, x + a, y + 4, x + a + 4, y + b, x - 3, y + b + 9, x - a - 4, y + b],
        '#1f435d'
      );
      poly([x - a, y + 7, x - 4, y, x + 4, y + 1, x, y + 15, x - 6, y + b, x - a - 4, y + b], '#597291');
      poly([x - 1, y + 1, x + a, y + 5, x + 3, y + 11, x - 4, y + 19], '#3d5872');
      poly([x - a, y + 6, x - 3, y, x + a, y + 4, x - 1, y + 6, x - a, y + 14], '#a4a4a2');
      line(x - a, y + 6, x - 4, y, '#ded2ac');
      if (R() < 0.45) line(x, y + 4, x - 6, y + 18, '#2c485f');
    }
  const bush = (x, y, r) => {
    oval(x, y, r, round(r * 0.78), '#164557');
    for (let j = 0; j < 20; j++) {
      const a = R() * 5.4,
        b = round(Math.cos(a) * r * 0.68),
        d = round(Math.sin(a) * r * 0.57);
      oval(x + b, y + d, round(r * 0.36), round(r * 0.31), d > 1 ? '#125349' : b < 1 ? '#287746' : '#1b614f');
      if (d < 0) box(x + b - 2, y + d - 2, 3, 2, '#5d9b38');
    }
  };
  for (let i = cape + 45; i < w + 20; i += 8) bush(i, ridge(i) - 7, 11 + floor(R() * 15));
  beaconArt(cape, foot);
  for (let x = cape - 77; x <= cape + 67; x++) {
    const y = foot + 7 + (cape - x) * 0.17;
    box(x, y, 1, 4, '#37542f');
    box(x, y, 1, 2, '#b88853');
    box(x, y, 1, 1, '#ffebad');
    if ((x - cape) % 13 === 0) {
      box(x, y - 6, 3, 17, '#443b30');
      box(x, y - 6, 2, 15, '#ffecbd');
    }
  }
  for (let x = cape - 105; x < cape + 90; x += 9 + R() * 12)
    if (R() > 0.25) bush(x, ridge(x) + 18, 6 + floor(R() * 8));
  // Close wildflower meadow.
  for (let x = 0; x < w; x++) {
    const y = round(h - 4 + (cape - x) * 0.23 - 14 * noise(x, 8, 62) - 10 * noise(x, 9, 9) - R() * 6);
    if (y < h) box(x, y, 1, h - y, '#477d29');
  }
  for (let i = 0; i < 1700; i++) {
    const x = round(w * 0.48 + R() * w * 0.55),
      y = round(h + (cape - x) * 0.23 - 12 * noise(x, 8, 62) + R() * 52 - 8);
    if (y >= h + 7) continue;
    line(x, y, x + R() * 4 - 2, y - 3 - R() * 6, ['#8dbd2f', '#417b29', '#27572c', '#bed637'][i % 4]);
    if (i % 6 === 0) {
      oval(x, y - 7, 2, 1, i % 18 ? '#fffde4' : '#ffad25');
      dot(x, y - 7, '#ed7830');
    }
  }
  for (const [u, v, a] of [
    [0.47, 78, 8],
    [0.435, 60, 5],
    [0.53, 99, 4],
    [0.67, 139, 4],
    [0.64, 154, 3],
    [0.32, 130, 3],
  ]) {
    if (cover && v < 115) continue;
    const x = round(w * u),
      y = sea - 210 + v;
    for (let j of [-1, 1]) {
      line(x, y + 1, x + j * round(a * 0.55), y - round(a * 0.42), navy);
      line(x + j * round(a * 0.55), y - round(a * 0.42), x + j * a, y - round(a * 0.3), navy);
      line(x, y, x + j * round(a * 0.55), y - round(a * 0.42) - 1, '#fff');
      line(x + j * round(a * 0.55), y - round(a * 0.42) - 1, x + j * a, y - round(a * 0.3) - 1, '#fff');
    }
  }
  const canvas = g.canvas;
  g = old;
  return canvas;
}
function beaconArt(x, y) {
  g.save();
  g.translate(x, y);
  const deep = '#1a3349',
    white = '#fff8dc';
  // Round tower with plaster, painted bands and a battered stone plinth.
  for (let i = 0; i < 113; i++) {
    const r = 24 - floor(i * 0.078),
      red = (i > 24 && i < 48) || (i > 75 && i < 97);
    const p = red
      ? ['#852333', '#b62d2b', '#e54528', '#fa5b32', '#ff8861']
      : ['#687994', '#a6bacc', '#e4e3ce', '#fffae0', '#ffffef'];
    box(-r, -i, 2 * r, 1, deep);
    box(-r + 1, -i, r * 2 - 2, 1, p[0]);
    box(-r + 2, -i, round(r * 1.82), 1, p[1]);
    box(-r + 2, -i, round(r * 1.46), 1, p[2]);
    box(-r + 2, -i, round(r * 1.12), 1, p[3]);
    box(-r + 4, -i, 4, 1, p[4]);
    if (hash(57, i) < 0.19) box(-7 + hash(16, i) * 13, -i, 3, 1, p[2]);
    if (i % 8 === 0) box(r - 8, -i, 4, 1, p[0]);
  }
  box(-27, -6, 54, 9, deep);
  box(-26, -5, 51, 6, '#5c6c7b');
  box(-25, -5, 33, 6, '#93999b');
  box(-26, -6, 47, 2, white);
  for (let h of [36, 62, 87]) {
    box(-8, -h - 6, 8, 14, h === 62 ? '#b29d83' : '#f89763');
    box(-7, -h - 5, 6, 12, deep);
    box(-6, -h - 4, 3, 8, '#25496b');
    box(-6, -h - 4, 2, 3, '#6ab2ca');
    box(-8, -h + 6, 8, 1, '#733f39');
    box(-8, -h + 7, 8, 1, white);
  }
  box(-14, -23, 14, 26, deep);
  box(-12, -21, 9, 23, '#6b372c');
  box(-11, -21, 2, 23, '#b16443');
  box(-11, -19, 7, 6, deep);
  dot(-5, -7, '#ffbc43');
  box(-16, -25, 17, 3, deep);
  box(-15, -25, 16, 1, '#ac875b');
  // Gallery, rails and a glazed lantern.
  poly([-26, -114, 26, -114, 18, -105, -17, -105], deep);
  box(-23, -112, 43, 3, '#45576d');
  box(-22, -112, 29, 2, '#82949f');
  box(-15, -140, 31, 27, deep);
  box(-13, -139, 26, 23, '#245374');
  box(-12, -139, 12, 22, '#73c1d9');
  box(-11, -138, 3, 12, '#b6f4ff');
  oval(-1, -127, 6, 7, '#ffe48a');
  oval(-2, -128, 3, 5, '#fffde9');
  for (let i = -14; i < 16; i += 7) box(i, -139, 2, 25, deep);
  box(-27, -116, 54, 4, deep);
  box(-26, -116, 35, 1, '#a8b5b9');
  for (let i = -25; i <= 25; i += 5) box(i, -126, 1, 10, deep);
  box(-26, -126, 53, 2, deep);
  box(-26, -121, 52, 1, deep);
  box(-17, -141, 35, 4, deep);
  poly([-18, -142, -13, -150, 0, -156, 13, -150, 18, -142], deep);
  poly([-17, -142, -12, -149, 0, -155, 12, -149, 16, -142], '#a1262c');
  poly([-17, -142, -12, -149, 0, -155, 6, -149, 9, -142], '#e73523');
  poly([-15, -143, -12, -148, -1, -154, -6, -144], '#ff7542');
  box(-19, -143, 39, 3, deep);
  box(-18, -143, 26, 1, '#ff5636');
  box(-2, -159, 5, 5, deep);
  box(0, -171, 1, 14, deep);
  dot(0, -171, '#fff');
  // Keeper's cottage
  box(20, -29, 48, 31, deep);
  box(21, -28, 46, 26, '#daa575');
  box(21, -28, 25, 29, '#fff7d2');
  box(57, -49, 7, 18, '#69353a');
  box(58, -48, 3, 10, '#cd5e44');
  box(55, -50, 10, 3, '#47353b');
  poly([15, -27, 32, -45, 57, -45, 73, -26], deep);
  poly([18, -28, 32, -44, 56, -44, 70, -28], '#df492d');
  for (let i = 0; i < 5; i++) line(33 + i * 3, -43 + i * 3, 55 + i * 3, -43 + i * 3, '#ad362c');
  poly([19, -27, 32, -41, 45, -27, 45, -20, 20, -20], '#fff4cf');
  line(15, -28, 32, -45, deep, 2);
  line(32, -45, 47, -28, deep, 2);
  line(47, -28, 72, -28, deep, 2);
  line(16, -29, 32, -45, '#ff8e55');
  box(31, -34, 4, 5, deep);
  box(28, -17, 9, 18, '#654034');
  for (let i of [23, 39, 51, 61]) {
    box(i, -19, 5, 9, deep);
    box(i + 1, -18, 2, 4, '#61a8c7');
  }
  g.restore();
}
