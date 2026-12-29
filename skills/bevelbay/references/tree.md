# Single-selection folder tree

[简体中文](tree.zh-CN.md)

Use a tree for expandable folders or categories. For a flat set of records where the arrow keys change the selection, use a [single-selection list](collections.md). Keep an existing results list and its handlers when adding folder navigation.

## Start with three files

Use one theme root. Load its base once, then its tree stylesheet.

- Teal98 · `.rui98` · [theme.css](../assets/themes/teal98/theme.css) → [tree.css](../assets/themes/teal98/tree.css)
- CobaltXP · `.rui-theme-cobaltxp` · [theme.css](../assets/themes/cobaltxp/theme.css) → [tree.css](../assets/themes/cobaltxp/tree.css)

Give an empty container inside the root an accessible name. Load [tree.js](../assets/components/tree.js) before mounting. The script builds the rows and handles keys. The stylesheet supplies folder symbols. No menu, list, desktop, icon script or language helper is required. If an older kit lacks the matching CSS, stop before editing and explain the gap. Keep the [MIT license and credit](../LICENSE) with copied files.

Save this HTML in a copy of `assets/` and open it locally. For XP, change both stylesheet directories and the theme class on `main` as above. The app supplies the folders and notes. The tree has no file system access.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Field notes</title>
<link rel="stylesheet" href="themes/teal98/theme.css">
<link rel="stylesheet" href="themes/teal98/tree.css">
<main class="rui98 rui-panel">
  <div id="folders" aria-label="Field note folders"></div>
  <p><output id="path" style="overflow-wrap:anywhere"></output></p>
  <button type="button" class="rui-btn" id="read">Read note</button>
  <p id="preview"></p>
</main>
<script src="components/tree.js"></script>
<script>
let nodes = [
  {id: 'coast', parentId: null, label: 'Coast'},
  {id: 'summer', parentId: 'coast', label: 'Summer'},
  {id: 'winter', parentId: 'coast', label: 'Winter'}
];
const notes = new Map([['summer', 'Two terns landed on the pier.']]);
const read = document.querySelector('#read');
const preview = document.querySelector('#preview');
let openId = null;
const tree = BevelBay.createTree(document.querySelector('#folders'), {
  nodes, currentId: 'summer',
  onActivate(id) {
    tree.setCurrent(id);
    render();
  }
});

function render() {
  const byId = new Map(nodes.map(node => [node.id, node]));
  const path = [];
  for (let node = byId.get(tree.currentId); node; node = byId.get(node.parentId)) {
    path.unshift(node.label);
  }
  document.querySelector('#path').textContent = path.join(' / ') || 'No folder selected';
  read.disabled = !notes.has(tree.currentId);
  if (openId !== tree.currentId) openId = null;
  preview.textContent = notes.get(openId) ?? '';
}
read.onclick = () => {
  openId = tree.currentId;
  render();
};
render();
</script>
</html>
```

Tab to **Read note** and press Enter. Press Shift+Tab to return to the tree. Press Down to browse **Winter**. The **Summer** path and note stay visible. Press Left twice to reach and collapse **Coast**. The note stays visible. Press Right to expand, End to reach **Winter**, then Enter. The path changes, the note clears and **Read note** becomes disabled. See [Album Folders](../assets/examples/folders.html) for a bilingual example or [Bay Journal](../assets/examples/navigation-xp.html) for a tree with commands in XP.

## Keep browsing separate from entering

- The tree has one Tab stop. Focus stays on the container and `aria-activedescendant` tracks the visible cursor. Up, Down, Home and End move among visible rows without wrapping. Right expands or visits the first child. Left collapses or visits the parent. Clicking the expand or collapse control moves the cursor to that row and toggles the branch. Collapsing an ancestor can hide the current folder without changing the app's path or contents.
- The read-only properties `tree.activeId` and `tree.currentId` identify the cursor and the folder the app accepted, respectively. Clicking a name or pressing Enter once calls `onActivate(id)` after moving the cursor. The example accepts every request. In an existing app, check the target first. To decline, return without calling `tree.setCurrent(id)`. Avoid a second click or Enter handler.
- Pass the host's current folder ID as `currentId` at mount. Its ancestors open automatically. If omitted or `null`, the cursor starts on the first root with no current folder. An empty tree has neither.
- To reveal the current folder again, call `tree.setCurrent(tree.currentId)` and, if the user wants to move focus there, `tree.focus()`. Use `tree.setCurrent(null)` to clear the current folder while keeping the cursor. Programmatic changes do not fire the callback. When the host changes folders, update the tree and refresh the app's content together.

## Update an existing app

Use a stable, unique, nonempty string `id`, a `parentId` pointing to another node or `null` for a root, and a nonempty plain-text `label`. Multiple roots, repeated labels and children before parents are valid. Siblings follow input order. Unknown current IDs throw.

The tree copies its data. For a rename, reorder or translation, prepare a new array and call `setNodes` before replacing the host's data. Add this function to the example's script.

```js
function replaceFolders(next) {
  tree.setNodes(next);
  nodes = next;
  render();
}
```

- Invalid nodes, duplicate IDs, missing parents and cycles throw synchronously before the tree changes. Catch errors at the update boundary. Keep the previous data, selection and preview on failure. The tree retains its rows, expansion, scroll position and focus. An empty array is valid.
- Surviving IDs keep their expansion and current state. Avoid calling `setCurrent` after every refresh because it reopens collapsed ancestors. If the current folder disappears, `currentId` becomes `null`. Clear stale content and disable actions until the host chooses a replacement. A missing cursor falls back to the current folder or first root. A hidden cursor moves to the nearest visible ancestor.
- Scope lookups to each instance and preserve external focus when refreshing. Preserve manual edits, routes and selection by stable ID. When entering a different folder, restore its saved record ID if valid. Refresh details and actions even when the ID stays the same. Keep business data outside generated rows. Reusing a root returns the existing instance. On unmount call `tree.destroy()` to release listeners and restore the root. Repeated cleanup is safe.

Check duplicate names, a rejected request, an invalid update and two trees sharing the same record IDs. Test keyboard focus, long labels and separate touch targets for the toggle and name at 320 px.
