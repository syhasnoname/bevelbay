(() => {
  'use strict';
  const ui = window.BevelBay;
  const byId = id => document.getElementById(id);
  const text = {
    en: {
      title: 'Bookmark Manager', find: 'Find', placeholder: 'Search titles', clear: 'Clear',
      library: 'Bookmarks', details: 'Details', notes: 'Notes', url: 'Address',
      remove: 'Delete', cancel: 'Cancel', confirm: 'Delete bookmark',
      question: name => 'Delete “' + name + '”?', reset: 'Restore samples',
      empty: 'No matches. Clear the search to see all bookmarks.', none: 'No bookmarks left.',
      keys: '↑ ↓ Select     Del Delete', count: (n, total) => n + ' of ' + total + ' shown'
    },
    'zh-CN': {
      title: '书签管理器', find: '查找', placeholder: '输入标题关键词', clear: '清空搜索',
      library: '我的书签', details: '详细信息', notes: '备注', url: '网址',
      remove: '删除', cancel: '取消', confirm: '删除书签',
      question: name => '删除书签「' + name + '」吗？', reset: '还原示例',
      empty: '未找到匹配的书签，请清空搜索。', none: '书签已全部删除。',
      keys: '↑ ↓ 选择     Del 删除', count: (n, total) => '显示 ' + n + ' 条，共 ' + total + ' 条'
    }
  };

  // Two entries deliberately share a name. Only the ID identifies a record.
  const samples = [
    {id:'press', icon:'album', url:'https://pixel.example/press',
      en:['Pixel Gazette', 'The July issue has a foldout map of the harbor.'],
      'zh-CN':['像素画报', '七月刊的折页里藏着一张港口地图。']},
    {id:'latin', icon:'code', url:'https://type.example/latin',
      en:['Pixel Fonts', 'Latin letters for the tiny departure board at the station.'],
      'zh-CN':['像素字体', '车站发车牌上的英文字母，用小号点阵字就很清楚。']},
    {id:'han', icon:'notes', url:'https://type.example/han',
      en:['Pixel Fonts', 'Chinese type samples from old shop signs.'],
      'zh-CN':['像素字体', '从老店招牌上收集的中文点阵字样。']},
    {id:'journal', icon:'folder', url:'https://bay.example/diary',
      en:['Seaside Journal', 'Sketches from the last ferry out of the bay.'],
      'zh-CN':['海边日记', '坐末班渡轮离开海湾时画的速写。']},
    {id:'sounds', icon:'speaker', url:'https://bay.example/sounds',
      en:['Field Recordings', 'Buoy bells, gulls and a radio playing in the distance.'],
      'zh-CN':['声音档案', '浮标的铃声、海鸥，还有远处的收音机。']}
  ];
  let records = samples;
  const query = byId('query');
  const root = byId('list');
  const app = root.closest('.bookmarks');
  const dialog = document.querySelector('.bookmarks + dialog.rui-confirm');
  const remove = byId('remove');
  const theme = document.body.classList.contains('rui-theme-cobaltxp') ? 'CobaltXP' : 'Teal98';
  let confirming;
  let locale = ui.pageLocale();
  let t = text[locale];
  const list = ui.createList(root, {
    onChange: showDetails,
    emptyText: () => records.length ? t.empty : t.none
  });

  function current() {
    return records.find(row => row.id === list.selectedId);
  }

  function showDetails() {
    const entry = current();
    remove.disabled = !entry;
    byId('title').replaceChildren(...(entry ? [ui.icon(entry.icon, 32), entry[locale][0]] : []));
    byId('url').textContent = entry?.url || '';
    byId('note').textContent = entry?.[locale][1] || '';
    byId('info').hidden = !entry;
  }

  function refresh(preferredId) {
    const term = query.value.trim().toLowerCase();
    // Match both title translations so changing the UI language keeps the result set.
    const visible = records.filter(row => Object.keys(text).some(lang =>
      row[lang][0].toLowerCase().includes(term)));
    const previous = list.selectedId;
    list.setItems(visible.map(row => ({
      id: row.id, label: row[locale][0], description: row.url
    })), preferredId);
    if (previous === list.selectedId) showDetails();
    byId('clear').disabled = !query.value;
    byId('reset').disabled = records === samples;
    byId('count').textContent = t.count(visible.length, records.length);
  }

  function clearSearch() {
    query.value = '';
    refresh();
    query.focus();
  }

  async function ask(trigger) {
    const target = current();
    if (!target || dialog.open) return;
    confirming = target;
    byId('question').textContent = t.question(target[locale][0]);
    byId('target').textContent = target.url;
    if (!await ui.confirmAction(dialog, {trigger, fallback: query})) return;
    records = records.filter(row => row.id !== target.id);
    refresh();
    // A Tab or click can move focus after native close but before the queued close event.
    const active = document.activeElement;
    if (active && active !== trigger && active !== document.body &&
        !dialog.contains(active) && !active.matches(':disabled')) return;
    if (list.selectedId) list.focus();
    else query.focus();
  }

  byId('app-title').prepend(ui.icon('folder', 20));
  dialog.querySelector('.rui-confirm-body').prepend(ui.icon('help', 32));
  const composing = event => event.isComposing || event.keyCode === 229;
  const modified = event => event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
  for (const section of [app, dialog]) {
    section.addEventListener('keydown', event => {
      // Older IMEs can send 229 without isComposing. Let the list skip that keystroke.
      if (event.target === root && event.keyCode === 229) event.preventDefault();
      if (event.target.matches('button') && ['Enter', ' '].includes(event.key) &&
          (event.repeat || composing(event))) event.preventDefault();
    }, {capture:true});
  }
  query.addEventListener('input', () => refresh());
  query.addEventListener('keydown', event => {
    if (event.defaultPrevented || composing(event) || modified(event) || event.repeat) return;
    if (event.key === 'Escape') clearSearch();
    if (list.selectedId && ['ArrowDown','Enter'].includes(event.key)) {
      event.preventDefault();
      list.focus();
    }
  });
  root.addEventListener('keydown', event => {
    if (event.key === 'Delete' && !event.defaultPrevented && !event.repeat &&
        !composing(event) && !modified(event) && list.selectedId) {
      event.preventDefault();
      ask(root);
    }
  });
  byId('clear').onclick = clearSearch;
  remove.onclick = () => ask(remove);
  byId('reset').onclick = () => {
    records = samples;
    query.value = '';
    refresh(samples[0].id);
    list.focus();
  };
  ui.bindLanguage(byId('language'), lang => {
    locale = lang;
    t = text[locale];
    document.title = t.title + ' · ' + theme;
    for (const section of [app, dialog]) {
      for (const el of section.querySelectorAll('[data-copy]')) el.textContent = t[el.dataset.copy];
    }
    if (dialog.open && confirming) byId('question').textContent = t.question(confirming[locale][0]);
    query.placeholder = t.placeholder;
    refresh();
  });
})();
