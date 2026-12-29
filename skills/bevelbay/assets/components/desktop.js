(() => {
  'use strict';

  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;
  const desktops = new WeakMap();
  const ignoreKey = event => event.defaultPrevented || event.isComposing || event.keyCode === 229;
  const strings = {
    en: {
      start: 'Start', startMenu: 'Start menu', minimize: 'Minimize', maximize: 'Maximize',
      resize: 'Resize window. Drag or use the arrow keys. Escape returns to the app.',
      restore: 'Restore', close: 'Close', unknown: 'Unknown app',
      invalid: 'An app needs a unique id, a title and a mount function'
    },
    'zh-CN': {
      start: '开始', startMenu: '开始菜单', minimize: '最小化', maximize: '最大化',
      resize: '调整窗口大小。拖动或按方向键，按 Esc 返回应用。',
      restore: '还原', close: '关闭', unknown: '未注册的应用',
      invalid: '应用需提供唯一 id、title 和 mount'
    }
  };

  function element(parent, tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    parent?.append(node);
    return node;
  }

  ui.createDesktop = function createDesktop(root, options = {}) {
    if (desktops.has(root)) return desktops.get(root);
    // Bind once so loading another icon set cannot change an existing desktop.
    const iconProvider = options.iconProvider ?? ui.icon;
    if (typeof iconProvider !== 'function') {
      throw new TypeError('Load the desktop icon script or pass an iconProvider function');
    }

    // Each desktop owns its language. Pre-locale projects retain the Chinese UI.
    const messages = options.messages || {};
    function resolveLocale(tag) {
      if (/^zh(?:-|$)/i.test(tag)) return 'zh-CN';
      if (/^en(?:-|$)/i.test(tag)) return 'en';
      return Object.hasOwn(messages, tag) ? tag : 'en';
    }
    let locale = resolveLocale(options.locale ?? 'zh-CN');
    function t(key, catalog = strings) {
      return messages[locale]?.[key] ?? catalog[locale]?.[key] ?? messages.en?.[key] ?? catalog.en[key] ?? key;
    }
    if (options.languageButton && !ui.languageLabel) {
      throw new Error('Load locales/language.js before enabling languageButton');
    }

    const apps = new Map();
    const stack = []; // 从后到前，只保留打开且未最小化的窗口。
    const events = new AbortController();
    const listen = (node, type, fn, capture = false) =>
      node.addEventListener(type, fn, { capture, signal: events.signal });

    function button(parent, className, action, label, icon, size) {
      const node = element(parent, 'button', className);
      node.type = 'button';
      if (icon) node.append(iconProvider(icon, size));
      if (label) element(node, 'span', '', label);
      listen(node, 'click', action);
      return node;
    }

    const desktop = element(root, 'div', 'rui-desktop');
    desktop.lang = locale;
    const area = element(desktop, 'div', 'rui-workspace');
    const icons = element(area, 'div', 'rui-icons');
    const bar = element(desktop, 'div', 'rui-taskbar');
    const start = button(bar, 'rui-start rui-btn', () => toggleMenu(menu.hidden), t('start'), 'start', 21);
    const menu = element(bar, 'div', 'rui-start-menu');
    const tasks = element(bar, 'div', 'rui-tasks');
    const language = options.languageButton && button(bar, 'rui-language rui-btn',
      () => setLocale(locale === 'zh-CN' ? 'en' : 'zh-CN'));
    if (language) ui.languageLabel(language, locale);
    const clock = element(bar, 'time', 'rui-clock');
    menu.hidden = true;
    menu.setAttribute('role', 'group');
    menu.setAttribute('aria-label', t('startMenu'));
    start.setAttribute('aria-expanded', 'false');

    let clockTimer;
    function tick() {
      clearTimeout(clockTimer);
      const now = new Date();
      const format = locale === 'zh-CN' ? locale : 'en';
      clock.textContent = now.toLocaleTimeString(format, {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
      clock.title = now.toLocaleDateString(format, {dateStyle: 'long'});
      clockTimer = setTimeout(tick, 60000 - Date.now() % 60000);
    }
    tick();

    function toggleMenu(show) {
      menu.hidden = !show;
      start.setAttribute('aria-expanded', show);
      if (show) menu.firstElementChild?.focus();
    }

    listen(document, 'pointerdown', event => {
      if (!menu.hidden && !menu.contains(event.target) && !start.contains(event.target)) toggleMenu(false);
    }, true);
    listen(bar, 'focusout', event => {
      if (!menu.contains(event.relatedTarget) && !start.contains(event.relatedTarget)) toggleMenu(false);
    });
    listen(bar, 'keydown', event => {
      if (ignoreKey(event)) return;
      if (event.key === 'Escape' && !menu.hidden) {
        toggleMenu(false);
        start.focus();
      } else if (event.target === start && event.key === 'ArrowDown') {
        toggleMenu(true);
      } else if (menu.contains(event.target) && event.key === 'ArrowDown') {
        (event.target.nextElementSibling || menu.firstElementChild).focus();
      } else if (menu.contains(event.target) && event.key === 'ArrowUp') {
        (event.target.previousElementSibling || menu.lastElementChild).focus();
      } else return;
      event.preventDefault();
    });

    const top = () => stack.at(-1);
    const compact = () => area.clientWidth <= 560;
    const clamp = (n, max) => Math.max(0, Math.min(Math.round(n), max));
    const minWidth = 304, minHeight = 220;
    const steps = { ArrowUp: [0,-16], ArrowDown: [0,16], ArrowLeft: [-16,0], ArrowRight: [16,0] };

    function availableWidth(w, app) {
      if (!compact()) return w;
      return Math.min(w, Math.max(app.resizable ? minWidth : 0, w - 22));
    }

    function layout(app) {
      const { clientWidth: w, clientHeight: h } = area;
      const small = compact();
      // 窄屏和桌面各自记住上次拖动位置。
      const pos = small ? app.narrow : app;
      const width = app.max ? w : Math.min(pos.width ?? app.width, availableWidth(w, app));
      const height = app.max ? h : Math.min(pos.height ?? app.compactHeight, h);
      const centerX = (w - width) / 2;
      const centerY = (h - height) / 2;
      const left = pos.x ?? (small ? centerX : Math.max(90, centerX + app.offset));
      const upper = pos.y ?? (small ? centerY : centerY + app.offset / 2);
      Object.assign(app.frame.style, {
        width: width + 'px', height: height + 'px',
        left: clamp(left, w - width) + 'px', top: clamp(upper, h - height) + 'px',
      });
    }

    function render(changed, reason) {
      for (const app of apps.values()) {
        if (!app.frame) continue;
        const active = app === top();
        const visible = app.state === 'open' && (active || !compact());
        app.frame.classList.toggle('is-active', active);
        app.task.setAttribute('aria-pressed', active);
        if (visible) {
          app.frame.hidden = false;
          app.frame.style.zIndex = stack.indexOf(app) + 1;
          layout(app);
        }
        if (visible !== app.visible || (changed === app && reason === 'close')) {
          app.visible = visible;
          app.hooks.onVisibility?.(visible, app === changed ? reason : visible ? 'reveal' : 'cover');
        }
        // Let the app read its actual scroll offsets before the frame becomes unmeasurable.
        if (!visible) {
          app.resizing = null;
          app.frame.hidden = true;
        }
      }
      if (top()) revealTask(top().task);
    }

    // 只滚动任务列表，避免把嵌入桌面的宿主页面也带着滚动。
    function revealTask(task) {
      const x = task.offsetLeft;
      if (x < tasks.scrollLeft) tasks.scrollLeft = x;
      else if (x + task.offsetWidth > tasks.scrollLeft + tasks.clientWidth) {
        tasks.scrollLeft = x + task.offsetWidth - tasks.clientWidth;
      }
    }

    function move(app, x, y) {
      const pos = compact() ? app.narrow : app;
      pos.x = clamp(x, area.clientWidth - app.frame.offsetWidth);
      pos.y = clamp(y, area.clientHeight - app.frame.offsetHeight);
      layout(app);
    }

    function resize(app, width, height) {
      const pos = compact() ? app.narrow : app;
      const {offsetLeft: x, offsetTop: y} = app.frame;
      // Anchor the top left corner. When space is scarce, the work area wins.
      pos.x = x;
      pos.y = y;
      pos.width = clamp(Math.max(minWidth, width), Math.min(area.clientWidth - x, availableWidth(area.clientWidth, app)));
      pos.height = clamp(Math.max(minHeight, height), area.clientHeight - y);
      layout(app);
    }

    // Raising a background window by its frame does not go through the taskbar open path.
    function focusForDrag(app, event) {
      event.preventDefault();
      if (!app.content.contains(document.activeElement)) focus(app);
    }

    function addResizeHandle(app) {
      const frame = app.frame;
      frame.classList.add('is-resizable');
      const grip = app.grip = element(frame, 'button', 'rui-resize');
      grip.type = 'button';
      grip.title = t('resize');
      grip.setAttribute('aria-label', grip.title);
      listen(grip, 'pointerdown', event => {
        if (!event.isPrimary || event.button !== 0 || app.max) return;
        focusForDrag(app, event);
        const rect = frame.getBoundingClientRect();
        app.resizing = {id: event.pointerId, x: event.clientX, y: event.clientY,
          width: frame.offsetWidth, height: frame.offsetHeight,
          scaleX: frame.offsetWidth / rect.width, scaleY: frame.offsetHeight / rect.height};
        grip.setPointerCapture(event.pointerId);
      });
      listen(grip, 'pointermove', event => {
        const drag = app.resizing;
        if (drag?.id !== event.pointerId) return;
        resize(app, drag.width + (event.clientX - drag.x) * drag.scaleX,
          drag.height + (event.clientY - drag.y) * drag.scaleY);
      });
      listen(grip, 'lostpointercapture', () => { app.resizing = null; });
      listen(grip, 'keydown', event => {
        if (app.max || ignoreKey(event) || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          focus(app, false);
          return;
        }
        const step = steps[event.key];
        if (!step) return;
        event.preventDefault();
        resize(app, frame.offsetWidth + step[0], frame.offsetHeight + step[1]);
      });
    }

    function maximize(app) {
      app.max = !app.max;
      app.resizing = null;
      if (app.grip) app.grip.hidden = app.max;
      app.frame.classList.toggle('is-maximized', app.max);
      app.zoom.title = t(app.max ? 'restore' : 'maximize');
      app.zoom.setAttribute('aria-label', app.zoom.title);
      layout(app);
    }

    function mount(app) {
      const frame = app.frame = element(area, 'section', 'rui-window');
      frame.dataset.app = app.id;
      frame.tabIndex = -1;
      frame.setAttribute('role', 'dialog');
      frame.setAttribute('aria-label', app.title);
      const title = element(frame, 'div', 'rui-titlebar');
      title.append(iconProvider(app.icon, 20));
      element(title, 'span', 'rui-title', app.title).title = app.title;
      function control(action, label, callback) {
        const node = button(title, 'rui-btn', callback);
        node.dataset.action = action;
        node.title = label;
        node.setAttribute('aria-label', label);
        element(node, 'i', '');
        return node;
      }
      control('minimize', t('minimize'), () => desk.minimize(app.id));
      app.zoom = control('maximize', t('maximize'), () => maximize(app));
      control('close', t('close'), () => desk.close(app.id));
      const content = app.content = element(frame, 'div', 'rui-content');
      if (app.resizable) addResizeHandle(app);
      layout(app);
      app.hooks = app.mount(content, desk) || {};

      // 激活时保持原有 DOM 顺序，以免打断输入、指针捕获或 Tab 导航。
      const activate = () => { if (app !== top()) raise(app, 'activate'); };
      listen(frame, 'pointerdown', activate, true);
      listen(frame, 'focusin', activate);
      listen(frame, 'keydown', event => {
        if (ignoreKey(event) || !event.shiftKey || event.ctrlKey || event.altKey || event.metaKey ||
            app.max || event.target.closest('input, textarea, select, [contenteditable]')) return;
        const step = steps[event.key];
        if (!step) return;
        move(app, frame.offsetLeft + step[0], frame.offsetTop + step[1]);
        event.preventDefault();
      });
      listen(title, 'dblclick', event => {
        if (!event.target.closest('button')) maximize(app);
      });
      listen(title, 'pointerdown', event => {
        if (event.target.closest('button') || !event.isPrimary || event.button !== 0) return;
        if (app.resizable) focusForDrag(app, event);
        if (app.max) return;
        app.drag = { id: event.pointerId, x: event.clientX - frame.offsetLeft, y: event.clientY - frame.offsetTop };
        title.setPointerCapture(event.pointerId);
      });
      listen(title, 'pointermove', event => {
        if (app.drag?.id === event.pointerId) move(app, event.clientX - app.drag.x, event.clientY - app.drag.y);
      });
      listen(title, 'lostpointercapture', () => { app.drag = null; });
    }

    function focus(app, returning = true) {
      app.hooks.focus?.();
      if (!app.frame.contains(document.activeElement)) app.frame.focus({preventScroll: true});
      if (returning && app.frame.contains(document.activeElement)) {
        document.activeElement.classList.add('rui-focus-returned');
      }
    }
    listen(desktop, 'focusout', event => event.target.classList.remove('rui-focus-returned'));

    function removeFromStack(app) {
      const i = stack.indexOf(app);
      if (i >= 0) stack.splice(i, 1);
    }

    function raise(app, reason) {
      removeFromStack(app);
      stack.push(app);
      app.state = 'open';
      render(app, reason);
    }

    function open(id) {
      const app = apps.get(id);
      if (!app) throw new Error(t('unknown') + ' ' + id);
      toggleMenu(false);
      const returning = !!app.frame && !app.visible;
      if (!app.frame) mount(app);
      if (app.state === 'closed') tasks.append(app.task);
      raise(app, app.state === 'minimized' ? 'restore' : 'open');
      focus(app, returning);
    }

    function hide(id, close) {
      const app = apps.get(id);
      if (!app || app.state === 'closed' || (!close && app.state === 'minimized')) return;
      const transfer = app === top() || app.frame.contains(document.activeElement) || app.task === document.activeElement;
      removeFromStack(app);
      app.drag = null;
      app.state = close ? 'closed' : 'minimized';
      if (close) app.task.remove();
      render(app, close ? 'close' : 'minimize');
      if (!transfer) return;
      if (top()) focus(top());
      else if (close) app.shortcut.focus({preventScroll: true});
      else {
        revealTask(app.task);
        app.task.focus({preventScroll: true});
        app.task.classList.add('rui-focus-returned');
      }
    }

    function setLocale(tag) {
      const next = resolveLocale(tag);
      if (locale === next || events.signal.aborted) return;
      locale = next;
      desktop.lang = locale;
      if (language) ui.languageLabel(language, locale);
      start.querySelector('span').textContent = t('start');
      menu.setAttribute('aria-label', t('startMenu'));
      tick();
      for (const app of apps.values()) {
        app.title = resolveText(app.titleSource);
        const label = resolveText(app.labelSource);
        for (const node of [app.shortcut, app.entry, app.task]) {
          node.querySelector('span').textContent = label;
          node.title = app.title;
        }
        if (!app.frame) continue;
        app.frame.setAttribute('aria-label', app.title);
        if (app.grip) {
          app.grip.title = t('resize');
          app.grip.setAttribute('aria-label', app.grip.title);
        }
        const bar = app.frame.firstElementChild;
        const title = bar.querySelector('.rui-title');
        title.textContent = title.title = app.title;
        for (const control of bar.querySelectorAll('[data-action]')) {
          control.title = t(control === app.zoom && app.max ? 'restore' : control.dataset.action);
          control.setAttribute('aria-label', control.title);
        }
        app.hooks.onLocaleChange?.(locale);
      }
      options.onLocaleChange?.(locale);
      if (top()) revealTask(top().task);
    }

    const resolveText = source => typeof source === 'function' ? source(desk) : source;
    function register({
      id, title, label = title, icon = 'folder', width = 400, height = 300,
      compactHeight = height, x, y, mount, resizable = false,
    }) {
      if (!id || apps.has(id) || !title || typeof mount !== 'function') {
        throw new Error(t('invalid'));
      }
      const titleSource = title, labelSource = label;
      title = resolveText(titleSource);
      label = resolveText(labelSource);
      const launch = () => open(id);
      const shortcut = button(icons, 'rui-shortcut', launch, label, icon, 32);
      const entry = button(menu, 'rui-menu-item', launch, label, icon, 28);
      const task = button(null, 'rui-task rui-btn', () => {
        if (top()?.id === id) desk.minimize(id);
        else open(id);
      }, label, icon, 16);
      for (const node of [shortcut, entry, task]) {
        node.dataset.app = id;
        node.title = title;
      }
      // Leave growing room to the right of a resizable window, even when registered last.
      const offset = apps.size === 0 ? -Math.min(220, width / 2) : resizable ? 48 : 96 + (apps.size - 1) * 24;
      apps.set(id, { id, title, icon, width, height, compactHeight, x, y, offset, mount, resizable,
        shortcut, entry, task, titleSource, labelSource, narrow: {}, state: 'closed', visible: false });
    }

    const observer = new ResizeObserver(() => render());
    observer.observe(area);
    function destroy() {
      if (events.signal.aborted) return;
      events.abort();
      clearTimeout(clockTimer);
      observer.disconnect();
      for (const app of apps.values()) app.hooks?.destroy?.();
      desktop.remove();
      apps.clear();
      stack.length = 0;
      desktops.delete(root);
    }

    const desk = {
      get locale() { return locale; },
      icon: iconProvider,
      t, setLocale, register, open, restore: open, minimize: id => hide(id, false), close: id => hide(id, true), destroy
    };
    desktops.set(root, desk);
    return desk;
  };
})();
