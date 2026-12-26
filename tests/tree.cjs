// node tests/tree.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { engine, launch, viewport } = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'), 'assets');

// Child before parent, two identically named roots and a label that looks like markup.
const node = (id, parentId, label) => ({id, parentId, label});
const albums = [
  node('summer', 'year', '夏日'), node('winter', 'year', '冬日'),
  node('year', 'album', '2026'), node('album', null, '相册'),
  node('other', null, '相册'), node('text', 'other', '<em>冬日</em>')
];
const part = (id, name, root = 'a') =>
  `#${root} [data-id="${id}"] > .rui-tree-row > .rui-tree-${name}`;
const settle = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

async function fixture(page) {
  await page.setContent(`<!doctype html><html lang="zh-CN">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body {margin:0} main {max-width:768px} #a, #b {max-height:240px}</style>
    <main class="rui98">
      <input id="before" aria-label="搜索">
      <div id="a" class="host" role="region" tabindex="-1" aria-label="目录"><button>Original</button></div>
      <input id="after" aria-label="备注">
      <div id="details"><span></span><output></output><button type="button">打开</button></div>
      <span id="title">第二棵树</span><div id="b" aria-labelledby="title"></div>
    </main>
    <aside><div class="rui-tree"><div class="rui-tree-row"><span class="rui-tree-label">Host</span></div></div></aside>
  </html>`);
  const css = name => page.addStyleTag({path: join(assets, 'themes/teal98', name + '.css')});
  const host = () => page.locator('aside *, #details *').evaluateAll(nodes => nodes.map(el => {
    const s = getComputedStyle(el);
    return [s.display, s.font, s.background, s.padding, s.boxShadow, s.minHeight, s.overflow];
  }));
  await css('theme');
  const before = await host();
  await css('tree');
  await page.addScriptTag({path: join(assets, 'components/tree.js')});
  assert.deepEqual(await host(), before, 'Tree styles changed unrelated host controls');
  await page.evaluate(rows => {
    window.rows = rows;
    window.rootA = document.querySelector('#a');
    window.rootB = document.querySelector('#b');
    window.requests = [];
    window.trees = {};
    window.approve = false;
    window.render = id => {
      const details = document.querySelector('#details');
      details.querySelector('span').textContent = '相册 / ' + id;
      details.querySelector('output').textContent = id === 'summer' ? 'P-03' : '';
      details.querySelector('button').disabled = id !== 'summer';
    };
    window.mount = (nodes = rows, currentId = 'summer') => {
      trees.a = BevelBay.createTree(rootA, {nodes, currentId, onActivate(id) {
        requests.push([id, trees.a.activeId, trees.a.currentId]);
        if (!approve) return;
        trees.a.setCurrent(id);
        render(id);
        document.querySelector('#after').focus();
      }});
      render(currentId);
    };
    document.querySelector('#before').focus();
  }, albums);
}

async function state(page, active, current, focus = 'a', root = 'a') {
  const actual = await page.evaluate(key => {
    const el = document.getElementById(key);
    const ref = el.getAttribute('aria-activedescendant');
    const target = document.getElementById(ref);
    const ids = selector => [...el.querySelectorAll(selector)].map(n => n.dataset.id);
    return {
      active: trees[key].activeId, current: trees[key].currentId, focus: document.activeElement.id,
      cursor: ids('[data-active=true]'), selected: ids('[aria-selected=true]'),
      reference: ref === null ? null : target && el.contains(target) && target.getClientRects().length
        ? target.dataset.id : 'invalid reference'
    };
  }, root);
  assert.deepEqual(actual, {
    active, current, focus, cursor: active === null ? [] : [active],
    selected: current === null ? [] : [current], reference: active
  });
}

async function details(page, current, requests) {
  assert.deepEqual(await page.evaluate(() => [
    document.querySelector('#details span').textContent, document.querySelector('#details output').textContent,
    document.querySelector('#details button').disabled, window.requests
  ]), ['相册 / ' + current, current === 'summer' ? 'P-03' : '', current !== 'summer', requests]);
}

