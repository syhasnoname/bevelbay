(() => {
  'use strict';
  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;
  const bars = new WeakMap();
  let nextId = 0;

  ui.createMenuBar = function createMenuBar(root, {onCommand} = {}) {
    if (bars.has(root)) return bars.get(root);
    const doc = root.ownerDocument;
    const win = doc.defaultView;
    const events = new AbortController();
    const {signal} = events;
    const saved = [];
    const groups = [];
    let current = null;
    let opened = null;
    let stop = null;
    let watching;

    function remember(node, ...names) {
      for (const name of names) saved.push([node, name, node.getAttribute(name)]);
    }

    function identify(node) {
      const tree = root.getRootNode();
      const existing = tree.getElementById?.(node.id);
      if (node.id && (!existing || existing === node)) return;
      let id;
      do { id = 'rui-menu-' + ++nextId; } while (tree.getElementById?.(id) || doc.getElementById(id));
      node.id = id;
    }

    remember(root, 'role', 'tabindex');
    root.setAttribute('role', 'menubar');
    root.removeAttribute('tabindex');
    for (const group of root.querySelectorAll(':scope > .rui-menu-group')) {
      const trigger = group.querySelector(':scope > button');
      const menu = group.querySelector(':scope > .rui-menu');
      if (!trigger || !menu) continue;
      const items = [...menu.querySelectorAll(':scope > button[data-command]')];
      remember(group, 'role');
      remember(trigger, 'role', 'id', 'tabindex', 'aria-haspopup', 'aria-controls', 'aria-expanded');
      remember(menu, 'role', 'id', 'aria-labelledby', 'hidden', 'tabindex');
      identify(trigger);
      identify(menu);
      group.setAttribute('role', 'presentation');
      trigger.setAttribute('role', 'menuitem');
      trigger.setAttribute('aria-haspopup', 'menu');
      trigger.setAttribute('aria-controls', menu.id);
      trigger.setAttribute('aria-expanded', 'false');
      trigger.tabIndex = -1;
      menu.setAttribute('role', 'menu');
      menu.setAttribute('aria-labelledby', trigger.id);
      // A scrollable menu must not acquire its own Tab stop in Firefox.
      menu.tabIndex = -1;
      menu.hidden = true;
      for (const item of items) {
        remember(item, 'role', 'tabindex');
        item.setAttribute('role', 'menuitem');
        item.tabIndex = -1;
      }
      groups.push({group, trigger, menu, items});
    }

    // aria-disabled menu items stay reachable so their names can be read.
    function visible(node) {
      if (node.matches('[hidden], [inert], :disabled')) return false;
      const style = win.getComputedStyle(node);
      return style.display !== 'none' && style.visibility === 'visible';
    }
    const entries = () => groups.filter(g => visible(g.group) && visible(g.trigger));

    function tabStop(button) {
      if (stop) stop.tabIndex = -1;
      stop = button;
      if (stop) stop.tabIndex = 0;
    }

    function reveal() {
      if (!opened || !opened.items.includes(stop)) return;
      const {menu} = opened;
      const row = stop.getBoundingClientRect();
      const top = menu.getBoundingClientRect().top + menu.clientTop;
      const bottom = top + menu.clientHeight;
      if (row.top < top || row.height > menu.clientHeight) menu.scrollTop += row.top - top;
      else if (row.bottom > bottom) menu.scrollTop += row.bottom - bottom;
    }

    function position() {
      if (!opened) return;
      const {group, trigger, menu} = opened;
      const anchor = trigger.getBoundingClientRect();
      const box = group.getBoundingClientRect();
      const bar = root.getBoundingClientRect();
      const view = win.visualViewport;
      let left = Math.max(bar.left, view?.offsetLeft || 0);
      let right = Math.min(bar.right, view ? view.offsetLeft + view.width : doc.documentElement.clientWidth);
      let top = view?.offsetTop || 0;
      let bottom = top + (view?.height || doc.documentElement.clientHeight);
      // A scrollable window or a clipped host can be smaller than the viewport.
      for (let node = root.parentElement; node && node !== doc.body; node = node.parentElement) {
        const style = win.getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        if (style.overflowX !== 'visible') {
          left = Math.max(left, rect.left + node.clientLeft);
          right = Math.min(right, rect.left + node.clientLeft + node.clientWidth);
        }
        if (style.overflowY !== 'visible') {
          top = Math.max(top, rect.top + node.clientTop);
          bottom = Math.min(bottom, rect.top + node.clientTop + node.clientHeight);
        }
      }
      const below = bottom - anchor.bottom;
      const above = anchor.top - top;
      menu.style.maxWidth = Math.max(0, Math.floor(right - left)) + 'px';
      menu.style.maxHeight = Math.max(0, Math.floor(Math.max(above, below))) + 'px';
      const x = Math.max(left, Math.min(anchor.left, right - menu.offsetWidth));
      const y = menu.offsetHeight <= below ? anchor.bottom : anchor.top - menu.offsetHeight;
      menu.style.left = (x - box.left - group.clientLeft) + 'px';
      menu.style.top = (y - box.top - group.clientTop) + 'px';
      reveal();
    }

    function close() {
      if (!opened) return;
      const {trigger, menu, style} = opened;
      opened = null;
      watching.abort();
      trigger.setAttribute('aria-expanded', 'false');
      menu.hidden = true;
      // Read back pending CSSOM writes before removal or Blink/WebKit can leave style="".
      if (style !== null) menu.setAttribute('style', style);
      else if (menu.getAttribute('style') !== null) menu.removeAttribute('style');
      tabStop(current.trigger);
    }

    function watch() {
      watching = new AbortController();
      const options = {signal: watching.signal};
      const capture = {...options, capture: true};
      const outside = event => {
        if (!event.composedPath().includes(root)) close();
      };
      doc.addEventListener('pointerdown', outside, capture);
      doc.addEventListener('click', outside, capture);
      doc.addEventListener('scroll', event => {
        if (event.target !== opened?.menu) position();
      }, capture);
      win.addEventListener('blur', close, options);
      win.addEventListener('resize', position, options);
      win.visualViewport?.addEventListener('resize', position, options);
      win.visualViewport?.addEventListener('scroll', position, options);
      const observer = new ResizeObserver(position);
      observer.observe(root);
      if (root.parentElement) observer.observe(root.parentElement);
      watching.signal.addEventListener('abort', () => observer.disconnect(), {once: true});
    }

    function browse(item) {
      tabStop(item);
      item.focus({preventScroll: true});
      reveal();
    }

    function open(entry, last = false) {
      close();
      current = entry;
      const {trigger, menu, items} = entry;
      const choices = items.filter(visible);
      if (!choices.length) {
        tabStop(trigger);
        trigger.focus();
        return;
      }
      opened = entry;
      entry.style = menu.getAttribute('style');
      menu.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      position();
      watch();
      browse(last ? choices.at(-1) : choices[0]);
    }

    function refresh() {
      if (signal.aborted) return;
      const available = entries();
      if (opened && available.includes(opened)) {
        const choices = opened.items.filter(visible);
        if (choices.length) {
          position();
          if (!choices.includes(stop)) browse(choices[0]);
          return;
        }
      }
      close();
      if (!available.includes(current)) current = available[0] || null;
      tabStop(current?.trigger);
    }

    function focus() {
      if (signal.aborted) return;
      refresh();
      stop?.focus();
    }

    root.addEventListener('focusin', event => {
      const entry = groups.find(g => g.trigger === event.target);
      if (entry) {
        close();
        current = entry;
        tabStop(entry.trigger);
      } else if (opened?.items.includes(event.target)) {
        tabStop(event.target);
        reveal();
      }
    }, {signal});
    root.addEventListener('focusout', event => {
      if (!root.contains(event.relatedTarget)) close();
    }, {signal});
    // Keep the menu open until click even on browsers that blur on mouse down.
    root.addEventListener('mousedown', event => {
      if (opened && event.button === 0 && event.target.closest('button')) event.preventDefault();
    }, {signal});
    root.addEventListener('click', event => {
      if (event.defaultPrevented) return;
      const button = event.target.closest('button');
      const entry = groups.find(g => g.trigger === button);
      if (entry && entries().includes(entry)) {
        if (opened === entry) {
          close();
          button.focus({preventScroll: true});
        } else open(entry);
      } else if (opened?.items.includes(button) && visible(button)) {
        if (button.getAttribute('aria-disabled') === 'true') return browse(button);
        const {trigger} = opened;
        close();
        trigger.focus({preventScroll: true});
        onCommand?.(button.dataset.command, button);
      }
    }, {signal});

    function move(nodes, node, key) {
      if (key === 'Home') return nodes[0];
      if (key === 'End') return nodes.at(-1);
      const step = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
      return nodes[(nodes.indexOf(node) + step + nodes.length) % nodes.length];
    }

    root.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
          event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const {key, target} = event;
      const entry = groups.find(g => g.trigger === target);
      if (!entry && !opened?.items.includes(target)) return;
      // Enter and Space activate buttons through their native click only.
      if (key === 'Enter' && event.repeat) event.preventDefault();
      const edge = key === 'Home' || key === 'End';
      if (key === 'Escape' && opened) {
        close();
        current.trigger.focus({preventScroll: true});
      } else if (key === 'ArrowLeft' || key === 'ArrowRight' || (entry && edge)) {
        const next = move(entries(), current, key);
        if (opened) open(next);
        else next.trigger.focus();
      } else if (key === 'ArrowDown' || key === 'ArrowUp' || edge) {
        if (entry) open(entry, key === 'ArrowUp');
        else browse(move(opened.items.filter(visible), target, key));
      } else return;
      event.preventDefault();
    }, {signal});

    function destroy() {
      if (signal.aborted) return;
      events.abort();
      close();
      for (const [node, name, value] of saved) {
        if (value === null) node.removeAttribute(name);
        else node.setAttribute(name, value);
      }
      saved.length = groups.length = 0;
      current = stop = null;
      bars.delete(root);
    }

    const bar = {focus, refresh, close, destroy};
    bars.set(root, bar);
    refresh();
    return bar;
  };
})();
