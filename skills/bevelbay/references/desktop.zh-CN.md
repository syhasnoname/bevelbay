# 用 Teal98 创建桌面

[English](desktop.md)

## 从个人主页开始

查看 [index.html](../assets/examples/index.html) 和 [home.js](../assets/examples/home.js)。复制离线主页需要的文件，保留相对 `assets/` 的目录结构。

- `themes/teal98/{theme.css,icons.js}`
- `components/{desktop.css,desktop.js}`
- `examples/{index.html,home.css,home.js,album.css,album.js,scenes.js}`
- 双语示例还需要 `locales/language.js`

在本地打开 `examples/index.html`。若把入口移到根目录，将引用改为 `themes/…`、`components/…`、`examples/…` 和 `locales/…`。在入口里替换个人资料。换用自己的图片时也要更新图片名称、描述和尺寸。

### 单语页面

按目标语言设置页面的 `lang`、标题和可访问名称。用一次初始化调用替换示例中的语言检测和启动代码。固定语言时可以省略语言脚本和切换按钮。以下 `root` 是已设置宽高的 `.rui98` 容器。

```js
const desk = BevelBay.createHome(root, {
  name: '小满',
  bio: '我喜欢用像素画海岸。',
  message: '天黑后，去找找那座灯塔。'
}, [], { locale: 'zh-CN' });
```

英文页面用 `'en'` 和英文文案。第三个参数是额外的应用列表，第四个才是选项。省略 `locale` 时保留旧项目默认的简体中文界面。

### 双语页面

沿用示例的[语言脚本](../assets/locales/language.js)和初始化方式，设置 `locale: BevelBay.pageLocale()` 和 `languageButton: true`。首次加载和 `onLocaleChange(locale)` 回调时都要同步页面语言、标题和可访问名称。分别测试 `?lang=en` 和 `?lang=zh-CN`。脚本优先读取网址中的语言，再检查浏览器偏好，未匹配时使用英文。

`name`、`bio` 和 `message` 各自可以是共用文本或双语对象，如 `{ en: 'I draw the sea.', 'zh-CN': '我喜欢画海。' }`。要替换当前桌面的文字，可在选项中传入 `messages: { en: { start: 'Go' }, 'zh-CN': { start: '菜单' } }`。用 `desk.t('start')` 读取当前文字，调用 `desk.setLocale('en')` 切换现有桌面的语言。

## 只嵌入桌面

给 `.rui98` 根容器设置宽高。先加载 `theme.css`、`desktop.css` 和应用样式，再依次加载普通脚本 `icons.js`、`desktop.js` 和应用逻辑。根节点挂载后调用 `const desk = BevelBay.createDesktop(root, { locale: 'zh-CN' })`，然后[注册应用](extend.zh-CN.md)。复用同一个实例，卸载时调用 `desk.destroy()`。

`width`、`height` 是窗口外框尺寸，`x`、`y` 可指定宽屏初始位置。工作区宽度不超过 560 像素时，桌面只显示活动窗口。可用 `compactHeight` 单独设置窄屏高度，默认沿用 `height`。桌面会限制窗口大小和位置，避开任务栏。
