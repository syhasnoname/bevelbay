---
name: bevelbay
description: "Build or extend Windows 98-style web desktops, windows, taskbars, menus and native form controls with BevelBay's Teal98 theme. Use for a Win98 homepage, a new app on an existing desktop or a scoped restyle. 适用于复古网页桌面、追加应用和表单局部换肤。Skip copy-only edits, OS troubleshooting, image generation and unrelated retro styles."
---

# BevelBay

## Choose the page language

- Follow the user's explicit target language. Otherwise keep the existing site's language and locale handling. For a new site, follow the language of the request.
- Keep the conversation language independent. For “帮我做英文主页”, answer in Chinese and build the site in English. For “Build a Chinese desktop”, answer in English and build it in Simplified Chinese.
- Teal98 ships English (`en`) and Simplified Chinese (`zh-CN`). For a single-language page, set its HTML `lang` and pass the locale explicitly. For a bilingual page, keep the starter's language switch and provide both versions of new text. Preserve user-authored copy and assets unless asked to change them.

## Choose the smallest change

Read the guide for the requested task in either language.

| Task | English | 简体中文 |
| --- | --- | --- |
| Create a desktop or customize the [starter](assets/examples/index.html) | [Desktop](references/desktop.md) | [新建桌面](references/desktop.zh-CN.md) |
| Add or update a window on an existing desktop | [Extend an app](references/extend.md) | [追加应用](references/extend.zh-CN.md) |
| Style existing controls or adapt the [settings example](assets/examples/preferences.html) | [Controls](references/controls.md) | [局部换肤](references/controls.zh-CN.md) |

Use `BevelBay` for new code and scope styles to `.rui98`. Preserve the host's framework, routing, events and edited files. Reuse the desktop instance and paths in older `RetroUI` projects. Copy only needed resources into the project, reference them with local paths and include the [MIT license and credit](LICENSE) with copied code or artwork.

## Check the result

- Open the page offline when applicable. Check the requested language, accessible names, keyboard focus and long labels on desktop and at 360 px. For bilingual pages, change languages with a window or form open and verify state survives.
- For desktops, reopen an app from another entry, minimize, restore and close it. Confirm a single instance and retained content on reopen.
- For local styling, test the original action and a neighboring control. Report how to open the result, what passed and what remains untested.
