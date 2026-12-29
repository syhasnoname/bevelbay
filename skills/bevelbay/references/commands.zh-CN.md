# 菜单栏与工具栏

[English](commands.md)

## 按操作方式选件

只改外观时，保留普通按钮逐个 Tab 的顺序。只有明确需要并允许改为单一 Tab 入口和方向键导航时，才接入工具栏。若两种键盘要求冲突，先确认取舍，不改文件。复制文件时保留 [MIT 许可和署名](../LICENSE)。

| 交互 | 所需文件 |
| --- | --- |
| 普通按钮组 | 沿用宿主布局。两款主题都可按需加 `tools.css` 用 [`rui-action-row`](collections.zh-CN.md) 排列按钮 |
| 下拉选择一个值 | 原生单行 `select.rui-select`，用 [Teal98](controls.zh-CN.md) 或 [CobaltXP](cobaltxp.zh-CN.md) 的 `forms.css` |
| 单层菜单栏 | 从 [Teal98](../assets/themes/teal98/menubar.css) 或 [CobaltXP](../assets/themes/cobaltxp/menubar.css) 依次加载 `theme.css`、`menubar.css`，另加 [menubar.js](../assets/components/menubar.js) |
| [Teal98 工具栏](../assets/examples/toolbar.html)，祖先 `.rui98` | [theme.css](../assets/themes/teal98/theme.css) → [toolbar.css](../assets/themes/teal98/toolbar.css) 和 [toolbar.js](../assets/components/toolbar.js) |
| [CobaltXP 工具栏](../assets/examples/toolbar-xp.html)，祖先 `.rui-theme-cobaltxp` | [theme.css](../assets/themes/cobaltxp/theme.css) → [toolbar.css](../assets/themes/cobaltxp/toolbar.css) 和同一份 `toolbar.js` |

按完整路径复用已有资源。组件样式放在同主题基础样式之后、应用样式之前。脚本整页只加载一次，标记和脚本就绪后挂载。旧包若缺所需 XP 样式规则，保留原页并说明缺口，不混用另一主题的样式。两栏都能单用，无需桌面、图标、树或列表。

**海湾游记**把两栏与[目录树](tree.zh-CN.md)组合在一起。离线打开 [Teal98](../assets/examples/navigation.html) 或 [CobaltXP](../assets/examples/navigation-xp.html)。用方向键浏览，按回车打开一站，在工具栏收藏。切换语言后，从收藏夹菜单取消收藏。两个入口共用同一个命令 ID。

两页共用[布局](../assets/examples/navigation.css)和[应用逻辑](../assets/examples/navigation.js)。示例另用 `tools.css`、同主题图标、[语言助手](../assets/locales/language.js)和[场景脚本](../assets/examples/scenes.js)，单用导航控件无需这些文件。

## 独立工具栏

将以下页面保存到 `assets/` 副本中。改用 Teal98 时，只换两处样式目录和 `main` 的主题类。

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>卡片</title>
<link rel="stylesheet" href="themes/cobaltxp/theme.css">
<link rel="stylesheet" href="themes/cobaltxp/toolbar.css">
<main class="rui-theme-cobaltxp">
  <div class="rui-toolbar" id="cards" aria-label="卡片操作">
    <button type="button" class="rui-btn" data-command="prev">上一张</button>
    <button type="button" class="rui-btn" data-command="next">下一张</button>
    <button type="button" class="rui-btn" data-command="favorite" aria-pressed="false">收藏</button>
  </div>
  <output id="current"></output>
