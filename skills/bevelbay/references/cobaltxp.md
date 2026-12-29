# CobaltXP controls and navigation

[简体中文](cobaltxp.zh-CN.md) · [Album name and autoplay](../assets/examples/album-settings.html) · [Slideshow settings](../assets/examples/preferences-xp.html)

Choose CobaltXP when requested by name or for a Windows XP look. A request for blue alone doesn't authorize a theme change. With no theme specified, preserve the target's current appearance. New BevelBay pages default to [Teal98](controls.md).

Check the installed `assets/themes/cobaltxp/` and the CSS the page loads. Older files with the same names may lack the rules below. If support is missing, leave the page intact, explain the gap and get approval before upgrading or substituting.

**Ordinary buttons.** [theme.css](../assets/themes/cobaltxp/theme.css) styles a recessed `.rui-well` and the persistent selection on `button.rui-btn[aria-pressed="true"]`. Keep each enabled button tabbable. For toggles, keep a stable name and update `aria-pressed` from app state. Preserve existing feedback. Check selection after blur and disabling, and focus in forced colors.

Use a named toolbar inside `.rui-theme-cobaltxp` only when [one Tab stop and arrow navigation](commands.md) are authorized. Load [theme.css](../assets/themes/cobaltxp/theme.css), then [toolbar.css](../assets/themes/cobaltxp/toolbar.css) and one copy of [toolbar.js](../assets/components/toolbar.js). The toolbar's pressed style applies to its direct child buttons. Older packages may lack this sheet. `tools.css` cannot replace it. Try the [three-button toolbar](../assets/examples/toolbar-xp.html) offline.

Add a [single-level menu bar](commands.md) or a [tree](tree.md) independently. After the XP base, use `menubar.css` with `components/menubar.js` or `tree.css` with `components/tree.js`. Older kits may have the scripts without the XP styles. Try [Bay Journal](../assets/examples/navigation-xp.html).

For optional artwork, load [XP icons](../assets/themes/cobaltxp/icons.js) and call `BevelBay.xpIcon('folder', 16)`. Each call returns a decorative SVG. Give the control its own name. Select the function per instance, even when [Teal98 icons](../assets/themes/teal98/icons.js) are also loaded. Preserve existing `BevelBay.icon` calls.

[File Manager](../assets/examples/files-xp.html) and [Bay Mail](../assets/examples/inbox-xp.html) work independently. [mountFiles](files.md) needs `iconProvider: BevelBay.xpIcon`. The standalone inbox uses an icon for its title. [mountInbox](inbox.md) itself needs none.

The [XP desktop](../assets/examples/index-xp.html) registers both alongside About Me and Summer Album. Follow the [desktop guide](desktop.md) to choose just the apps you need. Use XP’s `desktop.css` and `icons.js`. Pass `iconProvider: BevelBay.xpIcon` at creation. Check that the loaded `components/desktop.js` supports this option. Check each entry and its imports. Older XP desktops may include only the two personal apps.

