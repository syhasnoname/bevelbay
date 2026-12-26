// node tests/commands.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { engine, launch, viewport } = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'), 'assets');

function panel(id, kind, zh = false, many = false) {
  const [file, view, open, prev, next] = zh
    ? ['文件', '查看', '打开', '上一张', '下一张']
    : ['File', 'View', 'Open', 'Previous', 'Next'];
  const extra = many ? Array.from({ length: 12 }, (_, i) =>
    `<button type="button" data-command="x${i}">${view} ${i}</button>`).join('') : '';
  const menu = `<div class="rui-menubar" aria-label="${zh ? '主菜单' : 'Main'}">
    <div class="rui-menu-group">
      <button type="button">${file}</button>
      <div class="rui-menu" hidden>
        <button type="button" data-command="open">${open}</button>
        <button type="button" data-command="prev" aria-disabled="true">${prev}</button>
      </div>
    </div>
    <div class="rui-menu-group">
      <button type="button" tabindex="-1">${view}</button>
      <div class="rui-menu" id="views-${id}" style="padding-block: 4px" hidden>
        <button type="button" data-command="next">${next}</button>${extra}
      </div>
    </div>
  </div>`;
  const tools = `<div class="rui-toolbar" aria-label="${zh ? '照片工具' : 'Photo tools'}">
    <button type="button" class="rui-btn" data-command="prev" disabled>${prev}</button>
    <button type="button" class="rui-btn" data-command="open">${open}</button>
    <button type="button" class="rui-btn" data-command="hidden" hidden>Hidden</button>
    <button type="button" class="rui-btn" data-command="next" tabindex="-1">${next}</button>
  </div>`;
  return `<section id="${id}" class="rui98" lang="${zh ? 'zh-CN' : 'en'}">
    ${kind === 'toolbar' ? '' : menu}${kind === 'menubar' ? '' : tools}
    ${kind === 'combined' ? '<div class="photos" aria-label="Photos"></div>' : ''}
    <input aria-label="Notes" id="notes-${id}">
  </section>`;
}

const plain = page => page.locator('.rui-action-row, .rui-action-row *, aside *').evaluateAll(nodes =>
  nodes.map(el => {
    const s = getComputedStyle(el);
    return [el.outerHTML, s.display, s.background, s.font, s.boxShadow, s.padding, s.border, s.gap];
  }));

async function setup(page, kind, body = panel('a', kind)) {
  await page.setContent(`<!doctype html><html lang="en">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body { margin: 0 } input { display: block; margin-left: auto }</style>
    <div class="rui98"><div class="rui-action-row">
      <button class="rui-btn" id="one" type="button">One</button>
      <button class="rui-btn" id="two" type="button" data-command="open">Two</button>
    </div></div>${body}
    <aside><div class="rui-toolbar"><button>Host</button></div>
      <div class="rui-menubar"><div class="rui-menu-group"><button>Host</button></div></div></aside></html>`);
  const css = name => page.addStyleTag({path: join(assets, 'themes/teal98', name + '.css')});
  const js = name => page.addScriptTag({path: join(assets, 'components', name + '.js')});
  await css('theme');
  if (kind === 'combined') {
    await css('tools');
    await css('collections');
    await js('list');
  }
  const before = await plain(page);
  for (const name of kind === 'combined' ? ['toolbar', 'menubar'] : [kind]) {
    await css(name);
    await js(name);
  }
  await page.evaluate(() => {
    window.calls = [];
    window.controls = {};
    window.attributes = section => [...section.querySelectorAll('*')].map(node =>
      [node.tagName, ...node.getAttributeNames().sort().map(name => [name, node.getAttribute(name)])]);
    window.original = Object.fromEntries([...document.querySelectorAll('section')].map(s => [s.id, attributes(s)]));
    window.mount = section => {
      const { id } = section;
      const list = section.querySelector('.photos');
      const api = controls[id] = {};
      const record = (name, command) => {
        calls.push([id, name, command, api.photos?.selectedId ?? null]);
        section.querySelector('input').focus();
      };
      if (list) {
        api.photos = BevelBay.createList(list, {
          items: ['P-02', 'P-03'].map(id => ({id, label: 'Summer'})), selectedId: id === 'a' ? 'P-03' : 'P-02'
        });
        list.onkeydown = event => {
          if (event.key === 'Enter' && !event.isComposing && !event.defaultPrevented) record('list', 'open');
        };
      }
      for (const [name, create] of [['menubar', BevelBay.createMenuBar], ['toolbar', BevelBay.createToolbar]]) {
        const root = section.querySelector('.rui-' + name);
        if (!root) continue;
        const onCommand = (command, button) => {
          if (button !== root.querySelector('[data-command="' + command + '"]')) {
            throw new Error('Incorrect command button for ' + command);
          }
          if (name === 'menubar' && (root.querySelector('.rui-menu:not([hidden])') ||
              button.closest('.rui-menu-group').firstElementChild !== document.activeElement)) {
            throw new Error('Menu must close and focus its trigger before dispatch');
          }
          record(name, command);
        };
        api[name] = create(root, {onCommand});
        if (api[name] !== create(root, {onCommand})) throw new Error('Duplicate mount on ' + id);
      }
    };
    document.querySelectorAll('section').forEach(mount);
  });
  assert.deepEqual(await plain(page), before, 'Ordinary actions or unthemed host changed');
}

