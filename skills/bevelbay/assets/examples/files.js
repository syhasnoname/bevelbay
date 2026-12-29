(() => {
  'use strict';

  const ui = window.BevelBay;
  const instances = new WeakMap();
  const strings = {
    en: {
      menu: 'File manager menu', tools: 'File tools', file: 'File', view: 'View', help: 'Help',
      folders: 'Folders', files: 'Files', up: 'Up', open: 'Open', openFile: 'Open file',
      openFolder: 'Open folder', location: 'Location', path: 'Full path', back: 'Back',
      empty: 'This folder is empty.', none: 'No selection', noFolder: 'No folders',
      count: n => n + (n === 1 ? ' file' : ' files'), keys: 'Keyboard shortcuts',
      shortcuts: 'Tab moves between controls. Use ← → on the menu and toolbar.\n\n' +
        'Browse with ↑ ↓. In Folders, use → to expand and ← to collapse.\n\n' +
        'Press Enter to open a folder or file. Press Esc to return or close a menu.'
    },
    'zh-CN': {
      menu: '文件管理器菜单', tools: '文件工具栏', file: '文件', view: '查看', help: '帮助',
      folders: '目录', files: '文件', up: '上一级', open: '打开', openFile: '打开文件',
      openFolder: '打开目录', location: '位置', path: '完整路径', back: '返回',
      empty: '这个目录是空的。', none: '未选择', noFolder: '暂无目录',
      count: n => n + ' 个文件', keys: '键盘操作',
      shortcuts: '用 Tab 切换控件，用 ← → 在菜单栏或工具栏中移动。\n\n' +
        '用 ↑ ↓ 浏览目录和文件。在目录中，用 → 展开，用 ← 收起。\n\n' +
        '按 Enter 打开目录或文件，按 Esc 返回或收起菜单。'
    }
  };

  function copyText(value, required = false) {
    const valid = text => typeof text === 'string' && (!required || text.trim());
    if (valid(value)) return value;
    if (valid(value?.en) && valid(value?.['zh-CN'])) return {en: value.en, 'zh-CN': value['zh-CN']};
    throw new TypeError('Expected text or a pair of English and Chinese strings');
  }

  // Validate files first. createTree/setNodes then validates the entire hierarchy atomically.
  function prepare(data) {
    if (!Array.isArray(data?.nodes) || !Array.isArray(data.files)) {
      throw new TypeError('Expected arrays of folders and files');
    }
    const nodes = data.nodes.map(({id, parentId, label}) => ({
      id, parentId, label: copyText(label, true), files: [], selectedId: null, top: 0
    }));
    const folders = new Map(nodes.map(node => [node.id, node]));
    const ids = new Set();
    for (const {id, folderId, label, description = '', scene, text = ''} of data.files) {
      if (typeof id !== 'string' || !id.trim() || ids.has(id)) {
        throw new TypeError('Each file needs a unique, non-empty string id');
      }
      if (!folders.has(folderId)) throw new TypeError('Unknown file folderId');
      if (scene != null && ![0, 1, 2].includes(scene)) throw new TypeError('Unknown album scene');
      ids.add(id);
      folders.get(folderId).files.push({
        id, label: copyText(label, true), description: copyText(description), scene, text: copyText(text)
      });
    }
    return {nodes, folders, first: nodes.find(node => node.parentId === null)};
  }

  ui.mountFiles = function mountFiles(root, options = {}) {
    if (instances.has(root)) return instances.get(root);
    const {data = ui.fileSample(), currentId = 'summer', onOpen, iconProvider = ui.icon} = options;
    if (typeof iconProvider !== 'function') throw new TypeError('Load icons or pass an iconProvider function');
    let model = prepare(data);
    let folder = model.folders.get(currentId) || model.first;
    let locale = options.locale === 'zh-CN' ? 'zh-CN' : 'en';
    let t = strings[locale];
    let fromTree = false;
    let showFolders = true;
    let compact = false;
    let preview = null;
    const events = new AbortController();
    const {signal} = events;
    const app = root.ownerDocument.createElement('div');
    app.className = 'bb-files';
    app.innerHTML = `
      <div class="bb-browser">
        <div class="rui-menubar">
          <div class="rui-menu-group">
            <button type="button" data-copy="file"></button>
            <div class="rui-menu" hidden>
              <button type="button" data-command="open"></button>
              <button type="button" data-command="up"></button>
            </div>
          </div>
          <div class="rui-menu-group">
            <button type="button" data-copy="view"></button>
            <div class="rui-menu" hidden>
              <button type="button" data-command="folders"></button>
              <button type="button" data-command="path"></button>
            </div>
          </div>
          <div class="rui-menu-group">
            <button type="button" data-copy="help"></button>
            <div class="rui-menu" hidden>
              <button type="button" data-command="keys"></button>
            </div>
          </div>
        </div>
        <div class="rui-toolbar">
          <button type="button" class="rui-btn" data-command="folders"><span></span></button>
          <button type="button" class="rui-btn" data-command="up"></button>
          <button type="button" class="rui-btn" data-command="open"></button>
        </div>
        <div class="bb-location"><span data-copy="location"></span><span class="bb-path"></span></div>
        <div class="bb-panes">
          <section class="bb-folders"><h2 data-copy="folders"></h2><div></div></section>
          <section class="bb-documents"><h2 data-copy="files"></h2><div></div></section>
        </div>
        <div class="rui-statusbar">
          <span class="rui-status-cell"></span><span class="rui-status-cell"></span>
        </div>
      </div>
      <div class="bb-detail" tabindex="-1" hidden>
        <div class="bb-detail-head">
          <button type="button" class="rui-btn" data-command="back" data-copy="back"></button>
          <h2></h2>
        </div>
        <div class="bb-path"></div>
        <div class="bb-meta"></div>
        <div class="bb-content rui-well"></div>
      </div>`;
    const get = selector => app.querySelector(selector);
    const browser = get('.bb-browser');
    const bar = get('.rui-menubar');
    const tools = get('.rui-toolbar');
    const toggle = get('.rui-toolbar [data-command="folders"]');
    const folders = get('.bb-folders');
    const documents = get('.bb-documents');
    const treeRoot = get('.bb-folders > div');
    const listRoot = get('.bb-documents > div');
    const [count, selection] = app.querySelectorAll('.rui-status-cell');
    const detail = get('.bb-detail');
    const back = get('[data-command="back"]');
    const heading = get('.bb-detail-head h2');
    const detailPath = get('.bb-detail .bb-path');
    const meta = get('.bb-meta');
    const content = get('.bb-content');
    const text = value => typeof value === 'string' ? value : value[locale];
    const labels = source => source.nodes.map(({id, parentId, label}) => ({id, parentId, label: text(label)}));
    const selected = () => folder?.files.find(file => file.id === list.selectedId);
    const parent = () => model.folders.get(folder?.parentId);

    const tree = ui.createTree(treeRoot, {
      nodes: labels(model), currentId: folder?.id ?? null, onActivate: enter
    });
    root.append(app);
    toggle.prepend(iconProvider('folder', 16));
    const list = ui.createList(listRoot, {
      emptyText: () => folder ? t.empty : t.noFolder,
      onChange() {
        if (folder) folder.selectedId = list.selectedId;
        status();
      }
    });
    const menu = ui.createMenuBar(bar, {onCommand: run});
    const toolbar = ui.createToolbar(tools, {onCommand: run});

    function path() {
      const parts = [];
      for (let node = folder; node; node = model.folders.get(node.parentId)) parts.push(text(node.label));
      return parts.reverse().join(' / ') || t.noFolder;
    }

    function description(file) {
      const info = text(file.description);
      return info.includes(file.id) ? info : [file.id, info].filter(Boolean).join(' · ');
    }

    function status() {
      const file = selected();
      count.textContent = t.count(folder?.files.length || 0);
      selection.textContent = file ? file.id + ' · ' + text(file.label) : t.none;
    }

    function available(id) {
      if (id === 'up') return !!parent();
      if (id === 'open') return fromTree ? tree.activeId !== null : !!selected();
      if (id === 'path') return !!folder;
      return true;
    }

    function commands() {
      for (const button of browser.querySelectorAll('[data-command]')) {
        const id = button.dataset.command;
        const label = compact && fromTree && id === 'folders' ? t.files : t[id];
        (button === toggle ? button.lastElementChild : button).textContent = label;
        if (id === 'open') button.setAttribute('aria-label', fromTree ? t.openFolder : t.openFile);
        if (tools.contains(button)) button.disabled = !available(id);
        else button.setAttribute('aria-disabled', String(!available(id)));
      }
      if (compact) toggle.removeAttribute('aria-pressed');
      else toggle.setAttribute('aria-pressed', String(showFolders));
      toolbar.refresh();
      menu.refresh();
    }

    function panels() {
      app.dataset.compact = String(compact);
      folders.hidden = compact ? !fromTree : !showFolders;
      documents.hidden = compact && fromTree;
      commands();
    }

    function resize() {
      if (signal.aborted || app.hidden) return;
      const width = app.getBoundingClientRect().width;
      if (width && (width < 640) !== compact) {
        compact = width < 640;
        if (fromTree) showFolders = true;
        panels();
      }
      if (listRoot.matches(':focus')) list.focus();
    }

    function remember() {
      if (folder && listRoot.clientHeight) folder.top = listRoot.scrollTop;
    }

    function updateList() {
      const files = folder?.files || [];
      list.setItems(files.map(file => ({
        id: file.id, label: text(file.label), description: description(file)
      })), folder?.selectedId ?? files[0]?.id);
      if (folder) folder.selectedId = list.selectedId;
      const location = get('.bb-location .bb-path');
      location.textContent = location.title = path();
      status();
    }

    function focus() {
      if (signal.aborted || app.hidden) return;
      if (preview) back.focus({preventScroll: true});
      else if (fromTree) tree.focus();
      else {
        // Focus without moving the host, then let the list reveal its selected row.
        listRoot.focus({preventScroll: true});
        if (listRoot.matches(':focus')) list.focus();
      }
    }

    function enter(id) {
      if (app.hidden || preview || !model.folders.has(id)) return;
      remember();
      tree.setCurrent(id);
      folder = model.folders.get(id);
      fromTree = false;
      updateList();
      panels();
      listRoot.scrollTop = folder.top;
      focus();
    }

    function renderDetail() {
      const {kind} = preview;
      const file = kind === 'open' && selected();
      heading.textContent = file ? text(file.label) : t[kind];
      detailPath.hidden = meta.hidden = !file;
      detailPath.textContent = file ? path() : '';
      meta.textContent = file ? description(file) : '';
      if (file && file.scene != null) {
        const image = ui.createAlbumScene(file.scene);
        image.setAttribute('role', 'img');
        image.setAttribute('aria-label', text(file.label));
        content.replaceChildren(image);
      } else {
        content.textContent = file ? text(file.text) : kind === 'path' ? path() : t.shortcuts;
      }
    }

    function returnToBrowser(restoreFocus = true) {
      if (!preview) return;
      const {trigger} = preview;
      preview = null;
      detail.hidden = true;
      for (const el of [heading, detailPath, meta, content]) el.replaceChildren();
      browser.hidden = false;
      if (folder) listRoot.scrollTop = folder.top;
      if (!restoreFocus || app.hidden) return;
      if (trigger) trigger.focus({preventScroll: true});
      else focus();
    }

    // Only explicit commands open files. A repaint or language change never calls onOpen.
    function run(id, button) {
      if (app.hidden || preview || !available(id)) return;
      if (id === 'up') return enter(parent().id);
      if (id === 'open' && fromTree) return enter(tree.activeId);
      remember();
      if (id === 'folders') {
        if (compact) {
          fromTree = !fromTree;
          if (fromTree) tree.setCurrent(folder?.id ?? null);
        } else {
          showFolders = !showFolders;
          fromTree = showFolders;
        }
        panels();
        if (!fromTree && folder) listRoot.scrollTop = folder.top;
        focus();
        return;
      }
      const file = id === 'open' && selected();
      preview = {
        kind: id, fileId: file?.id,
        trigger: file ? null : button.closest('.rui-menu-group').firstElementChild
      };
      browser.hidden = true;
      detail.hidden = false;
      renderDetail();
      detail.scrollTop = content.scrollTop = 0;
      focus();
      if (file) onOpen?.(file.id);
    }

    function render() {
      app.lang = locale;
      for (const el of app.querySelectorAll('[data-copy]')) el.textContent = t[el.dataset.copy];
      bar.setAttribute('aria-label', t.menu);
      tools.setAttribute('aria-label', t.tools);
      treeRoot.setAttribute('aria-label', t.folders);
      listRoot.setAttribute('aria-label', t.files);
      updateList();
      panels();
      if (!preview) return;
      if (preview.kind === 'open' && preview.fileId !== list.selectedId) {
        returnToBrowser(detail.matches(':focus-within'));
      } else renderDetail();
    }

    function setData(data) {
      if (signal.aborted) return;
      const next = prepare(data);
      tree.setNodes(labels(next));
      remember();
      for (const node of next.nodes) {
        const old = model.folders.get(node.id);
        if (!old) continue;
        node.top = old.top;
        const index = old.files.findIndex(file => file.id === old.selectedId);
        const match = node.files.find(file => file.id === old.selectedId);
        node.selectedId = (match || node.files[Math.min(index, node.files.length - 1)])?.id ?? null;
      }
      model = next;
      folder = model.folders.get(tree.currentId) || model.first;
      if (!tree.currentId && folder) tree.setCurrent(folder.id);
      render();
    }

    function onLocaleChange(tag) {
      if (signal.aborted) return;
      locale = tag === 'zh-CN' ? 'zh-CN' : 'en';
      t = strings[locale];
      remember();
      tree.setNodes(labels(model));
      render();
    }

    function onVisibility(visible) {
      if (signal.aborted) return;
      if (!visible) {
        menu.close();
        remember();
      }
      app.hidden = !visible;
      if (visible) resize();
    }

    function destroy() {
      if (signal.aborted) return;
      events.abort();
      observer.disconnect();
      for (const component of [menu, toolbar, tree, list]) component.destroy();
      app.remove();
      instances.delete(root);
    }

    // Focus on a command bar preserves the last pane as the command source.
    for (const pane of [treeRoot, listRoot]) {
      pane.addEventListener('focus', () => {
        fromTree = pane === treeRoot;
        commands();
      }, {signal});
    }
    listRoot.addEventListener('scroll', remember, {signal});
    app.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
          event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || app.hidden) return;
      if (preview && event.key === 'Escape') {
        event.preventDefault();
        returnToBrowser();
      } else if (event.target === listRoot && event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) run('open');
      } else if (event.target === back && event.key === 'Enter' && event.repeat) {
        event.preventDefault();
      }
    }, {signal});
    back.addEventListener('click', event => {
      if (!event.defaultPrevented && !app.hidden) returnToBrowser();
    }, {signal});

    compact = app.getBoundingClientRect().width < 640;
    render();
    const observer = new ResizeObserver(resize);
    observer.observe(app);
    const hooks = {focus, onVisibility, onLocaleChange, setData, destroy};
    instances.set(root, hooks);
    return hooks;
  };
})();
