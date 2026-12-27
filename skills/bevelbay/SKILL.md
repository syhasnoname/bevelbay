---
name: bevelbay
description: "Build or extend BevelBay web UIs. Use Teal98 for Windows 98 desktops, app windows, standalone tools, inboxes, file managers, trees, menus, toolbars, searchable lists, reading panes, confirmations and forms. Use CobaltXP for Windows XP-style forms, single-selection lists, confirmation dialogs, toolbars and optional title and status bars. Both themes include a standalone bookmark manager and Bay Album. Restyle a single control or independent region. 适用于 Win98 网页桌面、独立工具、书签管理器、海湾相册、收件箱、文件管理器、目录树、菜单栏、工具栏、列表与阅读区、XP 风格表单、单选列表、操作确认与工具栏、单控件或独立区域换肤和已有页面续改。Skip unrelated copy edits, OS troubleshooting, image generation and unrelated retro styles."
---

# BevelBay

Reread current files and manual edits on every request. For analysis only, report findings without editing. Check mandatory constraints together before changing files. If they cannot all hold within scope, leave files intact, explain the conflict and offer the smallest relaxation for approval.

For wording only, trace the target instance through initialization and redraw. If a locale table drives the label, check who shares its key and edit only the requested translation there. Skip temporary text replaced before the control is enabled. Include genuine user-facing fallbacks for that locale or explicitly requested copies. Unless wrapping or movement would violate a requirement, deliver the exact text and report any layout risk. Don't rephrase or edit CSS without permission.

## Choose a theme for the target

- Follow an explicit theme request. Otherwise keep the existing region's theme or native styling. New BevelBay pages default to Teal98 (Windows 98). Color and language alone never select a theme.
- For Windows XP styling, see [CobaltXP](references/cobaltxp.md) or [XP 表单与工具](references/cobaltxp.zh-CN.md). Use `.rui-theme-cobaltxp` and `assets/themes/cobaltxp/theme.css` for panels, labels, text fields, hints, errors and buttons. Add that directory's `forms.css` for styled checkboxes and `tools.css` only for a requested tool title or status bar. Desktops and menus are Teal98 only (`.rui98`, `assets/themes/teal98/`).
- Check installed files and coverage first. Explain missing files or unsupported features. Clarify conflicting requirements. Substitute only an explicitly authorized alternative. Keep one root per independent region. Never stack or nest roots.

## Choose the page language

- Follow the explicit page language. Otherwise keep the site's locale handling or follow the request language for a new site. For “帮我做英文主页”, answer in Chinese and build the site in English.
- Examples support English (`en`) and Simplified Chinese (`zh-CN`). Set HTML `lang` and pass the locale explicitly for a single language. Keep an existing language switch and translate new text in both languages on bilingual pages. Preserve user-authored copy and assets.

## Choose the smallest change

Record available space and protected bounds beside and below the target. For restyling, including an authorized fallback, compare native and themed inputs' outer sizes, including browser defaults, padding, borders, margins and minimum sizes. Compare panel edges, wrapping and neighbors before and after in both normal and forced colors at matching widths and states. Without a browser, estimate from CSS and name what remains unverified.

For [new pages and follow-ups](references/changes.md) or [新建与续改页面](references/changes.zh-CN.md), keep layout changes within explicit permission. A class-only request excludes CSS. Preserve focus, disabled states and touch targets. Never clip content or move protected elements to make room. Report conflicts and pre-existing issues separately. Track theme, layout and text by request. Undo just the requested step, preserving manual and later edits even on the same line. Remove only unused resources added solely for that step. Verify paths and bytes. Flag returning issues.

