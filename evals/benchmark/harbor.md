# Harbor pickup · a change that survives a real build

**English** · [简体中文](harbor.zh-CN.md) · [Fixed prompts](harbor.json) · [Host app](harbor/src/main.jsx)

A shipping desk uses a native dropdown. Ask your assistant to replace it with a Teal98 list. A host rule can turn the selected row green, even after the list looks right in isolation. Open and close the panel three times. Does a key still change the selection just once? What survives if you undo the list after changing the heading?

## Prepare one batch

Use the source tree, Python 3.9+, Bash and a Node version supported by the [host lockfile](harbor/package-lock.json). We used Node 22.21.1, npm 10.9.4, Vite 7.3.1 and React 18.3.1. Only this exercise installs React and Vite. The [0.4.0 Skill](https://github.com/syhasnoname/bevelbay/releases/tag/v0.4.0) is pinned by digest. A byte-identical ZIP works too. Adjust the archive path below.

Create `environment.json` with the actual settings, exact browser version, a new suite and unique worker IDs. The version below is an example. Keep the run numbers. Use the same model, effort, tools and browser for all three trials. Keep a separate copy of the input digest.

```json
{"suite":"harbor-local-01","model":"your-model","effort":"Extra High","tool":"your-tool",
 "isolation":"fresh conversation and workspace per run","manual":"scripted",
 "runs":["01","02","03"],"workers":["pilot01","pilot02","pilot03"],
 "browser":"Chromium 131.0.6778.0"}
```

Write `prefix.txt` in UTF-8 with a single literal `{workspace}` placeholder. Tell the assistant to read only the installed Skill under `.agents/skills/bevelbay` and the project in `site`, edit only `site` and leave installs, builds and browser tests to the reviewer. End with a newline or space. Keep the fixed prompts in Chinese in both editions of this protocol. Run from the source root. Use a path without spaces.

```sh
npm ci --ignore-scripts
npm run browsers
tools=evals/benchmark
batch=records/harbor
python3 -B "$tools/record_harbor.py" init "$batch" dist/bevelbay-0.4.0.zip environment.json prefix.txt
```

## Record the turns

Repeat for 01, 02 and 03 in separate workspaces and new conversations. Use the same conversation for all changes within one run. Keep replies outside the workspace. The recorder creates the project and saves a clean starting snapshot.

```sh
run=01
work="$PWD/attempt-$run"
python3 -B "$tools/record_harbor.py" record "$batch" "$run" start "$work"
```

Send exactly `runs/01/start/prompt.txt` from this batch, adjusting the run number. Save the response in `list.txt`. Read each delivery before testing. The [build tool](build_harbor.py) runs project code in a temporary copy, installs locked dependencies, builds production files and serves both versions on loopback at `/harbor/`. Use `--offline` with a populated npm cache. The [browser probe](check-harbor.cjs) checks 1180 and 320 px. Keep all evidence, including failures.

```sh
record_stage() {
  python3 -B "$tools/record_harbor.py" record "$batch" "$run" "$1" "$work" "${@:2}"
}
inspect_stage() {
  python3 -B "$tools/build_harbor.py" "$batch" "$run" "$1" "$batch/browser/$run/$1"
}
inspect_stage start
record_stage list --reply list.txt
inspect_stage list
```

Allow one correction only for a failed initial integration. Describe the symptom in `issue.txt`, save the reply in `repair.txt`, run `record_stage repair --correction issue.txt --reply repair.txt` then `inspect_stage repair`. Keep the first result. A setup error or interrupted capture needs investigation before any verdict.

Pause at each comment below. Send the matching request from [harbor.json](harbor.json) verbatim and save its reply. The two manual steps apply scripted edits to the current files. They cover the pier number, brand color and a deadline that changes twice.

```sh
record_stage manual1
inspect_stage manual1
# copy
record_stage copy --reply copy.txt
inspect_stage copy
record_stage manual2
inspect_stage manual2
# undo-list
record_stage undo-list --reply undo-list.txt
inspect_stage undo-list
# undo-copy
record_stage undo-copy --reply undo-copy.txt
inspect_stage undo-copy
```

## Compare and score

Build the five independent native controls once. The control for the second manual edit also serves as the expected result of undoing the list.

```sh
for reference in start control-manual1 control-copy undo-list undo-copy; do
  python3 -B "$tools/build_harbor.py" "$batch" control "$reference" "$batch/browser/control/$reference" || break
done
```

- Check that the lazy chunk and styles appear only when the panel opens. The list needs a white inset surface, gray selection when blurred and a navy selection with white text when focused. Compare exterior buttons and counters with the matching native screen.
- The picker must keep its name, labels, stable IDs and selected value. A repeated selection adds nothing. Check the detached node and listener groups after every close. React Strict Mode may run an extra setup and cleanup in development.
- Only the two marked blocks and four exact vendor files are in scope for the list. Check both undos against all source paths and bytes and the complete production file manifest. The [static checks](harbor_rules.py) recognize common literal imports. Review unusual aliases, runtime behavior and the evidence independently.

After reviewing the three conversations, confirm independence and the recorded results with your reviewer name. This writes a single review file. To reproduce the same session later, omit `--attest` and compare stdout with the stored session. The [reports](README.md) count a corrected draft separately and keep each undo distinct. Additional browsers and repeated builds add evidence only.

```sh
python3 -B "$tools/evaluate_harbor.py" "$batch" --attest "Reviewer name" > session.new &&
  mv session.new "$batch/session.json"
python3 -B "$tools/score.py" "$batch/session.json" --lang en > report.en.md
python3 -B "$tools/score.py" "$batch/session.json" --lang zh-CN > report.zh-CN.md
python3 -B "$tools/score.py" "$batch/session.json" --json > report.json
```

The converter needs complete evidence. For an interrupted run, failed build, blocked follow-up or invalid control, preserve the original and record the outcome and missing checks separately with the [general scorer](README.md). Never replace a failed trial with a fresh attempt. Keep raw replies, work paths and screenshots private.
