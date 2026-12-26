// BevelBay · an original, static backdrop for the album settings example.
// The form and its theme are independent of this decorative canvas.
(() => {
  'use strict';
  const canvas = document.querySelector('canvas[data-meadow]');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const width = canvas.width = 1440;
  const height = canvas.height = 900;
  let seed = 15277;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const grid = Float32Array.from({length: 65536}, random);
  const sample = (x, y) => grid[(x & 255) + ((y & 255) << 8)];
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = t => Math.max(0, Math.min(1, t));
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    let u = x - i, v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    return mix(mix(sample(i, j), sample(i + 1, j), u),
      mix(sample(i, j + 1), sample(i + 1, j + 1), u), v);
  }

  const clouds = [
    [30, 148, 212, 62], [195, 123, 89, 46], [420, 57, 185, 41], [903, 180, 254, 83],
    [1420, 93, 184, 55], [1140, 307, 253, 62], [1281, 273, 122, 65],
    [169, 335, 344, 67], [234, 298, 102, 59], [610, 490, 690, 71], [1360, 441, 302, 50]
  ];
  const ridge = x => 581 - 87 * Math.cos((x - 30) / 335) + 20 * Math.cos(x / 146);
  const rise = x => 711 + 83 * Math.sin(x / 310) - 29 * Math.sin(x / 185);
  const pixels = ctx.createImageData(width, height);
  for (let x = 0; x < width; x++) {
    const back = ridge(x), front = rise(x);
    const cape = 555 - 60 * Math.sin(x / 308) - noise(x / 140, 7) * 63 - noise(x / 28, 5) * 12;
    for (let y = 0; y < height; y++) {
      let r, g, b;
      if (y < back) {
        let shade = 0;
        for (const [cx, cy, rx, ry] of clouds) {
          shade = Math.max(shade, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2);
        }
        const n = noise(x / 91, y / 65) * .6 + noise(x / 42, y / 26) * .26 +
          noise(x / 19, y / 17) * .12 + noise(x / 9, y / 7) * .06 + noise(x / 4, y / 3) * .04;
        const mist = clamp((shade * .57 + n - .73) * 3.3);
        const day = clamp(.1 + y / 740);
        const light = 255 - 65 * clamp(1.07 - n * 1.4);
        r = mix(9 + day * day * 177, light - 4, mist);
        g = mix(75 + day * 156, light + 5, mist);
        b = mix(193 + day * 68, light + 19, mist);
        if (y > cape) { r = 97; g = 166; b = 190; }
        if (y > 529) {
          const ripple = noise(x / 28, y / 2) * 23;
          r = 31 + ripple; g = 169 + ripple - (y - 529) / 3; b = 207 + ripple;
        }
      } else {
        const detail = noise(x / 208, y / 72);
        if (y < front) {
          const sun = clamp(.55 + (y - back) / 300 - 1.08 * x / width + .54 * detail);
          r = 35 + sun * 112; g = 98 + sun * 94; b = 36 + sun * 6;
        } else {
          const sun = clamp(.62 + .18 * Math.cos(x / 126) + .64 * detail +
            .1 * noise(x / 99, y / 13) - (y - front) / 266);
          r = 16 + sun * 143; g = 90 + sun * 109; b = 17 + sun * 5;
        }
      }
      const i = (y * width + x) * 4;
      const grain = (random() - .5) * (y < back ? 4 : 10 + 58 * (y / height) ** 4);
      pixels.data[i] = r + grain;
      pixels.data[i + 1] = g + grain;
      pixels.data[i + 2] = b + grain;
      pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);

  for (const x of [1033, 1261]) {
    const y = x === 1033 ? 560 : 595;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#fffcf1';
    ctx.fill(new Path2D('M0 -22V0H-11ZM2 -17 9 0H2Z'));
    ctx.fillStyle = '#234668';
    ctx.fill(new Path2D('M-13 1H12L8 4H-8Z'));
    ctx.restore();
  }

  for (const [x, size] of [[92, 30], [112, 42], [1240, 21], [1284, 45], [1314, 24], [1350, 37]]) {
    const y = rise(x) + 8;
    ctx.fillStyle = '#43582a';
    ctx.fillRect(x - 1.5, y - size, 3, size);
    for (let i = 0; i < 70; i++) {
      const t = random(), dx = (random() - .5) * size * .41 * Math.sin(3 * t);
      ctx.fillStyle = dx < 0 ? '#36600e' : '#183d22';
      ctx.beginPath();
      ctx.ellipse(x + dx, y - size * t - 7, size * .065, size * .125, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let i = 0; i < 11000; i++) {
    const x = random() * width, y = rise(x) + random() * 275;
    ctx.fillStyle = i % 43 === 0 ? '#fffc9c' : 'rgba(45,87,12,.25)';
    ctx.fillRect(x, y, i % 43 === 0 ? 2 : 1, random() * 5);
  }
})();
