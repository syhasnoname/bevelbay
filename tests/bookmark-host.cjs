// node tests/bookmark-host.cjs [path to the extracted Skill]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine, launch, viewport} = require('./browser.cjs');

const assets = path.resolve(process.argv[2] || path.join(__dirname, '../skills/bevelbay'), 'assets');
const fixture = path.join(__dirname, 'fixtures/bookmark-host');
const styles = ['teal98','cobaltxp'].flatMap(theme => ['theme','tools','collections'].map(
  file => 'themes/' + theme + '/' + file + '.css'));
const scripts = ['themes/teal98/icons.js','locales/language.js','components/list.js','components/confirm.js'];
const all = ['press','latin','han','journal','sounds'];
const read = file => fs.readFileSync(path.join(fixture, file), 'utf8');
const url = file => pathToFileURL(file).href;
const other = lang => lang === 'en' ? 'zh-CN' : 'en';

function replaceOnce(text, from, to) {
  assert.equal(text.split(from).length, 2, 'Expected exactly one ' + from);
  return text.replace(from, to);
}

function prepare(temp) {
  const files = path.join(temp, 'skills/bevelbay/assets');
  for (const file of [...styles, ...scripts]) {
    fs.mkdirSync(path.dirname(path.join(files, file)), {recursive:true});
    fs.copyFileSync(path.join(assets, file), path.join(files, file));
  }
  const variants = [];
  for (const edited of [false, true]) {
    let html = read('index.html');
    let js = read('host.js');
    if (edited) {
      const links = html.match(/^  <link .*\/themes\/.*$/gm);
      assert.equal(links.length, 6);
      html = replaceOnce(html, links.join('\n'), [...links.slice(3), ...links.slice(0,3)].join('\n'));
      html = replaceOnce(html, 'data-owner="editor"', 'data-owner="night-editor"');
      js = replaceOnce(js, "title: 'Personal bookmarks', confirm: 'Delete bookmark', cancel: 'Cancel'",
        "title: 'Personal bookmarks', confirm: 'Remove bookmark', cancel: 'Keep it'");
    }
    // Each comparison starts with identical host edits. Change one class on one element.
    for (const xp of [false, true]) {
      const dir = fs.mkdtempSync(path.join(temp, 'page-'));
      const entry = path.join(dir, 'fixtures/bookmark-host');
      fs.mkdirSync(entry, {recursive:true});
      const page = xp ? replaceOnce(html, 'id="personal" class="rui98 shelf"',
        'id="personal" class="rui-theme-cobaltxp shelf"') : html;
      fs.writeFileSync(path.join(entry, 'index.html'), page);
      fs.writeFileSync(path.join(entry, 'host.js'), js);
      fs.copyFileSync(path.join(fixture, 'host.css'), path.join(entry, 'host.css'));
      const order = edited ? [...styles.slice(3), ...styles.slice(0,3)] : styles;
      variants.push({
        xp, edited, html: url(path.join(entry, 'index.html')),
        styles: [...order.map(f => url(path.join(files, f))), url(path.join(entry, 'host.css'))],
        scripts: [...scripts.map(f => url(path.join(files, f))), url(path.join(entry, 'host.js'))]
      });
    }
  }
  return variants;
}

// Compare every protected node, including the open native dialogs, at matching scroll positions.
async function snapshot(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
    const props = ['display','visibility','color','background','font','border','borderRadius','boxShadow',
      'textShadow','outline','outlineOffset','padding','margin','gap','opacity'];
    const nodes = document.querySelectorAll('html,body,#desk,#masthead,#masthead *,.shelves,#shared,#shared *,#colophon');
    return {
      focus: document.activeElement.id, title: document.title, lang: document.documentElement.lang,
      scroll: [scrollX, scrollY], draft: document.getElementById('draft').value,
      nodes: Array.from(nodes, node => {
        const css = getComputedStyle(node);
        const {x,y,width,height} = node.getBoundingClientRect();
        return [node.id || node.tagName, x,y,width,height, node.scrollTop,
          node.childElementCount ? '' : node.textContent, node.value, node.disabled,
          ...props.map(key => css[key])];
      })
    };
  });
}

