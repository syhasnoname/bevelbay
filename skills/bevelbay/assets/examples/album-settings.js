(() => {
  'use strict';

  const messages = {
    en: {
      personal: 'Personal album', shared: 'Shared album', sharedInitial: 'Weekend Trip',
      theme: 'Personal album theme', note: 'The shared album keeps Teal98.',
      unavailable: 'CobaltXP unavailable. Reload to retry.', required: 'Required.', autoplay: 'Autoplay slideshow',
      temporary: 'Reloading resets both albums.', help: 'Help',
      tips: 'Save and Restore apply to one album at a time. Switching themes keeps your edits.',
      title: 'Album Settings', name: 'Album name', initial: 'Summer Album',
      hint: 'Required. Reloading resets these settings.', error: 'Enter an album name.',
      playback: 'Start the slideshow automatically', save: 'Save', restore: 'Restore',
      ready: 'Default settings', unchanged: 'No changes', dirty: 'Unsaved changes', saved: 'Settings saved',
      restored: 'Settings restored', invalid: 'Not saved',
    },
    'zh-CN': {
      personal: '个人相册', shared: '共享相册', sharedInitial: '周末出游',
      theme: '个人相册主题', note: '共享相册始终使用 Teal98。',
      unavailable: 'CobaltXP 不可用，请刷新重试。', required: '必填。', autoplay: '自动放映',
      temporary: '刷新页面后，两本相册都会恢复默认设置。', help: '帮助',
      tips: '保存和还原只对当前相册生效。切换主题会保留你正在编辑的内容。',
      title: '相册设置', name: '相册名称', initial: '夏日相册',
      hint: '名称必填。刷新页面后恢复默认设置。', error: '请输入相册名称。',
      playback: '自动开始放映', save: '保存', restore: '还原',
      ready: '默认设置', unchanged: '无新更改', dirty: '更改未保存', saved: '已保存到本页',
      restored: '已还原设置', invalid: '未保存',
    },
  };

  function bindForm(form) {
    const {album, automatic} = form.elements;
    const hint = form.querySelector('.rui-hint');
    const error = form.querySelector('.rui-error');
    const status = form.querySelector('output');
    const restore = form.querySelector('button[type=reset]');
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

    form.querySelector('button[type=submit]').disabled = false;
    return locale => {
      text = messages[locale];
      if (!saved) {
        album.value = text[form.dataset.album || 'initial'];
        saved = values();
      }
      update(feedback);
    };
  }

  const pair = document.getElementById('album-pair');
  const page = pair || document.getElementById('album-settings');
  if (!page) return;
  const forms = pair ? [...pair.querySelectorAll('form#personal, form#shared')] : [page];
  const renderForms = forms.map(bindForm);
  const language = page.querySelector(':scope > header .rui-language');
  const copy = pair ? [...pair.querySelectorAll(':scope > header, :scope > .preferences, :scope > footer'), ...forms] : forms;
  BevelBay.bindLanguage(language, locale => {
    const text = messages[locale];
    document.title = text.title + ' · BevelBay';
    for (const section of copy) {
      for (const node of section.querySelectorAll('[data-copy]')) {
        if (Object.hasOwn(text, node.dataset.copy)) node.textContent = text[node.dataset.copy];
      }
    }
    for (const translate of renderForms) translate(locale);
  });
  language.hidden = false;
})();
