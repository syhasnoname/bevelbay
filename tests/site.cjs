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
  const topLevel = ['index.html', 'LICENSE'];
  function visit(dir) {
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const name = dir + entry.name;
      if (entry.name.startsWith('.')) continue;
      if (entry.isDirectory()) {
        if (assets.startsWith(name + '/') || dir.startsWith(assets)) visit(name + '/');
        continue;
      }
      if (!entry.isFile() || !(topLevel.includes(name) || dir.startsWith(assets))) continue;
      const type = name === 'LICENSE' ? 'text/plain' : types[path.extname(name)];
      if (type) files.set(name, { type, data: fs.readFileSync(path.join(root, name)) });
    }
  }
  visit('');
  assert(files.has('index.html'), 'Expected index.html at the root of the extracted site');
  assert(files.has('LICENSE'), 'Missing site license');
  return files;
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

async function checkHome(page, base, locale, size) {
  const touch = size.hasTouch;
  const lang = () => page.locator('html').getAttribute('lang');
  if (touch) {
    await page.goto(base);
    assert.equal(await lang(), 'zh-CN');
    assert.equal(await page.locator('.pitch a[href="#bb-gallery"]').innerText(), '运行Demo');
  }

  await page.goto(base + '?lang=' + locale + '#bb-skins');
  assert.equal(await lang(), locale);
  assert(await page.evaluate(async () => {
    const icon = new Image();
    icon.src = document.querySelector('link[rel="icon"]').href;
    await icon.decode();
    return icon.naturalWidth > 0;
  }), 'The home page icon should decode');

  // Edit a card in the component gallery, then change its theme and dismiss.
  const cabinet = page.locator('#bb-components');
  await page.locator('.cabinet-link').click();
  await cabinet.locator('#cabinet-tab-buttons').press('ArrowRight');
  await cabinet.locator('#card-message').fill('Bay 98');
  await cabinet.locator('[data-style=xp]').click();
  assert.equal(await page.locator('#theme-name').textContent(), 'CobaltXP');
  assert.equal(await cabinet.locator('.card-text').textContent(), 'Bay 98');
  await cabinet.locator('.cabinet-close').click();
  await cabinet.waitFor({state:'hidden'});
  await page.waitForFunction(() => document.activeElement.matches('.cabinet-link'));

  const install = page.locator('#get-started .install-step');
  const command = 'npx skills add syhasnoname/bevelbay';
  const repo = 'https://github.com/syhasnoname/bevelbay';
  const feedback = install.getByRole('status');
  for (const expected of [locale, locale === 'en' ? 'zh-CN' : 'en']) {
    if (expected !== locale) await page.locator('.language').click();
    assert.equal(await lang(), expected);
    const en = expected === 'en';
    const code = install.locator('#install-text');
    assert(await code.isVisible(), 'Show the command without a preview step');
    assert.equal(await code.innerText(), command);
    assert(await install.getByText(en ? 'Run this in a terminal at your project root.' : '在项目根目录打开终端，运行以下命令。').isVisible());
    assert.equal(await install.locator('.scope-tip strong').innerText(), 'Project');
    assert.equal(await feedback.textContent(), '');
    for (const [name, target] of [
      [en ? 'Installation guide' : '安装指南', '/blob/main/docs/install' + (en ? '' : '.zh-CN') + '.md'],
      [en ? 'Manual download' : '手动下载', '/releases/latest']
    ]) {
      const link = install.getByRole('link', { name });
      assert(await link.isVisible());
      assert.equal(await link.getAttribute('href'), repo + target);
    }

    // Simulate success then refusal without touching the system clipboard.
    await page.evaluate(() => {
      const writes = [];
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        writes, async writeText(text) {
          writes.push(text);
          if (writes.length > 1) throw new Error('Copy denied');
        }
      } });
    });
    const copy = install.getByRole('button', { name: en ? 'Copy command' : '复制命令' });
    assert(await copy.isVisible());
    await copy.press('Enter');
    assert.deepEqual(await page.evaluate(() => navigator.clipboard.writes), [command]);
    assert(await feedback.isVisible());
    assert.equal(await feedback.innerText(), en ? 'Copied. Paste it into your terminal and run it.' : '已复制，请粘贴到终端运行。');
    if (touch) await copy.tap();
    else await copy.click();
    assert.deepEqual(await page.evaluate(() => navigator.clipboard.writes), [command, command]);
    assert.equal(await feedback.innerText(), en ? 'Selected. Copy the text manually.' : '已选中，请手动复制。');
    assert.equal(await page.evaluate(() => getSelection().toString()), command);
  }

  // A disk link stays on the home page even with a legacy app parameter.
  const query = '?lang=' + locale + '&disk=baycity' + (touch ? '&app=files' : '');
  await page.goto(base + query + '#bb-gallery');
  await page.locator('[data-view=room] .bb-disk.front[data-disk=baycity]').waitFor();
  assert.equal(await lang(), locale);
  await page.locator('.insert').click();
  await page.locator('.bb-ready').waitFor();
  assert.equal(await page.locator('.prompt-file').inputValue(), 'baycity');
  const prompt = await page.locator('.prompt').textContent();
  assert(prompt.trim());
  assert.equal(await page.locator('.dos-prompt').textContent(), prompt);
  // Exercise the site's in-tab fallback. Native fullscreen can replace the
  // emulated viewport with the host screen size, even on a narrow page.
  await page.evaluate(() => Object.defineProperty(document, 'fullscreenEnabled', { value: false }));
  await page.locator('.bb-power').click();
  const city = page.frameLocator('.bb-baycity iframe');
  const activate = button => touch ? button.tap() : button.click();
  await activate(city.locator('.rui-shortcut[data-app=book]'));
  await activate(city.locator('#next'));
  assert.equal(await page.evaluate(() => innerWidth), size.viewport.width);
  assert.equal(await city.locator('#folio').innerText(), touch ? '2 / 6' : '3–4 / 6');
  await activate(city.locator('.bb-exit'));
  await page.locator('.bb-room:not(.bb-ready):not([inert])').waitFor();
  await page.waitForFunction(() => document.activeElement.dataset.disk === 'baycity');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function checkExamples(page, base, locale) {
  const examples = base + 'skills/bevelbay/assets/examples/';
  const replaced = new Set();
  async function redirect(name, query) {
    const response = await page.goto(base + '?app=' + name + (query ? '&' + query : ''), {waitUntil:'commit'});
    assert(response.ok());
    await page.waitForURL(examples + name + '.html' + (query ? '?' + query : ''));
    replaced.add(response.request());
  }
  async function open(name, legacy = false) {
    const url = examples + name + '.html?lang=' + locale;
    if (legacy) await redirect(name, 'lang=' + locale);
    else await page.goto(url);
    assert.equal(page.url(), url);
    assert.equal(await page.locator('html').getAttribute('lang'), locale);
  }

  await open('preferences');
  assert.equal(await page.locator('#preferences-title').innerText(), locale === 'en' ? 'Album Settings' : '相册设置');
  await open('bookmarks');
  const rows = page.getByRole('listbox');
  const selected = rows.getByRole('option', {selected:true});
  assert.equal(await rows.getByRole('option').count(), 5);
  await rows.press('ArrowDown');
  await rows.press('ArrowDown');
  assert.equal(await selected.getAttribute('data-id'), 'han');
  await rows.press('Delete');
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({state:'hidden'});
  assert.equal(await rows.getByRole('option').count(), 5);
  assert.equal(await selected.getAttribute('data-id'), 'han');

  await open('commands');
  await page.getByRole('toolbar').locator('[data-command=next]').click();
  assert.equal(await selected.getAttribute('data-id'), 'P-03');
  await open('folders');
  await page.getByRole('tree').press('ArrowDown');
  assert(await page.locator('#open').isEnabled());
  await page.keyboard.press('Enter');
  assert(await page.locator('#open').isDisabled());

  await redirect(locale === 'en' ? 'files' : 'inbox', '');
  await open('files', true);
  assert.equal(await page.locator('.bb-files').getAttribute('lang'), locale);
  assert.equal(await selected.getAttribute('data-id'), 'P-01');
  await rows.locator('[data-id="P-03"]').click();
  await page.getByRole('toolbar').locator('[data-command=open]').click();
  await page.locator('.bb-files canvas').waitFor();
  assert.match(await page.locator('.bb-meta').innerText(), /P-03/);
  await page.keyboard.press('Escape');
  await rows.waitFor();
  assert.equal(await selected.getAttribute('data-id'), 'P-03');

  await open('inbox', true);
  assert.equal(await page.locator('.bb-inbox').getAttribute('lang'), locale);
  await rows.press('End');
  await page.keyboard.press('Enter');
  const letter = page.getByRole('article');
  await letter.waitFor();
  assert.match(await letter.innerText(), /M-06/);
  return replaced;
}

