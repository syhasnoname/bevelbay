# Style individual controls with Teal98

[简体中文](controls.zh-CN.md)

Load [theme.css](../assets/themes/teal98/theme.css) and add `.rui98` to the smallest suitable container. Preserve existing classes, IDs, labels, names, input types, validation, bindings and submit handlers. Before adding a wrapper around a standalone button, check how it affects layout.

| Element | Add this class |
| --- | --- |
| Button or submit button | `rui-btn` |
| Text or email input | `rui-field` |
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

Keep the host markup and language. This example illustrates the class placement.

```html
<section class="rui98">
  <form class="rui-panel">
    <label for="mail">Email</label>
    <input class="rui-field" id="mail" name="email" type="email" required>
    <button class="rui-btn" type="submit">Save</button>
  </form>
</section>
```

CSS alone handles a restyle. Limit overrides to the target form. The standalone [album settings demo](../assets/examples/preferences.html) also uses its own CSS, JavaScript and `locales/language.js` for the bilingual example. Leave those scripts out of a style-only change.

For an email form, try an empty value, an invalid address and a valid one. Verify one submission per action and unchanged behavior and styling outside the form.
