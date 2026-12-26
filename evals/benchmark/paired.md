# Compare two Skills on the same local edit

**English** · [简体中文](paired.zh-CN.md) · [Session format](README.md) · [Check layout](layout.md)

Use this comparison for one requested change to an existing page per trial. It separates first drafts from repairs. For multiple edits or a selective undo, use [the session scorer](README.md).

## Set up the comparison

1. Pick two different Skill archives. Before testing, freeze the prompt, starting files, review criteria, model, effort, tool access, browser settings, language and feedback budget. For each task, put the settings and hashes of the inputs in one nonempty conditions file. Use identical bytes on both sides. Keep a trusted copy of the plan and inputs.
2. Run three pairs per task. Alternate which version goes first. Give each attempt a fresh conversation and its own copy of the starting project and Skill. Save every first draft before sharing any feedback. Allow at most one repair in the original conversation. For a [holdout](holdout.md), protect the task until both versions are frozen.
3. Review both versions against the same original. Check behavior, files, dependencies and the [bounds of nearby controls](layout.md) at matching widths and states. Record failed attempts. A correction never changes the first verdict.

## Record and run

Use this example as a private plan. Replace the example values with the actual settings and SHA-256 digests. List tasks in report order. Use `fixed` for a known task or `holdout` for a previously unused task.

```json
{
  "suite": "sample", "model": "example", "runs": ["01", "02", "03"], "max_repairs": 1,
  "baseline": {"skill_version": "a", "skill_sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"},
  "candidate": {"skill_version": "b", "skill_sha256": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"},
  "tasks": [{"id": "row", "areas": ["C"], "track": "fixed", "effort": "High",
             "conditions_sha256": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"}]
}
```

Prepare two [schema 1](README.md) session files, one per version. Each task needs exactly three rows per file. Use matching `sample_id` values such as `row/01`, `row/02`, `row/03` and globally unique `session_id` values. Set `source` to `real`, `independent` to `true`, `manual` to `none`. Match the plan’s metadata. Put the conditions file first in each row’s `evidence`. Include the reviewed evidence and point `skill_zip` to the tested archive. Paths are relative to each session file.

Record one step with `id: first`, `kind: change`, `kept: na`, `exact: na` and a Boolean `unexpected` for the first draft. Record the first choice and verdict, repair count and final verdict on the row. Keep missing observations in the private records. This comparison requires complete observations and stops if any are missing.

```sh
python3 -B evals/benchmark/paired.py PLAN.json BASELINE.json CANDIDATE.json
python3 -B evals/benchmark/paired.py PLAN.json BASELINE.json CANDIDATE.json --lang zh-CN
python3 -B evals/benchmark/paired.py PLAN.json BASELINE.json CANDIDATE.json --json
```

Python 3.9+ and the standard library suffice. The output uses task numbers. A baseline failure followed by a candidate pass counts as an improvement. The reverse counts as a regression. The two kinds of ties stay separate. Read each pair even if the totals match. Three trials cannot establish a general success rate.

The tool checks records, archive hashes, conditions digests and evidence paths. Reviewers still need to verify the contents of the evidence, independence and actual execution settings. Review any report for private information before sharing it.