</main>
<script src="components/toolbar.js"></script>
<script>
const row = document.getElementById('cards');
const [prev, next, favorite] = row.children;
const cards = ['A', 'B', 'C'];
const saved = new Set();
let index = 1;
const bar = BevelBay.createToolbar(row, {
  onCommand(id) {
    const card = cards[index];
    if (id === 'prev' && index > 0) index--;
    if (id === 'next' && index < cards.length - 1) index++;
    if (id === 'favorite') {
      if (saved.has(card)) saved.delete(card);
      else saved.add(card);
    }
    render();
  }
});
function render() {
  document.getElementById('current').textContent = cards[index];
  prev.disabled = index === 0;
  next.disabled = index === cards.length - 1;
  favorite.setAttribute('aria-pressed', String(saved.has(cards[index])));
  bar.refresh();
}
render();
</script>
</html>
```

在 B 上按「收藏」，前进到 C 再返回。B 仍应处于收藏状态。应用按记录 ID 保存状态，开关名称保持不变，用 `aria-pressed` 表示是否收藏。上表的两个照片示例共用 `toolbar-demo.css` 和 `toolbar-demo.js`，另用 [scenes.js](../assets/examples/scenes.js) 和 [language.js](../assets/locales/language.js) 绘图和切换语言。工具栏本身无需这两个文件。

## 海湾相册

需要缩略图、重排和手记时，离线打开 [Teal98](../assets/examples/bay-album.html) 或 [CobaltXP](../assets/examples/bay-album-xp.html)。网址末尾加 `?lang=en` 或 `?lang=zh-CN` 可指定初始语言。两页各自保存当前状态，刷新后重置。只需三个命令时用上面的工具栏。要在窗口里放映照片，打开 [Teal98](../assets/examples/index.html) 或 [XP 桌面](../assets/examples/index-xp.html)。修改相册设置，见[两张表单](../assets/examples/album-pair.html)。

复制一个入口并保留相对路径。依次加载同主题的 `theme.css`、`tools.css`、`toolbar.css` 和 [bay-album.css](../assets/examples/bay-album.css)。两页都在 [language.js](../assets/locales/language.js)、[toolbar.js](../assets/components/toolbar.js)、[scenes.js](../assets/examples/scenes.js) 之后加载 [bay-album.js](../assets/examples/bay-album.js)。旧包先核对相册文件是否齐全。

- **状态**。应用按照片 ID 管理当前选择、收藏和手记。在 `input` 时保存手记，保留空格和换行。收藏 P-02，写下手记，再前移一位。两者都应随 P-02 移到首位。P-01 和 P-02 都叫 `Bay.bmp`，但 P-01 仍应未收藏、无手记。用两份内容相同的手记试撤销，核对切到另一 ID 后不会串写，切语言、重选同一张照片或重排后仍能撤销本图的编辑。
- **按键**。翻图快捷键只绑定到查看区本身。左右键在查看区翻图，在工具栏里只移动命令焦点。手记保留原生编辑键和输入法操作。缩略图和移动按钮仍按普通 Tab 顺序访问。若当前获焦的移动按钮变为禁用，焦点转到另一个可用的移动按钮。
- **语言**。原地更新文案，不替换控件，也不写回相同的手记。用鼠标点击语言按钮，核对原命令焦点或手记反向选区及滚动位置仍保留，再试下一次按键。用 Tab 到达语言按钮后按回车，焦点应留在该按钮。触摸沿用原生行为，用户移焦后不抢回。

## 两个入口共用命令

这个 Teal98 页面同样放在 `assets/` 副本中。改用 XP 时，把各样式路径的目录换成 `themes/cobaltxp/`，将 `main` 的 `rui98` 换为 `rui-theme-cobaltxp`。只用其中一栏时，删去另一栏的样式引用、整个外层 `div` 和带 `src` 的脚本标签。三种接法共用同一段应用代码。

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>阅读器</title>
<link rel="stylesheet" href="themes/teal98/theme.css">
<link rel="stylesheet" href="themes/teal98/menubar.css">
<link rel="stylesheet" href="themes/teal98/toolbar.css">
<main class="rui98 rui-panel" id="reader">
  <div class="rui-menubar" aria-label="阅读器命令">
    <div class="rui-menu-group">
      <button type="button">翻页</button>
      <div class="rui-menu" hidden>
        <button type="button" data-command="prev" aria-disabled="true">上一页</button>
        <button type="button" data-command="next">下一页</button>
      </div>
    </div>
  </div>
  <div class="rui-toolbar" aria-label="页面导航">
    <button type="button" class="rui-btn" data-command="prev" disabled>上一页</button>
    <button type="button" class="rui-btn" data-command="next">下一页</button>
  </div>
  <output></output>
</main>
<script src="components/menubar.js"></script>
<script src="components/toolbar.js"></script>
<script>
function mountReader(root) {
  let page = 1;
  const menuRoot = root.querySelector('.rui-menubar');
  const toolbarRoot = root.querySelector('.rui-toolbar');
  const menu = menuRoot && BevelBay.createMenuBar(menuRoot, {onCommand});
  const toolbar = toolbarRoot && BevelBay.createToolbar(toolbarRoot, {onCommand});

  function canRun(id) {
    return id === 'prev' ? page > 1 : id === 'next' && page < 3;
  }
  function onCommand(id) {
    if (!canRun(id)) return;
    page += id === 'next' ? 1 : -1;
    render();
  }
  function render() {
    root.querySelector('output').textContent = '第 ' + page + ' 页，共 3 页';
    for (const button of menuRoot?.querySelectorAll('[data-command]') ?? []) {
      button.setAttribute('aria-disabled', String(!canRun(button.dataset.command)));
    }
    for (const button of toolbarRoot?.querySelectorAll('[data-command]') ?? []) {
      button.disabled = !canRun(button.dataset.command);
    }
    menu?.refresh();
    toolbar?.refresh();
  }
  render();
  return () => {
    menu?.destroy();
    toolbar?.destroy();
  };
}
const unmount = mountReader(document.querySelector('#reader'));
</script>
</html>
```

