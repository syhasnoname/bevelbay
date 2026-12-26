# Building and updating a page

[简体中文](changes.zh-CN.md)

Reread the current files before each change, including manual edits. Keep a separate diff for each request, including any new files.

## Choose the scope

- **Wording only.** Locate the control and locale in the template or message catalog. Check which controls share the string. Replace only the requested literal, preserving keys, IDs, other languages, markup and surrounding whitespace. Check the text after a redraw and verify the exact diff. Stop here.
- **New page.** Start with the user's data and actions. For continuous reading, combine a [list and reading pane](reading.md). Add a tree only for expandable groups. Use the [file manager example](files.md) for browsing and previewing files. A standalone page needs no desktop.
- **Existing page.** Find the target instance, its renderer, mount point, data source and handlers. Connect the requested component through the host's existing slots and callbacks. Preserve layout, filters, selection and translations. Reuse loaded resources. Add only missing local files for this change. Leave the rest of the example out.
- **Undo one request.** Compare that request's diff with the current files. Reverse only its effects, down to individual fields or calls on a shared line. Preserve later edits and files still in use. If the same value was edited again and the intended result is unclear, clarify just that conflict. Compare with the version before that request to verify what remains.

## Connect to the host

1. Keep one source of state per instance. [Tree](tree.md) navigation moves the cursor. Change the displayed records only after the host accepts the request. Keep the [list](collections.md) selection by stable ID across reordering or translation. Refresh dependent text and actions even when that ID stays the same.
2. Route buttons, shortcuts and [menu or toolbar](commands.md) callbacks through the same host handler for each command. Resolve the target from current state by ID and recheck availability before acting. Native buttons already turn Enter and Space into clicks. Bind once per instance.
3. Derive the enabled state of every entry point from the same condition. Use native `disabled` for toolbar buttons and `aria-disabled="true"` for menu items, then call `refresh()` on affected bars. Without a valid target, clear stale details and disable the action.
4. On return, find the original target by ID and restore focus to its visible control or list. If it is gone, choose a nearby valid target. Respect focus the user has already moved elsewhere.

Holding Enter can activate a native button that just received focus. On the initiating control and the receiving button, skip composition, modified keys and events already handled by the host. Only for repeated Enter `keydown` events (`event.repeat`), call `event.preventDefault()` and return before dispatch.

Check the changed files and loaded resources. Try duplicate labels, an empty result and a narrow screen. Activate through each entry point, confirm one effect per action and verify that other instances and manual edits survive. Hold Enter across a focus change. Only the original action should run. Release and press again to activate the focused button once.
