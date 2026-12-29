# Check BevelBay in a coding assistant

**English** · [简体中文](#简体中文)

Test Codex, Claude Code and Cursor separately. Use the same starting files, request and expected interactions for each client. Keep a private copy of each first draft before feedback.

## Before and after installation

1. Open a disposable project outside the source tree, with no bundled Skill or setup hints. Check the client's Skill list and run the natural request below before installation. If another copy is visible or used, isolate it or mark the comparison inconclusive. Leave personal settings intact.
2. Start from a clean copy of the original project. From the matching source root, replace `PROJECT` with the absolute path to the existing project and `DIR` with the client's project-relative Skill parent, such as `.agents/skills`. Stop on any error.

   ```sh
   python3 -B scripts/check_install.py "PROJECT" --skills-dir "DIR" --preflight
   python3 -B scripts/check_install.py "PROJECT" --skills-dir "DIR" --install
   python3 -B scripts/check_install.py "PROJECT" --skills-dir "DIR"
   ```

3. Open a fresh project chat. Capture whether the client lists BevelBay and which copy it points to. Record any reload or restart separately.

## Test each route

Start each route with a fresh chat and a fresh copy of the same installed project. Keep the task unchanged.

- **Natural** — Describe the desired retro UI and behavior without naming the Skill, theme, files or invocation command.
- **Named** — Add only the client's Skill selection or explicit name. Record the exact action.
- **Path** — Ask it to read `DIR/bevelbay/SKILL.md` first. Report this fallback separately.

Log native invocation separately from any read of the installed instructions before editing. If the client hides invocation, mark it unknown. For natural adoption, verify that the client loaded the Skill unprompted and the page actually uses its assets. Trace loaded files to the pinned source by relative path and SHA-256. Retain diffs for adapted files. A matching look or an assistant's claim alone proves neither invocation nor use.

Copy only the deliverable to a clean location. With a fresh browser profile and external network blocked, open it as intended. Check local resources, MIT notice, keyboard actions and visible state changes.

## Hand off and record

Make a manual edit after the first client's handoff. Save that snapshot. Give a different client the current project, handoff and one scoped follow-up in a new chat. Compare against the snapshot and retest offline. Only the requested change should appear. Check the manual edit and neighboring behavior.

Keep one row per attempt with date, client/version and interface, OS, model/settings, language, request and starting snapshot IDs, source revision or archive hash, install directory, route and evidence references. Record each check as **pass**, **fail**, **unknown** (evidence missing) or **not run** (give the reason). Preserve failures and report repairs separately. Redact private details before sharing.

## 简体中文

分别验证 Codex、Claude Code 和 Cursor。固定起始文件、请求和预期交互。反馈前单独保存每份首稿。

### 安装前后

1. 在源码树外打开一次性项目，起点不含 Skill 或安装提示。先查客户端的 Skill 清单，再用下方的自然请求做装前对照。若发现或用到了其他副本，隔离后重测，无法隔离则标记对照不确定。保留个人设置。
2. 另取原始项目的干净副本。在同版源码根目录运行以下命令。将 `PROJECT` 换成已有项目根目录的绝对路径，`DIR` 换成客户端在项目内使用的 Skill 相对父目录，如 `.agents/skills`。任何一步出错就停止。

   ```sh
   python3 -B scripts/check_install.py "PROJECT" --skills-dir "DIR" --preflight --lang zh-CN
   python3 -B scripts/check_install.py "PROJECT" --skills-dir "DIR" --install --lang zh-CN
   python3 -B scripts/check_install.py "PROJECT" --skills-dir "DIR" --lang zh-CN
   ```

3. 在项目中新开会话，记录客户端清单是否出现 BevelBay、指向哪份副本。重载或重启后的观察单列。

### 分开验证三种入口

每次另取同一已安装项目的干净副本，开新会话，保持任务内容一致。

- **自然请求**　只描述想要的复古界面和行为，不提 Skill、主题名、文件或调用命令。
- **点名调用**　只增加客户端的 Skill 选择操作或明确点名，记录具体做法。
- **路径兜底**　要求先读 `DIR/bevelbay/SKILL.md`，结果单列。

分开记录客户端的原生调用事件和修改前读取已安装指引的证据。客户端不展示调用时，该项记为未知。判定自然采用时，核实客户端自行加载了 Skill，且页面确实用了其中的资源。按相对路径和 SHA-256 对照实际加载的文件与锁定的源码，改编过的文件保留差异。仅凭外观相似或助手自述，无法证明调用或采用。

只复制交付物到干净位置。使用全新浏览器配置，阻断外网，按交付方式打开。检查本地资源、MIT 许可、键盘操作和可见状态变化。

### 交接与记录

第一个客户端给出交接说明后，手改一处并保存快照。在另一个客户端开新会话，提供当前项目、交接说明和一项局部续改请求。与手改后快照对照，离线复测。确认只有指定内容变化，手改和相邻功能均保留。

每次尝试记一行，含日期、客户端、版本及使用界面、系统、模型与设置、语言、请求和起点快照编号、源码提交或归档摘要、安装目录、调用方式与证据索引。逐项标记**通过**、**失败**、**未知**（证据不足）或**未运行**（写明原因）。保留失败，返修单列。分享前去掉私人信息。
