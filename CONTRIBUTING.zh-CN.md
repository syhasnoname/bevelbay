[English](CONTRIBUTING.md) | **简体中文**

# 参与 BevelBay

欢迎修订译文、改进交互、设计新组件，也欢迎完善 Skill 指引，或[分享好用的提示词和示例](https://github.com/syhasnoname/bevelbay/issues/new)。

## <img src="docs/previews/teal98-about.png" width="26" alt=""> 反馈问题

[提交 Issue](https://github.com/syhasnoname/bevelbay/issues/new?template=bug.md) 时，请写明 BevelBay 版本、复现步骤、预期和实际结果。

- **界面或交互问题**　从哪个页面开始？用的是键盘、鼠标还是触屏？请注明浏览器、设备、页面宽度和语言。
- **AI 生成结果有误**　请附上去掉隐私信息的提示词和能复现问题的最小示例。如果问题出在后续修改中，也请说明哪些内容应该保留。

> **反馈示例**　我把「确定」改成了「保存」。后来让助手只撤回换肤，它把按钮名也改回了「确定」。

## <img src="docs/previews/teal98-folder.png" width="26" alt=""> 本地开发

```sh
git clone https://github.com/syhasnoname/bevelbay.git
cd bevelbay
```

在本地的 `skills/bevelbay/assets/examples/` 目录下，用浏览器打开[桌面示例](skills/bevelbay/assets/examples/index.html)（`index.html`）或[相册设置](skills/bevelbay/assets/examples/preferences.html)（`preferences.html`）。两个示例都能离线运行，无需安装依赖或启动服务器。

| 想改什么 | 从哪里看起 |
| --- | --- |
| 控件外观 | [组件清单](skills/bevelbay/references/components.md) · [Teal98](skills/bevelbay/assets/themes/teal98/) · [CobaltXP](skills/bevelbay/assets/themes/cobaltxp/) |
| 键盘操作与焦点 | [组件脚本](skills/bevelbay/assets/components/) · [桌面窗口](skills/bevelbay/assets/components/desktop.js) · [确认框](skills/bevelbay/assets/components/confirm.js) |
| 示例与译文 | [示例页面和脚本](skills/bevelbay/assets/examples/) · [语言切换](skills/bevelbay/assets/locales/language.js) |
| Skill 使用指引 | [SKILL.md](skills/bevelbay/SKILL.md) · [组件与依赖](skills/bevelbay/references/components.md#minimum-files--最少文件) · [新建与续改](skills/bevelbay/references/changes.zh-CN.md) |
| 官网 | [官网构建与测试说明](website/README.zh-CN.md) |

修改样式时，把 Teal98 限定在 `.rui98` 内，CobaltXP 限定在 `.rui-theme-cobaltxp` 内。主题根元素不能嵌套，同一个元素上也不能同时使用这两个类。用明确的类名选中控件，保留原生交互、表单校验和用户输入。

## 验证改动

**文档和译文**　对照中英文内容，打开改过的链接。修改使用说明时，请同步更新两个语言版本。

**界面和交互**　在宽屏和窄屏下检查中英文界面，留意文字截断、无障碍名称错误和键盘焦点丢失。切换语言后，相册应停在同一张照片，表单应保留已填内容。

> 把相册放映间隔改成 5 秒，保存前点 **EN**。**Interval** 应为 **5 sec**，状态为 **Unsaved changes**。

**Skill 指引**　改动前后用同一条提示词各试一次，记下助手选了哪些组件、改了哪些文件，有没有改到指定范围之外。

<details>
<summary><strong>运行浏览器测试</strong></summary>

在仓库根目录使用兼容 POSIX 的 Shell。浏览器测试需要 Node.js 20 或更高版本（推荐 22），打包还需要 Python 3.9 或更高版本。首次安装需要联网。

```sh
npm ci --ignore-scripts
npm run browsers
```

按需选择源码测试。第一条检查相册设置，第二条检查 Teal98 书签管理器，包括删除同名书签的情况。

```sh
node tests/preferences.cjs
node tests/bookmarks.cjs
```

要测试打包后的 Skill，选用下面任一条命令。[默认浏览器](tests/browser.cjs)是 Chromium。

```sh
npm test
ENGINE=firefox npm test
ENGINE=webkit npm test
```

`npm test` 会在 `dist/` 重新生成当前版本的 Skill 包，与源码比对后解压到临时项目，检查安装、组件接口、表单、桌面和窄屏布局等。

[桌面相册的横滑测试](tests/starter-desktop.cjs)只在 Chromium 中运行，使用模拟触控。报告触控结果时，请注明是模拟还是真机。

**本地浏览器与持续集成**

使用兼容 Playwright 的本地浏览器时，将 `BROWSER_PATH` 设为可执行文件的路径，`ENGINE` 设为对应的引擎。Linux 系统依赖见 [Playwright 持续集成指南](https://playwright.dev/docs/ci)。

要在自己的 Fork 上启用自动测试，可将 [GitHub Actions 模板](.github/test.yml.example)复制到 `.github/workflows/test.yml`。

</details>

## 提交 Pull Request

每个 PR 尽量只做一件事，按 [PR 模板](.github/PULL_REQUEST_TEMPLATE.md)说明改动和验证情况。

- **改了什么**　说明用户能看到的变化。如有相关 Issue，请附上链接。界面改动可附宽屏和窄屏截图。
- **如何验证**　列出实际运行的命令、测试过的浏览器和语言、结果及未测项。

新增素材请注明作者、来源和许可。新增需要分发的文件时，请核对[打包清单](scripts/pack.py)。

<a id="生成分发文件"></a>

<details>
<summary><strong>生成分发文件与发行检查</strong></summary>

以下操作都在本地完成，不会对外发布。打包时请排除本机路径、私有配置和旧测试输出。

**核验已有发行包**时，直接运行 `python3 scripts/verify_release.py`。请勿添加 `--build` 或先运行打包命令，以免覆盖原件。

**重新打包并核对文件**时，运行以下命令，无需浏览器。

```sh
python3 scripts/pack.py --source
python3 scripts/verify_release.py --files-only
```

第一条命令在 `dist/` 生成三份 ZIP。第二条命令将它们与当前工作区比对，核验发行附件，再从源码包重建并逐字节比对。

- **Skill 包**中的 `bevelbay/` 可解压到项目的 `.agents/skills/` 下。
- **源码包**包含 Skill、官网源码、文档、开发工具和测试。
- **静态站点包**用于单独部署。将 `*-site.zip` 解压到网站目录，保持 `index.html`、`skills/` 和 `LICENSE` 同级。

发行附件位于 `dist/release/v<version>/`，包含 Skill 包、源码包和 `SHA256SUMS`。在 Linux 上可进入该目录运行 `sha256sum -c SHA256SUMS`。

**重新打包并执行完整检查**时，先安装浏览器，再运行 `python3 scripts/verify_release.py --build`。

完整检查会为 Chromium、Firefox 和 WebKit 分别解压一份干净的源码，运行组件和离线官网测试，并从 `/` 和 `/bevelbay/` 访问打包后的站点。脚本还会核对双语文档、本地链接、许可与版本号，逐字节比对重建的归档和附件。

用 `--engine firefox` 可只测一个引擎。已有完整 npm 缓存时可用 `--offline` 离线安装。脚本将 JSON 报告写入 `dist/checks/`，失败时返回非零退出码。

</details>

## 许可证

BevelBay 的代码、文档和原创素材采用 [MIT 许可证](LICENSE)。

[返回项目首页](README.zh-CN.md)
