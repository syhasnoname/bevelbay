# 核对私有留出题批次

[English](holdout.md) · **简体中文** · [会话字段与指标](README.zh-CN.md)

使用 Python 3.9+ 和标准库。[holdout.py](holdout.py) 按私有计划核对记录，调用 [score.py](score.py) 逐题汇总。工具无法证明助手从未见过题目、会话确实独立或评审结论属实。

## 先冻结，再试用

1. 冻结 Skill 包、模型、工具设置和纠错预算。由独立评审方准备未见题，在首次试用前冻结题面、起始文件、请求顺序、手改、保护范围、验收判据和证据要求。另存可信的计划和摘要。
2. 每次试用使用独立的空白会话和工作区。助手只能看到当前请求、自己的工作区和指定 Skill。隔离其他试次、后续请求、判据和答案。
3. 反馈前保留首稿和证据。失败后最多在原会话内纠错一次。分别记录首稿结果、返修次数和结案结果。保留失败和中断试次，私下核查缺失证据，不能用表现更好的试次替换失败记录。
4. 题目使用后，后续复用一律归入 `fixed` 固定题。保留原始留出记录。后续留出评测另选未见题。

## 准备两份私有文件

下例 `PLAN.json` 包含两道虚构题。使用时将示例摘要等占位内容换成实际冻结值。每题恰好三个试次。额外的环境字段保留在私有计划中，工具只比对会话格式中有对应字段的设置。

```json
{
  "suite": "imaginary-batch", "model": "fictional-model", "track": "holdout",
  "skill_version": "example", "max_repairs": 1,
  "skill_sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "runs": ["01", "02", "03"],
  "tasks": [
    {"id": "alpha", "areas": ["A", "B"], "effort": "High",
     "manual": "none", "steps": ["start", "first"]},
    {"id": "beta", "areas": ["C", "D", "E", "F"], "effort": "High",
     "manual": "scripted",
     "steps": ["start", "first", "manual1", "second", "manual2", "undo-first", "undo-second"]}
  ]
}
```

`SESSION.json` 沿用 [schema 1](README.zh-CN.md)。上例需要六行记录，每行的 `source` 为 `real`，`track` 为 `holdout`，`independent` 为 `true`。只对能够核实的真实试用作此登记。

- 批次、模型、Skill 版本和 SHA-256、题号、覆盖字母、推理档位、手改来源须与计划一致。`sample_id` 使用 `task_id/run`，例如 `alpha/01` 和 `beta/01`。`session_id` 全局唯一。即使重复行内容相同也会中止核对。
- `steps` 只按计划顺序记录业务请求。略去 `start`、`manual1` 和 `manual2`。首个请求的 ID 为 `first`，覆盖 A 的新建页面用 `new`，已有工程修改用 `change`。可以只有 `first`。第二次修改用 `second`。`undo-first` 和 `undo-second` 的类型为 `undo`，目标分别为 `first` 和 `second`。纠错和重复检查只增加证据。
- `skill_zip` 和全部证据路径相对会话文件所在目录，且必须位于该目录内。计分器核对路径和包摘要。证据内容及其他环境设置另行核查。
- 按格式用 `null` 表示缺测，用 `"na"` 表示不适用。缺测会单列。漏掉试次、设置不符或找不到证据路径时，整批停止输出。

## 运行与解读

```sh
python3 -B evals/benchmark/test_holdout.py -v
python3 -B evals/benchmark/holdout.py PLAN.json SESSION.json --lang en
python3 -B evals/benchmark/holdout.py PLAN.json SESSION.json --lang zh-CN
python3 -B evals/benchmark/holdout.py PLAN.json SESSION.json --json
```

测试使用临时合成数据。核对失败时返回非零状态和简短通用提示。请在本地核查输入，通用计分器的详细输出也应保密。

题目按计划顺序编号。每题列出覆盖范围、会话数、请求数和七个指标。上例两题分别计三次和十二次请求。每个指标列出分子、已测分母、失败数、缺测数、不适用数和结果。非预期修改率的分子就是失败数，其他布尔指标的失败数等于分母减分子。平均返修次数没有失败数。分母为零时显示 `null` 或横线。

报告不计算总分。输入、原始证据和标识符应保密。小样本仍可能被辨认，分享摘要前也需复核。统计结果仅描述本批次。
