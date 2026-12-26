(() => {
  'use strict';
  const personal = document.querySelector('#personal');
  const teal = document.querySelector('#use-teal');
  const cobalt = document.querySelector('#use-cobalt');
  const rootClass = 'rui-theme-cobaltxp';
  const roots = '.rui98, .' + rootClass;

  // Test the actual cascade, including forced colors, without reading local CSS rules.
  function available() {
    const probe = document.createElement('div');
    probe.hidden = true;
    probe.className = rootClass;
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'rui-check';
    probe.append(check);
    document.body.append(probe);
    const base = getComputedStyle(probe).getPropertyValue('--rui-xp-line');
    const style = getComputedStyle(check);
    const ready = !!base && style.flexShrink === '0' && style.verticalAlign === 'middle';
    probe.remove();
    return ready;
  }

  function select(useCobalt) {
    const classes = personal.classList;
    if (classes.contains('rui98') === classes.contains(rootClass) ||
        personal.parentElement.closest(roots) || personal.querySelector(roots)) return;
    if (useCobalt) classes.replace('rui98', rootClass);
    else classes.replace(rootClass, 'rui98');
    teal.setAttribute('aria-pressed', !useCobalt);
    cobalt.setAttribute('aria-pressed', useCobalt);
  }

  function start(ready) {
    document.querySelector('#theme-note').hidden = !ready;
    document.querySelector('#theme-error').hidden = ready;
    cobalt.disabled = !ready;
    select(ready);
    teal.addEventListener('click', () => select(false));
    cobalt.addEventListener('click', () => select(ready));
  }

  // A deferred file script can run while WebKit is still applying local sheets.
  const ready = available();
  if (ready || document.readyState === 'complete') start(ready);
  else window.addEventListener('load', () => start(available()), {once: true});

  const help = document.querySelector('#help');
  const tips = document.querySelector('#tips');
  help.hidden = false;
  help.addEventListener('click', () => {
    tips.hidden = !tips.hidden;
    help.setAttribute('aria-expanded', !tips.hidden);
  });
})();
