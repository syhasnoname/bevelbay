# CobaltXP 控件与导航

[English](cobaltxp.md) · [相册名称与自动放映](../assets/examples/album-settings.html) · [放映设置](../assets/examples/preferences-xp.html)

明确点名 CobaltXP 或要求 Windows XP 风格时选用本主题。只要求蓝色并不意味着要换主题。没有指定主题时，已有区域保留原样，新建 BevelBay 页面默认用 [Teal98](controls.zh-CN.md)。

核对安装包的 `assets/themes/cobaltxp/` 和页面实际加载的 CSS。旧版同名文件可能缺少下述规则。缺件或缺少所需样式时保留原页，说明缺口，获准后再升级或替代。

**普通按钮。** [theme.css](../assets/themes/cobaltxp/theme.css) 提供凹框 `.rui-well` 和 `button.rui-btn[aria-pressed="true"]` 的持续选中外观。各可用按钮保留独立的 Tab 入口。开关按钮名称保持稳定，应用按状态更新 `aria-pressed`，保留原有反馈。核对失焦、禁用后的选中标记和强制颜色下的焦点。

明确需要并允许[单一 Tab 入口和方向键导航](commands.zh-CN.md)时，在 `.rui-theme-cobaltxp` 内使用具名工具栏。先加载 [theme.css](../assets/themes/cobaltxp/theme.css)，再加载 [toolbar.css](../assets/themes/cobaltxp/toolbar.css)，脚本只需一份 [toolbar.js](../assets/components/toolbar.js)。工具栏的选中样式作用于直接子按钮。旧包可能缺少这份样式表，`tools.css` 无法替代。可离线试用[三键工具栏](../assets/examples/toolbar-xp.html)。

[单层菜单栏](commands.zh-CN.md)和[目录树](tree.zh-CN.md)可分别接入。在 XP 基础样式后，菜单栏用 `menubar.css` 和 `components/menubar.js`，目录树用 `tree.css` 和 `components/tree.js`。旧包可能已有脚本却缺 XP 样式。可试用[海湾游记](../assets/examples/navigation-xp.html)。

需要图标时，加载 [XP 图标脚本](../assets/themes/cobaltxp/icons.js)并调用 `BevelBay.xpIcon('folder', 16)`。每次返回独立的装饰性 SVG，控件本身要有可访问名称。同页加载 [Teal98 图标](../assets/themes/teal98/icons.js)时，按实例指定函数，保留原有的 `BevelBay.icon` 调用。

[文件管理器](../assets/examples/files-xp.html)和[海湾信箱](../assets/examples/inbox-xp.html)都可独立运行。[mountFiles](files.zh-CN.md) 需要传入 `iconProvider: BevelBay.xpIcon`。独立信箱的标题用图标，[mountInbox](inbox.zh-CN.md) 本身无需图标。

[XP 桌面](../assets/examples/index-xp.html)除「关于我」和「夏日相册」外，还注册了这两款应用。按[桌面指南](desktop.zh-CN.md)选取所需部分。使用 XP 的 `desktop.css` 和 `icons.js`，创建时传入 `iconProvider: BevelBay.xpIcon`。确认实际加载的 `components/desktop.js` 支持该选项，并核对入口及引用。旧版 XP 桌面可能只有两个个人应用。

