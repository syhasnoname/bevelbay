# Bay Mail

[简体中文](inbox.zh-CN.md) · [Teal98](../assets/examples/inbox.html) · [CobaltXP](../assets/examples/inbox-xp.html)

Bay Mail is an offline, read-only inbox. It uses local messages and never sends, fetches or marks them as read. For an existing search page, add just an [inline reading pane](reading.md) and preserve its shortcuts. For a preview that replaces the file list, use [File Manager](files.md).

## Try it offline

Open either standalone page with `?lang=en` or `?lang=zh-CN`. The Skill ZIP includes the app and its registration object. The layout follows the inbox container's width.

| Width | What to try |
| --- | --- |
| 880 px and up | View folders, list and article together. Press ↓ in the list to compare senders and IDs for “Saturday’s pier screening”. The article updates. Focus stays in the list. |
| 600 to under 880 px | **Folders** replaces the list with the tree. Browse or collapse branches without changing the article. Press Enter or click a folder name to open it. |
| Under 600 px | Select a message, then choose **Read** or press Enter. Focus lands on **Back to list**. Tab to the named, scrollable article. The button or Esc returns focus to the list. |

In side-by-side layouts, **Read** focuses the article. Scroll halfway through M-06, narrow the container and switch languages. Check that the reader stays near the same passage. A new message or changed body starts at the top. Returning to a folder restores its selection and list position when possible.

## Standalone page

Keep the [MIT license](../LICENSE) and paths under `assets/`. The bilingual page loads these files in order.

- Styles from either `themes/teal98/` or `themes/cobaltxp/` — `theme.css`, `tools.css`, `collections.css`, `tree.css`. Then load `examples/inbox.css` and the decorative `examples/inbox-art.css`.
- Scripts — `locales/language.js`, `components/tree.js`, `components/list.js`, [examples/inbox-data.js](../assets/examples/inbox-data.js), [examples/inbox.js](../assets/examples/inbox.js).

The XP page inserts `themes/cobaltxp/icons.js` immediately after `language.js` for the title’s `BevelBay.xpIcon('inbox', 20)`. A custom `mountInbox` needs no icon script. Check older copies for XP rules in the app styles and for the theme files you need. Ask before replacing shared files.

Give each `root` a width and height inside `.rui98` or `.rui-theme-cobaltxp`, matching the chosen styles. Keep the title and language switch outside it. Set `locale` to `en` or `zh-CN` at first mount.

```js
const data = BevelBay.inboxSample();
const inbox = BevelBay.mountInbox(root, {data, locale, currentId: data.currentId});
```

With your own `data` and language handling, replace the `inboxSample()` call and omit `inbox-data.js`, `language.js` and the page header. Skipping `inbox-art.css` leaves five stylesheets and three scripts. No desktop files are needed.

## Add Bay Mail to an existing desktop

The [XP desktop](../assets/examples/index-xp.html) already registers `inbox`. Use only `desk.open('inbox')` there. For a new registration, reuse the [desktop](desktop.md), its taskbar, title bar and language switch. Keep existing apps and manual edits. For older copies, merge the new inbox icon in `icons.js` and resizing support in `desktop.js` and `desktop.css`. Load each file once.

If your project uses the Teal98 homepage starter, compare your styles with the updated [home.css](../assets/examples/home.css). Merge the narrow-screen rules for the active taskbar button, including the English Bay Mail label and the minimum width for Chinese labels. Keep your custom styles. Standalone inboxes and custom desktops do not need `home.css`.

Paths below are relative to the [Teal98 starter](../assets/examples/index.html). For XP, change the three theme paths to `../themes/cobaltxp/`. Add missing styles after the theme and before app overrides. For the envelope and stamp artwork, add `inbox-art.css` after `inbox.css`.

```html
<link rel="stylesheet" href="../themes/teal98/tools.css">
<link rel="stylesheet" href="../themes/teal98/collections.css">
<link rel="stylesheet" href="../themes/teal98/tree.css">
<link rel="stylesheet" href="inbox.css">
```

Load the missing scripts before the desktop's initialization code. The supplied registration uses the sample data.

```html
<script src="../components/tree.js"></script>
<script src="../components/list.js"></script>
<script src="inbox-data.js"></script>
<script src="inbox.js"></script>
```

If the ID `inbox` is free, [register](extend.md) once in the existing `desk` scope. Omit the second line to keep the usual startup windows.

```js
desk.register(BevelBay.bayMail);
desk.open('inbox');
```

Alternatively, append `BevelBay.bayMail` to the extra apps array (the third argument of `createHome`) and skip `desk.register`. If Bay Mail is already registered, use only `desk.open('inbox')`. The desktop mounts the inbox and forwards focus, visibility and language changes. Leave the standalone header and initialization out.

Try resizing from the lower-right corner while reading. Minimize or close the window, then reopen it. The same instance retains the selected message and reading position. Only call `desk.destroy()` when removing the whole desktop. It also destroys the mounted inbox.

## Adapt the data

The `inbox` handle below comes from `mountInbox`. For custom desktop data, copy the registration object locally and return `BevelBay.mountInbox(container, {data, locale: desk.locale})` from its `mount(container, desk)` so the desktop receives the same hooks.

- `currentId` selects the initial folder. Supply `nodes` (`id, parentId, label`) and `messages` (`id, folderId, subject, from, time, body`). Use `parentId: null` for roots, stable unique nonempty string IDs and a nonempty time string. The sample date is fixed. Labels, subjects, senders and bodies accept text or `{en, 'zh-CN'}` translations. Leave counts out of labels. Separate plain-text paragraphs with a blank line.
- Switch languages with `inbox.onLocaleChange(locale)`. Replace data with `inbox.setData({nodes, messages})`. Duplicate IDs, cycles and missing references throw before the view changes. If the current folder disappears, check the fallback folder or empty state. Empty folders clear the article and disable reading and paging. Removing the open message in single-pane mode brings back the list.
- Mounting again on the same root returns the same instance. Each root keeps its own selection and scroll positions. Outside the desktop, call `inbox.onVisibility(false)` before hiding it, `inbox.onVisibility(true)` when visible and `inbox.destroy()` on removal.
