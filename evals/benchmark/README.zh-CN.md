# BevelBay 评测计分

[English](README.md) · **简体中文** · [试一试邮件搜索固定题](mail.zh-CN.md)

用 Python 3.9 或更高版本运行 [score.py](score.py)。程序读取 UTF-8 JSON 文件，核对记录，将 Markdown 或 JSON 报告写到标准输出。只需 Python 标准库，可离线运行。

## 试算一条合成记录

将以下内容保存为 `session.json`。示例里，助手在首稿中误改了指定范围之外的内容，返修一次后通过，随后又按要求撤回了最初的改动。首稿仍计为失败。

```json
{
  "schema": 1,
  "samples": [{
    "source": "synthetic", "track": "fixed", "suite": "demo",
    "task_id": "panel", "sample_id": "01", "session_id": "demo-01",
    "areas": ["C", "D", "E", "F"], "independent": true,
    "model": "example", "effort": "high", "manual": "scripted",
    "skill_version": "example", "skill_zip": null,
    "skill_sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "evidence": ["fixture"],
    "first_pass": false, "repairs": 1, "final_pass": true, "choice_ok": true,
    "steps": [
      {"id": "add", "kind": "change", "unexpected": true, "kept": false,
       "exact": "na", "evidence": ["diff-1"]},
      {"id": "remove", "kind": "undo", "target": "add", "unexpected": false,
       "kept": true, "exact": true, "evidence": ["comparison-2"]}
    ]
  }]
}
```

在源码根目录运行以下任一命令。默认输出英文报告。可选 `--lang en`、`--lang zh-CN` 或 `--json` 之一。

```sh
python3 evals/benchmark/score.py session.json
python3 evals/benchmark/score.py session.json --lang zh-CN
python3 evals/benchmark/score.py session.json --json
python3 evals/benchmark/test_score.py -v
```

预期有一个合成会话、两次请求，首稿通过 0/1，结案通过 1/1。两次请求中有一次越界，撤回结果与对照一致。[测试](test_score.py)还覆盖了三个会话各四次请求的情形。

## 准备真实输入

顶层对象包含整数 `schema`，值为 1，以及数组 `samples`。上例字段均需填写，只有撤回需要 `target`。其他元数据放入证据文件。每个原始会话一条记录，将首次请求及后续请求依次写入 `steps`，每次记录首次交付的结果。换浏览器、手改、返修和重复验证只增加证据，不增加会话数或请求数。

- **编号**。用 `session_id` 跨批标识唯一会话，用 `sample_id` 在批次 `suite` 内标识唯一样本。多个会话做同一题时沿用 `task_id`。固定批次内每道题的题面、起始文件、语言、环境、判据、允许改动、保护项和返修预算。规则变化时更换批次编号。
- **来源**。`source` 用 `real` 表示真实试验，`synthetic` 表示合成反例。`track` 用 `fixed` 表示已知的固定回归题，`holdout` 表示包和判据冻结前不公开的留出题，`replay` 表示历史回放。回放沿用原编号。新试验须使用无历史的独立会话并填写 `independent: true`。历史记录可注明非独立或未知。
- **条件**。填写实际模型 `model`、推理档位 `effort`、版本 `skill_version` 和手改来源 `manual`。无手改用 `none`，脚本模拟用 `scripted`，真人编辑用 `human`，未知用 `null`。`areas` 中各项只填一次。A 从零生成，B 组件组合，C 局部改造，D 连续修改，E 保留手改，F 精确撤回，G 复杂环境。
- **文件**。以输入 JSON 所在目录为起点，使用正斜杠分隔的相对路径。程序拒绝绝对路径、`..` 及指向目录外的符号链接。真实记录的 `skill_zip` 指向实际安装时使用的压缩包，`skill_sha256` 填写它的 64 位小写十六进制 SHA-256 摘要。会话和每一步都需要非空 `evidence` 数组，列出现有文件或目录，涵盖题面、安装记录、交接、快照与检查结果。合成记录用 `skill_zip: null`、测试摘要和证据说明。
- **历史记录**。只有历史回放允许模型、档位或版本未知。真实回放若缺少原包，把路径和摘要都填为 `null`。条件未知或未确认独立的记录逐条单列。
- **请求**。每步的 `id` 在本会话中唯一。新页面首次请求用 `new`，修改用 `change`，选择性撤回用 `undo`。撤回目标填先前新建或修改请求的 ID。成功撤回后不能再撤同一目标。独立制作对照时，从起始副本出发，重放其余改动，包含后来插入的手改。

