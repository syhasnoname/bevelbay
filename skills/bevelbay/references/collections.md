# Tool layouts, lists and confirmations

[简体中文](collections.zh-CN.md)

Choose one root and load both stylesheets from that theme for a list, a confirmation or both.

| Theme | Container | Load in order |
| --- | --- | --- |
| Teal98 | `.rui98` | [theme.css](../assets/themes/teal98/theme.css) → [collections.css](../assets/themes/teal98/collections.css) |
| [CobaltXP](cobaltxp.md) | `.rui-theme-cobaltxp` | [theme.css](../assets/themes/cobaltxp/theme.css) → [collections.css](../assets/themes/cobaltxp/collections.css) |

Use [list.js](../assets/components/list.js) for a single-selection list, [confirm.js](../assets/components/confirm.js) for a native confirmation, or both when combining them. Load each once before app code. Run snippets after the markup and required script. Keep app CSS last and include the [license](../LICENSE). Neither component needs `tools.css`, `forms.css` or desktop files.

Check installed files first. An older package may have both scripts but lack CobaltXP's `collections.css`. If required files are missing, leave the page intact, explain the gap and substitute only with permission.

## Scope a restyle

Before writing, check the existing host.

1. Trace the button and keyboard handler to the actual `dialog` passed to `confirmAction`. Check unique DOM IDs and their references. Use the instance's own list, details and translations. Leave the document title and language alone. Page order, matching labels and repeated record IDs cannot establish ownership.
2. Check permission for the main area and dialog separately. For a joint restyle, one existing theme root must enclose just that tool and its adjacent, dedicated dialog. Keep their order. Never stack or nest roots, theme the whole host or put the root on the dialog itself.
3. Check loaded files by full path. For a title, action row or status bar, include the chosen theme's `tools.css` between `theme.css` and `collections.css`. Keep existing imports, order and layout. Don't reload cached scripts, rebind handlers or add standalone page assets or a switch.

**Stop before any write**, even a temporary patch or file copy, if the main area alone is authorized but the root includes its dialog. Do the same for external, shared or unidentified dialogs, missing support, conflicting hand edits or instances that interfere with one another. Explain the smallest adjustment needed. Get approval before splitting a root or changing page-wide code. If the target dialog is open, wait for the user to finish, then recheck. Never force it closed or move it.

For example, both themes are loaded and a review queue and its confirmation are authorized together. Change just the theme class in the source. Leave every child, sibling tool and hand edit intact.

```diff
-<section id="reviews" class="queue rui98 compact">
+<section id="reviews" class="queue rui-theme-cobaltxp compact">
```

Switch languages with a duplicate name selected. Match `aria-activedescendant` to the option's DOM ID and its `data-id` to the record. Check that instance's details, confirmation and remaining IDs. Rerun host initialization in a test copy. Each action must run once. At wide and 320 px widths, including a narrow container, compare the host and other tools' text, drafts, dialogs, focus, appearance and [bounds in normal and forced colors](changes.md#keep-neighbors-in-place) at matching scroll positions and states. For [wording and selective undo](changes.md), track translations separately from the theme class.

## Adjust an existing tool

Add classes to the elements you already have. Preserve IDs, labels, handlers, routing, data sources and manual edits. Reuse any existing list and keep the app's query, sort order and selected ID intact. Remove only the layout rules the new classes replace.

This Teal98 layout uses just `theme.css` and [tools.css](../assets/themes/teal98/tools.css). For [CobaltXP](cobaltxp.md), use `.rui-theme-cobaltxp` and both XP sheets. Check older copies of [tools.css](../assets/themes/cobaltxp/tools.css) for `.rui-action-row` first. If adding a list or dialog, load `collections.css` next. The app handles search, refresh and the count. For a single-choice dropdown use a native `select.rui-select` and the same theme’s `forms.css`.

```html
<section class="rui98 rui-panel">
  <h1 class="rui-tool-title">Messages</h1>
  <div class="rui-action-row" role="search">
    <label for="message-query">Find</label>
    <input class="rui-field" id="message-query" type="search">
  </div>
  <!-- Keep the existing results here. -->
  <footer class="rui-statusbar">
    <output class="rui-status-cell">2 messages</output>
    <button class="rui-btn" type="button">Refresh</button>
  </footer>
</section>
```