点一次「下一页」应到第 2 页，此时两个命令都可用。从任一栏再前进一页。到第 3 页时，菜单中的「下一页」仍可聚焦，但无法执行。工具栏会跳过它。

## 局部改造已有应用

- 先定位目标实例、渲染代码和现有操作。保留手改内容、普通操作行、表单行为和无关事件。每一栏都要有匹配的主题祖先和可访问名称。按钮用 `type="button"`，纯图标按钮也要有可访问名称。避免把菜单组放进会裁切弹层的滚动区。
- [核对整栏可用空间](changes.zh-CN.md#保持周边布局)。即使页面很宽，栏自身较窄也可能提高按钮的最小尺寸。工具栏自动定高时，把各行按钮的行高、行间隙、上下内边距和边框相加。若会挤动相邻控件，先取得局部间距调整授权，保留触摸目标尺寸，确保焦点框和标签可见。
- 脚本管理角色、ID 和 Tab 停靠点。每个菜单入口对应一个 `rui-menu-group`。命令按钮直接放在 `.rui-menu` 或 `.rui-toolbar` 下。命令按钮的 `data-command` 使用稳定的非空字符串。同一操作在两栏和不同语言下共用同一个 ID。所有文案和命令的作用对象由宿主决定。
- 保留原按钮和有效的点击处理或事件委托时，用 `BevelBay.createToolbar(row)` 只接导航。新建或获准迁移时可改由 `onCommand(id, button)` 执行，按命令 ID 和触发按钮找到所属实例，复核当前记录 ID 与可用性。不要让旧监听和回调重复执行。原来靠动作名称表示状态时，保留原语义。
- 方向键仍会冒泡。检查上层捕获和冒泡监听，宿主快捷键应跳过工具栏、可编辑目标和已处理的事件。必须修改受保护的监听时先停手，说明所需权限。
- [照片工作台](../assets/examples/commands.html)中，应用把[列表](collections.zh-CN.md)上的回车也接到同一个打开操作。这类按键只在所属元素上处理，跳过长按产生的重复按键、输入法组合、带修饰键和已处理的事件。保留桌面的 Shift 加方向键移窗和宿主快捷键。

## 工具栏与输入法

- **核对脚本**。对照安装包里的 `toolbar.js` 和页面实际加载的副本。旧版可能只检查 `isComposing`。发现缺口先说明，获准后才更新。保留手改，复查共用该文件的其他工具栏。不要重复加载脚本。
- **限定快捷键范围**。两种主题的工具栏在 `keydown` 中遇到 `event.isComposing || event.keyCode === 229` 就直接返回，跳过导航和长按回车保护。宿主快捷键也要自行判断并提前返回。保留默认行为和事件传播。工具栏按钮无需再加一层回车保护。
- **验证**。打开[海湾相册](commands.zh-CN.md#海湾相册)，聚焦「下一张」。每次只带一种组合输入信号，派发可冒泡、可取消的 `keydown` 事件，分别测试 `ArrowRight` 和 `Enter`（回车设 `repeat: true`）。确认事件冒泡到工具栏外、`defaultPrevented` 和 `document.activeElement` 不变，且命令未执行。正常按右方向键应聚焦「收藏」。长按回车，松开后再按，两次按下各切换一次。再在「照片手记」中输入文字。合成事件与真实输入法测试分开报告。

## 海湾摄影社

在**源码包**的 `tests/fixtures/album-host/` 里离线试用。Skill 压缩包不含这个宿主。打开 `index.html` 看原页，打开 `demo.html` 做对照。可在地址末尾加 `?lang=en` 或 `?lang=zh-CN`。在对照页给个人相册的 P-02 写下手记，再试下表三种模式。

要亲自调用，在同一目录复制一份 `index.html`，在副本的 `host.js` 引用后加 `<script defer src="personal.js"></script>`。打开副本，在控制台逐行执行。这个脚本只适用于此宿主，单独加载不会改变按钮。

| 对照页 | 控制台 | 核对 |
| --- | --- | --- |
| 仅换外观 | `await window.personalTools.apply('style')` | 只加 CobaltXP 的 `theme.css`。Tab 仍逐个访问组内可用按钮。 |
| 启用工具栏 | `await window.personalTools.apply('toolbar')` | 再用 CobaltXP 的 `toolbar.css` 和 `components/toolbar.js`。Tab 只进入一次，方向键只移焦点，不翻图。 |
| 原有按钮 | `await window.personalTools.remove()` | 恢复普通按钮，保留当前照片、收藏和手记。已执行的 JS 留在页面中供复用。 |

**给 AI 的请求示例**

> 只把个人相册的现有按钮接成 XP 工具栏，Tab 进入一次，方向键移动焦点。保留原操作和焦点。共享相册及个人操作区以外的内容和位置保持不变。

- 若又要求逐个 Tab、受保护的快捷键冲突、空间不足、安装包缺件、依赖来源不明或已重复引用，先停手，连资源也不复制，说明最小调整方案。
- 核对解析后的路径和加载状态，只补缺项。并发时共用加载请求。若 `apply` 失败，说明原因并保留上次有效状态。加载中途撤除后不能再挂载。
- 只在 `#personal .space` 加 `.rui-theme-cobaltxp`，给其中的按钮加 `.rui-btn`。仅工具栏模式给 `#personal-row` 加 `.rui-toolbar`。沿用宿主点击委托，调用一次 `BevelBay.createToolbar(row)`，在个人相册派发 `albumchange` 时同步刷新。
- 重复接入两次，按一次收藏只切换一次。同名照片也按相册和 ID 核对手记。在相同宽度和状态下，分别用普通色和强制颜色对照标题、帮助、查看区、手记、共享相册和页脚。
- 每轮先重读文件。改译文只动指定实例的对应语言。[撤回源码改动](changes.zh-CN.md#只撤回某一轮)时只撤指定步骤，保留后续译文、同一标签上的手改和共享引用。改动交叠且归属不清时，先停手确认再写入。

## 焦点与更新

- **菜单栏**。Tab 进入一次，左右键切换入口，回车、空格或下方向键展开。上下键浏览菜单项，设置了 `aria-disabled="true"` 的项仍可聚焦。Esc 收起并把焦点还给入口。执行命令时先收起弹层、聚焦入口，再调用 `onCommand`。若命令打开弹窗，关闭后可将焦点还给可见的菜单入口。Tab 离开、点击外部、失焦或调用 `menu.close()` 时收起，不抢回焦点。
- **工具栏**。Tab 进入一次，左右键循环移动，Home 和 End 跳到首尾可用按钮。用原生 `disabled` 禁用按钮。导航会跳过隐藏和禁用项。回车和空格通过原生点击执行当前按钮的命令。全部不可用时，工具栏退出 Tab 顺序。确实丢焦时才转到宿主约定的备用控件。
- **刷新**。原地更新文字、可访问名称和可用状态，再调用各相关实例的 `refresh()`。保持菜单结构不变。增减或禁用工具栏按钮后同步刷新。核对实际焦点和 Tab 入口，尤其是挂载前已聚焦的按钮。用户已移走焦点时不要抢回。若只改文案，仅在原文案来源修改指定字符串。
- **生命周期**。两个实例都提供 `focus()`。每个根节点挂载一次，同一根节点重复初始化仍沿用原实例和首次回调。重复加载脚本会另建实例表。隐藏应用时收起已展开的菜单。卸载时只对自己创建的实例调用 `destroy()`，释放监听并恢复宿主属性，见阅读器示例的 `unmount()`。可以重复销毁。应用新增的标记和监听需另行清理。

导航只移焦点。用键盘和触摸核对每次激活只执行一次，检查禁用命令、Esc 和 Tab，并在同页用两组相同命令 ID 的实例检查隔离。在 320 像素容器中试用长译文，检查菜单边界和 44 像素触摸目标。在强制颜色下同时辨认焦点和持续选中状态。
