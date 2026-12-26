# Building and updating a page

[简体中文](changes.zh-CN.md)

Reread current files and identify manual edits since the last delivery. Track wording and styling separately, even within one request. Keep before and after versions, including paths and exact contents of new files.

## Choose the scope

- **Wording only.** Follow the label from initialization through language changes and redraws. If a locale table supplies it, change only that instance's requested translation. Leave initial markup alone when its temporary text is overwritten before the control is enabled. Include a separate fallback if users rely on it in that language, or synchronize copies when explicitly requested. A trigger and its confirmation button can share a key. Check all consumers, including other instances. Use an existing local override if needed. If the change would spread, ask before splitting the key and leave files untouched.
- **Theme only.** Check the target's root, the installed [Teal98](controls.md) or [CobaltXP](cobaltxp.md) files and the actual imports. Check [dialog ownership and scope](collections.md#scope-a-restyle) first. Reuse matching files. Change only the independent region and its required dependencies. Preserve other classes, host attributes, text, handlers and state. Never nest theme roots or add a switch just to restyle a region.
- **New page.** Start with the user's data and actions. For continuous reading, combine a [list and reading pane](reading.md). Add a tree only for expandable groups. Use the [file manager example](files.md) for browsing and previewing files. A standalone page needs no desktop.
- **Existing page.** Find the target instance, its renderer, mount point, data source and handlers. Connect the requested component through the host's existing slots and callbacks. Preserve layout, filters, selection and translations. Reuse loaded resources. Add only missing local files for this change. Leave the rest of the example out.

## When space is tight

- **Analysis only.** Report available space, what needs to fit and the likely impact. Leave files untouched.
- **Wording only.** Deliver the exact text unless it would violate a requirement. After redraw, check matching labels, wrapping and protected elements. Report any movement or risk and suggest a remedy separately. Verify that only the requested literals changed.
- **Requirements conflict.** If the permitted edits cannot meet all mandatory conditions, leave the current files untouched. Show where the content exceeds the available space. Ask which minimal change is acceptable, such as allowing local spacing adjustments or approving shorter text.
- **Local layout approved later.** Reread the current wording and remaining constraints. Change only the authorized instance's layout using the host measurements below. Keep shared rules and other instances intact. If it still cannot fit, report the remaining conflict without widening scope.

## Undo one request

Undoing layout alone leaves the wording intact, and vice versa. Flag any layout conflict that may return. If the undo itself conflicts with a still-mandatory condition, resolve that conflict before editing.

1. Compare that request's diff with the current files. If a hand edit conflicts, the target is gone or a later edit to the same value makes intent unclear, stop before writing and clarify that conflict. Otherwise reverse just the affected tokens, even within one line. Undoing a theme class leaves later attributes on that tag and a new dialog translation intact.
2. Trace imports and consumers. Remove references and files added solely for that request and no longer used. Preserve pre-existing files, shared styles, licenses still needed and later work. Check modified resources before deleting them.
3. Verify paths and bytes against the original project with the remaining changes and manual edits applied in order. Exclude previously undone changes. Check for missing or leftover files and confirm offline loading.
4. Recheck wrapping and protected elements. Report any returning issue without adding an unrequested fix.

## Keep neighbors in place

1. **Before editing**, identify what must keep its position and size, including the next row. Once fonts and styles load, record `x`, `y`, `width` and `height` from `getBoundingClientRect()` for those elements and the target. Note how much space the host allows in each state.
2. **When styling is in scope**, compare native and themed controls, even for an authorized fallback. Trace browser defaults and winning host and theme rules for each input. Check `box-sizing`, minimum sizes, line height and alignment. For each axis, add the computed margins to the measured border box, which already includes padding and borders. Check surrounding gaps separately. Preserve the original footprint locally without shrinking touch targets or clipping focus.
3. **Compare like states** before and after in the same browser, at matching viewport and container widths, language, data and pointer type. Try long labels, selection and disabled states. Check for extra lines, clipped content, new scrollbars and movement of the recorded elements.

Never make content fit by clipping it, shrinking touch targets or moving protected neighbors. Without a browser, estimate both dimensions from CSS. For a single flex row, subtract other items' outer widths and gaps from the container's content width. Include wrapped lines in the height estimate. Distinguish estimates from measurements and report untested conditions.

## Connect to the host

1. Keep one source of state per instance. [Tree](tree.md) navigation moves the cursor. Change the displayed records only after the host accepts the request. Keep the [list](collections.md) selection by stable ID across reordering or translation. Refresh dependent text and actions even when that ID stays the same.
2. Route buttons, shortcuts and [menu or toolbar](commands.md) callbacks through the same host handler for each command. Resolve the target from current state by ID and recheck availability before acting. Native buttons already turn Enter and Space into clicks. Bind once per instance.
3. Derive the enabled state of every entry point from the same condition. Use native `disabled` for toolbar buttons and `aria-disabled="true"` for menu items, then call `refresh()` on affected bars. Without a valid target, clear stale details and disable the action.
4. On return, find the original target by ID and restore focus to its visible control or list. If it is gone, choose a nearby valid target. Respect focus the user has already moved elsewhere.

Holding Enter can activate a native button that just received focus. On the initiating control and the receiving button, skip composition, modified keys and events already handled by the host. Only for repeated Enter `keydown` events (`event.repeat`), call `event.preventDefault()` and return before dispatch.

Check the changed files and loaded resources. Try duplicate labels, an empty result and a narrow screen. Activate through each entry point, confirm one effect per action and verify that other instances and manual edits survive. Hold Enter across a focus change. Only the original action should run. Release and press again to activate the focused button once.
