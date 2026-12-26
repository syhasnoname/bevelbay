(() => {
  'use strict';

  const messages = {
    en: {
      title: 'Album Settings', name: 'Album name', initial: 'Summer Album',
      hint: 'Required. Reloading resets these settings.', error: 'Enter an album name.',
      playback: 'Start the slideshow automatically', save: 'Save', restore: 'Restore',
      ready: 'Default settings', unchanged: 'No changes', dirty: 'Unsaved changes', saved: 'Settings saved',
      restored: 'Settings restored', invalid: 'Not saved',
    },
    'zh-CN': {
      title: '相册设置', name: '相册名称', initial: '夏日相册',
      hint: '名称必填。刷新页面后恢复默认设置。', error: '请输入相册名称。',
      playback: '自动开始放映', save: '保存', restore: '还原',
      ready: '默认设置', unchanged: '无新更改', dirty: '更改未保存', saved: '已保存到本页',
      restored: '已还原设置', invalid: '未保存',
    },
  };

  const form = document.querySelector('#album-settings');
  const {album, automatic} = form.elements;
  const language = form.querySelector('.rui-language');
  const hint = form.querySelector('#hint');
  const error = form.querySelector('#error');
  const status = form.querySelector('output');
  const restore = form.querySelector('#restore');
  let text;
  let feedback = 'ready';
  let saved;

  function values() {
    return {name: album.value, automatic: automatic.checked};
  }

  function update(message) {
    const changed = album.value !== saved.name || automatic.checked !== saved.automatic;
    restore.disabled = !changed;
    feedback = message || (changed ? 'dirty' : 'unchanged');
    status.value = text[feedback];
  }

  function setError(invalid) {
    error.hidden = !invalid;
    hint.hidden = invalid;
    if (invalid) album.setAttribute('aria-invalid', 'true');
    else album.removeAttribute('aria-invalid');
    album.setAttribute('aria-describedby', invalid ? error.id : hint.id);
  }

  album.addEventListener('invalid', event => {
    event.preventDefault();
    setError(true);
    update('invalid');
    album.focus();
  });
  form.addEventListener('input', () => {
    if (!error.hidden && album.validity.valid) setError(false);
    update(error.hidden ? null : 'invalid');
  });
  form.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.repeat && !event.isComposing) event.preventDefault();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    saved = values();
    setError(false);
    update('saved');
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    album.value = saved.name;
    automatic.checked = saved.automatic;
    setError(false);
    album.focus();
    update('restored');
  });

  BevelBay.bindLanguage(language, locale => {
    text = messages[locale];
    document.title = text.title + ' · BevelBay';
    for (const node of form.querySelectorAll('[data-copy]')) node.textContent = text[node.dataset.copy];
    if (!saved) {
      album.value = text.initial;
      saved = values();
    }
    update(feedback);
  });
  language.hidden = false;
  form.querySelector('#save').disabled = false;
})();