async function structure(page) {
  await page.evaluate(() => mount());
  const root = page.getByRole('tree', {name: '目录', exact: true});
  assert.equal(await root.count(), 1);
  await state(page, 'summer', 'summer', 'before');
  const layout = await root.evaluate(el => {
    if (!el.matches('.rui-tree[tabindex="0"]') || [...el.querySelectorAll('*')].some(n => n.tabIndex >= 0)) {
      throw new Error('Only the named tree may be a Tab stop');
    }
    const result = [];
    function visit(group, depth) {
      for (const item of group.children) {
        const [row, children] = item.children;
        if (!item.matches('.rui-tree-item[role=treeitem][aria-selected][data-id]') ||
            !row.matches('.rui-tree-row') || row.children.length !== 2 ||
            !row.firstElementChild.matches('span.rui-tree-toggle[aria-hidden=true]') ||
            !row.lastElementChild.matches('span.rui-tree-label') ||
            getComputedStyle(row).getPropertyValue('--rui-depth').trim() !== String(depth) ||
            (children && !children.matches('.rui-tree-group[role=group]'))) {
          throw new Error('Incorrect tree structure at ' + item.dataset.id);
        }
        result.push([item.dataset.id, item.getAttribute('aria-selected'), item.getAttribute('aria-expanded'),
          children ? children.hidden : null]);
        if (children) visit(children, depth + 1);
      }
    }
    visit(el, 0);
    return result;
  });
  assert.deepEqual(layout, [
    ['album', 'false', 'true', false], ['year', 'false', 'true', false],
    ['summer', 'true', null, null], ['winter', 'false', null, null],
    ['other', 'false', 'false', true], ['text', 'false', null, null]
  ]);
  for (const [name, count] of [['相册', 2], ['2026', 1], ['夏日', 1], ['冬日', 1]]) {
    assert.equal(await root.getByRole('treeitem', {name, exact: true}).count(), count, name);
  }
  assert.equal(await root.locator('em').count(), 0);
  await page.locator(part('other', 'toggle')).click();
  await state(page, 'other', 'summer');
  assert.equal(await root.getByRole('treeitem', {name: '<em>冬日</em>', exact: true}).count(), 1);
  await page.locator(part('text', 'label')).click();
  await state(page, 'text', 'summer');
  await details(page, 'summer', [['text', 'text', 'summer']]);
  await page.keyboard.press('Tab');
  await state(page, 'text', 'summer', 'after');
  await page.keyboard.press('Shift+Tab');
  await state(page, 'text', 'summer');
}

async function keyboard(page) {
  await page.evaluate(() => mount());
  const key = name => page.keyboard.press(name);
  await key('Tab');
  await state(page, 'summer', 'summer');
  // The desktop must receive the original Shift+Arrow. Other shortcuts and IME input stay with the host.
  await page.evaluate(() => {
    window.moved = [];
    rootA.parentElement.addEventListener('keydown', event => {
      if (event.shiftKey && event.key.startsWith('Arrow') && !event.defaultPrevented) {
        moved.push(event.key);
        event.preventDefault();
      }
    });
  });
  const arrows = ['ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight'];
  for (const arrow of arrows) await key('Shift+' + arrow);
  assert.deepEqual(await page.evaluate(() => moved), arrows);
  await state(page, 'summer', 'summer');
  const consumed = await page.evaluate(() => {
    const failures = [];
    for (const flag of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey', 'isComposing', 'handled']) {
      for (const key of ['End', 'Enter']) {
        const e = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key, [flag]: true});
        if (flag === 'handled') e.preventDefault();
        rootA.dispatchEvent(e);
        if (e.defaultPrevented !== (flag === 'handled') || trees.a.activeId !== 'summer') failures.push([flag, key]);
      }
    }
    return failures;
  });
  assert.deepEqual(consumed, []);
  await details(page, 'summer', []);
  for (const [name, id] of [
    ['Home', 'album'], ['ArrowUp', 'album'], ['End', 'other'], ['ArrowDown', 'other'],
    ['ArrowRight', 'other'], ['ArrowRight', 'text'], ['ArrowRight', 'text'], ['ArrowLeft', 'other'],
    ['ArrowLeft', 'other'], ['ArrowUp', 'winter']
  ]) {
    await key(name);
    await state(page, id, 'summer');
  }
  await details(page, 'summer', []);
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  const request = ['winter', 'winter', 'summer'];
  await state(page, 'winter', 'summer');
  await details(page, 'summer', [request]);
  await page.locator(part('year', 'toggle')).click();
  await state(page, 'year', 'summer');
  assert(await page.locator(part('summer', 'label')).isHidden());
  await details(page, 'summer', [request]);
  for (const [name, id] of [['ArrowRight', 'year'], ['ArrowRight', 'summer'], ['ArrowDown', 'winter']]) {
    await key(name);
    await state(page, id, 'summer');
  }
  await page.evaluate(() => { window.approve = true; });
  await key('Enter');
  await settle(page);
  await state(page, 'winter', 'winter', 'after');
  await details(page, 'winter', [request, request]);
  await page.locator(part('winter', 'label')).click();
  await state(page, 'winter', 'winter', 'after');
  await details(page, 'winter', [request, request, ['winter', 'winter', 'winter']]);
}

