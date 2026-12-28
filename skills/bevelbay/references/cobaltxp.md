# CobaltXP forms, toolbars, lists and confirmations

[简体中文](cobaltxp.zh-CN.md) · [Album settings](../assets/examples/album-settings.html)

Choose CobaltXP when requested by name or for a Windows XP look. A request for blue alone doesn't authorize a theme change. With no theme specified, preserve the target's current appearance. New BevelBay pages default to [Teal98](controls.md).

Check the installed `assets/themes/cobaltxp/` before editing. CobaltXP doesn't style selects, menus or a full desktop. If coverage or files are missing, name the gap and leave the page intact. Use an available fallback only with explicit permission and say what you used.

**Ordinary toggle buttons** keep their own Tab stops. XP's base `button.rui-btn` has no distinct appearance for `aria-pressed="true"` alone. Keep the host's state and visible marker, such as a checkmark, even after blur or disabling. If needed and permitted, target that button's pressed state in app CSS. Check forced colors and keyboard focus separately. If changing classes alone would hide the state, explain the gap before editing.

For [one Tab stop and arrow navigation](commands.md), put a named toolbar inside `.rui-theme-cobaltxp`. Load [theme.css](../assets/themes/cobaltxp/theme.css), then [toolbar.css](../assets/themes/cobaltxp/toolbar.css) and one copy of [toolbar.js](../assets/components/toolbar.js). The toolbar's pressed style applies to its direct child buttons. Older packages may lack this sheet. `tools.css` cannot replace it. Try the [three-button toolbar](../assets/examples/toolbar-xp.html) offline.

For a [single-selection list or confirmation](collections.md), add [collections.css](../assets/themes/cobaltxp/collections.css) after the base theme. The [simulated print queue](../assets/examples/print-queue.html) uses both components. For search and details, open the [standalone XP bookmark manager](../assets/examples/bookmarks-xp.html). Check [its dependencies](collections.md#standalone-bookmark-manager) separately. An older package may include the list styles without the XP page.

Open Album Settings offline. Add `?lang=en` to the URL to start in English. Rename the album, save, uncheck automatic playback, then select **Restore**. The saved name stays in place and the box is checked again. Reloading resets both fields. Try saving an empty name to see an error and the keyboard focus ring together.

## Style a form

This snippet assumes the page sits next to `assets`. Load [theme.css](../assets/themes/cobaltxp/theme.css) once. Add [forms.css](../assets/themes/cobaltxp/forms.css) only to style a native checkbox. Keep the original action, handlers, labels and field names.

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

## Use CobaltXP alongside Teal98

Open [the two albums](../assets/examples/album-pair.html). Type a name in the personal album and switch its theme. Leave the name blank in the shared album and try saving it. The warning belongs to the shared album. Switch the personal album back and check your draft.

Load only the required files from each theme, once per path, then your layout styles. Same-named files from different themes are distinct. Either theme can load first. Give the forms separate roots and unique IDs for labels and descriptions. Keep each form’s data and feedback independent.

```html
<form id="personal" class="rui-theme-cobaltxp rui-panel">…</form>
<form id="shared" class="rui98 rui-panel">…</form>
```

For a permanent restyle, first [check the scope of any dialog](collections.md#scope-a-restyle). Replace only the target root's theme class in its source. Preserve other classes, attributes, controls and bindings. Leave out the demo switch and extra bars. Never combine roots on one node or nest them. If a themed ancestor such as `body.rui98` prevents isolation, explain which regions would need separating and get approval before changing the surrounding page.

For a live preview, the [demo switch](../assets/examples/album-pair.js) checks that both required stylesheets take effect before switching the existing root. On failure it keeps Teal98 and shows a message. Test keyboard focus, text selection, drafts, checks and errors across theme and language changes. The [page layout](../assets/examples/album-pair.css) allows for both borders. [Compare nearby elements](changes.md#keep-neighbors-in-place) at wide and 320 px widths, including a narrow container on a wide page.

## Add a title and status bar

Only for a requested tool title or status bar, add [tools.css](../assets/themes/cobaltxp/tools.css) after the base and any form styles, before `collections.css` if used. The [album tool](../assets/examples/album-tool.html) uses `header.rui-tool-title > h1` and `.rui-statusbar > output.rui-status-cell`. List the field IDs in `for` and update the output from the form's own actions. The [example layout](../assets/examples/album-tool.css) puts padding on the form body so the bars reach the frame. Plain headings and messages need no tools stylesheet.
