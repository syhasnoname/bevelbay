// Little pixel wordmark, shared by the README and the startup screen.
function wordmark() {
  const canvas = document.createElement('canvas');
  canvas.width = 51;
  canvas.height = 11;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Yi OS 98');
  const ctx = canvas.getContext('2d');
  const glyphs = [
    [0, [99, 99, 99, 54, 28, 28, 28, 28, 28]],
    [8, [6, 6, 0, 14, 6, 6, 6, 6, 15]],
    [16, [62, 119, 99, 99, 99, 99, 99, 119, 62]],
    [24, [63, 115, 96, 112, 62, 7, 3, 103, 126]],
    [35, [62, 119, 99, 119, 63, 3, 3, 7, 62]],
    [43, [62, 119, 99, 119, 62, 119, 99, 119, 62]],
  ];
  for (const offset of [1, 0])
    for (const [x, rows] of glyphs) {
      ctx.fillStyle = offset ? '#aec3e8' : x > 30 ? '#285fea' : '#102151';
      rows.forEach((bits, y) => {
        for (let b = 0; b < 7; b++)
          if (bits & (1 << b)) ctx.fillRect(offset + x + (x === 8 ? 3 : 6) - b, y + offset, 1, 1);
      });
    }
  return canvas;
}

function startup(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const splash = document.createElement('button');
  splash.className = 'splash';
  splash.setAttribute('aria-label', '跳过开机动画');
  splash.append(wordmark());
  const progress = document.createElement('i');
  splash.append('Personal Edition', progress);
  root.append(splash);
  const skip = () => splash.remove();
  splash.onclick = skip;
  root.addEventListener('keydown', skip, { once: true, capture: true });
  setTimeout(skip, 1050);
}