- If a language button sits beside the `h1`, put `rui-tool-title` on the enclosing `header`. In Teal98, when a dialog opens, apply `background: var(--rui-title-inactive-bg)` only to the title of the tool that opened it. Restore the background on close. Avoid page-wide dialog selectors.
- Keep `role="search"` for searches. A row of ordinary buttons needs only `rui-action-row`. Let controls wrap in Tab order. Leave out `role="toolbar"` and arrow-key navigation.
- Apply `rui-status-cell` to a text-only `span` or `output` directly inside the status bar. Keep buttons alongside the cells. Announce just the value that changes. The app controls how the input and count grow, whether buttons have equal widths and when to hide hints.

Try long English words and Chinese labels in a 320 px container. Check that text wraps, enabled controls remain reachable by Tab and `hidden` elements stay hidden. Check focus and borders in forced colors and touch targets of at least 44 px with a coarse pointer. Verify that a second tool on the page stays unchanged.

## Connect a list to existing records

Give the empty list container an accessible name. Keep a unique, nonempty string ID for each record across edits, filters and translations. Titles, URLs and row positions can change or repeat. Show a second line to distinguish similar items. Keep links and action buttons outside the listbox. In a [desktop](desktop.md) window, create the list in `mount` and call `list.destroy()` on teardown.

```html
<section class="rui98">
  <div id="results" aria-label="Messages"></div>
  <p id="details"></p>
</section>
```

```js
const rows = [
  {id: 'm5', label: 'Rehearsal', description: 'Studio A'},
  {id: 'm8', label: 'Rehearsal', description: 'Studio B'}
];
const root = document.querySelector('#results');
const details = document.querySelector('#details');
function show(row) {
  details.textContent = row?.description || '';
}
const list = BevelBay.createList(root, {items: rows, emptyText: 'No matches', onChange: show});
show(rows.find(row => row.id === list.selectedId));
```

- `selectedId` sets the initial choice, otherwise the first row is selected. `list.selectedId` returns the selected ID or `null`. `list.select(id)` ignores unknown IDs. Up, Down, Home and End move the selection within a single tab stop. Call `list.focus()` to enter from a search field.
- Pass filtered rows to `list.setItems(rows, preferredId)`. Selection follows a valid preferred ID, then the previous ID, then the same position or the last row. A missing or duplicate ID throws before the list changes. Replace records instead of mutating their IDs.
- `onChange(row)` fires on ID changes only, including `null` when the list empties. Render initial details yourself. Refresh them when the same record gets new content or translations. `emptyText` accepts a string or a function returning one.

## Confirm an action

This CobaltXP example needs only the confirmation script. To use either the list or confirmation example with the other theme, change the container class and both stylesheet paths.

```html
<section class="rui-theme-cobaltxp">
  <label>Draft <input class="rui-field" id="draft" value="Hello"></label>
  <button class="rui-btn" id="clear-draft" type="button" aria-haspopup="dialog">Clear</button>
  <dialog class="rui-confirm" id="clear-dialog" aria-labelledby="clear-title" aria-describedby="clear-note">
    <h2 class="rui-confirm-title" id="clear-title">Clear draft?</h2>
    <div class="rui-confirm-body"><span id="clear-note">Your text will be lost.</span></div>
    <form class="rui-confirm-actions" method="dialog">
      <button class="rui-btn" value="confirm">Clear</button>
      <button class="rui-btn" value="cancel" autofocus>Cancel</button>
    </form>
  </dialog>
</section>
<script>
  const trigger = document.getElementById('clear-draft');
  const dialog = document.getElementById('clear-dialog');
  trigger.addEventListener('click', async () => {
    if (dialog.open) return;
    if (await BevelBay.confirmAction(dialog, {trigger})) document.getElementById('draft').value = '';
  });
</script>
```

## Combine selection and confirmation

1. Map the cancel and confirm destinations for each action. Even shortcuts from the same control can lead to different places. Capture the selected ID, show a distinguishing detail with `textContent` and check that Cancel gets focus first.
2. **Same destination.** For example, if both return to the list, use `await BevelBay.confirmAction(dialog, {trigger: listElement, fallback: searchField})`. Pass the DOM container used by `createList`. If omitted, `trigger` defaults to the element focused before opening, which can differ from a clicked button. The optional `fallback` is tried only if restoration is attempted and the primary target cannot take focus.
3. **Confirmation returns to the opener, cancellation goes elsewhere.** Keep the opener as `trigger`. The helper checks whether to restore focus before resolving either outcome. Sending both through the cancel target can scroll the page even if you restore the opener later.

