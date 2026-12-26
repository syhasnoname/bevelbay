# CobaltXP forms and album tool

[简体中文](cobaltxp.zh-CN.md) · [Album settings](../assets/examples/album-settings.html)

Open the example offline. Add `?lang=en` to the URL to start in English. Rename the album, save, uncheck automatic playback, then select **Restore**. The name you saved stays in place. Reloading the page resets both fields. Try saving a blank name to see an error and the keyboard focus ring together.

## Style a form

This example assumes your page sits next to the `assets` directory. Load [theme.css](../assets/themes/cobaltxp/theme.css) once. Add [forms.css](../assets/themes/cobaltxp/forms.css) only for the checkbox. Keep your own form action, handlers, labels and field names.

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

- Put `rui-theme-cobaltxp` on the smallest independent region. The optional `rui-panel` adds the blue frame and warm background. Keep the region outside any `rui98` ancestor. Never put both theme classes on one element.
- Use `rui-primary` for the default button's blue inner edge. Its behavior still comes from the button type and your application. A native reset returns to the initial values. The [example script](../assets/examples/album-settings.js) handles saving and restoring an in-memory snapshot.
- On error, set `aria-invalid="true"` and point `aria-describedby` to the visible error. Clear the invalid state, hide the error and reconnect the hint when the value is valid. Use native `disabled` and `readonly` attributes. Leave room around controls for the focus outline.
- Include [the license](../LICENSE) when copying the styles. Fonts come from the device. No theme script, icon pack, image or external request is needed. The scenery and album illustration belong to the example.

## Use CobaltXP alongside Teal98

Open [the two albums](../assets/examples/album-pair.html). Type a name in the personal album and switch its theme. Leave the name blank in the shared album and try saving it. The warning belongs to the shared album. Switch the personal album back and check your draft.

For a page with both themes, load each theme’s CSS once, followed by your layout styles. A checkbox needs the matching forms.css. Give the forms separate roots, labels and IDs. Keep the saved values and error messages with the form that owns them.

```html
<form id="personal" class="rui-theme-cobaltxp rui-panel">…</form>
<form id="shared" class="rui98 rui-panel">…</form>
```

For a permanent change, replace only the personal form’s theme class. If the whole page already has a theme, separate the regions first. Nesting one root inside the other lets both sets of rules reach the same controls.

The [demo switch](../assets/examples/album-pair.js) uses the existing form element so drafts and selections survive. If either CobaltXP stylesheet is missing, the personal form keeps Teal98. The [page layout](../assets/examples/album-pair.css) leaves room for both sets of borders. Check the shared form and footer after switching, especially when labels wrap. The control styles alone can’t guarantee the same layout on every site.

## Add a title and status bar

For the [album tool](../assets/examples/album-tool.html), add [tools.css](../assets/themes/cobaltxp/tools.css) after the other CobaltXP styles. Put a heading in `.rui-tool-title` and an `output.rui-status-cell` inside `.rui-statusbar`. Associate the output with the fields using their IDs in `for`. The [example layout](../assets/examples/album-tool.css) puts padding on the form body so the bars reach the frame.

Leave out tools.css for a plain form. Existing desktops, toolbars and window controls still use Teal98.
