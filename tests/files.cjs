// node tests/files.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { engine, launch, viewport } = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'), 'assets');
const label = (en, zh) => ({en, 'zh-CN': zh});

// The same name can identify two different pictures. Only their IDs distinguish them.
const data = {
  nodes: [
    {id: 'album', parentId: null, label: label('Album', '相册')},
    {id: 'summer', parentId: 'album', label: label('Summer', '夏日')},
    {id: 'winter', parentId: 'album', label: label('Winter', '冬日')},
    {id: 'inbox', parentId: 'album', label: 'Inbox'}
  ],
  files: [
    {id: 'P-01', folderId: 'summer', label: 'Pier.bmp', description: 'P-01 · 2 KB', scene: 0},
    {id: 'P-02', folderId: 'summer', label: 'Twin.bmp', description: 'P-02 · 3 KB', scene: 1},
    {id: 'P-03', folderId: 'summer', label: 'Twin.bmp', description: 'P-03 · 4 KB', scene: 2},
    {id: 'T-04', folderId: 'summer', label: 'Notes.txt', description: 'T-04 · 5 KB', text: '<em>Draft</em>'},
    {id: 'T-05', folderId: 'inbox', label: 'Notes.txt', description: 'T-05 · 6 KB', text: 'Other folder'}
  ]
};

const settle = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

function files(page, host = '#a') {
  const root = page.locator(host + ' > .bb-files');
  const find = selector => root.locator(selector);
  return {
    page, root, find, browser: find('.bb-browser'), detail: find('.bb-detail'),
    list: find('[role=listbox]'), tree: find('[role=tree]'), back: find('[data-command=back]'),
    path: find('.bb-location .bb-path'), status: find('.rui-statusbar'),
    entry: i => find('.rui-menu-group > button').nth(i),
    item: id => find(`.rui-menu [data-command="${id}"]`),
    tool: id => find(`.rui-toolbar [data-command="${id}"]`),
    row: id => find(`[role=option][data-id="${id}"]`),
    folder: (id, part = 'label') => find(`[role=treeitem][data-id="${id}"] > .rui-tree-row > .rui-tree-${part}`)
  };
}

async function fixture(page, withDesktop) {
  await page.setContent(`<!doctype html><html lang="en">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
      body {margin:0} main {display:flex} #a {width:100%;height:500px}
      #desk {width:940px;height:640px} body.dual #a {width:320px}
    </style>
    <body class="rui98${withDesktop ? ' dual' : ''}">
      <aside hidden>
        <div class="rui-action-row">
          <button class="rui-btn" id="one">One</button><button class="rui-btn" id="two">Two</button>
        </div>
        <div class="rui-toolbar" aria-label="Host">
          <button type="button" class="rui-btn" data-command="open" id="host-open">Open</button>
          <button type="button" class="rui-btn" data-command="next" id="host-next">Next</button>
        </div>
      </aside>
      <main><div id="a" data-owner="host"></div>${withDesktop ? '<div id="desk"></div>' : ''}</main>
      <input id="outside" aria-label="Outside">
    </body></html>`);
  const css = path => page.addStyleTag({path: join(assets, path + '.css')});
  const js = path => page.addScriptTag({path: join(assets, path + '.js')});
  for (const name of ['theme','tools','collections','menubar','toolbar','tree']) await css('themes/teal98/' + name);
  if (withDesktop) await css('components/desktop');
  await css('examples/files');
  await js('themes/teal98/icons');
  for (const name of ['list','menubar','toolbar','tree']) await js('components/' + name);
  if (withDesktop) await js('components/desktop');
  for (const name of ['scenes','files-data','files']) await js('examples/' + name);
  await page.evaluate(seed => {
    window.seed = seed;
    window.opened = [];
    window.apps = {};
    window.mount = (root, name, locale = 'en') => {
      const options = {locale, data: structuredClone(seed), currentId: 'summer', onOpen(id) {
        const detail = root.querySelector('.bb-detail:not([hidden])');
        if (!detail || !detail.textContent.includes(id) || !detail.querySelector('.bb-content').hasChildNodes() ||
            root.querySelector('.rui-menu:not([hidden])') ||
            !root.querySelector('.bb-browser[hidden]')) throw new Error('Early or incomplete preview for ' + id);
        opened.push(name + '/' + id);
      }};
      const api = BevelBay.mountFiles(root, options);
      if (api !== BevelBay.mountFiles(root, options)) throw new Error('Duplicate file manager');
      apps[name] = api;
      return api;
    };
    const primary = document.querySelector('#a');
    window.original = primary.outerHTML;
    mount(primary, 'a');
  }, data);
  await settle(page);
  const app = files(page);
  assert.equal(await app.root.count(), 1);
  await selected(app, 'P-01');
  return app;
}

