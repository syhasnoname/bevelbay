# Using Teal98

**English** · [简体中文](teal98.zh-CN.md) · [Project overview](../README.md)

Teal98 is BevelBay’s first theme. It includes English and Simplified Chinese and runs offline with ordinary browser scripts. The public API is available on `window.BevelBay`.

## Choose your files

Paths below start in the [Skill’s assets directory](../skills/bevelbay/assets/). Keep the [LICENSE](../LICENSE) with your copy.

| Goal | Files to use |
| --- | --- |
| Buttons, text inputs, hints, error messages or panels | `themes/teal98/theme.css` |
| Tool title, action row or status bar | Base theme and `themes/teal98/tools.css`. No JavaScript required |
| Single-level menu bar | Base theme, `themes/teal98/menubar.css` and `components/menubar.js` |
| Toolbar with arrow-key navigation | Base theme, `themes/teal98/toolbar.css` and `components/toolbar.js` |
| Single-selection folder tree | Base theme, `themes/teal98/tree.css` and `components/tree.js` |
| Reading pane for an existing list | [Reuse your current selection handler](../skills/bevelbay/references/reading.md) |
| Bay Mail, standalone or on a desktop | [Files, layout and window registration](../skills/bevelbay/references/inbox.md) |
| File manager example | [Styles, scripts and setup](../skills/bevelbay/references/files.md) |
| Single-selection list | Base theme, `themes/teal98/collections.css` and `components/list.js` |
| Confirmation dialog | Base theme, `themes/teal98/collections.css` and `components/confirm.js` |
| Radios, checkboxes, selects, progress bars and fieldsets | Add `themes/teal98/forms.css` after the base theme |
| Pixel icons only | `themes/teal98/icons.js`, e.g. `BevelBay.icon('album', 32)` |
| Desktop in one language | Base theme, `components/desktop.css`, icon script and `components/desktop.js` |
| Bilingual homepage | Copy the starter and dependencies in the [desktop guide](../skills/bevelbay/references/desktop.md), including `locales/language.js` |
| Additional app | [Register it once](../skills/bevelbay/references/extend.md) on the existing desktop |

## Style an existing control

Load `theme.css` once. Put `rui98` on the nearest suitable ancestor and add `rui-btn` or `rui-field` to just the button or input you want to style. Keep its existing classes, validation and event handlers. See the [single-button example](../skills/bevelbay/references/controls.md).

In the [control states demo](../skills/bevelbay/assets/examples/states.html), choose **Favorite**, clear the photo title and choose **Save**. Favorite stays selected (`aria-pressed="true"`). The app marks the editable field with `aria-invalid="true"` and links it to both the hint (`rui-hint`) and the error (`rui-error`). Enter a new title to clear the error.

## Style a standalone tool

Inside `.rui98`, add `rui-tool-title` to an `h1` or to the `header` containing the heading and a language button. Use `rui-action-row` for search or ordinary buttons and `rui-statusbar` for the footer. Apply `rui-status-cell` only to text in a `span` or `output`. Place buttons alongside the cells. Keep existing controls, Tab order and event handlers.

The [bookmark manager](../skills/bevelbay/assets/examples/bookmarks.html) combines the layout with a list and a confirmation dialog. It loads `theme.css`, `tools.css`, `collections.css` and its own CSS in order, with both list and confirmation scripts. If you already use a list or dialog, add `tools.css` only when you need the layout. See the [markup and examples](../skills/bevelbay/references/collections.md).

## Connect a menu and a toolbar

Use a menu bar to group commands under headings like **File** and **View**. Use a toolbar when you want Tab to stop once and the arrow keys to move between buttons. For separate Tab stops, keep a regular action row.

In [Photo Desk](../skills/bevelbay/assets/examples/commands.html), both bars send the same command ID to the app. Go to the last photo and see how both controls disable **Next**. The [integration guide](../skills/bevelbay/references/commands.md) has a working example for either bar or both.

## Browse folders without changing the preview

In [Album Folders](../skills/bevelbay/assets/examples/folders.html), a dotted outline follows the keyboard cursor. A solid background marks the current folder. When the tree calls `onActivate(id)`, the app decides whether to enter. Call `tree.setCurrent(id)` to accept. For translations and reordering, keep the IDs and call `setNodes`. See the [folder tree guide](../skills/bevelbay/references/tree.md).

## Open a file and return to your place

In [File Manager](../skills/bevelbay/assets/examples/files.html), the Open command follows the last pane you used. In the tree, it enters the highlighted folder. In the list, it previews the selected file. Each folder remembers its selection by ID. The [integration guide](../skills/bevelbay/references/files.md) shows both a standalone page and a desktop window.

## Minimal desktop

Save this HTML inside your copy of `assets/` and open it in a browser. Drag the window, minimize it and bring it back from the taskbar. A desktop in one language can run without the language helper.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bay Notes</title>
<link rel="stylesheet" href="themes/teal98/theme.css">
<link rel="stylesheet" href="components/desktop.css">
<body style="margin:0">
<main class="rui98" id="desktop" style="height:100vh;height:100dvh"></main>
<script src="themes/teal98/icons.js"></script>
<script src="components/desktop.js"></script>
<script>
  const root = document.querySelector('#desktop');
  const desk = BevelBay.createDesktop(root, { locale: 'en' });
  desk.register({
    id: 'welcome', title: 'Bay Notes', icon: 'notes', width: 340, height: 180,
    mount(container) {
      const message = document.createElement('p');
      message.textContent = 'Visit the lighthouse before the tide goes out.';
      container.append(message);
    }
  });
  desk.open('welcome');
