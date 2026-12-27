(() => {
  'use strict';
  const ui = window.BevelBay;
  const club = document.querySelector('.club');
  const language = club.querySelector('#language');
  const help = club.querySelector('#help');
  const tips = club.querySelector('#tips');
  const copy = {
    en: {
      title: 'Bay Photo Club', help: 'Help',
      tips: 'Focus a photo and use the left and right arrows to browse. Each album keeps its own favorites and notes, even for photos with the same name.',
      foot: 'Changes stay on this page until you reload.',
      scenes: ['Breeze', 'Sunset', 'Stars'],
      alt: ['A sailboat beyond the crossing', 'A red tram at sunset', 'A cat by the lighthouse']
    },
    'zh-CN': {
      title: '海湾摄影社', help: '帮助',
      tips: '聚焦照片后按左右键翻页。两本相册各自保存收藏和手记，同名照片也可分别记录。',
      foot: '更改仅保留在本页，刷新后重置。',
      scenes: ['海风', '晚霞', '星夜'],
      alt: ['道口外海面上的帆船', '晚霞中经过海岸的红色电车', '灯塔旁看流星的猫']
    }
  };
  const labels = {
    personal: {
      en: {title: 'Personal album', note: 'Personal note', prev: 'Previous', next: 'Next', favorite: 'Favorite'},
      'zh-CN': {title: '个人相册', note: '个人手记', prev: '上一张', next: '下一张', favorite: '收藏'}
    },
    shared: {
      en: {title: 'Shared album', note: 'Shared note', prev: 'Previous', next: 'Next', favorite: 'Favorite'},
      'zh-CN': {title: '共享相册', note: '共享手记', prev: '上一张', next: '下一张', favorite: '收藏'}
    }
  };

  function album(section) {
    const find = selector => section.querySelector(selector);
    const viewer = find('.viewer');
    const row = find('.band');
    const photos = ['P-01','P-02','P-03'].map((id, i) => {
      const image = ui.createAlbumScene(i);
      image.setAttribute('role', 'img');
      return {id, image, file: i === 2 ? 'Stars.bmp' : 'Bay.bmp', favorite: false, note: ''};
    });
    let index = 1;
    let editor = find('textarea');
    let text;

    function render() {
      const photo = photos[index];
      const frame = find('.photo');
      if (frame.firstChild !== photo.image) frame.replaceChildren(photo.image);
      photo.image.setAttribute('aria-label', text.alt[index]);
      find('.filename').textContent = photo.file;
      find('.scene').textContent = text.scenes[index];
      find('.photo-id').textContent = photo.id;
      find('.position').textContent = (index + 1) + ' / ' + photos.length;
      find('[data-command=prev]').disabled = index === 0;
      find('[data-command=next]').disabled = index === photos.length - 1;
      find('[data-command=favorite]').setAttribute('aria-pressed', String(photo.favorite));
      section.dispatchEvent(new CustomEvent('albumchange', {bubbles: true, detail: {id: photo.id}}));
    }

    function turn(step) {
      if (!photos[index + step]) return;
      index += step;
      // Start a separate native undo history even when both notes contain the same words.
      const editing = document.activeElement === editor;
      const next = editor.cloneNode(false);
      next.value = photos[index].note;
      editor.replaceWith(next);
      editor = next;
      if (editing && document.activeElement === document.body) editor.focus({preventScroll: true});
      render();
    }

    // A browser with document-wide undo can target the other album's editor.
    section.addEventListener('beforeinput', e => {
      if (e.target === editor && document.activeElement !== editor &&
          (e.inputType === 'historyUndo' || e.inputType === 'historyRedo')) e.preventDefault();
    });
    section.addEventListener('input', e => {
      if (e.target === editor) photos[index].note = editor.value;
    });
    row.addEventListener('click', e => {
      const button = e.target.closest('button[data-command]');
      if (e.defaultPrevented || !button || button.disabled) return;
      switch (button.dataset.command) {
        case 'prev': turn(-1); break;
        case 'next': turn(1); break;
        case 'favorite':
          photos[index].favorite = !photos[index].favorite;
          render();
          break;
      }
    });
    viewer.addEventListener('keydown', e => {
      if (e.target !== viewer || e.defaultPrevented || e.isComposing || e.keyCode === 229 ||
          e.altKey || e.ctrlKey || e.shiftKey || e.metaKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      if (!e.repeat) turn(e.key === 'ArrowLeft' ? -1 : 1);
    });

    return lang => {
      text = copy[lang];
      const names = labels[section.id][lang];
      find('h2').textContent = names.title;
      viewer.setAttribute('aria-label', names.title);
      find('label').textContent = names.note;
      for (const button of row.children) button.textContent = names[button.dataset.command];
      render();
    };
  }

  const personal = album(club.querySelector('#personal'));
  const shared = album(club.querySelector('#shared'));
  help.addEventListener('click', () => {
    tips.hidden = !tips.hidden;
    help.setAttribute('aria-expanded', String(!tips.hidden));
  });
  language.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button === 0 && club.contains(document.activeElement)) e.preventDefault();
  });
  ui.bindLanguage(language, lang => {
    const text = copy[lang];
    document.title = club.querySelector('h1').textContent = text.title;
    help.textContent = text.help;
    tips.textContent = text.tips;
    club.querySelector('#foot').textContent = text.foot;
    personal(lang);
    shared(lang);
  });
})();
