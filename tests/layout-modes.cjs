// Offline browser regression. This helper takes no dependencies from the Skill.
'use strict';
const assert = require('node:assert/strict');
const {launch, engine, viewport} = require('./browser.cjs');
const {capture, snapshot, compare, compareModes} = require('../evals/benchmark/layout.cjs');

const context = engine + ' | en | shipping shown';
const selectors = ['#total', '#next'];
const active = () => matchMedia('(forced-colors: active)').matches;

function render(extra = '') {
  return page => page.setContent(`<!doctype html>
    <html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
      body { margin: 0; min-height: 900px }
      section { padding: 6px; line-height: 20px }
      @media (forced-colors: active) { section { border: 1px solid CanvasText } }
      #summary { height: 100px; overflow: auto }
      output, button { display: block; height: 24px; width: 96px }
      ${extra}
    </style>
    <section>Shipping included</section>
    <div id="summary">
      <output id="total">$12</output><button id="next">Next</button>
      <div style="height: 160px"></div>
    </div></html>`);
}

(async () => {
  const browser = await launch();
  try {
    const spec = {context, selectors, pageOptions:viewport(320,480,true), before:render()};
    const pages = [];
    const result = async after => {
      const track = prepare => async page => {
        pages.push(page);
        await prepare(page);
      };
      try {
        return await compareModes(browser, {...spec, before:track(spec.before), after:track(after)});
      } finally {
        assert(pages.every(page => page.isClosed()));
      }
    };

    // Replacing an optional frame with a permanent one preserves normal spacing.
    const newFrame = 'section { border: 1px solid; padding: 5px }';
    const fix = '@media (forced-colors: active) { section { padding: 6px } }';
    for (const [css, delta] of [
      [newFrame, -2],
      ['@media (forced-colors: active) { section { padding-bottom: 7px } }', 1],
      [newFrame + fix, 0]
    ]) {
      const {none, active, differences} = await result(render(css));
      assert.deepEqual(compare(none.before, none.after), []);
      assert.deepEqual(differences, delta ? selectors.map(selector => ({
        mode:'active', kind:'change', selector, field:'y',
        before:active.before.rects[selector][1], after:active.before.rects[selector][1] + delta, delta
      })) : []);
      assert.equal(compare(active.before, active.after).length, differences.length);
      assert.equal(compare(none.before, active.before)[0].kind, 'context');
      console.log('PASS', engine, 'normal unchanged, forced delta', delta);
    }
    assert.equal(new Set(pages).size, 12);
    assert.equal(browser.contexts().length, 0);

    // A missing observation must never turn into an empty array.
    await assert.rejects(result(render('@media (forced-colors: active) { #next { display: none } }')),
      /active after.*#next.*not visible/);
    // Simulate a runner that ignores the requested mode. Check the actual media query.
    const onlyNormal = {newPage: options => browser.newPage({...options, forcedColors:'none'})};
    await assert.rejects(compareModes(onlyNormal, {...spec, after:render()}), /active before.*forced-colors/);
    await assert.rejects(result(async page => {
      await render()(page);
      await page.setViewportSize({width:320,height:481});
    }), /viewport/);
    await assert.rejects(result(async page => {
      await render()(page);
      await page.evaluate(() => scrollTo(0,1));
    }), /scrollY/);
    await assert.rejects(result(async page => {
      await render()(page);
      if (await page.evaluate(active)) await page.evaluate(() => {
        document.getElementById('summary').scrollTop = 1;
      });
    }), /active after.*nestedScroll/);
    // Moving the same scroll offset to a different ancestor leaves both anchor boxes unchanged.
    const scrolled = id => async page => {
      await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
        <style>section { height:64px; overflow:auto } p { height:120px }</style>
        <section id="outer"><section id="inner">
          <output id="total">$12</output><button id="next">Next</button><p></p>
        </section><p></p></section>`);
      await page.evaluate(id => { document.getElementById(id).scrollTop = 1; }, id);
    };
    await assert.rejects(compareModes(browser, {...spec, before:scrolled('inner'), after:scrolled('outer')}),
      /none after.*nestedScroll/);
    assert.equal(browser.contexts().length, 0);
    console.log('PASS', engine, 'hidden anchor, mode, viewport, window and nested scroll mismatches rejected');

    const page = await browser.newPage({...spec.pageOptions, forcedColors:'none'});
    await render()(page);
    const original = await capture(page, selectors, context);
    const archive = snapshot(context, 320, {'#total':[0,32,96,24], '#next':[0,56,96,24]});
    assert.deepEqual(original, archive);
    await page.close();
    console.log('PASS', engine, browser.version(), 'legacy capture and archive');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
