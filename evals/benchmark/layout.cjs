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
  checkContext(context);
  checkSelectors(selectors);
  check(page && typeof page.evaluate === 'function', 'Expected a Playwright page');
  const names = selectors.slice();
  const {width, rows} = await page.evaluate(async names => {
    let timer, observer, expired = false;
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
        const current = JSON.stringify([width, rows]);
        if (document.fonts.status === 'loading') {
          streak = 0;
        } else {
          streak = current === last && nodes.every((node, i) => node === previousNodes[i]) ? streak + 1 : 1;
          if (streak >= 3) return {width, rows};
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
  }, names);
  check(Array.isArray(rows) && rows.length === names.length, 'Incomplete browser measurement');
  return snapshot(context, width, Object.fromEntries(names.map((name, i) => [name, rows[i]])));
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

module.exports = {capture, snapshot, compare};
