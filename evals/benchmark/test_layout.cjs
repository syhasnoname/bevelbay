'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {capture, compare, snapshot} = require('./layout.cjs');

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
