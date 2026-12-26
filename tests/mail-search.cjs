// node tests/mail-search.cjs [path to an extracted bevelbay Skill]
const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {engine, launch, viewport} = require('./browser.cjs');

const root = resolve(process.argv[2] || join(__dirname, '../skills/bevelbay'), 'assets');
const asset = path => pathToFileURL(join(root, path)).href;
const entry = asset('examples/mail-search.html');
const resources = [
  'themes/teal98/theme.css', 'themes/teal98/tools.css', 'themes/teal98/collections.css',
  'examples/mail-search.css', 'locales/language.js', 'components/list.js', 'examples/mail-search.js'
].map(asset);

async function layout(page, stacked) {
  const measured = await page.evaluate(() => {
    const list = document.querySelector('#list').getBoundingClientRect();
    const article = document.querySelector('#reading').getBoundingClientRect();
    return {
      stacked: article.top >= list.bottom - 1,
      beside: article.left >= list.right - 1 && article.top < list.bottom,
      overflow: [...document.querySelectorAll('html,main,#list,#reading,#footer')]
        .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.id || el.tagName)
    };
  });
  assert.deepEqual(measured, {stacked, beside:!stacked, overflow:[]});
}

async function readingFocus(article) {
  const edge = await article.evaluate(el => {
    const css = getComputedStyle(el);
    const forced = matchMedia('(forced-colors: active)').matches;
    return {forced, width:parseFloat(css.outlineWidth), offset:parseFloat(css.outlineOffset)};
  });
  // Scrolling text can reach either edge of the article, even with padding.
  assert(edge.width >= (edge.forced ? 2 : 1) && edge.offset >= 0,
    'Reading focus must stay outside the text: ' + JSON.stringify(edge));
}

async function shortWindow(browser, height, embedded = false) {
  const page = await browser.newPage(viewport(embedded ? 960 : 624, height));
  const article = page.locator('#reading');
  // At 672 and 410 the article is 402px wide in both layouts.
  const [wide, narrow] = embedded ? [672, 410] : [600, 599];
  const resize = async width => {
    if (embedded) await page.locator('main').evaluate((el,w) => el.style.maxWidth = w + 'px', width + 8);
    else await page.setViewportSize({width:width + 24, height});
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  };
  const state = () => article.evaluate(el => {
    const box = el.getBoundingClientRect();
    return {focused:document.activeElement === el, top:box.top, bottom:box.bottom,
      width:box.width, scroll:el.scrollTop};
  });
  try {
    await page.goto(entry + '?lang=en');
    await resize(wide);
    const query = embedded ? 'postcard' : 'pier';
    await page.locator('#query').fill(query);
    const move = embedded ? [] : ['ArrowDown','ArrowDown'];
    for (const key of ['Tab','Tab',...move,'Enter','Tab']) await page.keyboard.press(key);
    if (embedded) await article.evaluate(el => el.scrollTop = 42);
    const before = await state();
    assert(before.focused && before.bottom > 0 && before.top < height);
    await resize(narrow);
    const after = await state();
    assert(after.focused && after.top >= 1 && after.bottom <= height - 1,
      'Focused message moved out of view when stacking: ' + JSON.stringify(after));
    if (embedded) {
      assert.equal(after.width, before.width);
      assert.equal(after.scroll, 42);
    }
    assert.equal(await page.locator('#query').inputValue(), query);
    assert.equal(await page.locator('#confirmed').innerText(), '1');
    assert.match(await article.innerText(), embedded ? /M-06/ : /M-03/);
    await page.evaluate(() => scrollTo(0, 0));
    await resize(narrow - 1);
    assert.equal(await page.evaluate(() => scrollY), 0, 'Respect manual scrolling away from the message');
    await page.locator('#query').focus();
    await resize(wide);
    await resize(narrow);
    assert.equal(await page.evaluate(() => scrollY), 0, 'Do not scroll the focused search field away');
    console.log(engine, embedded ? 'host' : 'viewport', height, 'mail-search short window passed');
  } finally { await page.close(); }
}