async function updates(page) {
  await page.evaluate(() => {
    const input = rows.map(n => ({...n}));
    mount(input);
    input[0].id = 'Caller edit';
    input[0].label = 'Caller edit';
    input.length = 0;
    Reflect.set(trees.a, 'currentId', 'winter');
    Reflect.set(trees.a, 'activeId', 'winter');
    trees.a.focus();
  });
  await state(page, 'summer', 'summer');
  assert.equal(await page.locator(part('summer', 'label')).innerText(), '夏日');
  await page.keyboard.press('ArrowDown');
  await state(page, 'winter', 'summer');
  // Move the cursor's record to a collapsed branch. Keep both the selection and external focus.
  await page.locator('#after').focus();
  await page.evaluate(() => trees.a.setNodes(rows.map(n => n.id === 'winter' ? {...n, parentId: 'other'} : n)));
  await state(page, 'other', 'summer', 'after');
  assert(await page.locator(part('winter', 'label')).isHidden());
  await page.locator(part('year', 'toggle')).click();
  await state(page, 'year', 'summer');
  await page.locator('#after').focus();
  await page.evaluate(() => {
    rootA.lang = 'en';
    const next = [...rows].reverse().map(n => ({...n, label: 'New ' + n.id}));
    trees.a.setNodes(next);
    Object.assign(next.find(n => n.id === 'summer'), {id: 'Changed', label: 'Caller edit'});
  });
  await state(page, 'year', 'summer', 'after');
  assert(await page.locator(part('summer', 'label')).isHidden());
  assert.deepEqual(await page.locator('#a > [role=treeitem]').evaluateAll(nodes => nodes.map(n => n.dataset.id)),
    ['other', 'album']);
  await page.evaluate(() => trees.a.setCurrent('summer'));
  await state(page, 'summer', 'summer', 'after');
  assert.equal(await page.locator(part('summer', 'label')).innerText(), 'New summer');
  await page.evaluate(() => trees.a.focus());
  await page.keyboard.press('ArrowUp');
  await state(page, 'winter', 'summer');
  await page.evaluate(() => trees.a.setNodes(rows.filter(n => n.id !== 'winter')));
  await state(page, 'summer', 'summer');
  await page.keyboard.press('ArrowLeft');
  await page.evaluate(() => trees.a.setNodes(rows.filter(n => n.id !== 'summer')));
  await state(page, 'year', null);
  await page.evaluate(() => trees.a.setNodes(rows.filter(n => ['other', 'text'].includes(n.id))));
  await state(page, 'other', null);
  await page.evaluate(() => {
    trees.a.setCurrent('text');
    trees.a.setCurrent(null);
  });
  await state(page, 'text', null);
  await page.evaluate(() => trees.a.setNodes([]));
  await state(page, null, null);
  assert.equal(await page.getByRole('tree', {name: '目录'}).count(), 1);
  assert.equal(await page.locator('#a [role=treeitem]').count(), 0);
  for (const key of ['Home', 'ArrowDown', 'Enter']) await page.keyboard.press(key);
  await page.evaluate(() => trees.a.setNodes(rows));
  await state(page, 'album', null);
  assert(await page.locator(part('year', 'label')).isHidden());
  await details(page, 'summer', []);
}

