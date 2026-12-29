# 用 Teal98 或 CobaltXP 创建桌面

[English](desktop.md)

## 从个人主页开始

离线打开 [Teal98](../assets/examples/index.html) 或 [CobaltXP](../assets/examples/index-xp.html) 体验「关于我」和「夏日相册」。只用窗口管理时可[单独嵌入桌面](#只嵌入桌面)。XP 入口还注册了[文件管理器](files.zh-CN.md)和[海湾信箱](inbox.zh-CN.md)，从开始菜单或快捷方式打开。

保留相对 `assets/` 的路径。先复制下表中所选主题的四份桌面文件，再按对应 HTML 中的顺序接入主页资源。

- 两页共用 `examples/{album.css,home.css,scenes.js,album.js,home.js}` 和 `locales/language.js`。
- Teal98 入口为 `examples/index.html`。
- XP 入口为 `examples/index-xp.html`。在 `home.css` 之后加载 [home-xp.css](../assets/examples/home-xp.css)。保留草地背景时还需示例中的画布和 [album-meadow.js](../assets/examples/album-meadow.js)。

完整 XP 桌面按 [index-xp.html](../assets/examples/index-xp.html) 的顺序复制全部引用，`createHome` 第三个参数保留 `[BevelBay.fileManager, BevelBay.bayMail]`，不要重复注册。新建纯个人主页时用 `[]` 和上列资源，省去两款应用的样式、数据、控制器及额外的工具布局、列表、树、菜单栏和工具栏资源。相册仍需 `scenes.js`。

若把入口移到根目录，将引用改为 `themes/…`、`components/…`、`examples/…` 和 `locales/…`。在自己的副本里替换示例资料。换用自己的图片时也要更新图片名称、描述和尺寸。

### 单语页面

按目标语言设置页面的 `lang`、标题和可访问名称。固定语言时省略语言脚本和切换按钮。用一次 [createHome](../assets/examples/home.js) 调用替换示例中的语言检测和启动代码。下例用已设置宽高的 Teal98 根。**改用 XP 时**，根用 `.rui-theme-cobaltxp`，第四个参数换为 `{ locale: 'zh-CN', iconProvider: BevelBay.xpIcon }`。

```js
const desk = BevelBay.createHome(root, {
  name: '小满',
  bio: '我喜欢用像素画海岸。',
  message: '天黑后，去找找那座灯塔。'
}, [], { locale: 'zh-CN' });
```

英文页面用 `'en'` 和英文文案。第三个参数是额外的应用列表，只改现有桌面的语言时保留原列表。第四个是选项。省略 `locale` 时保留旧项目默认的简体中文界面。

### 双语页面

沿用示例的[语言脚本](../assets/locales/language.js)和初始化方式。XP 的选项中保留 `iconProvider: BevelBay.xpIcon`。设置 `locale: BevelBay.pageLocale()` 和 `languageButton: true`。首次加载和 `onLocaleChange(locale)` 回调时都要同步页面语言、标题和可访问名称。分别测试 `?lang=en` 和 `?lang=zh-CN`。脚本优先读取网址中的语言，再检查浏览器偏好，未匹配时使用英文。

`name`、`bio` 和 `message` 各自可以是共用文本或双语对象，如 `{ en: 'I draw the sea.', 'zh-CN': '我喜欢画海。' }`。要替换当前桌面的文字，可在选项中传入 `messages: { en: { start: 'Go' }, 'zh-CN': { start: '菜单' } }`。用 `desk.t('start')` 读取当前文字，调用 `desk.setLocale('en')` 切换现有桌面的语言。

## 只嵌入桌面

给每个根容器设置宽高。表中路径相对 `assets/`，选一行依次加载四个文件。应用样式放在桌面样式之后。复制文件时保留 [MIT 许可和署名](../LICENSE)。

| 主题根 | 样式 | 脚本 |
| --- | --- | --- |
| Teal98 `.rui98` | `themes/teal98/theme.css` → `components/desktop.css` | `themes/teal98/icons.js` → `components/desktop.js` |
| CobaltXP `.rui-theme-cobaltxp` | `themes/cobaltxp/theme.css` → `themes/cobaltxp/desktop.css` | `themes/cobaltxp/icons.js` → `components/desktop.js` |

根节点挂载后按主题选择一种调用，再[注册应用](extend.zh-CN.md)。

- Teal98 · `const desk = BevelBay.createDesktop(root, { locale: 'zh-CN' })` 默认使用 `BevelBay.icon`。
- XP · `const desk = BevelBay.createDesktop(root, { locale: 'zh-CN', iconProvider: BevelBay.xpIcon })` 须显式指定 XP 图标函数。

创建 XP 桌面前先确认 `BevelBay.xpIcon` 是函数。若它是 `undefined`，同页又已加载 Teal98 图标，桌面可能直接用默认的 Teal98 图标。核对实际加载的 `desktop.js` 是否支持 `iconProvider`，个人主页还要检查 `album.js` 是否使用 `desk.icon`。安装包或工程若缺少支持，保留原页，说明缺口，获准后再升级共享文件。

同页两套桌面使用独立的根，公共脚本只加载一次，按实例调用 `desk.icon`。在同一根上再次调用 `createDesktop` 会返回原实例，沿用首次指定的图标函数。复用实例，宿主卸载时调用 `desk.destroy()`。

`width`、`height` 是窗口外框尺寸，`x`、`y` 可指定宽屏初始位置。工作区宽度不超过 560 像素时，桌面只显示活动窗口。可用 `compactHeight` 单独设置窄屏高度，默认沿用 `height`。桌面会限制窗口大小和位置，避开任务栏。
