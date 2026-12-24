// Replay the generated T5 form using only the two stylesheets it copied.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine, launch, viewport} = require('../tests/browser.cjs');

const fixture = path.join(__dirname, 'fixtures/delivery/index.html');
const generated = path.join(__dirname, 'selection/delivery.html.txt');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../skills/bevelbay'));

async function exercise(page, file, touch) {
  await page.goto(pathToFileURL(file).href);
  const press = el => touch ? el.tap() : el.click();
  const styles = await page.evaluate(() => {
    const signature = selector => {
      const css = getComputedStyle(document.querySelector(selector));
      return [css.font, css.color, css.backgroundColor, css.border, css.borderRadius, css.boxShadow, css.padding];
    };
    return {
      neighbors: ['body','h1','#help','#tips'].map(signature),
      panel: ['form', 'fieldset', 'select','input','form button'].map(signature),
      business: document.querySelector('script').textContent
    };
  });
  const button = name => page.getByRole('button', {name, exact:true});
  const enabled = page.getByRole('checkbox');
  const frequency = page.getByRole('combobox');
  const output = page.locator('output');
  assert(await enabled.isChecked());
  assert(await frequency.evaluate(el => el.required));
  assert.deepEqual(await page.getByRole('progressbar').evaluate(el => [el.value, el.max]), [2,7]);
  await press(page.getByRole('radio', {name:'完整版'}));
  await frequency.selectOption('daily');
  await press(button('保存'));
  assert.equal(await output.innerText(), '1/full/daily');
  if (touch) await enabled.tap();
  else await enabled.press('Space');
  assert(await frequency.isDisabled());
  await press(button('保存'));
  assert.equal(await output.innerText(), '2/full/off');
  const help = button('如何退订');
  await press(help);
  assert(await page.locator('#tips').isVisible());
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await press(help);
  assert(!await page.locator('#tips').isVisible());
  return styles;
}

async function check(browser, file, width) {
  const touch = width <= 360;
  const page = await browser.newPage(viewport(width, 800, touch));
  const faults = [];
  page.setDefaultTimeout(4000);
  page.on('requestfailed', req => faults.push(req.url()));
  page.on('request', req => { if (!req.url().startsWith('file:')) faults.push(req.url()); });
  page.on('pageerror', error => faults.push(error.message));
  const before = await exercise(page, fixture, touch);
  const after = await exercise(page, file, touch);
  assert.deepEqual(after.neighbors, before.neighbors);
  assert.notDeepEqual(after.panel, before.panel);
  assert.equal(after.business, before.business);
  assert.equal(await page.locator('script[src],.rui-desktop').count(), 0);
  assert.deepEqual(faults, []);
  await page.close();
  console.log('PASS T5', engine, width);
}

(async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bevelbay-t5-'));
  try {
    // Keep the captured webpage unchanged, including its original relative URLs.
    const css = 'assets/themes/win98';
    const source = path.join(root, 'assets/themes/teal98');
    fs.mkdirSync(path.join(temp, css), {recursive:true});
    for (const name of ['theme.css', 'forms.css']) {
      fs.copyFileSync(path.join(fs.existsSync(source) ? source : path.join(root, css), name), path.join(temp, css, name));
    }
    const file = path.join(temp, 'index.html');
    fs.copyFileSync(generated, file);
    const browser = await launch();
    try {
      for (const width of [1280,768,360,320]) await check(browser, file, width);
    } finally { await browser.close(); }
  } finally { fs.rmSync(temp, {recursive:true, force:true}); }
})().catch(error => {console.error(error); process.exitCode = 1;});
