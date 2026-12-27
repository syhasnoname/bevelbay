(() => {
  'use strict';
  const ui = window.BevelBay;
  const copy = {
    en: {
      title: 'Photo Desk', file: 'File', view: 'View', help: 'Help', folder: 'Summer ’98',
      menu: 'Photo menu', tools: 'Photo tools', info: 'Properties', keys: 'Keyboard shortcuts',
      prev: 'Previous', next: 'Next', open: 'Open', close: 'Close',
      tip: 'Select a photo and press Enter to open it.',
      shortcuts: 'Tab moves between the menu, toolbar and photos. Use ← → along a bar and ↑ ↓ in a menu or list. Press Enter to open a photo and Esc to return.',
      files: ['Breeze', 'Sunset', 'Stars'],
      descriptions: ['A sailboat beyond the crossing', 'A red tram at sunset', 'A cat by the lighthouse']
    },
    'zh-CN': {
      title: '照片工作台', file: '文件', view: '查看', help: '帮助', folder: '1998 年夏天',
      menu: '照片菜单', tools: '照片工具栏', info: '属性', keys: '键盘操作',
      prev: '上一张', next: '下一张', open: '打开', close: '关闭',
      tip: '选中照片后按 Enter 打开。',
      shortcuts: '按 Tab 在菜单栏、工具栏和照片列表之间移动。用 ← → 切换菜单或工具，用 ↑ ↓ 选择命令或照片。按 Enter 打开照片，按 Esc 返回。',
      files: ['海风', '晚霞', '星夜'],
      descriptions: ['道口外海面上的帆船', '晚霞中经过海岸的红色电车', '灯塔旁看流星的猫']
    }
  };
  const get = id => document.getElementById(id);
  const bar = document.querySelector('.rui-menubar');
  const tools = document.querySelector('.rui-toolbar');
  const dialog = document.querySelector('dialog');
  const records = ['12:10', '18:35', '21:20'].map((time, index) => ({
    id: 'P-0' + (index + 1), time, image: ui.createAlbumScene(index)
  }));
  const photos = ui.createList(get('photos'), {onChange: render});
  const menu = ui.createMenuBar(bar, {onCommand: run});
  const toolbar = ui.createToolbar(tools, {onCommand: run});
  let t;

  const selected = () => records.findIndex(item => item.id === photos.selectedId);
  const filename = index => t.files[index] + '.bmp';
  function available(id, index) {
    if (id === 'prev') return index > 0;
    if (id === 'next') return index >= 0 && index + 1 < records.length;
    return id === 'keys' || (index >= 0 && (id === 'open' || id === 'info'));
  }

  function render() {
    const index = selected();
    const item = records[index];
    get('filename').textContent = filename(index);
    item.image.setAttribute('role', 'img');
    item.image.setAttribute('aria-label', t.descriptions[index]);
    get('preview').replaceChildren(item.image);
    get('position').textContent = item.id + '   ·   ' + (index + 1) + ' / ' + records.length;
    for (const button of bar.querySelectorAll('[data-command]')) {
      button.setAttribute('aria-disabled', String(!available(button.dataset.command, index)));
    }
    for (const button of tools.querySelectorAll('[data-command]')) {
      button.disabled = !available(button.dataset.command, index);
    }
    toolbar.refresh();
    menu.refresh();
  }

  // All entry points share one command handler. The list owns selection.
  function run(id) {
    const index = selected();
    if (dialog.open || !available(id, index)) return;
    if (id === 'prev' || id === 'next') {
      photos.select(records[index + (id === 'prev' ? -1 : 1)].id);
      return;
    }
    const item = records[index];
    get('heading').textContent = id === 'open' ? filename(index) : t[id];
    if (id === 'open') {
      const print = ui.createAlbumScene(index);
      print.setAttribute('role', 'img');
      print.setAttribute('aria-label', t.descriptions[index]);
      get('content').replaceChildren(print);
    } else {
      get('content').textContent = id === 'keys' ? t.shortcuts :
        [filename(index), item.id, item.time, '320 × 154 px', t.descriptions[index]].join('\n');
    }
    dialog.showModal();
  }

  document.querySelector('h1').prepend(ui.icon('album', 20));
  get('folder').prepend(ui.icon('folder', 16));
  tools.querySelector('[data-command=open]').prepend(ui.icon('folder', 16));
  // A held Enter follows focus into the dialog and back to its opener.
  function previewKey(event) {
    if (event.key !== 'Enter' || event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
        event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    if (event.repeat) {
      event.preventDefault();
      return;
    }
    if (event.currentTarget === get('photos')) {
      event.preventDefault();
      run('open');
    }
  }
  get('photos').addEventListener('keydown', previewKey);
  get('close').addEventListener('keydown', previewKey);
  get('close').onclick = () => dialog.close();
  ui.bindLanguage(get('language'), locale => {
    t = copy[locale];
    menu.close();
    document.title = t.title + ' · Teal98';
    document.querySelectorAll('[data-copy]').forEach(el => el.textContent = t[el.dataset.copy]);
    bar.setAttribute('aria-label', t.menu);
    tools.setAttribute('aria-label', t.tools);
    get('close').setAttribute('aria-label', t.close);
    const id = photos.selectedId;
    photos.setItems(records.map(({id, time}, i) => ({id, label: filename(i), description: id + ' · ' + time})),
      id || 'P-02');
    if (id) render(); // Relabeling the same ID does not fire onChange.
  });
})();
