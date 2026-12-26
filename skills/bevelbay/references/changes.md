# Building and updating a page

[简体中文](changes.zh-CN.md)

Reread the current files before each change. Compare the result with the files as you found them this time, including the user's manual edits.

## Choose the scope

- **Wording only.** Locate the control and locale in the template or message catalog. Check which controls share the string. Replace only the requested literal, preserving keys, IDs, other languages, markup and surrounding whitespace. Check the text after a redraw and verify the exact diff. Stop here.
- **New page.** Combine only the components needed for the requested interactions. Use the [file manager example](files.md) for the full in-memory browsing and preview flow. A standalone page needs no desktop.
- **Existing page.** Find the target instance, its renderer, mount point, data source and handlers. Connect the requested component through the host's existing slots and callbacks. Preserve layout, filters, selection and translations. Reuse loaded resources. Add only missing local files for this change. Leave the rest of the example out.

## Connect to the host

1. Keep one source of state per instance. [Tree](tree.md) navigation moves the cursor. Change the displayed records only after the host accepts the request. Keep the [list](collections.md) selection by stable ID across reordering or translation. Refresh dependent text and actions even when that ID stays the same.
2. Route buttons, shortcuts and [menu or toolbar](commands.md) callbacks through the same host handler for each command. Resolve the target from current state by ID and recheck availability before acting. Native buttons already turn Enter and Space into clicks. Bind once per instance.
3. Derive the enabled state of every entry point from the same condition. Use native `disabled` for toolbar buttons and `aria-disabled="true"` for menu items, then call `refresh()` on affected bars. Without a valid target, clear stale details and disable the action.
4. On return, find the original target by ID and restore focus to its visible control or list. If it is gone, choose a nearby valid target. Respect focus the user has already moved elsewhere.

Holding Enter can activate a native button that just received focus. On the initiating control and the receiving button, skip composition, modified keys and events already handled by the host. Only for repeated Enter `keydown` events (`event.repeat`), call `event.preventDefault()` and return before dispatch.

Check the changed files and loaded resources. Try duplicate labels, an empty result and a narrow screen. Activate through each entry point, confirm one effect per action and verify that other instances and manual edits survive. Hold Enter across a focus change. Only the original action should run. Release and press again to activate the focused button once.
