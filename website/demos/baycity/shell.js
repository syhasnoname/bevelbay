'use strict';
const desk = BevelBay.createDesktop($('desktop'), { locale: 'zh-CN' });
// BevelBay opens shortcuts on the first click. Keep a second mouse click
// at that same position from activating whatever the new window placed there.
let launchedAt;
function guardLaunch(event) {
  if (event.pointerType === 'touch' || (event.type === 'click' && !event.detail)) return;
  if (event.type === 'click' && event.detail && event.target.closest('.rui-shortcut')) {
    launchedAt = { x: event.clientX, y: event.clientY, t: event.timeStamp };
    return;
  }
  if (!launchedAt || event.button !== 0) return;
  if (
    event.timeStamp - launchedAt.t > 500 ||
    Math.hypot(event.clientX - launchedAt.x, event.clientY - launchedAt.y) > 5
  ) {
    launchedAt = null;
    return;
  }
  event.stopPropagation();
  event.preventDefault();
  if (event.type === 'click') launchedAt = null;
}
for (const name of ['pointerdown', 'click']) $('desktop').addEventListener(name, guardLaunch, true);
const area = document.querySelector('.rui-workspace');
const background = document.createElement('canvas');
background.id = 'wallpaper';
background.setAttribute('aria-hidden', 'true');
area.prepend(background);
function repaint() {
  const ratio = area.clientWidth / Math.max(1, area.clientHeight);
  const h = ratio < 1 ? Math.min(520, round(360 / ratio)) : 360;
  const w = Math.max(244, Math.min(1280, round(h * ratio)));
  if (w === background.width && h === background.height) return;
  const mural = panorama(w, h);
  background.width = w;
  background.height = h;
  background.getContext('2d').drawImage(mural, 0, 0);
}
const wallObserver = new ResizeObserver(repaint);
wallObserver.observe(area);
repaint();

// The game uses the same local save slot in both the desktop and the direct entry.
desk.register({
  id: 'city',
  title: 'Bay City 98 - 海湾市',
  label: 'Bay City 98',
  icon: 'folder',
  width: Math.min(1160, area.clientWidth * 0.88),
  height: Math.min(800, area.clientHeight * 0.89),
  compactHeight: area.clientHeight,
  resizable: true,
  mount(container) {
    const frame = container.parentElement;
    frame.querySelector('[data-action=close]').addEventListener(
      'click',
      (e) => {
        e.stopImmediatePropagation();
        command('exit');
      },
      true
    );
    frame.querySelector('[data-action=maximize]').click();
    container.append($('game'));
    $('game').hidden = false;
    landscape();
    $('checklist').hidden = area.clientWidth <= 680;
    const observer = new ResizeObserver(() => {
      if (!view.clientWidth || !view.clientHeight) return;
      if (map.width !== view.clientWidth || map.height !== view.clientHeight) {
        resize();
        clockText();
      }
    });
    observer.observe(view);
    setArt(frame, 'city');
    return {
      onVisibility: gameVisibility,
      focus() {
        map.focus({ preventScroll: true });
      },
      destroy() {
        observer.disconnect();
        gameVisibility(false, 'close');
      },
    };
  },
});
desk.register({
  id: 'book',
  title: 'Bay City 98 - 产品介绍',
  label: '产品介绍',
  icon: 'notes',
  width: 850,
  height: Math.min(652, area.clientHeight),
  compactHeight: area.clientHeight,
  resizable: true,
  mount(container) {
    const frame = container.parentElement;
    setArt(frame, 'book');
    if (area.clientWidth <= 680) frame.querySelector('[data-action=maximize]').click();
    return mountBook(container);
  },
});
const tray = document.querySelector('.rui-clock');
const speaker = document.createElement('button');
speaker.className = 'speaker';
tray.before(speaker);
function syncSpeaker() {
  speaker.title = sound ? '关闭游戏声音' : '开启游戏声音';
  speaker.setAttribute('aria-label', speaker.title);
  speaker.innerHTML = icon(sound ? 'sound' : 'mute', 19);
}
speaker.onclick = () => {
  if (!exited && !minimized) command('sound');
  else {
    sound = !sound;
    syncSpeaker();
  }
};
syncSpeaker();

