# Check layout outside an edit

[简体中文](layout.zh-CN.md)

Choose visible controls that should stay put when a nearby region changes. Capture them in the same state before and after the edit. Pair each browser, display mode and state separately. An empty difference array passes that pair. Treat a thrown error or rejected capture as a failed check.

## Check normal and forced colors together

Run `node test_layout.cjs` beside `layout.cjs` with Node.js 18 or later. Those tests use only Node built-ins. The browser example below needs local `playwright-core` and Chromium. Set `BROWSER_PATH` if the executable is outside the Playwright cache. Save the code as `pair.cjs` beside the helper and run `node pair.cjs`.

A checkout adds a frame around the shipping message. The old panel already had a border in forced colors. Protect the total and Next button below it.

```js
const { chromium } = require('playwright-core');
const { compareModes } = require('./layout.cjs');

function show(css) {
  return page => page.setContent(`<!doctype html><html lang="en">
    <style>
      section { line-height: 20px; padding: 6px }
      @media (forced-colors: active) { section { border: 1px solid } }
      ${css}
    </style>
    <section>Shipping included</section>
    <output id="total">$12</output> <button id="next">Next</button>
  </html>`);
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH });
  try {
    const frame = 'section { border: 1px solid; padding: 5px }';
    const fit = '@media (forced-colors: active) { section { padding: 6px } }';
    const result = await compareModes(browser, {
      selectors: ['#total', '#next'],
      context: 'chromium ' + browser.version() + ' | en | shipping shown',
      pageOptions: { viewport: { width: 320, height: 480 }, offline: true },
      before: show(''),
      after: show(frame + fit)
    });
    console.log(result.differences);
    if (result.differences.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
```

Expect `[]`. Change the last callback to `after: show(frame)`. Normal mode still matches, but both anchors now move up 2 CSS pixels in forced colors. Expect two changes with `mode: 'active'`, `field: 'y'`, `delta: -2` and exit code 1. The extra padding in `fit` restores the previous footprint. A geometry fix requires permission to change that layout.

### Matching rules

- `await compareModes(browser, {selectors, context, pageOptions, before, after})` opens four independent Playwright pages. It awaits `before(page)` and `after(page)` in `none`, then repeats both in `active`. It closes each page, including on failure. Only `pageOptions` is optional. Use one selector list and one nonblank state label for the entire run. The helper sets `forcedColors` itself. It rejects overrides and any `tolerance`.
- For a real app, navigate to each version in its callback. Reproduce the same data, language, focus, hover, input mode, scroll positions and open controls on each fresh page. Wait for images, transitions and app updates. Keep fonts, browser build and zoom fixed. Run separate calls for different states and widths. The helper cannot verify business state or detect an anchor you left out of the list.
- Each stable sample must match the requested mode through both `matchMedia` queries. All four pages must agree on the CSS viewport, device pixel ratio, visual viewport, document language and window scroll. The helper also compares nonzero scroll offsets on each anchor and its ancestors, recording the depth of each offset relative to the anchor. If supplied, `pageOptions.viewport` must match the measured CSS width and height. Include a mobile viewport meta tag when emulating a phone. Capture does not scroll. Group anchors by visible area if needed.
- The result is `{none, active, differences}`. Each mode contains `{before, after}` snapshots in the existing format. Their context ends in ` | forced-colors: none` or ` | forced-colors: active`. Only snapshots within the same mode are compared. Each difference includes `mode` and the original difference fields. Keep the four snapshots together for review.
- Only a completed run with `differences.length === 0` passes. Subpixels count. Mismatched conditions, unsupported emulation and hidden, clipped-out, missing, ambiguous or unstable anchors reject the run. Record the failure and investigate before retrying.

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
