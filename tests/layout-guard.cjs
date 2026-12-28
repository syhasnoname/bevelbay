// node tests/layout-guard.cjs [Skill directory] — local styling in an asymmetric host.
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {engine, launch, viewport} = require('./browser.cjs');
const {capture, compare} = require('../evals/benchmark/layout.cjs');

const root = process.argv[2] || join(__dirname, '../skills/bevelbay');
const css = file => readFileSync(join(root, 'assets/themes/teal98', file), 'utf8');
const anchors = ['header', 'main', 'aside', '#pass', '#tour', 'p', 'label[for=guest]',
  '#guest', 'label[for=time]', '#time', '#book', 'output', '#count', '#next'];
const copy = {
  en: ['Museum tours', 'Member', 'Join a guided walk through the permanent collection and the new exhibition in the east gallery. Meet at the information desk ten minutes before departure.',
    'Visitor', 'Start time', 'Reserve', 'Booked', 'Directions'],
  'zh-CN': ['博物馆导览', '会员', '本次讲解从常设展厅出发，经过二楼回廊，最后到达东馆新展厅。请提前十分钟到服务台集合，工作人员会按预约顺序发放讲解器。',
    '参观人', '出发时间', '预约', '已预约', '交通指南']
};

// Both host versions exist before styling. Only one specifies a select box size.
function host(lang, sized) {
  const [title, member, details, guest, time, book, total, next] = copy[lang];
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <style>
    * { box-sizing: border-box }
    body { font: 16px/1.4 system-ui, sans-serif; --tap: 44px; --slot: 3rem }
    main, form, aside, div { display: grid; gap: .5rem }
    form, aside { min-width: 0; align-content: start; padding: .75rem; border: 1px solid }
    p { margin: 0 }
    div { grid-template-columns: 1fr auto; align-items: center }
    input, button, select {
      min-width: 0; width: 100%; font: inherit; background: white;
      border: 1px solid; min-height: var(--tap)
    }
    input, button, .sized select { block-size: var(--slot) }
    select { padding-block: 1rem }
    .sized select { padding-block: .25rem }
    @media (min-width: 42rem) {
      body { --slot: 3.25rem }
      main { grid-template-columns: 1fr 2fr }
    }
  </style>
  <header>${title}</header>
  <main>
    <aside><label for="pass">${member}</label><input id="pass"></aside>
    <form id="tour" class="${sized ? 'sized' : ''}">
      <p>${details}</p>
      <label for="guest">${guest}</label><input id="guest" name="guest" required>
      <label for="time">${time}</label>
      <select id="time" name="time"><option>10:00</option><option>14:00</option></select>
      <div><button id="book">${book}</button><output>${total} <span id="count">0</span></output></div>
    </form>
  </main>
  <a id="next" href="#tour">${next}</a>
  <script>
    document.querySelector('form').onsubmit = event => {
      event.preventDefault();
      const count = document.querySelector('#count');
      count.textContent = Number(count.textContent) + 1;
    };
  </script></html>`;
}

async function themeSelect(page) {
  await page.addStyleTag({content:css('forms.css')});
  // Keep the host minimum. Any definite size still comes from the host.
  await page.addStyleTag({content:'#tour .rui-select { min-height: var(--tap) }'});
  await page.locator('#time').evaluate(el => el.classList.add('rui-select'));
}

async function styleTour(page, sized) {
  await page.addStyleTag({content:css('theme.css')});
  await page.evaluate(() => {
    document.querySelector('#tour').classList.add('rui98');
    document.querySelector('#guest').classList.add('rui-field');
    document.querySelector('#book').classList.add('rui-btn');
  });
  // With approval to leave the auto-sized select native, omit its class and CSS.
  if (sized) await themeSelect(page);
}

async function exercise(page, context) {
  await page.fill('#pass', 'M7');
  const tab = async selector => {
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), selector);
  };
  await tab('guest');
  await page.keyboard.type('Sam');
  await tab('time');
  assert.equal(await page.textContent('#count'), '0');
  const ready = await capture(page, anchors, context + ' ready');
  await page.selectOption('#time', '14:00');
  await tab('book');
  await page.keyboard.press('Enter');
  assert.equal(await page.textContent('#count'), '1');
  await tab('next');
  const booked = await capture(page, anchors, context + ' booked');
  const styles = await page.evaluate(() => {
    const fields = Object.fromEntries(new FormData(document.querySelector('form')));
    const appearance = id => {
      const c = getComputedStyle(document.querySelector(id));
      return [c.appearance, c.backgroundImage, c.boxShadow, c.font, c.padding, c.border];
    };
    return {fields, pass:document.querySelector('#pass').value, outside:appearance('#pass'),
      time:appearance('#time'), guest:appearance('#guest'), button:appearance('#book'),
      overflow:document.documentElement.scrollWidth > innerWidth};
  });
  assert.deepEqual(styles.fields, {guest:'Sam', time:'14:00'});
  assert.equal(styles.pass, 'M7');
  assert.equal(styles.overflow, false);
  for (const id of ['#guest','#time','#book']) assert.ok(booked.rects[id][3] >= 44, id);
  return {ready, booked, styles};
}

async function check(page, width, lang, sized) {
  const context = [engine, width, lang, sized ? 'slot' : 'auto'].join(' ');
  const html = host(lang, sized);
  await page.setContent(html);
  const before = await exercise(page, context);
  await page.setContent(html);
  await styleTour(page, sized);
  const after = await exercise(page, context);
  for (const state of ['ready','booked']) assert.deepEqual(compare(before[state], after[state]), [], context);
  assert.deepEqual(after.styles.outside, before.styles.outside);
  for (const key of ['guest','button']) assert.notEqual(after.styles[key][2], 'none');
  const height = before.booked.rects['#time'][3];
  const detect = async () => compare(before.booked, await capture(page, anchors, context + ' booked'));
  const delta = (diff, id, field) => diff.find(d => d.selector === id && d.field === field)?.delta;
  let fault;
  if (sized) {
    assert.equal(height, before.booked.rects['#guest'][3]);
    assert.equal(after.styles.time[0], 'none');
    assert.match(after.styles.time[1], /gradient/);
    // Equal implicit rows can grow the shorter, unrelated card when stacked.
    if (width === 320) {
      await page.addStyleTag({content:'main { grid-auto-rows: 1fr }'});
      const diff = await detect();
      fault = {asideGrowth:delta(diff, 'aside', 'height'), nextShift:delta(diff, '#next', 'y')};
      assert.ok(fault.asideGrowth > 0 && fault.nextShift > 0);
    } else {
      await page.addStyleTag({content:'output { position: relative; top: 1px }'});
      fault = {counterShift:delta(await detect(), '#count', 'y')};
      assert.equal(fault.counterShift, 1);
    }
  } else {
    assert.ok(height > 44);
    assert.notEqual(before.styles.time[0], 'none');
    assert.deepEqual(after.styles.time, before.styles.time);
    // Negative control: preserving only the minimum can move the counter and the next link.
    await themeSelect(page);
    const diff = await detect();
    assert.equal(await page.locator('#time').evaluate(el => getComputedStyle(el).minHeight), '44px');
    fault = {selectChange:delta(diff, '#time', 'height'), counterShift:delta(diff, '#count', 'y'),
      nextShift:delta(diff, '#next', 'y')};
    assert.ok(fault.selectChange < 0 && fault.counterShift < 0 && fault.nextShift < 0);
  }
  await page.addStyleTag({content:'#next { visibility: hidden }'});
  await assert.rejects(detect(), /#next: anchor is not visible/);
  console.log('PASS', context, 'select height', height, 'caught', JSON.stringify(fault));
}

(async () => {
  const browser = await launch();
  try {
    console.log(engine, browser.version());
    for (const width of [320,1180]) {
      const page = await browser.newPage(viewport(width, 900));
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('request', req => errors.push(req.url()));
      page.setDefaultTimeout(4000);
      for (const lang of Object.keys(copy)) {
        for (const sized of [true,false]) await check(page, width, lang, sized);
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
