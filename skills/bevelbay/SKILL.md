---
name: bevelbay
description: "Use BevelBay for Windows 98 or Windows XP style on the web. Answer questions, build retro web apps and tools, or restyle a single control or region. 适用于 Win98 或 Windows XP 风格的复古网页应用和小工具，包括选型咨询、新建、局部换肤和续改。Teal98 and CobaltXP support forms, single-selection lists, confirmations, toolbars, menu bars, trees and desktops. 两款主题均支持表单、单选列表、确认框、工具栏、菜单栏、目录树和桌面。Skip unrelated copy edits, OS support, image generation and other retro styles. 不用于无关改字、系统排障、绘图或其他复古风格。"
---

# BevelBay

## Start with the request

- **Questions or analysis only.** Leave files untouched. Verify paths and state their base (project root unless specified).
- **New app.** Build a working BevelBay page around the user's content and actions. Choose layout, visual details and sample content where unspecified. Default to Teal98 and in-memory state. Skip unrelated demos.
- **Existing project.** Recheck the current renderer and dependencies against any handoff. Preserve hand edits, theme, behavior, persistence and other instances outside scope. If already correct, verify without rewriting.
- **Conflict.** Stop before writing or copying if the kit lacks required files, constraints clash or edits would overwrite manual work. Explain the smallest change needed. Get approval for substitutions, wider scope or replacing shared or customized files.

Honor language requests per output. Otherwise match replies and new pages to the current request, handoffs to the reply. Set `lang` and locale. Preserve existing languages and bilingual switches (`en`, `zh-CN`).

## Choose only what you need

Check only the [component index · 组件索引](references/components.md) rows you need. For details, read the matching section in one language.

Use one independent theme root per region. Never stack or nest roots. Reuse compatible files. Copy missing originals with the [MIT license and credit](LICENSE) into the project. Never load page assets from the installation. Buttons (`.rui-btn`) and text fields (`.rui-field`) need only the theme's `theme.css` under `assets/themes/`. Load component CSS next, app styles last. Load scripts once. Use `BevelBay` in new code.

### Controls and tools

- Teal98 (`.rui98`) · [Controls](references/controls.md) · [局部换肤](references/controls.zh-CN.md) · [Settings](assets/examples/preferences.html)
- [CobaltXP](references/cobaltxp.md) (`.rui-theme-cobaltxp`) · [XP 表单与工具](references/cobaltxp.zh-CN.md) · [XP settings · 相册设置](assets/examples/preferences-xp.html) · [Separate roots](assets/examples/album-pair.html). Check descendant labels and older CSS for missing rules.
- [Tool layouts, lists and confirmations](references/collections.md) · [工具布局、列表与确认](references/collections.zh-CN.md) · [Print queue](assets/examples/print-queue.html). Capture the selected ID and recheck it before acting. Plan [return focus](references/collections.md#combine-selection-and-confirmation) ([回焦](references/collections.zh-CN.md#组合列表与确认框)) for each outcome. `trigger` applies to both.
- Ordinary toggles use `theme.css` and app-managed `aria-pressed`. Keep individual Tab stops. Use [toolbars](references/commands.md) ([工具栏](references/commands.zh-CN.md)) only when one Tab stop and arrow navigation are authorized. [Existing rows](references/commands.md#bay-photo-club) · [局部接入](references/commands.zh-CN.md#海湾摄影社) · [IME](references/commands.md#toolbars-and-input-methods) · [输入法](references/commands.zh-CN.md#工具栏与输入法)
- Standalone bookmarks [Teal98](assets/examples/bookmarks.html) · [CobaltXP](assets/examples/bookmarks-xp.html) or [Bay Album](references/commands.md#bay-album) · [海湾相册](references/commands.zh-CN.md#海湾相册).
- [Menu bars](references/commands.md) · [菜单栏](references/commands.zh-CN.md) and [trees](references/tree.md) · [目录树](references/tree.zh-CN.md) work independently. Bay Journal · 海湾游记 [Teal98](assets/examples/navigation.html) · [CobaltXP](assets/examples/navigation-xp.html).

### Desktops and apps

- [Desktop](references/desktop.md) · [桌面](references/desktop.zh-CN.md) · [Teal98 personal desktop](assets/examples/index.html) · [CobaltXP with Files and Bay Mail](assets/examples/index-xp.html). Pass `iconProvider: BevelBay.xpIcon` for XP. [Register an app](references/extend.md) · [追加应用](references/extend.zh-CN.md) once. Reuse existing desktops and paths, including `RetroUI`.
- [Reading pane](references/reading.md) · [阅读区](references/reading.zh-CN.md) for existing results without new dependencies.
- Standalone apps · 独立应用 · [Bay Mail](references/inbox.md) · [海湾信箱](references/inbox.zh-CN.md) for a read-only inbox, [File Manager](references/files.md) · [文件管理器](references/files.zh-CN.md) with preview. Both themes work without desktop files.

## Protect existing work

[Scoped changes](references/changes.md) · [续改与撤回](references/changes.zh-CN.md)

- **Restyle.** Preserve adjacent layout, semantics, handlers, state and Tab order. Color changes keep the theme. Class-only edits exclude CSS. Verify [dialog ownership](references/collections.md#scope-a-restyle) ([弹窗归属](references/collections.zh-CN.md#确定换肤范围)) and permission separately.
- **Wording.** Trace redraws. Edit only the source text for the requested instance and language. Check shared keys, fallbacks and wrapping.
- **Migration.** Preserve expressions, types and operation order. Compare threshold and rounding results. Corrections need approval.
- **Undo.** Trace later reuse across files. Reverse only that step and its unused additions. Preserve overlapping hand edits. Stop on conflicting values or unclear ownership.

## Verify what changed

Check [visible width](references/changes.md#check-visible-width) ([可见宽度](references/changes.zh-CN.md#核对可见宽度)) on narrow screens and in narrow containers. Compare touch targets, focus and neighboring positions in normal and forced colors. Test [held Enter](references/changes.md#one-action-per-keypress) ([长按回车](references/changes.zh-CN.md#一次按键只执行一次)) across focus changes. Check one action per press, IME input, redraws and offline use.

Report how to open the result, checks and untested cases. For later edits or undo include a [handoff](references/changes.md#hand-off-between-sessions) ([跨会话交接](references/changes.zh-CN.md#跨会话交接)) in the reply with sources, scope, resource ownership and exact changes per step or a usable diff.
