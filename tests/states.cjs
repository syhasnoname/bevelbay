// node tests/states.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine, launch, viewport} = require('./browser.cjs');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../skills/bevelbay'));
const theme = readFileSync(path.join(root, 'assets/themes/teal98/theme.css'), 'utf8');

const fixture = `<!doctype html><html lang="en">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body { margin: 0; }
  form, fieldset { display: grid; grid-template-columns: minmax(0, 1fr); gap: 5px; }
  form { width: min(320px, 100%); }
  fieldset { min-width: 0; }
</style>
<form class="rui98">
  <label for="code">Reference</label>
  <input class="rui-field" id="code" name="code" value="A-17" readonly>
  <label for="email">Email</label>
  <input class="rui-field" id="email" name="email" type="email" required aria-describedby="hint">
  <small id="hint" class="rui-hint">Contact address</small>
  <small id="error" class="rui-error" hidden>Invalid address</small>
  <button class="rui-btn" id="toggle" type="button" aria-pressed="false">Notify</button>
  <button class="rui-btn" id="save">Save</button>
  <button class="rui-btn" id="disabled" type="button" disabled>Unavailable</button>
  <button class="rui-btn" id="selected" type="button" aria-pressed="true" disabled>Subscribed</button>
  <fieldset disabled>
    <legend>Archive</legend>
    <input class="rui-field" id="locked" name="locked" value="A-16" aria-label="Previous">
    <button class="rui-btn" id="inherited" type="button" aria-pressed="true">Subscribed</button>
  </fieldset>
  <div id="local"><button type="button">Plain</button><input aria-invalid="true"><small>Hint</small></div>
</form>
<aside>
  <button class="rui-btn" aria-pressed="true">Host</button>
  <input class="rui-field" aria-invalid="true"><span class="rui-error">Error</span><small class="rui-hint">Hint</small>
</aside></html>`;

const host = page => page.locator('#local *,aside *').evaluateAll(nodes => nodes.map(el => {
  const s = getComputedStyle(el);
  return [s.font, s.padding, s.border, s.borderRadius, s.background, s.boxShadow, s.color, s.display, s.overflowWrap];
}));

// Exclude the focus outline so it cannot stand in for a pressed or invalid indicator.
const paint = el => el.evaluate(node => {
  const s = getComputedStyle(node);
  // Forced colors can change the native border color on focus. Keep the line style.
  return [s.backgroundColor, s.color, s.borderStyle, s.borderWidth, s.boxShadow, s.textShadow, s.padding];
});

async function focused(el) {
  assert(await el.evaluate(node => document.activeElement === node && node.matches(':focus-visible') &&
    getComputedStyle(node).outlineStyle !== 'none'), 'Missing keyboard focus on ' + await el.getAttribute('id'));
}

async function setup(page) {
  await page.setContent(fixture);
  await page.locator('form').evaluate(form => {
    const email = form.elements.email;
    const error = form.querySelector('#error');
    const toggle = form.querySelector('#toggle');
    function report(bad) {
      email.setAttribute('aria-invalid', String(bad));
      email.setAttribute('aria-describedby', bad ? 'hint error' : 'hint');
      error.hidden = !bad;
    }
    email.oninvalid = () => report(true);
    email.oninput = () => report(false);
    toggle.onclick = () => toggle.setAttribute('aria-pressed', String(toggle.getAttribute('aria-pressed') !== 'true'));
    window.saves = [];
    form.onsubmit = event => {
      event.preventDefault();
      window.saves.push(Object.fromEntries(new FormData(form)));
    };
  });
  const before = await host(page);
  await page.addStyleTag({content:theme});
  assert.deepEqual(await host(page), before, 'Unselected host controls changed');
  assert(await page.locator('#error').isHidden());
  const email = page.locator('#email');
  assert(await email.evaluate(el => el.matches(':invalid') && el.validity.valueMissing));
  const untouched = await paint(email);
  await email.evaluate(el => { el.required = false; });
  assert.deepEqual(await paint(email), untouched, 'Pristine required input already looks invalid');
  await email.evaluate(el => { el.required = true; });
  for (const id of ['code','locked']) {
    const field = page.locator('#' + id);
    const normal = await paint(field);
    await field.evaluate(el => el.setAttribute('aria-invalid', 'true'));
    assert.deepEqual(await paint(field), normal, 'Non-editable input received an error indicator');
  }
  assert(await page.locator('#locked').evaluate(el => !el.disabled && el.matches(':disabled')));
  assert.notDeepEqual(await paint(page.locator('#code')), await paint(page.locator('#locked')),
    'Read-only field looks disabled');
  assert.deepEqual(await paint(page.locator('#selected')), await paint(page.locator('#inherited')));
  assert.notDeepEqual(await paint(page.locator('#selected')), await paint(page.locator('#disabled')),
    'Disabled toggle lost its selection');
}

