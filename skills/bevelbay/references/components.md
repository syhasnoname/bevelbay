# Choose components · 选择组件

**Start with the requested behavior.** For a style change, keep existing controls, Tab stops, click handlers and state. A row of buttons can stay a row. Use a toolbar only for an authorized single Tab stop with arrow navigation. If files, scope or space conflict, explain the gap before editing.

**先看要改的行为。** 只换样式就保留原控件、Tab 顺序、点击事件和状态。一排按钮可以各自聚焦。只有明确需要单一 Tab 入口和方向键导航才接入工具栏。缺件、越界或空间不足时先说明冲突。

## Minimum files · 最少文件

Choose one independent ancestor per region. Keep the current theme unless asked to switch. Default new pages to Teal98. Never stack or nest roots. This table is relative to the Skill's `assets/`. When giving paths, use the requested base or the project root and include the actual path to these assets. Check loaded copies first. Copy only missing files with the [MIT license](../LICENSE). Ask before substituting or upgrading shared code.

每个区域只用一个独立祖先。沿用已有主题，新建页默认 Teal98。主题根不叠加、不嵌套。表内路径相对 Skill 的 `assets/`。回答路径问题时，按指定起点给出实际路径，未指定时从项目根起算。先核对页面已加载的副本，只补缺件，保留[许可与署名](../LICENSE)。替代方案或升级共享脚本须先获授权。

- **Teal98** · `.rui98` · [themes/teal98/theme.css](../assets/themes/teal98/theme.css)
- **CobaltXP** · `.rui-theme-cobaltxp` · [themes/cobaltxp/theme.css](../assets/themes/cobaltxp/theme.css)

Load the chosen base once, then the CSS in its column, then app CSS. **Base** means the base alone. **—** means no matching theme support. Bare CSS filenames and `icons.js` use that theme's directory. Load each required classic script once before calling `BevelBay` on ready markup. **0** means no component JS. Examples include their own optional code.

先加载所选主题的基础样式，再加本列所列样式，应用样式最后。**Base** 只需基础样式，**—** 表示该主题未提供。不带目录的 CSS 文件和 `icons.js` 均取自所选主题目录。普通脚本按列内顺序各加载一次，标记就绪后调用 `BevelBay`。**0** 表示无需组件脚本。示例另含自身业务代码。

| Example · 示例 | Teal98 | CobaltXP | JS | Class or API · 类或入口 | Use and limits · 用法与限制 |
| --- | --- | --- | --- | --- | --- |
| [Panel, button · 面板、按钮](../assets/examples/states.html) | Base | Base | 0 | `.rui-panel` `.rui-btn` | Keep button type. Use aria-pressed for toggles · 保留按钮类型，开关用 aria-pressed |
| [Text, feedback · 文本、反馈](../assets/examples/states.html) | Base | Base | 0 | `.rui-field` `.rui-hint` `.rui-error` | App sets aria-invalid and descriptions · 应用负责校验与关联提示 |
| [Inset · 凹框](../assets/examples/bookmarks.html) | Base | Base | 0 | `.rui-well` | Layout only · 仅布局 |
| [Primary button · 主按钮](../assets/examples/album-settings.html) | — | Base | 0 | `.rui-primary` | Add to button.rui-btn · 叠加在原按钮上 |
| [Checkbox · 复选框](../assets/examples/album-settings.html) | `forms.css` | `forms.css` | 0 | `.rui-check` | input type=checkbox, Space · 空格切换 |
| [Radio group · 单选组](../assets/examples/preferences.html) | `forms.css` | `forms.css` | 0 | `.rui-radio` | Named radio inputs · 同名单选，原生方向键 |
| [Dropdown · 下拉](../assets/examples/preferences.html) | `forms.css` | `forms.css` | 0 | `.rui-select` | Native single select, one line · 单行单选 |
| [Group, progress · 分组、进度](../assets/examples/preferences.html) | `forms.css` | `forms.css` | 0 | `.rui-group` `.rui-progress` | fieldset + legend, progress · 原生分组与进度 |
| [Tool title, status · 工具标题、状态](../assets/examples/album-tool.html) | `tools.css` | `tools.css` | 0 | `.rui-tool-title` `.rui-statusbar` `.rui-status-cell` | Optional title or status · 标题或状态可单用 |
| [Action row · 普通操作行](../assets/examples/bookmarks.html) | `tools.css` | `tools.css` | 0 | `.rui-action-row` | Each button keeps Tab · 各按钮独立聚焦 |
| [Single selection · 单选列表](../assets/examples/mail-search.html) | `collections.css` | `collections.css` | `components/list.js` | `createList` | ↑ ↓ Home End select · 移动即选中 |
| [Confirmation · 操作确认](../assets/examples/print-queue.html) | `collections.css` | `collections.css` | `components/confirm.js` | `.rui-confirm` `confirmAction` | Native dialog, Cancel first · 默认聚焦取消 |
| [Toolbar · 工具栏](../assets/examples/toolbar-xp.html) | `toolbar.css` | `toolbar.css` | `components/toolbar.js` | `.rui-toolbar` `createToolbar` | One Tab stop, ← → Home End move focus · 单一入口，导航只移焦 |
| [Menu bar · 菜单栏](../assets/examples/commands.html) | `menubar.css` | `menubar.css` | `components/menubar.js` | `.rui-menubar` `createMenuBar` | One level, Esc closes · 单层，Esc 收起 |
| [Tree · 目录树](../assets/examples/folders.html) | `tree.css` | `tree.css` | `components/tree.js` | `createTree` | Browse with arrows, Enter activates · 方向键浏览，回车请求打开 |
| [Desktop windows · 桌面窗口](../assets/examples/index.html) | `components/desktop.css` | `desktop.css` | `icons.js` `components/desktop.js` | `createDesktop` | Sized root, register apps · 指定根尺寸，注册应用 |

