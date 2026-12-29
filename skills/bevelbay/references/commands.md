# Menu bars and toolbars

[简体中文](commands.zh-CN.md)

## Choose by interaction

For styling alone, keep ordinary buttons individually tabbable. Add a toolbar only when one Tab stop and arrow navigation are wanted and authorized. If the keyboard requirements conflict, clarify them before editing. Keep the [MIT license and credit](../LICENSE) with copied files.

| Interaction | Files |
| --- | --- |
| Ordinary buttons | Keep the host layout. For the optional [`rui-action-row`](collections.md) layout, add the chosen theme’s `tools.css` |
| Choose one value | Native single-line `select.rui-select` with `forms.css` from [Teal98](controls.md) or [CobaltXP](cobaltxp.md) |
| Single-level menu bar | Load `theme.css` then `menubar.css` from [Teal98](../assets/themes/teal98/menubar.css) or [CobaltXP](../assets/themes/cobaltxp/menubar.css), plus [menubar.js](../assets/components/menubar.js) |
| [Teal98 toolbar](../assets/examples/toolbar.html) inside `.rui98` | [theme.css](../assets/themes/teal98/theme.css) → [toolbar.css](../assets/themes/teal98/toolbar.css) and [toolbar.js](../assets/components/toolbar.js) |
| [CobaltXP toolbar](../assets/examples/toolbar-xp.html) inside `.rui-theme-cobaltxp` | [theme.css](../assets/themes/cobaltxp/theme.css) → [toolbar.css](../assets/themes/cobaltxp/toolbar.css) and the same `toolbar.js` |

Reuse files by full path. Load component styles after the matching base theme and before app styles. Load each script once per page. Mount when the markup and script are ready. If an older package lacks the required XP style rules, leave the page intact and report the gap. Avoid mixing themes. Each bar works alone without a desktop, icons, a tree or a list.

**Bay Journal** combines both bars with a [tree](tree.md). Open [Teal98](../assets/examples/navigation.html) or [CobaltXP](../assets/examples/navigation-xp.html) offline. Browse with the arrow keys, press Enter to open a stop, then use the toolbar to mark it as a favorite. Switch languages and remove it from the Favorites menu. Both bars use the same command ID.

The pages share [layout](../assets/examples/navigation.css) and [app logic](../assets/examples/navigation.js). The demo also uses `tools.css`, theme icons, [language helper](../assets/locales/language.js) and [scenes](../assets/examples/scenes.js). Skip these extras for the controls alone.

## Standalone toolbar

Save this page in a copy of `assets/`. For Teal98, change both stylesheet directories and the theme class on `main`.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cards</title>
<link rel="stylesheet" href="themes/cobaltxp/theme.css">
<link rel="stylesheet" href="themes/cobaltxp/toolbar.css">
<main class="rui-theme-cobaltxp">
  <div class="rui-toolbar" id="cards" aria-label="Card actions">
    <button type="button" class="rui-btn" data-command="prev">Previous</button>
    <button type="button" class="rui-btn" data-command="next">Next</button>
    <button type="button" class="rui-btn" data-command="favorite" aria-pressed="false">Favorite</button>
  </div>
  <output id="current"></output>