async function keyboard(page) {
  const code = page.locator('#code');
  const email = page.locator('#email');
  const toggle = page.locator('#toggle');
  const save = page.locator('#save');
  const key = k => page.keyboard.press(k);
  await key('Tab');
  await focused(code);
  await key('ControlOrMeta+a');
  assert.equal(await code.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd)), 'A-17');
  await key('x');
  assert.equal(await code.inputValue(), 'A-17');
  await key('Tab');
  await focused(email);
  const normal = await paint(email);
  await key('Enter');
  await focused(email);
  assert.deepEqual(await page.evaluate(() => window.saves), []);
  assert.equal(await email.getAttribute('aria-describedby'), 'hint error');
  assert(await page.locator('#error').isVisible());
  const invalid = await paint(email);
  assert.notDeepEqual(invalid, normal, 'Focus concealed the error indicator');
  await key('Tab');
  await focused(toggle);
  assert.deepEqual(await paint(email), invalid, 'Error indicator lost on blur');
  const off = await paint(toggle);
  await key('Space');
  await focused(toggle);
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
  const on = await paint(toggle);
  assert.notDeepEqual(on, off);
  await key('Tab');
  await focused(save);
  assert.deepEqual(await paint(toggle), on, 'Toggle lost its pressed appearance on blur');
  await key('Tab');
  assert(await page.locator('#local button').evaluate(el => el === document.activeElement));
  for (const el of [save, toggle, email]) { await key('Shift+Tab'); await focused(el); }
  await page.keyboard.insertText('reader@example.org');
  assert(await page.locator('#error').isHidden());
  assert.equal(await email.getAttribute('aria-describedby'), 'hint');
  assert.deepEqual(await paint(email), normal);
  await key('Enter');
  assert.deepEqual(await page.evaluate(() => window.saves), [{code:'A-17', email:'reader@example.org'}]);
}

async function mouse(page) {
  for (const id of ['toggle','disabled','selected','inherited']) {
    const el = page.locator('#' + id);
    await el.scrollIntoViewIfNeeded();
    const box = await el.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const before = await paint(el);
    await page.mouse.down();
    const down = await paint(el);
    assert.deepEqual(await el.boundingBox(), box, id + ' moved while pressed');
    await page.mouse.up();
    if (id === 'toggle') {
      assert.notDeepEqual(down, before, 'No momentary feedback');
      assert.notDeepEqual(await paint(el), down, 'Persistent selection looks like a momentary press');
      assert.equal(await el.getAttribute('aria-pressed'), 'true');
    } else assert.deepEqual(down, before, 'Disabled button reacted to pointer down');
  }
}

async function wrapping(page) {
  const failures = await page.evaluate(() => {
    const failures = [];
    for (const id of ['hint','error','save','email']) {
      const el = document.getElementById(id);
      el.hidden = true;
      if (el.getClientRects().length) failures.push(id + ' ignores hidden');
      el.hidden = false;
      if (id !== 'email') el.append('LongText'.repeat(12) + '校对文字'.repeat(10));
      if (!el.offsetHeight || el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) failures.push(id);
    }
    const form = document.querySelector('form');
    if (form.scrollWidth > form.clientWidth + 1) failures.push('form');
    return failures;
  });
  assert.deepEqual(failures, []);
}

async function run(browser, width, touch, forced = false) {
  const page = await browser.newPage(viewport(width, width === 320 ? 568 : 800, touch));
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => errors.push(r.url()));
  try {
    if (forced) {
      await page.emulateMedia({forcedColors:'active'});
      assert(await page.evaluate(() => matchMedia('(forced-colors: active)').matches));
    }
    await setup(page);
    if (touch) {
      const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
      if (coarse || width <= 480) {
        const small = await page.locator('form .rui-btn,form .rui-field').evaluateAll(nodes =>
          nodes.filter(el => Math.min(el.offsetWidth, el.offsetHeight) < 44).map(el => el.id));
        assert.deepEqual(small, [], 'Small touch targets');
      } else console.log('SKIP', engine, 'coarse pointer simulation unavailable');
      await page.locator('#toggle').tap();
      assert.equal(await page.locator('#toggle').getAttribute('aria-pressed'), 'true');
      await page.locator('#save').tap();
      assert(await page.locator('#error').isVisible());
    } else {
      await keyboard(page);
      await page.locator('#toggle').evaluate(el => el.setAttribute('aria-pressed', 'false'));
      await mouse(page);
    }
    await wrapping(page);
    assert.deepEqual(errors, []);
    console.log('PASS', engine, 'states', width, touch ? 'touch' : 'keyboard/mouse', forced ? 'forced colors' : '');
  } finally { await page.close(); }
}