const settle = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
async function focused(page, selector, key) {
  if (key) await page.keyboard.press(key);
  const actual = await page.evaluate(s => document.activeElement.matches(s) ? null : document.activeElement.outerHTML, selector);
  assert.equal(actual, null, `Expected focus on ${selector} after ${key || 'focus change'}, got ${actual?.slice(0, 180)}`);
}
async function calls(page, ...expected) {
  await settle(page);
  assert.deepEqual(await page.evaluate(() => calls.splice(0)), expected);
}

// Input methods and actions already handled by the host must retain focus and ownership.
async function hostKeys(page) {
  assert.deepEqual(await page.evaluate(() => {
    const target = document.activeElement;
    const results = [];
    for (const [key, mode] of [['ArrowRight', 'ime'], ['ArrowDown', 'ime'], ['Enter', 'ime'], ['ArrowRight', 'handled']]) {
      const event = new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, isComposing: mode === 'ime'});
      if (mode === 'handled') event.preventDefault();
      target.dispatchEvent(event);
      if (document.activeElement !== target || event.defaultPrevented !== (mode === 'handled')) results.push([mode, key]);
    }
    return results;
  }), []);
  await calls(page);
}

const file = '#a .rui-menu-group:first-child > button';
const view = '#a .rui-menu-group:last-child > button';
const item = (id, section = 'a') => `#${section} .rui-menu [data-command="${id}"]`;
const tool = (id, section = 'a') => `#${section} .rui-toolbar [data-command="${id}"]`;

async function closed(page) {
  await settle(page);
  assert.equal(await page.locator('.rui-menu:visible, .rui-menubar [aria-expanded=true]').count(), 0);
}

async function menubar(page) {
  await setup(page, 'menubar');
  const bar = page.getByRole('menubar', {name: 'Main'});
  assert.equal(await bar.getByRole('menuitem').count(), 2);
  assert.equal(await bar.locator('.rui-menu-group[role=presentation]').count(), 2);
  await page.evaluate(() => controls.a.menubar.focus());
  await focused(page, file);
  await hostKeys(page);
  await focused(page, view, 'ArrowRight');
  await focused(page, file, 'ArrowLeft');
  await focused(page, item('open'), 'ArrowDown');
  assert.equal(await bar.getByRole('menu').getByRole('menuitem').count(), 2);
  assert.equal(await page.locator(file).getAttribute('aria-expanded'), 'true');
  const anchor = await page.locator(file).boundingBox();
  const popup = await bar.getByRole('menu').boundingBox();
  assert(Math.abs(popup.x - anchor.x) <= 1 && Math.abs(popup.y - anchor.y - anchor.height) <= 1);
  await focused(page, item('next'), 'ArrowRight');
  assert(await page.locator(item('open')).isHidden());
  await focused(page, item('open'), 'ArrowLeft');
  await hostKeys(page);
  await focused(page, item('prev'), 'ArrowDown');
  // Use the physical pointer, since role-based click refuses aria-disabled.
  const box = await page.locator(item('prev')).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await focused(page, item('prev'), 'Enter');
  await focused(page, item('prev'), 'Space');
  await calls(page);
  await focused(page, item('open'), 'ArrowUp');
  await focused(page, file, 'Escape');
  await closed(page);
  await focused(page, item('open'), 'Space');
  await focused(page, '#notes-a', 'Tab');
  await closed(page);
  await focused(page, file, 'Shift+Tab');
  await focused(page, item('open'), 'Enter');
  await focused(page, '#two', 'Shift+Tab');
  await closed(page);
  await page.locator(file).click();
  await page.locator('#notes-a').click();
  await closed(page);
  await focused(page, '#notes-a');
  await page.locator(view).click();
  await page.locator('#two').focus();
  await closed(page);
  await focused(page, '#two');
  await page.locator(file).click();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await closed(page);
  await page.locator(file).click();
  await page.evaluate(() => controls.a.menubar.close());
  await closed(page);
  assert(!await page.locator(file).evaluate(el => el === document.activeElement), 'close() stole focus');
  await page.locator('#notes-a').focus();
  await page.evaluate(() => controls.a.menubar.close());
  await focused(page, '#notes-a');
  await calls(page);
  await page.locator(item('prev')).evaluate(button => {
    button.removeAttribute('aria-disabled');
    button.textContent = '上一张';
    controls.a.menubar.refresh();
  });
  await page.locator(file).click();
  await bar.getByRole('menuitem', {name: '上一张'}).click();
  await calls(page, ['a', 'menubar', 'prev', null]);
  await focused(page, '#notes-a');
}

