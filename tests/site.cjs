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