async function lifecycle(page) {
  const original = await page.evaluate(() => {
    window.child = rootA.firstChild;
    window.clicks = 0;
    child.addEventListener('click', () => clicks++);
    const markup = [rootA.outerHTML, rootB.outerHTML];
    mount();
    if (BevelBay.createTree(rootA, {nodes: []}) !== trees.a) throw new Error('Duplicate mount');
    trees.b = BevelBay.createTree(rootB, {nodes: rows});
    return markup;
  });
  assert.equal(await page.getByRole('tree', {name: '第二棵树'}).count(), 1);
  const ids = await page.locator('[id]').evaluateAll(nodes => nodes.map(n => n.id));
  assert.equal(new Set(ids).size, ids.length);
  await state(page, 'album', null, 'before', 'b');
  await page.locator(part('other', 'label', 'b')).click();
  await page.keyboard.press('Enter');
  await state(page, 'other', null, 'b', 'b');
  assert(await page.locator(part('text', 'label', 'b')).isHidden());
  await state(page, 'summer', 'summer', 'b');
  await page.evaluate(() => {
    window.old = trees.a;
    old.destroy();
    old.destroy();
  });
  assert.equal(await page.locator('#a').evaluate(el => el.outerHTML), original[0]);
  assert(await page.evaluate(() => rootA.firstChild === child));
  await page.locator('#a button').click();
  assert.equal(await page.evaluate(() => clicks), 1);
  await page.evaluate(() => {
    mount(rows, null);
    trees.b.focus();
    old.destroy();
    old.focus();
    old.setNodes([]);
  });
  await state(page, 'album', null, 'b');
  await state(page, 'other', null, 'b', 'b');
  await page.evaluate(() => trees.a.focus());
  await page.keyboard.press('Enter');
  assert.deepEqual(await page.evaluate(() => requests), [['album', 'album', null]]);
  await page.evaluate(() => trees.b.destroy());
  assert.equal(await page.locator('#b').evaluate(el => el.outerHTML), original[1]);
  await state(page, 'album', null);
}

async function invalid(page) {
  await page.evaluate(() => {
    mount(rows.concat(Array.from({length: 28}, (_, i) => ({id: 'r' + i, parentId: null, label: 'Row ' + i}))));
    trees.a.focus();
  });
  await page.keyboard.press('End');
  await state(page, 'r27', 'summer');
  assert(await page.locator('#a').evaluate(root => root.scrollTop > 0));
  const failures = await page.evaluate(() => {
    const invalid = {
      nonArray: {}, nullEntry: [null], numericId: [{...rows[3], id: 1}], blankId: [{...rows[3], id: ''}],
      noParentId: [{id: 'x', label: 'X'}], noLabel: [{id: 'x', parentId: null}],
      emptyLabel: [{...rows[3], label: ''}], numericLabel: [{...rows[3], label: 2}],
      duplicate: [...rows, {...rows[0]}], orphan: [...rows, {id: 'x', parentId: 'missing', label: 'X'}],
      self: [{...rows[3], parentId: 'album'}],
      cycle: [...rows, ...['x','y','z'].map((id, i) => ({id, label: id, parentId: ['z','x','y'][i]}))]
    };
    const problems = [];
    const snapshot = () => JSON.stringify([rootA.outerHTML, rootB.outerHTML, rootA.scrollTop,
      trees.a.currentId, trees.a.activeId, document.activeElement.id, requests, document.querySelector('#details').innerHTML]);
    const before = snapshot();
    const observer = new MutationObserver(() => {});
    observer.observe(document.querySelector('main'), {subtree: true, childList: true, attributes: true, characterData: true});
    function reject(name, run) {
      let threw = false;
      try { run(); } catch { threw = true; }
      if (!threw || observer.takeRecords().length || snapshot() !== before) problems.push(name);
    }
    for (const [name, nodes] of Object.entries(invalid)) {
      reject('create ' + name, () => BevelBay.createTree(rootB, {nodes}));
      reject('update ' + name, () => trees.a.setNodes(nodes));
    }
    reject('initial currentId', () => BevelBay.createTree(rootB, {nodes: rows, currentId: 'absent'}));
    reject('unknown setCurrent', () => trees.a.setCurrent('absent'));
    observer.disconnect();
    return problems;
  });
  assert.deepEqual(failures, [], 'Invalid data must throw synchronously with no intermediate DOM changes');
  await page.keyboard.press('ArrowUp');
  await state(page, 'r26', 'summer');
  await details(page, 'summer', []);
}

