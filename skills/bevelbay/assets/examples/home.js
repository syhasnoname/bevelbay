(() => {
  'use strict';
  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;

  // Hand-drawn portrait on a 48 × 48 pixel grid. No image requests.
  function portrait() {
    const face = document.createElement('canvas');
    face.width = face.height = 48;
    face.setAttribute('role', 'img');
    const ctx = face.getContext('2d');
    const box = (x, y, w, h, fill) => {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
    };
    const ink = '#1c2646', fur = '#fffcea', shade = '#ebc198';
    box(0, 0, 48, 48, '#46a5f4');
    box(0, 13, 48, 18, '#73ccff');
    box(0, 27, 48, 21, '#168bc7');
    box(0, 30, 48, 10, '#20bec9');
    box(0, 40, 48, 8, '#ffe1a5');
    for (const [x,y,w,h] of [[0,10,7,5],[3,8,4,3],[7,12,5,3],[37,4,6,5],[35,7,13,3],
      [43,5,4,3],[0,25,48,2],[3,31,7,1],[0,34,5,1],[38,33,6,1],[44,30,4,1],[0,39,48,1]]) {
      box(x,y,w,h,fur);
    }
    const band = (x,y,h,color) => box(x,y,48-x*2,h,color);
    band(13,39,3,ink);
    band(10,42,6,ink);
    band(12,43,5,'#2a64bb');
    band(16,41,2,'#ff5537');
    band(18,43,2,'#ff5537');
    band(21,45,2,'#ff5537');
    band(7,23,12,ink);
    band(9,20,17,ink);
    band(12,36,3,ink);
    band(15,38,3,ink);
    band(9,24,10,fur);
    band(11,22,14,fur);
    band(14,34,3,fur);
    band(16,37,2,shade);
    for (const x of [12,32]) {
      box(x,32,4,2,'#ff9494');
      box(x < 20 ? 16 : 30,28,2,4,ink);
    }
    band(23,31,2,ink);
    box(21,33,2,1,ink);
    box(25,33,2,1,ink);
    for (const x of [10,29]) {
      box(x,8,9,10,ink);
      box(x+2,6,5,3,ink);
      box(x+2,9,5,6,fur);
      box(x+3,11,3,4,'#ff9a87');
    }
    band(17,9,3,ink);
    band(13,11,4,ink);
    band(10,14,5,ink);
    band(18,11,2,'#fff293');
    band(14,13,3,'#ffd955');
    band(12,16,2,'#ff5a28');
    band(6,18,5,ink);
    band(4,19,3,ink);
    band(7,19,2,'#ffc63c');
    band(10,21,1,'#e68835');
    band(11,23,2,shade);
    for (let x=15;x<34;x+=4) box(x,14,2,1,'#e7952e');
    return face;
  }

  const strings = {
    en: {
      about: 'About Me', album: 'Summer Album', albumTitle: 'Summer Album - Picture Viewer',
      portrait: 'A white cat in a straw hat by the sea', greeting: 'Hi, I’m {name}!',
      note: 'A note for visitors', openAlbum: 'Open Album', guide: 'View Guide', ok: 'OK'
    },
    'zh-CN': {
      about: '关于我', album: '夏日相册', albumTitle: '夏日相册 - 图片查看器',
      portrait: '戴着草帽的白猫，身后是蓝天和海浪', greeting: '你好，我是{name}！',
      note: '给来访的朋友', openAlbum: '打开相册', guide: '查看用法', ok: '确定'
    }
  };

  function mountAbout(container, desk, profile) {
    const about = document.createElement('section');
    about.className = 'rui-about';
    about.innerHTML = `
      <div class="rui-intro">
        <div class="rui-well rui-portrait"></div>
        <div><h2></h2><p></p></div>
      </div>
      <fieldset><legend></legend><p></p></fieldset>
      <div class="rui-about-actions">
        <button class="rui-btn" type="button"></button>
        <button class="rui-btn" type="button"></button>
      </div>`;
    const face = portrait();
    about.querySelector('.rui-portrait').append(face);
    const [album, other] = about.querySelectorAll('button');
    const t = key => desk.t(key, strings);
    const field = value => typeof value === 'string' ? value :
      value?.[desk.locale] ?? value?.en ?? value?.['zh-CN'] ?? '';
    function translate() {
      face.setAttribute('aria-label', t('portrait'));
      about.querySelector('h2').textContent = t('greeting').replace('{name}', () => field(profile.name));
      about.querySelector('.rui-intro p').textContent = field(profile.bio);
      about.querySelector('legend').textContent = t('note');
      about.querySelector('fieldset p').textContent = field(profile.message);
      album.textContent = t('openAlbum');
      other.textContent = t(profile.guide ? 'guide' : 'ok');
    }
    translate();
    album.onclick = () => desk.open('album');
    other.onclick = () => profile.guide ? desk.open('guide') : desk.close('about');
    container.append(about);
    return { onLocaleChange: translate, focus: () => album.focus({preventScroll:true}) };
  }

  ui.createHome = function createHome(root, profile, extraApps = [], options = {}) {
    const desk = ui.createDesktop(root, options);
    const w = root.clientWidth;
    const h = root.clientHeight;
    const stack = w > 560 && w < 1010 && h >= 796;
    const left = Math.max(92, Math.round((w - 866) / 2));
    const top = Math.max(8, Math.round((h - (stack ? 792 : 516)) / 2));
    const hasGuide = extraApps.some(app => app.id === 'guide');
    desk.register({
      id: 'about', title: d => d.t('about', strings), icon: 'about',
      width: 344, height: 320, x: left, y: top,
      mount: container => mountAbout(container, desk, { ...profile, guide: hasGuide })
    });
    desk.register({
      id: 'album', label: d => d.t('album', strings), title: d => d.t('albumTitle', strings), icon: 'album',
      width: 552, height: 410, compactHeight: 346,
      x: Math.max(0, Math.min(w - 568, left + 368)), y: top + (stack ? 326 : 68),
      mount: ui.mountAlbum
    });
    for (const app of extraApps) desk.register(app);
    desk.open('about');
    desk.open('album');
    return desk;
  };
})();