async function run(browser, variant, lang, width, touch, narrow, forced) {
  const {xp, edited} = variant;
  const page = await browser.newPage({...viewport(width, 720, touch), locale:other(lang),
    forcedColors: forced ? 'active' : 'none'});
  page.setDefaultTimeout(4500);
  const entry = variant.html + '?lang=' + lang;
  const allowed = new Set([entry, ...variant.styles, ...variant.scripts]);
  const errors = [];
  page.on('request', req => { if (!allowed.has(req.url())) errors.push(req.url()); });
  page.on('requestfailed', req => errors.push(req.url()));
  page.on('pageerror', err => errors.push(err.message));
  const byId = id => page.locator('#' + id);
  const key = key => page.keyboard.press(key);
  const activate = loc => touch ? loc.tap() : loc.press('Enter');
  const focus = id => page.waitForFunction(id => document.activeElement.id === id, id);
  const frames = {};
  const draft = 'Issue 7 / 夜航 & <press>';
  const title = lang === 'en' ? 'Harbor Press' : '海湾画报';

  async function check(stage) {
    const frame = await snapshot(page);
    assert.equal(frame.title, title);
    assert.equal(frame.lang, lang);
    assert.equal(frame.draft, draft);
    assert.equal(await page.locator('#masthead [data-copy=title]').textContent(), title);
    assert.deepEqual(await page.evaluate(touch => {
      const issues = [];
      const ids = new Set();
      for (const el of document.querySelectorAll('[id]')) {
        if (ids.has(el.id)) issues.push('duplicate ' + el.id);
        ids.add(el.id);
      }
      for (const el of document.querySelectorAll('[aria-labelledby],[aria-describedby],[aria-controls],[aria-activedescendant],[for]')) {
        for (const attr of ['aria-labelledby','aria-describedby','aria-controls','aria-activedescendant','for']) {
          for (const id of el.getAttribute(attr)?.split(/\s+/) || []) {
            const target = document.getElementById(id);
            if (!target || target.closest('.shelf') !== el.closest('.shelf')) issues.push('reference ' + id);
          }
        }
      }
      for (const el of document.querySelectorAll('html,main,header,footer,section,.bookmarks,.rui-list,button,dialog[open],.details')) {
        if (el.scrollWidth > el.clientWidth) issues.push('overflow ' + (el.id || el.className));
      }
      if (touch) for (const el of document.querySelectorAll('button,input,[role=option]')) {
        if (el.getClientRects().length && Math.min(el.offsetHeight,el.offsetWidth) < 44) issues.push('small ' + el.id);
      }
      return issues;
    }, touch), [], stage);
    frames[stage] = frame;
  }

  async function replayScript() {
    await page.evaluate(() => {
      const root = document.getElementById('desk');
      window.savedNodes = [document.activeElement, ...root.querySelectorAll('*')];
      window.savedMarkup = root.outerHTML;
    });
    await page.addScriptTag({url: variant.scripts.at(-1)});
    assert(await page.evaluate(() => {
      const root = document.getElementById('desk');
      const nodes = [document.activeElement, ...root.querySelectorAll('*')];
      return root.outerHTML === window.savedMarkup && nodes.every((el,i) => el === window.savedNodes[i]);
    }), 'Re-execution changed the host, selection, or focused node');
  }

  async function exercise(id) {
    const get = key => byId(id + '-' + key);
    const neighbor = byId(id === 'personal' ? 'shared' : 'personal');
    const protectedState = () => neighbor.evaluate(el => [el.outerHTML, el.querySelector('input').value,
      el.querySelector('[role=listbox]').scrollTop]);
    const untouched = await protectedState();
    const query = get('query'), list = get('list'), dialog = get('dialog');
    const term = lang === 'en' ? 'fonts' : '字体';
    const ids = () => list.locator('[role=option]').evaluateAll(items => items.map(n => n.dataset.id));
    const heading = byId(id).locator('.rui-tool-title');
    const background = () => heading.evaluate(n => getComputedStyle(n).backgroundImage);
    const normal = await background();
    const personalEdit = id === 'personal' && edited;

    async function selection(selected, n, total, locale = lang) {
      const s = await list.evaluate(n => {
        const row = n.querySelector('[aria-selected=true]');
        return {
          active: n.getAttribute('aria-activedescendant'), row: row?.id ?? null,
          selected: row?.dataset.id ?? null, chosen: n.querySelectorAll('[aria-selected=true]').length,
          url: row?.querySelector('.rui-option-description').textContent || '',
          label: row?.querySelector('.rui-option-label').textContent || ''
        };
      });
      assert.equal(s.chosen, selected ? 1 : 0);
      assert.equal(s.active, s.row);
      assert.equal(s.selected, selected);
      assert.equal(await byId(id).getAttribute('lang'), locale);
      assert.equal(await get('title').textContent(), s.label);
      assert.equal(await get('url').textContent(), s.url);
      assert.equal(await get('remove').isVisible(), !!selected);
      assert.equal(await get('count').innerText(), locale === 'en' ?
        n + ' of ' + total + ' shown' : '显示 ' + n + ' 条，共 ' + total + ' 条');
      if (selected === 'han' || selected === 'latin') {
        assert.equal(await query.inputValue(), term);
        assert.equal(s.url, 'https://type.example/' + selected);
        assert.equal(s.label, locale === 'en' ? 'Pixel Fonts' : '像素字体');
        assert.match(await get('note').innerText(), selected === 'han' ? /Chinese|中文/ : /Latin|英文/);
      }
    }

    async function opened(target) {
      await focus(id + '-cancel');
      assert.deepEqual(await page.locator('dialog:modal').evaluateAll(ds => ds.map(d => d.id)), [id + '-dialog']);
      assert.equal(await get('target').innerText(), 'https://type.example/' + target);
      assert.equal(await get('confirm-title').innerText(), lang === 'zh-CN' ? '删除书签' :
        personalEdit ? 'Remove bookmark' : 'Delete bookmark');
      assert.equal(await get('cancel').innerText(), lang === 'zh-CN' ? '取消' : personalEdit ? 'Keep it' : 'Cancel');
      if (!forced) assert.notEqual(await background(), normal);
    }

    async function remove(target, next) {
      await activate(get('remove'));
      await opened(target);
      if (touch) await get('confirm').tap();
      else {
        await key('Shift+Tab');
        await focus(id + '-confirm');
        await key('Enter');
      }
      await list.locator('[data-id=' + target + ']').waitFor({state:'detached'});
      await focus(id + '-' + next);
    }

    assert.deepEqual(await ids(), all);
    await selection('press', 5, 5);
    if (!touch) {
      await list.press('End');
      await selection('sounds', 5, 5);
      assert(await list.evaluate(n => {
        const row = n.lastElementChild.getBoundingClientRect();
        return row.bottom <= n.getBoundingClientRect().bottom;
      }));
      await key('Home');
    }
    await query.fill(term);
    assert.deepEqual(await ids(), ['latin','han']);
    await selection('latin', 2, 5);
    if (touch) await list.locator('[data-id=han]').tap();
    else {
      await key('Enter');
      await focus(id + '-list');
      await key('ArrowDown');
    }
    await focus(id + '-list');
    await selection('han', 2, 5);
    const selected = list.locator('[aria-selected=true]');
    const color = () => selected.evaluate(el => getComputedStyle(el).backgroundColor);
    const blue = await color();
    if (!forced) assert.equal(blue, xp && id === 'personal' ? 'rgb(49, 106, 197)' : 'rgb(0, 0, 128)');
    if (!touch) assert(await selected.evaluate(el => getComputedStyle(el).outlineStyle !== 'none'));
    await check(id + ' selected');
    if (id === 'personal') await replayScript();
    for (const locale of [other(lang), lang]) {
      await activate(get('language'));
      await selection('han', 2, 5, locale);
    }
    if (!touch) {
      for (const stop of ['query','clear','list']) {
        await key('Tab');
        await focus(id + '-' + stop);
      }
      await list.evaluate(n => {
        for (const init of [{repeat:true},{isComposing:true},{keyCode:229},{altKey:true}]) {
          n.dispatchEvent(new KeyboardEvent('keydown', {key:'Delete', bubbles:true, cancelable:true, ...init}));
        }
      });
      assert(!await dialog.isVisible());
      await key('Delete');
      await opened('han');
      await key('Escape');
      await focus(id + '-list');
      await key('Tab');
      await focus(id + '-remove');
      if (!forced) assert.notEqual(await color(), blue);
    }
    await activate(get('remove'));
    await opened('han');
    await check(id + ' dialog');
    if (id === 'shared') await replayScript();
    await activate(get('cancel'));
    await focus(id + '-remove');
    await selection('han', 2, 5);
    assert.equal(await background(), normal);
    await remove('han', 'list');
    assert.deepEqual(await ids(), ['latin']);
    await selection('latin', 1, 4);
    await remove('latin', 'query');
    await selection(null, 0, 3);
    assert.equal(await list.locator('[role=status]').count(), 1);
    await check(id + ' empty');
    await activate(get('clear'));
    await focus(id + '-query');
    assert.deepEqual(await ids(), ['press','journal','sounds']);
    await activate(get('reset'));
    await focus(id + '-list');
    await selection('press', 5, 5);
    assert.deepEqual(await ids(), all);
    assert.deepEqual(await protectedState(), untouched, 'Changed a neighboring application');
  }

  try {
    await page.goto(entry);
    assert.deepEqual(errors, []);
    assert.deepEqual(await page.evaluate(() => [...document.styleSheets].map(s => s.href)), variant.styles);
    assert.deepEqual(await page.evaluate(() => [...document.scripts].map(s => s.src)), variant.scripts);
    assert.equal(await byId('personal').getAttribute('data-owner'), edited ? 'night-editor' : 'editor');
    assert.equal(await page.locator('dialog').first().getAttribute('id'), 'host-dialog');
    assert.equal(await page.locator('.shelf > .bookmarks + dialog.rui-confirm').count(), 2);
    if (narrow) {
      await page.addStyleTag({content:'#desk { width: 320px; }'});
      assert.equal((await byId('desk').boundingBox()).width, 320);
      assert.equal((await byId('personal').boundingBox()).width, 320);
    }
    await byId('draft').fill(draft);
    await check('initial');
    await activate(byId('host-open'));
    await focus('host-close');
    await check('host help');
    await activate(byId('host-close'));
    await focus('host-open');
    await exercise('personal');
    await exercise('shared');
    await check('restored');
    assert.deepEqual(errors, []);
    return frames;
  } finally {
    await page.close();
  }
}

(async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bevelbay-host-'));
  try {
    const variants = prepare(temp);
    const browser = await launch();
    try {
      const sizes = [[1280,false,false], [320,true,false], [1280,false,true]];
      if (engine === 'chromium') sizes.push([1280,false,true,true]);
      for (const lang of ['en','zh-CN']) for (const size of sizes) {
        for (const i of [0,2]) {
          const before = await run(browser, variants[i], lang, ...size);
          const after = await run(browser, variants[i+1], lang, ...size);
          for (const stage of Object.keys(before)) {
            assert.deepEqual(after[stage], before[stage], 'Protected region changed at ' + stage);
          }
          console.log('PASS', engine, lang, size[0], size[1] ? 'touch' : 'keyboard',
            size[2] ? '320 container' : 'page', size[3] ? 'forced' : 'normal',
            i ? 'reversed + hand edits' : 'original', Object.keys(before).length, 'matched states');
        }
      }
    } finally { await browser.close(); }
  } finally { fs.rmSync(temp, {recursive:true, force:true}); }
})().catch(e => {console.error(e); process.exitCode = 1;});