async function focus(locator, key) {
  if (key) await locator.page().keyboard.press(key);
  const actual = await locator.evaluate(el => el === document.activeElement && el.getClientRects().length
    ? null : document.activeElement.outerHTML.slice(0, 150));
  assert.equal(actual, null, `Expected visible focus on ${locator} after ${key || 'action'}, got ${actual}`);
}

async function calls(page, ...expected) {
  await settle(page);
  assert.deepEqual(await page.evaluate(() => opened.splice(0)), expected, 'Unexpected file activation');
}

async function selected(app, id) {
  assert.deepEqual(await app.list.evaluate(list => {
    const ref = list.getAttribute('aria-activedescendant');
    const current = list.querySelector('[aria-selected=true]');
    return [current?.dataset.id ?? null, current ? current.id === ref && !!ref : ref === null];
  }), [id, true]);
  if (id !== null) assert((await app.status.textContent()).includes(id), 'Missing selected ID ' + id);
}

async function directory(app, current, active) {
  assert.deepEqual(await app.tree.evaluate(tree => {
    const cursor = document.getElementById(tree.getAttribute('aria-activedescendant'));
    return [tree.querySelector('[aria-selected=true]')?.dataset.id ?? null,
      cursor && tree.contains(cursor) && cursor.dataset.active === 'true' ? cursor.dataset.id : null];
  }), [current, active]);
}

async function preview(app, scene = 2) {
  assert(await app.detail.isVisible() && await app.browser.isHidden());
  assert.equal(await app.find('.rui-menu:visible').count(), 0);
  await focus(app.back);
  assert(await app.find('.bb-content canvas').evaluate((canvas, n) =>
    canvas.toDataURL() === BevelBay.createAlbumScene(n).toDataURL(), scene), 'Wrong picture');
}

async function cleared(app) {
  assert(await app.detail.isHidden());
  assert.deepEqual(await app.detail.locator('h2,.bb-path,.bb-meta,.bb-content').evaluateAll(nodes =>
    nodes.map(el => el.childNodes.length)), [0, 0, 0, 0], 'Old data remained in the hidden detail pane');
}

async function hostControls(page) {
  await page.evaluate(() => {
    document.querySelector('aside').hidden = false;
    BevelBay.createToolbar(document.querySelector('aside .rui-toolbar'), {
      onCommand: id => opened.push('host/' + id)
    });
  });
}

