---
name: bevelbay
description: "Build or extend BevelBay web UIs. Use Teal98 for Windows 98 desktops, app windows, standalone tools, inboxes, file managers, trees, menus, toolbars, searchable lists, reading panes, confirmations and forms. Use CobaltXP for Windows XP-style forms, single-selection lists, confirmation dialogs, toolbars and optional title and status bars. Both themes include a standalone bookmark manager and Bay Album. Restyle a single control or independent region. 适用于 Win98 网页桌面、独立工具、书签管理器、海湾相册、收件箱、文件管理器、目录树、菜单栏、工具栏、列表与阅读区、XP 风格表单、单选列表、操作确认与工具栏、单控件或独立区域换肤和已有页面续改。Skip unrelated copy edits, OS troubleshooting, image generation and unrelated retro styles."
---

# BevelBay

Use the [component index · 组件索引](references/components.md) to check theme support, required files, keyboard behavior and cleanup for the requested interaction. Follow only the relevant guides below.

Reread the project. Check any prior handoff against current files, hand edits and permissions. For analysis only, leave files untouched. If required files are missing from the kit or the requested behavior, visible state and layout cannot all be preserved within scope, stop before writing or copying. Explain the gap and the smallest change that would resolve it. Use a fallback only with permission.

## Match the request

- **Language.** Follow explicit language requests separately for the reply, page, files and handoff. Otherwise answer in the language of the user's current request, even when project notes use another. Match a new handoff to the reply. Preserve existing file languages and site locales. For a new page default to the request language. Set `lang`. For a single language, specify the locale explicitly. Keep bilingual switches and supply new text in both languages (`en`, `zh-CN`).
- **Theme.** Follow the requested theme. Otherwise keep existing styling or start a new page with Teal98 (Windows 98, `.rui98`). Desktops, menus and trees are Teal98 only. For Windows XP use [CobaltXP](references/cobaltxp.md) ([XP 表单与工具](references/cobaltxp.zh-CN.md)), `.rui-theme-cobaltxp`. A color request alone calls for a local color edit.
- **Scope.** Use one independent root per themed region. Never nest or stack roots. Check affected descendants, including every `label` under an XP root. If isolation requires changing a protected ancestor, get permission first. Preserve content, semantics, handlers, state and Tab order when restyling.
- **Paths.** For a lookup alone, leave files untouched. Give paths relative to the requested base or, by default, the project root. Name that base and verify each path. Distinguish installed sources, project copies and page URLs. Never load site resources from the installation.
- **Files.** Reuse compatible resources. Copy only missing pieces with the [MIT license and credit](LICENSE). The site must work without the Skill installation. Follow the host build and routing. Check nested pages and deployment paths. Load `theme.css` from the chosen theme under `assets/themes/` before component CSS, then app styles. Use `BevelBay` for new code. Get permission covering affected projects before replacing shared or customized files.
- **State.** Preserve the host's save behavior. Don't add persistence just to show a saved choice. Test same-page updates, reload, reopening and later browser sessions separately as requested. Report write failures and verify saved data at its source. Browsers may restore form values on reload.

## Choose the smallest change

For [new pages and follow-ups](references/changes.md) ([新建与续改](references/changes.zh-CN.md)), identify protected neighbors and later controls. Prefer host sizing rules. Native controls can exceed CSS minimums. Compare actual outer sizes including margins in each target browser, even on fallback. Avoid browser-specific guesses and hard-coded measurements. A class-only request excludes CSS. Never clip content, shrink touch targets or move protected regions to make room.

For a behavior-preserving migration, keep the original expressions, types and evaluation order. Compare branches, rounding and rendered output at each threshold against the original. Get separate approval for corrections.

For wording only, trace the instance through initialization and redraw. Edit the requested translation at its source. Check shared keys and genuine fallbacks. Skip temporary text overwritten before use unless asked to sync it. Deliver the exact text and flag wrapping risks unless a hard constraint conflicts. Leave CSS untouched.

Track logic, theme, layout and wording by step. Before undoing one step, trace dependencies and later reuse across files. Preserve hand edits even on the same line. Stop before writing on conflicting values or unclear ownership. Reverse only that step's edits and unused additions. Check paths, bytes and behavior.

