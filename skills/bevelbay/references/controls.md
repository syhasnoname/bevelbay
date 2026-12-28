# Style individual controls with Teal98

[简体中文](controls.zh-CN.md)

New BevelBay pages default to Teal98. On existing pages keep the region's appearance unless asked to change it. For Windows XP styling or an existing XP region, use [CobaltXP](cobaltxp.md). For [wording alone](changes.md), edit only the requested instance and language.

Before styling, locate the elements, styles, event bindings, state and local edits. Check that Teal98's [theme.css](../assets/themes/teal98/theme.css) supports the requested states. Reuse compatible project files. Copy only missing originals into the project with the [MIT license](../LICENSE). Load each stylesheet once using the site's deployment path. Never link to the local Skill installation.

## Style one button

Reuse a `.rui98` ancestor or add the class to the nearest independent, unthemed container. Never nest theme roots or put both on one element. Here only Preview gets `rui-btn`. Cancel keeps its original styling.

```html
<div class="actions rui98">
  <button class="preview rui-btn" type="button" data-action="preview">Preview</button>
  <button type="button">Cancel</button>
</div>
```

Keep the original nodes, classes, IDs, labels, names, types, values, form ownership and handlers. Before adding a wrapper, check direct-child selectors and flex or grid layout. Reuse the existing theme scope so local `--rui-*` values and manual edits survive.

## When the app renders the control again

Edit the template or render function. A one-time DOM edit disappears on replacement. Match the component instance, stable record ID and action. Two views can show the same record. Keep the host's keys, state and event bindings.

For a gallery's Favorite buttons, pass the app's original array of class names as `base` on each render. Use the returned string for the button's class. The app still sets `aria-pressed`. Only the requested button gets the local marker `gallery-accent`. Changing `target` restores the previous button's original classes, including any existing `rui-btn`.

```js
function favoriteClasses(base, viewId, photoId, target) {
  const names = new Set(base);
  if (target && viewId === target.viewId && photoId === target.photoId) {
    names.add('rui-btn').add('gallery-accent');
  }
  return [...names].join(' ');
}
```

Update the same node when possible. If the host replaces it, preserve the host's focus handling. Remember the focused record ID and action before rendering. Restore focus only if it was lost and the matching control remains available. Leave focus alone if the user moved it.

[Check the available space](changes.md#keep-neighbors-in-place) before styling. A button's font, line height, icon gap and baseline can move other controls even when their styles stay the same. Teal98's inset shadows take no layout space. Check actual borders and padding, including in forced colors. Preserve the host's sizing locally and let long text wrap without clipping.

## Resolve a style conflict locally

In browser developer tools, trace the computed property to the winning rule in each affected state. Check cascade layers, specificity and source order. If the theme already wins, skip the override. Keep shared styles intact. Global resets or adding `:where(:not(.rui-btn))` to shared selectors can change existing themed buttons.

Suppose `.gallery .favorite:hover` overrides only `background-color`. In the app's stylesheet, override just that property for the marked button. Keep the selected background on hover, including when disabled.

```css
.rui98 .favorite.rui-btn.gallery-accent:hover {
  background-color: var(--rui-face);
}
.rui98 .favorite.rui-btn.gallery-accent[aria-pressed="true"]:hover {
  background-color: var(--rui-light);
}
```

If an inline button shifts, restore its original alignment, font and vertical padding locally without switching the entire row to flex. Use this rule only if the target in `#main` originally used browser defaults for these properties.

```css
#main.rui98 .favorite.gallery-accent {
  vertical-align: baseline;
  font: revert;
  padding-block: revert;
}
```

## CSS Modules and lazy-loaded styles

- Trace the host's style imports. Reuse the global `theme.css` and keep lazy styles with their existing route or component. Edit source files only. Avoid hard-coded generated class names or bundle paths.
- Keep the global names `rui98` and `rui-btn` intact. If the host imports its module as `styles`, define a local `.accent` and use `names.add('rui-btn').add(styles.accent)` in the target branch above. If the project supports `:global()`, the hover selector becomes `:global(.rui98) .accent:global(.rui-btn):hover`. Apply the same scoping to the selected state.
- Use the project's existing commands and dependencies. In development and in a preview of the production build, open the route directly, then navigate away and back. Once lazy styles load, compare the winning rules on the target and its neighbors. If stylesheet order changes the result, adjust the local selector's specificity and retest both builds.
- For follow-ups, reread the edited source. To move the style, change only `target` and verify the old button regains its original classes. Preserve manual edits. For a wording change, touch only the requested string.

## Choose the classes

These need only `theme.css`.

| Element | Add this class |
| --- | --- |
| Button or submit button | `rui-btn` |
| Text, email or search input | `rui-field` |
| Hint or error text | `rui-hint` or `rui-error` |
| Raised panel | `rui-panel` |
| Recessed image or output area | `rui-well` |

For the following controls, load [forms.css](../assets/themes/teal98/forms.css) after the base theme. Apply each class to the native element.

| Element | Class | Behavior to preserve |
| --- | --- | --- |
| `input[type=checkbox]` | `rui-check` | Associated label and `input.indeterminate` for mixed state |
| `input[type=radio]` | `rui-radio` | Shared group name and original values |
| Single-choice `select` | `rui-select` | Native menu, options and disabled states |
| `progress` | `rui-progress` | `max`, `value` and accessible name |
| `fieldset` | `rui-group` | `legend` for the group name |

## Keep the app in control of state

- A normal button shows a momentary press with `:active`. Use `aria-pressed` only for a toggle whose state the app manages. A disabled toggle with `aria-pressed="true"` still looks selected and gives no press feedback.
- A `readonly` text input still accepts focus, allows copying and submits its named value. A `disabled` input, including one disabled by a `fieldset`, is skipped during Tab navigation and submission.
- Keep native validation and the app's timing for errors. The theme marks an editable field only when `aria-invalid="true"`. An empty required field matching `:invalid` on load gets no theme error marker.

For a full form, keep the page language and existing description links. This example starts with a visible hint and a hidden error.

```html
<section class="rui98">
  <form class="rui-panel">
    <label for="mail">Email</label>
    <input class="rui-field" id="mail" name="email" type="email" required aria-describedby="mail-hint">
    <small class="rui-hint" id="mail-hint">We'll send the receipt here.</small>
    <small class="rui-error" id="mail-error" hidden>Enter a valid email address.</small>
    <button class="rui-btn" type="submit">Save</button>
  </form>
</section>
```

When the app reports an error, it sets `aria-invalid="true"`, removes `hidden` from the message and extends `aria-describedby` to `mail-hint mail-error`. On correction, undo just those changes. For styling alone, reuse the app's existing behavior. Leave scripts from the [control states demo](../assets/examples/states.html) and [album settings](../assets/examples/preferences.html) out of the change.

## Check the change

- Review the diff and loaded files. Compare computed styles and behavior before and after for ordinary neighbors, existing themed controls and the same record in another view. Check hover, press, selection and disabled states.
- Give two records the same label. Reorder them or filter and restore them. After a redraw, check the styled ID and Tab order. Activate by keyboard and touch. Each action should fire once.
- Try Tab, touch and long text in a 320 px container. Check that focus stays visible alongside selection or errors, including in forced colors.
- For the email form, try empty, invalid and valid addresses. Only the valid case should submit, once, with the original field name and value.
