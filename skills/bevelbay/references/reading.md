# Lists and reading panes

[简体中文](reading.zh-CN.md) · [Try the bilingual search page](../assets/examples/mail-search.html)

- **Existing results.** Adding the pane alone needs no new dependencies. Keep the current list, data, query, sort order, language and keyboard handlers, including manual edits.
- **New Teal98 page.** Load `theme.css` once and put controls inside `.rui98`. For a [single-selection list](collections.md), add `collections.css` and `list.js`. Add `tree.css` and `tree.js` only for [expandable groups](tree.md). Load app styles and code last. The app supplies the records and handles filtering, navigation and reading position.

## Follow the host's selection

Extend the details renderer or update the pane where the host commits a selection or refreshes results. Render once initially and once per change, even when only the body or language changes. Use stable, unique, nonempty string IDs. Look up the selected ID in the latest results. With no match, have the app pass `null` to clear the old text and disable actions that need a record.

- **Native or custom list.** Reuse the selection handler. Setting a native `select` value in code doesn't fire `change`, so cover programmatic updates too. Preserve Enter, clear and search behavior.
- **BevelBay list.** Reuse the instance. Calling `createList` again cannot add a callback. The original `onChange` fires only when the ID changes, including during `setItems`. Make the new records available to that callback. If `list.selectedId` is unchanged after `setItems`, refresh the pane once there unless the host already does. Never read generated rows for content.

## Show plain text

Place a named, scrollable `article` after the results, outside the list. Keep this helper local to the app. Use the host's translations for the article name, empty message and record fields. Show a byline or ID in both list and article to distinguish repeated titles.

```html
<article class="result-reading" aria-label="Reading pane" tabindex="0">
  <h2></h2><p></p><div></div>
</article>
```

```js
function renderReading(pane, record, emptyText) {
  pane.querySelector('h2').textContent = record?.title ?? emptyText;
  pane.querySelector('p').textContent = record?.byline ?? '';
  pane.querySelector('div').textContent = record?.body ?? '';
}
```

```css
.result-reading { min-inline-size: 0; max-block-size: 24rem; overflow: auto; overflow-wrap: anywhere; }
.result-reading > div { white-space: pre-wrap; }
```

## Keep your place

Use the container's width. Show details beside the list or, on a narrow existing page, below it. Keep page scrolling, visible focus and Tab order. When arrow keys change the selection, update the article without moving focus. Keep it out of live regions.

If the task calls for one pane at a time, let a button or Enter on the list open the article. Focus the Back button. Keep hidden panes out of Tab order. Back or Esc returns to the list with the selected row visible. If the record disappears, show the list without stealing outside focus.

Before hiding or reflowing the article, remember the record ID, paragraph and progress within it. Restore the passage when visible, including across translations with matching paragraphs. Start at the top for a different record or a replacement body.

## Check, edit or remove

Choose the second of two matching titles. Reorder, replace its body under the same ID, switch languages and filter to zero. Check for stale text, including metadata. Type and clear a query. Press Enter and verify the original action runs once. Check long words in a 320 px container.

Read partway through a long record, narrow the container and return to the list. Check the passage, selected row and focus. For [follow-up edits](changes.md), change only the requested translation or remove only the pane's markup, layout, text, code and listeners. Keep shared files, host handlers and later manual edits. Check the diff and loaded resources, then retest the original controls.