For a [single-selection list or confirmation](collections.md), add [collections.css](../assets/themes/cobaltxp/collections.css) after the base theme. The [simulated print queue](../assets/examples/print-queue.html) uses both components. For search and details, open the [standalone XP bookmark manager](../assets/examples/bookmarks-xp.html). Check [its dependencies](collections.md#standalone-bookmark-manager) separately. An older package may include the list styles without the XP page.

Open the name and autoplay example offline. Add `?lang=en` to the URL to start in English. Rename the album, save, uncheck automatic playback, then select **Restore**. The saved name stays in place and the box is checked again. Reloading resets both fields. Try saving an empty name to see an error and the keyboard focus ring together.

## Style a form

This snippet assumes the page sits next to `assets`. Load [theme.css](../assets/themes/cobaltxp/theme.css) once. Add [forms.css](../assets/themes/cobaltxp/forms.css) for the checkbox here or the native controls below. Keep the original action, handlers, labels and field names.

```html
<link rel="stylesheet" href="assets/themes/cobaltxp/theme.css">
<link rel="stylesheet" href="assets/themes/cobaltxp/forms.css">

<form class="rui-theme-cobaltxp rui-panel">
  <label for="album-name">Album name</label>
  <input class="rui-field" id="album-name" name="album" type="text"
         aria-describedby="album-hint" required>
  <small id="album-hint" class="rui-hint">Required</small>
  <strong id="album-error" class="rui-error" role="alert" hidden>Enter an album name.</strong>
  <p><label><input type="checkbox" class="rui-check" name="automatic">
    Start the slideshow automatically</label></p>
  <button class="rui-btn rui-primary" type="submit">Save</button>
  <button class="rui-btn" type="reset">Reset</button>
</form>
```

- Put `rui-theme-cobaltxp` on the smallest independent container. The root can also take `rui-panel` for a blue frame and warm background. Controls go inside it. Every `label` inside the root gets styled. If a single-button change would affect other labels, use an isolated ancestor or get approval to separate the regions first.
- Add `rui-primary` to the `button.rui-btn` designated as primary by the app or user. Button order doesn't establish priority. The blue inner edge has no effect on behavior. Native reset restores initial values. The [example script](../assets/examples/album-settings.js) handles saving and restoring an in-memory snapshot.
- On error, set `aria-invalid="true"` and point `aria-describedby` to the visible error. Clear the invalid state, hide the error and reconnect the hint when the value is valid. Use native `disabled` and `readonly` attributes. Leave room around controls for the focus outline.
- Keep the host's language handling. Use [language.js](../assets/locales/language.js) only if adopting the example's language helper. The app supplies translations. Include [the license](../LICENSE) with copied files. Styling needs no theme script, artwork, Teal98 base or external request.

The slideshow settings page uses the same `forms.css` for four native controls. Keep labels and native keyboard behavior. No component JS is needed.

- Group related fields in a `fieldset.rui-group` with a `legend`. Give each group of `input.rui-radio[type="radio"]` a shared name and keep the original values.
- Use `select.rui-select` for a single-line, single-choice dropdown. The popup stays native.
- Give `progress.rui-progress` an accessible name and set `max`. Omit `value` for indeterminate progress. Zero means no work completed.

Try [Teal98](../assets/examples/preferences.html) and [XP](../assets/examples/preferences-xp.html) offline. Turn off autoplay, use the arrow keys to select Reverse and choose a photo. Switch languages. The interval stays disabled and the selected photo and progress stay the same.

Both pages use [language.js](../assets/locales/language.js) and [preferences.js](../assets/examples/preferences.js) for language switching, translations and demo behavior. XP adds `tools.css` for the title and action row, [page styles](../assets/examples/preferences-xp.css) for layout and [artwork](../assets/examples/album-meadow.js) for the backdrop. Skip these extras for the form controls alone.

## Use CobaltXP alongside Teal98

Open [the two albums](../assets/examples/album-pair.html). Type a name in the personal album and switch its theme. Leave the name blank in the shared album and try saving it. The warning belongs to the shared album. Switch the personal album back and check your draft.

Load only the required files from each theme, once per path, then your layout styles. Same-named files from different themes are distinct. Either theme can load first. Give the forms separate roots and unique IDs for labels and descriptions. Keep each form’s data and feedback independent.

```html
<form id="personal" class="rui-theme-cobaltxp rui-panel">…</form>
<form id="shared" class="rui98 rui-panel">…</form>
```

For a permanent restyle, first [check the scope of any dialog](collections.md#scope-a-restyle). Replace only the target root's theme class in its source. Preserve other classes, attributes, controls and bindings. Leave out the demo switch and extra bars. Never combine roots on one node or nest them. If a themed ancestor such as `body.rui98` prevents isolation, explain which regions would need separating and get approval before changing the surrounding page.

For a live preview, the [demo switch](../assets/examples/album-pair.js) checks that both required stylesheets take effect before switching the existing root. On failure it keeps Teal98 and shows a message. Test keyboard focus, text selection, drafts, checks and errors across theme and language changes. The [page layout](../assets/examples/album-pair.css) allows for both borders. [Compare nearby elements](changes.md#keep-neighbors-in-place) at wide and 320 px widths, including a narrow container on a wide page.

## Add a title, action row or status bar

For any of these layouts, add [tools.css](../assets/themes/cobaltxp/tools.css) after the base and any form styles, before `collections.css` if used. A wrapping [action row](collections.md#adjust-an-existing-tool) uses `.rui-action-row` and keeps normal Tab order. Skip toolbar assets and the toolbar role.

The [album tool](../assets/examples/album-tool.html) uses `header.rui-tool-title > h1` and `.rui-statusbar > output.rui-status-cell`. List the field IDs in `for` and update the output from the form's own actions. The [example layout](../assets/examples/album-tool.css) puts padding on the form body so the bars reach the frame. Plain headings and messages need no tools stylesheet.
