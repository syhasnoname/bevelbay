# 工具布局、列表与操作确认

[English](collections.md)

把工具放在 `.rui98` 容器内，加载一次 [theme.css](../assets/themes/teal98/theme.css)，再按需选择下表中的文件。独立工具无需桌面资源。

| 需求 | 在基础主题后加载 | 所需脚本 |
| --- | --- | --- |
| 标题、操作行或状态栏 | [tools.css](../assets/themes/teal98/tools.css) | 无 |
| 单选列表 | [collections.css](../assets/themes/teal98/collections.css) | [list.js](../assets/components/list.js) |
| 确认弹窗 | `collections.css` | [confirm.js](../assets/components/confirm.js) |

三项都用时，依次加载 `theme.css`、`tools.css`、`collections.css` 和应用样式，两个组件脚本都放在应用脚本之前。只用列表或确认框时无需 `tools.css`。复制文件时保留[许可](../LICENSE)。普通下拉菜单可直接用[原生 select](controls.zh-CN.md)。

## 调整已有工具的布局

在原有元素上添加类名，保留 ID、标签、事件绑定、路由、数据来源和用户的手动修改。沿用已有列表，保留搜索词、排序和选中项的 ID。只移除新样式已覆盖的重复布局规则。

下面的布局只需 `theme.css` 和 `tools.css`，搜索、刷新和计数仍由应用处理。

```html
<section class="rui98 rui-panel">
  <h1 class="rui-tool-title">消息</h1>
  <div class="rui-action-row" role="search">
    <label for="message-query">查找</label>
    <input class="rui-field" id="message-query" type="search">
  </div>
  <!-- 在这里保留原有结果区。 -->
  <footer class="rui-statusbar">
    <output class="rui-status-cell">共 2 条消息</output>
    <button class="rui-btn" type="button">刷新</button>
  </footer>
</section>
```

- 标题旁有语言按钮时，将 `rui-tool-title` 加到包住 `h1` 和按钮的 `header` 上。打开弹窗时，应用只给发起操作的工具标题设置 `background: var(--rui-title-inactive-bg)`，关闭后恢复。避免用全页选择器判断弹窗状态。
- 搜索区保留 `role="search"`。普通按钮行只需 `rui-action-row`，允许折行并保持自然的 Tab 顺序。不要添加 `role="toolbar"` 或方向键导航。
- 将显示文字的 `span` 或 `output` 直接放在状态栏下，给它加上 `rui-status-cell`。按钮与文字格并列，播报范围限于变化的值。输入框和计数的伸缩、按钮是否等宽、辅助提示是否显示都由应用控制。

在 320 像素宽的容器中试用英文长词和中文长标签，确认文字可换行、Tab 能到达可用控件、带 `hidden` 的元素保持隐藏。检查强制颜色下的焦点和边界、粗指针下至少 44 像素的触摸目标，以及同页另一份工具是否受影响。

## 把列表接入现有数据

给列表留一个有可访问名称的空容器。每条记录使用唯一、非空、稳定的字符串 ID，筛选、编辑、翻译时保留该 ID。标题、网址和位置都可能变化或重复。用第二行文字帮助读者区分同名项。链接和操作按钮放在列表外。嵌入桌面时在窗口的 `mount` 中创建列表，销毁时调用 `list.destroy()`。

```html
<section class="rui98">
  <div id="results" aria-label="消息"></div>
  <p id="details"></p>
</section>
```

```js
const rows = [
  {id: 'm5', label: '排练', description: '一号录音室'},
  {id: 'm8', label: '排练', description: '二号录音室'}
];
const root = document.querySelector('#results');
const details = document.querySelector('#details');
function show(row) {
  details.textContent = row?.description || '';
}
const list = BevelBay.createList(root, {items: rows, emptyText: '未找到结果', onChange: show});
show(rows.find(row => row.id === list.selectedId));
```

- 初始选中项由 `selectedId` 指定，默认选第一条。`list.selectedId` 返回选中的 ID，空列表返回 `null`。`list.select(id)` 忽略未知 ID。Tab 只停留一次，用上下方向键、Home、End 切换。可调用 `list.focus()` 从搜索框进入列表。
- 将筛选结果传给 `list.setItems(rows, preferredId)`。先匹配指定 ID，再保留原 ID。都不存在时沿用原位置，越界取末项。空 ID 或重复 ID 会抛出异常，原列表不变。更新数据时保留原标识。
- `onChange(row)` 仅在选中 ID 改变时触发。选中项变为空时传入 `null`。应用负责首次显示详情，以及同一 ID 内容或语言变更后的刷新。`emptyText` 可以是字符串或返回字符串的函数。

## 确认操作

在容器中放置原生 dialog，给它关联标题和说明，使用 `<form method="dialog">`。确认按钮设置 `value="confirm"`，取消按钮设置 `value="cancel" autofocus`。对应类名为 `rui-confirm`、`rui-confirm-title`、`rui-confirm-body`、`rui-confirm-actions` 和 `rui-btn`。参考[弹窗结构](../assets/examples/bookmarks.html)和[交互示例](../assets/examples/bookmarks.js)。

1. 打开前记住选中 ID。用 `textContent` 显示名称和能区分重名项的细节。
2. 调用 `await BevelBay.confirmAction(dialog, {trigger, fallback})`，传入触发元素，按需提供备用焦点元素 `fallback`。弹窗返回值是 `confirm` 时才得到 true。取消或 Esc 返回 false。只在 `dialog.open` 为真时拦截重复打开，让 `confirmAction` 处理取消后立即重开的请求和前一次确认的结果。等到 `close` 回调才清除的忙碌标记可能会拦住下一次操作。
3. 取消时保留选中项、检索词和数据。若用户已将焦点移到其他控件，就让焦点留在那里。不要在 `await` 后无条件调用 `focus()`。仅当触发元素已无法接收焦点且焦点确实丢失时，才将焦点移到列表或搜索框。
4. 确认后，由应用按打开弹窗时记住的 ID 修改记录，重新筛选。

准备两条同名但 ID 不同的记录，选中第二条，点击应用的删除按钮。在书签示例中，应用还为列表绑定了 Delete 快捷键，列表聚焦时可用。按 Esc 取消，再次打开弹窗并确认，检查只有第二条发生变化。再检查触摸操作和无结果时的行为。