async function commands(app) {
  const {page, tree, list, item, entry, tool} = app;
  await hostControls(page);
  for (const id of ['one','two','host-open']) await focus(page.locator('#' + id), 'Tab');
  await focus(page.locator('#host-next'), 'ArrowRight');
  await page.keyboard.press('Enter');
  await calls(page, 'host/next');
  await focus(entry(0), 'Tab');
  await focus(item('open'), 'ArrowDown');
  await focus(entry(0), 'Escape');
  await focus(item('open'), 'Enter');
  await focus(tool('folders'), 'Tab');
  assert.equal(await app.find('.rui-menu:visible').count(), 0);
  await focus(tree, 'Tab');
  await focus(list, 'Tab');
  await focus(page.locator('#outside'), 'Tab');
  await focus(list, 'Shift+Tab');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await selected(app, 'P-03');
  assert.deepEqual(await list.evaluate(el => {
    const consumed = [];
    for (const flag of ['altKey','ctrlKey','metaKey','shiftKey','isComposing','handled']) {
      const e = new KeyboardEvent('keydown', {key:'Enter', bubbles:true, cancelable:true, [flag]:true});
      if (flag === 'handled') e.preventDefault();
      el.dispatchEvent(e);
      if (e.defaultPrevented && flag !== 'handled') consumed.push(flag);
    }
    return consumed;
  }), []);
  await calls(page);
  for (const source of ['list', 'toolbar', 'menu']) {
    if (source === 'list') {
      await page.keyboard.down('Enter');
      await page.keyboard.down('Enter');
      await page.keyboard.up('Enter');
    }
    if (source === 'toolbar') await tool('open').click();
    if (source === 'menu') {
      await entry(0).click();
      await focus(item('open'));
      await page.keyboard.press('Enter');
    }
    await calls(page, 'a/P-03');
    await preview(app);
    assert.match(await app.find('.bb-detail .bb-path').innerText(), /Album.*Summer/s);
    assert.match(await app.find('.bb-meta').innerText(), /P-03.*4 KB/s);
    if (source === 'toolbar') await app.back.click();
    else await page.keyboard.press('Escape');
    await focus(list);
    await cleared(app);
    await selected(app, 'P-03');
  }
  for (const [i, command] of [[1, 'path'], [2, 'keys']]) {
    await entry(i).click();
    await item(command).click();
    await focus(app.back);
    if (i === 1) assert.match(await app.detail.innerText(), /Album.*Summer/s);
    else assert((await app.find('.bb-content').innerText()).trim().length > 0);
    await focus(entry(i), 'Escape');
    await cleared(app);
  }
  await entry(0).click();
  await page.locator('#outside').click();
  await settle(page);
  await focus(page.locator('#outside'));
  assert.equal(await app.find('.rui-menu:visible').count(), 0);
}

async function navigation(app) {
  const {page, tree, list, entry, item, tool, folder} = app;
  assert.equal(await tool('folders').getAttribute('aria-pressed'), 'true');
  await tool('folders').click();
  assert(await tree.isHidden() && await list.isVisible());
  assert.equal(await tool('folders').getAttribute('aria-pressed'), 'false');
  await entry(1).click();
  await item('folders').click();
  assert(await tree.isVisible());
  await app.row('P-03').click();
  await page.keyboard.press('Enter');
  await calls(page, 'a/P-03');
  await preview(app);
  await focus(list, 'Escape');
  const path = await app.path.innerText();
  await tree.focus();
  await page.keyboard.press('ArrowDown');
  await directory(app, 'summer', 'winter');
  assert.equal(await app.root.getByRole('button', {name:/open.*folder/i}).count(), 1);
  await folder('album', 'toggle').click();
  await directory(app, 'summer', 'album');
  assert(await folder('winter').isHidden());
  await selected(app, 'P-03');
  assert.equal(await app.path.innerText(), path);
  for (const key of ['ArrowRight','ArrowRight','ArrowDown','Enter']) await page.keyboard.press(key);
  await focus(list);
  await directory(app, 'winter', 'winter');
  assert.match(await app.path.innerText(), /Album.*Winter/s);
  await selected(app, null);
  assert((await list.innerText()).trim());
  await cleared(app);
  assert(!/P-03|Twin/.test(await app.status.innerText()));
  assert(await tool('open').isDisabled());
  await page.keyboard.press('Enter');
  await entry(0).click();
  assert.equal(await item('open').getAttribute('aria-disabled'), 'true');
  await focus(item('open'), 'Enter');
  await page.keyboard.press('Escape');
  await tool('up').click();
  await directory(app, 'album', 'album');
  assert(await tool('up').isDisabled());
  assert.equal(await item('up').getAttribute('aria-disabled'), 'true');
  // The same Open command targets the last panel, including across a menu or toolbar.
  await tree.focus();
  await page.keyboard.press('ArrowDown');
  await entry(0).click();
  await item('open').click();
  await focus(list);
  await selected(app, 'P-03');
  assert.equal(await app.root.getByRole('button', {name:/open.*file/i}).count(), 1);
  await tree.focus();
  await page.keyboard.press('ArrowDown');
  await tool('open').click();
  await focus(list);
  await directory(app, 'winter', 'winter');
  await folder('summer').click();
  await focus(list);
  await selected(app, 'P-03');
}

