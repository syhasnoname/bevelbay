# Check layout outside an edit

[简体中文](layout.zh-CN.md)

Choose visible controls that should stay put when a nearby region changes. Capture them in the same state before and after the edit. Pair each browser, display mode and state separately. An empty difference array passes that pair. Treat a thrown error or rejected capture as a failed check.

## Run a matched pair

With Node.js 18 or later, run `node test_layout.cjs` beside `layout.cjs` for offline checks using only Node built-ins. The following browser example also needs locally available `playwright-core` and Chromium. Set `BROWSER_PATH` if the executable is outside the Playwright cache. Save as `pair.cjs` beside the helper and run `node pair.cjs`.

Here the edit is inside an expanded details panel. Protect the total and the Next button below it.

```js
const { chromium } = require('playwright-core');
const { capture, compare } = require('./layout.cjs');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 480 }, offline: true });
    const context = 'chromium ' + browser.version() + ' | narrow | details open';
    const anchors = ['#total', '#next'];
    async function measure(css) {
      await page.setContent(`
        <style>${css}</style>
        <details><summary>Details</summary><div id="details">Shipping included</div></details>
        <output id="total">$12</output> <button id="next">Next</button>
      `);
      await page.locator('summary').click();
      await page.locator('#details').waitFor({ state: 'visible' });
      return capture(page, anchors, context);
    }
    const before = await measure('');
    const after = await measure('#details { color: teal }');
    const changes = compare(before, after);
    console.log(changes);
    if (changes.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
```

Expect `[]`. Replace `color: teal` with `padding-bottom: 1px` to see both anchors move down one CSS pixel and the process exit with code 1.

For your own pages, replace `setContent` with navigation to each local version. Use the same data, interactions and scroll position. Wait for the app, images and transitions to settle. Keep the browser build, viewport height, device scale, zoom, input mode, locale and fonts identical. Record engine, mode and state in the context string. Use separate pairs for closed and open panels, or for narrow and wide layouts. If scrolling is necessary, capture one visible group at a time.

## Compare saved measurements

Both `capture` and `snapshot` produce `{context, width, rects}` for JSON storage. Pass parsed pairs directly to `compare`. To import existing browser measurements, run the following with Node in the same directory.

```js
const { snapshot, compare } = require('./layout.cjs');
const context = 'chromium | narrow | details open';
const a = snapshot(context, 320, { '#next': [80, 44, 52, 24] });
const b = snapshot(context, 320, { '#next': [80.25, 44, 52, 24] });
console.log(compare(a, b));
console.log(compare(a, b, { tolerance: 0.25 }));
```

The first call reports `{ kind: 'change', selector: '#next', field: 'x', before: 80, after: 80.25, delta: 0.25 }` in an array. The second returns `[]`. Keep the strict default unless you can justify a specific tolerance in advance.

## Contract and limits

- `await capture(page, selectors, context)` takes a Playwright page, a nonempty array of distinct CSS selector strings and a nonblank context string. Each selector must match exactly one element in the main document, counting hidden matches too. Each element must be visible with positive area intersecting the viewport after clipping. Capture does not scroll. It waits for document fonts and three consecutive identical samples of the same elements and viewport width, with a three-second time limit. Missing, ambiguous, invisible or unstable anchors fail capture.
- `snapshot(context, width, rects)` copies a nonempty selector map. Width is the positive integer `window.innerWidth`. Each value is `[x, y, width, height]` from `getBoundingClientRect()` in viewport-relative CSS pixels. Preserve fractions. Coordinates must be finite and dimensions positive. Import checks the data shape only. Verify selector matches, visibility and context labels at the source.
- `compare(before, after, options = {})` validates both records and returns all differences. Invalid inputs throw. Each changed field has a signed delta (after minus before). An explicit finite nonnegative `tolerance` applies separately to each coordinate and dimension, inclusive at the limit. The default is zero. The `context`, `viewport`, `missing` and `extra` differences remain failures at every tolerance. Use the same anchor names and independently review the required set. A control omitted from both snapshots cannot be checked.
- Use current browsers with `IntersectionObserver` and `Element.checkVisibility`. Selectors do not cross frames or shadow roots. This check measures geometry. Partial intersections can pass, and overlays can obscure controls. Check text, appearance, focus, accessibility and behavior separately.
