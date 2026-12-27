(() => {
  'use strict';

  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;
  const trees = new WeakMap();
  let nextItem = 0;

  // Iterative preorder keeps sibling order even for deep, child-first input.
  function preorder(roots, visibleOnly = false) {
    const stack = roots.slice().reverse();
    const order = [];
    while (stack.length) {
      const node = stack.pop();
      order.push(node);
      if (visibleOnly && !node.expanded) continue;
      for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
    }
    return order;
  }

  function build(nodes) {
    if (!Array.isArray(nodes)) throw new TypeError('Expected an array of tree nodes');
    const byId = new Map();
    const roots = [];
    for (const record of nodes) {
      const {id, parentId, label} = record ?? {};
      if (typeof id !== 'string' || !id.trim() || byId.has(id)) {
        throw new TypeError('Each tree node needs a unique, non-empty string id');
      }
      if (typeof label !== 'string' || !label.trim()) {
        throw new TypeError('Tree labels must be non-empty strings');
      }
      byId.set(id, {id, parentId, label, children: []});
    }
    for (const node of byId.values()) {
      if (node.parentId === null) {
        roots.push(node);
      } else {
        node.parent = byId.get(node.parentId);
        if (!node.parent) throw new TypeError('Unknown tree parentId');
        node.parent.children.push(node);
      }
    }
    // With one known parent per non-root, only cycles can leave nodes unreachable.
    const order = preorder(roots);
    if (order.length !== byId.size) throw new TypeError('Cycle in tree nodes');
    return {byId, roots, order};
  }

  function lookup(byId, id) {
    if (id === null) return null;
    if (!byId.has(id)) throw new RangeError('Unknown tree id');
    return byId.get(id);
  }

  function expand(node, value) {
    node.expanded = value;
    node.group.hidden = !value;
    node.item.setAttribute('aria-expanded', String(value));
  }

  function expandParents(node) {
    for (let p = node?.parent; p; p = p.parent) expand(p, true);
  }

  function visibleAncestor(node) {
    let result = node;
    for (let p = node?.parent; p; p = p.parent) {
      if (!p.expanded) result = p;
    }
    return result;
  }

  ui.createTree = function createTree(root, {nodes = [], currentId = null, onActivate} = {}) {
    if (trees.has(root)) return trees.get(root);

    const doc = root.ownerDocument;
    const saved = ['class', 'role', 'tabindex', 'aria-activedescendant'].map(name => [name, root.getAttribute(name)]);
    const children = Array.from(root.childNodes);
    const events = new AbortController();
    const {signal} = events;
    let model;
    let current = null;
    let active = null;

    function element(className, tag = 'div') {
      const el = doc.createElement(tag);
      el.className = className;
      return el;
    }

    function render(node, selected) {
      const item = node.item = element('rui-tree-item');
      const scope = root.getRootNode();
      do { item.id = 'rui-tree-item-' + ++nextItem; }
      while (scope.getElementById?.(item.id) || doc.getElementById(item.id));
      item.setAttribute('role', 'treeitem');
      item.setAttribute('aria-label', node.label);
      item.setAttribute('aria-selected', String(selected));
      item.dataset.id = node.id;

      const row = node.row = element('rui-tree-row');
      node.depth = node.parent ? node.parent.depth + 1 : 0;
      row.style.setProperty('--rui-depth', node.depth);
      const toggle = element('rui-tree-toggle', 'span');
      toggle.setAttribute('aria-hidden', 'true');
      const label = element('rui-tree-label', 'span');
      label.textContent = node.label;
      row.append(toggle, label);
      item.append(row);
      if (node.children.length) {
        node.group = element('rui-tree-group');
        node.group.setAttribute('role', 'group');
        expand(node, model?.byId.get(node.id)?.expanded === true);
        item.append(node.group);
      }
    }

    // Measure only the row, not its subtree. Never scroll the host page.
    function reveal() {
      if (!active || !root.clientHeight) return;
      const rect = active.row.getBoundingClientRect();
      const top = root.getBoundingClientRect().top + root.clientTop;
      const bottom = top + root.clientHeight;
      if (rect.top <= top && rect.bottom >= bottom) return;
      if (rect.top < top || rect.height > root.clientHeight) root.scrollTop += rect.top - top;
      else if (rect.bottom > bottom) root.scrollTop += rect.bottom - bottom;
    }

    function move(node) {
      if (active) active.item.removeAttribute('data-active');
      active = node;
      if (node) {
        node.item.dataset.active = 'true';
        root.setAttribute('aria-activedescendant', node.item.id);
        reveal();
      } else root.removeAttribute('aria-activedescendant');
    }

    function setNodes(records) {
      if (signal.aborted) return;
      const next = build(records);
      const selected = model ? next.byId.get(current?.id) || null : lookup(next.byId, currentId);
      const cursor = next.byId.get(active?.id) || selected || next.roots[0] || null;
      const fragment = doc.createDocumentFragment();
      for (const node of next.order) {
        render(node, node === selected);
        (node.parent?.group || fragment).append(node.item);
      }
      // Only the initial selection opens ancestors. Refresh preserves manual collapses.
      if (!model) {
        expandParents(selected);
        root.classList.add('rui-tree');
        root.setAttribute('role', 'tree');
        root.tabIndex = 0;
      }
      model = next;
      current = selected;
      root.replaceChildren(fragment);
      move(visibleAncestor(cursor));
    }

    function setCurrent(id) {
      if (signal.aborted) return;
      const node = lookup(model.byId, id);
      current?.item.setAttribute('aria-selected', 'false');
      current = node;
      if (!node) return;
      expandParents(node);
      node.item.setAttribute('aria-selected', 'true');
      move(node);
    }

    function focus() {
      if (signal.aborted) return;
      root.focus({preventScroll: true});
      reveal();
    }

    function destroy() {
      if (signal.aborted) return;
      events.abort();
      resize.disconnect();
      root.replaceChildren(...children);
      for (const [name, value] of saved) {
        if (value === null) root.removeAttribute(name);
        else root.setAttribute(name, value);
      }
      model = current = active = null;
      trees.delete(root);
    }

    setNodes(nodes);
    // Wrapping on resize can move the cursor out of a focused tree's viewport.
    const resize = new ResizeObserver(() => {
      if (root.matches(':focus')) reveal();
    });
    resize.observe(root);
    root.addEventListener('focus', () => {
      if (root.matches(':focus-visible')) reveal();
    }, {signal});
    root.addEventListener('click', event => {
      if (event.defaultPrevented) return;
      const target = event.target;
      const item = target.closest('.rui-tree-item');
      const node = item && model.byId.get(item.dataset.id);
      if (!node || node.item !== item || visibleAncestor(node) !== node) return;
      const toggle = node.group && target.matches('.rui-tree-toggle');
      if (!toggle && !target.matches('.rui-tree-label')) return;
      root.focus({preventScroll: true});
      if (toggle) expand(node, !node.expanded);
      move(node);
      if (!toggle) onActivate?.(node.id);
    }, {signal});
    root.addEventListener('keydown', event => {
      if (!active || event.target !== root || event.defaultPrevented ||
          event.isComposing || event.keyCode === 229 ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const {key} = event;
      let next = active;
      switch (key) {
        case 'Enter':
          event.preventDefault();
          if (!event.repeat) {
            reveal();
            onActivate?.(active.id);
          }
          return;
        case 'ArrowRight':
          if (active.expanded) next = active.children[0];
          else if (active.group) expand(active, true);
          break;
        case 'ArrowLeft':
          if (active.expanded) expand(active, false);
          else if (active.parent) next = active.parent;
          break;
        case 'Home': next = model.roots[0]; break;
        case 'End': next = preorder(model.roots, true).at(-1); break;
        case 'ArrowUp':
        case 'ArrowDown': {
          const rows = preorder(model.roots, true);
          const step = key === 'ArrowUp' ? -1 : 1;
          next = rows[rows.indexOf(active) + step] || active;
          break;
        }
        default: return;
      }
      event.preventDefault();
      move(next);
    }, {signal});

    const tree = {
      get currentId() { return current?.id ?? null; },
      get activeId() { return active?.id ?? null; },
      setNodes, setCurrent, focus, destroy
    };
    trees.set(root, tree);
    return tree;
  };
})();
