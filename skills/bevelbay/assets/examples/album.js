(() => {
  'use strict';

  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;
  const strings = {
    en: {
      albumMenu: 'Album menu', file: 'File', view: 'View', show: 'Show', help: 'Help',
      albumFiles: 'Album files', viewPhotos: 'View photos', previous: 'Previous', next: 'Next',
      slideshow: 'Slideshow', startShow: 'Start slideshow', pauseShow: 'Pause slideshow',
      interval: 'Every {seconds} seconds', albumHelp: 'Album help', dismiss: 'OK',
      helpText: 'Swipe or use the arrow keys to change pictures. Press Esc to close a menu or pause.',
      tools: 'Album controls', folder: 'Album', prev: 'Prev', play: 'Play', pause: 'Pause',
      breeze: 'Breeze', sunset: 'Sunset', stars: 'Stars',
      breezeAlt: 'A sailboat beyond a coastal crossing on a clear day',
      sunsetAlt: 'A red tram passes the coast at sunset',
      starsAlt: 'A cat watches a meteor under the beam of a lighthouse'
    },
    'zh-CN': {
      albumMenu: '相册菜单', file: '文件(F)', view: '查看(V)', show: '放映(S)', help: '帮助(H)',
      albumFiles: '相册文件', viewPhotos: '查看图片', previous: '上一张', next: '下一张',
      slideshow: '幻灯片放映', startShow: '开始放映', pauseShow: '暂停放映',
      interval: '每 {seconds} 秒切换', albumHelp: '相册帮助', dismiss: '知道了',
      helpText: '用左右方向键或横滑照片翻页。按 Esc 收起菜单或暂停放映。',
      tools: '相册操作', folder: '相册', prev: '上一张', play: '放映', pause: '暂停',
      breeze: '海风', sunset: '晚霞', stars: '星夜',
      breezeAlt: '蓝天白云下的海边道口，远处有一艘帆船',
      sunsetAlt: '红色电车驶过落日下的海岸',
      starsAlt: '月光下的灯塔照亮海面，黑猫望着流星'
    }
  };
  let nextAlbum = 0;

  ui.mountAlbum = function mountAlbum(container, desk) {
    const root = document.createElement('div');
    const id = 'rui-album-' + (++nextAlbum);
    root.className = 'rui-album';
    root.innerHTML = `
      <div class="rui-album-bar" role="group" data-label="albumMenu">
        <button type="button" aria-controls="${id}-files" aria-expanded="false" data-menu="file" data-key="F"></button>
        <button type="button" aria-controls="${id}-view" aria-expanded="false" data-menu="view" data-key="V"></button>
        <button type="button" aria-controls="${id}-show" aria-expanded="false" data-menu="show" data-key="S"></button>
        <button type="button" aria-controls="${id}-help" aria-expanded="false" data-menu="help" data-key="H"></button>
      </div>
      <div class="rui-album-popup" id="${id}-files" role="group" data-label="albumFiles" hidden></div>
      <div class="rui-album-popup" id="${id}-view" role="group" data-label="viewPhotos" hidden>
        <button type="button" data-step="-1"><span data-text="previous"></span><kbd>←</kbd></button>
        <button type="button" data-step="1"><span data-text="next"></span><kbd>→</kbd></button>
      </div>
      <div class="rui-album-popup" id="${id}-show" role="group" data-label="slideshow" hidden>
        <button type="button" data-play></button>
        <button type="button" data-seconds="3" aria-pressed="true"></button>
        <button type="button" data-seconds="5" aria-pressed="false"></button>
      </div>
      <div class="rui-album-popup" id="${id}-help" role="group" data-label="albumHelp" hidden>
        <p data-text="helpText"></p>
        <button type="button" data-text="dismiss"></button>
      </div>
      <div class="rui-album-picture"></div>
      <div class="rui-album-tools" role="group" data-label="tools">
        <button class="rui-btn" type="button" aria-controls="${id}-files" aria-expanded="false"><span data-text="folder"></span></button>
        <button class="rui-btn" type="button" data-step="-1"><i></i><span data-text="prev"></span></button>
        <button class="rui-btn" type="button" data-play><i></i><span></span></button>
        <button class="rui-btn" type="button" data-step="1"><span data-text="next"></span><i></i></button>
      </div>
      <div class="rui-album-status" role="status" aria-atomic="true">
        <span><b></b>.bmp</span><span>320 × 154</span><span></span>
      </div>`;

    const find = selector => root.querySelector(selector);
    const menus = [...root.querySelectorAll('.rui-album-bar button')];
    const picture = find('.rui-album-picture');
    const files = find('#' + id + '-files');
    const play = find('.rui-album-tools [data-play]');
    const next = find('.rui-album-tools [data-step="1"]');
    const icon = desk.icon ?? ui.icon;
    find('.rui-album-tools button').prepend(icon('folder', 20));
    const t = key => desk.t(key, strings);
    const scenes = ['breeze', 'sunset', 'stars'].map((key, index) => {
      const canvas = ui.createAlbumScene(index);
      canvas.setAttribute('role', 'img');
      const thumbnail = canvas.cloneNode();
      thumbnail.setAttribute('aria-hidden', 'true');
      thumbnail.getContext('2d').drawImage(canvas, 0, 0);
      const item = document.createElement('button');
      item.type = 'button';
      item.dataset.scene = index;
      const caption = document.createElement('span');
      item.append(thumbnail, caption);
      files.append(item);
      return { key, canvas, item, caption };
    });
    container.append(root);

    let page = 0;
    let seconds = 3;
    let playing = false;
    let visible = true;
    let timer, popup, owner, swipe;

    // 恢复窗口时，从当前照片重新计时。
    function schedule() {
      clearTimeout(timer);
      if (visible && playing && !popup && !document.hidden) {
        timer = setTimeout(() => show(page + 1), seconds * 1000);
      }
    }

    function show(index) {
      page = (index + scenes.length) % scenes.length;
      const scene = scenes[page];
      picture.replaceChildren(scene.canvas);
      find('.rui-album-status b').textContent = t(scene.key);
      find('.rui-album-status span:last-child').textContent = (page + 1) + ' / ' + scenes.length;
      for (const { item } of scenes) item.setAttribute('aria-current', item === scene.item);
      schedule();
    }

    function setPlaying(value) {
      playing = value;
      play.classList.toggle('is-playing', value);
      playLabels();
      schedule();
    }

    function playLabels() {
      play.querySelector('span').textContent = t(playing ? 'pause' : 'play');
      find('.rui-album-popup [data-play]').textContent = t(playing ? 'pauseShow' : 'startShow');
    }

    function translate() {
      for (const el of root.querySelectorAll('[data-label]')) el.setAttribute('aria-label', t(el.dataset.label));
      for (const el of root.querySelectorAll('[data-text]')) el.textContent = t(el.dataset.text);
      for (const el of root.querySelectorAll('[data-seconds]')) {
        el.textContent = t('interval').replace('{seconds}', el.dataset.seconds);
      }
      for (const el of menus) {
        const text = t(el.dataset.menu);
        const pos = text.indexOf(el.dataset.key);
        if (pos < 0) el.textContent = text;
        else {
          const u = document.createElement('u');
          u.textContent = text[pos];
          el.replaceChildren(text.slice(0, pos), u, text.slice(pos + 1));
        }
      }
      for (const {key, caption, canvas} of scenes) {
        caption.textContent = t(key) + '.bmp';
        canvas.setAttribute('aria-label', t(key) + (desk.locale === 'zh-CN' ? '，' : ', ') + t(key + 'Alt'));
      }
      find('.rui-album-status b').textContent = t(scenes[page].key);
      playLabels();
      positionPanel();
    }

    function positionPanel() {
      if (!popup) return;
      const left = Math.min(owner.offsetLeft, root.clientWidth - popup.offsetWidth - 3);
      popup.style.left = Math.max(3, left) + 'px';
      const top = menus.includes(owner) ? owner.offsetTop + owner.offsetHeight : owner.offsetTop - popup.offsetHeight;
      popup.style.top = Math.max(0, top) + 'px';
    }

    function closePanel(restoreFocus = false) {
      if (!popup) return;
      const trigger = owner;
      popup.hidden = true;
      popup = owner = null;
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) trigger.focus({ preventScroll: true });
      schedule();
    }

    function openPanel(trigger) {
      closePanel();
      owner = trigger;
      popup = find('#' + trigger.getAttribute('aria-controls'));
      owner.setAttribute('aria-expanded', 'true');
      popup.hidden = false;
      positionPanel();
      (popup.querySelector('[aria-current="true"]') || popup.querySelector('button')).focus();
      schedule();
    }

    root.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('aria-controls')) {
        if (owner === button) closePanel(true);
        else openPanel(button);
        return;
      }
      closePanel(true);
      const data = button.dataset;
      if (data.scene !== undefined) show(Number(data.scene));
      if (data.step) show(page + Number(data.step));
      if (data.play !== undefined) setPlaying(!playing);
      if (data.seconds) {
        seconds = Number(data.seconds);
        for (const option of root.querySelectorAll('[data-seconds]')) {
          option.setAttribute('aria-pressed', option === button);
        }
        schedule();
      }
    });

    root.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
          event.ctrlKey || event.metaKey || event.shiftKey) return;
      const { key, target } = event;
      const dx = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0;
      const dy = key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0;
      if (event.altKey) {
        const index = 'fvsh'.indexOf(key.toLowerCase());
        if (index < 0) return;
        openPanel(menus[index]);
      } else if (key === 'Escape' && popup) {
        closePanel(true);
      } else if (key === 'Escape' && playing) {
        setPlaying(false);
      } else if (popup && dy) {
        const items = [...popup.querySelectorAll('button')];
        items[(items.indexOf(target) + dy + items.length) % items.length].focus();
      } else if (dx && menus.includes(owner)) {
        openPanel(menus[(menus.indexOf(owner) + dx + menus.length) % menus.length]);
      } else if (!popup && dy && menus.includes(target)) {
        openPanel(target);
      } else if (!popup && dx) {
        show(page + dx);
      } else return;
      event.preventDefault();
      event.stopPropagation();
    });

    root.addEventListener('focusout', event => {
      if (popup && !popup.contains(event.relatedTarget) && owner !== event.relatedTarget) closePanel();
    });
    function dismissOutside(event) {
      if (popup && !popup.contains(event.target) && !owner.contains(event.target)) closePanel();
    }
    document.addEventListener('pointerdown', dismissOutside, true);
    document.addEventListener('visibilitychange', schedule);
    const observer = new ResizeObserver(positionPanel);
    observer.observe(root);

    picture.addEventListener('pointerdown', event => {
      next.focus({ preventScroll: true });
      if (event.pointerType !== 'touch' || !event.isPrimary) return;
      swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
      picture.setPointerCapture(event.pointerId);
    });
    picture.addEventListener('pointerup', event => {
      if (swipe?.id !== event.pointerId) return;
      const dx = event.clientX - swipe.x;
      if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(event.clientY - swipe.y)) {
        show(page + (dx < 0 ? 1 : -1));
      }
    });
    picture.addEventListener('lostpointercapture', () => { swipe = null; });
    translate();
    show(0);

    return {
      onLocaleChange: translate,
      onVisibility(value, reason) {
        visible = value;
        if (!value) {
          swipe = null;
          closePanel();
          if (reason === 'close') setPlaying(false);
        }
        schedule();
      },
      focus() { next.focus({ preventScroll: true }); },
      destroy() {
        visible = false;
        clearTimeout(timer);
        observer.disconnect();
        document.removeEventListener('pointerdown', dismissOutside, true);
        document.removeEventListener('visibilitychange', schedule);
        root.remove();
      },
    };
  };
})();
