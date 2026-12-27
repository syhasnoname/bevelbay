// Run with node tests/site.cjs <extracted-site-directory>.
const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { engine, launch, viewport } = require('./browser.cjs');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

// Only expose regular site files. A URL never becomes a filesystem path.
function siteFiles(root) {
  const files = new Map();
  const assets = 'skills/bevelbay/assets/';
  const topLevel = ['index.html', 'guide.js', 'guide.css'];
  function visit(dir) {
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const name = dir + entry.name;
      if (entry.name.startsWith('.')) continue;
      if (entry.isDirectory()) {
        if (assets.startsWith(name + '/') || dir.startsWith(assets)) visit(name + '/');
        continue;
      }
      if (!entry.isFile() || !(topLevel.includes(name) || dir.startsWith(assets))) continue;
      const type = types[path.extname(name)];
      if (type) files.set(name, { type, data: fs.readFileSync(path.join(root, name)) });
    }
  }
  visit('');
  assert(files.has('index.html'), 'Expected index.html at the root of the extracted site');
  return files;
}

async function checkMailTask(page, locale) {
  const label = page.locator('.rui-task[data-app=inbox][aria-pressed=true] span');
  assert.equal(await label.textContent(), locale === 'en' ? 'Bay Mail' : '海湾信箱');
  const widths = await label.evaluate(el => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return {text: range.getBoundingClientRect().width, available: el.getBoundingClientRect().width};
  });
  assert(widths.text <= widths.available + 0.1, locale + ' mail task truncated: ' + JSON.stringify(widths));
}

async function checkAlbums(context, base, locale) {
  // The two pages share an origin, but each must start with its own album.
  const pages = [];
  for (const [suffix, note, direction] of [['', '98', 'earlier'], ['-xp', 'XP', 'later']]) {
    const page = await context.newPage();
    pages.push({ page, note, direction });
    await page.goto(base + 'skills/bevelbay/assets/examples/bay-album' + suffix + '.html?lang=' + locale);
    assert.equal(await page.locator('html').getAttribute('lang'), locale);
    assert.equal(await page.locator('#photo-id').textContent(), 'P-02');
    assert.equal(await page.locator('#note').inputValue(), '');
    const favorite = page.getByRole('toolbar').locator('[data-command=favorite]');
    assert.equal(await favorite.getAttribute('aria-pressed'), 'false');
    await page.locator('#note').fill(note);
    await favorite.click();
    await page.locator('#' + direction).click();
  }
  for (const { page, note, direction } of pages) {
    await page.bringToFront();
    const strip = page.locator('#strip button');
    const moved = direction === 'earlier' ? strip.first() : strip.last();
    assert.equal(await moved.getAttribute('data-id'), 'P-02');
    assert.equal(await page.locator('#note').inputValue(), note);
    assert.equal(await page.locator('[data-command=favorite]').getAttribute('aria-pressed'), 'true');
    await page.close();
  }
}