async function toolbar(page) {
  await setup(page, 'toolbar', panel('a', 'toolbar') + '<p><span id="caption">Photo notes</span></p>');
  const bar = page.getByRole('toolbar', {name: 'Photo tools'});
  assert.equal(await bar.getByRole('button').count(), 3);
  await page.evaluate(() => controls.a.toolbar.focus());
  await focused(page, tool('open'));
  await hostKeys(page);
  for (const [key, id] of [['ArrowRight', 'next'], ['ArrowRight', 'open'], ['ArrowLeft', 'next'],
                           ['Home', 'open'], ['End', 'next']]) {
    await focused(page, tool(id), key);
  }
  await focused(page, '#notes-a', 'Tab');
  await focused(page, tool('next'), 'Shift+Tab');
  await focused(page, '#two', 'Shift+Tab');
  await focused(page, tool('next'), 'Tab');
  await focused(page, '#notes-a', 'Space');
  await calls(page, ['a', 'toolbar', 'next', null]);
  await page.locator(tool('prev')).evaluate(el => el.click());
  await calls(page);
  await page.evaluate(() => controls.a.toolbar.focus());
  await page.locator(tool('next')).evaluate(el => {
    el.disabled = true;
    controls.a.toolbar.refresh();
  });
  await focused(page, tool('open'));
  await bar.evaluate(el => {
    el.insertAdjacentHTML('beforeend', '<button type="button" class="rui-btn" data-command="extra">More</button>');
    controls.a.toolbar.refresh();
  });
  await focused(page, tool('extra'), 'ArrowRight');
  await page.locator(tool('extra')).evaluate(el => {
    el.remove();
    controls.a.toolbar.refresh();
    if (el.hasAttribute('tabindex')) throw new Error('Stale Tab stop on a removed button');
  });
  await focused(page, tool('open'));
  await page.locator(tool('open')).evaluate(el => {
    el.hidden = true;
    controls.a.toolbar.refresh();
  });
  assert.equal(await bar.locator('[tabindex="0"]').count(), 0);
  await page.locator('#two').focus();
  await focused(page, '#notes-a', 'Tab');
  await page.locator(tool('prev')).evaluate(el => {
    el.disabled = false;
    el.textContent = '上一张';
    controls.a.toolbar.refresh();
  });
  await focused(page, '#notes-a');
  await focused(page, tool('prev'), 'Shift+Tab');
  await bar.getByRole('button', {name: '上一张'}).click();
  await calls(page, ['a', 'toolbar', 'prev', null]);

  // Clicking plain text leaves focus on body, just like disabling a focused button.
  // Refresh must update the Tab stop without reclaiming focus after the user left.
  const next = page.locator(tool('next'));
  for (const [outside, expected, change] of [
    ['#notes-a', '#notes-a', 'disable'], ['#caption', 'body', 'disable'], ['#caption', 'body', 'remove']
  ]) {
    await next.evaluate(el => {
      el.disabled = false;
      controls.a.toolbar.refresh();
    });
    await next.focus();
    await focused(page, tool('next'));
    await page.locator(outside).click();
    await focused(page, expected);
    await next.evaluate((el, action) => {
      if (action === 'remove') el.remove();
      else el.disabled = true;
      controls.a.toolbar.refresh();
    }, change);
    await settle(page);
    await focused(page, expected);
    assert.equal(await page.locator(tool('prev')).evaluate(el => el.tabIndex), 0);
  }
  await calls(page);
}

