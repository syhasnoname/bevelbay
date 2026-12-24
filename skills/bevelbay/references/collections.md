# Tool layouts, lists and confirmations

[简体中文](collections.zh-CN.md)

Scope the tool to a `.rui98` container. Load [theme.css](../assets/themes/teal98/theme.css) once and choose only the features you need. A standalone tool needs no desktop files.

| Feature | Add to the base theme | Script |
| --- | --- | --- |
| Title, action row or status bar | [tools.css](../assets/themes/teal98/tools.css) | None |
| Single-selection list | [collections.css](../assets/themes/teal98/collections.css) | [list.js](../assets/components/list.js) |
| Confirmation dialog | `collections.css` | [confirm.js](../assets/components/confirm.js) |

For all three, load `theme.css`, `tools.css`, `collections.css` and your app's CSS in that order. Load both scripts before your app code. A list or confirmation works without `tools.css`. Keep the [license](../LICENSE) with copied files. For a simple dropdown use a [native select](controls.md).

## Adjust an existing tool

Add classes to the elements you already have. Preserve IDs, labels, handlers, routing, data sources and manual edits. Reuse any existing list and keep the app's query, sort order and selected ID intact. Remove only the layout rules the new classes replace.

This layout uses just `theme.css` and `tools.css`. The app handles search, refresh and the count.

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

- If a language button sits beside the `h1`, put `rui-tool-title` on the enclosing `header`. When a dialog opens, apply `background: var(--rui-title-inactive-bg)` only to the title of the tool that opened it. Restore the background on close. Avoid page-wide dialog selectors.
- Keep `role="search"` for searches. A row of ordinary buttons needs only `rui-action-row`. Let controls wrap in Tab order. Leave out `role="toolbar"` and arrow-key navigation.
- Apply `rui-status-cell` to a text-only `span` or `output` directly inside the status bar. Keep buttons alongside the cells. Announce just the value that changes. The app controls how the input and count grow, whether buttons have equal widths and when to hide hints.

Try long English words and Chinese labels in a 320 px container. Check that text wraps, enabled controls remain reachable by Tab and `hidden` elements stay hidden. Check focus and borders in forced colors and touch targets of at least 44 px with a coarse pointer. Verify that a second tool on the page stays unchanged.

## Connect a list to existing records

Give the empty list container an accessible name. Keep a unique, nonempty string ID for each record across edits, filters and translations. Titles, URLs and row positions can change or repeat. Show a second line to distinguish similar items. Keep links and action buttons outside the listbox. In a desktop window, create the list in `mount` and call `list.destroy()` on teardown.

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

Put a native dialog inside the wrapper with a labelled heading, a description and `<form method="dialog">`. Include a submit button with `value="confirm"` and a second with `value="cancel" autofocus`. Use classes `rui-confirm`, `rui-confirm-title`, `rui-confirm-body`, `rui-confirm-actions` and `rui-btn`. See the [markup](../assets/examples/bookmarks.html) and [working example](../assets/examples/bookmarks.js).

1. Capture the selected ID. Show the target's name and a distinguishing detail using `textContent`.
2. Await `BevelBay.confirmAction(dialog, {trigger, fallback})` with the opening element and an optional focus fallback. Only a return value of `confirm` resolves to true. Cancel and Esc resolve to false. Block repeat opens only while `dialog.open` is true and let `confirmAction` handle immediate retries after cancellation and any pending confirmation. A busy flag cleared only in the `close` callback can block the next action.
3. On cancellation, preserve the selection, query and data. If the user has already moved focus to another control, leave it there. Avoid unconditional `focus()` calls after `await`. Fall back to the list or search field only if the trigger can no longer receive focus and focus has been lost.
4. On confirmation, have the app update the record by the captured ID and refresh the visible rows.

Test with duplicate titles and different IDs. Select the second record and use the app's delete button. In the bookmark example, the app also binds the Delete key when the list has focus. Press Esc to cancel, then reopen the dialog and confirm. Check that only the second record changed. Try the same flow by touch and with no matches.