async function rejectChanges(app) {
  const failures = await app.root.evaluate(root => {
    const [album] = seed.nodes, [file] = seed.files;
    const bad = {
      duplicateFolder: {nodes: [...seed.nodes, album]},
      missingParent: {nodes: [...seed.nodes, {id:'x', parentId:'absent', label:'X'}]},
      cycle: {nodes: [{...album, parentId:'summer'}, ...seed.nodes.slice(1)]},
      duplicateFile: {files: [...seed.files, {...file, folderId:'inbox'}]},
      noFolder: {files: [...seed.files, {...file, id:'x', folderId:'absent'}]}
    };
    const snapshot = () => JSON.stringify([root.outerHTML, opened,
      ...[...root.querySelectorAll('.rui-list, .rui-tree, .bb-detail')].map(el => el.scrollTop)]);
    const before = snapshot(), focus = document.activeElement;
    const failures = [];
    for (const [name, patch] of Object.entries(bad)) {
      let threw = false;
      try { apps.a.setData({...seed, ...patch}); } catch { threw = true; }
      if (!threw || snapshot() !== before || focus !== document.activeElement) failures.push(name);
    }
    return failures;
  });
  assert.deepEqual(failures, [], 'Invalid replacement must throw synchronously without changing the manager');
}

async function replacement(app) {
  const {page, list, detail} = app;
  await app.row('T-04').click();
  await page.keyboard.press('Enter');
  await calls(page, 'a/T-04');
  assert.equal(await app.find('.bb-content').textContent(), '<em>Draft</em>');
  assert.equal(await app.find('.bb-content em').count(), 0);
  await focus(list, 'Escape');
  await cleared(app);
  await app.row('P-03').click();
  await page.keyboard.press('Enter');
  await calls(page, 'a/P-03');
  await rejectChanges(app);
  await preview(app);
  await page.evaluate(() => apps.a.setData({...seed, files: seed.files.slice(0, 3)}));
  await preview(app);
  await page.evaluate(() => apps.a.setData({...seed, files: seed.files.slice(0, 2)}));
  assert(await detail.isHidden() && await list.isVisible());
  await focus(list);
  await cleared(app);
  await selected(app, 'P-02');
  await page.evaluate(() => apps.a.setData({nodes: [seed.nodes[0]], files: []}));
  await directory(app, 'album', 'album');
  await selected(app, null);
  await cleared(app);
  await page.evaluate(() => apps.a.setData({nodes: [], files: []}));
  await directory(app, null, null);
  for (const command of ['up', 'open']) assert(await app.tool(command).isDisabled());
  await page.evaluate(() => apps.a.setData(seed));
  await directory(app, 'album', 'album');
  await page.evaluate(() => {
    const root = document.querySelector('#a');
    apps.a.destroy();
    apps.a.destroy();
    if (root.outerHTML !== original) throw new Error('Host markup changed on destroy');
    apps.a = BevelBay.mountFiles(root, {data: seed, currentId: 'missing'});
  });
  await directory(app, 'album', 'album');
}

async function memory(app) {
  const {page, list} = app;
  await page.evaluate(() => {
    const many = structuredClone(seed);
    for (const folderId of ['summer', 'inbox']) {
      for (let i = 0; i < 25; i++) {
        const id = folderId + '-' + i;
        many.files.push({id, folderId, label:'Notes', description:id, text:'Note ' + i});
      }
    }
    apps.a.setData(many);
    many.files.length = 0;
  });
  await list.focus();
  const top = () => list.evaluate(el => el.scrollTop);
  const positions = {};
  for (const [id, moves] of [['summer', 2], ['inbox', 0]]) {
    if (id === 'inbox') await app.folder(id).click();
    await page.keyboard.press('End');
    for (let i = 0; i < moves; i++) await page.keyboard.press('ArrowUp');
    await selected(app, id + '-' + (24 - moves));
    positions[id] = await top();
    assert(positions[id] > 0);
    await rejectChanges(app);
  }
  for (const [id, expected] of [['summer', 'summer-22'], ['inbox', 'inbox-24']]) {
    await app.folder(id).click();
    await focus(list);
    await selected(app, expected);
    assert.equal(await top(), positions[id], id + ' lost its scroll position');
    await page.keyboard.press('Enter');
    await calls(page, 'a/' + expected);
    await focus(list, 'Escape');
    assert.equal(await top(), positions[id]);
  }
}