For this case, set up the following app code once per dialog. Call `await decide(opener, listElement, searchField)` for a list return on cancellation, or `await decide(opener)` to keep both returns on the opener. Use the example's `cancel` button value and empty Esc result.

```js
const doc = dialog.ownerDocument;
let lastClose;
dialog.addEventListener('close', () => {
  lastClose = {focus: doc.activeElement, value: dialog.returnValue};
}, true);

async function decide(opener, cancelTo = opener, fallback) {
  if (dialog.open) return false;
  const before = doc.activeElement, previous = lastClose;
  const ok = await BevelBay.confirmAction(dialog, {trigger: opener, fallback});
  if (ok || dialog.open || lastClose === previous ||
      !['cancel', ''].includes(lastClose.value)) return ok;
  const atClose = lastClose.focus;
  if (cancelTo !== opener && cancelTo?.isConnected && doc.activeElement === opener &&
      (atClose === before || atClose === doc.body || dialog.contains(atClose))) {
    cancelTo.focus();
  }
  return false;
}
```

Native close can restore focus before the queued `close` event. Compare focus before opening, at `close` and after `await`. Leave a Tab or click elsewhere alone. A deliberate return to the previously focused control can look like native restoration. A rapid retry can also resolve to false without opening. Check for a new close, its value and any reopening. Avoid a busy flag that blocks immediate retries.

Only `confirm` resolves to true. Update by the captured ID, refresh and handle an empty list. Otherwise keep the query, selection and data. Check Cancel, Esc, confirmation and immediate retry from each entry. In a short window trace `focusin`, scroll offsets and input selection through the next key. For a list return, check `document.activeElement === listElement`, `aria-activedescendant` and `list.selectedId`, then try an arrow without clicking first.

For new interactions, [guard against held Enter](changes.md#one-action-per-keypress) throughout the focus path. Checking `dialog.open` alone cannot prevent a repeat from clicking Cancel or the next focused button after confirmation.

Open the offline [CobaltXP print queue](../assets/examples/print-queue.html). It simulates jobs and never prints. It adds [language.js](../assets/locales/language.js) for language switching. Select job 102, switch languages and check its number in the removal dialog. Cancel with Esc, reopen and confirm. Job 101 has the same name and should remain. Focus returns to the list or, after the last removal, to **Restore samples**. Reload to reset.

The [queue](../assets/examples/print-queue.js) and bookmark manager bind Delete in application code. The list adds no deletion shortcut by itself.

## Standalone bookmark manager

Open one page offline. Use `?lang=en` or `?lang=zh-CN` to choose the starting language.

| Page | Theme directory under `assets/themes/` | Page styles |
| --- | --- | --- |
| [Teal98](../assets/examples/bookmarks.html) (default) | `teal98/` | [bookmarks.css](../assets/examples/bookmarks.css) |
| [CobaltXP](../assets/examples/bookmarks-xp.html) | `cobaltxp/` | [bookmarks-xp.css](../assets/examples/bookmarks-xp.css) |

Load `theme.css`, `tools.css` and `collections.css` from the chosen theme, then the page styles. Both pages use [Teal98 icons](../assets/themes/teal98/icons.js), [language.js](../assets/locales/language.js), `list.js` and `confirm.js` before [bookmarks.js](../assets/examples/bookmarks.js). Keep the sample data, translations and actions in that shared script. Check older installations for the matching page, styles and script before editing.

Each page owns its title, language and in-memory records. Keep its native `dialog` immediately after `main` under the same themed `body`. These standalone pages have no live theme switch or multi-instance mount. On an existing site, follow the scope rules above.

1. Search for `fonts` or `字体` in either language. Select the second match (`han`) and switch languages. The query, selected ID and both matches should survive. Check that the details and confirmation show `/han`. Use the ID for deletion even if names or URLs repeat.
2. Press Delete in the list or use the delete button. Cancel gets focus first. Esc or Cancel returns to the trigger. Reopen and confirm. Only `latin` should still match, with focus on the list. Respect any focus the user has moved. Switching languages must preserve the deletion.
3. Delete that last match. Focus returns to search. Clear the query to see three records. Distinguish no matches from an empty library. Neither offers a deletion. Restore samples to select the first record and focus the list.
