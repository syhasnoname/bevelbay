# 海湾信箱

[English](inbox.md) · [打开独立信箱](../assets/examples/inbox.html)

需要浏览文件夹、连续阅读邮件时，可以用海湾信箱。示例离线展示本地只读数据，无需账号，不收发邮件，也不保存已读状态。已有搜索页只需加[内联阅读区](reading.zh-CN.md)，保留原快捷键。需要打开预览后替换文件列表时，参考[文件管理器](files.zh-CN.md)。

## 离线试用

打开 `assets/examples/inbox.html`，在地址末尾加 `?lang=zh-CN` 或 `?lang=en`。布局取决于信箱容器的实际宽度。

| 容器宽度 | 试一试 |
| --- | --- |
| 880 像素及以上 | 文件夹树、邮件列表和阅读区并列。在列表按 ↓ 切换两封「周六的码头放映会」，核对发件人和编号。正文跟着更新，焦点留在列表。 |
| 600 至不足 880 像素 | 点「文件夹」，左侧列表换成目录树。移动光标或折叠分支时仍能看到当前邮件。按回车或点名称才进入文件夹。 |
| 不足 600 像素 | 选中邮件，点「阅读」或在列表按回车。焦点先落在「返回列表」上。按 Tab 进入有名称、可滚动的正文。点「返回列表」或按 Esc，焦点回到列表。 |

列表和正文并列时，点「阅读」会直接聚焦正文。试着读到 M-06 中段，收窄容器，再切换语言，检查能否接着读刚才的段落。换信或替换正文后从顶部开始。回到先前的文件夹时，尽可能恢复原选中项和列表滚动位置。

## 改用自己的数据

保留 [MIT 许可](../LICENSE)和 `assets/` 下的相对路径。双语页面按以下顺序加载文件。

- 先加载 `themes/teal98/` 下的 `theme.css`、`tools.css`、`collections.css`、`tree.css`，再加载 `examples/inbox.css` 和装饰样式 `examples/inbox-art.css`。
- 脚本依次为 `locales/language.js`、`components/tree.js`、`components/list.js`、[examples/inbox-data.js](../assets/examples/inbox-data.js)、[examples/inbox.js](../assets/examples/inbox.js)。

以下是独立示例内部的接法。在 `.rui98` 内为每个实例分别准备有宽高的挂载容器 `root`，页面标题与语言按钮放在容器外。首次挂载时将 `locale` 设为 `en` 或 `zh-CN`。

```js
const data = BevelBay.inboxSample();
const inbox = BevelBay.mountInbox(root, {data, locale, currentId: data.currentId});
```

自备 `data` 和语言切换逻辑时，可省去 `inbox-data.js`、`language.js` 和对应调用。若也省去装饰样式 `inbox-art.css`，只需五个样式表和三个脚本，无需桌面文件。

- `currentId` 指定初始文件夹。数据包含目录 `nodes`（`id, parentId, label`）和邮件 `messages`（`id, folderId, subject, from, time, body`）。根目录用 `parentId: null`。ID 用稳定、唯一的非空字符串，时间用非空字符串。示例日期固定。目录名、主题、发件人和正文可以用纯文本或 `{en, 'zh-CN'}` 双语文本。目录名不带计数，正文用空行分段。
- 切换语言调用 `inbox.onLocaleChange(locale)`，替换数据调用 `inbox.setData({nodes, messages})`。ID 重复、目录成环、找不到父级或邮件所属文件夹时会抛错，保留原界面。当前目录消失时检查回退目录或空态。空文件夹清空正文，禁用阅读和翻页。单区阅读中的邮件消失时，回到列表。
- 在同一容器重复挂载会返回原实例。各实例分别维护选择和滚动位置。隐藏前调用 `inbox.onVisibility(false)`，重新可见时调用 `inbox.onVisibility(true)`，移除时调用 `inbox.destroy()`。