async function desktop(a) {
  const {page} = a;
  await hostControls(page);
  const originalA = await a.root.evaluate(el => el.outerHTML);
  await page.evaluate(() => {
    window.desk = BevelBay.createDesktop(document.querySelector('#desk'), {locale:'en'});
    desk.register({id:'files', title:'Archive', width:776, height:540, compactHeight:466,
      mount(root) {
        window.hostB = root;
        window.originalB = root.outerHTML;
        return mount(root, 'b', desk.locale);
      }});
    desk.register({id:'cover', title:'Notes', mount(el) { el.textContent = 'Other window'; }});
    desk.open('files');
  });
  const frame = page.locator('.rui-window[data-app=files]');
  const b = files(page, '.rui-window[data-app=files] .rui-content');
  await settle(page);
  assert.equal((await b.root.boundingBox()).width, 768);
  const ids = await page.locator('[id]').evaluateAll(nodes => nodes.map(n => n.id));
  assert.equal(new Set(ids).size, ids.length);
  await b.entry(0).click();
  await a.list.focus();
  assert.equal(await b.find('.rui-menu:visible').count(), 0);
  await b.list.focus();
  const before = await frame.boundingBox();
  await focus(b.list, 'Shift+ArrowRight');
  assert((await frame.boundingBox()).x > before.x, 'Desktop did not receive Shift+ArrowRight');
  await selected(b, 'P-01');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await selected(b, 'P-03');
  await b.tool('open').click();
  await calls(page, 'b/P-03');
  await preview(b);
  // An identically named command and Escape in the host cannot dismiss B's preview.
  await page.locator('#host-open').focus();
  await page.keyboard.press('Enter');
  await focus(page.locator('#host-open'), 'Escape');
  await calls(page, 'host/open');
  assert(await b.detail.isVisible());
  await b.back.focus();
  await page.evaluate(() => {
    const next = structuredClone(seed);
    const [third] = next.files.splice(2, 1);
    third.label = {en:'Revised.bmp', 'zh-CN':'修订.bmp'};
    third.description = {en:'P-03 · new print', 'zh-CN':'P-03 · 新版本'};
    next.files.unshift(third);
    apps.b.setData(next);
    third.label['zh-CN'] = 'Caller edit';
    third.description['zh-CN'] = 'Stale';
  });
  assert.match(await b.detail.innerText(), /Revised\.bmp[\s\S]*new print/);
  await page.evaluate(() => {
    desk.setLocale('zh-CN');
    document.querySelector('#desk').style.width = '350px';
  });
  await settle(page);
  assert.equal((await b.root.boundingBox()).width, 320);
  assert.equal(await b.root.getAttribute('data-compact'), 'true');
  assert.match(await b.detail.innerText(), /修订\.bmp[\s\S]*相册.*夏日[\s\S]*新版本/);
  await page.evaluate(() => desk.minimize('files'));
  assert(await b.root.isHidden());
  await page.evaluate(() => desk.restore('files'));
  await preview(b);
  await page.evaluate(() => desk.open('cover'));
  assert(await b.root.isHidden());
  await page.evaluate(() => desk.close('cover'));
  await preview(b);
  await focus(b.list, 'Escape');
  await cleared(b);
  await selected(b, 'P-03');
  await page.evaluate(() => desk.close('files'));
  assert(await b.root.isHidden());
  await page.evaluate(() => desk.open('files'));
  await focus(b.list);
  await geometry(b, 320);
  await selected(b, 'P-03');
  assert.equal(await b.list.locator('[role=option]').first().getAttribute('data-id'), 'P-03');
  assert.match(await b.row('P-03').innerText(), /修订\.bmp[\s\S]*新版本/);
  assert.match(await b.status.innerText(), /修订\.bmp/);
  assert(await b.list.evaluate(el => getComputedStyle(el).outlineStyle !== 'none'));
  await calls(page);
  await page.locator('#desk').evaluate(el => { el.style.width = '310px'; });
  await geometry(b, 280);
  await b.entry(2).click();
  await geometry(b, 280);
  await page.evaluate(() => desk.minimize('files'));
  await page.evaluate(() => desk.restore('files'));
  assert.equal(await b.find('.rui-menu:visible').count(), 0);
  await selected(b, 'P-03');
  await page.evaluate(() => {
    const old = apps.b;
    old.destroy();
    old.destroy();
    if (hostB.outerHTML !== originalB) throw new Error('Desktop host not restored');
    mount(hostB, 'b', desk.locale);
    old.destroy();
    old.setData({nodes:[], files:[]});
    old.onVisibility(false, 'close');
    apps.b.focus();
  });
  await focus(b.list);
  await selected(b, 'P-01');
  await page.keyboard.press('Enter');
  await calls(page, 'b/P-01');
  await preview(b, 0);
  assert.equal(await a.root.evaluate(el => el.outerHTML), originalA, 'Changes in B leaked into A');
  await selected(a, 'P-01');
  await page.evaluate(() => { apps.b.destroy(); desk.destroy(); });
}

