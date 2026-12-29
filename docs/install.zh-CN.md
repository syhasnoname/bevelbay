# 安装 BevelBay，做第一个应用

[English](install.md) · **简体中文**

以下命令适合空项目。已有项目先查[客户端的 Skill 目录](#实测过哪些安装位置)、共享目录 `.agents/skills/` 和项目根目录的 `skills-lock.json`。发现同名副本、手改文件或 BevelBay 锁记录就停下，先[核对已有安装](#已有项目与离线安装)。

## 1. 在项目根目录安装

离线安装请用[同版源码包](#已有项目与离线安装)。安装公开仓库**默认分支**上的 Skill 时，在终端运行以下命令。

```sh
npx skills add syhasnoname/bevelbay
```

要固定到 **v1.2.0**，请在标签公开后改用下面这条。两条只选一条。

```sh
npx skills add syhasnoname/bevelbay@v1.2.0 --skill bevelbay
```

我们在 Node.js 22.21.1 上用 `skills@1.13.1` 实测了默认分支和 `v1.0.0` 标签的安装。该版安装工具要求 Node.js 22.20.0 或更高版本。

1. 如果 npm 询问是否下载工具，核对包名 `skills`。在安装向导里选用到的编程助手，范围选 **Project**。可保留默认链接方式。
2. 确认目标路径后再安装。不要加 `--yes`，遇到覆盖提示就取消。额外推荐的 `find-skills` 可以跳过。
3. 找到实际安装的 `bevelbay/SKILL.md`，核对 `skills-lock.json` 中的来源、提交号和指定的标签。取消也可能返回退出码 0。

## 2. 在新对话里选中 BevelBay

在同一项目新开对话，先看 Skill 列表。Codex 可输入 `$bevelbay`，Claude Code 或 Cursor 可输入 `/` 查找 `bevelbay`。以当前客户端显示的选项为准。

如果列表只显示名称或没有匹配项，先核对项目根目录和链接指向。文件齐全就不用重装。把下面的路径换成实际安装位置，请助手先读入口。

> 只读 `.agents/skills/bevelbay/SKILL.md`，不要改动项目。

## 3. 做一个计数器

```text
用 BevelBay 的 Teal98 主题做一个跳绳计数器。打开时显示 0，
每点一次「加 10」就多记 10 下，点「清零」回到 0。
放在 counter 文件夹里，断网也能直接打开 index.html。
```

只把 `counter/` 复制到项目外，断网打开其中的 `index.html`。点两次「加 10」，应显示 20。用 Tab 选中「清零」，按空格，应回到 0。

## 已有项目与离线安装

用同版 `SHA256SUMS` 核对压缩包，解压到项目外的新目录。不要往已有安装目录里解压。发现手改时，把原副本备份到客户端搜索路径之外，比对后再决定如何合并。

**手动安装**　v1.2.0 发行附件公开后，从[发行页](https://github.com/syhasnoname/bevelbay/releases/tag/v1.2.0)下载 `bevelbay-1.2.0.zip`。首次安装且确认无冲突后，把完整的 `bevelbay/` 文件夹复制到客户端的项目级 Skill 目录，核对其中的 `SKILL.md`。

**使用源码包离线安装**　同版附件公开后，解压 `bevelbay-1.2.0-source.zip`。在 `bevelbay-1.2.0/` 目录中运行 Python 3.9 或更高版本。把 `PROJECT` 换成已有项目的绝对路径。v1.0.0 的检查工具只支持文件比对。

从 1.1.0 升级时，请先看[迁移和回滚说明](releases/1.2.0.md#简体中文)，分别核对安装目录和页面里的资源。

默认父目录为 `.agents/skills`。换目录时每条命令都加同一参数，例如 `--skills-dir .cursor/skills`，末尾不加 `bevelbay/`。

**首次安装**时逐条执行，遇错即停。预检只检查所选父目录、共享目录和项目锁记录。安装时脚本会再次检查，不改写锁文件。成功后按末行路径[在新对话里找到 Skill](#2-在新对话里选中-bevelbay)。

```sh
python3 -B scripts/check_install.py "PROJECT" --preflight --lang zh-CN
python3 -B scripts/check_install.py "PROJECT" --install --lang zh-CN
```

**已有副本**只运行下面这条只读命令。脚本会按同版源码比对预期文件。如果安装目录是链接，请核对链接指向的实际副本。

```sh
python3 -B scripts/check_install.py "PROJECT" --lang zh-CN
```

## 为什么反复提示授权？

npm 下载工具、安装器写入项目、助手读取或修改文件都可能单独询问。先看是哪一步，只批准本次任务需要的操作。若同一步反复出现，先取消，核对工作目录、已写入的文件和锁记录。已装好就新开对话，不要反复安装或开启全局自动批准。

## 实测过哪些安装位置？

| 客户端 | 测试项目中的安装位置 | 实测范围 |
| --- | --- | --- |
| Codex | `.agents/skills/bevelbay/` | 读到指引，生成应用并在新对话里续改 |
| Claude Code | `.claude/skills/bevelbay/` | Skill 和斜杠命令清单可见，未完成调用验证 |
| Cursor | `.cursor/skills/bevelbay/` | 看到候选项，点名后完成局部续改，未确认读取路径或独立生成 |

安装方式会影响路径。此前用 `skills@1.13.0` 同时选择三者并保留默认链接时，Codex 和 Cursor 共用 `.agents/skills/bevelbay/`，Claude Code 的目录链接到这里。列表可见或读到文件都不能证明客户端会自动调用 Skill。
