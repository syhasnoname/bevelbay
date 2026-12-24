(() => {
  'use strict';
  const messages = {
    en: {
      archive: 'Shoreline Archive', help: 'Help',
      guide: 'Only the editor uses Teal98. Copy the photo ID, edit the title or mark the photo as a favorite. Save updates the caption. Reset discards changes since your last save. Reload to start over.',
      scene: 'A lighthouse on a rocky headland at sunset, with gulls above the water.',
      initial: 'Dusk at North Point', editor: 'Edit photo details', id: 'Photo ID',
      title: 'Title (required)', hint: 'This title appears below the photo.',
      error: 'Enter a title. Spaces alone won’t work.',
      favorite: 'Favorite', save: 'Save', reset: 'Reset',
      ready: 'Changes last until you reload the page.', dirty: 'Unsaved changes.',
      saved: id => 'Saved ' + id + ' on this page.', restored: 'Reverted to the last saved version.'
    },
    'zh-CN': {
      archive: '海岸影像馆', help: '帮助',
      guide: '只有编辑区使用 Teal98。你可以复制照片编号、修改标题或收藏照片。保存后，照片下方的说明会更新。重置可撤销上次保存以来的修改。刷新页面即可恢复初始记录。',
      scene: '夕阳映在海面上，岩岬上立着一座灯塔，海鸥掠过天空。',
      initial: '北岬暮色', editor: '编辑照片信息', id: '照片编号',
      title: '标题（必填）', hint: '标题会显示在照片下方。',
      error: '请填写标题，不能只输入空格。',
      favorite: '收藏', save: '保存', reset: '重置',
      ready: '刷新页面后将恢复初始记录。', dirty: '有未保存的修改。',
      saved: id => '已将 ' + id + ' 的修改保存在本页。', restored: '已恢复上次保存的版本。'
    }
  };

  const get = id => document.getElementById(id);
  const form = get('editor');
  const title = get('title');
  const favorite = get('favorite');
  const error = get('title-error');
  let text = messages[BevelBay.pageLocale()];
  let feedback = 'ready';
  // The photo title is user data, even when the interface language changes.
  title.value = text.initial;
  get('caption').textContent = title.value;

  function record() {
    const data = new FormData(form);
    return {
      id: data.get('photoId'),
      title: data.get('title'),
      favorite: favorite.getAttribute('aria-pressed') === 'true'
    };
  }
  let saved = record();

  function status(key) {
    feedback = key;
    const message = key === 'saved' ? text.saved(saved.id) : text[key];
    if (get('status').textContent !== message) get('status').textContent = message;
  }

  function edited() {
    const dirty = title.value !== saved.title ||
      favorite.getAttribute('aria-pressed') !== String(saved.favorite);
    get('restore').disabled = !dirty;
    status(dirty ? 'dirty' : 'ready');
  }

  function showError(invalid) {
    error.hidden = !invalid;
    title.setAttribute('aria-invalid', String(invalid));
    title.setAttribute('aria-describedby', invalid ? 'title-hint title-error' : 'title-hint');
  }

  get('help').addEventListener('click', event => {
    const guide = get('guide');
    guide.hidden = !guide.hidden;
    event.currentTarget.setAttribute('aria-expanded', String(!guide.hidden));
  });
  title.addEventListener('invalid', event => {
    // Keep native constraint validation and show its feedback inline.
    event.preventDefault();
    showError(true);
    title.focus();
  });
  title.addEventListener('input', () => {
    if (!error.hidden && title.validity.valid) showError(false);
    edited();
  });
  favorite.addEventListener('click', () => {
    favorite.setAttribute('aria-pressed', String(favorite.getAttribute('aria-pressed') !== 'true'));
    edited();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    saved = record();
    get('caption').textContent = saved.title;
    get('star').hidden = !saved.favorite;
    get('restore').disabled = true;
    showError(false);
    status('saved');
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    title.value = saved.title;
    favorite.setAttribute('aria-pressed', String(saved.favorite));
    showError(false);
    get('restore').disabled = true;
    status('restored');
    title.focus();
  });

  BevelBay.bindLanguage(get('language'), locale => {
    text = messages[locale];
    document.title = text.archive + ' · BevelBay Teal98';
    for (const node of document.querySelectorAll('.archive [data-copy]')) {
      node.textContent = text[node.dataset.copy];
    }
    get('star').setAttribute('aria-label', text.favorite);
    status(feedback);
  });
})();
