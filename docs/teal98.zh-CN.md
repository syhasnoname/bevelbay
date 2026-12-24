# 使用 Teal98

[English](teal98.md) · **简体中文** · [项目首页](../README.zh-CN.md)

Teal98 是 BevelBay 的首款主题，内置英文和简体中文。页面使用普通脚本，公共入口为 `window.BevelBay`。所有示例都可离线打开。

## 按需选择文件

以下路径相对 [Skill 的 assets 目录](../skills/bevelbay/assets/)。使用时保留 [LICENSE](../LICENSE)。

| 需求 | 所需资源 |
| --- | --- |
| 基础按钮、输入框或面板 | `themes/teal98/theme.css` |
| 单选、复选、下拉、进度和分组 | 在基础主题后加载 `themes/teal98/forms.css` |
| 单独使用像素图标 | `themes/teal98/icons.js`，例如 `BevelBay.icon('album', 32)` |
| 固定语言的桌面 | 基础主题、`components/desktop.css`、图标脚本和 `components/desktop.js` |
| 双语主页 | 按[桌面接入指南](../skills/bevelbay/references/desktop.zh-CN.md)复制示例与依赖，包括 `locales/language.js` |
| 追加应用 | 在[已有实例上注册](../skills/bevelbay/references/extend.zh-CN.md)一次 |

## 最小桌面

将下面的 HTML 存到复制出的 `assets/` 目录内，用浏览器打开即可拖动、最小化和恢复窗口。固定语言无需加载语言切换脚本。

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>海湾留言</title>
<link rel="stylesheet" href="themes/teal98/theme.css">
<link rel="stylesheet" href="components/desktop.css">
<body style="margin:0">
<main class="rui98" id="desktop" style="height:100vh;height:100dvh"></main>
<script src="themes/teal98/icons.js"></script>
<script src="components/desktop.js"></script>
<script>
  const root = document.querySelector('#desktop');
  const desk = BevelBay.createDesktop(root, { locale: 'zh-CN' });
  desk.register({
    id: 'welcome', title: '海湾留言', icon: 'notes', width: 340, height: 180,
    mount(container) {
      const message = document.createElement('p');
      message.textContent = '退潮前，记得去灯塔看看。';
      container.append(message);
    }
  });
  desk.open('welcome');