**Ordinary toggles.** Both base themes style `button.rui-btn[aria-pressed="true"]`. Keep the name stable and each enabled button tabbable. The app updates the state. A primary accent indicates importance. Compare [Teal98](../assets/examples/preferences.html) and [CobaltXP](../assets/examples/preferences-xp.html) settings. Older XP files can share the same names but lack the rules. Check the loaded CSS before editing.

**普通开关。** 两款基础主题都为 `button.rui-btn[aria-pressed="true"]` 提供持续选中外观。按钮名称保持稳定，各可用按钮独立聚焦，应用更新状态。主按钮色只表示重要程度。对照 [Teal98](../assets/examples/preferences.html) 和 [CobaltXP](../assets/examples/preferences-xp.html) 相册设置。旧版 XP 样式表可能同名却缺少所需规则，动手前核对实际加载的 CSS。

[Teal98 controls](controls.md) · [基础控件](controls.zh-CN.md) · [CobaltXP](cobaltxp.md) · [XP 控件](cobaltxp.zh-CN.md) · [Separate roots / 双区域](../assets/examples/album-pair.html)

## Mount and leave · 接入与退出

Keep host data, translations, navigation and manual edits. Name each composite control. Reuse its instance on the same node. On unmount cancel pending work, detach your handlers and call `destroy()` on list, toolbar, menu, tree and desktop instances you created. Already executed scripts stay loaded. Remove only unshared additions you own.

宿主管理数据、翻译、导航和手改。为复合控件提供可访问名称，同节点复用实例。卸载时取消待办、解绑自己的监听，对自己创建的列表、工具栏、菜单、树或桌面实例调用 `destroy()`。已执行的脚本仍生效。只撤回本次独占增量。

- **List** · `createList(root, {items, selectedId, onChange})` owns its children. Use unique nonempty string IDs, `setItems` and `select`. Only ID changes notify. Render initial and same-ID detail updates yourself. **列表** 独占子节点，使用唯一非空字符串 ID。仅 ID 变化才触发回调，初次与同 ID 更新由宿主刷新详情。
- **Dialog** · `await confirmAction(dialog, {trigger, fallback})` returns true for confirm. Check permission for the dialog separately. Capture the ID and recheck it on acceptance. Wait for close, including Esc or Cancel. No destroy handle. **确认框** 单独核对弹窗归属。记录目标 ID，明确确认后复核再执行。等待关闭完成，无需 destroy。[Markup](collections.md) · [结构](collections.zh-CN.md)
- **Commands** · Use direct `button[data-command]` children in the toolbar or popup. Enter and Space use native clicks. Use existing click handlers or `onCommand` once. Call `refresh()` when availability changes. **命令** 工具栏或弹出菜单直接包含命令按钮。回车和空格走原生点击。沿用原事件或用回调，避免重复执行。可用性改变后同步刷新。[Markup](commands.md) · [结构](commands.zh-CN.md) · [Teal98](../assets/examples/toolbar.html) · [CobaltXP](../assets/examples/toolbar-xp.html)
- **Tree** · `createTree(root, {nodes, currentId, onActivate})` separates `activeId` from `currentId`. Commit accepted navigation with `setCurrent`. **目录树** 浏览光标与当前目录分开，宿主接受后提交。[Tree](tree.md) · [目录树](tree.zh-CN.md)
- **Desktop** · For [XP](../assets/examples/index-xp.html), use `createDesktop(root, {locale, iconProvider: BevelBay.xpIcon})`. Teal98 defaults to `BevelBay.icon`. Apps use the instance’s `desk.icon`. Use `register`, then `open`. Closing preserves apps. Add `locales/language.js` before enabling `languageButton`. **桌面** XP 须显式传入 `BevelBay.xpIcon`，Teal98 默认用 `BevelBay.icon`。应用按实例调用 `desk.icon`。先注册再打开。关闭窗口保留应用，启用语言按钮另需语言脚本。[Desktop](desktop.md) · [桌面](desktop.zh-CN.md)

