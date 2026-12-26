# 列表与阅读区

[English](reading.md) · [试用双语搜索页](../assets/examples/mail-search.html)

- **已有结果列表**。只加阅读区无需新增依赖。保留原列表、数据、查询、排序、语言、键盘处理和用户手改。
- **新建 Teal98 页面**。加载一次 `theme.css`，把控件放在 `.rui98` 内。[单选列表](collections.zh-CN.md)加 `collections.css` 和 `list.js`，有可展开的分组时才加[目录树](tree.zh-CN.md)的 `tree.css` 和 `tree.js`。最后加载应用样式和代码。应用提供记录，管理筛选、导航与阅读位置。

## 跟随宿主选择

复用详情渲染函数，或在宿主更新选中项和刷新结果的位置补调用。首次显示时渲染一次，此后每次变化只更新一次，包括仅正文或语言变化的情况。每条记录使用稳定、唯一的非空字符串 ID。按选中 ID 从最新结果里查找，找不到时传入 `null` 清空旧内容，由应用禁用依赖该记录的操作。

- **原生或自定义列表**。沿用宿主的选择处理。用代码给原生 `select` 赋值不会触发 `change`，也要覆盖这类更新。保留回车、清除和搜索行为。
- **BevelBay 列表**。复用原实例。重复调用 `createList` 无法追加回调。原有的 `onChange` 只在 ID 改变时触发，可能在 `setItems` 执行期间就被调用，要确保它读得到新记录。若调用 `setItems` 前后 `list.selectedId` 相同，且宿主尚未刷新阅读区，就在调用后补刷新一次。不要从生成的列表行读取正文。

## 显示纯文本

在列表外、结果之后放一个有名称、可滚动的 `article`。渲染函数放在应用内部。沿用宿主的语言设置显示名称、空态文案和记录内容。在列表和正文中都用署名或编号区分同名项。

```html
<article class="result-reading" aria-label="阅读区" tabindex="0">
  <h2></h2><p></p><div></div>
</article>
```

```js
function renderReading(pane, record, emptyText) {
  pane.querySelector('h2').textContent = record?.title ?? emptyText;
  pane.querySelector('p').textContent = record?.byline ?? '';
  pane.querySelector('div').textContent = record?.body ?? '';
}
```

```css
.result-reading { min-inline-size: 0; max-block-size: 24rem; overflow: auto; overflow-wrap: anywhere; }
.result-reading > div { white-space: pre-wrap; }
```

## 保留阅读位置

按当前容器的宽度排版，放得下就与列表并列，已有页面窄时接在列表下方。保留页面滚动、可见焦点和 Tab 顺序。用方向键切换选中项时，正文随之更新，焦点留在列表。正文放在实时播报区之外。

若窄屏需要一次只显示一个区域，可用按钮或在列表按回车进入阅读，焦点落到返回按钮。隐藏区域不参与 Tab 导航。点返回或按 Esc 时，让列表重新获得焦点并显示选中行。正在读的记录消失时回到列表，保留外部已有焦点。

隐藏正文或重新排版前，记下记录 ID、段落和段内进度。可见后恢复到原段，切换语言时也可按对应段落定位。换记录或正文被替换时从顶部开始。

## 核对、续改或撤回

选中两个同名项中的第二个，重排、替换同一 ID 的正文、切换语言，再筛到零条。检查标题、署名和正文有无残留。试试连续输入和清除，确认按一次回车只执行一次原操作。在 320 像素容器中检查长词换行。

读到长文中段，收窄容器再返回列表，核对段落、选中行和焦点。[续改](changes.zh-CN.md)时只改指定译文，或只撤去阅读区专用的标记、布局、文案、代码和监听。保留共用文件、宿主事件处理和后续手改。对照文件差异和加载资源，再试一次原有控件。
