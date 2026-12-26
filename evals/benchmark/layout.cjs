'use strict';

const fields = ['x', 'y', 'width', 'height'];

function check(condition, message) {
  if (!condition) throw new TypeError(message);
}

function keysOf(record, label) {
  check(record && typeof record === 'object' &&
    [Object.prototype, null].includes(Object.getPrototypeOf(record)), label + ' must be a plain object');
  const keys = Object.keys(record);
  const dataOnly = keys.length === Reflect.ownKeys(record).length &&
    keys.every(key => Object.hasOwn(Object.getOwnPropertyDescriptor(record, key), 'value'));
  check(dataOnly, label + ' must have only enumerable string data properties');
  return keys;
}

function checkContext(context) {
  check(typeof context === 'string' && context.trim(), 'Expected a nonempty context');
}

function checkSelectors(selectors) {
  check(Array.isArray(selectors) && selectors.length, 'Expected a nonempty selector array');
  const seen = new Set();
  for (const selector of selectors) {
    check(typeof selector === 'string' && selector.trim(), 'Expected a nonempty CSS selector');
    check(!seen.has(selector.trim()), 'Duplicate selector: ' + selector);
    seen.add(selector.trim());
  }
}

function snapshot(context, width, rects) {
  checkContext(context);
  check(Number.isSafeInteger(width) && width > 0, 'Expected a positive integer viewport width');
  const selectors = keysOf(rects, 'rects');
  checkSelectors(selectors);
  const entries = selectors.map(selector => {
    const rect = rects[selector];
    const message = 'Invalid [x, y, width, height] for ' + selector;
    check(Array.isArray(rect) && rect.length === 4, message);
    const values = fields.map((_, i) => Object.getOwnPropertyDescriptor(rect, i)?.value);
    check(values.every(Number.isFinite) && values[2] > 0 && values[3] > 0, message);
    return [selector, values];
  });
  return {context, width, rects: Object.fromEntries(entries)};
}

async function capture(page, selectors, context) {
  return (await measurePage(page, selectors, context)).data;
}

async function measurePage(page, selectors, context, expectedMode) {
  checkContext(context);
  checkSelectors(selectors);
  check(page && typeof page.evaluate === 'function', 'Expected a Playwright page');
  const names = selectors.slice();
  const {width, rows, conditions} = await page.evaluate(async input => {
    const names = Array.isArray(input) ? input : input.names;
    const mode = Array.isArray(input) ? null : input.mode;
    let timer, observer, expired = false;
    function readConditions(nodes) {
      const active = matchMedia('(forced-colors: active)').matches;
      const none = matchMedia('(forced-colors: none)').matches;
      if (active !== (mode === 'active') || none !== (mode === 'none')) {
        throw new Error('Expected forced-colors: ' + mode + ', got active=' + active + ', none=' + none);
      }
      // A scrolled panel can cancel out movement even when the window did not scroll.
      const nestedScroll = nodes.map(node => {
        const offsets = [];
        let depth = 0;
        for (let el = node; el; el = el.parentElement, depth++) {
          if (el !== document.scrollingElement && (el.scrollLeft || el.scrollTop)) {
            offsets.push([depth, el.scrollLeft, el.scrollTop]);
          }
        }
        return offsets;
      });
      const view = window.visualViewport;
      return {
        mode, width: innerWidth, height: innerHeight, scrollX, scrollY, devicePixelRatio,
        visual: [view.width, view.height, view.scale, view.offsetLeft, view.offsetTop],
        nestedScroll, language: document.documentElement.lang
      };
    }
    async function measure() {
      await document.fonts.ready;
      let last, previousNodes, streak = 0;
      while (!expired) {
        await new Promise(requestAnimationFrame);
        if (expired) return;
        const nodes = names.map(name => {
          const matches = document.querySelectorAll(name);
          if (matches.length !== 1) throw new Error(name + ': expected one match, got ' + matches.length);
          return matches[0];
        });
        // Use the browser's clipping calculation without scrolling any anchor into view.
        const intersections = await new Promise(resolve => {
          observer = new IntersectionObserver(entries => {
            observer.disconnect();
            resolve(new Map(entries.map(entry => [entry.target, entry.intersectionRect])));
          });
          for (const node of nodes) observer.observe(node);
        });
        const rows = nodes.map((node, i) => {
          const visible = intersections.get(node);
          if (!visible || visible.width <= 0 || visible.height <= 0 ||
              getComputedStyle(node).visibility !== 'visible' ||
              !node.checkVisibility({checkOpacity: true, contentVisibilityAuto: true})) {
            throw new Error(names[i] + ': anchor is not visible in the viewport');
          }
          const {x, y, width, height} = node.getBoundingClientRect();
          return [x, y, width, height];
        });
        const width = window.innerWidth;
        const conditions = mode ? readConditions(nodes) : undefined;
        const current = JSON.stringify([width, rows, conditions]);
        if (document.fonts.status === 'loading') {
          streak = 0;
        } else {
          streak = current === last && nodes.every((node, i) => node === previousNodes[i]) ? streak + 1 : 1;
          if (streak >= 3) return {width, rows, conditions};
        }
        last = current;
        previousNodes = nodes;
      }
    }
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Fonts or layout did not stabilize within 3 seconds')), 3000);
    });
    try {
      return await Promise.race([measure(), timeout]);
    } finally {
      expired = true;
      clearTimeout(timer);
      observer?.disconnect();
    }
  }, expectedMode ? {names, mode:expectedMode} : names);
  check(Array.isArray(rows) && rows.length === names.length, 'Incomplete browser measurement');
  const data = snapshot(context, width, Object.fromEntries(names.map((name, i) => [name, rows[i]])));
  return {data, conditions};
}

