<p align="center">
  <img src="skills/bevelbay/assets/brand/bevelbay.svg" width="88" height="88" alt="BevelBay 像素灯塔">
</p>

# BevelBay

[English](README.md) · **简体中文**

BevelBay 是一套复古网页设计系统。它的第一款主题 **Teal98** 能把个人主页变成 Windows 98 风格的桌面。「关于我」和「夏日相册」各有一扇窗口，可以随手拖到一边，也可以最小化到任务栏。

喜欢 Windows XP 的蓝色边框和圆角按钮？试试给[相册设置表单](skills/bevelbay/assets/examples/album-settings.html?lang=zh-CN)换上 [CobaltXP](skills/bevelbay/references/cobaltxp.zh-CN.md)，页面其他地方照旧。

组件用原生 HTML、CSS 和 JavaScript 写成。给现有网页添几个立体按钮，单用 CSS 就够了。也可以把 [BevelBay Skill](skills/bevelbay/SKILL.md) 交给编程助手，让它帮你搭个完整的主页。

[在线演示](https://syhasnoname.github.io/bevelbay/?lang=zh-CN) · [下载](https://github.com/syhasnoname/bevelbay/releases) · [Teal98 使用指南](docs/teal98.zh-CN.md) · [版本记录](CHANGELOG.md) · [参与开发](CONTRIBUTING.zh-CN.md) · [MIT](LICENSE)

![Teal98 桌面，关于我和夏日相册同时打开](docs/previews/desktop.png)

## 先玩玩夏日相册

解压源码，用浏览器打开 [showcase/index.html](showcase/index.html)。不用装依赖或启动服务器，断网也能玩。如果打开的是英文桌面，点任务栏上的 **中** 就能切到中文。

在「夏日相册」里点「下一张」，一辆红色电车正沿着海岸驶过。点任务栏上的 **EN**，相册左下角的 `晚霞.bmp` 变成了 `Sunset.bmp`，电车还在原地。

切回中文，点桌面上的灯塔「组件示例」，选「按钮」。按住「确定」，看看边框怎么凹下去。点「复制代码」获取 HTML。如果浏览器不允许访问剪贴板，手动复制选中的代码即可。配上 [theme.css](skills/bevelbay/assets/themes/teal98/theme.css) 就能在自己的网页里用。

- 在[个人主页的 HTML 文件](skills/bevelbay/assets/examples/index.html)里找到 `BevelBay.createHome`，修改 `name`、`bio` 和 `message`，就能换上你的名字、简介和留言。
- [在同一页试用两款主题](skills/bevelbay/assets/examples/album-pair.html?lang=zh-CN)。给个人相册改个名字，先别保存，切换主题看看。共享相册仍然使用 Teal98。还可以打开带标题栏和状态栏的 [CobaltXP 小工具](skills/bevelbay/assets/examples/album-tool.html?lang=zh-CN)，或[单独使用表单控件](skills/bevelbay/references/cobaltxp.zh-CN.md)。
- 打开 [CobaltXP 打印队列](skills/bevelbay/assets/examples/print-queue.html?lang=zh-CN)，选中任务 **102**，按 **Delete**。核对任务号，再决定取消还是移除。任务 **101** 的文件名和它一样。示例不会实际打印。
- 打开[Teal98 相册设置](skills/bevelbay/assets/examples/preferences.html)，选「倒序播放」，再点「开始预览」。设置只保存在当前页，刷新后恢复默认值。
- 在[照片说明编辑页](skills/bevelbay/assets/examples/states.html)里，只有编辑区用了 Teal98，页面其余部分保留原来的样式。想在自己的网页上试试，可以从[局部换肤指南](skills/bevelbay/references/controls.zh-CN.md)开始。
- 打开 [Teal98](skills/bevelbay/assets/examples/bookmarks.html?lang=zh-CN) 或 [CobaltXP](skills/bevelbay/assets/examples/bookmarks-xp.html?lang=zh-CN) 书签管理器。搜「字体」，选中第二条「像素字体」，再切到英文。名字变了，网址末尾仍是 `/han`。[列表与操作确认](skills/bevelbay/references/collections.zh-CN.md)介绍了两个页面如何共用这组控件。
- 在[照片工作台](skills/bevelbay/assets/examples/commands.html)里，选择**查看 → 下一张**，再从工具栏打开照片。[菜单栏与工具栏](skills/bevelbay/references/commands.zh-CN.md)介绍了如何让两个入口共用同一段操作逻辑。
- 在[相册目录](skills/bevelbay/assets/examples/folders.html)里，按方向键浏览「冬日」，再按 **Enter** 进入。想让自己的应用决定何时切换目录，可以参考[目录树指南](skills/bevelbay/references/tree.zh-CN.md)。
- 单独打开[文件管理器](skills/bevelbay/assets/examples/files.html)，或从[本地桌面](showcase/index.html)启动。预览照片时切换语言，返回后仍选中原文件。[接入指南](skills/bevelbay/references/files.zh-CN.md)介绍了这些控件如何配合。
- 打开[海湾信箱](skills/bevelbay/assets/examples/inbox.html?lang=zh-CN)，读到 M-06 中段后，收窄窗口、切换语言，看看能否接着读。也可以在[桌面](showcase/index.html?lang=zh-CN&app=inbox)里试，或看看[邮件搜索](skills/bevelbay/assets/examples/mail-search.html?lang=zh-CN)怎样给已有列表加一个阅读区。

示例会优先使用浏览器偏好的语言，默认用英文。在网址末尾加上 `?lang=zh-CN` 或 `?lang=en`，就能指定用简体中文或英文打开。

## 让编程助手搭个主页

BevelBay Skill 里有刚才用过的组件源码，也有写给编程助手的用法说明和示例。

使用 [Codex](https://developers.openai.com/codex/skills/) 时，把源码里的 `skills/bevelbay/` 整个文件夹复制到项目的 `.agents/skills/` 下。如果下载的是 Skill 压缩包，直接解压到这里就行。已有同名文件夹时，先检查有没有自己改过的文件，以免覆盖。

装好后，项目里应该能找到 `.agents/skills/bevelbay/SKILL.md`。如果助手能读取本地文件，也可以让它直接读源码里的 [skills/bevelbay/SKILL.md](skills/bevelbay/SKILL.md)。

> 用 $bevelbay 的 Teal98 主题给我做个简体中文个人主页。「关于我」和「夏日相册」各开一扇窗口，手机上能左右滑动翻照片。

自己改几句简介，再接着说。

> 再加个「随笔」窗口，放两篇短文。沿用原来的桌面和任务栏，别动我刚改好的简介。

做英文站也可以一直用中文沟通。

> 用 $bevelbay 给我做个英文主页，放上 About Me 和 Summer Album。继续用中文回复我。

如果同一页有两张相似的表单，可以直接点明要改哪一张。

> 用 $bevelbay 把收货地址表单换成 Windows XP 风格。账单地址表单和订单摘要保持原样。

想给自己的页面加一个控件？[续改指南](skills/bevelbay/references/changes.zh-CN.md)介绍了怎样复用已有功能、保留两轮请求之间的手动修改。

## 给现有按钮换个样式

把 [theme.css](skills/bevelbay/assets/themes/teal98/theme.css) 放在 HTML 文件旁边，保留[许可文件](LICENSE)。用 `.rui98` 包住要换样式的部分，页面里的其他按钮就不会跟着变。

```html
<link rel="stylesheet" href="./theme.css">
<div class="rui98">
  <button class="rui-btn" type="button">打开相册</button>
</div>
```

复选框、单选框、下拉框、进度条和分组框还需要在 `theme.css` 后加载 [forms.css](skills/bevelbay/assets/themes/teal98/forms.css)。照着[控件指南](skills/bevelbay/references/controls.zh-CN.md)给原有的 HTML 加上对应的类名，表单的校验和提交逻辑都可以保留。

<p>
  <img src="docs/previews/mobile.png" width="288" alt="手机上的夏日相册">
  <img src="docs/previews/preferences.png" width="288" alt="只为相册设置面板换肤的页面">
</p>

## 检查助手的改动

先用源码 ZIP 里的[示例记录](evals/benchmark/README.zh-CN.md#试算一条合成记录)试算。只需 Python 3.9+，离线就能看到报告怎样分开记录首稿失败和返修通过。

下面三组固定练习都用 **0.4.0 版 Skill** 来复现原有条件。要测试其他版本，可以用[通用计分器](evals/benchmark/README.zh-CN.md#准备真实输入)或逐对比较。

想知道助手撤回某次修改时能不能保留后来的手改？在源码中试试[邮件搜索固定题](evals/benchmark/mail.zh-CN.md)，再查看[计分方法](evals/benchmark/README.zh-CN.md)。

也可以试试[两道从零生成的任务](evals/benchmark/generation.zh-CN.md)，看看助手怎样搭建冲印计价器，再把目录树、列表和详情区组合成声音档案馆。

用[港口取件台](evals/benchmark/harbor.zh-CN.md)检查一次局部改造能否经受 Vite 构建、反复开关面板和两次单独撤回。

只改一个控件时，试试[对照周边布局](evals/benchmark/layout.zh-CN.md)。也可以给两个版本相同的请求，[逐对查看首稿](evals/benchmark/paired.zh-CN.md)。

熟悉固定题后，可以[留一组新题](evals/benchmark/holdout.zh-CN.md)，先核对试次是否符合计划，再分享各题的统计结果。

## 版本与许可

在 [0.8.0-alpha.3 内部预览](docs/releases/0.8.0-alpha.3.md#简体中文)里打开[海湾摄影社](tests/fixtures/album-host/demo.html?lang=zh-CN)，先给个人相册的按钮换个外观，再启用工具栏。用 Tab 分别走一遍两个相册，看看焦点停在哪里。共享相册的操作保持原样。

试试[海湾相册](docs/releases/0.8.0-alpha.2.md#简体中文)的 [Teal98 版](skills/bevelbay/assets/examples/bay-album.html?lang=zh-CN)或 [CobaltXP 版](skills/bevelbay/assets/examples/bay-album-xp.html?lang=zh-CN)。给两张同名的 `Bay.bmp` 写下不同的手记，再交换照片顺序。手记会跟着各自的照片走。

[0.8.0-alpha.1 内部预览](docs/releases/0.8.0-alpha.1.md#简体中文)提供 [CobaltXP](skills/bevelbay/assets/examples/toolbar-xp.html?lang=zh-CN) 和 [Teal98](skills/bevelbay/assets/examples/toolbar.html?lang=zh-CN) 两种独立工具栏。用左右键移到「收藏」，再按空格给照片加上星标。

[BevelBay 0.7.0](docs/releases/0.7.0.md#简体中文) 为 CobaltXP 新增单选列表和确认框。打开 [Teal98](skills/bevelbay/assets/examples/bookmarks.html?lang=zh-CN) 或 [CobaltXP](skills/bevelbay/assets/examples/bookmarks-xp.html?lang=zh-CN) 书签管理器，也可以复制[两套书签共存的测试页](tests/fixtures/bookmark-host/index.html?lang=zh-CN)，让编程助手只给个人书签和它的删除确认框换肤。

[BevelBay 0.6.0](docs/releases/0.6.0.md#简体中文) 新增 CobaltXP，适合表单和小工具。已有的 Teal98 页面无需改动。如果改过 Skill，请按 [0.7.0 升级说明](docs/releases/0.7.0.md#安装或从-060-升级)保留手改。

从 [BevelBay 0.5.0](docs/releases/0.5.0.md#简体中文) 起，源码 ZIP 中还提供了评测工具。

[0.4.0 发行说明](docs/releases/0.4.0.md#简体中文)介绍了离线示例、安装方法和已有定制的 0.3.0 站点如何升级。用过早期 Retro UI 预览版的用户可以参考[迁移说明](docs/teal98.zh-CN.md#从早期预览迁移)。

代码、文档和项目原创素材采用 [MIT 许可](LICENSE)。Copyright (c) 2026 BevelBay contributors.
