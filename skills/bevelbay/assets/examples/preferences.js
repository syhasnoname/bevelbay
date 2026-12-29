(() => {
  'use strict';

  const messages = {
    'zh-CN': {
      album: '夏日相册', title: '相册设置', help: '帮助',
      intro: '设置仅在本页演示，刷新后恢复默认值。',
      tips: '选一张图作为预览起点。取消自动放映后，可手动切换到下一张。点「还原」可撤销上次保存后的修改。',
      playback: '放映方式', automatic: '自动放映', interval: '间隔', seconds: n => n + ' 秒',
      order: '播放顺序', forward: '顺序播放', reverse: '倒序播放',
      preview: '放映预览', breeze: '海风', sunset: '晚霞', night: '星夜',
      progress: '放映进度', position: (n, name) => '第 ' + n + ' 张，' + name,
      start: '开始预览', pause: '暂停预览', replay: '重新预览', next: '下一张',
      save: '保存', restore: '还原', defaults: '默认设置', dirty: '更改未保存',
      unchanged: '无新更改', saved: '已保存到本页', restored: '已还原设置',
    },
    en: {
      album: 'Summer Album', title: 'Album Settings', help: 'Help',
      intro: 'Settings last until you reload this page.',
      tips: 'Pick a photo to start the preview. Turn off autoplay to advance one photo at a time. Choose Restore to undo changes since your last save.',
      playback: 'Playback', automatic: 'Autoplay', interval: 'Interval', seconds: n => n + ' sec',
      order: 'Play order', forward: 'Forward', reverse: 'Reverse',
      preview: 'Slideshow preview', breeze: 'Sea Breeze', sunset: 'Sunset', night: 'Starry Night',
      progress: 'Slideshow progress', position: (n, name) => 'Photo ' + n + ', ' + name,
      start: 'Start preview', pause: 'Pause preview', replay: 'Replay', next: 'Next photo',
      save: 'Save', restore: 'Restore', defaults: 'Default settings', dirty: 'Unsaved changes',
      unchanged: 'No changes', saved: 'Settings saved', restored: 'Settings restored',
    },
  };

  const help = document.getElementById('preferences-help');
  const tips = document.getElementById('preferences-tips');
  help.addEventListener('click', () => {
    tips.hidden = !tips.hidden;
    help.setAttribute('aria-expanded', !tips.hidden);
  });

  const form = document.getElementById('album-preferences');
  const theme = form.closest('.rui-theme-cobaltxp') ? 'CobaltXP' : 'Teal98';
  const { automatic, seconds, order } = form.elements;
  const strip = form.querySelector('.preferences-photos');
  const photos = [...strip.children];
  const progress = form.querySelector('progress');
  const play = form.querySelector('#preferences-play');
  const status = form.querySelector('output');
  let text;
  let feedback = 'defaults';
  let current = 0;
  let timer;

  function settings() {
    return { automatic: automatic.checked, seconds: seconds.value, order: order.value };
  }
  let saved = settings();

  function showStatus(key) {
    feedback = key;
    status.value = text[key];
  }

  // 翻译只读取当前预览状态，保留已过去的放映时间。
  function renderPreview() {
    const photo = strip.children[current];
    for (const button of photos) button.setAttribute('aria-pressed', button === photo);
    progress.value = current + 1;
    progress.nextElementSibling.textContent = (current + 1) + ' / ' + photos.length;
    progress.setAttribute('aria-valuetext', text.position(current + 1, photo.textContent.trim()));
    if (!automatic.checked) play.textContent = text.next;
    else if (current === photos.length - 1) play.textContent = text.replay;
    else play.textContent = timer ? text.pause : text.start;
  }

  function preview(index, running = false) {
    clearTimeout(timer);
    timer = null;
    current = index;
    if (running && automatic.checked && index < photos.length - 1) {
      timer = setTimeout(() => preview(index + 1, true), Number(seconds.value) * 1000);
    }
    renderPreview();
  }

  function update() {
    seconds.disabled = !automatic.checked;
    const ordered = order.value === 'reverse' ? [...photos].reverse() : photos;
    if (strip.firstElementChild !== ordered[0]) {
      strip.append(...ordered);
      current = 0;
    }
    preview(current);
  }

  for (const photo of photos) {
    photo.addEventListener('click', () => preview([...strip.children].indexOf(photo)));
  }
  play.addEventListener('click', () => {
    if (!automatic.checked) preview((current + 1) % photos.length);
    else if (timer) preview(current);
    else preview(current === photos.length - 1 ? 0 : current, true);
  });

  form.addEventListener('change', () => {
    update();
    const edited = settings();
    const dirty = Object.keys(saved).some(key => saved[key] !== edited[key]);
    showStatus(dirty ? 'dirty' : 'unchanged');
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    saved = settings();
    showStatus('saved');
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    automatic.checked = saved.automatic;
    seconds.value = saved.seconds;
    order.value = saved.order;
    update();
    showStatus('restored');
  });

  BevelBay.bindLanguage(document.querySelector('.rui-language'), locale => {
    text = messages[locale];
    document.title = text.title + ' · BevelBay ' + theme;
    for (const node of document.querySelectorAll('.preferences-demo [data-copy]')) {
      node.textContent = text[node.dataset.copy];
    }
    for (const option of seconds.options) option.textContent = text.seconds(option.value);
    progress.setAttribute('aria-label', text.progress);
    showStatus(feedback);
    renderPreview();
  });
})();
