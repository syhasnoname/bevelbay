(() => {
  'use strict';
  const ui = window.BevelBay;
  const app = document.getElementById('bay-album');
  const find = selector => app.querySelector(selector);
  const viewer = find('#viewer');
  const row = find('#toolbar');
  const strip = find('#strip');
  const earlier = find('#earlier');
  const later = find('#later');
  let note = find('#note');
  const language = find('#language');
  const theme = document.body.classList.contains('rui98') ? 'Teal98' : 'CobaltXP';
  const labels = {
    en: {
      title:'Bay Album', viewer:'Photo viewer', tools:'Photo tools', strip:'Photos',
      prev:'Previous', next:'Next', favorite:'Favorite', saved:'In favorites', written:'Has a note',
      earlier:'Move earlier', later:'Move later', note:'Photo note',
      session:'Changes stay on this page until you reload.',
      hint:'Use ← → to change photos in the viewer or move between tools. Press Enter to choose.',
      count:n => n === 1 ? '1 favorite' : n + ' favorites',
      scenes:['Breeze','Sunset','Stars'],
      descriptions:['A sailboat beyond the crossing','A red tram at sunset','A cat by the lighthouse']
    },
    'zh-CN': {
      title:'海湾相册', viewer:'照片查看区', tools:'照片工具栏', strip:'照片缩略图',
      prev:'上一张', next:'下一张', favorite:'收藏', saved:'已收藏', written:'有手记',
      earlier:'前移', later:'后移', note:'照片手记',
      session:'更改仅保留在本页，刷新后重置。',
      hint:'← → 看图时翻页，工具栏内移焦。回车执行。',
      count:n => '收藏 ' + n + ' 张',
      scenes:['海风','晚霞','星夜'],
      descriptions:['道口外海面上的帆船','晚霞中经过海岸的红色电车','灯塔旁看流星的猫']
    }
  };

  const photos = new Map();
  const order = ['P-01','P-02','P-03'];
  let selected = 'P-02';
  let text;
  for (const [scene, id] of order.entries()) {
    const image = ui.createAlbumScene(scene);
    image.setAttribute('role','img');
    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.dataset.id = id;
    thumb.innerHTML = '<span class="thumb-id"></span><i class="mark-fav" aria-hidden="true" hidden></i>' +
      '<i class="mark-note" aria-hidden="true" hidden></i>';
    thumb.querySelector('.thumb-id').textContent = id;
    const preview = ui.createAlbumScene(scene);
    preview.setAttribute('aria-hidden','true');
    thumb.prepend(preview);
    thumb.addEventListener('click', () => select(id));
    strip.append(thumb);
    photos.set(id, {id, scene, image, thumb, file:scene === 2 ? 'Stars.bmp' : 'Bay.bmp', favorite:false, note:''});
  }

  function labelThumb(photo) {
    const {id, scene, thumb, favorite, note} = photo;
    const name = [id, text.scenes[scene]];
    if (favorite) name.push(text.saved);
    if (note) name.push(text.written);
    thumb.setAttribute('aria-label', name.join(', '));
  }

  function showCount() {
    find('#count').value = text.count(order.filter(id => photos.get(id).favorite).length);
  }

  function updateOrder() {
    const index = order.indexOf(selected);
    const active = document.activeElement;
    find('#position').textContent = (index + 1) + ' / ' + order.length;
    earlier.disabled = find('[data-command=prev]').disabled = index === 0;
    later.disabled = find('[data-command=next]').disabled = index === order.length - 1;
    toolbar.refresh();
    if (document.activeElement !== active && document.activeElement !== document.body) return;
    if (active === earlier && earlier.disabled) later.focus();
    if (active === later && later.disabled) earlier.focus();
  }

  function showPhoto() {
    const photo = photos.get(selected);
    photo.thumb.setAttribute('aria-current','true');
    find('#photo').replaceChildren(photo.image);
    find('#photo-id').textContent = selected;
    find('#filename').textContent = photo.file;
    find('#scene').textContent = text.scenes[photo.scene];
    find('[data-command=favorite]').setAttribute('aria-pressed', String(photo.favorite));
    updateOrder();
  }

  function select(id) {
    if (!photos.has(id) || id === selected) return;
    photos.get(selected).thumb.removeAttribute('aria-current');
    selected = id;
    // Assigning a value alone can leave the previous photo's native undo/redo history.
    const editing = document.activeElement === note;
    const editor = note.cloneNode(false);
    editor.value = photos.get(id).note;
    note.replaceWith(editor);
    note = editor;
    if (editing && document.activeElement === document.body) note.focus({preventScroll:true});
    showPhoto();
  }

  function move(step) {
    const from = order.indexOf(selected);
    const to = from + step;
    if (!order[to]) return;
    // Move the other node if either thumbnail currently owns focus.
    const first = photos.get(order[Math.min(from,to)]).thumb;
    const last = photos.get(order[Math.max(from,to)]).thumb;
    if (last === document.activeElement) strip.insertBefore(first,last.nextSibling);
    else strip.insertBefore(last,first);
    [order[from], order[to]] = [order[to], order[from]];
    updateOrder();
  }

  function onCommand(id) {
    if (id === 'prev') select(order[order.indexOf(selected) - 1]);
    else if (id === 'next') select(order[order.indexOf(selected) + 1]);
    else if (id === 'favorite') {
      const photo = photos.get(selected);
      photo.favorite = !photo.favorite;
      photo.thumb.querySelector('.mark-fav').hidden = !photo.favorite;
      labelThumb(photo);
      find('[data-command=favorite]').setAttribute('aria-pressed', String(photo.favorite));
      showCount();
    }
  }

  earlier.addEventListener('click', () => move(-1));
  later.addEventListener('click', () => move(1));
  find('.notes').addEventListener('input', event => {
    if (event.target !== note) return;
    const photo = photos.get(selected);
    photo.note = note.value;
    photo.thumb.querySelector('.mark-note').hidden = !photo.note;
    labelThumb(photo);
  });

  const modified = e => e.altKey || e.ctrlKey || e.metaKey || e.shiftKey;
  const ignore = e => e.defaultPrevented || e.isComposing || e.keyCode === 229 || modified(e);
  viewer.addEventListener('keydown', e => {
    if (e.target !== viewer || ignore(e) || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    if (!e.repeat) onCommand(e.key === 'ArrowLeft' ? 'prev' : 'next');
  });
  // A held Enter can follow focus from a move button to its neighbor.
  app.addEventListener('keydown', e => {
    if (e.target.matches('button') && e.key === 'Enter' && e.repeat && !ignore(e)) e.preventDefault();
  });
  for (const button of row.children) {
    button.addEventListener('keydown', e => {
      // Keep legacy IME signals out of the toolbar without canceling the default action.
      if (e.keyCode !== 229 || e.isComposing || e.defaultPrevented || modified(e)) return;
      if (['ArrowLeft','ArrowRight','Home','End'].includes(e.key) ||
          (e.key === 'Enter' && e.repeat)) e.stopPropagation();
    });
  }
  language.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button === 0 && app.contains(document.activeElement)) e.preventDefault();
  });

  const toolbar = ui.createToolbar(row, {onCommand});
  ui.bindLanguage(language, lang => {
    text = labels[lang];
    document.title = text.title + ' · ' + theme;
    find('h1').textContent = text.title;
    viewer.setAttribute('aria-label', text.viewer);
    row.setAttribute('aria-label', text.tools);
    strip.setAttribute('aria-label', text.strip);
    for (const button of row.children) button.querySelector('span').textContent = text[button.dataset.command];
    earlier.textContent = text.earlier;
    later.textContent = text.later;
    find('label[for=note]').textContent = text.note;
    find('#session').textContent = text.session;
    find('#hint').textContent = text.hint;
    for (const photo of photos.values()) {
      photo.image.setAttribute('aria-label', text.descriptions[photo.scene]);
      labelThumb(photo);
    }
    find('#scene').textContent = text.scenes[photos.get(selected).scene];
    showCount();
  });
  app.hidden = false;
  showPhoto();
})();
