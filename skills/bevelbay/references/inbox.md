# Bay Mail

[简体中文](inbox.zh-CN.md) · [Open the standalone inbox](../assets/examples/inbox.html)

Bay Mail is an offline, read-only inbox. It uses local messages and never sends, fetches or marks them as read. For an existing search page, add just an [inline reading pane](reading.md) and preserve its shortcuts. For a preview that replaces the file list, use [File Manager](files.md).

## Try it offline

Open `assets/examples/inbox.html` with `?lang=en` or `?lang=zh-CN`. The layout follows the inbox container's width.

| Width | What to try |
| --- | --- |
| 880 px and up | View folders, list and article together. Press ↓ in the list to compare senders and IDs for “Saturday’s pier screening”. The article updates. Focus stays in the list. |
| 600 to under 880 px | **Folders** replaces the list with the tree. Browse or collapse branches without changing the article. Press Enter or click a folder name to open it. |
| Under 600 px | Select a message, then choose **Read** or press Enter. Focus lands on **Back to list**. Tab to the named, scrollable article. The button or Esc returns focus to the list. |

In side-by-side layouts, **Read** focuses the article. Scroll halfway through M-06, narrow the container and switch languages. Check that the reader stays near the same passage. A new message or changed body starts at the top. Returning to a folder restores its selection and list position when possible.

## Adapt the example

Keep the [MIT license](../LICENSE) and paths under `assets/`. The bilingual page loads these files in order.

- Styles in `themes/teal98/` — `theme.css`, `tools.css`, `collections.css`, `tree.css`. Then load `examples/inbox.css` and the decorative `examples/inbox-art.css`.
- Scripts — `locales/language.js`, `components/tree.js`, `components/list.js`, [examples/inbox-data.js](../assets/examples/inbox-data.js), [examples/inbox.js](../assets/examples/inbox.js).

For this example, give each `root` a width and height inside `.rui98`. Keep the title and language switch outside it. Set `locale` to `en` or `zh-CN` at first mount.

```js
const data = BevelBay.inboxSample();
const inbox = BevelBay.mountInbox(root, {data, locale, currentId: data.currentId});
```

These helpers belong to the standalone example. With your own `data` and language handling, omit `inbox-data.js`, `language.js` and their calls. Skipping `inbox-art.css` leaves five stylesheets and three scripts. No desktop files are needed.

- `currentId` selects the initial folder. Supply `nodes` (`id, parentId, label`) and `messages` (`id, folderId, subject, from, time, body`). Use `parentId: null` for roots, stable unique nonempty string IDs and a nonempty time string. The sample date is fixed. Labels, subjects, senders and bodies accept text or `{en, 'zh-CN'}` translations. Leave counts out of labels. Separate plain-text paragraphs with a blank line.
- Switch languages with `inbox.onLocaleChange(locale)`. Replace data with `inbox.setData({nodes, messages})`. Duplicate IDs, cycles and missing references throw before the view changes. If the current folder disappears, check the fallback folder or empty state. Empty folders clear the article and disable reading and paging. Removing the open message in single-pane mode brings back the list.
- Mounting again on the same root returns the same instance. Each root keeps its own selection and scroll positions. Use `inbox.onVisibility(false)` before hiding it, `inbox.onVisibility(true)` when visible and `inbox.destroy()` on removal.