## Compose only what you need · 只组合所需部分

- **Reading pane** · Existing results need **zero new dependencies**. Put a named, scrollable article beside the results. Reuse the selection handler, search and Enter behavior. **阅读区** 只给现有结果加正文无需新资源。列表外放具名可滚动文章，复用查询、选中和回车逻辑。[Reading](reading.md) · [阅读区](reading.zh-CN.md)
- **Optional helpers** · `locales/language.js` exposes `pageLocale`, `languageLabel` and page-wide `bindLanguage` (no disposer). **可选助手** 优先沿用宿主翻译。页面语言绑定会修改整页语言且没有解绑接口。
- **Navigation** · Try a menu bar, toolbar and tree with icons in [Teal98](../assets/examples/navigation.html) or [CobaltXP](../assets/examples/navigation-xp.html). Each control alone needs just the theme base, its own stylesheet and its component script. **导航** 示例另配图标。三者可单用，各取主题基础样式、对应样式和共享组件脚本，无需图标或桌面。
- **Icons** · Load [themes/teal98/icons.js](../assets/themes/teal98/icons.js) for `BevelBay.icon(name, size)` or [themes/cobaltxp/icons.js](../assets/themes/cobaltxp/icons.js) for `BevelBay.xpIcon(name, size)`. Choose per instance, regardless of load order. **图标** 按实例显式选择函数，加载顺序不切换主题。
- **Example apps** · Bookmarks combine tools, list and confirm with Teal98 icons in both [Teal98](../assets/examples/bookmarks.html) and [CobaltXP](../assets/examples/bookmarks-xp.html). Load tools before collections. Bay Album adds artwork and notes to a toolbar in [Teal98](../assets/examples/bay-album.html) and [CobaltXP](../assets/examples/bay-album-xp.html). **业务示例** 书签两版都用 Teal98 图标和列表、确认，工具布局样式在集合样式之前。海湾相册的图片、收藏与手记由示例提供。
- **[File Manager](files.md) · [文件管理器](files.zh-CN.md)** · [Teal98](../assets/examples/files.html) · [CobaltXP](../assets/examples/files-xp.html). Tree, list, menu bar, toolbar, icons and preview. Pass `iconProvider: BevelBay.xpIcon` to `mountFiles` for XP. The desktop adapter uses `desk.icon`. 示例组合树、列表、菜单栏、工具栏、图标和预览。XP 独立挂载须指定图标函数，桌面注册对象 `fileManager` 沿用 `desk.icon`。
- **[Bay Mail](inbox.md) · [海湾信箱](inbox.zh-CN.md)** · [Teal98](../assets/examples/inbox.html) · [CobaltXP](../assets/examples/inbox-xp.html). Tree and list. Only the XP page title needs `xpIcon`. Custom `mountInbox` needs no icon script. 用树和列表。只有 XP 独立页标题用 `xpIcon`，自行挂载信箱无需图标。
- **App dependencies · 应用依赖** · Both apps add tool layout, app styles, data and a controller. Neither needs desktop files to run alone. 两者均可独立运行，另需工具布局、应用样式、数据和控制器。[XP desktop](../assets/examples/index-xp.html) registers both alongside About Me and Summer Album. XP 桌面已注册两者，无需重复注册。

Example data, application scripts and source-only test fixtures are optional for individual components. Check the first visible frame at the requested width, keyboard and touch, forced colors and unchanged neighbors. **单用组件无需示例数据、业务脚本或源码测试夹具。** 按需求核对首屏实际可见宽度、键盘、触摸、强制颜色及邻区。 [Follow-up edits](changes.md) · [续改与撤回](changes.zh-CN.md)
