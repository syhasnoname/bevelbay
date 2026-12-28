// Original artwork. All coordinates below are in whole pixels on small canvases.
const pixels = (() => {
  function paper(w, h, label) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    if (label) {
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', label);
    } else canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    function box(x, y, width, height, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), width, height);
    }
    function oval(x, y, rx, ry, color) {
      for (let i = -ry; i <= ry; i++) {
        const r = Math.round(rx * Math.sqrt(1 - (i * i) / (ry * ry)));
        box(x - r, y + i, r * 2 + 1, 1, color);
      }
    }
    function spark(x, y, c) {
      box(x - 2, y, 5, 1, c);
      box(x, y - 3, 1, 7, c);
      box(x - 1, y - 1, 3, 3, c);
    }
    return { canvas, ctx, box, oval, spark };
  }

  // Lettering for the greeting. The second pass adds a block-print shadow.
  const glyphs = {
    H: [33, 33, 33, 63, 33, 33, 33],
    e: [0, 0, 14, 17, 31, 16, 15],
    l: [6, 2, 2, 2, 2, 2, 7],
    o: [0, 0, 14, 17, 17, 17, 14],
    ',': [0, 0, 0, 0, 0, 3, 3, 1, 2],
    W: [257, 257, 257, 273, 273, 170, 68],
    r: [0, 0, 23, 24, 16, 16, 16],
    d: [1, 1, 15, 17, 17, 17, 15],
    '!': [1, 1, 1, 1, 1, 0, 1],
    ' ': [0],
  };
  function greeting(box, spark) {
    const cells = [];
    let x = 0;
    for (const letter of 'Hello, World!') {
      const rows = glyphs[letter];
      const width = letter === ' ' ? 3 : Math.max(...rows).toString(2).length;
      rows.forEach((row, y) => {
        for (let i = 0; i < width; i++) if (row & (1 << i)) cells.push([x + 3 * (width - 1 - i), y * 3]);
      });
      x += width * 3 + 5;
    }
    const left = Math.round((405 - x) / 2);
    for (const [dx, dy, w, h, c] of [
      [2, 3, 5, 5, '#175393'],
      [-1, -1, 6, 5, '#184982'],
      [0, 0, 4, 3, '#fffef1'],
    ]) {
      for (const [i, j] of cells) box(left + i + dx, 31 + j + dy, w, h, c);
    }
    for (const [x, y] of [
      [left - 13, 41],
      [left - 5, 28],
      [406 - left, 35],
      [414 - left, 48],
      [239, 20],
    ]) {
      spark(x, y, '#fff39a');
      box(x, y, 1, 1, 'white');
    }
  }

  const palettes = [
    [
      '#348df4',
      '#66cafa',
      '#cbf6ff',
      '#ffffff',
      '#bdeaff',
      '#92d4ff',
      '#478ad0',
      '#156cc4',
      '#129ae3',
      '#32d5ed',
      '#c5ffff',
    ],
    [
      '#7767bf',
      '#ff9690',
      '#ffe589',
      '#fff1b4',
      '#ffb08c',
      '#fa8b8a',
      '#9562a0',
      '#694fa8',
      '#bb759d',
      '#f99087',
      '#ffe09d',
    ],
    [
      '#121841',
      '#263479',
      '#797bcd',
      '#a1a1ed',
      '#545eb3',
      '#40468a',
      '#343777',
      '#181f58',
      '#21367a',
      '#3762ae',
      '#85e4ff',
    ],
  ];
  function coast(phase = 0, headline = false) {
    const { canvas, box, oval, spark, ctx } = paper(
      400,
      108,
      headline ? 'Hello, World! 海边的红白灯塔' : ['晴空之下', '落日余晖', '星夜航标'][phase],
    );
    let seed = 197;
    const rand = (n) => Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n);
    const [sky, mid, haze, white, shade, cloudBase, hill, deep, blue, turquoise, foam] = palettes[phase];
    const gradient = ctx.createLinearGradient(0, 0, 0, 78);
    gradient.addColorStop(0, sky);
    gradient.addColorStop(0.68, mid);
    gradient.addColorStop(1, haze);
    box(0, 0, 400, 108, gradient);
    if (phase === 2) {
      for (let i = 0; i < 105; i++) box(rand(400), rand(62), 1, 1, '#fdf7ec');
      for (let i = 0; i < 7; i++) spark(rand(360), rand(52), '#fcffd9');
      oval(208, 30, 11, 11, '#fffbcf');
      oval(213, 26, 10, 10, '#202965');
    } else if (phase === 1) oval(191, 66, 17, 17, '#fffbbc');

    function cloud(x, y, size) {
      const puffs = [];
      for (let i = -size; i <= size; i += 3) {
        const r = 2 + rand(4) + Math.floor((size - Math.abs(i)) * (0.13 + rand(23) / 100));
        puffs.push([x + i, y - rand(r) - r / 2, r]);
      }
      for (const [cx, cy, r] of puffs) oval(cx, cy, r + 3, r, shade);
      for (const [cx, cy, r] of puffs) oval(cx - 2, cy - 2, r, r, white);
      box(x - size - 4, y, 2 * size + 8, 2, cloudBase);
      for (let i = 0; i < 8; i++)
        box(x - size - 9 + rand(2 * size), y + rand(4) - 2, rand(16) + 2, 1, white);
    }
    cloud(1, 48, 53);
    cloud(380, 42, 42);
    cloud(61, 62, 27);
    cloud(308, 65, 32);
    cloud(131, 70, 20);
    cloud(234, 72, 26);
    cloud(24, 14, 11);
    cloud(289, 15, 9);
    for (let i = 0; i < 24; i++) box(rand(400), 65 + rand(10), rand(21) + 2, 1, white);
    for (const [x, y] of [
      [71, 27],
      [80, 21],
      [273, 59],
      [283, 56],
      [163, 63],
    ]) {
      for (let i = -3; i <= 3; i++)
        box(x + i, y + (Math.abs(i) < 2 ? 1 : 0), 1, 1, phase === 2 ? white : '#215684');
      box(x, y + 2, 1, 1, '#215684');
    }
    // Distant headlands and wave crests
    for (let x = 0; x < 400; x++) {
      const h = Math.max(
        0,
        Math.floor(16 - Math.min(x, 400 - x) / 9 + 2 * Math.sin(x / 6) + Math.sin(x * 0.4)),
      );
      box(x, 79 - h, 1, h, hill);
    }
    box(0, 78, 400, 30, deep);
    box(0, 82, 400, 26, blue);
    box(0, 98, 400, 10, turquoise);
    for (let i = 0; i < 430; i++) {
      const x = rand(400),
        y = 79 + rand(29);
      const lit = phase && Math.abs(x - (phase === 1 ? 190 : 208)) < rand(28);
      box(x, y, rand(9) + 1, 1, lit ? '#fff9b3' : [foam, deep, turquoise, blue, foam][rand(5)]);
    }
    for (const [x, y] of [
      [89, 82],
      [125, 99],
      [204, 89],
      [286, 85],
      [165, 80],
    ])
      spark(x, y, '#fffce1');
    function sail(x, y, r) {
      box(x, y - r, 1, r, '#173e71');
      for (let i = 1; i < r - 1; i++) {
        const w = Math.ceil(i * 0.57);
        box(x - w, y - r + i, w, 1, '#fffcea');
        box(x + 1, y - r + i, Math.ceil(i * 0.32), 1, shade);
      }
      box(x - 7, y, 14, 1, '#6b3749');
      box(x - 5, y + 1, 10, 1, '#243762');
      box(x, y - r, 4, 2, '#ff5849');
      box(x - 3, y + 2, 12, 1, foam);
    }
    sail(106, 90, 14);
    sail(254, 81, 8);
    const ink = '#183056',
      red = '#ef4539',
      darkRed = '#9f3450',
      sun = '#fffbe3';
    function house(x, y) {
      box(x, y - 8, 19, 9, ink);
      box(x + 1, y - 7, 17, 8, sun);
      box(x + 10, y - 7, 8, 8, '#a5bbce');
      box(x + 14, y - 16, 3, 8, ink);
      for (let i = 0; i < 7; i++) {
        box(x + 5 - i, y - 14 + i, 11 + 2 * i, 1, ink);
        box(x + 6 - i, y - 13 + i, 9 + 2 * i, 1, red);
        box(x + 6 - i, y - 13 + i, 2, 1, '#ffab48');
      }
      box(x + 4, y - 5, 3, 6, ink);
      box(x + 12, y - 5, 3, 3, ink);
      if (phase) box(x + 12, y - 5, 2, 2, '#ffdb66');
    }
    // Lighthouse, lantern room, lantern rail and striped masonry.
    const cx = 337;
    box(cx, 10, 1, 10, ink);
    box(cx - 1, 10, 3, 2, red);
    for (let i = 0; i < 7; i++) {
      box(cx - 1 - i, 15 + i, 3 + 2 * i, 1, ink);
      if (i) box(cx - i, 15 + i, i * 2, 1, red);
    }
    box(cx - 9, 21, 19, 2, ink);
    box(cx - 6, 22, 13, 10, ink);
    for (let i = -4; i <= 2; i += 3) box(cx + i, 23, 2, 7, phase ? '#ffec71' : '#bdfaff');
    for (let i = 0; i < 5; i++) box(cx - 10 + 5 * i, 28, 1, 5, ink);
    box(cx - 10, 28, 21, 1, ink);
    box(cx - 11, 32, 23, 3, ink);
    for (let i = 0; i < 43; i++) {
      const r = 7 + Math.floor(i / 10);
      const stripe = (i >= 9 && i < 18) || (i >= 29 && i < 38);
      box(cx - r, 35 + i, r * 2 + 1, 1, ink);
      box(cx - r + 1, 35 + i, r * 2 - 1, 1, stripe ? red : sun);
      box(cx + 3, 35 + i, r - 3, 1, stripe ? darkRed : '#9cbbda');
      box(cx - r + 1, 35 + i, 2, 1, stripe ? '#ff925c' : '#fff');
    }
    for (let i = 0; i < 3; i++) box(cx - 2, 37 + i * 10, 3, 5, ink);
    box(cx - 3, 68, 6, 9, ink);
    if (phase) {
      ctx.fillStyle = '#fff48d66';
      ctx.beginPath();
      ctx.moveTo(331, 24);
      ctx.lineTo(185, 5);
      ctx.lineTo(185, 48);
      ctx.lineTo(331, 28);
      ctx.fill();
    }
    house(350, 76);
    const greens =
      phase === 2
        ? ['#15224d', '#203b5b', '#214d69', '#46638b']
        : ['#123e48', '#137451', '#59b638', '#b5e543'];
    for (const [x, y] of [
      [317, 77],
      [379, 76],
      [390, 75],
      [399, 74],
      [303, 80],
      [4, 70],
      [22, 72],
      [47, 78],
    ]) {
      const h = 12 + rand(11);
      for (let i = 0; i < h; i++) {
        const r = Math.floor(i * 0.26) + rand(2);
        box(x - r, y - h + i, r * 2 + 1, 1, greens[0]);
        box(x - r, y - h + i, r, 1, greens[1]);
      }
    }
    for (let x = 0; x < 400; x++) {
      if (x > 69 && x < 281) continue;
      const y =
        Math.floor(x < 70 ? 68 + x * 0.33 : 73 + Math.max(0, 320 - x) * 0.44 + Math.sin(x / 11) * 1.7) +
        rand(3);
      box(x, y, 1, 92 + rand(4) - y, ink);
      box(x, y + 3, 1, rand(8) + 2, '#446180');
      box(x, y, 1, 3 + rand(4), greens[1]);
      box(x, y, 1, 1 + rand(3), greens[2]);
      if (rand(2)) box(x, y, 1, 1, greens[3]);
    }
    // Wildflowers along the foreground.
    for (let x = 0; x < 400; x++) {
      const y = Math.floor(Math.min(85 + x * 0.34, 83 + (400 - x) * 0.27) + Math.sin(x / 8) * 2);
      box(x, y, 1, 32, greens[0]);
      for (let i = 0; i < 10; i++)
        box(x, y + rand(23) - rand(5), rand(4) + 1, rand(3) + 1, greens[rand(4)]);
      if (!rand(3)) {
        const fy = y + rand(18);
        box(x, fy, 1, 5, greens[2]);
        box(x - 1, fy, 3, 2, ['#fffdf0', '#ffcb32', '#ff9077'][rand(3)]);
        box(x, fy - 1, 1, 1, 'white');
      }
    }
    if (phase) box(0, 0, 400, 108, phase === 1 ? '#ff522215' : '#16154d33');
    if (headline) greeting(box, spark);
    return canvas;
  }

  function portrait() {
    const { canvas, box, oval, spark } = paper(56, 56, '戴着蓝色耳机的像素头像');
    const ink = '#171930',
      hair = '#302941',
      lit = '#554059',
      skin = '#ffdbab',
      shadow = '#ed966e';
    const blue = '#2870e0',
      navy = '#234294',
      pale = '#6cd6ff';
    const band = (x, y, h, c) => box(x, y, 56 - 2 * x, h, c);
    band(0, 0, 56, '#86dfff');
    for (const [x, y] of [
      [1, 19],
      [48, 10],
      [9, 33],
      [47, 38],
    ]) {
      oval(x, y, 6, 4, '#fffdf2');
      box(x - 9, y, 18, 5, '#fffdf2');
    }
    spark(7, 7, '#fff190');
    spark(49, 24, 'white');
    oval(28, 55, 20, 11, ink);
    oval(28, 55, 18, 9, blue);
    band(14, 44, 6, ink);
    band(16, 45, 4, pale);
    band(18, 44, 6, blue);
    band(22, 42, 9, ink);
    band(24, 43, 6, shadow);
    band(26, 49, 3, skin);
    box(20, 51, 2, 5, 'white');
    box(34, 51, 2, 5, 'white');
    oval(28, 24, 20, 20, ink);
    oval(28, 23, 18, 17, hair);
    band(8, 21, 16, ink);
    band(11, 32, 8, ink);
    band(14, 36, 6, ink);
    band(17, 40, 4, ink);
    band(21, 44, 2, ink);
    band(14, 21, 17, shadow);
    band(16, 24, 16, skin);
    band(18, 37, 5, skin);
    band(21, 38, 5, skin);
    band(23, 42, 2, shadow);
    for (const x of [20, 33]) {
      box(x - 1, 28, 5, 1, hair);
      box(x, 30, 3, 6, ink);
      box(x, 30, 1, 2, 'white');
      box(x, 35, 3, 1, '#88444b');
      box(x < 25 ? 16 : 36, 36, 5, 2, '#ff9080');
    }
    box(25, 38, 2, 1, ink);
    box(27, 39, 3, 1, ink);
    box(30, 38, 2, 1, ink);
    // Tousled fringe, sideburns and headphones
    for (const [x, y, w, h] of [
      [10, 16, 35, 5],
      [11, 17, 6, 14],
      [15, 21, 5, 5],
      [19, 19, 5, 4],
      [23, 19, 5, 7],
      [26, 19, 4, 5],
      [34, 19, 5, 5],
      [38, 19, 5, 9],
      [7, 19, 5, 4],
      [37, 10, 6, 4],
      [22, 3, 8, 3],
      [19, 2, 4, 2],
    ]) {
      box(x, y, w, h, ink);
      box(x + 1, y, w - 1, h - 2, hair);
    }
    for (const [x, y, w] of [
      [14, 15, 5],
      [17, 13, 6],
      [19, 12, 6],
      [25, 11, 3],
      [31, 12, 5],
      [35, 14, 3],
      [23, 17, 3],
    ])
      box(x, y, w, 2, lit);
    for (let i = 0; i < 2; i++) {
      const x = i ? 40 : 6;
      box(x + 2, 24, 6, 16, ink);
      box(x, 26, 10, 12, ink);
      box(x + 2, 26, 6, 11, navy);
      box(x + 2, 27, 5, 8, blue);
      box(x + 2, 27, 2, 7, pale);
      box(x + 3, 25, 4, 2, pale);
      box(x + 4, 29, 2, 5, '#ceedff');
      for (let j = 0; j < 13; j++) {
        const dx = Math.round(Math.sqrt(1 - (j * j) / 169) * 18);
        box(27 + (i ? dx : -dx), 22 - j, 3, 2, ink);
      }
    }
    band(22, 8, 2, ink);
    return canvas;
  }

  function cat() {
    const { canvas, box } = paper(46, 24);
    const rows = [
      '     ##          ##',
      '     #w#        #w#       ########',
      '    #wpw#      #wpw#   ###wwwwwwww##',
      '    #wppw######wppw####wwwwwooowwwww##',
      '    #wwwwwoooowwwwww#wwwwwwwooowwwwwww#',
      '   #wwwwwwoooowwwwwww#wwwwwwwwwwwwwwwww#',
      '  #wwwwwwwwoowwwwwwwww#wwwwwwwwwwwwwwww#',
      '  #wwwwwwwwwwwwwwwwwww#wwwwwwwwwwwwwwwww#',
      ' ##www###wwwwww###wwww#wwwwwwwwwwwwwwwww#',
      '  #wwpwwwww#wwwwwwpwww#wwwwwwwwwwwwwwwww#',
      '  #wpppwwwwwwwwwwpppww#wwwwwwww########w#',
      ' ##wwwwwwwwwwwwwwwwwww#wwwwww##ooooowww##',
      '   #ssswwwwwwwwwwwsss#wwwwww#ooosssssss#',
      '  #www#ssssssssss#www#ssssss#ssss#######',
      '  ###############################',
    ];
    rows.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c !== ' ')
          box(
            x + 1,
            y + 9,
            1,
            1,
            { '#': '#142034', w: '#fff9e5', s: '#c9baa9', o: '#f9914a', p: '#ffad95' }[c],
          );
      }),
    );
    return canvas;
  }

  function globe(size) {
    const { canvas, box, oval } = paper(16, 16);
    oval(8, 8, 7, 7, '#102655');
    oval(8, 8, 6, 6, '#0754cb');
    oval(7, 6, 5, 4, '#309cff');
    for (const [x, y, w, h] of [
      [4, 4, 5, 2],
      [3, 6, 3, 2],
      [6, 7, 2, 2],
      [7, 9, 4, 2],
      [8, 11, 2, 3],
      [12, 5, 2, 4],
    ])
      box(x, y, w, h, '#87df38');
    box(5, 3, 3, 1, 'white');
    box(4, 4, 1, 1, 'white');
    canvas.style.width = size + 'px';
    return canvas;
  }
  return { portrait, coast, cat, globe };
})();
