# 在现有桌面追加应用

[English](extend.md)

先搜索 `createHome`、`createDesktop`、`register(` 和应用 ID。沿用现有窗口管理器和主题。只改注册点和新增应用文件，保留用户改过的资料和已有应用。

两款[桌面](desktop.zh-CN.md)都按名称注册图标。在 `mount(container, d)` 内绘制图标时，调用实例的 `d.icon('notes', 16)`，沿用创建桌面时选定的函数。旧宿主若没有 `desk.icon`，保留已有调用，升级前先核对兼容性。

[XP 桌面示例](../assets/examples/index-xp.html)已注册 `files` 和 `inbox`。已注册的应用直接用 `desk.open(id)` 打开。旧项目先核对实际注册的 ID。

## 随笔窗口

在现有 `desk` 的作用域内注册一次。调用方提供 `articles`，每篇包含 `title`、`body`。下面的示例在切换语言时更新窗口标题和目录标签，保留选中的文章和原文。

```js
desk.register({
  id: 'notes', icon: 'notes', width: 420, height: 330,
  title: d => d.locale === 'zh-CN' ? '随笔' : 'Notes',
  mount(container, d) {
    const list = document.createElement('nav');
    function localize() {
      list.setAttribute('aria-label', d.locale === 'zh-CN' ? '文章目录' : 'Articles');
    }
    localize();
    const body = document.createElement('article');
    body.className = 'rui-well';
    body.style.whiteSpace = 'pre-wrap';
    for (const item of articles) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'rui-btn';
      button.textContent = item.title;
      button.onclick = () => { body.textContent = item.body; };
      list.append(button);
    }
    container.append(list, body);
    list.firstElementChild?.click();
    return { onLocaleChange: localize };
  }
});
```

注册一次即可生成桌面图标和开始菜单入口。长标题可另配简短的 `label`。它和 `title` 都可传字符串或接收桌面实例的函数。旧项目若没有 `setLocale`，按原站点语言传入字符串。内置图标名为 `about`、`album`、`start`、`folder`、`inbox`、`notes`、`help`、`speaker` 和 `code`。

[海湾信箱](inbox.zh-CN.md)示例在注册时设置了 `resizable: true`。拖动右下角手柄可调整窗口大小，也可聚焦手柄后按方向键，每次调整 16 像素。按 Esc 将焦点交还应用。调整时不能越出工作区，空间足够时外框最小为 304 × 220 像素。最大化时手柄隐藏。其他应用可分别按需开启。

## 状态与生命周期

通过 `desk.open(id)`、`desk.minimize(id)`、`desk.restore(id)` 和 `desk.close(id)` 操作窗口。桌面管理焦点、层级和任务栏。应用管理自身的内容状态。关闭窗口后保留已挂载的内容。`mount` 可返回 `focus()`、`onVisibility(visible, reason)`、`onLocaleChange(locale)` 和 `destroy()`，分别用于焦点、计时器、文字更新和资源释放。

用 `onVisibility` 暂停和恢复工作。避免用隐藏时测得的零值覆盖滚动位置。宿主移除整个桌面时，`desk.destroy()` 会调用各已挂载应用的 `destroy()`。

检查长标题、从另一个入口重复打开和任务栏恢复。双语应用还要在阅读第二篇文章时切换语言，确认所选文章保持不变。
