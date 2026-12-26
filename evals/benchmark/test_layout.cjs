'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {capture, compare, snapshot, compareModes} = require('./layout.cjs');

const context = 'chromium | narrow | results';
const box = [-2, 8.5, 80, 24];
const start = snapshot(context, 320, {'#next': box, '#count': [0, 40, 16, 16]});

test('snapshots copy rectangles and compare by selector across JSON round trips', () => {
  const source = {'#count': [0, 40, 16, 16], '#next': box.slice()};
  const copy = snapshot(context, 320, source);
  source['#next'][1]++;
  delete source['#count'];
  assert.deepEqual(compare(JSON.parse(JSON.stringify(start)), copy), []);
});

test('all four fields report signed CSS pixel changes, including subpixels', () => {
  const after = snapshot(context, 320, {...start.rects, '#next': [-1.9990234375, 8, 79, 26]});
  const changes = compare(start, after);
  assert.deepEqual(changes, [
    {kind: 'change', selector: '#next', field: 'x', before: -2, after: -1.9990234375, delta: 1/1024},
    {kind: 'change', selector: '#next', field: 'y', before: 8.5, after: 8, delta: -0.5},
    {kind: 'change', selector: '#next', field: 'width', before: 80, after: 79, delta: -1},
    {kind: 'change', selector: '#next', field: 'height', before: 24, after: 26, delta: 2}
  ]);
  assert.deepEqual(compare(start, after, {tolerance: 0}), changes);
  assert.deepEqual(compare(start, after, {tolerance: 0.5}), changes.slice(2));
  assert.deepEqual(compare(start, after, {tolerance: 2}), []);
});

test('scope and anchor differences survive any coordinate tolerance', () => {
  const other = 'chromium | narrow | empty';
  const changed = snapshot(other, 321, {'#prev': box, '#count': start.rects['#count']});
  assert.deepEqual(compare(start, changed, {tolerance: Number.MAX_VALUE}), [
    {kind: 'context', before: context, after: other},
    {kind: 'viewport', before: 320, after: 321},
    {kind: 'missing', selector: '#next', before: box},
    {kind: 'extra', selector: '#prev', after: box}
  ]);
});

test('prototype names are ordinary anchors', () => {
  const rects = Object.create(null);
  rects.__proto__ = box;
  rects.constructor = box;
  const a = snapshot(context, 320, rects);
  const b = snapshot(context, 320, {toString: box});
  assert.deepEqual(compare(a, JSON.parse(JSON.stringify(a))), []);
  assert.deepEqual(compare(a, b).map(diff => diff.selector), ['__proto__', 'constructor', 'toString']);
});

test('invalid snapshot inputs never compare equal, including two damaged archives', () => {
  const invalid = [
    ...[undefined, null, '', '\t ', {}, 42].map(context => ({...start, context})),
    ...[undefined, null, -1, 0, 1.5, '320', NaN, Infinity].map(width => ({...start, width})),
    ...[null, [], new Map(), {}, Object.create(start.rects), {' ': box},
      {'#a': box, ' #a': box}, {[Symbol('key')]: box}, {get value() { return box; }}]
      .map(rects => ({...start, rects})),
    ...[null, {}, '1,2,3,4', [1, 2, 3], [1, 2, 3, 4, 5], [, 1, 2, 3],
      [0, '1', 2, 3], [0, NaN, 1, 2], [Infinity, 0, 1, 2], [0, 0, 0, 1], [0, 0, 1, -1]]
      .map(rect => ({...start, rects: {'#next': rect}}))
  ];
  for (const data of invalid) {
    assert.throws(() => snapshot(data.context, data.width, data.rects), TypeError);
  }
  for (const data of [...invalid, null, [], {}, 0, {...start, unused: 0}]) {
    assert.throws(() => compare(start, data), TypeError);
    assert.throws(() => compare(data, start), TypeError);
    assert.throws(() => compare(data, data), TypeError);
  }
});

test('invalid tolerances and misspelled options fail even on identical snapshots', () => {
  for (const options of [null, 1, false, [], {epsilon: 1}, {tolerance: 0, extra: true},
    ...[undefined, null, -1, NaN, Infinity, '0', true].map(tolerance => ({tolerance}))]) {
    assert.throws(() => compare(start, start, options), TypeError);
  }
});

test('capture rejects invalid calls before contacting a page', async () => {
  const page = {evaluate() { assert.fail('unexpected page call'); }};
  for (const names of [null, '#next', [], [,], [''], [' '], [42], ['#a', '#a'], ['#a', ' #a ']]) {
    await assert.rejects(capture(page, names, context), TypeError);
  }
  await assert.rejects(capture(page, ['#next'], ' '), TypeError);
  await assert.rejects(capture({}, ['#next'], context), TypeError);
});