需要[单选列表或确认框](collections.zh-CN.md)时，在基础主题之后加 [collections.css](../assets/themes/cobaltxp/collections.css)。[模拟打印队列](../assets/examples/print-queue.html)组合了两者。要试用搜索和详情，打开[独立 XP 书签管理器](../assets/examples/bookmarks-xp.html)。另行核对[所需文件](collections.zh-CN.md#独立书签管理器)，旧包可能已有列表样式却没有 XP 入口。

离线打开相册名称与自动放映示例，在地址末尾加 `?lang=zh-CN` 可直接用简体中文打开。改个相册名并保存。取消勾选「自动开始放映」，再点「还原」。刚保存的名字还在，复选框恢复勾选。刷新页面后，两项都会恢复初始值。试着清空名称再保存，可以同时看到错误提示和焦点框。

## 给表单加样式

下面假设页面与 `assets` 目录同级。引入一次 [theme.css](../assets/themes/cobaltxp/theme.css)，需要给本例的复选框或下文的原生控件换肤时，再加 [forms.css](../assets/themes/cobaltxp/forms.css)。已有表单保留原来的提交地址、事件、标签和字段名称。

```html
<link rel="stylesheet" href="assets/themes/cobaltxp/theme.css">
<link rel="stylesheet" href="assets/themes/cobaltxp/forms.css">

<form class="rui-theme-cobaltxp rui-panel">
  <label for="album-name">相册名称</label>
  <input class="rui-field" id="album-name" name="album" type="text"
         aria-describedby="album-hint" required>
  <small id="album-hint" class="rui-hint">必填</small>
  <strong id="album-error" class="rui-error" role="alert" hidden>请输入相册名称。</strong>
  <p><label><input type="checkbox" class="rui-check" name="automatic">
    自动开始放映</label></p>
  <button class="rui-btn rui-primary" type="submit">保存</button>
  <button class="rui-btn" type="reset">重置</button>
</form>
```

- 给最小的独立容器加上 `rui-theme-cobaltxp`。根元素可兼用 `rui-panel` 画蓝色边框和暖灰底面，控件放在根内。主题会影响内部所有 `label`。若只改一个按钮却会波及其他标签，改用独立的祖先容器，或先获得拆分区域的授权。
- 在应用或用户指定的主操作 `button.rui-btn` 上加 `rui-primary`，不要按排列顺序猜测。蓝色内沿不改变按钮行为。原生重置会恢复初始值。[示例脚本](../assets/examples/album-settings.js)把最近保存的设置留在内存里，点「还原」时再读回来。
- 校验失败时设置 `aria-invalid="true"`，让 `aria-describedby` 指向已显示的错误。输入有效后清除错误状态，隐藏错误并重新关联提示。禁用和只读沿用原生 `disabled` 与 `readonly`。给控件四周的焦点框留出空间。
- 沿用宿主的语言机制。采用示例的语言助手时才引入 [language.js](../assets/locales/language.js)，译文由应用提供。复制文件时附上[许可证](../LICENSE)。换肤无需主题脚本、插画、Teal98 基础样式或外部请求。

放映设置页用同一份 `forms.css` 为四项原生控件换肤。保留标签和原生键盘操作，无需组件脚本。

- 分组用带 `legend` 的 `fieldset.rui-group`。同一组 `input.rui-radio[type="radio"]` 共用一个 `name`，保留各自的原值。
- 单行单选下拉框用 `select.rui-select`，弹层由浏览器提供。
- 为 `progress.rui-progress` 提供可访问名称并设置 `max`。进度未知时省略 `value`，零表示尚未完成任何工作。

离线试用 [Teal98](../assets/examples/preferences.html) 和 [XP](../assets/examples/preferences-xp.html)。关闭自动放映，用方向键改为倒序播放，再选一张照片。切换语言后，间隔应仍然禁用，选中的照片和进度保持不变。

两页共用 [language.js](../assets/locales/language.js) 和 [preferences.js](../assets/examples/preferences.js) 来切换语言、提供译文和处理示例操作。XP 另用 `tools.css` 排列标题和操作行，用[页面样式](../assets/examples/preferences-xp.css)布局，用[插画脚本](../assets/examples/album-meadow.js)绘制背景。单用表单控件无需这些额外文件。

## 在同一页使用 CobaltXP 和 Teal98

打开[两张相册表单](../assets/examples/album-pair.html)。在个人相册里输入新名字，切换主题，先别保存。清空共享相册的名称并保存，只有共享相册会报错。再切回个人相册原来的主题，看看刚才的草稿。

两个主题分别按需加载，按路径去重，最后加载页面布局样式。不同主题的同名文件各有用途，两组主题的先后顺序可以互换。两个表单各用一个根元素，标签和描述关联的 ID 全页唯一，各自管理数据和反馈。

```html
<form id="personal" class="rui-theme-cobaltxp rui-panel">…</form>
<form id="shared" class="rui98 rui-panel">…</form>
```

一次性换肤如涉及弹窗，先[核对弹窗归属和授权](collections.zh-CN.md#确定换肤范围)。只在源文件中替换目标根的主题类，保留其他类、属性、控件和绑定，不带入示例切换器或额外栏位。不要叠加或嵌套主题根。若已有 `body.rui98` 等祖先导致目标无法隔离，说明需要拆分哪些区域，获得授权后再改外围页面。

需要实时预览时，可参考[示例切换器](../assets/examples/album-pair.js)。它确认两份所需样式都已生效后才切换原根，失败时保留 Teal98 并显示说明。切换主题和语言时核对键盘焦点、输入选区、草稿、勾选和报错状态。[示例布局](../assets/examples/album-pair.css)为两种边框都留了空间。在宽屏、320 像素窄屏和宽屏内的 320 像素容器中[对照周边元素](changes.zh-CN.md#保持周边布局)。

## 添加标题栏、普通操作行或状态栏

按需选用其中任一布局时，在基础样式和可选的表单样式之后加上 [tools.css](../assets/themes/cobaltxp/tools.css)。若也用 `collections.css`，将它放在 `tools.css` 之后。可折行的[普通操作行](collections.zh-CN.md#调整已有工具的布局)用 `.rui-action-row`，保留自然的 Tab 顺序，无需工具栏资源或工具栏角色。

[相册小工具](../assets/examples/album-tool.html)使用 `header.rui-tool-title > h1` 和 `.rui-statusbar > output.rui-status-cell`。用输出元素的 `for` 属性关联字段 ID，随表单操作更新反馈。[示例布局](../assets/examples/album-tool.css)把内边距留给表单正文，让两条栏贴着外框。普通标题和消息无需加载工具样式。
