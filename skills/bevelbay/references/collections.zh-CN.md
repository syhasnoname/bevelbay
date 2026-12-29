# 工具布局、列表与操作确认

[English](collections.md)

单用列表、单用确认框或组合两者，均选一个主题根，按顺序加载该主题的两份样式。

| 主题 | 容器 | 样式加载顺序 |
| --- | --- | --- |
| Teal98 | `.rui98` | [theme.css](../assets/themes/teal98/theme.css) → [collections.css](../assets/themes/teal98/collections.css) |
| [CobaltXP](cobaltxp.zh-CN.md) | `.rui-theme-cobaltxp` | [theme.css](../assets/themes/cobaltxp/theme.css) → [collections.css](../assets/themes/cobaltxp/collections.css) |

单选列表用 [list.js](../assets/components/list.js)，原生确认框用 [confirm.js](../assets/components/confirm.js)，组合时两者都用。各加载一次，放在应用脚本之前。下面的代码在标记和所需脚本就绪后执行。应用样式放在最后，复制文件时保留[许可](../LICENSE)。这两个组件都无需 `tools.css`、`forms.css` 或桌面资源。

先核对实际安装文件。旧包即使有两个脚本，也可能缺少 CobaltXP 的 `collections.css`。缺件时保留原页并说明缺口，只有明确获准才能替代。

## 确定换肤范围

写入前，先检查现有宿主。

1. 从按钮和键盘入口追到实际传给 `confirmAction` 的 `dialog`。检查 DOM ID 唯一且引用正确。列表、详情和翻译都要定位到所属实例，保留整页标题和语言。不能按页面顺序、同名文字或跨实例重复的记录 ID 推断归属。
2. 分别核对主区和弹窗的改动权限。一起换肤时，已有的独立主题根应只包含这个工具和紧邻它的专属弹窗。保留相邻顺序，不叠加或嵌套主题根，不改整个宿主页，也不把根类放到弹窗自身。
3. 按完整路径核对已加载的文件。需要标题栏、普通操作行或状态栏时，在 `theme.css` 和 `collections.css` 之间加载同主题的 `tools.css`。保留已有引用、顺序和布局。脚本即使已缓存也不重复加载，不重新绑定事件，不搬入独占页资源或添加切换器。

只获准改主区却会波及同根的同级弹窗时，**先停下，不写文件**，也不复制资源或临时试改。弹窗外置、共用、归属不明，缺少支持，已有实例互相干扰或与手改冲突时也一样。说明所需的最小调整，拆根或改动整页逻辑须先获准。目标弹窗开着时，等用户完成操作后重新核对，不强制关闭或移动。

例如，两套样式已加载，审核队列和专属确认框都获准换肤。只替换源文件中的主题类，保留全部子节点、同页其他工具和手改。

```diff
-<section id="reviews" class="queue rui98 compact">
+<section id="reviews" class="queue rui-theme-cobaltxp compact">
```

