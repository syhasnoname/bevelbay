# Build a Teal98 desktop

[简体中文](desktop.zh-CN.md)

## Start from the personal homepage

Read [index.html](../assets/examples/index.html) and [home.js](../assets/examples/home.js). Keep these paths relative to `assets/` for the offline starter.

- `themes/teal98/{theme.css,icons.js}`
- `components/{desktop.css,desktop.js}`
- `examples/{index.html,home.css,home.js,album.css,album.js,scenes.js}`
- `locales/language.js` for the supplied bilingual page

Open `examples/index.html` locally. If the entry moves to the root, update its links to `themes/…`, `components/…`, `examples/…` and `locales/…`. Replace the sample profile in the entry. If replacing pictures, also update their names, descriptions and dimensions.

### One language

Set the page's `lang`, title and accessible names to match the requested language. Replace the starter's language detection and initialization with one call. Leave out the language helper and switch for a fixed locale. Here `root` is the sized `.rui98` element.

```js
const desk = BevelBay.createHome(root, {
  name: 'Alex',
  bio: 'I draw the coast in pixels.',
  message: 'Look for the lighthouse after dark.'
}, [], { locale: 'en' });
```

Use `'zh-CN'` and Chinese copy for Simplified Chinese. The third argument holds extra apps. The fourth holds options. Omitting `locale` preserves the older Chinese default.

### Both languages

Follow the starter's [language helper](../assets/locales/language.js) and page setup. Use `locale: BevelBay.pageLocale()` and `languageButton: true`. Keep the page language, title and accessible names in sync on load and in `onLocaleChange(locale)`. Test `?lang=en` and `?lang=zh-CN`. The helper checks the URL first, then browser preferences, then falls back to English.

Each of `name`, `bio` and `message` accepts shared text or a map such as `{ en: 'I draw the sea.', 'zh-CN': '我喜欢画海。' }`. For instance-specific wording pass `messages: { en: { start: 'Go' }, 'zh-CN': { start: '菜单' } }` in the options. Read the active value with `desk.t('start')`. Switch the existing desktop with `desk.setLocale('zh-CN')`.

## Embed just the desktop

Give the `.rui98` root a width and height. Load `theme.css`, `desktop.css` and app styles, then ordinary scripts in order, starting with `icons.js` and `desktop.js`. After the root mounts, call `const desk = BevelBay.createDesktop(root, { locale: 'en' })` and [register apps](extend.md). Reuse the instance and call `desk.destroy()` when the host unmounts.

`width` and `height` describe the outer window. Optional `x` and `y` set its initial wide-screen position. At a workspace width of 560 px or less, only the active window is shown. Use `compactHeight` to override `height` there. The desktop keeps the frame within the workspace above the taskbar.