async function geometry(app, expectedWidth) {
  await settle(app.page);
  const issues = await app.root.evaluate((root, width) => {
    const failures = [];
    const box = root.getBoundingClientRect();
    const visible = selector => [...root.querySelectorAll(selector)].filter(el => el.getClientRects().length);
    if (box.width !== width || root.dataset.compact !== String(width < 640)) {
      failures.push(['Width, compact', box.width, root.dataset.compact]);
    }
    if (document.documentElement.scrollWidth > innerWidth || root.scrollWidth > root.clientWidth + 1) {
      failures.push('Page overflow');
    }
    for (const el of visible('.bb-browser,.bb-detail,.bb-path,.bb-meta,.bb-content,h2,.rui-status-cell,' +
      '.rui-tree,.rui-tree-label,.rui-list,.rui-option,.rui-option-label,.rui-menu,button')) {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      // The status bar repeats the full name from the list. Its leading ID must survive ellipsis.
      const summary = el.matches('.rui-status-cell:last-child') && style.overflowX === 'hidden' &&
        style.textOverflow === 'ellipsis';
      if (summary && el.scrollWidth > el.clientWidth + 1) {
        const id = root.querySelector('[role=option][aria-selected=true]')?.dataset.id;
        if (!id || !el.firstChild?.textContent.startsWith(id)) failures.push(['Missing status ID', id]);
        else {
          const range = document.createRange();
          range.setStart(el.firstChild, 0);
          range.setEnd(el.firstChild, id.length);
          if (range.getBoundingClientRect().right > rect.right - parseFloat(style.fontSize)) {
            failures.push(['Status ID clipped', id]);
          }
        }
      }
      if (rect.left < box.left - 1 || rect.right > box.right + 1 || (!summary && el.scrollWidth > el.clientWidth + 1) ||
          (el.matches('.rui-option-label,.rui-tree-label,h2') && el.scrollHeight > el.clientHeight + 1) ||
          (el.matches('.rui-menu') && (rect.top < box.top - 1 || rect.bottom > box.bottom + 1))) {
        failures.push([el.className, rect.toJSON(), el.scrollWidth]);
      }
    }
    if (width <= 480 || matchMedia('(pointer:coarse)').matches) {
      for (const el of visible('button,.rui-option,.rui-tree-label,.rui-tree-toggle')) {
        const {width, height} = el.getBoundingClientRect();
        if (Math.min(width, height) < 44) failures.push(['Small target', el.className, el.textContent, width, height]);
      }
    }
    return failures;
  }, expectedWidth);
  assert.deepEqual(issues, [], 'Unexpected bounds at ' + expectedWidth + 'px');
}

