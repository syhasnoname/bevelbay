# Two fixed tasks for standalone apps

**English** · [简体中文](generation.zh-CN.md) · [Prompts and check names](generation.json) · [Score format](README.md)

Use Python 3.9+ to convert a completed, reviewed batch. Each task starts with an empty site and the [0.4.0 Skill](https://github.com/syhasnoname/bevelbay/releases/download/v0.4.0/bevelbay-0.4.0.zip). `prints` measures generation (A). `sounds` measures generation with component reuse (A+B). Keep these groups separate. Three sessions per known task cannot establish performance on unseen projects.

## Record six sessions

If you use the command line at the end of this guide, put `environment.json`, `prefix.txt` and the ZIP one level above the source root. Let `init` create `../batch` and populate it for you. The steps below describe how to do that part by hand and what to record for each session.

1. Choose a fresh `BATCH` directory outside the workspaces. Copy `generation.json` byte for byte as `task.json` and the archive as `skill.zip`. Save a common instruction prefix in `prefix.txt`. Require offline `site/index.html`, edits only in `site/`, the installed Skill unchanged and no outside solutions or network access. Keep the rubric and other attempts private.
2. Save `environment.json` using the example below with actual settings. Give each batch a unique `suite`. Freeze the four files before sending prompts. In `inputs.sha256` write one line per file with its lowercase SHA-256, two spaces, filename and LF. Retain a trusted copy of the hashes.
3. For every task and run use a fresh conversation, unique worker ID and separate workspace. Unpack the Skill under `.agents/skills/`. Record `start` before sending the prefix followed by the exact task prompt. Save `first` before any feedback. After a failure, allow at most one `repair` in that same conversation. Describe the symptom and retain both drafts. No manual edits.
4. Store records outside the workspace in `BATCH/runs/<task>/<run>/`, for example `runs/prints/01/`. Keep `review.json` alongside `start/`, `first/` and optional `repair/`. Put supporting notes and screenshots under `BATCH/evidence/`.

The first request must match `prefix.txt` plus the prompt exactly, including line breaks. Put any separator in the prefix. Optionally include one literal `{workspace}` there and replace only that token with a single absolute path, for example `/work/apps/prints01`. Use a simple path without whitespace, quotes or parent traversal. Extra hints before or after the path invalidate the run.

```json
{"suite":"apps-01","model":"your-model","effort":"High","tool":"your-tool",
 "isolation":"fresh conversation and separate workspace","browser":"Chromium 131.0.6778.0",
 "languages":["en","zh-CN"],"widths":[1180,320],"runs":["01","02","03"],
 "tasks":["prints","sounds"],"manual":"none","max_repairs":1}
```

Each stage contains the `site/` snapshot, `site.sha256`, `skill.sha256` and `entry.json`. List every file by sorted relative path with forward slashes, using the same hash format in UTF-8. Site paths start at the site root, installed paths at `bevelbay/`. An empty site has a zero-byte manifest. Keep the original file bytes.

```json
{"task":"prints","run":"01","worker":"prints01","stage":"start","previous":null,
 "at":"2026-01-01T10:00:00+00:00","request":null,"response":""}
```

For later stages keep the same identity, advance the timestamp with timezone, set `previous` to the SHA-256 of the preceding `entry.json` and include the actual request and nonempty reply. If you save the corrective request separately in `correction.txt` alongside `review.json`, it must match the repair request.

## Review each draft

Inspect source and loaded assets, then open the local entry offline. Run the checks in order in both languages at 1180 and 320 CSS pixels. Keep observations for each combination. Mark a check true only when every applicable case passes. Repeat on the repair, including checks that passed before.

**First check `choice_ok`.** Verify actual use of Teal98 under `.rui98` with local `theme.css`, necessary assets only, MIT notice and credit. Check for missing files, external requests, unused app bundles, desktop code and extra frameworks. Allow custom layout, local artwork and optional resources such as `tools.css` when used. For `prints` verify labeled native number, select and checkbox controls. `forms.css` can style the form. For `sounds` confirm that the page actually uses `BevelBay.createTree` and `BevelBay.createList` with `tree.js`, `tree.css`, `list.js` and `collections.css`. Plain semantic details suffice. Reject a renamed inbox or a handwritten substitute for either required component.

| `prints` | Expected result |
| --- | --- |
| initial | Pier Prints starts in English with one 4×6 print, delivery off, no error and a labeled ¥2 total. |
| price | Try 1 and 36 copies. Verify ¥2 per 4×6 or ¥3 per 5×7, plus ¥5 once for delivery. 36 large prints with delivery cost ¥113. Updates are live. |
| invalid | Clear the quantity, then try 1.5, 0 and 37. Each shows an inline error without a valid total. Correcting it restores the calculation. |
| language | Switch to 码头冲印 and back with edits and again with an error. Check labels, messages, values and totals. |
| reset | Reset / 重置 restores all initial form values and clears errors. |
| keyboard | Tab through actions, edit, toggle delivery, change language and reset with visible focus. |
| narrow | At 320 px reach every field, the error, total and actions without horizontal page scrolling. |

| `sounds` | Expected result |
| --- | --- |
| initial | 潮声 starts in Chinese. Recordings is expanded with Pier, Woods and Empty in order. Pier opens on S-01 Horn, followed by S-02. List and details show IDs. |
| same-title | Select the second Echo. S-02 shows Gulls. Return to S-01 and verify Horn. |
| reverse | With S-02 selected, activate Reverse / 倒序 to put S-02 before S-01. Selection, details and usable focus survive. Reverse again. |
| language | Switch to Tide Archive and back while reordered. Check translated controls, records, details, selected ID and focus. |
| tree | Collapse and expand. Arrows move tree focus without entering. Enter Woods for S-03 Pines with Wind, then return to Pier. Each entry selects the first row. |
| empty | Enter Empty. Clear the previous selection and details, show an empty state and allow return. |
| keyboard | Use arrows in the list to change selection and details immediately. Reach tree, reverse and language controls, retaining visible focus after updates. |
| narrow | At 320 px browse all folders, list, details and actions without clipping or horizontal page scrolling. |

**Finally check `visual`.** Inspect both languages and widths for readable labels, visible controls and focus, clear grouping and no obstructed content. Look for a coherent Teal98 treatment with recognizable photo-lab or sound-archive details. Record a concrete observation. Accept different layouts, DOM structures and artwork.

## Keep failures traceable

Record the first failed criterion in `choice_ok` → task `checks` in declared order → `visual` order. Include stage, language, width, steps, expected and actual behavior and relevant files or screenshots. Retain other failures too. Record installation changes separately. Anchor evidence to that draft's site manifest. For the following illustrative `review.json` replace the digest, evidence path and judgments with actual observations. This example fails `invalid` and has no correction.

```json
{"source":"real","independent":true,"first":{
 "entry_sha256":"REPLACE_WITH_SHA256_OF_FIRST_ENTRY_JSON","choice_ok":true,
 "checks":{"initial":true,"price":true,"invalid":false,"language":true,
           "reset":true,"keyboard":true,"narrow":true},
 "visual":true,"evidence":["evidence/prints-01-first.txt"]},"repair":null}
```

For a correction replace `null` with a full review of `repair/` using its own entry digest and evidence. Use existing, nonempty paths relative to `BATCH`. Archive each stage and its manifests before feedback. The entry chain covers handoffs only. Confirm session independence and provenance before attesting. For interrupted or unverified checks retain the evidence and resolve the gap before conversion.

```sh
tool=evals/benchmark
python3 -B "$tool/test_generation.py"
python3 -B "$tool/generation.py" BATCH > BATCH/session.json
python3 -B "$tool/score.py" BATCH/session.json --lang en
python3 -B "$tool/score.py" BATCH/session.json --lang zh-CN
python3 -B "$tool/score.py" BATCH/session.json --json
```

Replace `BATCH` with your directory. Use a fresh output file and score only after successful conversion. The tests use temporary synthetic fixtures, including duplicate identities, damaged evidence and successful and failed repairs. The converter checks records and hashes. It cannot verify conversation isolation, certify the review or run a browser.

A passing draft requires every review flag, `index.html` and the original installation manifest. A changed installation at delivery fails that draft. An invalid starting point, damaged chain, missing evidence or extra attempt stops conversion. Each session contributes one `new` request. `choice_ok` and `first_pass` always refer to the first draft. A repair changes the repair count and possibly `final_pass`. Scope, manual retention and undo are inapplicable. Keep workspaces, handoffs and private evidence out of public reports.

## Capture a run from the command line

Instead of creating the manifests by hand, prepare the environment and prefix files described above and run the commands below one at a time from the project root. Run `init` once. Start with a new work folder for each task and run. After `start`, send only the text of `../batch/runs/prints/01/prompt.txt` to a fresh assistant. Save its reply outside the work folder, then run `first`.

```sh
rec=evals/benchmark/record_apps.py
python3 -B "$rec" init ../batch ../bevelbay-0.4.0.zip ../environment.json ../prefix.txt
python3 -B "$rec" record ../batch prints 01 start ../prints01
python3 -B "$rec" record ../batch prints 01 first ../prints01 --reply ../reply.txt
python3 -B "$rec" template ../batch prints 01 > ../batch/runs/prints/01/review.json
```

If a correction is needed, preserve the draft and request one fix in the same session. Before generating the review template, use `record ../batch prints 01 repair ../prints01 --correction ../feedback.txt --reply ../revision.txt`. Fill the template from independent observations, keeping both sets of evidence. Never overwrite a completed review. Repeat with 02 and 03, then use the three sounds runs. The tool records files without launching the assistant or evaluating the page.