// Add original shortcut sprites without changing BevelBay's files.
function installIcons() {
  const base = BevelBay.icon;
  const sprites = {
    drive: [
      '................',
      '................',
      '....###########.',
      '...#wwwwwwwwwg#.',
      '...#wgggggggggs#',
      '..#wgggggggggss#',
      '..#wgggggggggss#',
      '.#wgggggggggsss#',
      '.############ss#',
      '.#wwwwwwwwwgs#s#',
      '.#gggggggggss#s#',
      '.#geeggggggss##.',
      '.#sssssssssss#..',
      '.#############..',
    ],
    floppy: [
      '..#############.',
      '.#bb#wwwwwgg#b#.',
      '.#bb#wgg##gg#b#.',
      '.#bb#wgg##gg#b#.',
      '.#bb#wgg##gg#b#.',
      '.#bb#ggggggs#b#.',
      '.#bbb#######bb#.',
      '.#bbbbbbbbbbbb#.',
      '.#b##########b#.',
      '.#b#wwwwwwww#b#.',
      '.#b#wssssssw#b#.',
      '.#b#wwwwwwww#b#.',
      '.#b#wssssssw#b#.',
      '.#b#wwwwwwww#b#.',
      '.#b#pppppppp#b#.',
      '.##############.',
    ],
    cd: [
      '......####......',
      '....##wwcg##....',
      '...#ggwwcggg#...',
      '..#soggwcgggg#..',
      '.#gsyyggcggwwg#.',
      '.#gggyggggwwgs#.',
      '#wwggg####ggggg#',
      '#ggggg#..#ggwwg#',
      '#gcggg#..#ggggg#',
      '#ggwgg####gwwws#',
      '.#wwgggggyyggs#.',
      '.#wgggcgggyys##.',
      '..#ggccggggos#..',
      '...#gcggggss#...',
      '....##ssss##....',
      '......####......',
    ],
    panel: [
      '................',
      '..#####.........',
      '.#wwwwg#........',
      '.#ggggg########.',
      '.##############.',
      '.#bbbbbbbbbbbb#.',
      '.#wwwwwwwwwwww#.',
      '.#wggs###g##wg#.',
      '.#wgsggggsgswg#.',
      '.#wgs###gs#swg#.',
      '.#wgggggggggwg#.',
      '.#wb#sw#go#gwg#.',
      '.#wgggw#ggggwg#.',
      '.#gggggggggggg#.',
      '.##############.',
    ],
    printer: [
      '....##########..',
      '....#wwwwwwww#..',
      '....#wssssssw#..',
      '....#wwwwwwww#..',
      '...##wssssssw##.',
      '..#w#wwwwwwww#s#',
      '.#ww#########ss#',
      '#wwwwwwwwwwwwss#',
      '#############gs#',
      '#wgggggggggg#ss#',
      '#weggggggggg#s#.',
      '#s#########s##..',
      '.##wwwwwww##....',
      '..#wsssssw#.....',
      '.#wwwwwww#......',
      '.########.......',
    ],
    tiles: [
      '................',
      '.##############.',
      '.#bbbbbbbbbbbb#.',
      '.#wwwwwwwwwwww#.',
      '.#wcccwwwoooww#.',
      '.#wcbbwwwoyyww#.',
      '.#wbbbwwwooyww#.',
      '.#wwwwwwwwwwww#.',
      '.#wwwwwwwwwwww#.',
      '.#woyywwwcccww#.',
      '.#woyywwwcbbww#.',
      '.#wooywwwbbbww#.',
      '.#wwwwwwwwwwww#.',
      '.##############.',
    ],
    list: [
      '................',
      '.##############.',
      '.#bbbbbbbbbbbb#.',
      '.#wwwwwwwwwwww#.',
      '.#wccwwwwwwwww#.',
      '.#wbbww#####ww#.',
      '.#wwwwwwwwwwww#.',
      '.#wyywwwwwwwww#.',
      '.#wooww#####ww#.',
      '.#wwwwwwwwwwww#.',
      '.#wccwwwwwwwww#.',
      '.#wbbww#####ww#.',
      '.#wwwwwwwwwwww#.',
      '.##############.',
    ],
    ie: [
      '..........ccccc.',
      '.......cccc...c.',
      '.....bbbbbbb..c.',
      '...bbccccccbbc..',
      '..bbcbbbbbccbb..',
      '.bbcbb...bbcbbb.',
      '.bcbb...c..bcbb.',
      'bbbbbbbbbbbbbbb.',
      'bbbbbbbbbbbbbcb.',
      'bbbcc...........',
      '.bcbc......bbb..',
      '..bbbbb..bcbbb..',
      '.c.bbbbbbbbbb...',
      'c....bbbbbb.....',
      'c...cc..........',
      'cccc............',
    ],
    bilibili: [
      '....pp....pp....',
      '.....pp..pp.....',
      '.pppppppppppppp.',
      'pppppppppppppppp',
      'pp............pp',
      'pp............pp',
      'pp...p....p...pp',
      'pp..pp....pp..pp',
      'pp..p......p..pp',
      'pp............pp',
      'pp............pp',
      'pp............pp',
      'pppppppppppppppp',
      '.pppppppppppppp.',
      '...pp......pp...',
      '................',
    ],
    github: [
      '.....######.....',
      '...##########...',
      '..############..',
      '.###..####..###.',
      '.###........###.',
      '###..........###',
      '###..........###',
      '###..........###',
      '####........####',
      '#####......#####',
      '#..####..#######',
      '.##.##....#####.',
      '.##.......#####.',
      '..####....####..',
      '...###....###...',
      '.....#....#.....',
    ],
    readme: [
      '..##########....',
      '..#wwwwwwww##...',
      '..#wwwwwwww#w#..',
      '..#wwwwwwww####.',
      '..#wwwwwwwwwww#.',
      '..#wbbbbbbbcww#.',
      '..#wwwwwwwwwww#.',
      '..#wgggggggggw#.',
      '..#wwwwwwwwwww#.',
      '..#wgggggggwww#.',
      '..#wwwwwwwwwww#.',
      '..#wgggggggggw#.',
      '..#wwwwwwwwwww#.',
      '..#wgggggwwwww#.',
      '..#wwwwwwwwwww#.',
      '..#############.',
    ],
    amp: [
      '.........######.',
      '........#wyyyo#.',
      '.......#wyyyo#..',
      '......#wyyyo#...',
      '.....#wyyyo#....',
      '....#wyyyo#.....',
      '...#wyyyy######.',
      '..#wyyyyyyyyy#..',
      '.######oyyyo#...',
      '......#oyyo#....',
      '.....#oyyo#.....',
      '....#oyyo#......',
      '...#oyo#........',
      '..#oo#..........',
      '.#o#............',
      '.#..............',
    ],
    bin: [
      '.....######.....',
      '..###wwwwww###..',
      '.#wwggggggggww#.',
      '.#ggwwwwwwwwgg#.',
      '..#wggggggggs#..',
      '..#wwgggegggs#..',
      '..#wwggeegggs#..',
      '..#wwgeggeggs#..',
      '..#wwgggggegs#..',
      '..#wwgeegeegs#..',
      '..#wwgggegggs#..',
      '...#wggggggs#...',
      '...#wggggggs#...',
      '...#wwgggggs#...',
      '....###sss##....',
      '.......###......',
    ],
  };
  const colors = {
    '#': '#0b1736',
    g: '#c5d4d8',
    s: '#7897aa',
    b: '#0652cf',
    p: '#ed5188',
    w: '#fff',
    y: '#ffca17',
    o: '#ed6109',
    c: '#6ed7ea',
    e: '#067e69',
  };
  BevelBay.icon = (id, size = 16) => {
    if (id === 'web') return pixels.globe(size);
    if (!sprites[id]) return base(id, size);
    const el = document.createElement('canvas');
    el.width = el.height = 16;
    el.style.width = size + 'px';
    el.style.height = size + 'px';
    el.setAttribute('aria-hidden', 'true');
    const ctx = el.getContext('2d');
    sprites[id].forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (colors[c]) {
          ctx.fillStyle = colors[c];
          ctx.fillRect(x, y, 1, 1);
        }
      }),
    );
    return el;
  };
}
