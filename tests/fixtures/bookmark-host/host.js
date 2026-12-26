(() => {
  'use strict';
  const ui = window.BevelBay;
  const desk = document.getElementById('desk');
  const mounted = Symbol.for('harbor-press.desk');
  if (desk[mounted]) return;

  const page = ui.pageLocale();
  const host = {
    en: {
      title: 'Harbor Press', label: 'Desk note', draft: 'Check the ferry signs.',
      help: 'Help', guide: 'Using the reference desk', close: 'Close',
      instructions: 'Search either collection in English or Chinese. Press Enter to reach the list, then use the arrow keys. Check the address before deleting a bookmark.',
      temporary: 'Your note and both bookmark collections reset when you reload this page.'
    },
    'zh-CN': {
      title: '海湾画报', label: '编辑手记', draft: '核对旧渡口招牌上的字样。',
      help: '帮助', guide: '使用资料台', close: '关闭',
      instructions: '两组书签都支持中英文搜索。按回车进入列表，用方向键选择书签。删除前请核对网址。',
      temporary: '刷新页面后，手记和两组书签都会恢复原样。'
    }
  };
  const tools = {
    personal: {
      en: {title: 'Personal bookmarks', confirm: 'Delete bookmark', cancel: 'Cancel'},
      'zh-CN': {title: '个人书签', confirm: '删除书签', cancel: '取消'}
    },
    shared: {
      en: {title: 'Shared bookmarks', confirm: 'Delete bookmark', cancel: 'Cancel'},
      'zh-CN': {title: '共享书签', confirm: '删除书签', cancel: '取消'}
    }
  };
  const common = {
    en: {
      find: 'Find', placeholder: 'Search titles', clear: 'Clear', remove: 'Delete', reset: 'Restore samples',
      question: title => 'Delete “' + title + '”?', count: (n, total) => n + ' of ' + total + ' shown',
      empty: 'No matches. Clear the search to see all bookmarks.', none: 'No bookmarks left.'
    },
    'zh-CN': {
      find: '查找', placeholder: '搜索标题', clear: '清空', remove: '删除', reset: '还原示例',
      question: title => '删除书签「' + title + '」吗？', count: (n, total) => '显示 ' + n + ' 条，共 ' + total + ' 条',
      empty: '未找到匹配的书签，请清空搜索。', none: '书签已全部删除。'
    }
  };
  const first = {
    personal: {id: 'press', icon: 'album', url: 'https://pixel.example/press',
      en: ['Pixel Gazette', 'The July issue has a foldout map of the harbor.'],
      'zh-CN': ['像素画报', '七月刊的折页里藏着一张港口地图。']},
    shared: {id: 'press', icon: 'folder', url: 'https://bay.example/maps',
      en: ['Harbor Maps', 'The old ferry route is marked in red on the 1962 map.'],
      'zh-CN': ['港口地图', '1962 年版地图上的红线标出了旧渡轮航线。']}
  };
  const references = [
    {id: 'latin', icon: 'code', url: 'https://type.example/latin',
      en: ['Pixel Fonts', 'Latin letters for the departure board at the station.'],
      'zh-CN': ['像素字体', '车站发车牌上的英文点阵字母。']},
    {id: 'han', icon: 'notes', url: 'https://type.example/han',
      en: ['Pixel Fonts', 'Chinese type samples from old shop signs.'],
      'zh-CN': ['像素字体', '从老店招牌上收集的中文点阵字样。']},
    {id: 'journal', icon: 'notes', url: 'https://bay.example/diary',
      en: ['Seaside Journal', 'Sketches made on the last ferry out of the bay.'],
      'zh-CN': ['海边日记', '坐末班渡轮离开海湾时画的速写。']},
    {id: 'sounds', icon: 'speaker', url: 'https://bay.example/sounds',
      en: ['Field Recordings', 'Buoy bells, gulls and a radio playing in the distance.'],
      'zh-CN': ['声音档案', '浮标的铃声、海鸥，还有远处的收音机。']}
  ];

  function translate(root, words) {
    for (const el of root.querySelectorAll('[data-copy]')) el.textContent = words[el.dataset.copy];
  }

  function mount(root) {
    const get = name => root.querySelector('#' + root.id + '-' + name);
    const query = get('query');
    const rows = get('list');
    const remove = get('remove');
    const dialog = get('dialog');
    const samples = [first[root.id], ...references];
    let records = samples;
    let lang = page;
    let pending;
    const words = () => common[lang];
    const list = ui.createList(rows, {
      emptyText: () => records.length ? words().empty : words().none,
      onChange: details
    });
    const current = () => records.find(row => row.id === list.selectedId);

    function details() {
      const row = current();
      remove.disabled = !row;
      get('info').hidden = !row;
      get('title').replaceChildren(...(row ? [ui.icon(row.icon, 20), row[lang][0]] : []));
      get('url').textContent = row?.url || '';
      get('note').textContent = row?.[lang][1] || '';
    }

    function refresh(preferred) {
      const term = query.value.trim().toLowerCase();
      const visible = records.filter(row => row.en[0].toLowerCase().includes(term) || row['zh-CN'][0].includes(term));
      const previous = list.selectedId;
      list.setItems(visible.map(row => ({
        id: row.id, label: row[lang][0], description: row.url
      })), preferred);
      if (previous === list.selectedId) details();
      get('count').textContent = words().count(visible.length, records.length);
      get('clear').disabled = !query.value;
      get('reset').disabled = records === samples;
    }

    function render() {
      root.lang = lang;
      translate(root, {...words(), ...tools[root.id][lang]});
      ui.languageLabel(get('language'), lang);
      query.placeholder = words().placeholder;
      if (dialog.open) get('question').textContent = words().question(pending[lang][0]);
      refresh();
    }

    async function ask(trigger) {
      const target = current();
      if (!target || dialog.open) return;
      pending = target;
      get('question').textContent = words().question(target[lang][0]);
      get('target').textContent = target.url;
      if (!await ui.confirmAction(dialog, {trigger, fallback: query})) return;
      records = records.filter(row => row.id !== target.id);
      refresh();
      const active = document.activeElement;
      if (active !== document.body && active !== trigger && !dialog.contains(active)) return;
      if (list.selectedId) list.focus();
      else query.focus();
    }

    function clear() {
      query.value = '';
      refresh();
      query.focus();
    }

    get('app-title').prepend(ui.icon(root.id === 'personal' ? 'folder' : 'about', 20));
    dialog.querySelector('.rui-confirm-body').prepend(ui.icon('help', 32));
    get('language').addEventListener('click', () => {
      lang = lang === 'en' ? 'zh-CN' : 'en';
      render();
    });
    get('reset').addEventListener('click', () => {
      records = samples;
      query.value = '';
      refresh(samples[0].id);
      list.focus();
    });
    get('clear').addEventListener('click', clear);
    remove.addEventListener('click', () => ask(remove));
    query.addEventListener('input', () => refresh());
    root.addEventListener('keydown', e => {
      if (e.defaultPrevented) return;
      if (e.isComposing || e.keyCode === 229 || e.repeat) {
        if ((e.target === rows && e.keyCode === 229) ||
            (e.target.matches('button') && ['Enter', ' '].includes(e.key))) e.preventDefault();
        return;
      }
      if (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;
      if (e.target === query) {
        if (e.key === 'Escape') clear();
        if (list.selectedId && ['ArrowDown', 'Enter'].includes(e.key)) {
          e.preventDefault();
          list.focus();
        }
      } else if (e.target === rows && e.key === 'Delete' && list.selectedId) {
        e.preventDefault();
        ask(rows);
      }
    }, {capture: true});
    render();
  }

  document.documentElement.lang = page;
  document.title = host[page].title;
  translate(document.getElementById('masthead'), host[page]);
  document.getElementById('draft').defaultValue = host[page].draft;
  document.getElementById('colophon').textContent = host[page].temporary;
  document.getElementById('host-open').addEventListener('click', e => {
    e.currentTarget.focus();
    document.getElementById('host-dialog').showModal();
  });
  mount(document.getElementById('personal'));
  mount(document.getElementById('shared'));
  desk[mounted] = true;
})();
