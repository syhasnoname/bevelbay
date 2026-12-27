(() => {
  'use strict';

  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;
  const lists = new WeakMap();
  let nextOption = 0;

  ui.createList = function createList(root, {
    items = [], selectedId, emptyText = '', onChange
  } = {}) {
    if (lists.has(root)) return lists.get(root);

    const doc = root.ownerDocument;
    const saved = ['role', 'tabindex', 'aria-activedescendant'].map(name => [name, root.getAttribute(name)]);
    const children = Array.from(root.childNodes);
    const hadClass = root.classList.contains('rui-list');
    const events = new AbortController();
    const { signal } = events;
    let rows = [];
    let index = -1;

    function element(className, text) {
      const node = doc.createElement('div');
      node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function option(item) {
      const row = element('rui-option');
      // Keep record IDs separate from document IDs, even across lists with the same data.
      do { row.id = 'rui-option-' + ++nextOption; } while (doc.getElementById(row.id));
      row.dataset.id = item.id;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      row.append(element('rui-option-label', item.label));
      if (item.description) row.append(element('rui-option-description', item.description));
      return row;
    }

    // Only scroll the list. Filtering must not move the host page or steal input focus.
    function reveal() {
      if (index < 0) return;
      const rect = root.children[index].getBoundingClientRect();
      const top = root.getBoundingClientRect().top + root.clientTop;
      const bottom = top + root.clientHeight;
      if (rect.top < top || rect.height > root.clientHeight) root.scrollTop += rect.top - top;
      else if (rect.bottom > bottom) root.scrollTop += rect.bottom - bottom;
    }

    function activate(next, notify = true) {
      if (index >= 0) root.children[index].setAttribute('aria-selected', 'false');
      index = next;
      if (index < 0) {
        root.removeAttribute('aria-activedescendant');
      } else {
        const row = root.children[index];
        row.setAttribute('aria-selected', 'true');
        root.setAttribute('aria-activedescendant', row.id);
        reveal();
      }
      if (notify) onChange?.(index < 0 ? null : { ...rows[index] });
    }

    function setItems(next, preferredId) {
      if (signal.aborted) return;
      // Validate the entire replacement before touching the current selection or DOM.
      if (!Array.isArray(next)) throw new TypeError('Expected an array of list items');
      const ids = new Set();
      for (const item of next) {
        if (typeof item?.id !== 'string' || !item.id.trim() || ids.has(item.id)) {
          throw new TypeError('Each list item needs a unique, non-empty string id');
        }
        if (typeof item.label !== 'string' ||
            (item.description !== undefined && typeof item.description !== 'string')) {
          throw new TypeError('List labels and descriptions must be strings');
        }
        ids.add(item.id);
      }
      const previous = rows[index]?.id;
      const wanted = ids.has(preferredId) ? preferredId : previous;
      const found = next.findIndex(item => item.id === wanted);
      const fallback = Math.min(Math.max(index, 0), next.length - 1);
      const nodes = next.map(option);
      if (!nodes.length) {
        const empty = element('rui-list-empty', typeof emptyText === 'function' ? emptyText() : emptyText);
        empty.setAttribute('role', 'status');
        nodes.push(empty);
      }
      const initial = !lists.has(root);
      if (initial) {
        root.classList.add('rui-list');
        root.setAttribute('role', 'listbox');
        root.tabIndex = 0;
      }
      root.replaceChildren(...nodes);
      // The host may edit its records in place before the next call to setItems.
      rows = next.map(item => ({ ...item }));
      index = -1;
      const active = found < 0 ? fallback : found;
      activate(active, !initial && previous !== rows[active]?.id);
    }

    function select(id) {
      if (signal.aborted) return;
      const next = rows.findIndex(item => item.id === id);
      if (next >= 0 && next !== index) activate(next);
    }

    function focus() {
      if (signal.aborted) return;
      root.focus();
      reveal();
    }

    function destroy() {
      if (signal.aborted) return;
      events.abort();
      root.replaceChildren(...children);
      root.classList.toggle('rui-list', hadClass);
      for (const [name, value] of saved) {
        if (value === null) root.removeAttribute(name);
        else root.setAttribute(name, value);
      }
      rows = [];
      index = -1;
      lists.delete(root);
    }

    setItems(items, selectedId);
    root.addEventListener('focus', () => {
      if (root.matches(':focus-visible')) reveal();
    }, { signal });
    root.addEventListener('click', event => {
      const row = event.target.closest('.rui-option');
      if (row?.parentNode !== root) return;
      root.focus({preventScroll: true});
      select(row.dataset.id);
    }, { signal });
    root.addEventListener('keydown', event => {
      if (index < 0 || event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      let next;
      switch (event.key) {
        case 'ArrowUp': next = Math.max(0, index - 1); break;
        case 'ArrowDown': next = Math.min(rows.length - 1, index + 1); break;
        case 'Home': next = 0; break;
        case 'End': next = rows.length - 1; break;
        default: return;
      }
      event.preventDefault();
      if (next !== index) activate(next);
    }, { signal });

    const list = {
      get selectedId() { return rows[index]?.id ?? null; },
      setItems, select, focus, destroy
    };
    lists.set(root, list);
    return list;
  };
})();
