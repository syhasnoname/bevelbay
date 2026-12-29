# 文件管理器示例

[English](files.md)

需要浏览目录、选择文件、预览后返回原列表时，可用文件管理器示例。它组合现有组件，使用内存数据，不读写磁盘，也不提供编辑或持久化功能。

局部续改时，保留宿主渲染逻辑、路由、数据和用户手改，复用原有选中项与命令处理函数。只加多级导航就用[目录树](tree.zh-CN.md)，平铺记录用[单选列表](collections.zh-CN.md)，命令入口按需选[菜单栏或工具栏](commands.zh-CN.md)。普通操作行保留原有 Tab 顺序。单独增加一种控件无需引入文件管理器资源。

## 独立页面

离线打开 [Teal98](../assets/examples/files.html) 或 [CobaltXP](../assets/examples/files-xp.html)。两页均放在 `assets/examples/` 下，保留相对路径，无需桌面文件。使用 [language.js](../assets/locales/language.js) 切换页面语言，标题栏留在挂载点外。

单语版可把下面的页面保存在 `assets/` 副本中。按相对目录复制引用的资源，保留 [MIT 许可和署名](../LICENSE)。样式和普通脚本按下列顺序各加载一次。下例用 Teal98，在 `.rui98` 内为每个实例准备独立的容器，设置宽高。

**改用 XP 时**，把下文所有 `themes/teal98/` 路径换成 `themes/cobaltxp/`，包括 `icons.js`。将 `rui98` 换为 `rui-theme-cobaltxp`，首次调用 `mountFiles` 时在 `locale` 旁加上 `iconProvider: BevelBay.xpIcon,`。先确认函数存在，缺省时用的是 Teal98 的 `BevelBay.icon`。旧版 `files.css` 可能没有 XP 规则，`files.js` 也可能不支持这个选项。动手前核对实际副本，获准后再升级。

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>文件管理器</title>
<link rel="stylesheet" href="themes/teal98/theme.css">
<link rel="stylesheet" href="themes/teal98/tools.css">
<link rel="stylesheet" href="themes/teal98/collections.css">
<link rel="stylesheet" href="themes/teal98/menubar.css">
<link rel="stylesheet" href="themes/teal98/toolbar.css">
<link rel="stylesheet" href="themes/teal98/tree.css">
<link rel="stylesheet" href="examples/files.css">
<body class="rui98" style="margin:0">
<main id="files" style="width:min(100%,800px);height:500px;max-height:100dvh"></main>
<script src="themes/teal98/icons.js"></script>
<script src="components/list.js"></script>
<script src="components/menubar.js"></script>
<script src="components/toolbar.js"></script>
<script src="components/tree.js"></script>
<script src="examples/scenes.js"></script>
<script src="examples/files-data.js"></script>
<script src="examples/files.js"></script>
<script>
let data = BevelBay.fileSample();
const manager = BevelBay.mountFiles(document.querySelector('#files'), {
  locale: document.documentElement.lang,
  data, currentId: 'summer',
  onOpen(fileId) { console.log(fileId); }
});
</script>
</body>
</html>
```

`BevelBay.mountFiles` 默认使用英文、一份新的示例数据和 `summer` 目录。支持 `en` 和 `zh-CN`。每次实际打开文件预览后，`onOpen(fileId)` 调用一次，可用来观察结果。进入目录、刷新预览或切换语言都不应新增打开记录。

## 接入已有桌面

[XP 桌面](../assets/examples/index-xp.html)已将 `BevelBay.fileManager` 传给 `createHome`。已注册 `files` 时，只需调用 `desk.open('files')`。`files-data.js` 中的 `fileManager` 会把 `iconProvider: desk.icon` 传给 `mountFiles`。自定义注册时保留该选项，旧项目也要核对这段代码。

新增注册时沿用[原桌面](desktop.zh-CN.md)及其主题、图标和桌面资源。按上例中的相对顺序补齐缺少的资源。相册已加载 `scenes.js` 时直接复用。确认 `files` 这个 ID 尚未占用后，在原有的[应用注册](extend.zh-CN.md)位置注册一次。第二行会立即打开窗口，可按需省略。

```js
desk.register(BevelBay.fileManager);
desk.open('files');
```

桌面适配器把内容挂载到窗口内，沿用已有标题栏和语言切换。关闭或最小化窗口会保留实例。需要自定义数据或回调时，在宿主注册处参考[注册对象](../assets/examples/files-data.js)调整 `mount(container, desk)`，返回挂载得到的实例，让桌面转发各项生命周期调用。

## 原地更新

- `BevelBay.fileSample()` 每次返回一份新的 `{nodes, files}`。目录使用 `{id, parentId, label}`，根节点设 `parentId: null`。文件使用 `{id, folderId, label, description}`，另加场景编号（`scene` 为 0、1 或 2）或纯文本 `text`。`description` 提供完整的第二行说明。名称、说明和正文可以是共用字符串，也可以是按 `en` 和 `zh-CN` 提供的双语对象。ID 使用非空字符串，目录和文件各自保持唯一。翻译或重排时保留原 ID。
- 在上面的单语示例中打开 **P-03**，在页面控制台执行以下代码。文件说明更新、顺序反转，当前预览应同步变化，打开次数不变。

```js
const next = {
  nodes: data.nodes,
  files: data.files.map(file => file.id === 'P-03'
    ? {...file, description: {en: 'P-03 · Night sky', 'zh-CN': 'P-03 · 星空'}}
    : file).reverse()
};
manager.setData(next);
data = next;
```

- 先准备新数据，等 `manager.setData(next)` 成功后再更新宿主数据。目录层级非法、文件 ID 重复或 `folderId` 指向的目录不存在时，会在替换前抛错。每个目录分别记住选中项和滚动位置。预览的文件消失时回到列表，尽可能选中相邻项。当前目录不存在时退到第一个根节点，没有根节点则显示空态。
- 自定义宿主用 `manager.onLocaleChange(locale)` 和 `manager.onVisibility(visible, reason)` 同步语言和可见性。需要把焦点交给应用时调用 `manager.focus()`。同一根节点重复挂载会返回原实例。真正卸载时再调用 `manager.destroy()`。若续改只涉及文案，只改指定语言的指定字符串。

## 核对命令目标

1. 在上面的单语示例中按 ID 选中 **P-03**。分别用列表回车、「文件 → 打开」和工具栏「打开」查看星夜画面，每次只应记录一次。按 Esc 或「返回」后，焦点回到列表，**P-03** 仍选中。
2. 改造已有控件时，让同一实例内的三个入口共用一个 `open` 处理函数。以最后聚焦的树或列表为来源，进入菜单或工具栏时保留来源。执行前复核 `tree.activeId` 或 `list.selectedId` 及命令可用性。示例已在内部处理，避免重复绑定监听。
3. 在树中浏览到「冬日」。点名称、按回车或以树为来源执行「打开」时，才切换路径和文件。进入空目录后，文件打开操作禁用。「上一级」进入当前目录的父目录，在根目录禁用。
4. 管理器内部可用宽度达到 640 像素时，用「目录」显示或隐藏列表旁的树。更窄时用「目录」和「文件」切换面板。检查 320 像素、触摸和长名称。预览中切换语言并调整宽度，返回后核对同一 ID 和更新后的说明。桌面版还需关闭并重开窗口，检查选中项。另一份使用相同 ID 的实例应保持不变。