async function editor(browser, lang, width, touch) {
  const other = lang === 'en' ? 'zh-CN' : 'en';
  const page = await browser.newPage({...viewport(width, width === 320 ? 568 : 800, touch), locale:other});
  const asset = name => pathToFileURL(path.join(root, 'assets', name)).href;
  const entry = asset('examples/states.html') + '?lang=' + lang;
  const files = [entry, asset('themes/teal98/theme.css'), asset('examples/states.css'),
    asset('locales/language.js'), asset('examples/states.js')];
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', req => errors.push(req.url()));
  page.on('request', req => { if (!files.includes(req.url())) errors.push(req.url()); });
  const at = id => page.locator('#' + id);
  const key = k => page.keyboard.press(k);
  const title = at('title');
  const favorite = at('favorite');
  const reset = at('restore');
  const initial = lang === 'en' ? 'Dusk at North Point' : '北岬暮色';
  async function tab(id, back = false) {
    await key(back ? 'Shift+Tab' : 'Tab');
    await focused(at(id));
  }
  async function layout() {
    const issues = await page.evaluate(touch => [...document.querySelectorAll(
      'html,header,main,form,figure,figcaption,.actions,button,input,output,.rui-hint,.rui-error'
    )].filter(el => (!el.matches('input') && el.scrollWidth > el.clientWidth + 1) ||
      (touch && el.matches('input,button') && Math.min(el.offsetWidth, el.offsetHeight) < 44))
      .map(el => el.id || el.tagName), touch);
    assert.deepEqual(issues, [], 'Editor layout');
  }
  async function error(visible) {
    assert.equal(await at('title-error').isVisible(), visible);
    assert.equal(await title.getAttribute('aria-invalid') === 'true', visible);
    assert.equal(await title.getAttribute('aria-describedby'), visible ? 'title-hint title-error' : 'title-hint');
    await layout();
  }
  try {
    await page.goto(entry);
    assert.deepEqual(await page.evaluate(() => [...document.styleSheets].map(s => s.href)), files.slice(1,3));
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.equal(await page.locator('header .rui98, .rui98 header, figure .rui98').count(), 0);
    assert.equal(await at('caption').textContent(), initial);
    assert.equal(await title.inputValue(), initial);
    assert(await reset.isDisabled());
    assert(!(await at('photo-id').isEditable()));
    await error(false);
    if (touch) await at('help').tap();
    else { await tab('help'); await key('Space'); }
    assert(await at('guide').isVisible());
    assert.equal(await at('help').getAttribute('aria-expanded'), 'true');
    if (!touch) { await tab('language'); await tab('photo-id'); await tab('title'); }
    for (const invalid of ['', '   ']) {
      await title.fill(invalid);
      if (touch) await at('save').tap();
      else await key('Enter');
      await error(true);
      assert(await title.evaluate(el => document.activeElement === el && !el.validity.valid));
      assert.equal(await at('caption').textContent(), initial);
    }
    const message = await at('title-error').textContent();
    if (touch) await at('language').tap();
    else { await tab('photo-id', true); await tab('language', true); await key('Enter'); }
    assert.equal(await page.locator('html').getAttribute('lang'), other);
    assert.notEqual(await at('title-error').textContent(), message);
    await error(true);
    assert.equal(await title.inputValue(), '   ');
    const edit = '灯塔 <July> ' + 'Shoreline'.repeat(8);
    await title.fill(edit);
    await error(false);
    if (touch) await favorite.tap();
    else { await tab('favorite'); await key('Space'); }
    assert.equal(await favorite.getAttribute('aria-pressed'), 'true');
    assert(await at('star').isHidden());
    assert(await reset.isEnabled());
    if (touch) await at('save').tap();
    else { await tab('save'); await key('Enter'); }
    assert.equal(await at('caption').textContent(), edit);
    assert(await at('star').isVisible());
    assert.match(await at('status').textContent(), /BAY-98-0724/);
    assert(await reset.isDisabled());
    await layout();
    if (touch) { await favorite.tap(); await at('language').tap(); }
    else {
      await tab('favorite', true); await key('Space');
      for (const id of ['title','photo-id','language']) await tab(id, true);
      await key('Enter');
    }
    assert.equal(await title.inputValue(), edit);
    assert.equal(await favorite.getAttribute('aria-pressed'), 'false');
    await title.fill('Draft');
    if (touch) await reset.tap();
    else { for (const id of ['favorite','save','restore']) await tab(id); await key('Enter'); }
    assert.equal(await title.inputValue(), edit);
    assert.equal(await favorite.getAttribute('aria-pressed'), 'true');
    assert(await title.evaluate(el => el === document.activeElement));
    assert(await reset.isDisabled());
    await page.reload();
    assert.equal(await title.inputValue(), initial);
    assert(await at('star').isHidden());
    assert.deepEqual(errors, []);
    console.log('PASS', engine, 'photo editor', lang, width, touch ? 'touch' : 'keyboard');
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    await run(browser, 1280, false);
    await run(browser, 320, false);
    await run(browser, 768, true);
    await run(browser, 320, true);
    if (engine === 'chromium') await run(browser, 320, false, true);
    for (const lang of ['en','zh-CN']) {
      await editor(browser, lang, 1280, false);
      await editor(browser, lang, 320, true);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
