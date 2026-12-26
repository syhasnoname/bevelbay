# Building and updating a page

[简体中文](changes.zh-CN.md)

Reread the current files before each change. Distinguish manual edits since the previous delivery from your own changes. Keep each request's before and after versions, including paths and exact contents of new files.

## Choose the scope

- **Wording only.** Locate the instance and locale in the template or message catalog. If changing a shared key would affect other instances, use an existing local override or clarify the scope. Replace only the requested literal. Preserve keys, formatting, other translations and styles. Verify the exact diff and check both the target and matching labels after a redraw. Stop here.
- **Theme only.** Check the target's root, the installed [Teal98](controls.md) or [CobaltXP](cobaltxp.md) files and the actual imports. Reuse matching files. Change only the independent region and its required dependencies. Preserve other classes, host attributes, text, handlers and state. Never nest theme roots or add a switch just to restyle a region.
- **New page.** Start with the user's data and actions. For continuous reading, combine a [list and reading pane](reading.md). Add a tree only for expandable groups. Use the [file manager example](files.md) for browsing and previewing files. A standalone page needs no desktop.
- **Existing page.** Find the target instance, its renderer, mount point, data source and handlers. Connect the requested component through the host's existing slots and callbacks. Preserve layout, filters, selection and translations. Reuse loaded resources. Add only missing local files for this change. Leave the rest of the example out.

## Undo one request

1. Compare that request's diff with the current files. Reverse only its changes, even within one line or opening tag. Preserve later edits, including manual ones. If the same value changed again and the intended result is unclear, clarify just that conflict.
2. Trace imports and consumers. Remove references and files added solely for that request and no longer used. Preserve pre-existing files, shared styles, licenses still needed and later work. Check modified resources before deleting them.
3. Verify paths and bytes against the original project with the remaining changes and manual edits applied in order. Exclude previously undone changes. Check for leftover files as well as missing ones. Confirm the page still loads offline.

## Keep neighbors in place

1. **Before editing**, identify what must keep its position and size, including the next row. Once fonts and styles load, record `x`, `y`, `width` and `height` from `getBoundingClientRect()` for those elements and the target. Note how much space the host allows in each state.
2. **Fit the target.** Trace the winning host and component rules. Check `box-sizing`, minimum sizes, line height and alignment. A border box includes padding and borders. Account separately for margins and gaps. Adjust spacing only on this instance. Keep touch targets and focus indicators intact.
3. **Compare like states** before and after in the same browser, at matching viewport and container widths, language, data and pointer type. Try long labels, selection and disabled states. Check for extra lines, clipped content, new scrollbars and movement of the recorded elements.

If the target cannot fit, explain the constraint. Avoid shrinking touch targets or moving protected neighbors. Without a browser, use the active CSS rules to estimate both dimensions. For a single flex row, subtract the other items' outer widths and gaps from the container's content width. If the target wraps, include the extra lines in the height estimate. Report assumptions and which checks remain untested.

## Connect to the host

1. Keep one source of state per instance. [Tree](tree.md) navigation moves the cursor. Change the displayed records only after the host accepts the request. Keep the [list](collections.md) selection by stable ID across reordering or translation. Refresh dependent text and actions even when that ID stays the same.
2. Route buttons, shortcuts and [menu or toolbar](commands.md) callbacks through the same host handler for each command. Resolve the target from current state by ID and recheck availability before acting. Native buttons already turn Enter and Space into clicks. Bind once per instance.
3. Derive the enabled state of every entry point from the same condition. Use native `disabled` for toolbar buttons and `aria-disabled="true"` for menu items, then call `refresh()` on affected bars. Without a valid target, clear stale details and disable the action.
4. On return, find the original target by ID and restore focus to its visible control or list. If it is gone, choose a nearby valid target. Respect focus the user has already moved elsewhere.

Holding Enter can activate a native button that just received focus. On the initiating control and the receiving button, skip composition, modified keys and events already handled by the host. Only for repeated Enter `keydown` events (`event.repeat`), call `event.preventDefault()` and return before dispatch.

Check the changed files and loaded resources. Try duplicate labels, an empty result and a narrow screen. Activate through each entry point, confirm one effect per action and verify that other instances and manual edits survive. Hold Enter across a focus change. Only the original action should run. Release and press again to activate the focused button once.
