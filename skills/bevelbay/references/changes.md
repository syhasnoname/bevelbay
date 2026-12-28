# Building and updating a page

[简体中文](changes.zh-CN.md)

## Hand off between sessions

Honor explicit language choices separately for the reply, page, files and handoff. By default, keep existing languages, use the current request's language for new pages and replies, and write a new handoff in the reply language. Before reporting completion or asking how to proceed, recheck the language of the whole message, including any blockers. Keep quoted source fragments intact.

For work another session may continue, include a short handoff in the reply that someone can use without the chat. Save it in the project only if requested.

- **Sources.** Identify the project, page and target instance. List the installed Skill separately from the CSS and scripts the page uses. Give paths and verified versions or file hashes where useful. Mark inferred imports and unknown versions. Updating the Skill leaves copied assets unchanged.
- **Scope.** State the goal, permitted edits and what must stay intact, including other pages or projects sharing a file and any local customizations.
- **Changes.** Separate logic, wording and styling. For each step give paths, unique anchors and exact old and new fragments, or an accessible diff. Identify new, reused and shared resources and imports. Keep the contents or a retrievable source for new and replaced files. A hash alone cannot restore them.
- **Checks.** Give the entry point or command, expected behavior, observed results, untested conditions and any unresolved decision.

On takeover and each follow-up, reread the current files against the note. Follow imports, callers and data flow across files to find later changes to behavior. If versions conflict, ownership is unclear or the edit would overwrite manual work, pause before writing and explain the smallest decision needed. Earlier permission does not cover a new conflict.

## Resolve paths

For a lookup alone, leave files untouched. Name the base for relative paths, using the project root unless specified otherwise. Verify paths against the actual installation or source tree. If the Skill is external, identify its location without inventing a project copy.

For example, a project might copy `.agents/skills/bevelbay/assets/themes/teal98/theme.css` to `site/ui/theme.css` and keep the license. From `site/tools/index.html` the URL is `../ui/theme.css` unless `<base href>` changes it. Never load from the installation. For builds, follow the host's asset imports and base URL. Check the output at its deployed subpath without the Skill.

## Choose the scope

- **Wording only.** Follow the label from initialization through language changes and redraws. If a locale table supplies it, change only that instance's requested translation. Leave initial markup alone when its temporary text is overwritten before the control is enabled. Include a separate fallback if users rely on it in that language, or synchronize copies when explicitly requested. A trigger and its confirmation button can share a key. Check all consumers, including other instances. Use an existing local override if needed. If the change would spread, ask before splitting the key and leave files untouched.
- **Color only.** Trace the winning rule for the requested instance and state. Use an existing local override or a scoped app rule if allowed. Keep shared tokens and other states intact. A color request alone does not authorize a new theme, markup or interaction.
- **Theme only.** Check the target's root, the installed [Teal98](controls.md) or [CobaltXP](cobaltxp.md) files and the actual imports. Check [dialog ownership and scope](collections.md#scope-a-restyle) first. Reuse matching files. Change only the independent region and its required dependencies. Preserve other classes, host attributes, text, handlers and state. Never nest theme roots or add a switch just to restyle a region.
- **New page.** Start with the user's data and actions. For continuous reading, combine a [list and reading pane](reading.md). Add a tree only for expandable groups. Use the [file manager example](files.md) for browsing and previewing files. A standalone page needs no desktop.
- **Existing page.** Find the target instance, its renderer, mount point, data source and handlers. Connect the requested component through the host's existing slots and callbacks. Preserve layout, filters, selection and translations. Reuse loaded resources. Add only missing local files for this change. Leave the rest of the example out.
- **Preserve behavior during migration.** Keep the original expressions, types, conversions and order of operations. Regrouping floating-point operations can change rounding. Replay identical inputs just below, at and above thresholds and rounding ties. Compare intermediate values, branches and rendered text, units and states with the original. Report any mismatch between the original behavior and the intended rule separately. Correct it only with approval.

## Check visible width

