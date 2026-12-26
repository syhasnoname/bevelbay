# 用同一项局部修改比较两版 Skill

[English](paired.md) · **简体中文** · [会话格式](README.zh-CN.md) · [布局对照](layout.zh-CN.md)

每次试用只改已有页面的一处，分开记录首稿和返修。连续修改或指定撤回请用[会话计分器](README.zh-CN.md)。

## 开始前

1. 准备两份内容不同的安装包。先固定请求、起始文件、评审标准、模型、推理档位、可用工具、浏览器设置、语言和纠错次数。每题用一份非空条件文件保存设置及输入文件的摘要。两版使用完全相同的条件文件。另存可信的计划和输入。
2. 每题做三组配对，交替安排新旧版先后顺序。每次都用全新会话和独立的起始工程与安装包副本。收齐该题所有首稿再反馈，每次最多在原会话纠错一次。[留出题](holdout.zh-CN.md)应保密至两版冻结。
3. 两版都和同一份原站对照。检查交互、改动范围和依赖，在相同宽度和状态下[核对相邻控件的位置与尺寸](layout.zh-CN.md)。保留所有失败，返修通过也要保留首稿结论。

## 准备文件并运行

下面是一份私有计划示例。请换成实际设置与 SHA-256 摘要，按报告顺序列题。已知题用 `fixed`，首次使用的留出题用 `holdout`。

```json
{
  "suite": "sample", "model": "example", "runs": ["01", "02", "03"], "max_repairs": 1,
  "baseline": {"skill_version": "a", "skill_sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"},
  "candidate": {"skill_version": "b", "skill_sha256": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"},
  "tasks": [{"id": "row", "areas": ["C"], "track": "fixed", "effort": "High",
             "conditions_sha256": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"}]
}
```

按[格式 1](README.zh-CN.md)准备两份会话记录，每版每题恰好三行。两版的 `sample_id` 对应相同试次，如 `row/01`、`row/02`、`row/03`。所有 `session_id` 互不重复。填写 `source: real`、`independent: true`、`manual: none`，其他条件须与计划一致。每行 `evidence` 的第一项指向条件文件，后面列出评审证据。`skill_zip` 指向实际测试包。路径均相对各自的会话文件。

每行只有一个步骤，填写 `id: first`、`kind: change`、`kept: na`、`exact: na`。用布尔值 `unexpected` 记录首稿是否有非预期修改。首稿的选件与结论、返修次数及结案结果写在会话层。缺测留在原始记录中，配对比较需要完整记录，遇到缺测会停止。

```sh
python3 -B evals/benchmark/paired.py PLAN.json BASELINE.json CANDIDATE.json
python3 -B evals/benchmark/paired.py PLAN.json BASELINE.json CANDIDATE.json --lang zh-CN
python3 -B evals/benchmark/paired.py PLAN.json BASELINE.json CANDIDATE.json --json
```

只需 Python 3.9+ 和标准库。报告按题编号。旧版首稿失败而新版通过记改善，反过来记退步。均通过和均失败分别列出。即使总数相同，也要看每一对的变化。三次试用无法得出普遍成功率。

工具核对记录、安装包和条件摘要、证据路径。证据内容、会话独立性和实际运行条件仍需人工核查。分享前请检查报告是否涉及隐私。
