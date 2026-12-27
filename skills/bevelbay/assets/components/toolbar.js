(() => {
  'use strict';
  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;
  const toolbars = new WeakMap();

  ui.createToolbar = function createToolbar(root, {onCommand} = {}) {
    if (toolbars.has(root)) return toolbars.get(root);

    const events = new AbortController();
    const { signal } = events;
    const role = root.getAttribute('role');
    const tabs = new Map([[root, root.getAttribute('tabindex')]]);
    let buttons = [];
    let current = null;
    let focused = null;

    function available(button) {
      if (button.matches(':disabled, [hidden], [inert], [aria-disabled="true"]')) return false;
      const style = getComputedStyle(button);
      return style.display !== 'none' && style.visibility === 'visible';
    }

    function setCurrent(button) {
      current = button;
      for (const item of buttons) item.tabIndex = item === button ? 0 : -1;
    }

    function restoreTab(button) {
      const value = tabs.get(button);
      if (value === null) button.removeAttribute('tabindex');
      else button.setAttribute('tabindex', value);
      tabs.delete(button);
    }

    function refresh() {
      if (signal.aborted) return;
      const index = buttons.indexOf(current);
      const active = root.getRootNode().activeElement;
      const next = [...root.querySelectorAll(':scope > button[data-command]')];
      for (const button of buttons) if (!next.includes(button)) restoreTab(button);
      buttons = next;
      for (const button of buttons) {
        if (!tabs.has(button)) tabs.set(button, button.getAttribute('tabindex'));
      }
      // Prefer the same button after a reorder, then its successor or predecessor.
      const start = buttons.includes(current) ? buttons.indexOf(current) : Math.max(0, index);
      const stop = buttons.includes(active) && available(active) ? active :
        buttons.slice(start).find(available) || buttons.slice(0, start).reverse().find(available);
      setCurrent(stop || null);
      // Disabling or removing a focused button may already have sent focus to the body.
      if (focused && focused !== current && (active === focused || !active || active === root.ownerDocument.body)) {
        focused = null;
        current?.focus();
      }
    }

    function focus() {
      if (signal.aborted) return;
      refresh();
      current?.focus();
    }

    root.setAttribute('role', 'toolbar');
    root.removeAttribute('tabindex');
    root.addEventListener('focusin', event => {
      if (!buttons.includes(event.target) || !available(event.target)) return;
      focused = event.target;
      setCurrent(focused);
    }, {signal});
    root.addEventListener('focusout', ({target, relatedTarget}) => {
      if (relatedTarget) focused = null;
      // Let a synchronous refresh handle removal or disabling before forgetting a blur to the body.
      else queueMicrotask(() => {
        if (focused === target && !target.matches(':focus')) focused = null;
      });
    }, {signal});
    root.addEventListener('keydown', event => {
      // Some input methods report key code 229 without setting isComposing.
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          !buttons.includes(event.target)) return;
      const {key} = event;
      if (key === 'Enter' && event.repeat) event.preventDefault();
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
      const enabled = buttons.filter(available);
      const index = enabled.indexOf(event.target);
      if (index < 0) return;
      event.preventDefault();
      const offset = key === 'ArrowLeft' ? -1 : 1;
      const next = key === 'Home' ? 0 : key === 'End' ? enabled.length - 1 :
        (index + offset + enabled.length) % enabled.length;
      enabled[next].focus();
    }, {signal});
    // Enter and Space already produce a native click.
    root.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (event.defaultPrevented || !buttons.includes(button) || !available(button)) return;
      setCurrent(button);
      onCommand?.(button.dataset.command, button);
    }, {signal});

    function destroy() {
      if (signal.aborted) return;
      events.abort();
      for (const button of tabs.keys()) restoreTab(button);
      if (role === null) root.removeAttribute('role');
      else root.setAttribute('role', role);
      buttons = [];
      current = focused = null;
      toolbars.delete(root);
    }

    const toolbar = {focus, refresh, destroy};
    toolbars.set(root, toolbar);
    refresh();
    return toolbar;
  };
})();
