(() => {
  'use strict';
  const ui = window.BevelBay;
  const get = id => document.getElementById(id);
  const copy = {
    en: {
      title: 'Album Folders', address: 'Location', locate: 'Show in tree', folders: 'Folders',
      preview: 'Preview', open: 'Open', close: 'Close', empty: 'This folder is empty.',
      branch: 'Choose a subfolder to see its photos.', none: '0 photos', one: '1 photo',
      tip: 'Use arrow keys to browse, Enter to open.',
      albums: 'Albums', summer: 'Summer', winter: 'Winter', again: 'Summer',
      night: 'Night walks', favorites: 'Favorites', inbox: 'Unsorted',
      files: ['Breeze', 'Sunset', 'Stars'],
      descriptions: ['A sailboat beyond the crossing', 'A red tram at sunset', 'A cat by the lighthouse']
    },
    'zh-CN': {
      title: '相册目录', address: '位置', locate: '定位当前目录', folders: '目录',
      preview: '预览', open: '打开', close: '关闭', empty: '这个目录是空的。',
      branch: '请选择子目录查看照片。', none: '0 张照片', one: '1 张照片',
      tip: '用方向键浏览，按 Enter 进入目录。',
      albums: '相册', summer: '夏日', winter: '冬日', again: '夏日',
      night: '夜行', favorites: '精选', inbox: '未归档',
      files: ['海风', '晚霞', '星夜'],
      descriptions: ['道口外海面上的帆船', '晚霞中经过海岸的红色电车', '灯塔旁看流星的猫']
    }
  };

  // The host owns the path and the photo. The tree only knows about folders.
  const folders = [
    ['albums', null], ['1998', 'albums'], ['summer', '1998'], ['winter', '1998'],
    ['1999', 'albums'], ['again', '1999'], ['night', '1999'],
    ['favorites', 'albums'], ['inbox', 'albums']
  ];
  const parents = new Map(folders);
  const scenes = new Map([['summer', 0], ['again', 1], ['night', 2], ['favorites', 2]]);
  const dialog = document.querySelector('dialog');
  let tree;
  let t;
  let current = 'summer';
  const label = id => t[id] || id;
  const filename = index => t.files[index] + '.bmp';

  function picture(index) {
    const image = ui.createAlbumScene(index);
    image.setAttribute('role', 'img');
    image.setAttribute('aria-label', t.descriptions[index]);
    return image;
  }

  function render() {
    const path = [];
    for (let id = current; id !== null; id = parents.get(id)) path.unshift(label(id));
    get('path').value = path.join(' / ');
    const image = scenes.get(current);
    const empty = image === undefined;
    get('open').disabled = empty;
    get('count').textContent = empty ? t.none : t.one;
    get('filename').textContent = empty ? '' : filename(image);
    if (empty) {
      const message = folders.some(([, parent]) => parent === current) ? t.branch : t.empty;
      get('preview').replaceChildren(message);
    } else {
      get('preview').replaceChildren(picture(image));
    }
  }

  function enter(id) {
    tree.setCurrent(id);
    current = id;
    render();
  }

  document.querySelector('h1').prepend(ui.icon('album', 20));
  document.querySelector('.location').prepend(ui.icon('folder', 16));
  get('locate').onclick = () => {
    tree.setCurrent(current);
    tree.focus();
  };
  // Both buttons receive focus while Enter may still be held on the other.
  for (const id of ['open', 'close']) {
    get(id).addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey ||
          event.altKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'Enter' && event.repeat) event.preventDefault();
    });
  }
  get('open').onclick = () => {
    const index = scenes.get(current);
    if (index === undefined || dialog.open) return;
    get('name').textContent = filename(index);
    get('print').replaceChildren(picture(index));
    dialog.showModal();
  };
  get('close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => get('print').replaceChildren());

  ui.bindLanguage(get('language'), locale => {
    t = copy[locale];
    document.title = t.title + ' · Teal98';
    document.querySelectorAll('[data-copy]').forEach(el => el.textContent = t[el.dataset.copy]);
    get('close').setAttribute('aria-label', t.close);
    const nodes = folders.map(([id, parentId]) => ({id, parentId, label: label(id)}));
    // A translation updates the data without undoing a user's collapsed branches.
    if (tree) tree.setNodes(nodes);
    else tree = ui.createTree(get('folders'), {nodes, currentId: current, onActivate: enter});
    render();
  });
})();