For work another session may continue or undo, include a self-contained [handoff](references/changes.md#hand-off-between-sessions) ([跨会话交接](references/changes.zh-CN.md#跨会话交接)) in your reply. Give sources, protected scope, exact edits per step or an accessible diff, resource ownership, checks and unknowns. No extra project file is needed.

For interactions, [guard held Enter](references/changes.md#one-action-per-keypress) ([长按与回焦](references/changes.zh-CN.md#一次按键只执行一次)) across triggers, dialogs and new focus targets. Check release and the next press. Preserve Tab, arrows, Space and IME input.

## Lists and confirmations in either theme

For [lists and confirmations](references/collections.md) ([列表与操作确认](references/collections.zh-CN.md)), add the theme's `collections.css` once. Use `assets/components/list.js` for `BevelBay.createList`, `confirm.js` for `BevelBay.confirmAction` or both as in the [print queue](assets/examples/print-queue.html). Capture the record ID before opening and recheck it before acting.

Plan [return focus](references/collections.md#combine-selection-and-confirmation) ([回焦](references/collections.zh-CN.md#组合列表与确认框)) by action and outcome. `confirmAction` tries the same `trigger` before resolving either way. If both outcomes share a destination, pass it once. If only cancellation changes, preserve the confirmation path and redirect only a verified cancellation that still owns focus. `fallback` is a backup. Test Cancel, Esc and confirmation from every entry. Trace focus and scrolling in a short window, then try the next key.

For a standalone bookmark manager, choose [Teal98](assets/examples/bookmarks.html) by default or [CobaltXP](assets/examples/bookmarks-xp.html) for an XP look. Check the installed page and its matching CSS. Both use `bookmarks.js`. Each owns its document and state. Don't mount copies in a host.

Before [restyling one tool](references/collections.md#scope-a-restyle) ([单个已有工具换肤](references/collections.zh-CN.md#确定换肤范围)), verify ownership and permission separately for its main area and dialog. Defer while its dialog is open or hand edits conflict. If either region is outside scope, leave their common root untouched. On an isolated, authorized root with styles loaded, replace only the theme class.

## Toolbars in either theme

Ordinary XP buttons have no persistent visual cue for `aria-pressed` alone. Preserve the host's visible indicator or, if authorized, add a local cue beyond color that survives blur, disabling and forced colors. Keep focus distinct. Don't turn a toggle into a toolbar to obtain a pressed style.

Add a [toolbar](references/commands.md) ([工具栏](references/commands.zh-CN.md)) only when one Tab stop and arrow navigation are authorized. Load the theme's `toolbar.css` and `assets/components/toolbar.js` once. Keep existing clicks with `BevelBay.createToolbar(row)` or use `onCommand` as the sole handler.

For [one existing row](references/commands.md#bay-photo-club) ([局部接入](references/commands.zh-CN.md#海湾摄影社)), check instance ownership, parent shortcuts, space and loaded resources. If Tab requirements conflict or imports are duplicated, stop before editing or copying files and explain what needs approval.

For [IME input](references/commands.md#toolbars-and-input-methods) ([工具栏与输入法](references/commands.zh-CN.md#工具栏与输入法)), verify that the loaded `toolbar.js` and host shortcuts both ignore `keydown` when `event.isComposing || event.keyCode === 229`. Update existing scripts only with permission.

For a standalone album with thumbnails, reordering, favorites and per-photo notes, use [Bay Album](references/commands.md#bay-album) ([海湾相册](references/commands.zh-CN.md#海湾相册)). For a toolbar alone, keep the host's data and actions. Use the [Teal98 desktop](assets/examples/index.html) for a slideshow window and [album settings](assets/examples/album-pair.html) for forms.

## Teal98 components

| Task | English | 简体中文 |
| --- | --- | --- |
| Style one button, input, hint, error message or form, or adapt the [settings example](assets/examples/preferences.html) | [Controls](references/controls.md) | [局部换肤](references/controls.zh-CN.md) |
| Browse your own records with a list and reading pane, or add a pane to existing results without new dependencies | [Lists and reading panes](references/reading.md) | [列表与阅读区](references/reading.zh-CN.md) |
| Build a read-only inbox with folders, messages and a reading pane, standalone or in an existing desktop | [Bay Mail](references/inbox.md) | [海湾信箱](references/inbox.zh-CN.md) |
| Build or restyle a standalone tool | [Tool layouts](references/collections.md) | [工具布局](references/collections.zh-CN.md) |
| Browse nested folders or categories and enter one on request | [Folder tree](references/tree.md) | [单选目录树](references/tree.zh-CN.md) |
| Add a menu bar alone or alongside a toolbar | [Menu bars and toolbars](references/commands.md) | [菜单栏与工具栏](references/commands.zh-CN.md) |
| Browse folders, select a file and preview it in a standalone page or desktop window | [File manager example](references/files.md) | [文件管理器示例](references/files.zh-CN.md) |
| Create a desktop or customize the [starter](assets/examples/index.html) | [Desktop](references/desktop.md) | [新建桌面](references/desktop.zh-CN.md) |
| Add or update a window on an existing desktop | [Extend an app](references/extend.md) | [追加应用](references/extend.zh-CN.md) |

Buttons and text fields need only `theme.css`. Match the instance, record and control in the renderer. Merge classes, keep theme classes global in CSS Modules and resolve conflicts only on the target. Preserve shared styles and validation. For a drop-down choice use native `select` with `forms.css`. Title, action row and status layouts add `tools.css`. Styling needs no script.

For expandable hierarchies, add only `tree.css` and `tree.js` to the base theme. With `BevelBay.createTree`, browsing moves `activeId`. Keep the host's current folder, list selection and details intact until the app accepts an activation and calls `tree.setCurrent(id)`.

Bay Mail shows messages beside the list or opens them with a way back in narrow containers. A standalone inbox needs no desktop files. For a window, register `BevelBay.bayMail` once on the existing desktop. Reuse desktop instances and paths in older `RetroUI` projects. File Manager replaces both lists with a preview until you go back. Both demos use in-memory data without disk access. For other tasks, use the user's own records and actions. Omit demo scripts, data and artwork.

## Check the result

- Check [visible width](references/changes.md#check-visible-width) ([可见宽度](references/changes.zh-CN.md#核对可见宽度)) on a narrow screen and in a narrow container on a wide page. Before auto-scroll, compare the requested width, layout viewport, `visualViewport` and actual text and control bounds. Check for overlaps and test which elements receive pointer input. Separate existing issues from new shifts or blocked actions. Ask before extending scope. Limit approved fixes to the agreed region and states so they can be undone separately.
- Compare neighbors and visible states at matching sizes in normal and forced colors. Try long labels and unequal panel heights. Check accessible names, keyboard focus, disabled states and language changes with a window or form open.
- For desktops, reopen an app from another entry, minimize, restore and close it. Confirm a single instance and retained content on reopen.
- For record actions, verify the selected ID and actual outcome with duplicate labels, including after filtering or reordering. A dialog should affect only its own tool.
- Check changed files, loaded resources, other instances and one activation after redraw. Try offline use where applicable. Report how to open the result, what you verified and what remains untested. Label CSS estimates.

Before sending a result or pausing for clarification, recheck the reply language against the user's request, including any findings, limits and questions.
