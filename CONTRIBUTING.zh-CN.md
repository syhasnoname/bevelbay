# 参与 BevelBay

[English](CONTRIBUTING.md) · **简体中文** · [项目首页](README.zh-CN.md)

欢迎反馈问题、修订译文或贡献小示例。尤其欢迎提供文字截断、键盘焦点、触摸操作和编程助手误改已有网页的复现步骤。

## 从哪里开始

用浏览器打开 [showcase/index.html](showcase/index.html)，即可离线试用组件。

- [主题与像素图标](skills/bevelbay/assets/themes/teal98/)控制外观。样式应限定在 `.rui98` 内，控件使用显式类名。
- [桌面组件](skills/bevelbay/assets/components/)负责窗口位置、层级、可见性与焦点。
- [页面语言工具](skills/bevelbay/assets/locales/language.js)处理初始语言和切换按钮。[示例](skills/bevelbay/assets/examples/)展示整页桌面与独立设置表单。
- [Skill 入口](skills/bevelbay/SKILL.md)和[参考资料](skills/bevelbay/references/)帮助编程助手按任务选取文件。

保留原生控件、表单校验和用户内容。改动界面后，分别在宽屏和窄屏检查英文与简体中文。试试在相册打开或表单尚未保存时切换语言，核对按钮文字、键盘焦点和可访问名称。

## 运行测试

打包需要 Python 3.9 或更高版本。浏览器测试还需要 Node.js 20 或更高版本，建议使用 Node.js 22。在项目根目录用兼容 POSIX 的终端执行以下命令。

```sh
npm ci --ignore-scripts
npm run browsers
npm test
ENGINE=firefox npm test
ENGINE=webkit npm test
```

首次安装依赖和浏览器时需要网络。如有兼容 Playwright 的本地浏览器，可用 `BROWSER_PATH` 指向可执行文件，并用 `ENGINE` 选择对应引擎。Linux 系统依赖见 [Playwright 持续集成指南](https://playwright.dev/docs/ci)。

`npm test` 先打包并比对文件，再把 Skill 解压到临时项目中测试接口、桌面和表单。脚本还会从源码打开展示页，验证代码复制和窄屏布局。测试页面离线运行。默认使用 Chromium，横滑手势也由该引擎验证。请注明触摸测试使用了模拟环境还是真机。

项目提供了 [GitHub Actions 测试模板](.github/test.yml.example)。如果想在自己的 Fork 上自动运行测试，可将模板复制到 `.github/workflows/test.yml`。

## 生成分发文件

```sh
python3 scripts/pack.py --source
python3 scripts/verify_release.py --files-only
```

第一条命令在 `dist/` 生成三份 ZIP。第二条命令逐一比对压缩包与当前项目文件，并核验发布附件。

- **Skill 包** — 将其中的 `bevelbay/` 目录解压到项目的 `.agents/skills/` 下。
- **源码包** — 包含 Skill、展示页、文档、开发工具和测试。
- **静态站点包** — 将 `*-site.zip` 解压到网站目录，保持 `index.html` 与 `skills/`、`guide.js`、`guide.css` 和 `LICENSE` 同级。

发布附件在 `dist/release/v<version>/`，包含 Skill 包、源码包和 `SHA256SUMS`。在 Linux 上可进入该目录运行 `sha256sum -c SHA256SUMS`。静态站点包单独用于部署。

安装浏览器后，运行 `python3 scripts/verify_release.py --build` 完成整套发布检查。脚本为每个引擎分别解压源码，验证组件和展示页，再从 `/` 和 `/bevelbay/` 两个路径访问打包后的站点。检查还包括双语文档、许可、本地链接和版本号，以及重建归档与附件的逐字节比对。

检查已有发行包时请省略 `--build`，以免覆盖原件。加 `--files-only` 仅检查文件和重建结果，`--engine firefox` 指定单个浏览器引擎，`--offline` 使用 npm 本地缓存。JSON 报告写入 `dist/checks/`，失败时返回非零退出码。以上命令均不会对外发布。

新增文件时请检查[打包清单](scripts/pack.py)。避免将本机路径、私有配置或旧测试输出放进分发文件。

## 提交改动

尽量让一次提交集中解决一个问题。说明用户能观察到的变化、测试结果和尚未验证的环境。界面调整可附桌面和手机宽度的截图。更新使用说明时请同步英文和简体中文版。

新素材请记录作者、来源和许可。代码、文档和项目原创素材按仓库的 [MIT 许可](LICENSE) 共享。