选中同名项后切换语言，核对 `aria-activedescendant` 指向选项的 DOM ID，再用选项的 `data-id` 核对记录。检查本实例的详情、确认目标和剩余 ID。在测试副本重复执行宿主初始化，每次操作应只执行一次。在宽屏、320 像素窄屏和宽页内的窄容器中，按相同滚动位置和状态对照宿主及其他工具的文字、草稿、弹窗、焦点、外观及[常规与强制颜色下的位置和尺寸](changes.zh-CN.md#保持周边布局)。[改字或单独撤回](changes.zh-CN.md)时，分开追踪译文和主题类。

## 调整已有工具的布局

在原有元素上添加类名，保留 ID、标签、事件绑定、路由、数据来源和用户的手动修改。沿用已有列表，保留搜索词、排序和选中项的 ID。只移除新样式已覆盖的重复布局规则。

下面的布局只需 `theme.css` 和 [Teal98 的 tools.css](../assets/themes/teal98/tools.css)。改用 [CobaltXP](cobaltxp.zh-CN.md) 时，换成 `.rui-theme-cobaltxp` 和 XP 的两份样式，先核对旧版 [tools.css](../assets/themes/cobaltxp/tools.css) 是否包含 `.rui-action-row`。若还需列表或弹窗，再接着加载 `collections.css`。搜索、刷新和计数由应用处理。单选下拉框用原生 `select.rui-select`，另加同主题的 `forms.css`。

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

- 标题旁有语言按钮时，将 `rui-tool-title` 加到包住 `h1` 和按钮的 `header` 上。在 Teal98 中打开弹窗时，应用只给发起操作的工具标题设置 `background: var(--rui-title-inactive-bg)`，关闭后恢复。避免用全页选择器判断弹窗状态。
- 搜索区保留 `role="search"`。普通按钮行只需 `rui-action-row`，允许折行并保持自然的 Tab 顺序。不要添加 `role="toolbar"` 或方向键导航。
- 将显示文字的 `span` 或 `output` 直接放在状态栏下，给它加上 `rui-status-cell`。按钮与文字格并列，播报范围限于变化的值。输入框和计数的伸缩、按钮是否等宽、辅助提示是否显示都由应用控制。

在 320 像素宽的容器中试用英文长词和中文长标签，确认文字可换行、Tab 能到达可用控件、带 `hidden` 的元素保持隐藏。检查强制颜色下的焦点和边界、粗指针下至少 44 像素的触摸目标，以及同页另一份工具是否受影响。

## 把列表接入现有数据

给列表留一个有可访问名称的空容器。每条记录使用唯一、非空、稳定的字符串 ID，筛选、编辑、翻译时保留该 ID。标题、网址和位置都可能变化或重复。用第二行文字帮助读者区分同名项。链接和操作按钮放在列表外。嵌入[桌面](desktop.zh-CN.md)时在窗口的 `mount` 中创建列表，销毁时调用 `list.destroy()`。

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

这个 CobaltXP 例子只需确认脚本。要把列表或确认示例换成另一主题，替换容器的主题类和两份样式路径即可。

```html
<section class="rui-theme-cobaltxp">
  <label>草稿 <input class="rui-field" id="draft" value="你好"></label>
  <button class="rui-btn" id="clear-draft" type="button" aria-haspopup="dialog">清空</button>
  <dialog class="rui-confirm" id="clear-dialog" aria-labelledby="clear-title" aria-describedby="clear-note">
    <h2 class="rui-confirm-title" id="clear-title">清空草稿？</h2>
    <div class="rui-confirm-body"><span id="clear-note">草稿内容将丢失。</span></div>
    <form class="rui-confirm-actions" method="dialog">
      <button class="rui-btn" value="confirm">清空</button>
      <button class="rui-btn" value="cancel" autofocus>取消</button>
    </form>
  </dialog>
</section>
<script>
  const trigger = document.getElementById('clear-draft');
  const dialog = document.getElementById('clear-dialog');
  trigger.addEventListener('click', async () => {
    if (dialog.open) return;
    if (await BevelBay.confirmAction(dialog, {trigger})) document.getElementById('draft').value = '';
  });
</script>
```

## 组合列表与确认框

1. 逐个动作列出取消与确认后的落点。同一控件上的不同快捷键也可能要求不同去向。记住选中 ID，用 `textContent` 显示能区分同名项的细节，检查弹窗打开后取消按钮先获焦。
2. **两种结果去向相同**。例如都回列表时，用 `await BevelBay.confirmAction(dialog, {trigger: listElement, fallback: searchField})`。传入创建列表时交给 `createList` 的 DOM 容器。省略 `trigger` 时默认用打开前持有焦点的元素，它可能与点击的按钮不同。只有在尝试回焦且首选元素无法获焦时，才会尝试可选的 `fallback`。
3. **确认回原入口，取消另有去处**。保留原入口作为 `trigger`。两种结果返回前，组件都会尝试按同一规则回焦。若确认也绕经取消落点，即使随后回到原入口，页面也可能已滚动。

后一种情况可在应用中为每个弹窗设置一次以下逻辑。取消回列表时调用 `await decide(opener, listElement, searchField)`，两种结果都回原入口时用 `await decide(opener)`。这里沿用上例的取消按钮值 `cancel` 和 Esc 的空返回值。

```js
const doc = dialog.ownerDocument;
let lastClose;
dialog.addEventListener('close', () => {
  lastClose = {focus: doc.activeElement, value: dialog.returnValue};
}, true);

async function decide(opener, cancelTo = opener, fallback) {
  if (dialog.open) return false;
  const before = doc.activeElement, previous = lastClose;
  const ok = await BevelBay.confirmAction(dialog, {trigger: opener, fallback});
  if (ok || dialog.open || lastClose === previous ||
      !['cancel', ''].includes(lastClose.value)) return ok;
  const atClose = lastClose.focus;
  if (cancelTo !== opener && cancelTo?.isConnected && doc.activeElement === opener &&
      (atClose === before || atClose === doc.body || dialog.contains(atClose))) {
    cancelTo.focus();
  }
  return false;
}
```

原生弹窗可能在异步 `close` 事件前已还原焦点。对照打开前、`close` 时和 `await` 后的焦点。用户按 Tab 或点击移到别处时不要抢回。用户主动回到打开前的控件时，可能与浏览器自动还原难以区分。快速重试也可能未开窗就返回 false，因此要核对有无新的关闭事件、关闭值及是否已重开。避免用忙碌标记阻断立即重试。

只有 `confirm` 返回 true。按记住的 ID 更新记录并刷新，处理列表已空的情况。其他情况保留检索词、选中项和数据。逐个入口试取消、Esc、确认和立即重开。在短窗中跟踪 `focusin`、滚动位置和输入选区，直到下一次按键。要求回列表时核对 `document.activeElement === listElement`、`aria-activedescendant` 和 `list.selectedId`，再直接按方向键，不要先点击。

新增交互时，沿焦点路径[防止长按回车误触](changes.zh-CN.md#一次按键只执行一次)。仅检查 `dialog.open` 挡不住重复回车触发「取消」或确认后新获焦的按钮。

离线打开 [CobaltXP 打印队列](../assets/examples/print-queue.html)。它只模拟任务，不会实际打印。示例另用 [language.js](../assets/locales/language.js) 切换语言。选中任务 102，切换语言，在移除确认框中核对任务号。按 Esc 取消，重新打开并确认，同名的任务 101 应保留。焦点回到列表，移除最后一项后回到「恢复示例」。刷新页面可复原。

[打印队列](../assets/examples/print-queue.js)和书签管理器的 Delete 快捷键都由应用绑定，列表本身不提供删除快捷键。

## 独立书签管理器

任选一页离线打开。可用 `?lang=en` 或 `?lang=zh-CN` 指定初始语言。

| 页面 | `assets/themes/` 下的主题目录 | 页面样式 |
| --- | --- | --- |
| [Teal98](../assets/examples/bookmarks.html)（默认） | `teal98/` | [bookmarks.css](../assets/examples/bookmarks.css) |
| [CobaltXP](../assets/examples/bookmarks-xp.html) | `cobaltxp/` | [bookmarks-xp.css](../assets/examples/bookmarks-xp.css) |

只加载所选主题的 `theme.css`、`tools.css` 和 `collections.css`，最后加对应页面样式。两页都先加载 [Teal98 图标](../assets/themes/teal98/icons.js)、[language.js](../assets/locales/language.js)、`list.js` 和 `confirm.js`，再加载 [bookmarks.js](../assets/examples/bookmarks.js)。数据、翻译和操作逻辑只维护这一份。使用旧包时，改动前先核对入口、样式和脚本是否配套。

两页各自管理页签标题、语言和内存中的记录。在独占页面里，保持原生 `dialog` 紧跟 `main`，共用带主题类的 `body`。示例没有运行中切换主题或多实例挂载的接口。接入已有页面时按上文核对授权范围。

1. 两种语言下都能搜 `fonts` 或「字体」。选中第二项（`han`）后切换语言，搜索词、选中 ID 和两条结果应保留。核对详情和确认框中的网址都以 `/han` 结尾。即使名称或网址重复，删除也要按 ID 执行。
2. 在列表按 Delete 或点删除按钮，「取消」先获焦。按 Esc 或取消后回到触发控件。重新打开并确认，应只剩 `latin` 匹配，焦点回列表。若用户已主动移焦，不再抢回。切换语言后已删记录不能重现。
3. 删除最后一条匹配项，焦点回到搜索框。清空查询应看到三条记录。无匹配和空库的提示应不同，两种状态都不能删除。还原示例后选中第一条，焦点回列表。