async function resize(app) {
  const {page, tree, list, tool} = app;
  await app.row('P-03').click();
  await tree.focus();
  await page.keyboard.press('ArrowDown');
  for (const width of [1280, 768, 640, 639, 360, 320]) {
    await page.setViewportSize({width, height:width < 640 ? 568 : 800});
    await geometry(app, width);
    await focus(tree);
    await directory(app, 'summer', 'winter');
    await selected(app, 'P-03');
    assert.equal(await list.isVisible(), width >= 640);
    if (width >= 640) {
      const folders = await app.find('.bb-folders').boundingBox();
      const docs = await app.find('.bb-documents').boundingBox();
      assert(folders.width >= 184 && folders.width <= 280);
      assert.equal(docs.x - folders.x - folders.width, 6);
    }
  }
  assert.equal(await tool('folders').innerText(), 'Files');
  await focus(page.locator('#outside'), 'Tab');
  await focus(tree, 'Shift+Tab');
  await tool('folders').click();
  await focus(list);
  assert(await tree.isHidden());
  await selected(app, 'P-03');
  await focus(tool('folders'), 'Shift+Tab');
  await page.keyboard.press('Enter');
  await focus(tree);
  await directory(app, 'summer', 'summer');
  await tool('folders').click();
  await page.setViewportSize({width:640, height:800});
  await geometry(app, 640);
  await focus(list);
  await selected(app, 'P-03');
  assert.equal(await tool('folders').getAttribute('aria-pressed'), 'true');
  assert(await tree.isVisible() && await list.isVisible(), 'Compact navigation changed the wide panel preference');
  await focus(tree, 'Shift+Tab');
  await focus(list, 'Tab');
  // Narrow navigation is independent of the wide folders preference. A focused tree wins.
  for (const mode of ['shown', 'hidden', 'tree-focused']) {
    if (mode === 'hidden') await tool('folders').click();
    const shown = mode === 'shown';
    assert.equal(await tree.isVisible(), shown);
    assert.equal(await tool('folders').getAttribute('aria-pressed'), String(shown));
    await focus(list);
    await page.setViewportSize({width:320, height:568});
    await geometry(app, 320);
    await focus(list);
    assert(await tree.isHidden());
    await tool('folders').click();
    await focus(tree);
    assert(await list.isHidden());
    if (mode !== 'tree-focused') {
      await tool('folders').click();
      await focus(list);
    }
    await page.setViewportSize({width:640, height:800});
    await geometry(app, 640);
    const expected = mode !== 'hidden';
    assert.equal(await tree.isVisible(), expected, 'Wrong wide panel after ' + mode);
    assert.equal(await tool('folders').getAttribute('aria-pressed'), String(expected));
    assert(await list.isVisible());
    await selected(app, 'P-03');
    await focus(mode === 'tree-focused' ? tree : list);
    if (mode === 'tree-focused') await focus(list, 'Tab');
    else {
      await focus(expected ? tree : tool('folders'), 'Shift+Tab');
      await focus(list, 'Tab');
    }
  }
  if (engine === 'chromium') {
    await page.emulateMedia({forcedColors:'active'});
    assert(await page.evaluate(() => matchMedia('(forced-colors:active)').matches));
    await page.keyboard.press('ArrowUp');
    await selected(app, 'P-02');
    assert(await app.row('P-02').evaluate(el => getComputedStyle(el).outlineStyle !== 'none'));
    await focus(tree, 'Shift+Tab');
    await page.keyboard.press('ArrowDown');
    await directory(app, 'summer', 'winter');
    assert(await app.folder('winter').evaluate(el => getComputedStyle(el).outlineStyle !== 'none'));
    await page.keyboard.press('Enter');
    await focus(list);
    assert(await tool('open').isDisabled());
    await geometry(app, 640);
  }
}