function validate(value, label) {
  const keys = keysOf(value, label);
  check(keys.length === 3 && ['context', 'width', 'rects'].every(key => keys.includes(key)),
    label + ' must contain exactly context, width and rects');
  return snapshot(value.context, value.width, value.rects);
}

function compare(before, after, options = {}) {
  const keys = keysOf(options, 'options');
  check(keys.every(key => key === 'tolerance'), 'Unknown option, expected only tolerance');
  const tolerance = keys.length ? options.tolerance : 0;
  check(Number.isFinite(tolerance) && tolerance >= 0, 'Expected a finite nonnegative tolerance');
  const a = validate(before, 'before');
  const b = validate(after, 'after');
  const differences = [];
  if (a.context !== b.context) differences.push({kind: 'context', before: a.context, after: b.context});
  if (a.width !== b.width) differences.push({kind: 'viewport', before: a.width, after: b.width});
  for (const [selector, rect] of Object.entries(a.rects)) {
    if (!Object.hasOwn(b.rects, selector)) {
      differences.push({kind: 'missing', selector, before: rect});
      continue;
    }
    fields.forEach((field, i) => {
      const before = rect[i], after = b.rects[selector][i];
      const delta = after - before;
      if (Math.abs(delta) > tolerance) {
        differences.push({kind: 'change', selector, field, before, after, delta});
      }
    });
  }
  for (const [selector, rect] of Object.entries(b.rects)) {
    if (!Object.hasOwn(a.rects, selector)) differences.push({kind: 'extra', selector, after: rect});
  }
  return differences;
}

function checkConditions({data, conditions: c}, mode, viewport, reference) {
  const vector = (a, length) => Array.isArray(a) && a.length === length && Array.from(a).every(Number.isFinite);
  check(c?.mode === mode, 'Missing or incorrect forced-colors measurement');
  check(c.width === data.width && Number.isSafeInteger(c.height) && c.height > 0 &&
    Number.isFinite(c.devicePixelRatio) && c.devicePixelRatio > 0 &&
    vector(c.visual, 5) && c.visual.slice(0,3).every(v => v > 0) && typeof c.language === 'string',
    'Incomplete viewport measurement');
  check(Number.isFinite(c.scrollX) && Number.isFinite(c.scrollY) &&
    Array.isArray(c.nestedScroll) && c.nestedScroll.length === Object.keys(data.rects).length &&
    Array.from(c.nestedScroll).every(group => Array.isArray(group) &&
      Array.from(group).every(entry => vector(entry, 3))), 'Incomplete scroll measurement');
  check(!viewport || (c.width === viewport.width && c.height === viewport.height),
    'Actual CSS viewport differs from pageOptions.viewport');
  if (!reference) return;
  for (const key of ['width','height','scrollX','scrollY','devicePixelRatio','visual','nestedScroll','language']) {
    const expected = JSON.stringify(reference[key]);
    const actual = JSON.stringify(c[key]);
    check(expected === actual, 'Mismatched ' + key + ': expected ' + expected + ', got ' + actual);
  }
}

// Own all four pages so that no result can omit a mode or reuse a prepared document.
async function compareModes(browser, options) {
  check(browser && typeof browser.newPage === 'function', 'Expected a Playwright browser');
  const keys = keysOf(options, 'options');
  const required = ['selectors', 'context', 'before', 'after'];
  check(arguments.length === 2 && required.every(key => keys.includes(key)) &&
    keys.every(key => required.includes(key) || key === 'pageOptions'),
    'Expected selectors, context, before, after and optional pageOptions. No tolerance allowed');
  const {selectors, context, before, after, pageOptions = {}} = options;
  checkContext(context);
  checkSelectors(selectors);
  check(typeof before === 'function' && typeof after === 'function', 'Expected two page setup functions');
  check(keysOf(pageOptions, 'pageOptions').every(key => key !== 'forcedColors' && key !== 'tolerance'),
    'Do not pass forcedColors or tolerance in pageOptions');
  const names = selectors.slice();
  const settings = {...pageOptions};
  if (settings.viewport) settings.viewport = {...settings.viewport};
  const pages = new Set();
  const result = {none:{}, active:{}, differences:[]};
  let reference;
  for (const mode of ['none', 'active']) {
    const pair = result[mode];
    for (const [stage, prepare] of [['before', before], ['after', after]]) {
      const page = await browser.newPage({...settings, forcedColors:mode});
      check(page && typeof page.close === 'function' && !pages.has(page), 'Expected a fresh page');
      pages.add(page);
      try {
        await prepare(page);
        const reading = await measurePage(page, names, context + ' | forced-colors: ' + mode, mode);
        checkConditions(reading, mode, settings.viewport, reference);
        reference ||= reading.conditions;
        pair[stage] = reading.data;
      } catch (error) {
        throw new Error(mode + ' ' + stage + ': ' + (error?.message || error), {cause:error});
      } finally {
        await page.close();
      }
    }
    for (const diff of compare(pair.before, pair.after)) result.differences.push({mode, ...diff});
  }
  return result;
}

module.exports = {capture, snapshot, compare, compareModes};
