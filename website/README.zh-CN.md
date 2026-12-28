# BevelBay 官网

[English](README.md) · 简体中文

## 构建与预览

在 BevelBay 仓库根目录运行以下命令。构建仅使用 Python 3.9 及以上版本的标准库，可离线完成。

```sh
python3 website/build.py
```

双击 `dist/website/index.html` 可直接体验。也可以运行下列命令，再用浏览器打开[本机预览](http://127.0.0.1:8000/)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/website
```

构建会把三个桌面、脚本、样式、图形和许可嵌入一个 HTML 文件。改动后请重新构建。[入口模板](index.html)通过相对路径引用仓库内的资源。直接双击模板时，浏览器可能阻止沙盒内的桌面加载脚本。离线体验请打开构建产物。

官网和 [Skill](../skills/bevelbay/SKILL.md) 分别构建。官网构建命令只生成首页，不会自动部署。

## 修改位置

| 内容 | 文件 |
| --- | --- |
| 页面结构、语言、主题与安装区 | [index.html](index.html)、[home.js](scripts/home.js)、[home.css](styles/home.css) |
| 像素海岸、电脑室与插盘开机 | [coast.js](scripts/coast.js)、[journey.js](scripts/journey.js)、[hardware.js](scripts/hardware.js)、[boot.js](scripts/boot.js) |
| 组件陈列室 | [components.js](scripts/components.js)、[components.css](styles/components.css) |
| 软盘通信、存档与关机 | [frame.js](demos/frame.js)、[taskbar.js](demos/taskbar.js) |
| 官网图形和共享组件 | [像素字标](assets/wordmark.svg)、[BevelBay 资源](../skills/bevelbay/assets) |

每个 Demo 都有独立的 `index.html`。在 `disk.js` 里维护盘面、名称、应用模型和双语提示词，通过 `bridge.js` 与官网通信。首页引入盘面脚本的顺序决定软盘和创作区选项的顺序。保留原有软盘 ID 可让直达链接继续生效。

- [Yi OS 98](demos/yi98/disk.js) 是个人主页。[个人资料](demos/yi98/profile.js)会写入网页，访客留言仅在本页保留。
- [Bay City 98](demos/baycity/disk.js) 包含城市经营游戏和六页图册。关机换盘前请手动保存。官网在浏览器本地保留一个城市存档，存储不可用时仅保留到刷新前。
- [WIN 98](demos/desktop98/disk.js) 是带应用和游戏的中文桌面。[WIN 98](demos/desktop98/playlist.js) 和 [Yi OS 98](demos/yi98/playlist.js) 都用在线音乐试听。外部网站、GitHub 数据和音乐试听需要联网。

## 浏览器检查

沿用仓库的 Node.js 和 Playwright Core 环境。首次配置时可用 Node.js 20 及以上版本执行 `npm ci` 和 `npm run browsers`。构建官网后，在仓库根目录用 POSIX Shell 执行离线检查。

```sh
for suite in integration components dos get-started yi98 baycity desktop98; do
  node "website/tests/$suite.cjs" || exit 1
done
```

默认使用 Chromium。可设置 `ENGINE=firefox` 或 `ENGINE=webkit` 切换引擎。[浏览器配置](../tests/browser.cjs)也支持指定可执行文件。检查本机 HTTP 预览时，可将 `WEBSITE_URL` 设为不带查询参数和锚点的预览地址。实际联网试听需在 Chromium 环境单独运行 `node website/tests/winamp.cjs`。