test('capture preserves selector order and validates the returned browser data', async () => {
  const names = Object.keys(start.rects);
  const page = {async evaluate(fn, selectors) {
    assert.equal(typeof fn, 'function');
    assert.deepEqual(selectors, names);
    return {width: 320, rows: Object.values(start.rects)};
  }};
  assert.deepEqual(await capture(page, names, context), start);
  for (const rows of [[box], [box, box, box], [box, [0, 1, 0, 12]]]) {
    const broken = {evaluate: async () => ({width: 320, rows})};
    await assert.rejects(capture(broken, names, context), TypeError);
  }
});

// Test orchestration without requiring a browser. Actual media checks run in Playwright.
function setup() {
  const pages = [];
  const browser = {
    async newPage(options) {
      const page = {
        options, closed:false, rows:[box.slice()],
        conditions:{
          mode:options.forcedColors, width:320, height:480, devicePixelRatio:1,
          visual:[320,480,1,0,0], scrollX:0, scrollY:12, nestedScroll:[[]], language:'en'
        },
        async evaluate(fn, {mode, names}) {
          assert.equal(typeof fn, 'function');
          assert.deepEqual(names, ['#next']);
          assert.equal(mode, this.options.forcedColors);
          return {width:320, rows:this.rows, conditions:this.conditions};
        },
        async close() { this.closed = true; }
      };
      pages.push(page);
      return page;
    }
  };
  const spec = {
    selectors:['#next'], context, pageOptions:{viewport:{width:320, height:480}, offline:true},
    before(page) { page.stage = 'before'; },
    after(page) { page.stage = 'after'; }
  };
  return {browser, spec, pages};
}

test('compareModes owns four fresh pages and preserves the legacy archive format', async () => {
  const {browser, spec, pages} = setup();
  const result = await compareModes(browser, spec);
  assert.deepEqual(result.differences, []);
  assert.deepEqual(pages.map(p => [p.options.forcedColors,p.stage]), [
    ['none','before'],['none','after'],['active','before'],['active','after']
  ]);
  assert(pages.every(p => p.closed && p.options.offline));
  assert(!Object.hasOwn(spec.pageOptions, 'forcedColors'));
  for (const mode of ['none','active']) {
    const data = snapshot(context + ' | forced-colors: ' + mode, 320, {'#next': box});
    assert.deepEqual(result[mode], {before:data, after:data});
    assert.deepEqual(compare(data, JSON.parse(JSON.stringify(result[mode].after))), []);
  }
  assert.equal(compare(result.none.before, result.active.after)[0].kind, 'context');
});

test('strict differences keep mode and sign, even if normal mode already failed', async () => {
  const {browser, spec} = setup();
  spec.after = page => { page.rows[0][1] += page.options.forcedColors === 'none' ? 1/1024 : -1; };
  const {differences} = await compareModes(browser, spec);
  assert.deepEqual(differences, [1/1024,-1].map((delta,i) => ({
    mode:i ? 'active' : 'none', kind:'change', selector:'#next', field:'y',
    before:8.5, after:8.5 + delta, delta
  })));
});

test('invalid setup, forcedColors overrides and tolerance never run a partial check', async () => {
  const {browser, spec, pages} = setup();
  for (const invalid of [null, {}, {...spec, before:null}, {...spec, after:1},
    {...spec, selectors:[]}, {...spec, selectors:['a',' a']}, {...spec, context:' '},
    {...spec, tolerance:0}, {...spec, tolerance:1}, {...spec, unknown:true}, {...spec, pageOptions:null},
    {...spec, pageOptions:{forcedColors:'active'}}, {...spec, pageOptions:{tolerance:2}}]) {
    await assert.rejects(compareModes(browser, invalid), TypeError);
  }
  await assert.rejects(compareModes(browser, spec, {tolerance:2}), TypeError);
  assert.equal(pages.length, 0);
});

test('an incomplete or mismatched last page rejects the whole run and closes all pages', async () => {
  for (const damage of [
    p => { p.conditions = undefined; }, p => { p.conditions.mode = 'none'; }, p => { p.rows = []; },
    p => { p.conditions.width++; }, p => { p.conditions.height++; }, p => { p.conditions.scrollX++; },
    p => { p.conditions.scrollY = NaN; }, p => { p.conditions.nestedScroll = [[[1,0,1]]]; },
    p => { p.conditions.visual[2] = 2; }, p => { p.conditions.language = 'fr'; },
    () => { throw new Error('unavailable data'); }
  ]) {
    const {browser, spec, pages} = setup();
    spec.after = page => { if (page.options.forcedColors === 'active') damage(page); };
    await assert.rejects(compareModes(browser, spec), /active after/);
    assert.equal(pages.length, 4);
    assert(pages.every(p => p.closed));
  }
});

test('different conditions between modes or repeated page objects cannot pass', async () => {
  const {browser, spec} = setup();
  spec.before = spec.after = p => { if (p.options.forcedColors === 'active') p.conditions.scrollY++; };
  await assert.rejects(compareModes(browser, spec), /active before.*scrollY/);
  const reused = await browser.newPage({forcedColors:'none'});
  await assert.rejects(compareModes({newPage:() => reused}, spec), /fresh page/);
});