async function check(browser, base, locale, size) {
  const context = await browser.newContext({ ...size, offline: false, locale, serviceWorkers: 'block' });
  context.setDefaultTimeout(5000);
  const errors = [];
  context.on('weberror', event => errors.push(event.error().message));
  context.on('requestfailed', request => errors.push(request.url()));
  context.on('response', response => { if (!response.ok()) errors.push(response.url()); });
  await context.route('**/*', route => {
    if (route.request().url().startsWith(base)) return route.continue();
    errors.push('Outside site: ' + route.request().url());
    return route.abort();
  });
  try {
    const page = await context.newPage();
    await page.goto(base);
    assert.deepEqual(errors, []);
    assert.equal(await page.locator('html').getAttribute('lang'), locale);
    assert(await page.evaluate(async () => {
      const icon = new Image();
      icon.src = document.querySelector('link[rel="icon"]').href;
      await icon.decode();
      const shortcut = document.querySelector('.rui-shortcut[data-app=guide]');
      return icon.naturalWidth > 0 && getComputedStyle(shortcut, '::before').backgroundImage.includes(icon.src);
    }), 'The favicon and guide shortcut should use the same image');

    const next = locale === 'en' ? 'zh-CN' : 'en';
    const sunset = { en: 'Sunset', 'zh-CN': '晚霞' };
    const photo = page.locator('.rui-album-status b');
    await page.locator('.rui-album-tools [data-step="1"]').click();
    assert.equal(await photo.innerText(), sunset[locale]);
    await page.locator('.rui-language').click();
    assert.equal(await page.locator('html').getAttribute('lang'), next);
    assert.equal(await photo.innerText(), sunset[next]);

    await page.locator('.rui-shortcut[data-app=guide]').click();
    const guide = page.locator('.rui-guide');
    await guide.locator('[data-tab=forms]').click();
    const link = guide.getByRole('link');
    const url = base + 'skills/bevelbay/assets/examples/preferences.html?lang=' + next;
    assert.equal(await link.evaluate(el => el.href), url);
    const [settings] = await Promise.all([context.waitForEvent('page'), link.click()]);
    await settings.waitForLoadState();
    assert.equal(settings.url(), url);
    assert.equal(await settings.locator('html').getAttribute('lang'), next);
    assert.equal(await settings.locator('#preferences-title').innerText(), next === 'en' ? 'Album Settings' : '相册设置');
    await settings.close();
    await guide.locator('[data-tab=list]').click();
    const list = guide.getByRole('listbox');
    await list.press('ArrowDown');
    assert.equal(await list.getByRole('option', {selected:true}).getAttribute('data-id'), 'han');
    assert.match(await guide.locator('textarea').inputValue(), /BevelBay\.createList/);
    const [bookmarks] = await Promise.all([context.waitForEvent('page'), link.click()]);
    await bookmarks.waitForLoadState();
    assert.equal(bookmarks.url(), base + 'skills/bevelbay/assets/examples/bookmarks.html?lang=' + next);
    assert.equal(await bookmarks.locator('html').getAttribute('lang'), next);
    assert.equal(await bookmarks.getByRole('option').count(), 5);
    await bookmarks.getByRole('listbox').press('Delete');
    await bookmarks.getByRole('dialog').waitFor();
    await bookmarks.keyboard.press('Escape');
    await bookmarks.getByRole('dialog').waitFor({state:'hidden'});
    assert.equal(await bookmarks.getByRole('option').count(), 5);
    await bookmarks.close();
    await guide.locator('[data-tab=commands]').click();
    const buttons = guide.getByRole('toolbar').getByRole('button');
    await buttons.first().press('ArrowRight');
    await page.keyboard.press('Enter');
    assert.equal(await guide.locator('#zoom').innerText(), '125%');
    assert.match(await guide.locator('textarea').inputValue(), /BevelBay\.createToolbar/);
    const [desk] = await Promise.all([context.waitForEvent('page'), link.click()]);
    await desk.waitForLoadState();
    assert.equal(desk.url(), base + 'skills/bevelbay/assets/examples/commands.html?lang=' + next);
    assert.equal(await desk.locator('html').getAttribute('lang'), next);
    await desk.getByRole('toolbar').locator('[data-command=next]').click();
    assert.equal(await desk.getByRole('option', {selected:true}).getAttribute('data-id'), 'P-03');
    await desk.close();
    await guide.locator('[data-tab=tree]').click();
    const tree = guide.getByRole('tree');
    const current = tree.getByRole('treeitem', {selected:true});
    await tree.press('ArrowDown');
    assert.equal(await current.getAttribute('data-id'), 'summer');
    await tree.press('Enter');
    assert.equal(await current.getAttribute('data-id'), 'winter');
    assert.match(await guide.locator('textarea').inputValue(), /BevelBay\.createTree/);
    const [folders] = await Promise.all([context.waitForEvent('page'), link.click()]);
    await folders.waitForLoadState();
    assert.equal(folders.url(), base + 'skills/bevelbay/assets/examples/folders.html?lang=' + next);
    assert.equal(await folders.locator('html').getAttribute('lang'), next);
    await folders.getByRole('tree').press('ArrowDown');
    assert(await folders.locator('#open').isEnabled());
    await folders.keyboard.press('Enter');
    assert(await folders.locator('#open').isDisabled());
    await folders.close();

    // Use the real Start menu and taskbar with the other apps still running.
    const files = page.locator('.rui-window[data-app=files]');
    const launchFiles = async () => {
      await page.locator('.rui-start').click();
      await page.locator('.rui-menu-item[data-app=files]').click();
      await files.waitFor();
    };
    await launchFiles();
    assert.equal(await files.locator('.bb-files').getAttribute('lang'), next);
    const rows = files.getByRole('listbox');
    await rows.locator('[data-id="P-03"]').click();
    await files.getByRole('toolbar').locator('[data-command=open]').click();
    await files.locator('canvas').waitFor();
    await files.locator('[data-action=minimize]').click();
    assert(await files.isHidden());
    await page.locator('.rui-language').click();
    await page.locator('.rui-task[data-app=files]').click();
    await files.locator('canvas').waitFor();
    assert.equal(await files.locator('.bb-files').getAttribute('lang'), locale);
    assert.match(await files.locator('.bb-meta').innerText(), /P-03/);
    await page.keyboard.press('Escape');
    await rows.waitFor();
    await files.locator('[data-action=close]').click();
    assert(await files.isHidden());
    await launchFiles();
    assert.equal(await rows.getByRole('option', {selected:true}).getAttribute('data-id'), 'P-03');
    assert(await rows.evaluate(el => document.activeElement === el));
    assert.equal(await files.locator('.bb-files').count(), 1);

    await page.goto(base + '?lang=' + next + '&app=files');
    await files.getByRole('listbox').waitFor();
    assert.equal(await files.locator('.bb-files').getAttribute('lang'), next);
    assert.equal(await rows.getByRole('option', {selected:true}).getAttribute('data-id'), 'P-01');
    await page.goto(base + '?lang=' + locale + '&app=inbox');
    const inbox = page.locator('.rui-window[data-app=inbox]');
    const messages = inbox.getByRole('listbox');
    await messages.waitFor();
    assert.equal(await inbox.locator('.bb-inbox').getAttribute('lang'), locale);
    assert(await messages.evaluate(el => el === document.activeElement));
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    const letter = inbox.getByRole('article');
    await letter.waitFor();
    assert.match(await letter.innerText(), /M-06/);
    await inbox.locator('[data-action=close]').click();
    assert.equal(await page.locator('.rui-task[data-app=inbox]').count(), 0);
    await page.locator('.rui-start').click();
    await page.locator('.rui-menu-item[data-app=inbox]').click();
    assert.match(await letter.innerText(), /M-06/);
    assert.equal(await inbox.locator('.bb-inbox').count(), 1);
    assert(await inbox.evaluate(el => el.contains(document.activeElement)));
    if (size.hasTouch) {
      await page.setViewportSize({width:320, height:504});
      assert.equal(await page.locator('.rui-task').count(), 3);
      await checkMailTask(page, locale);
      await page.locator('.rui-language').click();
      await checkMailTask(page, next);
      await page.setViewportSize(size.viewport);
    }
    await page.goto(base + 'skills/bevelbay/assets/examples/files.html?lang=' + locale);
    await page.getByRole('listbox').waitFor();
    assert.equal(await page.locator('.bb-files').getAttribute('lang'), locale);
    await checkAlbums(context, base, locale);
    assert.deepEqual(errors, []);
    console.log('PASS site', engine, new URL(base).pathname, locale, size.viewport.width);
  } finally {
    await context.close();
  }
}

async function main() {
  assert(process.argv[2], 'Usage: node tests/site.cjs <extracted-site-directory>');
  const files = siteFiles(process.argv[2]);
  const browser = await launch();
  try {
    for (const mount of ['/', '/bevelbay/']) {
      const server = http.createServer((req, res) => {
        const pathname = req.url.split('?')[0];
        const file = pathname.startsWith(mount) && files.get(pathname.slice(mount.length) || 'index.html');
        if (!file) return res.writeHead(404).end();
        res.writeHead(200, { 'Content-Type': file.type }).end(file.data);
      });
      try {
        server.listen(0, '127.0.0.1');
        await once(server, 'listening');
        const base = 'http://127.0.0.1:' + server.address().port + mount;
        await check(browser, base, 'en', viewport(1280, 800));
        await check(browser, base, 'zh-CN', viewport(360, 740, true));
      } finally {
        server.close();
        server.closeAllConnections();
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
