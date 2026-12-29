# File manager example

[简体中文](files.zh-CN.md)

Use the file manager example to browse folders, select a file, preview it and return to the same list. It combines existing controls over in-memory data. It has no disk access, editing or persistence.

For a smaller change, keep the existing renderer, routing, data, selection and manual edits. Reuse the host’s command handlers. Add a [tree](tree.md) for nested navigation, a [list](collections.md) for flat records or a [menu bar or toolbar](commands.md) for commands. Ordinary action rows keep their natural Tab order. Adding one control does not require the file manager assets.

## Standalone page

Open [Teal98](../assets/examples/files.html) or [CobaltXP](../assets/examples/files-xp.html) offline. Neither needs desktop files. Keep these pages in `assets/examples/` with the relative paths shown there. Both use [language.js](../assets/locales/language.js) for the page switch. Keep the header outside the mount point.

For a single language, save this page in a copy of `assets/`. Copy the linked resources in their relative folders and keep the [MIT license and credit](../LICENSE). Load the styles and ordinary scripts once in the order shown. Give each instance a dedicated container with width and height inside `.rui98` for Teal98.

**For XP**, replace every `themes/teal98/` path below with `themes/cobaltxp/`, including `icons.js`. Replace `rui98` with `rui-theme-cobaltxp` and add `iconProvider: BevelBay.xpIcon,` alongside `locale` in the first `mountFiles` call. Check the function exists. The default is `BevelBay.icon` for Teal98. Older kits may lack XP rules in `files.css` or provider support in `files.js`. Check loaded copies before editing and ask before upgrading.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>File Manager</title>
<link rel="stylesheet" href="themes/teal98/theme.css">
<link rel="stylesheet" href="themes/teal98/tools.css">
<link rel="stylesheet" href="themes/teal98/collections.css">
<link rel="stylesheet" href="themes/teal98/menubar.css">
<link rel="stylesheet" href="themes/teal98/toolbar.css">
<link rel="stylesheet" href="themes/teal98/tree.css">
<link rel="stylesheet" href="examples/files.css">
<body class="rui98" style="margin:0">
<main id="files" style="width:min(100%,800px);height:500px;max-height:100dvh"></main>
<script src="themes/teal98/icons.js"></script>
<script src="components/list.js"></script>
<script src="components/menubar.js"></script>
<script src="components/toolbar.js"></script>
<script src="components/tree.js"></script>
<script src="examples/scenes.js"></script>
<script src="examples/files-data.js"></script>
<script src="examples/files.js"></script>
<script>
let data = BevelBay.fileSample();
const manager = BevelBay.mountFiles(document.querySelector('#files'), {
  locale: document.documentElement.lang,
  data, currentId: 'summer',
  onOpen(fileId) { console.log(fileId); }
});
</script>
</body>
</html>
```

`BevelBay.mountFiles` defaults to English, fresh sample data and the `summer` folder. It accepts `en` and `zh-CN`. `onOpen(fileId)` runs once after a file preview opens. Use it to observe the result. Opening a folder, refreshing a preview or switching languages should produce no log entry.

## Existing desktop

The [XP desktop](../assets/examples/index-xp.html) passes `BevelBay.fileManager` to `createHome`. Wherever `files` is already registered, use only `desk.open('files')`. The `fileManager` adapter in `files-data.js` passes `iconProvider: desk.icon` to `mountFiles`. Preserve this option in custom registrations. Check older adapters too.

For a new registration, reuse the [desktop](desktop.md), including its theme, icons and desktop files. Add only missing resources from the page above, in the same relative order. Reuse `scenes.js` if the album already loads it. In the existing [app registration](extend.md) code, register once if the ID `files` is free. Omit the second line to let the user open the window later.

```js
desk.register(BevelBay.fileManager);
desk.open('files');
```

The adapter mounts the content inside the desktop window. Keep the existing title bar and language switch. Closing or minimizing preserves the instance. For custom data or callbacks, adapt the [registration object](../assets/examples/files-data.js) at the host's registration point and return the handle from `mount(container, desk)` so the desktop can forward its lifecycle calls.

## Update without remounting

- `BevelBay.fileSample()` returns fresh `{nodes, files}`. Folders use `{id, parentId, label}` with `parentId: null` for roots. Files use `{id, folderId, label, description}` plus a scene index (`scene` 0, 1 or 2) or plain `text`. Supply the complete second line in `description`. Labels, descriptions and text can be shared strings or maps keyed by `en` and `zh-CN`. Use stable, nonempty string IDs, unique within each set. Keep IDs unchanged when translating or reordering.
- To try an update, open **P-03** in the standalone snippet. Run the following in the page console. It changes the description and reverses the file order. The preview should update in place without another open event.

```js
const next = {
  nodes: data.nodes,
  files: data.files.map(file => file.id === 'P-03'
    ? {...file, description: {en: 'P-03 · Night sky', 'zh-CN': 'P-03 · 星空'}}
    : file).reverse()
};
manager.setData(next);
data = next;
```

- Prepare the next data separately. Update the host only after `manager.setData(next)` succeeds. Invalid hierarchies, duplicate file IDs and unknown `folderId` values throw before replacement. Each folder remembers its selection and scroll position. Removing the previewed file returns to the list with a nearby selection if possible. A missing current folder falls back to the first root or the empty state.
- In a custom host, forward language changes with `manager.onLocaleChange(locale)` and visibility changes with `manager.onVisibility(visible, reason)`. Use `manager.focus()` when handing focus to the app. Repeated mounting on the same root returns its instance. Call `manager.destroy()` only on teardown. For a copy-only follow-up, change just the requested string in the requested language.

## Check the command target

1. In the standalone snippet, select **P-03** by its ID. Open it separately with Enter in the list, **File → Open** and the toolbar's **Open**. Check for the night scene and one log entry per action. Esc or **Back** should return focus to the list with **P-03** selected.
2. When adapting existing controls, route all three entry points to one `open` handler per instance. Keep the last focused pane as the source while moving through the menu or toolbar. Recheck `tree.activeId` or `list.selectedId` and command availability before acting. The example handles this internally. Avoid duplicate listeners.
3. Browse to **Winter** in the tree. The current path and files stay put until you click the name, press Enter or use **Open** from the tree. The empty folder disables file opening. **Up** follows the current folder's parent and is disabled at the root.
4. With at least 640 px inside the manager, **Folders** shows or hides the tree beside the list. Below that, use **Folders** and **Files** to switch panels. Try 320 px, touch and long names. Change language and width during preview. Go back and verify the same ID and updated description. On the desktop, close and reopen the window to check selection. A second instance with the same IDs should stay unchanged.
