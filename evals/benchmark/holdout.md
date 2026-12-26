# Check a private holdout batch

**English** · [简体中文](holdout.zh-CN.md) · [Session fields and metrics](README.md)

Use Python 3.9+ and the standard library. [holdout.py](holdout.py) checks records against a private plan, calls [score.py](score.py) and emits counts by task. It cannot establish that an assistant had no prior exposure, that sessions were independent or that reviewers verified the results correctly.

## Freeze before testing

1. Freeze the Skill archive, model, tool settings and budget. Have an independent reviewer prepare unseen tasks and freeze prompts, starting files, ordered requests, manual edits, protected content, acceptance criteria and evidence requirements before the first attempt. Preserve a trusted copy of the plan and digests.
2. Use a separate empty conversation and workspace for each attempt. Give the assistant only the current request, its workspace and the designated Skill. Keep other attempts, future requests, rubrics and answers separate.
3. Keep the original submission and evidence before giving feedback. After a failure allow at most one correction in that conversation. Record the first result, repair count and final result separately. Keep failed and interrupted attempts. Investigate missing evidence privately. Never replace a failed run with a better one.
4. Once a task has been used, classify future reuse as `fixed`. Keep the original holdout record intact. Use a fresh unseen task for a later holdout.

## Prepare the two private files

This fictional `PLAN.json` illustrates two tasks. Replace all placeholders, including the example digest, with the frozen values. Each task has exactly three runs. Additional environment fields stay private. The tool compares only settings represented in the session schema.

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

Use [schema 1](README.md) for `SESSION.json`. This example needs six rows, each with `source` set to `real`, `track` to `holdout` and `independent` to `true`. Only attest to real trials you can verify.

- Match the plan's suite, model, Skill version, SHA-256, task ID, coverage letters, effort and manual edit source. Use `task_id/run` as `sample_id`, for example `alpha/01` and `beta/01`. Assign a globally unique `session_id`. Even identical duplicate rows fail validation.
- Include only business requests in `steps`, in plan order. Omit `start`, `manual1` and `manual2`. Use `first` with kind `new` for area A or `change` for an existing project. A single `first` is sufficient. Use `second` for a follow-up change. Use kind `undo` for `undo-first` or `undo-second`, targeting `first` or `second` respectively. Corrections and repeated checks add evidence only.
- Resolve `skill_zip` and all evidence paths relative to the session file's directory. Keep them inside it. The scorer verifies file paths and the package digest. Check the evidence contents and any other environment settings separately.
- Use `null` for missing measurements and `"na"` for inapplicable checks where the schema permits. A missing measurement remains visible. A missing run, invalid setting or missing evidence path stops the whole report.

## Run and read

```sh
python3 -B evals/benchmark/test_holdout.py -v
python3 -B evals/benchmark/holdout.py PLAN.json SESSION.json --lang en
python3 -B evals/benchmark/holdout.py PLAN.json SESSION.json --lang zh-CN
python3 -B evals/benchmark/holdout.py PLAN.json SESSION.json --json
```

The tests use temporary synthetic fixtures. A validation error returns a nonzero status and a generic message. Inspect inputs locally. Keep detailed output from the general scorer private.

Task numbers follow plan order. Each task reports coverage, session and request counts, and seven metrics. The example gives three and twelve requests respectively. Each metric shows its numerator, measured denominator, failures, missing and inapplicable counts, and result. For unexpected changes the numerator counts failures. For other Boolean checks failures equal the denominator minus the numerator. Mean repairs has no failure count. A zero denominator gives `null` or a dash.

There is no overall score. Keep inputs, raw evidence and identifiers private. Review even the abbreviated report before sharing because small groups may be recognizable. These counts describe this batch only.
