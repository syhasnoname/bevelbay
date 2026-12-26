// Run from any directory. Copies just the skill, without access to the M1 artwork.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { launch } = require('./browser.cjs');

async function check(browser, root) {
  const page = await browser.newPage({ offline: true, viewport: {width: 1120, height: 760} });
  page.setDefaultTimeout(3000);
  const faults = [];
  const prefix = pathToFileURL(root).href + '/';
  page.on('request', req => { if (!req.url().startsWith(prefix)) faults.push(req.url()); });
  page.on('requestfailed', req => faults.push(req.url()));
  page.on('pageerror', err => faults.push(err.message));
  await page.goto(prefix + 'assets/examples/index.html?lang=zh-CN');
  assert.deepEqual(faults, []);
  const album = page.locator('.rui-window[data-app="album"]');
  await album.waitFor();
  assert.equal(await page.locator('.rui-window:visible').count(), 2);
  await album.getByRole('button', {name:'下一张', exact:true}).click();
  assert.match(await album.getByRole('status').innerText(), /晚霞/);

  // Execute the incremental example from the shipped guide against the running starter.
  const guide = fs.readFileSync(path.join(root, 'references/extend.md'), 'utf8');
  const code = guide.match(/```js\s+([\s\S]*?)```/)[1];
  await page.addScriptTag({ content: `
    const articles = [{title:'退潮',body:'第一篇'}, {title:'月亮',body:'第二篇'}];
    ${code}
    desk.open('notes');
  ` });
  const notes = page.locator('.rui-window[data-app="notes"]');
  await notes.getByRole('button', {name:'月亮'}).click();
  assert.equal(await notes.locator('article').innerText(), '第二篇');
  await page.evaluate(() => {
    desk.open('album');
    desk.open('album');
  });
  assert.equal(await album.count(), 1);
  assert.match(await album.getByRole('status').innerText(), /晚霞/);
  await page.evaluate(() => desk.destroy());
  assert.equal(await page.locator('.rui-window').count(), 0);
  assert.deepEqual(faults, []);
  await page.close();
}

async function main() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bevelbay-test-'));
  const root = path.join(temp, '离线副本', 'bevelbay');
  try {
    fs.cpSync(process.argv[2] || path.resolve(__dirname, '../skills/bevelbay'), root, {recursive:true});
    for (const file of ['SKILL.md', ...fs.readdirSync(path.join(root,'references')).map(f => 'references/' + f)]) {
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      for (const link of source.matchAll(/\]\(([^)]+)\)/g)) {
        const [name, fragment] = link[1].split('#', 2);
        const dest = name ? path.resolve(root, path.dirname(file), decodeURIComponent(name)) : path.join(root, file);
        assert(dest.startsWith(root + path.sep) && fs.statSync(dest).isFile(), link[1]);
        if (fragment && dest.endsWith('.md')) {
          const page = fs.readFileSync(dest, 'utf8');
          const headings = Array.from(page.matchAll(/^#+ (.+)$/gm), ([, title]) =>
            title.toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, '').replaceAll(' ', '-'));
          assert(headings.includes(decodeURIComponent(fragment)), link[1]);
        }
      }
    }
    const browser = await launch();
    try {
      await check(browser, root);
      console.log('PASS portable skill, offline starter, reference snippet, app state, destroy');
    } finally { await browser.close(); }
  } finally {
    fs.rmSync(temp, {recursive:true,force:true});
  }
}
main().catch(err => { console.error(err); process.exitCode=1; });