</main>
<script src="components/toolbar.js"></script>
<script>
const row = document.getElementById('cards');
const [prev, next, favorite] = row.children;
const cards = ['A', 'B', 'C'];
const saved = new Set();
let index = 1;
const bar = BevelBay.createToolbar(row, {
  onCommand(id) {
    const card = cards[index];
    if (id === 'prev' && index > 0) index--;
    if (id === 'next' && index < cards.length - 1) index++;
    if (id === 'favorite') {
      if (saved.has(card)) saved.delete(card);
      else saved.add(card);
    }
    render();
  }
});
function render() {
  document.getElementById('current').textContent = cards[index];
  prev.disabled = index === 0;
  next.disabled = index === cards.length - 1;
  favorite.setAttribute('aria-pressed', String(saved.has(cards[index])));
  bar.refresh();
}
render();
</script>
</html>
```

Choose **Favorite** on B, advance to C and return. B should still be marked. The app tracks favorites by record ID. Keep the toggle name stable and expose its state with `aria-pressed`. The two photo demos share `toolbar-demo.css` and `toolbar-demo.js`. They also use [scenes.js](../assets/examples/scenes.js) for artwork and [language.js](../assets/locales/language.js) for language switching. Both are optional for the toolbar.

## Bay Album

For thumbnails, reordering and notes, open [Teal98](../assets/examples/bay-album.html) or [CobaltXP](../assets/examples/bay-album-xp.html) offline. Append `?lang=en` or `?lang=zh-CN` to set the initial language. Each page starts fresh on reload. For just the three commands, use the toolbar above. For a slideshow window, open the [Teal98](../assets/examples/index.html) or [XP desktop](../assets/examples/index-xp.html). For preferences, see the [settings forms](../assets/examples/album-pair.html).

Copy one entry with its relative paths intact. Keep that theme's `theme.css`, `tools.css` and `toolbar.css`, then [bay-album.css](../assets/examples/bay-album.css). Both entries load [language.js](../assets/locales/language.js), [toolbar.js](../assets/components/toolbar.js) and [scenes.js](../assets/examples/scenes.js) before [bay-album.js](../assets/examples/bay-album.js). Check for the album files in older packages.

- **State.** The app tracks selection, favorites and notes by photo ID. Save notes on `input`, including spaces and line breaks. Favorite P-02, add a note and move it earlier. Both should follow P-02 to the first position. P-01 shares the filename `Bay.bmp` but gets neither. Test Undo with two identical notes to check that edits never cross photo IDs and that switching languages, reselecting the same photo or reordering it preserves its edit history.
- **Keys.** Bind photo shortcuts to the viewer itself. Left and Right there change photos. In the toolbar they only move focus. Leave editing keys and composition to the notes field. Keep thumbnails and reorder buttons in normal Tab order. If a focused reorder button becomes disabled, move focus to its enabled partner.
- **Language.** Update labels in place without replacing controls or rewriting the same note. Click the language button with the mouse. Verify that command focus or a backward selection in the note survives, including scroll position. Try the next key. When activated via Tab then Enter, the language button keeps focus. Respect native touch focus and later user moves.

## Share a command across two bars

This Teal98 page also runs from `assets/`. For XP, change the stylesheet directory to `themes/cobaltxp/` throughout and replace `rui98` on `main` with `rui-theme-cobaltxp`. For just one bar, omit the other bar's stylesheet, entire outer `div` and script tag with `src`. The same app code works in all three cases.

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

- Locate the requested instance, its renderer and existing actions. Preserve manual edits, ordinary rows, form behavior and unrelated handlers. Name each bar and use its matching theme ancestor. Use `type="button"` and give icon-only buttons an accessible name. Keep menu groups outside scrolling content that could clip the popup.
- [Check the space available](changes.md#keep-neighbors-in-place) for the whole bar. Even on a wide page, a narrow bar can increase button minimums. For an auto-height toolbar, add the heights of all button rows, row gaps, vertical padding and borders. If neighbors would move, get permission before adjusting local spacing. Keep touch targets, focus rings and labels visible.
- The scripts manage roles, IDs and Tab stops. Repeat `rui-menu-group` for more headings. Keep command buttons as direct children of `.rui-menu` or `.rui-toolbar`. Use stable, nonempty `data-command` strings on command buttons. The same action uses the same ID across bars and languages. The host supplies all labels and decides what the command acts on.
- If the existing click handler or delegation still runs the action, keep the buttons and use `BevelBay.createToolbar(row)` for navigation alone. For new code or an authorized migration, `onCommand(id, button)` can own the action. Use the command ID and invoking button to resolve the instance. Recheck the current record ID and availability. Avoid duplicate handlers. Preserve existing controls that use changing action names.
- Arrow keys still bubble. Check ancestor listeners in both capture and bubble phases. Host shortcuts should skip toolbar and editable targets and handled events. If a protected listener needs changes, stop and explain the permission needed.
- In [Photo Desk](../assets/examples/commands.html), the app also routes Enter on the [list](collections.md) to the same open action. Scope such shortcuts to the owning element. Skip repeated keydowns, composition, modified keys and handled events. Leave desktop Shift+Arrow and host shortcuts intact.

## Toolbars and input methods

- **Check the script.** Compare the installed `toolbar.js` with the copy the page loads. Older copies may check only `isComposing`. Explain any gap and update only with permission. Preserve local edits and recheck other toolbars sharing the file. Never load a second copy.
- **Keep shortcuts local.** In both themes the toolbar’s `keydown` handler returns early when `event.isComposing || event.keyCode === 229`, before navigation or repeat suppression. Host shortcuts need the same check. Leave defaults and propagation intact. Skip extra Enter guards on toolbar buttons.
- **Verify.** Open [Bay Album](commands.md#bay-album) and focus **Next**. Test each signal separately using bubbling, cancelable `keydown` events for `ArrowRight` and `Enter` (`repeat: true` for Enter). Check that both bubble past the toolbar, `defaultPrevented` and `document.activeElement` stay unchanged and no command runs. Press Right normally to focus **Favorite**. Hold Enter, release and press again. Expect one toggle per press. Type in **Photo note**. Report synthetic events and real IME tests separately.

## Bay Photo Club

Try this offline in `tests/fixtures/album-host/` in the **source archive**. The Skill ZIP omits this host. Open `index.html` for the original and `demo.html` for the comparison. Append `?lang=en` or `?lang=zh-CN`. In the demo, write a personal note on P-02, then try the three modes below.

To try the calls yourself, make a sibling copy of `index.html` and add `<script defer src="personal.js"></script>` after `host.js`. Open the copy and run one line at a time in the console. This adapter only fits this host. Loading it leaves the buttons alone.

| Demo | Console | Check |
| --- | --- | --- |
| XP buttons | `await window.personalTools.apply('style')` | Add only CobaltXP `theme.css`. Tab visits each available button in the group. |
| XP toolbar | `await window.personalTools.apply('toolbar')` | Also use CobaltXP `toolbar.css` and `components/toolbar.js`. Tab enters once. Arrows move focus without changing photos. |
| Original | `await window.personalTools.remove()` | Restore the ordinary buttons. Keep the current photo, favorites and notes. Executed JS stays available for reuse. |

**Example request for an AI assistant**

> Turn just the personal album’s existing buttons into an XP toolbar with one Tab stop and arrow navigation. Keep the actions and focus. Leave the shared album and everything outside the personal action area unchanged.

- Stop before writing or copying if individual Tab stops are also mandatory, protected shortcuts conflict, space is insufficient or required files are missing from the kit, ambiguous or duplicated. Explain the smallest change needed.
- Verify resolved paths and readiness. Load only missing pieces and share pending loads. If `apply` rejects, report the cause and keep the last working mode. Removing during a load must prevent a late mount.
- Scope `.rui-theme-cobaltxp` to `#personal .space` and `.rui-btn` to its buttons. Only toolbar mode adds `.rui-toolbar` to `#personal-row`. Keep the host’s click delegation. Call `BevelBay.createToolbar(row)` once and refresh synchronously on the personal section’s `albumchange`.
- Apply twice. One press toggles Favorite once. Check notes by album and ID, even for identical filenames. Compare headings, help, viewers, notes, shared album and footer at matching widths and states in normal and forced colors.
- Reread files before each edit. Limit translation changes to the requested instance and language. When [undoing source edits](changes.md#undo-one-request), reverse only the requested step. Keep later translations, hand edits on the same tag and shared imports. If edits overlap ambiguously, stop before writing and clarify ownership.

## Focus and updates

- **Menu bar.** Tab enters once. Left and Right switch headings. Enter, Space or Down opens a menu. Up and Down browse items, including those with `aria-disabled="true"`. Esc returns focus to the heading. On activation the popup closes and focus returns to the heading before `onCommand` runs. If the command opens a dialog, use the visible heading as the return target. Tab, outside clicks, loss of focus and `menu.close()` dismiss without pulling focus back.
- **Toolbar.** Tab enters once. Left and Right wrap. Home and End jump to the first and last available buttons. Use native `disabled`. Navigation skips hidden and disabled buttons. Enter and Space activate the focused button through its native click. When none are available, the toolbar leaves the Tab order. Only use a host fallback if focus was lost.
- **Refresh.** Update text, accessible names and availability in place, then call `refresh()` on each affected instance. Keep the menu structure intact. Call `refresh()` synchronously after adding, disabling or removing buttons. Check actual focus and the Tab stop, especially if a button was focused before mounting. Respect focus moved elsewhere. For a wording change, edit only the requested string in its original source.
- **Lifetime.** Both instances provide `focus()`. Mount once per root. Reinitializing the same root keeps the original callback. Reloading the script creates a separate registry. Close an open menu when hiding the app. On teardown call `destroy()` only on instances you created. The reader’s `unmount()` does this to release listeners and restore host attributes. Repeated destruction is safe. Undo app markup and listeners separately.

Check that navigation only moves focus. Count one action per activation by keyboard or touch. Test disabled commands, Esc and Tab, and two instances with identical command IDs. Try long translations in a 320 px container. Check popup edges and 44 px touch targets. Make sure focus and pressed state remain distinct in forced colors.