</script>
</body>
</html>
```

同一根节点重复初始化会返回原实例。最小化或关闭后重开会保留内容。卸载时调用 `desk.destroy()` 释放资源。刷新页面后状态重置。

桌面宽度不超过 560 像素时只显示活动窗口，可用任务栏切换。按 Shift 加方向键移动窗口，输入框仍保留文字选择操作。相册支持左右方向键、横滑和定时放映，Esc 可收起菜单或暂停。

## 切换语言

[展示页](../showcase/index.html)、[个人主页](../skills/bevelbay/assets/examples/index.html)和[相册设置](../skills/bevelbay/assets/examples/preferences.html)启动时先读取网址中的 `?lang=en` 或 `?lang=zh-CN`。若未指定有效语言，按顺序匹配浏览器的首选语言。英文及其地区变体使用 `en`，中文及其地区变体使用简体中文 `zh-CN`。都未匹配时显示英文。

任务栏或设置页顶部的 **中** 和 **EN** 表示切换目标，按钮的语言、提示和可访问名称也指向该语言。用 Tab 聚焦后按回车或空格即可切换。切换保留窗口、当前照片和表单编辑，刷新后会重新选择初始语言。

在上例的内联脚本前加上 `<script src="locales/language.js"></script>`，再将内联脚本内容替换为以下代码。

```js
const root = document.querySelector('#desktop');
const locale = BevelBay.pageLocale();
function updatePage(lang) {
  document.documentElement.lang = lang;
  document.title = lang === 'en' ? 'Bay Notes' : '海湾留言';
}
updatePage(locale);
const desk = BevelBay.createDesktop(root, {
  locale, languageButton: true, onLocaleChange: updatePage,
  messages: {
    en: { start: 'Menu', noteBody: 'Visit the lighthouse before the tide goes out.' },
    'zh-CN': { start: '菜单', noteBody: '退潮前，记得去灯塔看看。' }
  }
});
desk.register({
  id: 'welcome', title: d => d.locale === 'en' ? 'Bay Notes' : '海湾留言',
  icon: 'notes', width: 340, height: 180,
  mount(container, d) {
    const message = document.createElement('p');
    container.append(message);
    function render() { message.textContent = d.t('noteBody'); }
    render();
    return { onLocaleChange: render };
  }
});
desk.open('welcome');
```

- 调用 `desk.setLocale('en')` 或 `desk.setLocale('zh-CN')` 可切换现有桌面。`desk.locale` 是当前语言。省略 `locale` 的旧桌面仍默认使用简体中文。
- 自定义应用的 `title` 和短标签 `label` 可用字符串或接收桌面实例的函数。`mount` 首次绘制内容后返回 `onLocaleChange(locale)` 以更新文字。页面级的 `options.onLocaleChange(locale)` 也只在语言变化时触发。首次加载时请主动设置页面语言、标题和可访问名称。
- `messages` 可为当前实例覆盖内置文案或添加新键。`desk.t(key)` 优先使用当前语言的自定义文案，再查内置文案，然后依次回退到英文自定义文案、英文内置文案和键名。
- 指定其他语言时，若 `messages` 中没有完全匹配的语言标签，则回退到英文。内置切换器只在英文和简体中文之间切换，其他语言的完整翻译和排版需自行验证。
- `BevelBay.createHome(root, profile, extraApps, options)` 的第四个参数接收相同配置。资料中的 `name`、`bio`、`message` 可以是共用字符串，也可以按语言提供，例如 `{ en: 'Alex', 'zh-CN': '小艾' }`。资料缺译时依次查找英文和简体中文。

## 从早期预览迁移

升级到双语主页时，请将 [locales/language.js](../skills/bevelbay/assets/locales/language.js) 与新版组件和示例一起复制，保留相对目录结构。

| 曾用入口 | 新入口 |
| --- | --- |
| `$retro-ui`、`skills/retro-ui` | `$bevelbay`、`skills/bevelbay` |
| `assets/themes/win98/` | `assets/themes/teal98/` |
| `window.RetroUI` | `window.BevelBay` |
| `.rui98`、`.rui-*` 和 `--rui-*` | 保持原名 |

已运行的旧项目可以原样保留。升级时先备份用户改动，替换运行资源并更新引用。另一种方式是把新主题文件复制到旧项目原有的主题目录，保留原 HTML 的相对路径。不要覆盖资料、文章和自定义应用。新版包只含一套主题目录。

旧脚本名作为兼容别名保留。若宿主已有两个互相独立的全局对象，组件挂载在 `BevelBay` 上，原有的 `RetroUI` 不会被重写。一个页面只加载一份桌面脚本。

## 素材与范围

- [灯塔标志](../skills/bevelbay/assets/brand/bevelbay.svg)为 32 × 32 网格的项目原创 SVG。展示页与 Skill 共用。
- [8 个像素图标](../skills/bevelbay/assets/themes/teal98/icons.js)共有 17 张手绘网格，使用 SVG 输出。装饰图标需配可见文字或可访问名称。
- [三幅海景](../skills/bevelbay/assets/examples/scenes.js)及[草帽白猫](../skills/bevelbay/assets/examples/home.js)使用 Canvas 绘制。[设置页](../skills/bevelbay/assets/examples/preferences.html)包含三幅原创 SVG 缩略图。
- [基础主题](../skills/bevelbay/assets/themes/teal98/theme.css)使用系统字体回退，未分发字体、操作系统资源或第三方图标。Teal98 是独立设计的复古网页主题。
- 上述项目原创素材、代码和文档适用同一份 [MIT 许可](../LICENSE)。测试工具与浏览器单独安装，不随 Skill 分发。
