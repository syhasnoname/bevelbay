const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { launch, engine } = require('../../tests/browser.cjs');

const entry = process.env.WEBSITE_URL || pathToFileURL(__dirname + '/../../dist/website/index.html').href;

// IME and previously handled arrow keys must leave the highlighted item alone.
async function checkMenuKeys(first) {
  await first.focus();
  assert.ok(await first.evaluate(item => {
    for (const init of [{isComposing: true}, {keyCode: 229}, {handled: true}]) {
      const event = new KeyboardEvent('keydown', {key:'ArrowUp', bubbles:true, cancelable:true, ...init});
      if (init.handled) event.preventDefault();
      item.dispatchEvent(event);
      if (document.activeElement !== item || event.defaultPrevented !== !!init.handled) return false;
    }
    return true;
  }), 'Start menu should ignore composition and handled keys');
  await first.press('ArrowUp');
}

module.exports = {assert, launch, engine, entry, checkMenuKeys};