## 阅读报告

检查结果用 JSON 布尔值，缺测用 `null`，不适用用 `"na"`。后两项单独计数，均不进入已测分母。分母为零时 JSON 输出 `null`，Markdown 显示破折号。没有证据时不能推定通过。

| 指标 | 分子 | 已测单位 |
| --- | --- | --- |
| 首稿通过率 | 返修前第一次交付的 `first_pass` 为真的次数 | 初始任务 |
| 平均返修次数 | `repairs` 之和，次数用非负整数，未知用 `null` | 已知返修次数的初始任务，含零次 |
| 非预期修改率 | `unexpected` 为真的次数，每次请求只要有一处越界就计入 | 修改与撤回请求 |
| 手改保留率 | `kept` 为真的次数，要求全部受保护手改都保留 | 已有手改需保护的请求 |
| 精确撤回成功率 | `exact` 为真的次数，要求文件路径和每个字节都与对照一致 | 撤回请求 |
| 组件与依赖选择正确率 | `choice_ok` 为真的次数，包含正确复用已有组件和依赖 | 需要选件的初始任务 |

无需选件时 `choice_ok` 填 `"na"`，新建页面的 `unexpected`、无手改需保护时的 `kept` 和非撤回请求的 `exact` 也填 `"na"`。返修只计针对初始任务的纠错请求。`final_pass` 单列初始任务的结案结果。首稿通过不能同时有返修或选件失败。首稿失败且返修为零时不能登记结案通过。

若首次请求（`steps[0]`）越界（`unexpected: true`）或丢失受保护的手改（`kept: false`），即使返修成功也应记录 `first_pass: false`。这两种情况下，计分器都会拒绝 `first_pass: true`。后续请求的失败记在对应步骤，保留原首稿结果。

报告按来源、题组、批次、题号、覆盖项、模型、档位、手改方式、独立性、Skill 版本和完整摘要分组。完全相同的重复记录列在 `duplicates` 中，只计一次。编号冲突、无效记录或包摘要变化会中止计分并报错。计分成功的报告可以包含失败项。JSON 的 `groups[].metrics` 提供计数与比率，`groups[].observations` 列出各会话和步骤的失败、缺测及证据。对照两份报告前先核实输入摘要。

计分器核对路径和包摘要。证据内容、会话来源与题目判定需要另行复核。报告含编号和证据路径，对外分享前请清除私有信息，确认可公开的范围。

## 准备固定题的 Skill 包

应用生成、邮件搜索和港口取件台共用同一份 v0.4.0 安装包。已有原版 `bevelbay-0.4.0.zip` 的话，直接把各题 `init` 命令中的 ZIP 路径换成它的实际位置。

首次准备时，下载 [v0.4.0 标签的源码 ZIP](https://github.com/syhasnoname/bevelbay/archive/refs/tags/v0.4.0.zip)，将其中的 `bevelbay-0.4.0/` 解压到当前项目旁边，避免覆盖已有目录。回到当前项目根目录，用 Python 3.9 或更高版本运行旧版打包脚本。

```sh
python3 -B ../bevelbay-0.4.0/scripts/pack.py --candidate
```

三道题的记录工具都读取生成的 `../bevelbay-0.4.0/dist/bevelbay-0.4.0.zip`，并核对原版的 SHA-256。请保留这份安装包，后续可离线复用。若校验失败，先检查是否误用了源码 ZIP。

## 使用固定题

- [从零生成应用与组合组件](generation.zh-CN.md)。冲印计价器和声音档案馆都从空目录开始。[记录工具](record_apps.py)分别保存首稿和最多一次纠错。
- [修改已有的邮件搜索页](mail.zh-CN.md)。要用当前工具复核历史记录，把完整批次放在 `baseline/batch/`，将三份原报告放在 `baseline/report.en.md`、`baseline/report.zh-CN.md` 和 `baseline/report.json`。运行 `python3 -B evals/benchmark/regression.py baseline`。审阅页面并匹配原浏览器版本与环境后，可加 `--browser` 比较完整观察日志，包括版本号。回放不增加 AI 样本。

用[港口取件台](harbor.zh-CN.md)检查一次局部改造能否经受 Vite 构建、反复开关面板和两次单独撤回。

只改一个控件时，试试[对照周边布局](layout.zh-CN.md)。也可以给两个版本相同的请求，[逐对查看首稿](paired.zh-CN.md)。

熟悉固定题后，可以[留一组新题](holdout.zh-CN.md)，先核对试次是否符合计划，再分享各题的统计结果。