</script>
</body>
</html>
```

Calling `BevelBay.createDesktop` again on the same root returns the existing desktop. The homepage starter calls `BevelBay.createHome`, which also registers its apps. Call it once and keep the returned `desk` for later use. Reopening a closed or minimized window preserves its content. Call `desk.destroy()` when the host unmounts. Reloading the page resets state.

At desktop widths of 560 px or less, only the active window is visible. Switch windows from the taskbar. Shift plus an arrow key moves a window and still selects text in inputs. In the album, swipe to change photos or press the Left or Right Arrow key when the menu is closed. Esc closes a menu or pauses the slideshow.

## Switch languages

The [showcase](../showcase/index.html), [homepage](../skills/bevelbay/assets/examples/index.html) and [album settings](../skills/bevelbay/assets/examples/preferences.html) first check the URL for `?lang=en` or `?lang=zh-CN`. Without a supported override they use the first English or Chinese entry in the browser’s preferred languages. English variants map to `en` and Chinese variants map to Simplified Chinese (`zh-CN`). The fallback is English.

The **中** or **EN** button on the taskbar or in the settings header names the language it opens. Its language, tooltip and accessible name match that choice. Tab to the button and press Enter or Space. Open windows, the current photo and form edits survive a switch. Reloading picks the initial language again.

To add a switch to the example, insert `<script src="locales/language.js"></script>` before the inline script. Replace the contents of the inline script with the following code.

```js
const root = document.querySelector('#desktop');
const locale = BevelBay.pageLocale();
function updatePage(lang) {
  document.documentElement.lang = lang;
  document.title = lang === 'en' ? 'Bay Notes' : '海湾留言';
}
updatePage(locale);
const desk = BevelBay.createDesktop(root, {
  locale, languageButton: true, onLocaleChange: updatePage,
  messages: {
    en: { start: 'Menu', noteBody: 'Visit the lighthouse before the tide goes out.' },
    'zh-CN': { start: '菜单', noteBody: '退潮前，记得去灯塔看看。' }
  }
});
desk.register({
  id: 'welcome', title: d => d.locale === 'en' ? 'Bay Notes' : '海湾留言',
  icon: 'notes', width: 340, height: 180,
  mount(container, d) {
    const message = document.createElement('p');
    container.append(message);
    function render() { message.textContent = d.t('noteBody'); }
    render();
    return { onLocaleChange: render };
  }
});
desk.open('welcome');
```

- Use `desk.setLocale('en')` or `desk.setLocale('zh-CN')` to switch the existing desktop. Read `desk.locale` for the active language. Omitting `locale` preserves the Simplified Chinese default for older projects.
- An app’s `title` and short `label` accept strings or functions that receive the desktop. Render app content once in `mount` and return an `onLocaleChange(locale)` hook to update it. The page-level `options.onLocaleChange(locale)` also runs only on changes. Set the page language, title and accessible names on initial load.
- Use `messages` to override built-in labels or add keys per instance. `desk.t(key)` checks custom then built-in text for the current language, then custom and built-in English text, then the key itself.
- Other locale tags fall back to English unless you supply an exact match in `messages`. The switch covers English and Simplified Chinese only. Other languages need separate translation and layout testing.
- `BevelBay.createHome(root, profile, extraApps, options)` accepts the same options in the fourth argument. Use shared strings for `name`, `bio` and `message`, or provide translations such as `{ en: 'Alex', 'zh-CN': '小艾' }`. Missing profile text falls back to English, then Simplified Chinese.

## Migration

For the bilingual starter, copy [locales/language.js](../skills/bevelbay/assets/locales/language.js) alongside the updated components and examples. Keep their relative paths intact.

| Earlier preview | Current equivalent |
| --- | --- |
| `$retro-ui`, `skills/retro-ui` | `$bevelbay`, `skills/bevelbay` |
| `assets/themes/win98/` | `assets/themes/teal98/` |
| `window.RetroUI` | `window.BevelBay` |
| `.rui98`, `.rui-*` and `--rui-*` | Unchanged |

Existing projects can stay on their original files. To upgrade, back up local edits, replace the runtime files and update references. You can also copy the new theme files into the existing theme folder to keep relative URLs intact. Preserve your profiles, writing and custom apps. Keep the files under `themes/teal98/` together. The separate [CobaltXP form preview](../skills/bevelbay/references/cobaltxp.md) needs no changes to existing Teal98 pages.

`RetroUI` remains a compatibility alias. If the host already defines two separate objects, components use `BevelBay` and leave `RetroUI` intact. Load the desktop script once per page.

## Artwork and license

- The [lighthouse](../skills/bevelbay/assets/brand/bevelbay.svg) is an original SVG on a 32 × 32 grid shared by the showcase and Skill.
- [Nine pixel icons](../skills/bevelbay/assets/themes/teal98/icons.js) use 21 hand-drawn grids rendered as SVG. Give icon controls visible text or an accessible name.
- The [three seascapes](../skills/bevelbay/assets/examples/scenes.js) and [cat portrait](../skills/bevelbay/assets/examples/home.js) use Canvas. The [settings page](../skills/bevelbay/assets/examples/preferences.html) has three original SVG thumbnails.
- The [theme](../skills/bevelbay/assets/themes/teal98/theme.css) uses system fonts. It ships no fonts, operating system assets or third-party icons.
- The code, documentation and original artwork share the [MIT license](../LICENSE). Test tools and browsers are separate from the Skill.