async function check(browser, base, locale, size) {
  // Use the opposite browser language to detect lost query parameters.
  const context = await browser.newContext({
    ...size, offline: false, locale: locale === 'en' ? 'zh-CN' : 'en',
    reducedMotion: 'reduce', serviceWorkers: 'block'
  });
  context.setDefaultTimeout(5000);
  const errors = [];
  const failed = [];
  context.on('weberror', event => errors.push(event.error().message));
  context.on('requestfailed', request => failed.push(request));
  context.on('response', response => { if (!response.ok()) errors.push(response.url()); });
  await context.route('**/*', route => {
    if (route.request().method() === 'GET' && route.request().url().startsWith(base)) return route.continue();
    errors.push('Outside site: ' + route.request().url());
    return route.abort();
  });
  try {
    const page = await context.newPage();
    await checkHome(page, base, locale, size);
    const replaced = await checkExamples(page, base, locale);
    await page.close();
    await checkAlbums(context, base, locale);
    // location.replace can cancel the remaining bytes of the initial HTML.
    // Exempt only the exact committed requests whose destination was verified.
    for (const request of failed) {
      const reason = request.failure().errorText;
      if (replaced.has(request) && /abort|cancel/i.test(reason)) continue;
      errors.push(reason + ' ' + request.url());
    }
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
