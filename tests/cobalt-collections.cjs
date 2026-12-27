// node tests/cobalt-collections.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {launch, engine, viewport} = require('./browser.cjs');
const assets = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'), 'assets');
const url = path => pathToFileURL(join(assets, path)).href;
const sheets = ['themes/cobaltxp/theme.css', 'themes/cobaltxp/collections.css', 'examples/print-queue.css'];
const scripts = ['locales/language.js', 'components/list.js', 'components/confirm.js', 'examples/print-queue.js'];
const all = Array.from({length:8}, (_, i) => String(101 + i));

async function run(browser, options, name, test) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', r => errors.push(r.url()));
  page.on('request', r => {
    if (!r.url().startsWith('file:')) errors.push(r.url());
  });
  page.on('dialog', async dialog => { errors.push(dialog.type()); await dialog.dismiss(); });
  try {
    await test(page);
    assert.deepEqual(errors, []);
    console.log('PASS', engine, name);
  } finally { await page.close(); }
}

async function layout(page, touch) {
  assert.deepEqual(await page.evaluate(coarse => {
    const nodes = document.querySelectorAll('html, main, header, footer, .rui-list, .rui-option, dialog[open], button');
    return [...nodes].filter(n => n.getClientRects().length && (n.scrollWidth > n.clientWidth + 1 ||
      (coarse && n.matches('button,.rui-option') && Math.min(n.offsetWidth, n.offsetHeight) < 44)))
      .map(n => n.id || n.className || n.tagName);
  }, touch), []);
}

