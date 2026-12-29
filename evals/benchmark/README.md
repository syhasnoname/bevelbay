# Score BevelBay benchmark sessions

**English** · [简体中文](README.zh-CN.md) · [Try the mail filter task](mail.md)

Use [score.py](score.py) with Python 3.9 or later. It reads a UTF-8 JSON file, checks its records and writes a Markdown or JSON report to standard output. It works offline with the Python standard library.

## Try a synthetic session

Save this as `session.json`. The assistant included an unrelated edit in the first draft, made one repair and later undid the original request. The first draft still counts as a failure.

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

From the source root, run any of these commands. English is the default. Use either `--lang en`, `--lang zh-CN` or `--json`.

```sh
python3 evals/benchmark/score.py session.json
python3 evals/benchmark/score.py session.json --lang zh-CN
python3 evals/benchmark/score.py session.json --json
python3 evals/benchmark/test_score.py -v
```

Expect one synthetic session, two requests, a first-draft pass rate of 0/1 and a final pass rate of 1/1. One of two requests changed something outside the allowed scope. The undo matched its reference. [Tests](test_score.py) also exercise three sessions with four requests each.

## Prepare a real input

The top-level object contains `schema` set to the integer 1 and a `samples` array. Use all fields shown above. Only an undo takes a `target`. Keep other metadata in evidence files. Assign one record per original session. Put the initial request and each follow-up in `steps` in order. Record the first delivery of each request. Extra browser runs, manual edits, repairs and repeated checks add evidence, never sessions or requests.

- **Identity.** Use a unique `session_id` across batches and a unique `sample_id` within a `suite`. Use `task_id` for the task, even when several sessions attempt it. Freeze the prompt, starting files, languages, environment, evaluation criteria, allowed changes, protected edits and repair budget for each task in a suite. Change the suite ID if the protocol changes.
- **Origin.** Set `source` to `real` or `synthetic`. Use `track` = `fixed` for known regression tasks, `holdout` for unseen tasks kept separate until the package and criteria are frozen, or `replay` for archived results. Reuse the original IDs for a replay. Fresh trials require `independent: true` and a session without prior context. Historical independence can be false or unknown.
- **Conditions.** Record the actual `model`, reasoning `effort`, `skill_version` and `manual` edit source (`none`, `scripted`, `human` or `null` if unknown). In `areas`, list each applicable code once. A covers new pages, B component combinations, C scoped changes, D follow-ups, E preserving manual edits, F exact undo and G complex environments.
- **Files.** Use relative paths with forward slashes under the directory containing the JSON file. Absolute paths, `..` and symlinks leading outside are rejected. For a real session, point `skill_zip` to the installed package archive and set `skill_sha256` to its 64 lowercase hexadecimal SHA-256 digits. Each session and step needs a nonempty `evidence` array of existing files or directories. Include the task, installation record, handoffs, snapshots and check results. Synthetic records use `skill_zip: null`, a test digest and evidence labels.
- **History.** Only replays may have an unknown model, effort or version. If a real replay lacks the archive, set both ZIP fields to `null`. Groups with unknown conditions or unconfirmed independence are shown separately.
- **Requests.** Give each step a distinct `id`. Use `new` only for the first request of a new page, `change` for edits and `undo` for a selective reversal. Target an earlier new page or change by ID. A successful undo closes that target. Build its reference independently by applying the remaining changes, including later manual edits, to the starting copy.

## Read the report

Use JSON booleans for checks. Use `null` for missing measurements and `"na"` for inapplicable checks. Both are counted separately and excluded from the measured denominator. A zero denominator gives `null` in JSON and a dash in Markdown. Never infer a pass from missing evidence.

| Metric | Numerator | Measured unit |
| --- | --- | --- |
| First-draft pass rate | `first_pass` is true on first delivery, before any repair | Initial tasks |
| Mean repairs | Sum of `repairs`, a nonnegative integer or `null` if unknown | Initial tasks with known counts, including zero |
| Unexpected change rate | `unexpected` is true for any out-of-scope change | Changes and undos |
| Manual edit retention | `kept` is true when every protected manual edit survives | Requests with prior edits to protect |
| Exact undo rate | `exact` is true when paths and file bytes match the reference | Undo requests |
| Component and dependency accuracy | `choice_ok` is true for appropriate components and dependencies, including reuse | Initial tasks requiring a choice |

Use `"na"` for `choice_ok` when no choice is required, for `unexpected` on a new page, for `kept` without protected edits and for `exact` outside an undo. Count only corrective requests for the initial task as repairs. The separate `final_pass` column reports that task's outcome after repairs. A passing first draft cannot require repairs or have a failed component choice. A failed first draft cannot pass with zero repairs.

If the first request (`steps[0]`) went out of scope (`unexpected: true`) or lost a protected edit (`kept: false`), record `first_pass: false` even if a repair succeeded. The scorer rejects `first_pass: true` in either case. Record later failures on their own steps without changing the first-draft result.

Reports group by source, track, suite, task, areas, model, effort, manual edit source, independence, Skill version and full digest. Identical duplicate rows appear in `duplicates` and count once. Conflicting IDs, invalid records or a changed archive stop scoring with an error. A valid report can contain failed checks. In JSON, use `groups[].metrics` for counts and ratios and `groups[].observations` for session and step failures, missing checks and evidence. Cross-check the input digest before comparing reports.

The scorer verifies paths and the package digest. Reviewers must verify the evidence contents, session provenance and task-specific judgments separately. Reports include identifiers and evidence paths. Remove private data and review what can be shared before publishing.

## Build the benchmark Skill

The app generation, mail filter and Harbor tasks all use the same v0.4.0 Skill. If you already have the original `bevelbay-0.4.0.zip`, use its path in each recorder’s `init` command.

Otherwise, download the [source ZIP for the v0.4.0 tag](https://github.com/syhasnoname/bevelbay/archive/refs/tags/v0.4.0.zip). Extract the `bevelbay-0.4.0/` folder alongside your current project without overwriting an existing folder. From your current project root, run the older build script with Python 3.9 or later.

```sh
python3 -B ../bevelbay-0.4.0/scripts/pack.py --candidate
```

All three recorders use the resulting `../bevelbay-0.4.0/dist/bevelbay-0.4.0.zip` and check it against the original SHA-256. Keep this file for offline runs. If the check fails, make sure you supplied the built Skill ZIP instead of the source ZIP.

## Run the fixed tasks

- [Build an app from scratch and combine components](generation.md). The print calculator and the sound archive each start in an empty directory. The [recorder](record_apps.py) saves originals and one optional correction separately.
- [Edit an existing mail filter](mail.md). Preserve each completed batch alongside its reports. To replay it with the current tools, put the evidence in `baseline/batch/` and the three original reports in `baseline/report.en.md`, `baseline/report.zh-CN.md` and `baseline/report.json`. Run `python3 -B evals/benchmark/regression.py baseline`. Add `--browser` only after reviewing the pages and matching the original browser build and environment. It compares the full observation log, including the reported version. Replays add no AI samples.

Try [Harbor pickup](harbor.md) to see how a change holds up in a Vite build, after repeated mounts and through two selective undos.

Changing one control? [Check that its neighbors stay put](layout.md). To compare two Skills, [review the same edit in pairs](paired.md).

Already using the fixed tasks? [Set aside a fresh task](holdout.md) and compare the results with your plan before you share any counts.