Test a narrow viewport and a narrow host on a wide page separately. For example, try 320 CSS px with long text. Check the mobile viewport declaration. Let styles and fonts settle, then capture the initial view before clicks, focus or test helpers can scroll it. Repeat when a dialog opens, before interacting with its controls.

- Compare the requested width with `document.documentElement.clientWidth` and `window.visualViewport?.width`. A layout wider than the screen can pass `scrollWidth <= clientWidth`. Check both edges of key text and actions with `getBoundingClientRect()` against the visible interval (`visualViewport.offsetLeft` through that offset plus its width) and any clipping ancestors. If the visual viewport is unavailable, check the initial screenshot at the requested size.
- Inspect text, focus rings and both dialog choices. Distinguish intended list scrolling from page overflow. Record automatic scrolling separately.
- Where layers overlap, compare screenshots and sample `document.elementFromPoint(x, y)` across text and controls. Check the intended target or its descendants and try the actual hover, click or tap. A transparent layer can intercept input while text stays readable. A hit alone cannot establish visibility.
- Where layout edits are allowed, trace the first oversized grid track, flex item or unbreakable label. A flexible track may need `minmax(0, 1fr)` or a child may need `min-width: 0` with wrapping. Recheck the original wide view and protected neighbors.

## When space is tight

- **Analysis only.** Report available space, what needs to fit and the likely impact. Leave files untouched.
- **Wording only.** Deliver the exact text unless it would violate a requirement. After redraw, check matching labels, wrapping and protected elements. Report any movement or risk and suggest a remedy separately. Verify that only the requested literals changed.
- **Requirements conflict.** If the permitted edits cannot meet all mandatory conditions, leave the current files untouched. Show where the content exceeds the available space. Ask which minimal change is acceptable, such as allowing local spacing adjustments or approving shorter text.
- **Local layout approved later.** Reread current files and constraints. Change only the approved region, instance and states. Keep the fix separate from the restyle so either can be undone. Recheck unaffected widths, states and neighbors. Ask before touching anything beyond that scope.

## Undo one request

Distinguish source edits from runtime unmounting and version rollback. To unmount, release only the instance and handlers you own using the component's documented cleanup. Executed scripts stay loaded. To roll back a version, confirm which installation or site copy is in scope and use a verified prior version, preserving customizations and later work.

Track theme, layout and wording by request. Undoing a later spacing change alone keeps the theme and wording. Report any returning shift without masking it. If the undo conflicts with a still-mandatory condition, resolve that conflict before editing.

1. Compare the requested diff with all affected files before writing. If the target is gone, a later edit conflicts on the same value or a dependent change would break, clarify the overlap first. Reverse only the intended fragments, even on a shared line. Restoring whole files can erase unrelated work.
2. Check current callers and imports. Keep a helper later reused by another handler, including the dependencies it needs. Remove only unused additions exclusive to this step. Preserve existing files, hand edits and required licenses. Recheck both the original and later behavior.
3. Verify paths and bytes against the original project with the remaining changes and manual edits applied in order. Exclude previously undone changes. Check for missing or leftover files and confirm offline loading.
4. Recheck wrapping and protected elements in both color modes against that replay. Distinguish existing issues from changes introduced by the undo.

## Keep neighbors in place

1. **Before editing**, mark protected neighbors, following controls, panel edges and the next row. Once fonts and styles load, record `x`, `y`, `width` and `height` from `getBoundingClientRect()` for those elements and the target. Note available space, scrollable area and existing overlaps in each state.
2. **Measure native and themed controls**, including any authorized fallback. A native control can grow past `min-height`. Check browser defaults, winning rules, `box-sizing`, line height and alignment. Add margins on each axis to the measured border box, which includes padding and borders. Count gaps separately. Where styling is allowed, prefer the host's sizing rules for that control. Keep changes local and focus visible. Avoid browser sniffing and hard-coded measurements.
3. **Compare each target browser with its own baseline** at matching viewport and container widths, scroll position, language, data and pointer type. Try selected and disabled states and long labels. For adjacent panels, let each side wrap and grow taller in turn. Forcing equal heights can move the untouched panel or hide a shift inside it. Check the recorded elements, clipping and new scrollbars.
4. **Repeat in forced colors.** Compare each mode with its own baseline. Check `@media (forced-colors: active)` in host and theme CSS. A border replacing a shadow can change layout. Compare border plus padding on each edge, the panel, its content and the next row. A stretched grid wrapper can hide a change. Try stacked and side-by-side layouts around the breakpoint.

