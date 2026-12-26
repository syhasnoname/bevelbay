---
name: bevelbay
description: "Build or extend Windows 98-style web desktops, standalone tools, read-only inboxes, file manager demos, folder trees, menu bars, toolbars, searchable lists, reading panes, confirmation dialogs and native forms with BevelBay's Teal98 theme. Use for a Win98 app, a new window or a scoped restyle of a single button, input or form. 适用于复古网页桌面、独立工具、只读收件箱、文件管理器示例、目录树、菜单栏、工具栏、列表详情、给已有搜索页加阅读区、操作确认、已有页面增量修改和单个控件或表单换肤。Skip unrelated copy edits, OS troubleshooting, image generation and unrelated retro styles."
---

# BevelBay

Reread the current source on every request, including manual edits since the last change. For wording alone, edit the requested text at its source in the target language. Verify that the diff contains only the requested string replacements. Leave markup, formatting, dependencies and other translations untouched.

## Choose the page language

- Follow the user's explicit target language. Otherwise keep the existing site's language and locale handling. For a new site, follow the language of the request.
- Keep the conversation language independent. For “帮我做英文主页”, answer in Chinese and build the site in English. For “Build a Chinese desktop”, answer in English and build it in Simplified Chinese.
- Teal98 ships English (`en`) and Simplified Chinese (`zh-CN`). For a single-language page, set its HTML `lang` and pass the locale explicitly. For a bilingual page, keep the starter's language switch and provide both versions of new text. Preserve user-authored copy and assets unless asked to change them.

## Choose the smallest change

For local UI changes, first mark which elements beside and below the target must stay put. Record their bounds and the target's available width and height. Check the host and component box models, including minimum sizes, padding, gaps and wrapping. Adjust only that instance. Preserve manual edits, focus, disabled behavior and touch targets. Compare bounds and overflow under the same conditions, widths and states. Without a browser, estimate from the CSS and report what remains untested.

For layout checks, component combinations and selective undo, see [Building and updating a page](references/changes.md) or [新建与续改页面](references/changes.zh-CN.md). Track each request's diff separately so later edits survive a partial undo.

| Task | English | 简体中文 |
| --- | --- | --- |
| Style one button, input, hint, error message or form, or adapt the [settings example](assets/examples/preferences.html) | [Controls](references/controls.md) | [局部换肤](references/controls.zh-CN.md) |
| Browse your own records with a list and reading pane, or add a pane to existing results without new dependencies | [Lists and reading panes](references/reading.md) | [列表与阅读区](references/reading.zh-CN.md) |
| Build a read-only inbox with folders, messages and a reading pane, standalone or in an existing desktop | [Bay Mail](references/inbox.md) | [海湾信箱](references/inbox.zh-CN.md) |
| Build or restyle a standalone tool, add a single-selection list, or confirm an action | [Tool layouts, lists and confirmations](references/collections.md) | [工具布局、列表与操作确认](references/collections.zh-CN.md) |
| Browse nested folders or categories and enter one on request | [Folder tree](references/tree.md) | [单选目录树](references/tree.zh-CN.md) |
| Add a menu bar, a toolbar with arrow-key navigation or both to a new or existing app | [Menu bars and toolbars](references/commands.md) | [菜单栏与工具栏](references/commands.zh-CN.md) |
| Browse folders, select a file and preview it in a standalone page or desktop window | [File manager example](references/files.md) | [文件管理器示例](references/files.zh-CN.md) |
| Create a desktop or customize the [starter](assets/examples/index.html) | [Desktop](references/desktop.md) | [新建桌面](references/desktop.zh-CN.md) |
| Add or update a window on an existing desktop | [Extend an app](references/extend.md) | [追加应用](references/extend.zh-CN.md) |

For buttons, text inputs, hints and errors, reuse or load `theme.css` once. Identify the requested instance, record and control under `.rui98`. Merge classes in the template or renderer. With CSS Modules, keep Teal98 classes global and use module exports for local markers. Resolve conflicts on the target only. Preserve shared rules, custom variables and the app's validation, handlers and state. Use the host's build process. Styling needs no new scripts or dependencies.

For a tool title, ordinary action row or status bar, load `theme.css` and `tools.css`. Add classes to the existing elements and preserve their Tab order. A layout change needs no new JavaScript. For a drop-down choice in a form, use a native `select` and add `forms.css` for styling.

For grouped commands in drop-down menus, add `menubar.css` and `menubar.js` to the base theme. For a toolbar with one Tab stop and arrow-key navigation, add `toolbar.css` and `toolbar.js`. Each works alone. Share command IDs and one handler across entry points. Check that each activation runs once.

To add a new flat single-selection list or confirmation, load `collections.css` after the base theme and optional `tools.css`. Add only the script for the requested behavior (`list.js` for `BevelBay.createList`, `confirm.js` for `BevelBay.confirmAction`). Pick records by stable ID, even when labels repeat. A standalone tool needs no desktop. An app inside a desktop can mount the same components in its window.

For expandable hierarchies, add only `tree.css` and `tree.js` to the base theme. With `BevelBay.createTree`, browsing moves `activeId`. Keep the host's current folder, list selection and details intact until the app accepts an activation and calls `tree.setCurrent(id)`.

Bay Mail shows messages beside the list when space permits. In a narrow container, open a message and return to the list. For a desktop window, register `BevelBay.bayMail` once on the existing desktop. The standalone inbox needs no desktop files. File Manager replaces the folder and file lists with a preview until you go back. Both examples use in-memory data and have no disk access. For other tasks, use the user's own records and actions. Leave out both examples' scripts, data and artwork.

Use `BevelBay` for new code and scope styles to `.rui98`. Preserve the host's framework, routing, events and edited files. Reuse the desktop instance and paths in older `RetroUI` projects. Copy only needed resources into the project, reference them with local paths and include the [MIT license and credit](LICENSE) with copied code or artwork.

## Check the result

- Open the page offline when applicable. Check the requested language, accessible names, keyboard focus and long labels on desktop and at 360 px. For bilingual pages, change languages with a window or form open and verify state survives.
- For desktops, reopen an app from another entry, minimize, restore and close it. Confirm a single instance and retained content on reopen.
- For tool layouts, check long text and keyboard access inside a 320 px container. Verify that a dialog affects only its own tool's title.
- For record actions, give two rows the same title. Filter, reorder, cancel and confirm. Check the selected ID and which record actually changed.
- For local styling, compare changed files, loaded resources, existing themed controls and other instances against the original. Check style, focus, layout and a single activation after a redraw. Report how to open the result, what passed and what remains untested.
