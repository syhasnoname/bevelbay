# Build a Teal98 or CobaltXP desktop

[简体中文](desktop.zh-CN.md)

## Start from the personal homepage

Open [Teal98](../assets/examples/index.html) or [CobaltXP](../assets/examples/index-xp.html) offline for About Me and Summer Album. For windows alone, [embed just the desktop](#embed-just-the-desktop). The XP starter also registers [File Manager](files.md) and [Bay Mail](inbox.md). Launch them from Start or their shortcuts.

Keep these paths relative to `assets/`. Copy the four desktop files below for your theme, then add the starter files in the order shown in its HTML.

- Both pages use `examples/{album.css,home.css,scenes.js,album.js,home.js}` and `locales/language.js`.
- Teal98 starts at `examples/index.html`.
- XP starts at `examples/index-xp.html`. Load [home-xp.css](../assets/examples/home-xp.css) after `home.css`. Keep the meadow canvas and [album-meadow.js](../assets/examples/album-meadow.js) for the backdrop.

For the complete XP desktop, copy all imports in [index-xp.html](../assets/examples/index-xp.html) in order. Keep `[BevelBay.fileManager, BevelBay.bayMail]` as the third argument to `createHome`. Never register them twice. For a personal page alone, use `[]` and the files above. Omit the two apps’ styles, data, controllers and the extra tools, list, tree, menu and toolbar resources. Keep `scenes.js` for the album.

If the entry moves to the root, update its links to `themes/…`, `components/…`, `examples/…` and `locales/…`. Replace the sample profile in your copy. If replacing pictures, also update their names, descriptions and dimensions.

### One language

Set the page's `lang`, title and accessible names to match the requested language. Omit the language helper and switch. Replace the starter’s language detection and initialization with one call to [createHome](../assets/examples/home.js). This example uses a sized Teal98 root. **For XP**, use `.rui-theme-cobaltxp` and change the fourth argument to `{ locale: 'en', iconProvider: BevelBay.xpIcon }`.

```js
const desk = BevelBay.createHome(root, {
  name: 'Alex',
  bio: 'I draw the coast in pixels.',
  message: 'Look for the lighthouse after dark.'
}, [], { locale: 'en' });
```

Use `'zh-CN'` and Chinese copy for Simplified Chinese. The third argument holds extra apps. Preserve it when changing only the language of an existing desktop. The fourth holds options. Omitting `locale` preserves the older Chinese default.

### Both languages

Follow the starter’s [language helper](../assets/locales/language.js) and page setup. Keep `iconProvider: BevelBay.xpIcon` in the XP options. Use `locale: BevelBay.pageLocale()` and `languageButton: true`. Keep the page language, title and accessible names in sync on load and in `onLocaleChange(locale)`. Test `?lang=en` and `?lang=zh-CN`. The helper checks the URL first, then browser preferences, then falls back to English.

Each of `name`, `bio` and `message` accepts shared text or a map such as `{ en: 'I draw the sea.', 'zh-CN': '我喜欢画海。' }`. For instance-specific wording pass `messages: { en: { start: 'Go' }, 'zh-CN': { start: '菜单' } }` in the options. Read the active value with `desk.t('start')`. Switch the existing desktop with `desk.setLocale('zh-CN')`.

## Embed just the desktop

Give each root a width and height. Load one row’s four files in order, using paths relative to `assets/`. Load any app styles after the desktop styles. Keep the [MIT license](../LICENSE) with copied files.

| Root | Styles | Scripts |
| --- | --- | --- |
| Teal98 `.rui98` | `themes/teal98/theme.css` → `components/desktop.css` | `themes/teal98/icons.js` → `components/desktop.js` |
| CobaltXP `.rui-theme-cobaltxp` | `themes/cobaltxp/theme.css` → `themes/cobaltxp/desktop.css` | `themes/cobaltxp/icons.js` → `components/desktop.js` |

After mounting the root, choose one call and [register apps](extend.md).

- Teal98 · `const desk = BevelBay.createDesktop(root, { locale: 'en' })` defaults to `BevelBay.icon`.
- XP · `const desk = BevelBay.createDesktop(root, { locale: 'en', iconProvider: BevelBay.xpIcon })` requires the XP function explicitly.

Check that `BevelBay.xpIcon` is a function before creating an XP desktop. If it is undefined and Teal98 icons are loaded, the default can silently supply Teal98 artwork. Check the loaded `desktop.js` for `iconProvider` support and, for the personal page, `album.js` for `desk.icon`. If the kit or project lacks support, keep the page intact and get approval before upgrading shared files.

For two desktops use separate roots, load the shared script once and use each instance’s `desk.icon`. A second `createDesktop` on the same root returns the existing instance with its original provider. Reuse it and call `desk.destroy()` when the host unmounts.

`width` and `height` describe the outer window. Optional `x` and `y` set its initial wide-screen position. At a workspace width of 560 px or less, only the active window is shown. Use `compactHeight` to override `height` there. The desktop keeps the frame within the workspace above the taskbar.
