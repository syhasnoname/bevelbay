(() => {
  'use strict';
  const ui = window.BevelBay;
  const messages = {
    en: {
      title: 'Components', nav: 'Examples', code: 'Sample code',
      copy: 'Copy code', copied: 'Copied', manual: 'Code selected. Copy it manually.',
      tabs: {
        window: 'Window', buttons: 'Buttons', input: 'Input', forms: 'Forms', list: 'List', tree: 'Tree', commands: 'Commands', icons: 'Icons'
      },
      hints: {
        window: 'Add this button in mount(container, desk) to open or restore the album.',
        buttons: 'Press a button to see the inset border. Tab skips disabled buttons.',
        input: 'Enter an email address and click Save. This demo sends no data.',
        forms: 'Load forms.css after theme.css. Try these native controls.',
        list: 'Load collections.css and list.js after theme.css. Select a row with the arrow keys.',
        tree: 'Load tree.css and tree.js after theme.css. Browse with the arrow keys. Press Enter to select.',
        commands: 'Load toolbar.css and toolbar.js after theme.css. Use ← and → to move, then press Enter.',
        icons: 'Choose a pixel icon to see the code that draws it.'
      },
      open: 'Open Summer Album', ok: 'OK', confirmed: 'Confirmed', apply: 'Apply',
      email: 'Email', save: 'Save', saved: 'Saved', settings: 'Slideshow settings',
      auto: 'Auto-play', delay: 'Delay', short: '3 sec', long: '5 sec',
      forward: 'Forward', reverse: 'Reverse', link: 'Open album settings (new window)',
      bookmarks: 'Open Bookmark Manager (new window)', font: 'Pixel Fonts',
      folders: 'Open Album Folders (new window)', albums: 'Albums', summer: 'Summer', winter: 'Winter',
      desk: 'Open Photo Desk (new window)', zoom: 'Zoom', smaller: 'Zoom out', larger: 'Zoom in',
      icons: {
        about: 'About', album: 'Album', code: 'Code', notes: 'Notes',
        folder: 'Folder', inbox: 'Bay Mail', help: 'Help', speaker: 'Speaker', start: 'Start'
      }
    },
    'zh-CN': {
      title: '组件示例', nav: '示例类型', code: '示例代码',
      copy: '复制代码', copied: '已复制', manual: '代码已选中，请手动复制',
      tabs: {
        window: '窗口', buttons: '按钮', input: '输入框', forms: '表单', list: '列表', tree: '目录树', commands: '命令', icons: '图标'
      },
      hints: {
        window: '在应用的 mount(container, desk) 中，添加按钮来打开或恢复已有的相册窗口。',
        buttons: '按下按钮查看凹边效果。用 Tab 键切换焦点，禁用项会被跳过。',
        input: '试着输入邮箱并点保存。示例仅在本页验证，不会发送数据。',
        forms: '在 theme.css 后加载 forms.css，给原生控件添加类名。下方设置仅供试用。',
        list: '在 theme.css 后加载 collections.css 和 list.js。用上下键选中不同的同名项。',
        tree: '在 theme.css 后加载 tree.css 和 tree.js。用方向键浏览，按 Enter 进入目录。',
        commands: '在 theme.css 后加载 toolbar.css 和 toolbar.js。用左右键选择工具，按 Enter 执行。',
        icons: '选择一个像素图标，查看它的调用方式。'
      },
      open: '打开夏日相册', ok: '确定', confirmed: '已确认', apply: '应用',
      email: '邮箱', save: '保存', saved: '已保存', settings: '放映设置',
      auto: '自动放映', delay: '间隔', short: '3 秒', long: '5 秒',
      forward: '顺序播放', reverse: '倒序播放', link: '打开完整的相册设置示例（新窗口）',
      bookmarks: '打开书签管理器（新窗口）', font: '像素字体',
      folders: '打开相册目录（新窗口）', albums: '相册', summer: '夏日', winter: '冬日',
      desk: '打开照片工作台（新窗口）', zoom: '缩放', smaller: '缩小', larger: '放大',
      icons: {
        about: '关于', album: '相册', code: '代码', notes: '随笔',
        folder: '文件夹', inbox: '海湾信箱', help: '帮助', speaker: '扬声器', start: '开始'
      }
    }
  };
  const labels = desk => messages[desk.locale] || messages.en;

  const listItems = t => ['latin', 'han'].map(id => ({
    id, label: t.font, description: 'type.example/' + id
  }));
  const treeNodes = t => ['albums', 'summer', 'winter'].map(id => ({
    id, parentId: id === 'albums' ? null : 'albums', label: t[id]
  }));

  const zoomControls = t => `<div class="rui98">
  <div class="rui-toolbar" aria-label="${t.zoom}">
    <button type="button" class="rui-btn" data-command="out">${t.smaller}</button>
    <button type="button" class="rui-btn" data-command="in">${t.larger}</button>
  </div>
  <output id="zoom">100%</output>
</div>`;

  // Use the same markup for the live controls and the copyable example.
  const snippets = {
    window: t => `const button = document.createElement('button');
button.className = 'rui-btn';
button.type = 'button';
button.append(BevelBay.icon('album', 20), '${t.open}');
button.onclick = () => desk.open('album');
container.append(button);`,
    buttons: t => `<div class="rui98">
  <button type="button" class="rui-btn">${t.ok}</button>
  <button type="button" class="rui-btn" disabled>${t.apply}</button>
</div>`,
    input: t => `<form class="rui98">
  <label>${t.email} <input class="rui-field" type="email"
    name="email" required></label>
  <button class="rui-btn" type="submit">${t.save}</button>
</form>`,
    forms: t => `<form class="rui98">
  <fieldset class="rui-group">
    <legend>${t.settings}</legend>
    <label><input class="rui-check" type="checkbox"
      name="auto" checked>${t.auto}</label>
    <label>${t.delay} <select class="rui-select" name="delay">
      <option value="3">${t.short}</option>
      <option value="5">${t.long}</option>
    </select></label>
    <label><input class="rui-radio" type="radio"
      name="order" value="forward" checked>${t.forward}</label>
    <label><input class="rui-radio" type="radio"
      name="order" value="reverse">${t.reverse}</label>
  </fieldset>
</form>`,
    list: t => `<section class="rui98">
  <div id="fonts" aria-label="${t.font}"></div>
</section>
<script>
const list = BevelBay.createList(document.querySelector('#fonts'), {
  items: ${JSON.stringify(listItems(t), null, 2)}
});
</script>`,
    tree: t => `<section class="rui98">
  <div id="folders" aria-label="${t.albums}"></div>
</section>
<script>
const tree = BevelBay.createTree(document.querySelector('#folders'), {
  nodes: ${JSON.stringify(treeNodes(t), null, 2)},
  currentId: 'summer',
  onActivate(id) { tree.setCurrent(id); }
});
</script>`,
    commands: t => `${zoomControls(t)}
<script>
const zoom = document.querySelector('#zoom');
const tools = zoom.previousElementSibling;
let percent = 100;
const toolbar = BevelBay.createToolbar(tools, {
  onCommand(id) {
    percent += id === 'in' ? 25 : -25;
    zoom.value = percent + '%';
    tools.children[0].disabled = percent === 25;
    tools.children[1].disabled = percent === 200;
    toolbar.refresh();
  }
});
</script>`,
    icons: (t, icon) => `BevelBay.icon('${icon}', 32)`
  };

  function mount(container, desk) {
    const root = document.createElement('section');
    root.className = 'rui-guide';
    root.innerHTML = `
      <nav></nav>
      <div class="rui-guide-pane">
        <p></p>
        <div class="rui-sample"></div>
        <textarea class="rui-well" readonly spellcheck="false"></textarea>
        <div class="rui-guide-actions">
          <output aria-live="polite"></output>
          <button type="button" class="rui-btn"></button>
        </div>
      </div>`;
    const nav = root.querySelector('nav');
    const sample = root.querySelector('.rui-sample');
    const code = root.querySelector('textarea');
    const result = root.querySelector('output');
    const copy = root.querySelector('button');

    // Keep user input separate from the localized snippets. Never interpolate it into HTML.
    let active = 'window';
    let confirmed = false;
    let email = '';
    let saved = false;
    let icon = 'about';
    let list;
    let toolbar;
    let tree;
    let folderId = 'summer';
    let percent = 100;
    let selectedId;
    const options = { auto: true, delay: '3', order: 'forward' };

    function render() {
      const t = labels(desk);
      nav.setAttribute('aria-label', t.nav);
      for (const tab of nav.children) {
        tab.textContent = t.tabs[tab.dataset.tab];
        tab.setAttribute('aria-pressed', tab.dataset.tab === active);
      }
      root.querySelector('p').textContent = t.hints[active];
      copy.textContent = t.copy;
      code.setAttribute('aria-label', t.code);
      code.value = snippets[active](t, icon);
      code.scrollTop = 0;
      result.textContent = '';
      list?.destroy();
      list = null;
      toolbar?.destroy();
      toolbar = null;
      if (active !== 'tree') {
        tree?.destroy();
        tree = null;
      }
      if (!tree) sample.replaceChildren();
      if (active === 'window') {
        const open = document.createElement('button');
        open.className = 'rui-btn';
        open.type = 'button';
        open.append(ui.icon('album', 20), t.open);
        open.onclick = () => desk.open('album');
        sample.append(open);
      } else if (active === 'list') {
        const rows = document.createElement('div');
        rows.setAttribute('aria-label', t.font);
        const link = document.createElement('a');
        link.textContent = t.bookmarks;
        link.href = '../skills/bevelbay/assets/examples/bookmarks.html?lang=' + encodeURIComponent(desk.locale);
        link.target = '_blank';
        link.rel = 'noopener';
        sample.append(rows, link);
        list = ui.createList(rows, {
          items: listItems(t), selectedId,
          onChange(item) { selectedId = item.id; }
        });
      } else if (active === 'tree') {
        if (!tree) {
          const folders = document.createElement('div');
          const link = document.createElement('a');
          link.target = '_blank';
          link.rel = 'noopener';
          sample.append(folders, link);
          tree = ui.createTree(folders, {
            nodes: treeNodes(t), currentId: folderId,
            onActivate(id) {
              folderId = id;
              tree.setCurrent(id);
            }
          });
        } else tree.setNodes(treeNodes(t));
        sample.firstElementChild.setAttribute('aria-label', t.albums);
        const link = sample.querySelector('a');
        link.textContent = t.folders;
        link.href = '../skills/bevelbay/assets/examples/folders.html?lang=' + encodeURIComponent(desk.locale);
      } else if (active === 'commands') {
        sample.innerHTML = zoomControls(t);
        const zoom = sample.querySelector('output');
        const tools = sample.querySelector('.rui-toolbar');
        function updateZoom() {
          zoom.value = percent + '%';
          tools.children[0].disabled = percent === 25;
          tools.children[1].disabled = percent === 200;
          toolbar.refresh();
        }
        toolbar = ui.createToolbar(tools, {onCommand(id) {
          percent += id === 'in' ? 25 : -25;
          updateZoom();
        }});
        updateZoom();
        const link = document.createElement('a');
        link.textContent = t.desk;
        link.href = '../skills/bevelbay/assets/examples/commands.html?lang=' + encodeURIComponent(desk.locale);
        link.target = '_blank';
        link.rel = 'noopener';
        sample.append(link);
      } else if (active === 'icons') {
        for (const [name, label] of Object.entries(t.icons)) {
          const pick = document.createElement('button');
          pick.type = 'button';
          pick.className = 'rui-btn';
          pick.dataset.icon = name;
          pick.setAttribute('aria-label', label);
          pick.setAttribute('aria-pressed', name === icon);
          pick.append(ui.icon(name, 32));
          pick.onclick = () => {
            icon = name;
            for (const item of sample.children) item.setAttribute('aria-pressed', item === pick);
            code.value = snippets.icons(t, icon);
            result.textContent = '';
          };
          sample.append(pick);
        }
      } else {
        sample.innerHTML = code.value;
        const button = sample.querySelector('button');
        const form = sample.querySelector('form');
        if (active === 'buttons') {
          if (confirmed) button.textContent = t.confirmed;
          button.onclick = () => {
            confirmed = !confirmed;
            button.textContent = confirmed ? t.confirmed : t.ok;
          };
        } else if (active === 'input') {
          form.elements.email.value = email;
          if (saved) button.textContent = t.saved;
          form.onsubmit = event => {
            event.preventDefault();
            saved = true;
            button.textContent = t.saved;
          };
          form.oninput = () => {
            email = form.elements.email.value;
            saved = false;
            button.textContent = t.save;
          };
        } else {
          const {auto, delay, order} = form.elements;
          auto.checked = options.auto;
          delay.value = options.delay;
          order.value = options.order;
          form.onchange = () => {
            options.auto = auto.checked;
            options.delay = delay.value;
            options.order = order.value;
          };
          const link = document.createElement('a');
          link.textContent = t.link;
          link.href = '../skills/bevelbay/assets/examples/preferences.html?lang=' + encodeURIComponent(desk.locale);
          link.target = '_blank';
          link.rel = 'noopener';
          sample.append(link);
        }
      }
    }

    for (const key of Object.keys(snippets)) {
      const tab = document.createElement('button');
      tab.className = 'rui-btn';
      tab.type = 'button';
      tab.dataset.tab = key;
      tab.onclick = () => {
        active = key;
        render();
      };
      nav.append(tab);
    }
    copy.onclick = async () => {
      const value = code.value;
      try {
        await navigator.clipboard.writeText(value);
        if (code.value === value) result.textContent = labels(desk).copied;
      } catch {
        if (code.value !== value) return;
        code.focus();
        code.select();
        result.textContent = labels(desk).manual;
      }
    };
    render();
    container.append(root);
    return {
      onLocaleChange: render,
      destroy() { list?.destroy(); toolbar?.destroy(); tree?.destroy(); },
      focus() { nav.querySelector('[aria-pressed=true]').focus({preventScroll:true}); }
    };
  }
  ui.guide = {
    id: 'guide', icon: 'code', width: 510, height: 475, mount,
    title: desk => labels(desk).title + ' - BevelBay · Teal98',
    label: desk => labels(desk).title
  };
})();
