// node tests/ime.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine, launch, viewport} = require('./browser.cjs');

const examples = resolve(process.argv[2] || 'skills/bevelbay', 'assets/examples');
const list = '[role=listbox]';
const tree = '[role=tree]';
const arrows = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];

async function focused(page, selector) {
  assert(await page.evaluate(s => document.activeElement.matches(s), selector), 'Expected focus on ' + selector);
}

// Only the boundary signals are synthetic. Ordinary keys below must still work after them.
async function ignored(page, ...keys) {
  const failure = await page.evaluate(keys => {
    const target = document.activeElement;
    const before = document.body.innerHTML;
    const top = target.scrollTop;
    for (const key of keys) {
      for (const init of [{keyCode:229}, {isComposing:true}, {keyCode:229, isComposing:true},
                         {ctrlKey:true}, {handled:true}]) {
        for (const repeat of key === 'Enter' ? [false, true] : [false]) {
          const event = new KeyboardEvent('keydown', {key, code:key, bubbles:true, cancelable:true, repeat, ...init});
          if (init.handled) event.preventDefault();
          let bubbled = false;
          document.addEventListener('keydown', e => { bubbled = e === event; }, {once:true});
          target.dispatchEvent(event);
          const {keyCode, isComposing, defaultPrevented} = event;
          const moved = target !== document.activeElement || target.scrollTop !== top;
          const changed = document.body.innerHTML !== before;
          if ((init.keyCode && keyCode !== init.keyCode) || isComposing !== !!init.isComposing ||
              defaultPrevented !== !!init.handled || !bubbled || moved || changed) {
            return {key, repeat, init, keyCode, isComposing, defaultPrevented, bubbled, moved, changed};
          }
        }
      }
    }
    return null;
  }, keys);
  assert.equal(failure, null);
}

async function menu(page) {
  const file = '.rui-menu-group > [data-copy=file]';
  await page.focus(file);
  await ignored(page, ...arrows, 'Enter');
  await page.keyboard.press('ArrowDown');
  await focused(page, '.rui-menu [data-command=open]');
  await ignored(page, ...arrows, 'Escape', 'Enter');
  await page.keyboard.press('Escape');
  await focused(page, file);
  await page.keyboard.press('Enter');
  await focused(page, '.rui-menu [data-command=open]');
  await page.keyboard.press('Space');
  await focused(page, 'dialog[open] #close');
}

async function folders(page) {
  await page.focus(tree);
  await ignored(page, ...arrows);
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.getAttribute('[data-active=true]', 'data-id'), 'winter');
  assert.equal(await page.getAttribute('[aria-selected=true]', 'data-id'), 'summer');
  await ignored(page, 'Enter');
  await page.keyboard.press('Enter');
  assert.equal(await page.getAttribute('[aria-selected=true]', 'data-id'), 'winter');
  assert(await page.isDisabled('#open'));
}

async function preview(page, destination, close) {
  await page.focus(list);
  await ignored(page, 'Enter');
  await page.keyboard.press('Enter');
  await focused(page, destination);
  await ignored(page, 'Enter', 'Escape');
  await page.keyboard.press(close);
  await focused(page, list);
}

async function inbox(page) {
  await page.focus(list);
  await ignored(page, 'Enter');
  await page.keyboard.press('Enter');
  await focused(page, 'article');
  await ignored(page, 'Escape');
  await page.keyboard.press('Escape');
  await focused(page, list);
}

async function folderExit(page) {
  await page.focus(tree);
  await ignored(page, 'Escape');
  await page.keyboard.press('Escape');
  await focused(page, list);
}

async function search(page) {
  await page.focus(list);
  await ignored(page, 'Enter');
  assert.equal(await page.innerText('#confirmed'), '0');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  assert.equal(await page.innerText('#confirmed'), '1');
  await page.keyboard.press('Enter');
  assert.equal(await page.innerText('#confirmed'), '2');
}

const cases = [
  ['commands', 'menu', menu],
  ['folders', 'tree', folders],
  ['commands', 'preview', page => preview(page, 'dialog[open] #close', 'Enter')],
  ['files', 'preview', page => preview(page, '[data-command=back]', 'Escape')],
  ['inbox', 'read', inbox],
  ['inbox', 'leave tree', folderExit],
  ['mail-search', 'confirmation count', search]
];

(async () => {
  const browser = await launch();
  try {
    for (const [name, action, test] of cases) {
      const page = await browser.newPage(viewport(1280, 820));
      page.setDefaultTimeout(4000);
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      page.on('requestfailed', request => errors.push(request.url()));
      try {
        await page.goto(pathToFileURL(resolve(examples, name + '.html')).href + '?lang=en');
        await test(page);
        assert.deepEqual(errors, []);
        console.log('PASS', engine, name, action);
      } catch (err) {
        console.error('FAIL', engine, name, action, err.message);
        process.exitCode = 1;
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