async function touch(app) {
  const {page, tree, list, folder, entry, item, tool} = app;
  const width = page.viewportSize().width;
  await geometry(app, width);
  assert.equal(await tree.isVisible(), width >= 640);
  assert(await list.evaluate(el => {
    const box = el.getBoundingClientRect();
    return [...el.children].filter(n => {
      const row = n.getBoundingClientRect();
      return row.top >= box.top - 1 && row.bottom <= box.bottom + 1;
    }).length >= 3;
  }), 'Fewer than three ordinary rows visible initially');
  await app.row('P-03').tap();
  await selected(app, 'P-03');
  await entry(0).tap();
  await geometry(app, width);
  await item('open').tap();
  await calls(page, 'a/P-03');
  await preview(app);
  await geometry(app, width);
  await app.back.tap();
  await focus(list);
  await cleared(app);
  await selected(app, 'P-03');
  if (width < 640) await tool('folders').tap();
  await geometry(app, width);
  await folder('album', 'toggle').tap();
  await directory(app, 'summer', 'album');
  await folder('album', 'toggle').tap();
  await folder('winter').tap();
  await focus(list);
  await selected(app, null);
  assert(await tool('open').isDisabled());
  await page.evaluate(() => apps.a.onLocaleChange('zh-CN'));
  assert.match(await app.path.innerText(), /冬日/);
  if (width < 640) await tool('folders').tap();
  await folder('summer').tap();
  await selected(app, 'P-03');
  await geometry(app, width);
}

async function fullName(locator, expected) {
  assert.equal(await locator.textContent(), expected);
  assert(await locator.evaluate(el => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const box = el.getBoundingClientRect();
    const pane = el.closest('.rui-list, .bb-detail').getBoundingClientRect();
    const lines = [...range.getClientRects()];
    return lines.length > 0 && lines.every(line =>
      line.left >= box.left - 1 && line.right <= box.right + 1 &&
      line.top >= pane.top - 1 && line.bottom <= pane.bottom + 1);
  }), 'Clipped long name on ' + locator);
}

async function longNames(app) {
  const {page, folder, tool} = app;
  const width = page.viewportSize().width;
  for (const [locale, prefix] of [['en', 'A'.repeat(80)], ['zh-CN', '海风与帆船'.repeat(10)]]) {
    await page.evaluate(({prefix, locale}) => {
      const next = structuredClone(seed);
      for (let i = 1; i <= 6; i++) {
        next.nodes.push({id: 'd' + i, parentId: i === 1 ? 'album' : 'd' + (i - 1), label: 'Folder ' + i});
      }
      next.nodes[1].parentId = 'd6';
      next.nodes[1].label = prefix + '-folder';
      next.files[1].label = prefix + '-01.bmp';
      next.files[2].label = prefix + '-02.bmp';
      apps.a.setData(next);
      apps.a.onLocaleChange(locale);
    }, {prefix, locale});
    await tool('folders').tap();
    await directory(app, 'summer', 'summer');
    await geometry(app, width);
    await folder('summer').tap();
    await geometry(app, width);
    await app.entry(1).tap();
    await app.item('path').tap();
    const path = await app.detail.innerText();
    for (const name of ['Folder 1', 'Folder 6', prefix + '-folder']) assert(path.includes(name));
    await app.back.tap();
    await cleared(app);
    await app.row('P-02').tap();
    await fullName(app.row('P-02').locator('.rui-option-label'), prefix + '-01.bmp');
    await app.row('P-03').tap();
    await selected(app, 'P-03');
    await geometry(app, width);
    await fullName(app.row('P-03').locator('.rui-option-label'), prefix + '-02.bmp');
    await tool('open').tap();
    await calls(page, 'a/P-03');
    await preview(app);
    await fullName(app.find('.bb-detail-head h2'), prefix + '-02.bmp');
    await geometry(app, width);
    await app.back.tap();
    await focus(app.list);
    await cleared(app);
    await selected(app, 'P-03');
  }
}

async function run(browser, check, width = 1280, touch = false) {
  const page = await browser.newPage(viewport(width, width <= 360 ? 568 : 800, touch));
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => errors.push(request.url()));
  const tag = [engine, browser.version(), 'files', check.name, width, touch ? 'touch' : 'keyboard'];
  try {
    const app = await fixture(page, check === desktop);
    await check(app);
    await calls(page);
    assert.deepEqual(errors, []);
    console.log('PASS', ...tag);
  } catch (error) {
    console.error('FAIL', ...tag, errors, error);
    process.exitCode = 1;
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    for (const check of [commands, navigation, replacement, memory, desktop, resize]) await run(browser, check);
    for (const width of [320, 360, 768]) await run(browser, touch, width, true);
    await run(browser, longNames, 320, true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
