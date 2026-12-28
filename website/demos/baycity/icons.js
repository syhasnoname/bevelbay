'use strict';
// Toolbar, title and status sprites drawn on a 20 by 20 pixel grid.
function sprite(id) {
  const old = g;
  g = surface(20, 20);
  const dark = '#131729',
    gold = '#ffcf28',
    blue = '#2465ba',
    white = '#fff',
    red = '#ed3423';
  const rect = (x, y, w, h, c) => {
    box(x, y, w, h, dark);
    box(x + 1, y + 1, w - 2, h - 2, c);
  };
  const stroke = (points, c, w = 1) => {
    for (let i = 2; i < points.length; i += 2)
      line(points[i - 2], points[i - 1], points[i], points[i + 1], c, w);
  };
  const head = (x, y, c, coat) => {
    oval(x, y, 4, 4, dark);
    oval(x, y, 3, 3, '#f5b47c');
    oval(x, y + 6, 5, 3, dark);
    oval(x, y + 6, 4, 2, coat);
    box(x - 3, y - 3, 6, 2, c);
    box(x - 3, y - 1, 1, 2, c);
    dot(x + 1, y, dark);
    dot(x + 2, y + 1, '#ffeed3');
  };
  switch (id) {
    case 'ship':
      box(7, 1, 2, 10, dark);
      box(8, 2, 5, 3, red);
      rect(3, 8, 13, 5, white);
      rect(6, 5, 8, 4, white);
      for (let i = 5; i < 16; i += 3) box(i, 9, 2, 2, blue);
      poly([0, 11, 11, 13, 19, 10, 15, 17, 4, 17], dark);
      poly([2, 12, 11, 14, 18, 11, 14, 16, 5, 16], red);
      for (let i = 0; i < 20; i++) box(i, 16 + (i % 4 < 2 ? 0 : 1), 1, 2, '#5ce4ff');
      break;
    case 'inspect':
      line(11, 11, 16, 16, dark, 4);
      line(12, 12, 17, 17, '#78441d', 2);
      line(12, 12, 17, 17, '#efa359');
      oval(7, 7, 7, 7, dark);
      oval(7, 7, 6, 6, '#98939a');
      oval(7, 7, 5, 5, dark);
      oval(7, 7, 4, 4, '#73c7f0');
      oval(6, 6, 3, 3, '#b5efff');
      line(4, 6, 6, 4, white, 2);
      break;
    case 'pan':
      poly(
        [
          2, 9, 5, 9, 5, 3, 7, 3, 8, 1, 11, 1, 12, 2, 14, 2, 15, 5, 18, 5, 18, 12, 15, 16, 15, 19, 7, 19, 7,
          16, 1, 11,
        ],
        dark
      );
      poly(
        [
          2, 10, 4, 10, 7, 12, 6, 4, 7, 4, 8, 9, 9, 2, 10, 2, 11, 9, 12, 3, 13, 3, 14, 10, 16, 6, 17, 6, 17,
          12, 14, 16, 14, 18, 8, 18, 8, 16,
        ],
        white
      );
      box(9, 16, 5, 1, '#78828f');
      line(16, 11, 14, 14, '#aaa');
      break;
    case 'road':
      poly([1, 13, 14, 1, 19, 5, 7, 19, 1, 17], dark);
      poly([1, 13, 14, 1, 19, 5, 7, 17], '#535965');
      line(1, 13, 13, 2, white);
      line(7, 16, 18, 5, '#b8bcc3');
      for (let i = 0; i < 3; i++) line(4 + i * 4, 14 - i * 4, 6 + i * 4, 12 - i * 4, gold);
      break;
    case 'home':
      rect(3, 8, 14, 10, '#ffe79e');
      rect(13, 2, 3, 6, '#a47651');
      poly([0, 9, 10, 1, 20, 10, 17, 11, 10, 5, 3, 11], dark);
      poly([1, 9, 10, 2, 18, 9, 17, 10, 10, 4, 3, 10], red);
      line(3, 8, 10, 2, '#ff7143');
      rect(6, 11, 4, 7, '#a75427');
      rect(11, 10, 4, 5, '#5cb5f3');
      break;
    case 'market':
      rect(2, 6, 16, 12, '#ffde9a');
      rect(4, 9, 12, 6, blue);
      box(1, 7, 18, 3, dark);
      for (let i = 0; i < 6; i++) box(1 + i * 3, 5, 3, 4, i % 2 ? white : red);
      rect(3, 1, 14, 5, blue);
      oval(9, 3, 3, 1, white);
      box(12, 2, 2, 3, white);
      dot(7, 3, dark);
      box(5, 12, 9, 2, '#88e2ed');
      break;
    case 'wind':
      oval(10, 17, 7, 2, '#338638');
      line(9, 7, 8, 16, dark, 3);
      line(10, 7, 10, 17, white);
      for (let p of [
        [9, 8, 9, 0, 11, 0, 12, 4, 10, 8],
        [9, 8, 18, 12, 16, 14, 12, 13],
        [9, 8, 4, 14, 1, 13, 4, 9],
      ]) {
        poly(p, white);
        stroke([...p, 9, 8], dark);
      }
      oval(9, 8, 2, 2, dark);
      oval(9, 8, 1, 1, red);
      break;
    case 'park':
      oval(10, 16, 9, 3, '#217c3b');
      oval(9, 16, 8, 2, '#89d543');
      rect(8, 9, 4, 9, '#a16122');
      for (let [x, y] of [
        [6, 8],
        [14, 8],
        [10, 5],
        [10, 9],
      ]) {
        oval(x, y, 5, 5, dark);
        oval(x, y, 4, 4, '#198234');
        oval(x - 1, y - 1, 3, 3, '#52bf21');
        box(x - 2, y - 3, 2, 2, '#bef043');
      }
      break;
    case 'erase':
      rect(7, 3, 9, 10, gold);
      rect(9, 5, 6, 6, '#86cfef');
      box(6, 2, 11, 2, dark);
      rect(3, 9, 15, 6, gold);
      rect(5, 13, 14, 5, '#696869');
      for (let i = 7; i < 18; i += 4) box(i, 15, 2, 2, dark);
      poly([1, 8, 4, 9, 6, 17, 0, 18], dark);
      box(2, 10, 2, 6, '#ffbd21');
      break;
    case 'undo':
      poly([1, 8, 9, 1, 9, 5, 15, 5, 19, 9, 19, 15, 13, 19, 14, 13, 11, 11, 9, 11, 9, 15], dark);
      poly([2, 8, 8, 3, 8, 6, 14, 6, 18, 9, 18, 15, 15, 17, 15, 12, 12, 10, 8, 10, 8, 13], '#196ad8');
      line(3, 8, 7, 5, '#98eaff');
      line(9, 6, 14, 6, '#89dcff');
      break;
    case 'save':
      rect(2, 1, 16, 18, '#283b98');
      rect(5, 1, 10, 7, '#ceced7');
      box(11, 2, 2, 5, dark);
      rect(4, 10, 12, 9, white);
      for (let i = 12; i <= 16; i += 2) box(6, i, 8, 1, '#9898ac');
      break;
    case 'budget':
    case 'cash':
      for (let [x, y] of [
        [13, 5],
        [6, 10],
      ])
        for (let i = 6; i >= 0; i -= 3) {
          oval(x, y + i + 2, 6, 3, dark);
          oval(x, y + i + 1, 5, 2, '#b27311');
          oval(x, y + i, 6, 3, dark);
          oval(x, y + i, 5, 2, gold);
          box(x - 3, y + i - 1, 4, 1, white);
          box(x, y + i, 3, 1, '#c48012');
        }
      break;
    case 'pop':
      head(13, 6, '#683017', '#d54736');
      head(6, 10, '#382319', blue);
      break;
    case 'graph':
      rect(1, 1, 18, 17, white);
      rect(3, 10, 4, 7, '#1a93ed');
      rect(8, 7, 4, 10, '#20c361');
      rect(13, 4, 4, 13, red);
      line(2, 8, 14, 2, '#102d78');
      break;
    case 'power':
      poly([11, 0, 17, 0, 12, 7, 17, 7, 5, 20, 8, 11, 3, 11], dark);
      poly([11, 1, 15, 1, 10, 8, 15, 8, 7, 17, 9, 10, 5, 10], gold);
      break;
    case 'mail':
      rect(1, 4, 18, 13, '#ffdb75');
      line(2, 5, 10, 11, dark);
      line(10, 11, 17, 5, dark);
      line(2, 4, 10, 10, white);
      line(2, 15, 6, 11, '#b68532');
      line(17, 15, 13, 11, '#b68532');
      box(9, 10, 3, 3, red);
      break;
    case 'flag':
      box(3, 1, 2, 18, dark);
      box(3, 1, 1, 18, white);
      poly([5, 1, 12, 3, 18, 1, 18, 11, 12, 13, 5, 10], dark);
      poly([5, 2, 12, 4, 17, 2, 17, 10, 12, 12, 5, 9], red);
      box(6, 3, 2, 6, '#ff9474');
      box(1, 17, 7, 2, dark);
      break;
    case 'sound':
    case 'mute':
      rect(1, 7, 6, 7, '#e69d27');
      poly([4, 7, 11, 1, 11, 19, 4, 13], dark);
      poly([4, 8, 10, 3, 10, 17, 4, 12], gold);
      line(5, 8, 9, 5, white);
      if (id === 'sound') {
        stroke([13, 7, 15, 9, 15, 12, 13, 14], dark);
        stroke([15, 4, 18, 7, 18, 14, 15, 17], dark);
      } else {
        line(12, 7, 18, 13, red, 2);
        line(18, 7, 12, 13, red, 2);
      }
      break;
    case 'calendar':
      rect(1, 3, 18, 16, white);
      box(2, 4, 16, 4, red);
      for (let i = 4; i < 18; i += 5) {
        box(i, 1, 2, 4, dark);
        box(i, 10, 2, 2, blue);
        box(i, 14, 2, 2, blue);
      }
      break;
    case 'pause':
      rect(4, 3, 5, 14, ink);
      rect(12, 3, 5, 14, ink);
      break;
    case 'play':
      poly([5, 2, 17, 10, 5, 18], dark);
      poly([6, 4, 15, 10, 6, 16], '#158035');
      break;
    case 'fast':
      for (let i of [2, 10]) poly([i, 3, i + 8, 10, i, 17], dark);
      break;
    case 'focus':
      rect(2, 2, 16, 16, '#ceef99');
      line(3, 15, 15, 3, blue, 2);
      box(8, 7, 5, 5, red);
      break;
    case 'lamp':
      rect(6, 4, 8, 6, '#6d9aba');
      poly([5, 4, 10, 0, 15, 4], red);
      rect(5, 8, 10, 11, white);
      box(6, 11, 8, 4, red);
      box(4, 8, 12, 2, ink);
      break;
    case 'job':
      rect(6, 3, 8, 6, '#ceb875');
      rect(1, 6, 18, 12, '#a45c33');
      box(2, 7, 16, 4, '#e49445');
      rect(8, 10, 4, 4, gold);
      break;
  }
  const result = g.canvas.toDataURL();
  g = old;
  return result;
}
const icons = {};
function icon(id, size = 20) {
  return (
    '<img draggable="false" alt="" width="' +
    size +
    '" height="' +
    size +
    '" src="' +
    (icons[id] ??= sprite(id)) +
    '">'
  );
}
function portrait() {
  const old = g;
  g = surface(36, 36);
  box(0, 0, 36, 36, '#74cbe2');
  box(0, 23, 36, 13, '#2199bd');
  box(0, 18, 36, 4, '#abebed');
  box(1, 16, 8, 2, ivory);
  box(28, 12, 9, 3, ivory);
  oval(17, 37, 17, 10, ink);
  oval(17, 38, 15, 10, '#244a77');
  poly([8, 28, 17, 36, 26, 27], ivory);
  box(12, 23, 10, 8, ink);
  box(14, 24, 7, 7, '#bb6340');
  oval(17, 17, 11, 12, ink);
  oval(18, 17, 9, 10, '#d07a4a');
  oval(20, 18, 7, 8, '#ffbc75');
  oval(9, 20, 3, 3, ink);
  oval(10, 20, 2, 2, '#e79458');
  box(11, 14, 2, 8, '#fff5d5');
  box(24, 16, 2, 4, ink);
  box(16, 16, 2, 4, ink);
  box(15, 15, 4, 1, '#764031');
  box(23, 15, 4, 1, '#764031');
  box(20, 20, 4, 2, '#d4733d');
  oval(19, 25, 8, 4, ink);
  oval(20, 26, 6, 3, '#bac7c2');
  oval(20, 24, 4, 2, '#7c422e');
  box(19, 24, 4, 1, ivory);
  for (let x of [17, 24]) oval(x, 22, 4, 1, ivory);
  oval(17, 8, 14, 6, ink);
  oval(17, 8, 13, 5, '#dadfc8');
  oval(18, 7, 12, 4, '#fffeea');
  box(7, 9, 22, 4, ink);
  oval(21, 12, 10, 2, ink);
  box(10, 10, 17, 1, '#d37616');
  oval(19, 8, 3, 3, ink);
  box(18, 7, 3, 3, '#ffc443');
  dot(19, 6, ivory);
  line(4, 33, 9, 30, '#ffce34', 2);
  line(26, 30, 31, 33, '#ffce34', 2);
  const url = g.canvas.toDataURL();
  g = old;
  return url;
}
