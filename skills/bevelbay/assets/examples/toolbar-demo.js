(() => {
  'use strict';
  const ui = window.BevelBay;
  const demo = document.getElementById('toolbar-demo');
  const find = selector => demo.querySelector(selector);
  const row = find('#toolbar');
  const prev = row.querySelector('[data-command=prev]');
  const next = row.querySelector('[data-command=next]');
  const favorite = row.querySelector('[data-command=favorite]');
  const photos = [
    {id:'P-01', scene:0, en:'Breeze', 'zh-CN':'海风'},
    {id:'P-02', scene:1, en:'Sunset', 'zh-CN':'晚霞'},
    {id:'P-03', scene:2, en:'Stars', 'zh-CN':'星夜'}
  ];
  const labels = {
    en: {
      title:'Summer Album', album:'Personal album', tools:'Photo tools',
      prev:'Previous', next:'Next', favorite:'Favorite',
      hint:'Use ← and → to move between buttons. Press Enter to choose.'
    },
    'zh-CN': {
      title:'夏日相册', album:'个人相册', tools:'照片工具栏',
      prev:'上一张', next:'下一张', favorite:'收藏',
      hint:'用 ← 和 → 在按钮间移动，按回车执行。'
    }
  };
  let selected = 'P-02';
  let locale;
  const favorites = new Set();

  function render() {
    const index = photos.findIndex(photo => photo.id === selected);
    const photo = photos[index];
    const frame = find('#photo');
    if (frame.dataset.id !== selected) {
      const canvas = ui.createAlbumScene(photo.scene);
      canvas.setAttribute('role', 'img');
      frame.replaceChildren(canvas);
      frame.dataset.id = selected;
    }
    frame.firstElementChild.setAttribute('aria-label', photo[locale]);
    find('#filename').textContent = photo[locale] + '.bmp';
    find('#photo-id').textContent = selected;
    find('#position').textContent = (index + 1) + ' / ' + photos.length;
    prev.disabled = index === 0;
    next.disabled = index === photos.length - 1;
    favorite.setAttribute('aria-pressed', String(favorites.has(selected)));
    toolbar.refresh();
  }

  function onCommand(id) {
    if (id === 'favorite') {
      if (favorites.has(selected)) favorites.delete(selected);
      else favorites.add(selected);
      favorite.setAttribute('aria-pressed', String(favorites.has(selected)));
      return;
    }
    if (id !== 'prev' && id !== 'next') return;
    const index = photos.findIndex(photo => photo.id === selected);
    const target = photos[index + (id === 'prev' ? -1 : 1)];
    if (!target) return;
    selected = target.id;
    render();
  }

  // Some IMEs report 229 without setting isComposing. Only guard the demo's buttons.
  row.addEventListener('keydown', event => {
    if (!event.isComposing && event.keyCode === 229 &&
        ['ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(event.key)) event.preventDefault();
  });
  const toolbar = ui.createToolbar(row, {onCommand});
  ui.bindLanguage(find('#language'), lang => {
    locale = lang;
    const text = labels[lang];
    document.title = text.title + ' · ' + find('#theme').textContent;
    find('h1').textContent = text.title;
    find('#album').textContent = text.album;
    find('#hint').textContent = text.hint;
    row.setAttribute('aria-label', text.tools);
    for (const button of row.children) {
      button.querySelector('span').textContent = text[button.dataset.command];
    }
    render();
  });
  find('.album').hidden = false;
  find('#language').hidden = false;
})();