async function queue(page, lang, touch, embedded = false) {
  const key = k => page.keyboard.press(k);
  const list = page.locator('#list');
  const dialog = page.locator('#confirm');
  const remove = page.locator('#remove');
  const reset = page.locator('#reset');
  const cancel = dialog.locator('[value=cancel]');
  const confirm = dialog.locator('[value=confirm]');
  const selected = list.getByRole('option', {selected:true});
  const ids = () => list.getByRole('option').evaluateAll(rows => rows.map(n => n.dataset.id));
  const focus = locator => locator.evaluate(n => n === document.activeElement);
  const activate = button => touch ? button.tap() : button.press('Enter');
  async function active(id) {
    assert.equal(await selected.getAttribute('data-id'), id);
    assert.equal(await selected.getAttribute('id'), await list.getAttribute('aria-activedescendant'));
    assert((await selected.locator('.rui-option-description').innerText()).includes(id));
    assert((await page.locator('#selection').innerText()).includes(id));
    assert(await selected.evaluate(n => {
      const row = n.getBoundingClientRect(), box = n.parentNode.getBoundingClientRect();
      return row.top >= box.top - 1 && row.bottom <= box.bottom + 1;
    }), 'Active option clipped: ' + id);
  }
  async function opened(id) {
    await dialog.waitFor();
    assert(await focus(cancel));
    assert(await dialog.evaluate(d => d.matches(':modal')));
    assert((await dialog.innerText()).includes(id));
    assert.equal(await dialog.locator('#target').innerText(), await selected.locator('.rui-option-label').innerText());
  }
  async function closed(id) {
    await dialog.waitFor({state:'hidden'});
    await page.waitForFunction(expected => document.activeElement.id === expected, id);
  }
  async function accept(id, remaining) {
    if (touch) await confirm.tap();
    else {
      await key('Shift+Tab');
      assert(await focus(confirm));
      await page.keyboard.down('Enter');
    }
    await list.locator('[data-id="' + id + '"]').waitFor({state:'detached'});
    await closed(remaining.length ? 'list' : 'reset');
    if (!touch) {
      await page.keyboard.down('Enter'); // same physical press after focus moved
      await page.keyboard.up('Enter');
    }
    assert.deepEqual(await ids(), remaining);
    assert(!await dialog.isVisible());
    assert((await page.locator('#count').innerText()).includes(String(remaining.length)));
  }

  await page.goto(url('examples/print-queue.html') + '?lang=' + lang);
  if (embedded) await page.addStyleTag({content:'#print-queue {width:320px}'});
  assert.deepEqual(await page.evaluate(() => [...document.styleSheets].map(s => s.href).filter(Boolean)), sheets.map(url));
  assert.deepEqual(await page.evaluate(() => [...document.scripts].map(s => s.src)), scripts.map(url));
  assert.equal(await page.locator('html').getAttribute('lang'), lang);
  assert.deepEqual(await ids(), all);
  assert(await reset.isDisabled());
  assert.equal(await list.getAttribute('role'), 'listbox');
  const names = await list.locator('.rui-option-label').allTextContents();
  assert(names[0] && names[0] === names[1]);
  await layout(page, touch);
  if (touch) await list.locator('[data-id="102"]').tap();
  else {
    await key('Tab');
    assert(await focus(page.locator('#language')));
    await key('Tab');
    assert(await focus(list));
    await key('End');
    await active('108');
    assert(await list.evaluate(n => n.scrollTop > 0));
    await key('Home');
    await active('101');
    await key('ArrowDown');
  }
  await active('102');
  await activate(page.locator('#language'));
  assert.equal(await page.locator('html').getAttribute('lang'), lang === 'en' ? 'zh-CN' : 'en');
  await active('102');
  assert.notEqual(await selected.locator('.rui-option-label').innerText(), names[1]);
  await activate(page.locator('#language'));
  if (!touch) {
    await key('Tab');
    assert(await focus(list));
    // An IME can report 229 alone. Leave navigation and the next removal target untouched.
    for (const name of ['ArrowUp', 'ArrowDown', 'Home', 'End']) {
      const result = await list.evaluate((n, key) => {
        const event = new KeyboardEvent('keydown', {key, keyCode:229, bubbles:true, cancelable:true});
        const top = n.scrollTop;
        let bubbled = false;
        document.addEventListener('keydown', e => { bubbled = e === event; }, {once:true});
        n.dispatchEvent(event);
        return [event.keyCode, event.isComposing, event.defaultPrevented, bubbled,
          n === document.activeElement, n.scrollTop === top, n.querySelector('[aria-selected=true]').dataset.id];
      }, name);
      assert.deepEqual(result, [229, false, false, true, true, true, '102'], 'IME navigation: ' + name);
    }
    await active('102');
    await list.evaluate(n => {
      for (const init of [{repeat:true}, {isComposing:true}, {ctrlKey:true}, {keyCode:229}]) {
        n.dispatchEvent(new KeyboardEvent('keydown', {key:'Delete', bubbles:true, ...init}));
      }
    });
    assert(!await dialog.isVisible());
    await page.keyboard.down('Delete');
    await page.keyboard.down('Delete');
    await page.keyboard.up('Delete');
    await opened('102');
    await key('Escape');
    await closed('list');
    await active('102');
    await key('Tab');
    assert(await focus(remove));
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
  } else await remove.tap();
  await opened('102');
  await layout(page, touch);
  await activate(cancel);
  await closed('remove');
  assert.deepEqual(await ids(), all);
  if (embedded) {
    // Reopen before the previous close event, then cancel with Enter on the default button.
    await page.evaluate(() => {
      const button = document.querySelector('#remove');
      button.click();
      document.querySelector('dialog').close('cancel');
      button.click();
    });
    await opened('102');
    await key('Enter');
    await closed('remove');
    assert.deepEqual(await ids(), all);
  }
  if (touch) await remove.tap();
  else { await key('Shift+Tab'); await key('Delete'); }
  await opened('102');
  const remaining = all.filter(id => id !== '102');
  await accept('102', remaining);
  await active('103');
  assert(await reset.isEnabled());
  if (embedded) {
    await page.reload();
    assert.deepEqual(await ids(), all);
    await active('101');
    assert(await reset.isDisabled());
    return;
  }
  if (!embedded && lang === 'en') {
    while (remaining.length) {
      const id = await selected.getAttribute('data-id');
      if (touch) await remove.tap();
      else await key('Delete');
      await opened(id);
      remaining.splice(remaining.indexOf(id), 1);
      await accept(id, remaining);
    }
    assert(await list.getByRole('status').isVisible());
    assert.equal(await list.getAttribute('aria-activedescendant'), null);
    assert(await remove.isDisabled());
    assert(await focus(reset));
  }
  await activate(reset);
  assert.deepEqual(await ids(), all);
  await active('101');
  assert(await focus(list) && await reset.isDisabled());

  if (!touch) {
    await key('ArrowDown');
    await key('Delete');
    await opened('102');
    // Model a fast Shift+Tab deterministically, before the queued close handler runs.
    await page.evaluate(() => document.addEventListener('close', () => {
      document.getElementById('language').focus();
    }, {capture:true, once:true}));
    await key('Shift+Tab');
    assert(await focus(confirm));
    await key('Enter');
    await list.locator('[data-id="102"]').waitFor({state:'detached'});
    assert.deepEqual(await ids(), all.filter(id => id !== '102'));
    await active('103');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'language', 'Queue stole focus after confirmation');
    await key('Space');
    assert.equal(await page.locator('html').getAttribute('lang'), lang === 'en' ? 'zh-CN' : 'en');
    await active('103');
  }
}

