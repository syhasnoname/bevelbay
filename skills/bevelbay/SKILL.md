---
name: bevelbay
description: "Build Windows 98-style web desktops, standalone tools, searchable lists, confirmation dialogs and native forms with BevelBay's Teal98 theme. Use for a Win98 app, a new window or a scoped restyle of a single button, input or form. 适用于复古网页桌面、独立工具、列表详情、操作确认、追加应用和单个控件或表单换肤。Skip copy-only edits, OS troubleshooting, image generation and unrelated retro styles."
---

# BevelBay

For a copy-only request, including a follow-up, edit the text in its existing source. Verify that only the requested strings changed. Leave markup, styling, dependencies and other translations alone.

## Choose the page language

- Follow the user's explicit target language. Otherwise keep the existing site's language and locale handling. For a new site, follow the language of the request.
- Keep the conversation language independent. For “帮我做英文主页”, answer in Chinese and build the site in English. For “Build a Chinese desktop”, answer in English and build it in Simplified Chinese.
- Teal98 ships English (`en`) and Simplified Chinese (`zh-CN`). For a single-language page, set its HTML `lang` and pass the locale explicitly. For a bilingual page, keep the starter's language switch and provide both versions of new text. Preserve user-authored copy and assets unless asked to change them.

## Choose the smallest change

Choose by what the user wants changed, even inside an existing tool or desktop. Read the relevant guide in either language.

| Task | English | 简体中文 |
| --- | --- | --- |
| Style one button, input, hint, error message or form, or adapt the [settings example](assets/examples/preferences.html) | [Controls](references/controls.md) | [局部换肤](references/controls.zh-CN.md) |
| Build or restyle a standalone tool, add a list with details, or confirm an action | [Tool layouts, lists and confirmations](references/collections.md) | [工具布局、列表与操作确认](references/collections.zh-CN.md) |
| Create a desktop or customize the [starter](assets/examples/index.html) | [Desktop](references/desktop.md) | [新建桌面](references/desktop.zh-CN.md) |
| Add or update a window on an existing desktop | [Extend an app](references/extend.md) | [追加应用](references/extend.zh-CN.md) |

For buttons, text inputs, hints and errors, reuse or load `theme.css` once. Identify the requested instance, record and control under `.rui98`. Merge classes in the template or renderer. With CSS Modules, keep Teal98 classes global and use module exports for local markers. Resolve conflicts on the target only. Preserve shared rules, custom variables and the app's validation, handlers and state. Use the host's build process. Styling needs no new scripts or dependencies.

For a tool title, action row or status bar, load `theme.css` and `tools.css`. A layout change needs no new JavaScript. Add classes to the existing elements and preserve the controls' Tab order.

For a single-selection list or confirmation, load `collections.css` after the base theme and optional `tools.css`. Add only the script for the requested behavior (`list.js` for `BevelBay.createList`, `confirm.js` for `BevelBay.confirmAction`). Pick records by stable ID, even when labels repeat. A standalone tool needs no desktop. An app inside a desktop can mount the same components in its window.

Use `BevelBay` for new code and scope styles to `.rui98`. Preserve the host's framework, routing, events and edited files. Reuse the desktop instance and paths in older `RetroUI` projects. Copy only needed resources into the project, reference them with local paths and include the [MIT license and credit](LICENSE) with copied code or artwork.

## Check the result

- Open the page offline when applicable. Check the requested language, accessible names, keyboard focus and long labels on desktop and at 360 px. For bilingual pages, change languages with a window or form open and verify state survives.
- For desktops, reopen an app from another entry, minimize, restore and close it. Confirm a single instance and retained content on reopen.
- For tool layouts, check long text and keyboard access inside a 320 px container. Verify that a dialog affects only its own tool's title.
- For record actions, give two rows the same title. Filter, reorder, cancel and confirm. Check the selected ID and which record actually changed.
- For local styling, compare changed files, loaded resources, existing themed controls and other instances against the original. Check style, focus, layout and a single activation after a redraw. Report how to open the result, what passed and what remains untested.
