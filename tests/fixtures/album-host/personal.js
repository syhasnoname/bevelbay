// Opt-in adapter for this page's personal album only.
(() => {
  'use strict';
  if (window.personalTools) return;
  const album = document.getElementById('personal');
  const row = album.querySelector('#personal-row');
  const space = row.parentElement;
  const assets = new URL('../../../skills/bevelbay/assets/', document.baseURI);
  const theme = 'themes/cobaltxp/theme.css';
  const strip = 'themes/cobaltxp/toolbar.css';
  const keys = 'components/toolbar.js';
  const styles = new Map();
  let appearance, navigation;

  function existing(file) {
    const url = new URL(file, assets).href;
    const candidates = file === keys ? document.scripts : document.querySelectorAll('link[rel~="stylesheet"]');
    const matches = [...candidates].filter(n => (n.src || n.href || '').split(/[?#]/)[0] === url);
    if (matches.length > 1) throw Error('Duplicate resource: ' + file);
    if (file === keys && !matches.length && window.BevelBay.createToolbar) {
      throw Error('Unknown toolbar script');
    }
    return matches[0];
  }

  async function ensure(file, signal) {
    signal.throwIfAborted();
    const script = file === keys;
    const prior = existing(file);
    const node = prior || document.createElement(script ? 'script' : 'link');
    if (prior && (script ? typeof window.BevelBay.createToolbar === 'function' : node.sheet)) return;
    if (!prior) {
      if (script) {
        node.src = new URL(file, assets);
        node.addEventListener('error', () => node.remove(), {once: true});
      } else {
        node.rel = 'stylesheet';
        node.href = new URL(file, assets);
        styles.set(file, node);
      }
    }
    await new Promise((resolve, reject) => {
      const finish = event => {
        clearTimeout(timer);
        node.removeEventListener('load', finish);
        node.removeEventListener('error', finish);
        signal.removeEventListener('abort', finish);
        if (signal.aborted) reject(signal.reason);
        else if (event?.type === 'load') resolve();
        else reject(Error('Cannot load ' + file));
      };
      // A pre-existing element may have failed before we could listen for errors.
      const timer = setTimeout(finish, prior ? 1500 : 5000);
      node.addEventListener('load', finish);
      node.addEventListener('error', finish);
      signal.addEventListener('abort', finish);
      if (!prior) document.head.append(node);
    });
  }

  function verify(files) {
    for (const file of files) {
      const node = existing(file);
      if (!node || (file === keys ? typeof window.BevelBay.createToolbar !== 'function' :
          !node.sheet || node.disabled || !matchMedia(node.media || 'all').matches)) {
        throw Error('Unavailable resource: ' + file);
      }
    }
    // file: stylesheets need not expose cssRules. Test the actual rules without moving the row.
    const probe = document.createElement('div');
    probe.hidden = true;
    probe.className = 'rui-theme-cobaltxp';
    const band = probe.appendChild(document.createElement('div'));
    band.className = 'rui-toolbar';
    space.append(probe);
    try {
      if (!getComputedStyle(probe).getPropertyValue('--rui-xp-edge') ||
          (files.includes(strip) && getComputedStyle(band).containerName !== 'rui-toolbar')) {
        throw Error('Missing CobaltXP styles');
      }
    } finally { probe.remove(); }
  }

  function mark(node, name) {
    const original = node.getAttribute('class');
    if (node.classList.contains(name)) return () => {};
    node.classList.add(name);
    const applied = node.className;
    return () => {
      if (node.className !== applied) node.classList.remove(name);
      else if (original === null) node.removeAttribute('class');
      else node.className = original;
    };
  }

  function enableNavigation() {
    const unmark = mark(row, 'rui-toolbar');
    const events = new AbortController();
    const {signal} = events;
    // A button already focused at mount won't send the toolbar an initial focusin.
    let initial = row.contains(document.activeElement) ? document.activeElement : null;
    initial?.addEventListener('blur', () => {
      if (initial?.isConnected && !initial.disabled) initial = null;
    }, {signal});
    const bar = window.BevelBay.createToolbar(row);
    album.addEventListener('albumchange', () => {
      bar.refresh();
      if (initial && (initial.disabled || !initial.isConnected)) {
        if (document.activeElement === initial || document.activeElement === document.body) bar.focus();
        initial = null;
      }
    }, {signal});
    for (const button of row.children) {
      button.addEventListener('keydown', e => {
        // Avoid treating a legacy IME signal as navigation. Keep its native default.
        if (e.keyCode !== 229 || e.isComposing || e.defaultPrevented ||
            e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (['ArrowLeft','ArrowRight','Home','End'].includes(e.key) ||
            (e.key === 'Enter' && e.repeat)) e.stopPropagation();
      }, {signal});
    }
    return () => { events.abort(); bar.destroy(); unmark(); };
  }

  function releaseStyles() {
    for (const [file, node] of styles) {
      if (file === theme ? appearance : navigation) continue;
      node.remove();
      styles.delete(file);
    }
  }

  async function install(mode, signal) {
    signal.throwIfAborted();
    const files = mode === 'style' ? [theme] : [theme, strip, keys];
    files.forEach(existing);
    try {
      for (const file of files) await ensure(file, signal);
      signal.throwIfAborted();
      verify(files);
      if (!navigation && row.getAttribute('role') !== 'group') throw Error('Personal row is in use');
      if (!appearance) {
        appearance = [mark(space, 'rui-theme-cobaltxp'), ...Array.from(row.children, b => mark(b, 'rui-btn'))];
      }
      if (mode === 'toolbar') navigation ||= enableNavigation();
      else {
        navigation?.();
        navigation = null;
      }
    } finally {
      // remove() already released a canceled session's links. A new one may own them now.
      if (!signal.aborted) releaseStyles();
    }
  }

  // Serialize different choices, coalesce repeated requests and cancel the queue on removal.
  let session = new AbortController();
  let last;
  function apply(mode) {
    if (mode !== 'style' && mode !== 'toolbar') return Promise.reject(Error('Choose style or toolbar'));
    if (last?.mode === mode) return last.promise;
    const {signal} = session;
    const start = last ? last.promise.catch(() => {}) : Promise.resolve();
    const promise = start.then(() => install(mode, signal)).finally(() => {
      if (last?.promise === promise) last = null;
    });
    last = {mode, promise};
    return promise;
  }

  function remove() {
    session.abort();
    session = new AbortController();
    last = null;
    navigation?.();
    navigation = null;
    appearance?.forEach(undo => undo());
    appearance = null;
    releaseStyles();
    // A script can still execute after insertion. Leave its single element for reuse.
  }

  window.personalTools = {apply, remove};
})();
