# 给现有结果列表加阅读区

[English](reading.md) · [试用双语搜索页](../assets/examples/mail-search.html)

**阅读区无需新增库、主题或组件文件。** 先重读当前源码，包括用户手改。保留原列表、数据、查询、排序、语言和键盘处理。

## 跟随宿主选择

复用已有的详情渲染函数。没有现成入口时，在宿主更新选中项和刷新结果的位置补调用。首次显示时渲染一次，此后每次变化只更新一次，包括仅正文或语言变化的情况。标题可能重复，行序也会变化。按宿主选中的 ID 从最新结果里查找，把当前记录或 `null` 交给阅读区。

- **原生或自定义列表**。沿用宿主的选择处理。用代码给原生 `select` 赋值不会触发 `change`，也要覆盖这类更新。保留回车、清除和搜索行为。
- **已有 [BevelBay 列表](collections.zh-CN.md)**。复用原实例。重复调用 `createList` 无法追加回调。原有的 `onChange` 只在 ID 改变时触发，可能在 `setItems` 执行期间就被调用，要确保它读得到新记录。若调用 `setItems` 前后 `list.selectedId` 相同，且宿主尚未刷新阅读区，就在调用后补刷新一次。不要从生成的列表行读取正文。

## 显示纯文本

在列表外、结果之后放一个有名称、可滚动的 `article`。渲染函数放在应用内部。沿用宿主的语言设置显示名称、空态文案和记录内容，用署名或编号区分同名项。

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

布局只改目标实例。按容器实际可用宽度排版，放得下就与结果并列，窄时接在结果下方。保留页面滚动、可见的键盘焦点和原控件之间的 Tab 顺序。选中另一条记录时，仅将阅读区滚回顶部。更新时不移动焦点，正文放在实时播报区之外。

## 核对、续改或撤回

选中两个同名项中的第二个，重排、替换同一 ID 的正文、切换语言，再筛到零条。检查标题、署名和正文有无残留。试试连续输入和清除，确认按一次回车只执行一次原操作。在 320 像素容器中检查长词换行。

[续改](changes.zh-CN.md)前重读当前文件。只改一项译文时，仅替换对应的字符串字面量。撤回阅读区时，只移除它专用的标记、布局、文案、代码和监听。保留共用文件、宿主事件处理和后续手改，即使它们与阅读区写在同一文件里。对照文件差异和加载资源，再试一次原来的搜索流程。
