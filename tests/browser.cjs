// Browser location can come from Playwright's cache or a local executable.
const engines = require('playwright-core');
const engine = process.env.ENGINE || 'chromium';
if (!['chromium','firefox','webkit'].includes(engine)) throw new Error('Unknown browser ' + engine);
const launch = () => engines[engine].launch({
  executablePath: process.env.BROWSER_PATH || (engine === 'chromium' ? process.env.CHROMIUM_PATH : undefined)
});

function viewport(width, height, touch = false) {
  // Firefox supports touch input but does not implement Playwright's isMobile mode.
  const options = { viewport: {width, height}, offline:true, hasTouch:touch };
  if (engine !== 'firefox') options.isMobile = touch;
  return options;
}

module.exports = {engine, launch, viewport};
