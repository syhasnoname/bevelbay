(() => {
  'use strict';

  const ui = window.BevelBay;
  const root = document.querySelector('.journal');
  const find = selector => root.querySelector(selector);
  const xp = root.classList.contains('rui-theme-cobaltxp');
  const icon = xp ? ui.xpIcon : ui.icon;
  find('h1').prepend(icon('notes', xp ? 20 : 16));
  find('#route').prepend(icon('folder', xp ? 20 : 16));

  // Journal order stays the same when branches are collapsed.
  const stops = [
    {id: 'bay', parentId: null, time: '08:20', scene: 0},
    {id: 'pier', parentId: 'bay', time: '10:15', scene: 0},
    {id: 'sail', parentId: 'pier', time: '14:30', scene: 0},
    {id: 'jetty', parentId: 'pier', time: '17:50', scene: 1},
    {id: 'cape', parentId: 'bay', time: '18:40', scene: 1},
    {id: 'light', parentId: 'cape', time: '20:10', scene: 2},
    {id: 'stars', parentId: 'cape', time: '21:45', scene: 2}
  ];
  const messages = {
    en: {
      title: 'Bay Journal', menubar: 'Journal menu', toolbar: 'Journal tools',
      go: 'Go', prev: 'Previous', next: 'Next', first: 'First stop', last: 'Last stop',
      favorites: 'Favorites', favorite: 'Favorite', add: 'Add to favorites', remove: 'Remove favorite',
      nextFavorite: 'Next favorite', route: 'Day trip', hint: 'Use the arrows to browse. Press Enter to open a stop.',
      position: n => 'Stop ' + n + ' of ' + stops.length, saved: n => 'Favorites: ' + n,
      scenes: ['White clouds over a blue bay', 'The harbor at sunset', 'Lighthouse under a starry sky'],
      bay: ['Seabird Bay', 'We stepped off the bus just as the bakery opened. Two warm rolls went into the bicycle basket.'],
      pier: ['Old Pier', 'Someone had left a bucket on the boards. A tiny crab was climbing the handle, one careful step at a time.'],
      sail: ['Sailboat Lookout', 'I counted six white sails from the railing. By the time I got my pencil out, a seventh had rounded the point.'],
      jetty: ['Stone Jetty', 'Our last crumbs went to the sparrows. A long red stripe of sunlight reached the stones at our feet.'],
      cape: ['West Cape', 'We parked the bikes in the grass. The ferry sounded its horn twice as it slipped behind the hill.'],
      light: ['Lighthouse', 'The beam swept across the water, then across the pages of my notebook. Once every ten seconds.'],
      stars: ['Star Hill', 'On the way back we walked our bikes uphill. A shooting star crossed the sky above the lighthouse.']
    },
    'zh-CN': {
      title: '海湾游记', menubar: '游记菜单', toolbar: '游记工具栏',
      go: '前往', prev: '上一站', next: '下一站', first: '第一站', last: '最后一站',
      favorites: '收藏夹', favorite: '收藏', add: '加入收藏', remove: '取消收藏',
      nextFavorite: '下一处收藏', route: '一日行程', hint: '用方向键浏览，按回车键打开这一站。',
      position: n => '第 ' + n + ' 站，共 ' + stops.length + ' 站', saved: n => '已收藏 ' + n + ' 站',
      scenes: ['白云下的蓝色海湾', '晚霞中的港口', '星空下的灯塔'],
      bay: ['海鸟湾', '下车时，面包店刚开门。我们买了两个热乎乎的小面包，放进自行车的前筐。'],
      pier: ['老码头', '木板上搁着一只水桶。小螃蟹正顺着提手往上爬，每迈一步都小心翼翼。'],
      sail: ['观帆台', '倚着栏杆数了数，海上有六片白帆。等我掏出铅笔，第七片已经绕过了岬角。'],
      jetty: ['石堤', '最后一点面包屑喂了麻雀。水面上一道红彤彤的夕阳，一直铺到脚下的石头边。'],
      cape: ['西岬', '把自行车停在草丛里。渡轮鸣了两声汽笛，慢慢消失在山后。'],
      light: ['灯塔', '灯光扫过海面，又扫过摊开的笔记本。我看了看表，正好十秒一圈。'],
      stars: ['望星坡', '回程的上坡路，我们推着车走。抬头时，一颗流星刚好划过灯塔上方。']
    }
  };

  const favorites = new Set();
  let current = stops[2];
  let tree, text;
  const menu = ui.createMenuBar(find('#menubar'), {onCommand: run});
  const toolbar = ui.createToolbar(find('#toolbar'), {onCommand: run});

  function nextFavorite() {
    const index = stops.indexOf(current);
    return stops.slice(index + 1).concat(stops.slice(0, index)).find(stop => favorites.has(stop.id));
  }

  function open(stop) {
    if (!stop) return;
    current = stop;
    tree.setCurrent(stop.id);
    render();
  }

  function run(command) {
    const index = stops.indexOf(current);
    switch (command) {
      case 'prev': return open(stops[index - 1]);
      case 'next': return open(stops[index + 1]);
      case 'first': return open(stops[0]);
      case 'last': return open(stops.at(-1));
      case 'next-favorite': return open(nextFavorite());
      case 'favorite':
        if (!favorites.delete(current.id)) favorites.add(current.id);
        render();
    }
  }

  function render() {
    const {id, time, scene} = current;
    const index = stops.indexOf(current);
    const favorite = favorites.has(id);
    find('#entry').dataset.id = id;
    find('#place').textContent = text[id][0];
    find('#note').textContent = text[id][1];
    find('time').textContent = time;
    const photo = find('#photo');
    photo.setAttribute('aria-label', text.scenes[scene]);
    if (photo.dataset.scene !== String(scene)) {
      photo.replaceChildren(ui.createAlbumScene(scene));
      photo.dataset.scene = scene;
    }
    find('#position').textContent = text.position(index + 1);
    find('#saved').textContent = text.saved(favorites.size);
    find('#toolbar [data-command="favorite"]').setAttribute('aria-pressed', String(favorite));
    find('#menubar [data-command="favorite"]').textContent = favorite ? text.remove : text.add;
    const disabled = {
      prev: index === 0, first: index === 0, next: index === stops.length - 1,
      last: index === stops.length - 1, 'next-favorite': !nextFavorite()
    };
    for (const button of root.querySelectorAll('#menubar [data-command]')) {
      button.setAttribute('aria-disabled', String(!!disabled[button.dataset.command]));
    }
    find('#toolbar [data-command="prev"]').disabled = disabled.prev;
    find('#toolbar [data-command="next"]').disabled = disabled.next;
    menu.refresh();
    toolbar.refresh();
  }

  ui.bindLanguage(find('#language'), locale => {
    text = messages[locale];
    document.title = text.title + (xp ? ' · CobaltXP' : ' · Teal98');
    for (const node of root.querySelectorAll('[data-copy]')) node.textContent = text[node.dataset.copy];
    find('#menubar').setAttribute('aria-label', text.menubar);
    find('#toolbar').setAttribute('aria-label', text.toolbar);
    const nodes = stops.map(({id, parentId}) => ({id, parentId, label: text[id][0]}));
    if (tree) tree.setNodes(nodes);
    else tree = ui.createTree(find('#tree'), {
      nodes, currentId: current.id, onActivate: id => open(stops.find(stop => stop.id === id))
    });
    render();
  });
})();