When building or changing interactions, [guard held Enter](references/changes.md#one-action-per-keypress) ([长按与回焦](references/changes.zh-CN.md#一次按键只执行一次)). Cover the trigger, dialog buttons and every destination after close, including a new target. Prevent repeated Enter from clicking a newly focused button. Test holding through focus changes, then releasing and pressing again. Preserve Tab, arrows, Space and IME input.

Reuse local resources. Copy only missing files with the [MIT license and credit](LICENSE). Preserve the host's framework, build, routing and events. Use `BevelBay` for new code.

## Lists and confirmations in either theme

For [lists and confirmations](references/collections.md) or [列表与操作确认](references/collections.zh-CN.md), load the chosen theme's `theme.css` then its own `collections.css` once. Older packages may lack the CobaltXP sheet. Use `assets/components/list.js` for `BevelBay.createList`, `confirm.js` for `BevelBay.confirmAction` or both for the [simulated print queue](assets/examples/print-queue.html). Capture the record ID before opening. Verify the dialog belongs to the target and is in scope. Never move an open dialog.

Plan [return focus](references/collections.md#combine-selection-and-confirmation) ([回焦](references/collections.zh-CN.md#组合列表与确认框)) by action and outcome. `confirmAction` tries the same `trigger` before resolving either way. If both outcomes share a destination, pass it once. If only cancellation changes, preserve the confirmation path and redirect only a verified cancellation that still owns focus. `fallback` is a backup. Test Cancel, Esc and confirmation from every entry. Trace focus and scrolling in a short window, then try the next key.

For a standalone bookmark manager, choose [Teal98](assets/examples/bookmarks.html) by default or [CobaltXP](assets/examples/bookmarks-xp.html) for an XP look. Check the installed page and its matching CSS. Both use `bookmarks.js`. Each owns its document and state. Don't mount copies in a host.

Before [restyling one tool](references/collections.md#scope-a-restyle) ([单个已有工具换肤](references/collections.zh-CN.md#确定换肤范围)), verify ownership and permission separately for its main area and dialog. Defer while its dialog is open. If either is outside scope, leave their common root untouched. Unclear ownership, missing coverage or conflicting hand edits mean no writes. With an isolated, fully authorized root and styles already loaded, replace just its theme class. Keep other instances and shared scripts intact.

## Toolbars in either theme

Keep ordinary buttons individually tabbable for styling alone. Add a [toolbar](references/commands.md) ([工具栏](references/commands.zh-CN.md)) only when one Tab stop and arrow navigation are wanted and authorized. Load the chosen theme's `theme.css` then `toolbar.css`, and `assets/components/toolbar.js` once. Check older XP packages for missing styles. Keep existing clicks with `BevelBay.createToolbar(row)` or use `onCommand` as the sole action handler.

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

For buttons, text inputs, hints and errors, load `theme.css` once. Match the instance, record and control under `.rui98`. Merge classes in the renderer. With CSS Modules, keep theme classes global and use module exports for local markers. Resolve conflicts on the target only. Preserve shared rules, variables, validation, handlers and state. Styling needs no new scripts.

For a tool title, ordinary action row or status bar, load `theme.css` and `tools.css`. Add classes to the existing elements and preserve their Tab order. A layout change needs no new JavaScript. For a drop-down choice in a form, use a native `select` and add `forms.css` for styling.

For a Teal98 menu bar, add `menubar.css` and `menubar.js` to the base theme. Share command IDs and one handler across entry points. Check that each activation runs once.

For expandable hierarchies, add only `tree.css` and `tree.js` to the base theme. With `BevelBay.createTree`, browsing moves `activeId`. Keep the host's current folder, list selection and details intact until the app accepts an activation and calls `tree.setCurrent(id)`.

Bay Mail shows messages beside the list or opens them with a way back in narrow containers. A standalone inbox needs no desktop files. For a window, register `BevelBay.bayMail` once on the existing desktop. Reuse desktop instances and paths in older `RetroUI` projects. File Manager replaces both lists with a preview until you go back. Both demos use in-memory data without disk access. For other tasks, use the user's own records and actions. Omit demo scripts, data and artwork.

## Check the result

- Open the page offline when applicable. Check the requested language, accessible names, keyboard focus and long labels on desktop and at 360 px. For bilingual pages, change languages with a window or form open and verify state survives.
- For desktops, reopen an app from another entry, minimize, restore and close it. Confirm a single instance and retained content on reopen.
- For tool layouts, check long text and keyboard access inside a 320 px container. Verify that a dialog affects only its own tool's title.
- For record actions, give two rows the same title. Filter, reorder, cancel and confirm. Check the selected ID and which record actually changed.
- For local styling, compare changed files, loaded resources, existing themed controls and other instances against the original. Check style, focus, layout and a single activation after a redraw. Report how to open the result, what passed and what remains untested.
