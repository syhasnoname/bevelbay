# Menu bars and toolbars

[简体中文](commands.zh-CN.md)

## Choose by interaction

Start with [theme.css](../assets/themes/teal98/theme.css) once. Keep the [MIT license and credit](../LICENSE) with copied files.

| What the user needs | What to use | Add to the theme |
| --- | --- | --- |
| A search field or ordinary buttons, each reachable by Tab | [`rui-action-row`](collections.md) for layout | `tools.css` only |
| Choose one value from a drop-down list | [Native `select`](controls.md) with `rui-select` | `forms.css` only |
| Group commands under headings such as File and View | Single-level menu bar | [menubar.css](../assets/themes/teal98/menubar.css) and [menubar.js](../assets/components/menubar.js) |
| Move among visible command buttons with arrow keys from one Tab stop | Toolbar | [toolbar.css](../assets/themes/teal98/toolbar.css) and [toolbar.js](../assets/components/toolbar.js) |

Each bar works alone. For both, load both pairs. Load component styles after the theme and before app styles. Load ordinary scripts after the markup and before mounting. Neither bar needs a desktop, icons, a list or a language helper.

## Share a command across two bars

Save this page in a copy of `assets/`. For just one bar, omit the other bar's stylesheet, entire outer `div` and script tag with `src`. The same app code works in all three cases.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Reader</title>
<link rel="stylesheet" href="themes/teal98/theme.css">
<link rel="stylesheet" href="themes/teal98/menubar.css">
<link rel="stylesheet" href="themes/teal98/toolbar.css">
<main class="rui98 rui-panel" id="reader">
  <div class="rui-menubar" aria-label="Reader commands">
    <div class="rui-menu-group">
      <button type="button">Page</button>
      <div class="rui-menu" hidden>
        <button type="button" data-command="prev" aria-disabled="true">Previous</button>
        <button type="button" data-command="next">Next</button>
      </div>
    </div>
  </div>
  <div class="rui-toolbar" aria-label="Page navigation">
    <button type="button" class="rui-btn" data-command="prev" disabled>Previous</button>
    <button type="button" class="rui-btn" data-command="next">Next</button>
  </div>
  <output></output>
</main>
<script src="components/menubar.js"></script>
<script src="components/toolbar.js"></script>
<script>
function mountReader(root) {
  let page = 1;
  const menuRoot = root.querySelector('.rui-menubar');
  const toolbarRoot = root.querySelector('.rui-toolbar');
  const menu = menuRoot && BevelBay.createMenuBar(menuRoot, {onCommand});
  const toolbar = toolbarRoot && BevelBay.createToolbar(toolbarRoot, {onCommand});

  function canRun(id) {
    return id === 'prev' ? page > 1 : id === 'next' && page < 3;
  }
  function onCommand(id) {
    if (!canRun(id)) return;
    page += id === 'next' ? 1 : -1;
    render();
  }
  function render() {
    root.querySelector('output').textContent = 'Page ' + page + ' of 3';
    for (const button of menuRoot?.querySelectorAll('[data-command]') ?? []) {
      button.setAttribute('aria-disabled', String(!canRun(button.dataset.command)));
    }
    for (const button of toolbarRoot?.querySelectorAll('[data-command]') ?? []) {
      button.disabled = !canRun(button.dataset.command);
    }
    menu?.refresh();
    toolbar?.refresh();
  }
  render();
  return () => {
    menu?.destroy();
    toolbar?.destroy();
  };
}
const unmount = mountReader(document.querySelector('#reader'));
</script>
</html>
```

Choose **Next** once to reach page 2. Both commands should now be available. Advance again from either bar. On page 3, **Next** remains browsable in the menu but cannot run. The toolbar skips it.

## Adapt an existing app

- Locate the requested instance, its renderer and existing actions. Preserve manual edits, ordinary rows, form behavior and unrelated handlers. Put each named bar inside `.rui98`. Use `type="button"` and give icon-only buttons an accessible name. Keep menu groups outside scrolling content that could clip the popup.
- [Check the space available](changes.md#keep-neighbors-in-place) for the whole bar. Even on a wide page, a narrow bar can increase button minimums. For an auto-height toolbar, add the heights of all button rows, row gaps, vertical padding and borders. If it shifts neighboring controls, adjust only this bar's spacing. Keep touch targets, focus rings and labels visible.
- The scripts manage roles, IDs and Tab stops. Repeat `rui-menu-group` for more headings. Keep command buttons as direct children of `.rui-menu` or `.rui-toolbar`. Use stable, nonempty `data-command` strings on command buttons. The same action uses the same ID across bars and languages. The host supplies all labels and decides what the command acts on.
- `onCommand(id, button)` receives the command string and the native button that invoked it. Route the action through one handler. Recheck availability and the current record by ID at execution time. If a click or Enter handler already performs the action, move that logic into the shared handler so it runs once.
- In [Photo Desk](../assets/examples/commands.html), the app also routes Enter on the [list](collections.md) to the same open action. Scope such shortcuts to the owning element. Skip repeated keydowns, composition, modified keys and handled events. Leave desktop Shift+Arrow and host shortcuts intact.

## Focus and updates

- **Menu bar.** Tab enters once. Left and Right switch headings. Enter, Space or Down opens a menu. Up and Down browse items, including those with `aria-disabled="true"`. Esc returns focus to the heading. On activation the popup closes and focus returns to the heading before `onCommand` runs. If the command opens a dialog, use the visible heading as the return target. Tab, outside clicks, loss of focus and `menu.close()` dismiss without pulling focus back.
- **Toolbar.** Tab enters once. Left and Right wrap. Home and End jump to the first and last available buttons. Use native `disabled`. Navigation skips hidden and disabled buttons. Enter and Space activate the focused button through its native click. When none are available, the toolbar leaves the Tab order. If focus would be lost, the host chooses a useful destination.
- **Refresh.** Update text, accessible names and availability in place, then call `refresh()` on each affected instance. Keep the menu structure intact. Toolbar buttons may be added or removed before refreshing. For a wording change, edit only the requested string in its original source.
- **Lifetime.** Both instances provide `focus()`. Mount once per root. Reinitializing the same root returns its instance. Close an open menu when hiding the app. On teardown call each instance's `destroy()` (here, `unmount()`) to release listeners and restore host attributes. Repeated destruction is safe.

Check one execution per action by keyboard and touch, disabled commands, Esc and Tab, and two instances with identical command IDs. Try long translations in a 320 px container. Check popup edges, visible focus and 44 px touch targets.