function shortcutArt(id) {
  const old = g;
  g = surface(32, 32);
  const dark = '#101837',
    w = '#fffef3';
  if (id === 'city') {
    oval(15, 26, 15, 5, dark);
    oval(15, 25, 14, 5, '#258bd9');
    oval(15, 24, 12, 4, '#67d8f8');
    oval(15, 24, 9, 3, '#506363');
    oval(15, 23, 8, 3, '#80bc38');
    poly([8, 24, 12, 8, 19, 8, 23, 24], dark);
    for (let i = 0; i < 14; i++) {
      const r = 3 + floor(i / 4),
        band = (i > 2 && i < 6) || (i > 9 && i < 13);
      box(15 - r, 10 + i, 2 * r, 1, band ? '#af2122' : '#89a6b3');
      box(15 - r, 10 + i, r + 1, 1, band ? '#ff402a' : w);
    }
    box(13, 20, 3, 5, dark);
    box(14, 14, 2, 3, dark);
    box(10, 5, 11, 6, dark);
    box(12, 5, 7, 4, '#74cfea');
    box(14, 5, 3, 4, '#ffee70');
    box(8, 9, 15, 2, dark);
    poly([9, 5, 15, 0, 22, 5], dark);
    poly([11, 5, 15, 1, 20, 5], '#ff3020');
    box(10, 5, 11, 1, dark);
    box(15, 0, 1, 2, dark);
    for (let i = 0; i < 6; i++) box(3 + i * 5, 26 + (i % 2) * 2, 4, 1, w);
    box(0, 21, 11, 11, dark);
    box(1, 22, 9, 9, w);
    poly([2, 23, 9, 23, 9, 30], dark);
    line(2, 29, 6, 25, dark, 2);
  } else {
    poly([3, 6, 20, 1, 29, 5, 29, 26, 12, 31, 3, 27], dark);
    poly([4, 6, 20, 2, 27, 5, 11, 10], w);
    poly([4, 7, 10, 10, 10, 29, 4, 26], '#a7371f');
    poly([11, 10, 28, 5, 28, 25, 11, 30], '#00508b');
    poly([13, 10, 27, 6, 27, 24, 13, 28], '#1488bd');
    line(5, 8, 5, 25, '#ff9640');
    line(9, 10, 9, 28, '#fb5725');
    line(12, 10, 27, 6, '#8be0ff');
    line(12, 11, 12, 28, '#76d2ff');
    for (let i = 0; i < 2; i++) {
      line(5, 11 + i * 11, 9, 13 + i * 11, '#ffdc5b');
      line(15, 13 + 3 * i, 24, 10 + 3 * i, w, 2);
    }
    for (let i = 0; i < 3; i++) line(16, 21 + i * 2, 23, 19 + i * 2, '#99ddf8');
    poly([9, 5, 20, 2, 23, 3, 13, 7, 13, 11, 9, 9], '#fa4227');
  }
  const url = g.canvas.toDataURL();
  g = old;
  return url;
}
const artURLs = { city: shortcutArt('city'), book: shortcutArt('book') };
function setArt(node, id) {
  const original = node.querySelector('svg');
  if (!original) return;
  const img = new Image();
  img.alt = '';
  img.draggable = false;
  img.width = img.height = node.classList.contains('rui-shortcut')
    ? 48
    : parseInt(original.getAttribute('width'));
  img.src = artURLs[id];
  original.replaceWith(img);
}
for (const node of document.querySelectorAll('button[data-app]')) setArt(node, node.dataset.app);
const tasks = document.querySelector('.rui-tasks');
const taskObserver = new MutationObserver(() => {
  for (const item of tasks.children) setArt(item, item.dataset.app);
});
taskObserver.observe(tasks, { childList: true });
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) {
    taskObserver.disconnect();
    wallObserver.disconnect();
    desk.destroy();
  }
});
if (location.hash === '#game') desk.open('city');
else if (location.hash === '#book') desk.open('book');
