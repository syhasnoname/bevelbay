# 菜单栏与工具栏

[English](commands.md)

## 按操作方式选件

先加载一次 [theme.css](../assets/themes/teal98/theme.css)。复制文件时保留 [MIT 许可和署名](../LICENSE)。

| 用户的需求 | 选用方式 | 在基础主题上添加 |
| --- | --- | --- |
| 搜索框或普通按钮，按 Tab 逐个访问 | 用 [`rui-action-row`](collections.zh-CN.md) 排列 | 只加 `tools.css` |
| 从下拉列表中选择一个表单值 | 给[原生 `select`](controls.zh-CN.md) 加 `rui-select` | 只加 `forms.css` |
| 把命令分到「文件」「查看」等菜单下 | 单层菜单栏 | [menubar.css](../assets/themes/teal98/menubar.css) 和 [menubar.js](../assets/components/menubar.js) |
| Tab 只停一次，用方向键在可见的命令按钮间移动 | 工具栏 | [toolbar.css](../assets/themes/teal98/toolbar.css) 和 [toolbar.js](../assets/components/toolbar.js) |

两者可单独接入，组合时各取一套样式和脚本。组件样式放在主题之后、应用样式之前。先写页面结构，再加载普通脚本，最后挂载。两者都无需桌面、图标、列表或语言助手。

## 两个入口共用命令

把下面的页面保存在 `assets/` 副本中。只用其中一栏时，删去另一栏的样式引用、整个外层 `div` 和带 `src` 的脚本标签。三种接法共用同一段应用代码。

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

- 先定位目标实例、渲染代码和现有操作。保留手改内容、普通操作行、表单行为和无关事件。两栏放在 `.rui98` 内，分别提供可访问名称。按钮用 `type="button"`，纯图标按钮也要有可访问名称。避免把菜单组放进会裁切弹层的滚动区。
- [核对整栏可用空间](changes.zh-CN.md#保持周边布局)。即使页面很宽，栏自身较窄也可能提高按钮的最小尺寸。工具栏自动定高时，把各行按钮的行高、行间隙、上下内边距和边框相加。若挤动相邻控件，只调整该栏的间距，保留触摸目标尺寸，确保焦点框和标签可见。
- 脚本管理角色、ID 和 Tab 停靠点。每个菜单入口对应一个 `rui-menu-group`。命令按钮直接放在 `.rui-menu` 或 `.rui-toolbar` 下。命令按钮的 `data-command` 使用稳定的非空字符串。同一操作在两栏和不同语言下共用同一个 ID。所有文案和命令的作用对象由宿主决定。
- `onCommand(id, button)` 接收命令字符串和触发命令的原生按钮。各入口共用一个处理函数，执行前按 ID 复核当前记录和命令可用性。若按钮原有点击或回车监听已执行这项操作，把它移到共用函数中，避免重复执行。
- [照片工作台](../assets/examples/commands.html)中，应用把[列表](collections.zh-CN.md)上的回车也接到同一个打开操作。这类按键只在所属元素上处理，跳过长按产生的重复按键、输入法组合、带修饰键和已处理的事件。保留桌面的 Shift 加方向键移窗和宿主快捷键。

## 焦点与更新

- **菜单栏**。Tab 进入一次，左右键切换入口，回车、空格或下方向键展开。上下键浏览菜单项，设置了 `aria-disabled="true"` 的项仍可聚焦。Esc 收起并把焦点还给入口。执行命令时先收起弹层、聚焦入口，再调用 `onCommand`。若命令打开弹窗，关闭后可将焦点还给可见的菜单入口。Tab 离开、点击外部、失焦或调用 `menu.close()` 时收起，不抢回焦点。
- **工具栏**。Tab 进入一次，左右键循环移动，Home 和 End 跳到首尾可用按钮。用原生 `disabled` 禁用按钮。导航会跳过隐藏和禁用项。回车和空格通过原生点击执行当前按钮的命令。全部不可用时，工具栏退出 Tab 顺序。若焦点将丢失，由宿主选择合适的去向。
- **刷新**。原地更新文字、可访问名称和可用状态，再调用各相关实例的 `refresh()`。保持菜单结构不变。工具栏可增减按钮后再刷新。若只改文案，仅在原文案来源修改指定字符串。
- **生命周期**。两个实例都提供 `focus()`。每个根节点挂载一次，同一根节点重复初始化会返回原实例。隐藏应用时收起已展开的菜单。卸载时调用各实例的 `destroy()`（本例为 `unmount()`），释放监听并恢复宿主属性。可以重复销毁。

用键盘和触摸检查每次操作只执行一次，核对禁用命令、Esc 和 Tab，并在同页用两组相同命令 ID 的实例检查隔离。在 320 像素容器中试用长译文，检查菜单边界、焦点可见性和 44 像素触摸目标。
