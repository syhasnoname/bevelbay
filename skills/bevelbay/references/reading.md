# Add a reading pane to existing results

[简体中文](reading.zh-CN.md) · [Try the bilingual search page](../assets/examples/mail-search.html)

**No new library, theme or component files are needed.** Reread the current source, including manual edits. Keep the page's list, data, query, sort order, language and keyboard handlers.

## Follow the host's selection

Extend the existing details renderer. If there is none, update the pane where the host commits a selection or refreshes results. Render once initially and once per change, even when only the body or language changes. Titles can repeat and rows can move. Find the selected ID in the latest results and pass the matching record or `null` to the pane.

- **Native or custom list.** Reuse the selection handler. Setting a native `select` value in code doesn't fire `change`, so cover programmatic updates too. Preserve Enter, clear and search behavior.
- **Existing [BevelBay list](collections.md).** Reuse the instance. Calling `createList` again cannot add a callback. The original `onChange` fires only when the ID changes, including during `setItems`. Make the new records available to that callback. If `list.selectedId` is unchanged after `setItems`, refresh the pane once there unless the host already does. Never read generated rows for content.

## Show plain text

Place a named, scrollable article after the results, outside the list. Keep this helper local to the app. Use the host's translations for the article name, empty message and record fields. Include a byline or ID to distinguish similar records.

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

Scope layout changes to this instance. Use the container's width to place the pane beside the results or, in tight spaces, below them. Keep page scrolling, visible focus and the original controls' Tab order. On a new selection, scroll only the pane to the top. Updates must leave focus in place. Keep the article out of live regions.

## Check, edit or remove

Choose the second of two matching titles. Reorder, replace its body under the same ID, switch languages and filter to zero. Check for stale text, including metadata. Type and clear a query. Press Enter and verify the original action runs once. Check long words in a 320 px container.

For [follow-up edits](changes.md), reread the current files. For one translation, change only that literal. To remove the pane, undo only its markup, layout, text, code and dedicated listeners. Preserve shared files, host handlers and later manual edits even in the same file. Compare the diff and loaded resources, then retest the original search.