async function combined(page) {
  await setup(page, 'combined', panel('a', 'combined') + panel('b', 'combined', true));
  assert(await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
    return new Set(ids).size === ids.length && [...document.querySelectorAll('.rui-menu')].every(menu => {
      const button = menu.previousElementSibling;
      return menu.id && button.id && menu.getAttribute('aria-labelledby') === button.id &&
        button.getAttribute('aria-controls') === menu.id && button.getAttribute('aria-haspopup') === 'menu' &&
        button.getAttribute('aria-expanded') === 'false' && menu.hidden;
    });
  }), 'Each popup must have its own ID and trigger');
  for (const selector of ['#one', '#two', file, tool('open'), '#a .photos']) {
    await focused(page, selector, 'Tab');
    assert(await page.locator(selector).evaluate(el =>
      el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'), 'No focus ring on ' + selector);
  }
  await focused(page, '#notes-a', 'Enter');
  await calls(page, ['a', 'list', 'open', 'P-03']);
  await page.evaluate(() => controls.a.toolbar.focus());
  await focused(page, '#notes-a', 'Enter');
  await calls(page, ['a', 'toolbar', 'open', 'P-03']);
  await page.evaluate(() => controls.a.menubar.focus());
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await focused(page, item('open'));
  await focused(page, '#notes-a', 'Space');
  await calls(page, ['a', 'menubar', 'open', 'P-03']);
  await focused(page, '#notes-a');

  // Tear down one instance while its popup is open. Reuse the same nodes on remount.
  const second = page.getByRole('menuitem', {name: '文件'});
  await page.getByRole('menuitem', {name: '查看'}).click();
  await page.locator(file).click();
  await second.click();
  assert(await page.locator(item('open')).isHidden());
  assert(await page.locator(item('open', 'b')).isVisible());
  const {expected, actual} = await page.evaluate(() => {
    for (const api of Object.values(controls.b)) {
      api.destroy();
      api.destroy();
    }
    const b = document.querySelector('#b');
    return {expected: original.b, actual: attributes(b)};
  });
  await page.locator(tool('open', 'b')).click();
  await page.locator('#b .rui-menu-group:first-child > button').click();
  await closed(page);
  await calls(page);
  await page.locator(tool('open')).click();
  await calls(page, ['a', 'toolbar', 'open', 'P-03']);
  await page.evaluate(() => mount(document.querySelector('#b')));
  await second.click();
  await page.locator(item('open', 'b')).click();
  await calls(page, ['b', 'menubar', 'open', 'P-02']);
  await page.locator(tool('open', 'b')).click();
  await calls(page, ['b', 'toolbar', 'open', 'P-02']);
  await focused(page, '#notes-b');
  assert.deepEqual(actual, expected, 'Host attributes changed on teardown');
}

// Only this integration check adds a desktop. Both bars already run independently above.
async function desktop(page) {
  await setup(page, 'combined');
  await page.addStyleTag({path: join(assets, 'components/desktop.css')});
  await page.addScriptTag({path: join(assets, 'themes/teal98/icons.js')});
  await page.addScriptTag({path: join(assets, 'components/desktop.js')});
  await page.evaluate(() => {
    const root = document.body.appendChild(document.createElement('main'));
    root.className = 'rui98';
    root.style.height = '520px';
    const desk = BevelBay.createDesktop(root);
    desk.register({id: 'photos', title: 'Photos', mount(content) {
      content.append(document.querySelector('#a'));
      return {
        focus: () => controls.a.menubar.focus(),
        onVisibility: visible => { if (!visible) controls.a.menubar.close(); }
      };
    }});
    desk.open('photos');
    window.desk = desk;
  });
  const frame = page.locator('.rui-window');
  for (const [key, selector] of [['ArrowDown', item('open')], ['Tab', tool('open')]]) {
    await focused(page, selector, key);
    const before = await frame.boundingBox();
    await focused(page, selector, 'Shift+ArrowRight');
    assert((await frame.boundingBox()).x > before.x, 'Desktop did not receive Shift+ArrowRight');
  }
  await page.locator(file).click();
  await page.evaluate(() => desk.minimize('photos'));
  await closed(page);
  await page.evaluate(() => desk.restore('photos'));
  await focused(page, file);
  await focused(page, item('open'), 'Enter');
  await focused(page, '#notes-a', 'Enter');
  await calls(page, ['a', 'menubar', 'open', 'P-03']);
}

async function bounds(page, selected) {
  await settle(page);
  const issues = await page.evaluate(selector => {
    const failures = [];
    const root = document.querySelector('#a');
    const host = root.getBoundingClientRect();
    if (host.width !== 320 || document.documentElement.scrollWidth > innerWidth) failures.push('Page overflow');
    for (const node of root.querySelectorAll('.rui-menu, button')) {
      if (!node.getClientRects().length) continue;
      const rect = node.getBoundingClientRect();
      if (rect.left < host.left - 1 || rect.right > host.right + 1 || node.scrollWidth > node.clientWidth + 1 ||
          (node.tagName === 'BUTTON' && (Math.min(rect.width, rect.height) < 44 ||
            node.scrollHeight > node.clientHeight + 1)) ||
          (node.matches('.rui-menu') && (rect.top < -1 || rect.bottom > innerHeight + 1))) {
        failures.push([node.className, node.dataset.command, rect.toJSON(), node.scrollWidth]);
      }
    }
    if (selector) {
      const button = document.querySelector(selector);
      const row = button.getBoundingClientRect();
      const menu = button.parentElement.getBoundingClientRect();
      if (row.top < menu.top - 1 || row.bottom > menu.bottom + 1 ||
          !button.contains(document.elementFromPoint(row.left + row.width / 2, row.top + row.height / 2))) {
        failures.push(['Unreachable item', selector, row.toJSON(), menu.toJSON()]);
      }
    }
    return failures;
  }, selected);
  assert.deepEqual(issues, [], 'Narrow commands must fit, remain reachable and have 44px targets');
}

async function edges(page) {
  await setup(page, 'combined', panel('a', 'combined', false, true));
  // A narrow embedded tool at the lower right, with less height than one long menu.
  await page.addStyleTag({content: `
    #a { width: 320px; position: fixed; bottom: 0; right: 0 }
    #a .rui-menubar { justify-content: flex-end }
  `});
  await bounds(page);
  await page.locator(view).focus();
  await focused(page, item('next'), 'ArrowDown');
  await bounds(page, item('next'));
  for (let i = 0; i < 12; i++) await focused(page, item('x' + i), 'ArrowDown');
  await page.setViewportSize({width: 320, height: 360});
  await bounds(page, item('x11'));
  await focused(page, '#two', 'Shift+Tab');
  await closed(page);
  await focused(page, view, 'Tab');
  await focused(page, item('next'), 'Enter');
  await focused(page, view, 'Escape');
  await closed(page);
  if (engine === 'chromium') {
    await page.emulateMedia({forcedColors: 'active'});
    assert(await page.evaluate(() => matchMedia('(forced-colors: active)').matches));
    for (const [selector, key] of [[item('next'), 'Enter'], [view, 'Escape'], [tool('open'), 'Tab']]) {
      await focused(page, selector, key);
      assert(await page.locator(selector).evaluate(el =>
        el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'));
    }
  }
  await calls(page);
}

async function touch(page) {
  await setup(page, 'combined');
  for (const zh of [false, true]) {
    await page.evaluate(zh => {
      const section = document.querySelector('#a');
      section.lang = zh ? 'zh-CN' : 'en';
      const words = zh ? ['文件', '查看', '上一张', '打开', '下一张'] : ['File', 'View', 'Previous', 'Open', 'Next'];
      const [file, view, prev, open, next] = words;
      const labels = {prev, open, next};
      section.querySelectorAll('.rui-menu-group > button').forEach((el, i) => { el.textContent = i ? view : file; });
      for (const el of section.querySelectorAll('button[data-command]:not([hidden])')) {
        el.textContent = labels[el.dataset.command];
        if (el.dataset.command === 'open') el.append(zh ? '相同标题的照片'.repeat(5) : 'A'.repeat(80));
      }
      controls.a.toolbar.refresh();
      controls.a.menubar.refresh();
    }, zh);
    await bounds(page);
    await page.locator(file).tap();
    await bounds(page, item('open'));
    await page.locator(item('open')).tap();
    await calls(page, ['a', 'menubar', 'open', 'P-03']);
    await closed(page);
    await page.locator(tool('open')).tap();
    await calls(page, ['a', 'toolbar', 'open', 'P-03']);
  }
}

async function run(browser, check, width = 1280, touch = false) {
  const page = await browser.newPage(viewport(width, width === 320 ? 568 : 800, touch));
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => errors.push(r.url()));
  const label = [engine, browser.version(), check.name, width, touch ? 'touch' : 'keyboard'];
  try {
    await check(page);
    assert.deepEqual(errors, []);
    console.log('PASS', ...label);
  } catch (error) {
    console.error('FAIL', ...label, errors, error);
    process.exitCode = 1;
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    await run(browser, toolbar);
    await run(browser, menubar);
    await run(browser, combined);
    await run(browser, desktop);
    await run(browser, edges);
    await run(browser, touch, 320, true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