async function run(browser, width, height, touch, lang) {
  const other = lang === 'en' ? 'zh-CN' : 'en';
  const page = await browser.newPage({...viewport(width,height,touch),locale:other});
  page.setDefaultTimeout(3500);
  const url = entry + '?lang=' + lang;
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(request.url()));
  page.on('request', request => {
    if (request.url() !== url && !resources.includes(request.url())) errors.push(request.url());
  });
  const list = page.locator('#list');
  const rows = list.getByRole('option');
  const selected = list.getByRole('option',{selected:true});
  const query = page.locator('#query');
  const article = page.locator('#reading');
  const key = name => page.keyboard.press(name);
  const activate = id => touch ? page.locator('#'+id).tap() : page.locator('#'+id).click();
  const focus = async id => assert.equal(await page.evaluate(() => document.activeElement.id), id);
  const order = () => rows.evaluateAll(nodes => nodes.map(el => el.dataset.id));
  const confirmations = () => page.locator('#confirmed').innerText();
  async function checkMessage(locale, revised) {
    const en = locale === 'en';
    assert.equal(await page.locator('html').getAttribute('lang'),locale);
    assert.equal(await query.inputValue(),'pier');
    assert.equal(await rows.count(),5);
    assert.equal(await selected.getAttribute('data-id'),'M-03');
    assert.equal(await selected.getAttribute('id'),await list.getAttribute('aria-activedescendant'));
    assert.equal(await page.locator('#count').innerText(), en ? '5 matches' : '5 封来信');
    assert.equal(await page.locator('#selection').innerText(), en ? 'Selected M-03 · Yao Song' : '已选 M-03 · 宋遥');
    const message = await article.innerText();
    assert.match(message,/M-03/);
    assert(message.includes(en ? 'Yao Song' : '宋遥'));
    assert(message.includes(revised ? (en ? '7:00' : '晚上七点') : (en ? '6:30' : '六点半')));
    if (revised) assert.doesNotMatch(message,/6:30|六点半/);
  }
  try {
    await page.goto(url);
    const loaded = await page.locator('link[rel=stylesheet],script[src]').evaluateAll(nodes =>
      nodes.map(el => el.href || el.src));
    assert.deepEqual(loaded,resources);
    assert.equal(await page.getByRole('article',{name:lang==='en'?'Reading pane':'阅读区'}).count(),1);
    assert.equal(await article.getAttribute('tabindex'),'0');
    assert.equal(await page.locator('#footer strong').innerText(),'PIER 07');
    assert.equal(await confirmations(),'0');
    assert.equal(await selected.getAttribute('data-id'),'M-01');
    assert.match(await article.innerText(),/M-01/);
    await query.fill('pier');
    await focus('query');
    assert.deepEqual(await order(),['M-01','M-02','M-03','M-04','M-05']);
    const subject = lang === 'en' ? 'Saturday’s pier screening' : '周六的码头放映会';
    assert.equal(await list.getByText(subject,{exact:true}).count(),2);
    if (touch) await list.getByRole('option',{name:/M-03/}).tap();
    else {
      await key('Tab');
      await focus('clear');
      await key('Tab');
      await focus('list');
      await key('ArrowDown');
      assert.match(await article.innerText(),/M-02/);
      await key('ArrowDown');
    }
    await focus('list');
    await checkMessage(lang,false);
    await layout(page,width < 500);
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal(await confirmations(),'1');
    await focus('list');
    await key('Tab');
    await focus('reading');
    await readingFocus(article);
    if (engine === 'chromium') {
      await page.emulateMedia({forcedColors:'active'});
      await readingFocus(article);
      await page.emulateMedia({forcedColors:'none'});
    }
    await key('Shift+Tab');
    await focus('list');
    await activate('refresh');
    await checkMessage(lang,true);
    assert.deepEqual(await order(),['M-01','M-03','M-02','M-04','M-05']);
    await activate('language');
    await checkMessage(other,true);
    await layout(page,width < 500);
    if (!touch) {
      // Narrow the host, leaving the browser viewport unchanged.
      await query.focus();
      await page.locator('main').evaluate(el => el.style.maxWidth = '296px');
      await layout(page,true);
      await focus('query');
      await page.locator('main').evaluate(el => el.style.removeProperty('max-width'));
      await layout(page,false);
    }
    const label = list.getByRole('option',{name:/M-05/});
    if (touch) await label.tap();
    else await label.click();
    assert((await article.innerText()).includes('<Pier & Light II>'));
    assert.equal(await article.locator('pier').count(),0);
    await query.fill('no-mail-0987654321');
    await focus('query');
    assert.equal(await rows.count(),0);
    assert.equal(await list.getAttribute('aria-activedescendant'),null);
    assert.equal(await page.locator('#count').innerText(),other === 'en' ? '0 matches' : '0 封来信');
    assert.equal(await article.innerText(),other === 'en' ? 'No message to display.' : '没有可阅读的邮件。');
    assert.equal(await article.locator('svg').count(),0);
    await activate('clear');
    assert.equal(await query.inputValue(),'');
    await focus('query');
    assert.equal(await rows.count(),6);
    assert.match(await article.innerText(),/M-01/);
    assert.equal(await confirmations(),'1');
    assert.deepEqual(errors,[]);
    console.log(engine, width, lang, touch ? 'touch' : 'keyboard', 'mail-search passed');
  } finally { await page.close(); }
}

(async () => {
  const browser = await launch();
  try {
    await shortWindow(browser, 480);
    await shortWindow(browser, 340);
    await shortWindow(browser, 340, true);
    await run(browser,1180,800,false,'en');
    await run(browser,320,568,true,'zh-CN');
    await run(browser,360,640,true,'en');
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});
