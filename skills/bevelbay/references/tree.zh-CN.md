# 单选目录树

[English](tree.md)

目录或分类有多级、需要展开和收起时，用目录树。若记录只有一层且方向键直接切换选中项，用[单选列表](collections.zh-CN.md)。给已有页面增加目录导航时，保留原有结果列表和事件处理。

## 独立接入只需三个文件

选一个主题根。先加载一次基础样式，再加同主题的目录树样式。

- Teal98 · `.rui98` · [theme.css](../assets/themes/teal98/theme.css) → [tree.css](../assets/themes/teal98/tree.css)
- CobaltXP · `.rui-theme-cobaltxp` · [theme.css](../assets/themes/cobaltxp/theme.css) → [tree.css](../assets/themes/cobaltxp/tree.css)

在主题根内放一个有可访问名称的空容器。挂载前加载 [tree.js](../assets/components/tree.js)。脚本生成树行并处理键盘操作，样式表提供文件夹图案。无需菜单、列表、桌面、图标脚本或语言助手。旧包若缺配套样式，保留原页并说明缺口。复制文件时保留 [MIT 许可和署名](../LICENSE)。

把下面的 HTML 保存在 `assets/` 副本中，在本地打开。改用 XP 时，按上表替换两份样式的目录和 `main` 上的主题类。目录和笔记均由应用提供，目录树不访问文件系统。

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>观察笔记</title>
<link rel="stylesheet" href="themes/teal98/theme.css">
<link rel="stylesheet" href="themes/teal98/tree.css">
<main class="rui98 rui-panel">
  <div id="folders" aria-label="观察笔记目录"></div>
  <p><output id="path" style="overflow-wrap:anywhere"></output></p>
  <button type="button" class="rui-btn" id="read">阅读笔记</button>
  <p id="preview"></p>
</main>
<script src="components/tree.js"></script>
<script>
let nodes = [
  {id: 'coast', parentId: null, label: '海岸'},
  {id: 'summer', parentId: 'coast', label: '夏日'},
  {id: 'winter', parentId: 'coast', label: '冬日'}
];
const notes = new Map([['summer', '两只燕鸥落在码头上。']]);
const read = document.querySelector('#read');
const preview = document.querySelector('#preview');
let openId = null;
const tree = BevelBay.createTree(document.querySelector('#folders'), {
  nodes, currentId: 'summer',
  onActivate(id) {
    tree.setCurrent(id);
    render();
  }
});

function render() {
  const byId = new Map(nodes.map(node => [node.id, node]));
  const path = [];
  for (let node = byId.get(tree.currentId); node; node = byId.get(node.parentId)) {
    path.unshift(node.label);
  }
  document.querySelector('#path').textContent = path.join(' / ') || '未选择目录';
  read.disabled = !notes.has(tree.currentId);
  if (openId !== tree.currentId) openId = null;
  preview.textContent = notes.get(openId) ?? '';
}
read.onclick = () => {
  openId = tree.currentId;
  render();
};
render();
</script>
</html>
```

按 Tab 移到「阅读笔记」并按回车，再按 Shift+Tab 回到树。按下方向键浏览「冬日」，路径和笔记仍属于「夏日」。按两次左方向键回到「海岸」并收起，笔记仍在。按右方向键展开，按 End 到「冬日」，再按回车。此时路径更新，笔记清空，「阅读笔记」按钮禁用。双语示例见[相册目录](../assets/examples/folders.html)。XP 目录树与命令组合见[海湾游记](../assets/examples/navigation-xp.html)。

## 区分浏览和进入

- 树的根容器是唯一的 Tab 停靠点。焦点留在容器上，`aria-activedescendant` 指向光标所在的可见项。上下键、Home 和 End 只在可见行移动，到边界停止。右方向键展开或移到第一个子项，左方向键收起或移到父项。点展开或收起标记会把光标移到该行并切换展开状态。收起上级时，当前目录可以被隐藏，应用的路径和内容保持不变。
- 只读的 `tree.activeId` 表示浏览光标，`tree.currentId` 表示应用已确认的目录。点名称或按一次回车会先定位光标，再调用 `onActivate(id)`。示例接受每次请求。接入已有应用时先复核目标，若拒绝就直接返回，省略 `tree.setCurrent(id)`。避免重复绑定点击或回车。
- 挂载时用 `currentId` 传入宿主当前目录的 ID，组件会展开其祖先。省略或传 `null` 时没有当前目录，光标落在第一个根节点。空树两者都为空。
- 要重新定位当前目录，调用 `tree.setCurrent(tree.currentId)`。用户还需要将焦点移到树时，再调用 `tree.focus()`。用 `tree.setCurrent(null)` 清除当前目录并保留光标。程序更新不会触发回调。宿主主动切换目录时，要同步更新树和应用内容。

## 更新已有应用

`id` 使用稳定、唯一的非空字符串，`parentId` 指向其他节点，根节点填 `null`。`label` 使用非空的纯文本字符串。允许多个根节点、同名节点和子节点排在父节点之前。同级节点沿用输入顺序。指定未知的当前目录 ID 会抛错。

树会复制数据。改名、重排或切换语言时，先准备新数组，调用 `setNodes` 成功后再替换宿主数据。可将以下函数加到示例脚本中。

```js
function replaceFolders(next) {
  tree.setNodes(next);
  nodes = next;
  render();
}
```

- 节点格式错误、ID 重复、父节点缺失或父链成环时，组件会在改动前同步抛错。由更新方捕获错误，保留原数据、选择和预览。树行、展开状态、滚动位置和焦点都保持不变。空数组合法。
- 仍有效的 ID 保留原有展开和当前状态。避免每次刷新都调用 `setCurrent`，否则会重新展开已收起的上级。当前目录消失后，`currentId` 变为 `null`。清空过期内容并禁用相关操作，由宿主决定是否进入其他目录。光标所在节点消失时，优先退到当前目录，再退到第一个根节点。若光标被隐藏，则退到最近的可见祖先。
- 将查询限定在所属实例内，刷新时保留外部焦点。保留用户手改和路由，按稳定 ID 保留选中项。进入其他目录时，若该目录上次选中的记录仍存在，就恢复选择。即使 ID 相同也要刷新详情和操作状态。业务数据放在生成的树行之外。同一根容器重复挂载会返回原实例。卸载时调用 `tree.destroy()` 释放监听并还原容器，可重复调用。

检查同名节点、拒绝进入、无效更新和两棵树复用相同记录 ID 的情况。在 320 像素宽度下检查键盘焦点、长名称、展开标记与名称各自的触摸区域。