// Load each component independently. Compare a plain host and a Teal98 sibling in both link orders.
async function isolated(page, component, forced = false) {
  const markup = component === 'list'
    ? '<div id="box" aria-label="Items"></div>'
    : `<button id="open">Open</button><button id="next">Next</button>
       <dialog class="rui-confirm" aria-labelledby="title">
         <h2 class="rui-confirm-title" id="title">Remove item?</h2>
         <div class="rui-confirm-body"><div>${'LongFileName'.repeat(46)}</div></div>
         <form class="rui-confirm-actions" method="dialog">
           <button class="rui-btn" value="confirm">Remove</button>
           <button class="rui-btn rui-primary" value="cancel" autofocus>Cancel</button>
         </form>
       </dialog>`;
  await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
    <aside><label>Host</label><div class="rui-list">Plain</div></aside>
    <aside class="rui98"><div class="rui-list"><div class="rui-option" aria-selected="true">Teal</div></div></aside>
    <div class="rui-theme-cobaltxp">${markup}</div>`);
  const add = file => page.addStyleTag({path:join(assets, file)});
  for (const file of sheets.slice(0, 2)) await add(file.replace('cobaltxp', 'teal98'));
  const snap = () => page.locator('aside *').evaluateAll(nodes => nodes.map(n => {
    const {x,y,width,height} = n.getBoundingClientRect();
    const c = getComputedStyle(n);
    return [x,y,width,height,c.font,c.padding,c.border,c.color,c.background,c.boxShadow];
  }));
  const before = await snap();
  for (const file of sheets.slice(0, 2)) await add(file);
  assert.deepEqual(await snap(), before);
  await page.evaluate(() => document.head.append(...[...document.querySelectorAll('style')].slice(0, 2)));
  assert.deepEqual(await snap(), before);
  await page.addScriptTag({path:join(assets, 'components', component + '.js')});
  if (component === 'list') {
    await page.evaluate(() => {
      window.list = BevelBay.createList(document.querySelector('#box'), {
        items: [{id:'a',label:'First',description:'Full address'}, {id:'b',label:'Title'.repeat(40)}],
        emptyText:'No matches'
      });
    });
    const row = page.locator('#box [aria-selected=true]');
    const paint = () => row.evaluate(n => {
      const c = getComputedStyle(n);
      return [c.backgroundColor, c.outlineStyle, c.color === getComputedStyle(n.lastChild).color];
    });
    const inactive = await paint();
    if (forced) assert.equal(inactive[1], 'solid');
    else assert.deepEqual(inactive, ['rgb(224, 230, 239)', 'none', true]);
    await page.keyboard.press('Tab');
    const focused = await paint();
    assert.equal(focused[1], 'dotted');
    assert.notEqual(focused[0], inactive[0]);
    if (!forced) assert.deepEqual(focused, ['rgb(49, 106, 197)', 'dotted', true]);
    await layout(page, false);
    await page.evaluate(() => list.setItems([]));
    assert(await page.locator('#box .rui-list-empty').isVisible());
    assert.equal(await row.count(), 0);
    assert.equal(await page.locator('#box').evaluate(n => getComputedStyle(n).outlineStyle), 'solid');
  } else {
    const dialog = page.locator('dialog');
    assert(!await dialog.isVisible());
    await page.evaluate(() => {
      const open = document.querySelector('#open');
      open.focus();
      window.answer = BevelBay.confirmAction(document.querySelector('dialog'), {trigger:open});
    });
    assert(await dialog.evaluate(n => n.scrollHeight > n.clientHeight && n.scrollWidth <= n.clientWidth));
    assert(await page.locator('[value=cancel]').evaluate(n => n === document.activeElement));
    await page.keyboard.press('Shift+Tab');
    assert(await page.locator('[value=confirm]').evaluate(n => {
      const r = n.getBoundingClientRect();
      return n === document.activeElement && r.top >= 0 && r.bottom <= innerHeight;
    }));
    assert.equal(await page.evaluate(() => {
      document.querySelector('dialog').close('cancel');
      document.querySelector('#next').focus();
      return window.answer;
    }), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'next');
  }
}

(async () => {
  const browser = await launch();
  try {
    for (const lang of ['en','zh-CN']) {
      for (const [w,h,touch,embedded] of [[1280,800,false,false],[320,568,true,false],[1280,720,false,true]]) {
        await run(browser, {...viewport(w,h,touch),locale:lang}, ['queue',lang,w,touch?'touch':embedded?'embedded':'keyboard'].join(' '),
          page => queue(page, lang, touch, embedded));
      }
    }
    for (const component of ['list','confirm']) {
      await run(browser, viewport(320,180), component + ' only', page => isolated(page, component));
      if (engine === 'chromium') await run(browser, {...viewport(320,180), forcedColors:'active'},
        component + ' forced colors', page => isolated(page, component, true));
    }
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode=1;});