async function scrolling(page) {
  // Let WebKit finish revealing the fixture's focused input before shifting the host.
  await settle(page);
  // Make the tree and its scrollable parent both sit outside their respective viewports.
  await page.evaluate(() => {
    rootA.parentElement.style.cssText = 'margin-top:1150px; height:160px; overflow:auto';
    rootA.style.cssText = 'margin-top:250px;max-height:134px';
    window.scrollTo(0, 210);
    rootA.parentElement.scrollTop = 35;
    window.many = Array.from({length: 40}, (_, i) => ({id: 'r' + i, parentId: null, label: 'Row ' + i}));
    mount(many, 'r39');
  });
  async function check(id, selected, focus) {
    await settle(page);
    await state(page, id, selected, focus);
    const metrics = await page.evaluate(() => {
      const row = rootA.querySelector('[data-active=true] > .rui-tree-row').getBoundingClientRect();
      const top = rootA.getBoundingClientRect().top + rootA.clientTop;
      return [scrollY, rootA.parentElement.scrollTop, row.top >= top - 1, row.bottom <= top + rootA.clientHeight + 1];
    });
    assert.deepEqual(metrics, [210, 35, true, true], 'Reveal only the active row, without scrolling ancestors');
  }
  await check('r39', 'r39', 'before');
  await page.evaluate(() => trees.a.setCurrent('r18'));
  await check('r18', 'r18', 'before');
  const position = await page.locator('#a').evaluate(el => el.scrollTop);
  assert(position > 0);
  await page.evaluate(() => trees.a.setNodes(many.map(n => ({...n, label: 'New ' + n.label}))));
  await check('r18', 'r18', 'before');
  assert.equal(await page.locator('#a').evaluate(el => el.scrollTop), position);
  await page.evaluate(() => trees.a.focus());
  await page.keyboard.press('Home');
  await check('r0', 'r18', 'a');
  await page.keyboard.press('End');
  await check('r39', 'r18', 'a');
  assert.deepEqual(await page.evaluate(() => requests), []);
}

async function indicators(page) {
  await page.evaluate(() => mount());
  for (const forced of engine === 'chromium' ? [false, true] : [false]) {
    if (forced) {
      await page.emulateMedia({forcedColors: 'active'});
      assert(await page.evaluate(() => matchMedia('(forced-colors: active)').matches));
    }
    await page.locator('#before').focus();
    await page.evaluate(() => trees.a.setCurrent('summer'));
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await state(page, 'winter', 'summer');
    const style = () => page.locator('#a .rui-tree-label').evaluateAll(labels => Object.fromEntries(labels.map(el => {
      const s = getComputedStyle(el);
      return [el.closest('[data-id]').dataset.id, {fill: s.backgroundColor, ink: s.color, ring: s.outlineStyle}];
    })));
    const on = await style();
    assert.notEqual(on.summer.fill, on.winter.fill);
    assert.notEqual(on.summer.fill, on.summer.ink);
    assert.equal(on.winter.ring, 'dotted');
    assert.notEqual(on.summer.ring, on.winter.ring);
    await page.keyboard.press('Tab');
    await state(page, 'winter', 'summer', 'after');
    const off = await style();
    assert.equal(off.winter.ring, 'none');
    assert(off.summer.fill !== off.winter.fill || off.summer.ring !== off.winter.ring,
      'The current directory must remain distinguishable after blur');
  }
}

async function dimensions(page) {
  const failures = await page.evaluate(() => {
    const problems = [];
    const narrow = rootA.clientWidth <= 480 || matchMedia('(pointer: coarse)').matches;
    if (rootA.scrollWidth > rootA.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth) {
      problems.push('Horizontal overflow');
    }
    const rows = [...rootA.querySelectorAll('.rui-tree-row')].filter(el => el.getClientRects().length);
    const left = rows[0].firstElementChild.getBoundingClientRect().left;
    for (const row of rows) {
      const depth = Number(getComputedStyle(row).getPropertyValue('--rui-depth'));
      const indent = row.firstElementChild.getBoundingClientRect().left - left;
      if (depth <= 3 && Math.abs(indent - depth * 12) > 1) problems.push(['indent', depth, indent]);
      for (const part of row.children) {
        const {width, height} = part.getBoundingClientRect();
        if ((narrow && Math.min(width, height) < 44) || part.scrollWidth > part.clientWidth + 1 ||
            part.scrollHeight > part.clientHeight + 1) {
          problems.push([row.parentElement.dataset.id, part.className, width, height, part.scrollWidth, part.scrollHeight]);
        }
      }
    }
    return problems;
  });
  assert.deepEqual(failures, [], 'Check touch targets, depth and wrapped text');
}