Report existing problems separately from new or worsened ones. To isolate a restyle, compare versions with the same later content and logic edits. If only a class change is allowed, leave CSS untouched. Get approval before fixing surrounding layout. Keep system colors, visible borders and focus cues. Never clip content, shrink touch targets or move protected neighbors to make room.

Without a browser, estimate from CSS. For one flex row, subtract other items' outer widths and gaps from the container's content width. Account for wrapping when estimating height. Proceed with supported edits in scope. Separate estimates, untested cases and risks outside the requested modes from verified results.

If required bounds would change or preserving them would rely on a guess, use an authorized fallback that preserves them or leave files untouched and explain the smallest change needed.

## Connect to the host

Keep the host's save behavior. For a new page, keep state in memory unless persistence is requested. Distinguish an edit from a committed value. If writing fails, preserve the draft and last saved value and report the failure. Verify success by reading back from the intended source.

Test the requested lifetime separately on the same page, after reload, on a fresh open and in a later browser session. Try a value different from the default. A browser can restore native form controls on reload. Compare the control, application state and stored data before claiming persistence.

Choose by [behavior and theme support](components.md). Preserve ordinary controls and individual Tab stops for a visual change. For toggles, compare off, on, then on after focus leaves or the control becomes disabled. Keep a visible cue beyond color, including in forced colors. If it would disappear and the required local change is outside scope, explain what needs approval before editing.

1. Keep one source of state per instance. [Tree](tree.md) navigation moves the cursor. Change the displayed records only after the host accepts the request. Keep the [list](collections.md) selection by stable ID across reordering or translation. Refresh dependent text and actions even when that ID stays the same.
2. Route buttons, shortcuts and [menu or toolbar](commands.md) callbacks through the same host handler for each command. Resolve the target from current state by ID and recheck availability before acting. Native buttons already turn Enter and Space into clicks. Bind once per instance.
3. Derive the enabled state of every entry point from the same condition. Use native `disabled` for toolbar buttons and `aria-disabled="true"` for menu items, then call `refresh()` on affected bars. Without a valid target, clear stale details and disable the action.
4. Map each button and shortcut to its [cancel and confirm destinations](collections.md#combine-selection-and-confirmation). Use `trigger` for a shared destination. If only cancellation changes, keep the existing confirmation path. Check for a genuine cancellation and retained focus before redirecting. Preserve user moves, input selection and scrolling. If confirmation removes the target, choose a valid next control.

## One action per keypress

When implementing interactions, trace focus from the trigger to the dialog and back after cancel or confirm. Include the fallback when the trigger disappears or becomes disabled. A held Enter can click a newly focused native button even if the original handler ignores repeats.

Bind this `keydown` listener once to each involved native button, including dialog and return targets. BevelBay toolbars already handle held Enter. Skip this listener on their buttons. Use the host's binding lifecycle. For custom Enter shortcuts, also skip dispatch on repeats, composition, modified or handled events.

```js
function guardHeldEnter(event) {
  if (event.key !== 'Enter' || !event.repeat || event.defaultPrevented ||
      event.isComposing || event.keyCode === 229 ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
}
```

Keep the first native click, Space, Tab, arrow repeats and text input intact. Avoid document-wide interception and timers. Hold Enter through opening, cancellation and confirmation in separate runs, including when the last item disappears. Check focus, clicks and data before releasing. Release and press again to activate the current control once.

Check changed files and loaded resources. Try duplicate labels, an empty result and a narrow screen. Verify that other instances and manual edits survive. Static inspection alone cannot confirm focus transfers, repeat behavior or exact positions. Report those checks as untested.
