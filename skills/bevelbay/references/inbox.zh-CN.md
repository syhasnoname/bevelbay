# 海湾信箱

[English](inbox.md) · [Teal98](../assets/examples/inbox.html) · [CobaltXP](../assets/examples/inbox-xp.html)

需要浏览文件夹、连续阅读邮件时，可以用海湾信箱。示例离线展示本地只读数据，无需账号，不收发邮件，也不保存已读状态。已有搜索页只需加[内联阅读区](reading.zh-CN.md)，保留原快捷键。需要打开预览后替换文件列表时，参考[文件管理器](files.zh-CN.md)。

## 离线试用

打开任一独立页，在地址末尾加 `?lang=zh-CN` 或 `?lang=en`。Skill 压缩包提供信箱资源和注册对象。布局取决于信箱容器的实际宽度。

| 容器宽度 | 试一试 |
| --- | --- |
| 880 像素及以上 | 文件夹树、邮件列表和阅读区并列。在列表按 ↓ 切换两封「周六的码头放映会」，核对发件人和编号。正文跟着更新，焦点留在列表。 |
| 600 至不足 880 像素 | 点「文件夹」，左侧列表换成目录树。移动光标或折叠分支时仍能看到当前邮件。按回车或点名称才进入文件夹。 |
| 不足 600 像素 | 选中邮件，点「阅读」或在列表按回车。焦点先落在「返回列表」上。按 Tab 进入有名称、可滚动的正文。点「返回列表」或按 Esc，焦点回到列表。 |

列表和正文并列时，点「阅读」会直接聚焦正文。试着读到 M-06 中段，收窄容器，再切换语言，检查能否接着读刚才的段落。换信或替换正文后从顶部开始。回到先前的文件夹时，尽可能恢复原选中项和列表滚动位置。

## 独立页面

保留 [MIT 许可](../LICENSE)和 `assets/` 下的相对路径。双语页面按以下顺序加载文件。

- 先加载 `themes/teal98/` 或 `themes/cobaltxp/` 下的 `theme.css`、`tools.css`、`collections.css`、`tree.css`，再加载 `examples/inbox.css` 和装饰样式 `examples/inbox-art.css`。
- 脚本依次为 `locales/language.js`、`components/tree.js`、`components/list.js`、[examples/inbox-data.js](../assets/examples/inbox-data.js)、[examples/inbox.js](../assets/examples/inbox.js)。

XP 独立页在 `language.js` 后紧接着加载 `themes/cobaltxp/icons.js`，用 `BevelBay.xpIcon('inbox', 20)` 绘制标题图标。自行调用 `mountInbox` 无需图标脚本。旧项目先核对应用样式里的 XP 规则和实际主题文件，获准后再替换共享文件。

按所选样式，在 `.rui98` 或 `.rui-theme-cobaltxp` 内为每个实例分别准备有宽高的挂载容器 `root`，页面标题与语言按钮放在容器外。首次挂载时将 `locale` 设为 `en` 或 `zh-CN`。

```js
const data = BevelBay.inboxSample();
const inbox = BevelBay.mountInbox(root, {data, locale, currentId: data.currentId});
```

自备 `data` 和语言切换逻辑时，用自己的数据替换 `inboxSample()` 调用，省去 `inbox-data.js`、`language.js` 和独立页标题栏。若也省去装饰样式 `inbox-art.css`，只需五个样式表和三个脚本，无需桌面文件。

## 在已有桌面中加信箱

[XP 桌面](../assets/examples/index-xp.html)已注册 `inbox`，只需调用 `desk.open('inbox')`。新增注册时沿用原[桌面](desktop.zh-CN.md)、任务栏、窗口标题栏和语言按钮，保留其他应用和用户手改。旧版项目按需合并 `icons.js` 的信箱图标，以及 `desktop.js` 和 `desktop.css` 的窗口缩放支持。每个文件只加载一次。

如果项目沿用 Teal98 主页示例，请对照新版 [home.css](../assets/examples/home.css)，合并窄屏下活动任务按钮的样式，包括英文信箱名称的显示规则和中文按钮的最小宽度。保留自定义样式。独立信箱和自定义桌面无需引入 `home.css`。

以下路径相对于 [Teal98 主页示例](../assets/examples/index.html)。XP 的三处主题路径改用 `../themes/cobaltxp/`。在主题之后、应用覆盖样式之前补齐缺少的样式表。需要信封和邮票装饰时，在 `inbox.css` 后加载 `inbox-art.css`。

```html
<link rel="stylesheet" href="../themes/teal98/tools.css">
<link rel="stylesheet" href="../themes/teal98/collections.css">
<link rel="stylesheet" href="../themes/teal98/tree.css">
<link rel="stylesheet" href="inbox.css">
```

在桌面初始化代码之前补齐缺少的脚本。随附的注册对象使用示例数据。

```html
<script src="../components/tree.js"></script>
<script src="../components/list.js"></script>
<script src="inbox-data.js"></script>
<script src="inbox.js"></script>
```

确认 `inbox` 这个 ID 尚未使用，在现有 `desk` 的作用域内[注册](extend.zh-CN.md)一次。要保留原来的启动窗口，省去第二行。

```js
desk.register(BevelBay.bayMail);
desk.open('inbox');
```

也可将 `BevelBay.bayMail` 追加到 `createHome` 第三个参数的数组里，省去 `desk.register`。已注册过海湾信箱时，只需调用 `desk.open('inbox')`。桌面负责挂载信箱，转发焦点、显隐和语言变化。无需复制独立页的标题栏和初始化代码。

阅读时试着拖动右下角调整窗口大小。最小化或关闭窗口后重新打开，原实例保留选中邮件和阅读位置。仅在移除整个桌面时调用 `desk.destroy()`，它也会销毁已挂载的信箱。

## 改用自己的数据

下文的 `inbox` 是 `mountInbox` 返回的实例。桌面信箱若要改用自己的数据，在项目中复制一份注册对象，让它的 `mount(container, desk)` 返回 `BevelBay.mountInbox(container, {data, locale: desk.locale})`，桌面就能继续调用原有的生命周期方法。

- `currentId` 指定初始文件夹。数据包含目录 `nodes`（`id, parentId, label`）和邮件 `messages`（`id, folderId, subject, from, time, body`）。根目录用 `parentId: null`。ID 用稳定、唯一的非空字符串，时间用非空字符串。示例日期固定。目录名、主题、发件人和正文可以用纯文本或 `{en, 'zh-CN'}` 双语文本。目录名不带计数，正文用空行分段。
- 切换语言调用 `inbox.onLocaleChange(locale)`，替换数据调用 `inbox.setData({nodes, messages})`。ID 重复、目录成环、找不到父级或邮件所属文件夹时会抛错，保留原界面。当前目录消失时检查回退目录或空态。空文件夹清空正文，禁用阅读和翻页。单区阅读中的邮件消失时，回到列表。
- 在同一容器重复挂载会返回原实例。各实例分别维护选择和滚动位置。在桌面之外接入时，隐藏前调用 `inbox.onVisibility(false)`，重新可见时调用 `inbox.onVisibility(true)`，移除时调用 `inbox.destroy()`。