async function lastVisible(page) {
  assert(await page.locator(part('last', 'label')).evaluate(label => {
    const row = label.getBoundingClientRect();
    const top = rootA.getBoundingClientRect().top + rootA.clientTop;
    return row.top >= top - 1 && row.bottom <= top + rootA.clientHeight + 1;
  }), 'The suffix of the selected long label must be visible');
}

async function longNames(page, touch) {
  await page.evaluate(() => mount([], null));
  const chain = Array.from({length: 20}, (_, i) => node('d' + i, i ? 'd' + (i - 1) : null, 'Level ' + i));
  for (const [lang, prefix] of [['en', 'A'.repeat(80)], ['zh-CN', '相同名称的照片'.repeat(8)]]) {
    const nodes = [...chain, node('first', 'd19', prefix + '-01'), node('last', 'd19', prefix + '-02')];
    await page.evaluate(({nodes, lang}) => {
      rootA.lang = lang;
      trees.a.setNodes(nodes);
      trees.a.setCurrent('first');
      window.approve = true;
    }, {nodes, lang});
    await dimensions(page);
    await state(page, 'first', 'first', lang === 'en' ? 'before' : 'after');
    const last = page.locator(part('last', 'label'));
    assert.equal(await last.textContent(), prefix + '-02');
    if (touch) await last.tap();
    else {
      await page.evaluate(() => trees.a.focus());
      await page.keyboard.press('ArrowDown');
      await state(page, 'last', 'first');
      await page.keyboard.press('Enter');
    }
    await state(page, 'last', 'last', 'after');
    await lastVisible(page);
    assert.deepEqual(await page.evaluate(() => requests.splice(0)), [['last', 'last', 'first']]);
  }
}

async function embedded(page) {
  const host = page.locator('main');
  await host.evaluate(el => { el.style.width = '320px'; });
  assert.equal((await host.boundingBox()).width, 320);
  await longNames(page, false);
  // Changing the panel width wraps labels and changes row heights without a viewport resize.
  await page.evaluate(() => trees.a.focus());
  for (const width of [768, 480, 320]) {
    await host.evaluate((el, size) => { el.style.width = size + 'px'; }, width);
    await settle(page);
    await state(page, 'last', 'last');
    await lastVisible(page);
    await dimensions(page);
  }
  assert.deepEqual(await page.evaluate(() => requests), []);
}

async function touch(page) {
  await page.evaluate(() => mount());
  await dimensions(page);
  const tap = (id, name) => page.locator(part(id, name)).tap();
  await tap('year', 'toggle');
  await state(page, 'year', 'summer');
  assert(await page.locator(part('summer', 'label')).isHidden());
  await tap('year', 'toggle');
  await tap('winter', 'toggle');
  await state(page, 'year', 'summer');
  await details(page, 'summer', []);
  await tap('winter', 'label');
  await state(page, 'winter', 'summer');
  await details(page, 'summer', [['winter', 'winter', 'summer']]);
  await page.evaluate(() => {
    trees.a.destroy();
    requests.length = 0;
    document.querySelector('#before').focus();
  });
  await longNames(page, true);
}

async function run(browser, test, width = 1280, touch = false) {
  const page = await browser.newPage(viewport(width, width === 320 ? 568 : 800, touch));
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => errors.push(request.url()));
  const label = [engine, browser.version(), 'tree', test.name, width, touch ? 'touch' : 'keyboard'];
  try {
    await fixture(page);
    await test(page);
    assert.deepEqual(errors, []);
    if (touch) label.push(await page.evaluate(() => ({coarse: matchMedia('(pointer: coarse)').matches})));
    console.log('PASS', ...label);
  } catch (error) {
    console.error('FAIL', ...label, errors, error);
    process.exitCode = 1;
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    for (const test of [structure, keyboard, updates, lifecycle, invalid, scrolling, indicators, embedded]) {
      await run(browser, test);
    }
    for (const width of [768, 320]) await run(browser, touch, width, true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
