(() => {
  'use strict';

  const ui = window.BevelBay;
  const instances = new WeakMap();
  const strings = {
    en: {
      folders: 'Folders', prev: 'Previous', next: 'Next', read: 'Read', back: 'Back to list',
      reading: 'Reading pane', empty: 'This folder is empty.', noMail: 'No message to display.',
      noFolders: 'No folders', readOnly: 'Read only', date: 'Fri, 17 Jul 1998',
      count: n => n + (n === 1 ? ' message' : ' messages'), position: (i, n) => i + ' of ' + n
    },
    'zh-CN': {
      folders: '文件夹', prev: '上一封', next: '下一封', read: '阅读', back: '返回列表',
      reading: '阅读', empty: '此文件夹没有来信', noMail: '没有可阅读的邮件',
      noFolders: '暂无文件夹', readOnly: '离线只读', date: '1998 年 7 月 17 日 · 星期五',
      count: n => n + ' 封来信', position: (i, n) => '第 ' + i + ' 封，共 ' + n + ' 封'
    }
  };

  function copyText(value, required = false) {
    const valid = s => typeof s === 'string' && (!required || s.trim());
    if (valid(value)) return value;
    if (valid(value?.en) && valid(value?.['zh-CN'])) return {en: value.en, 'zh-CN': value['zh-CN']};
    throw new TypeError('Expected text or a pair of English and Chinese strings');
  }

  // Validate and copy messages first. createTree/setNodes checks the hierarchy before committing it.
  function prepare(data) {
    if (!Array.isArray(data?.nodes) || !Array.isArray(data.messages)) {
      throw new TypeError('Expected folder and message arrays');
    }
    const nodes = data.nodes.map(({id, parentId, label}) => ({
      id, parentId, label: copyText(label, true), messages: [], selected: null, top: 0
    }));
    const folders = new Map(nodes.map(node => [node.id, node]));
    const ids = new Set();
    for (const {id, folderId, subject, from, time, body} of data.messages) {
      if (typeof id !== 'string' || !id.trim() || ids.has(id)) throw new TypeError('Invalid or duplicate message ID');
      if (!folders.has(folderId)) throw new TypeError('Unknown message folder');
      if (typeof time !== 'string' || !time.trim()) throw new TypeError('Expected a message time');
      ids.add(id);
      folders.get(folderId).messages.push({
        id, subject: copyText(subject), from: copyText(from), time, body: copyText(body)
      });
    }
    return {nodes, folders, first: folders.get(data.currentId) || nodes.find(node => node.parentId === null)};
  }

  // A resize can precede the scroll event. Interpret the last offset in the old layout.
  function readingPosition(app, article, letter, signal) {
    let anchor;
    let stops;
    let top = 0;
    const visible = () => app.clientWidth && app.clientHeight && letter.clientWidth && article.clientHeight;

    function remember() {
      if (!stops || !visible()) return;
      const y = article.scrollTop;
      if (y === top) return;
      const limit = article.scrollHeight - article.clientHeight;
      const clamped = top > limit && y >= limit - 1;
      top = y;
      if (clamped) return;
      let i = 0;
      while (i < stops.length - 2 && stops[i + 1] <= y) i++;
      anchor = {i, fraction: (y - stops[i]) / Math.max(1, stops[i + 1] - stops[i])};
    }
    function suspend(reset = false) {
      if (reset) anchor = undefined;
      else remember();
      stops = undefined;
      article.style.maxWidth = '';
      article.style.maxHeight = '';
    }
    function restore() {
      if (!visible() || !letter.children.length) return;
      // A larger viewport can clamp an unreported scroll near the end. Allow shrinking,
      // but defer growth until suspend() has captured the old paragraph and offset.
      const {width, height} = getComputedStyle(article);
      article.style.maxWidth = width;
      article.style.maxHeight = height;
      stops = Array.from(letter.children, (child, i) => i ? child.offsetTop : 0);
      stops.push(article.scrollHeight);
      const i = Math.min(anchor?.i ?? 0, stops.length - 2);
      article.scrollTop = anchor ? stops[i] + anchor.fraction * (stops[i + 1] - stops[i]) : 0;
      // Ignore our own scroll event, including rounding and end-of-letter clamping.
      top = article.scrollTop;
    }
    article.addEventListener('scroll', remember, {signal});
    return {suspend, restore};
  }

  ui.mountInbox = function mountInbox(root, options = {}) {
    if (instances.has(root)) return instances.get(root);
    let model = prepare(options.data ?? ui.inboxSample());
    let folder = model.folders.get(options.currentId) || model.first;
    let locale = options.locale === 'zh-CN' ? 'zh-CN' : 'en';
    let t = strings[locale];
    let pane = 'list';
    let lastButton;
    let mode;
    let showTree = true;
    let browsing = false;
    let current;
    const text = value => typeof value === 'string' ? value : value[locale];
    const messages = () => folder?.messages || [];
    const labels = source => source.nodes.map(({id, parentId, label, messages}) => ({
      id, parentId, label: text(label) + (messages.length || parentId !== null ? ' (' + messages.length + ')' : '')
    }));

    const events = new AbortController();
    const {signal} = events;
    const doc = root.ownerDocument;
    const app = doc.createElement('div');
    app.className = 'bb-inbox';
    app.innerHTML = `
      <div class="bb-inbox-view">
        <div class="rui-action-row">
          <button type="button" class="rui-btn" data-action="folders"></button>
          <button type="button" class="rui-btn" data-action="prev"></button>
          <button type="button" class="rui-btn" data-action="next"></button>
          <button type="button" class="rui-btn" data-action="read"></button>
          <button type="button" class="rui-btn" data-action="back"></button>
          <span class="bb-where"></span>
        </div>
        <div class="bb-inbox-panes">
          <section><h2></h2><div></div></section>
          <section><h2><span class="bb-folder-name"></span><small></small></h2><div></div></section>
          <section><h2></h2><article class="rui-well" tabindex="0"><div class="bb-letter"></div></article></section>
        </div>
        <div class="rui-statusbar">
          <span class="rui-status-cell"></span>
          <span class="rui-status-cell"></span>
          <span class="rui-status-cell bb-info"><span class="bb-sender"></span><span></span></span>
        </div>
      </div>`;
    const get = selector => app.querySelector(selector);
    const [treePane, listPane, readerPane] = app.querySelectorAll('section');
    const treeRoot = treePane.lastElementChild;
    const listRoot = listPane.lastElementChild;
    const article = get('article');
    const letter = get('.bb-letter');
    const where = get('.bb-where');
    const [path, position, info] = app.querySelectorAll('.rui-status-cell');
    const buttons = Object.fromEntries([...app.querySelectorAll('button')].map(b => [b.dataset.action, b]));
    const {folders, prev, next, read, back} = buttons;
    const tree = ui.createTree(treeRoot, {
      nodes: labels(model), currentId: folder?.id ?? null, onActivate: enter
    });
    const list = ui.createList(listRoot, {
      emptyText: () => folder ? t.empty : t.noFolders,
      onChange: selectMessage
    });
    const passage = readingPosition(app, article, letter, signal);
    root.append(app);

    function rememberList() {
      if (folder && app.clientWidth && app.clientHeight && listRoot.clientWidth && listRoot.clientHeight) {
        folder.top = listRoot.scrollTop;
        const row = listRoot.querySelector('[aria-selected=true]');
        folder.follow = row && row.offsetTop + row.offsetHeight > folder.top &&
          row.offsetTop < folder.top + listRoot.clientHeight;
      }
    }

    function positionList(restore) {
      if (!folder || listPane.hidden || !listRoot.clientHeight) return;
      if (restore) listRoot.scrollTop = folder.top;
      if (listRoot.matches(':focus')) return list.focus();
      // A shorter window can hide the current row. Keep it in view without focusing
      // the list, unless the user had already scrolled away from it.
      const row = listRoot.querySelector('[aria-selected=true]');
      if (!row || folder.follow === false) return;
      const end = row.offsetTop + row.offsetHeight - listRoot.clientHeight;
      listRoot.scrollTop = Math.min(row.offsetTop, Math.max(end, listRoot.scrollTop));
    }

    function renderLetter() {
      if (!current) {
        letter.textContent = t.noMail;
        return;
      }
      const header = doc.createElement('header');
      header.innerHTML = '<span class="bb-inbox-stamp" aria-hidden="true"></span><h3></h3><strong></strong><time></time>';
      header.querySelector('h3').textContent = text(current.subject);
      header.querySelector('strong').textContent = text(current.from) + ' · ' + current.id;
      header.querySelector('time').textContent = t.date + ' · ' + current.time;
      const paragraphs = text(current.body).split(/\r?\n(?:\r?\n)+/).map(part => {
        const p = doc.createElement('p');
        p.textContent = part;
        return p;
      });
      letter.replaceChildren(header, ...paragraphs);
    }

    function selectMessage() {
      const index = messages().findIndex(row => row.id === list.selectedId);
      const item = messages()[index];
      passage.suspend(!item || current?.id !== item.id || text(current.body) !== text(item.body));
      current = item;
      if (folder) {
        if (folder.selected !== list.selectedId) folder.follow = true;
        folder.selected = list.selectedId;
      }
      position.textContent = item ? t.position(index + 1, messages().length) : t.count(0);
      prev.disabled = index <= 0;
      next.disabled = index < 0 || index === messages().length - 1;
      read.disabled = !item;
      renderLetter();
      layout();
    }

    function render() {
      app.lang = locale;
      for (const [id, button] of Object.entries(buttons)) button.textContent = t[id];
      treePane.firstElementChild.textContent = t.folders;
      readerPane.firstElementChild.textContent = t.reading;
      treeRoot.setAttribute('aria-label', t.folders);
      treeRoot.dataset.empty = t.noFolders;
      article.setAttribute('aria-label', t.reading);
      const name = folder ? text(folder.label) : t.noFolders;
      listRoot.setAttribute('aria-label', name);
      get('.bb-folder-name').textContent = name;
      get('small').textContent = t.count(messages().length);
      const parts = [];
      for (let node = folder; node; node = model.folders.get(node.parentId)) parts.push(text(node.label));
      path.textContent = path.title = parts.reverse().join(' / ') || t.noFolders;

      const before = list.selectedId;
      list.setItems(messages().map(item => ({
        id: item.id, label: text(item.subject),
        description: text(item.from) + ' · ' + item.id + '\t' + item.time
      })), folder?.selected ?? messages()[0]?.id);
      if (before === list.selectedId) selectMessage();
      positionList(true);
    }

    function focusPane() {
      if (signal.aborted || app.hidden) return;
      if (pane === 'tree') tree.focus();
      else if (pane === 'reading') article.focus({preventScroll: true});
      else {
        listRoot.focus({preventScroll: true});
        if (listRoot.matches(':focus')) list.focus();
      }
    }

    // The desktop calls focus after activation. Passive reveals and locale updates must not take focus.
    function focus() {
      if (signal.aborted || app.hidden) return;
      layout();
      if (lastButton && !lastButton.disabled && !lastButton.hidden && lastButton.getClientRects().length) {
        lastButton.focus({preventScroll: true});
      } else focusPane();
    }

    function layout(navigating = false) {
      if (signal.aborted || app.hidden) return;
      passage.suspend();
      if (!app.clientWidth || !app.clientHeight) return;
      const focused = doc.activeElement;
      const width = app.clientWidth;
      const size = width >= 880 ? 'wide' : width >= 600 ? 'split' : 'single';
      if (mode !== size) browsing = pane === 'tree';
      mode = size;
      const single = mode === 'single';
      const treeVisible = mode === 'wide' ? showTree || pane === 'tree' : browsing;
      const returning = single && pane !== 'list';
      const wasHidden = listPane.hidden;

      treePane.hidden = !treeVisible;
      treePane.firstElementChild.hidden = single;
      listPane.hidden = single ? pane !== 'list' : mode === 'split' && treeVisible;
      readerPane.hidden = single && pane !== 'reading';
      readerPane.firstElementChild.hidden = single;
      app.dataset.columns = single ? '1' : mode === 'wide' && treeVisible ? '3' : '2';
      folders.hidden = read.hidden = returning;
      prev.hidden = next.hidden = single;
      back.hidden = where.hidden = !returning;
      where.textContent = pane === 'reading' && current ? text(folder.label) + ' / ' + current.id : t.folders;
      if (single) folders.removeAttribute('aria-pressed');
      else folders.setAttribute('aria-pressed', String(treeVisible));
      path.hidden = app.dataset.columns !== '3';
      info.firstElementChild.textContent = current ? current.id + (single ? '' : ' · ' + text(current.from)) : '';
      info.lastElementChild.textContent = t.readOnly;

      positionList(wasHidden);
      // Explicit navigation has its own destination, including the single-pane Back button.
      if (!navigating && app.contains(focused) && focused.closest('[hidden]')) focusPane();
      passage.restore();
    }

    function go(target) {
      rememberList();
      pane = target;
      browsing = target === 'tree';
      layout(true);
      if (target === 'reading' && mode === 'single') back.focus({preventScroll: true});
      else focusPane();
    }

    function enter(id) {
      if (app.hidden) return;
      rememberList();
      tree.setCurrent(id);
      folder = model.folders.get(id);
      pane = 'list';
      browsing = false;
      render();
      focusPane();
    }

    function command(action) {
      if (action === 'folders') {
        if (mode === 'wide') showTree = treePane.hidden;
        go(treePane.hidden ? 'tree' : 'list');
      } else if (action === 'back') go('list');
      else if (action === 'read') go('reading');
      else {
        const index = messages().indexOf(current);
        list.select(messages()[index + (action === 'next' ? 1 : -1)].id);
        go('list');
      }
    }

    function setData(data) {
      if (signal.aborted) return;
      const focused = doc.activeElement;
      const replacement = prepare(data);
      tree.setNodes(labels(replacement));
      rememberList();
      for (const node of replacement.nodes) {
        const old = model.folders.get(node.id);
        if (!old) continue;
        node.top = old.top;
        node.follow = old.follow;
        const index = old.messages.findIndex(row => row.id === old.selected);
        const match = node.messages.find(row => row.id === old.selected);
        node.selected = (match || node.messages[Math.min(index, node.messages.length - 1)])?.id ?? null;
      }
      model = replacement;
      folder = model.folders.get(tree.currentId) || model.first;
      if (!tree.currentId && folder) tree.setCurrent(folder.id);
      if (mode === 'single' && pane === 'reading' && current && !messages().some(item => item.id === current.id)) {
        pane = 'list';
        browsing = false;
      }
      render();
      if (app.contains(focused) && focused.disabled &&
          (doc.activeElement === focused || doc.activeElement === doc.body)) focusPane();
    }

    function onLocaleChange(tag) {
      const next = tag === 'zh-CN' ? 'zh-CN' : 'en';
      if (signal.aborted || next === locale) return;
      rememberList();
      passage.suspend();
      locale = next;
      t = strings[locale];
      tree.setNodes(labels(model));
      render();
    }

    function onVisibility(visible) {
      if (signal.aborted) return;
      rememberList();
      passage.suspend();
      app.hidden = !visible;
      if (visible) {
        layout();
        positionList(true);
      }
    }

    for (const [element, name] of [[treeRoot, 'tree'], [listRoot, 'list'], [article, 'reading']]) {
      element.addEventListener('focus', () => {
        pane = name;
        if (name !== 'reading') browsing = name === 'tree';
      }, {signal});
    }
    app.addEventListener('focusin', event => {
      lastButton = event.target.closest('button');
    }, {signal});
    listRoot.addEventListener('scroll', rememberList, {signal});
    app.addEventListener('click', event => {
      const button = event.target.closest('[data-action]');
      if (!app.hidden && button && !button.hidden && !button.disabled && !event.defaultPrevented) {
        command(button.dataset.action);
      }
    }, {signal});
    app.addEventListener('keydown', event => {
      if (app.hidden || event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'Escape' && (pane !== 'list' || browsing)) {
        event.preventDefault();
        go('list');
      } else if (event.key === 'Enter' && event.target === listRoot && current) {
        event.preventDefault();
        if (!event.repeat) go('reading');
      } else if (event.key === 'Enter' && event.repeat && event.target.matches('[data-action]')) {
        event.preventDefault();
      }
    }, {signal});

    let frame;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => layout());
    });
    observer.observe(app);
    observer.observe(letter);
    function destroy() {
      if (signal.aborted) return;
      events.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      tree.destroy();
      list.destroy();
      app.remove();
      instances.delete(root);
    }
    render();
    const hooks = {focus, onLocaleChange, onVisibility, setData, destroy};
    instances.set(root, hooks);
    return hooks;
  };

  ui.bayMail = {
    id: 'inbox', icon: 'inbox', width: 976, height: 448, compactHeight: 448, resizable: true,
    title: desk => desk.locale === 'zh-CN' ? '海湾信箱' : 'Bay Mail',
    mount(container, desk) {
      return ui.mountInbox(container, {locale: desk.locale});
    }
  };
})();
