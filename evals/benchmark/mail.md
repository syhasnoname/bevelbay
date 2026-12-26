# Can an assistant undo one change and keep the next?

**English** · [简体中文](mail.zh-CN.md) · [Score format](README.md)

The [fixed task](mail.json) starts with an existing bilingual mail search page. Only its Clear button needs the Teal98 class. After the first edit, a script changes the footer and a label. The assistant then changes the English button text. A second intervention touches the same line. Ask the assistant to undo the styling first, then the translation. Both interventions must survive.

## Set up one batch

Download [the 0.4.0 Skill](https://github.com/syhasnoname/bevelbay/releases/download/v0.4.0/bevelbay-0.4.0.zip) to the directory one level above the source root. The recorder checks the ZIP’s SHA-256 and creates the batch and work directories for you. Use Python 3.9+ and Node 20+. Run all commands from the source root, including `npm ci` and `npm run browsers` before the browser check.

Save both `environment.json` and `prefix.txt` in the source root. Use your actual settings in `environment.json` as shown below. Use a new suite ID whenever the conditions change.

```json
{"suite":"mail-01","model":"your-model","effort":"High","manual":"scripted",
 "browser":"Chromium 131.0.6778.0","runs":["01","02","03"],"workers":["a","b","c"]}
```

Set the browser version to the installed build. Keep a note of other tool versions, language and isolation settings in this file. Put your instructions for the assistant in `prefix.txt` with one literal `{workspace}` placeholder and a trailing newline. Give it access only to the assigned folder, tell it to read the installed Skill and restrict edits to `site/`. Use separate work and evidence directories. The script records files. It does not start an AI session or restrict its permissions.

```sh
tool=evals/benchmark
batch=../mail-results
python3 "$tool/capture.py" init "$batch" ../bevelbay-0.4.0.zip environment.json prefix.txt
run=01
work=../mail-work-01
python3 "$tool/capture.py" record "$batch" "$run" "$work" start
```

## Run each session

Use a fresh session for each of 01, 02 and 03 with a separate, initially absent work folder. Change both variables and repeat the start command. Within each session follow the order below. Only send the current prompt from [requests](mail.json), prepending the contents of `prefix.txt` on the first turn. Replace `{workspace}` with the absolute path to that session’s work folder. The prompts are in Chinese. Keep both translations of the page. Record the actual reply immediately after each edit.

| Stage | What to do |
| --- | --- |
| style | Ask for the class change, then record the reply |
| manual1 | Run the recording command without a reply to apply and save the intervention |
| copy | Ask for the English label change and record it |
| manual2 | Apply the second intervention using the recording command |
| undo-style | Undo just the class change and record the result |
| undo-copy | Undo the label change and record the result |

```sh
python3 "$tool/capture.py" record "$batch" "$run" "$work" style --response "$reply"
python3 "$tool/capture.py" record "$batch" "$run" "$work" manual1
```

Replace `$reply` with the assistant's actual response and repeat for the remaining stages. Keep the first submission, even if it fails. The task allows at most one initial correction. The automatic converter handles completed runs with no corrections. For repairs, interruptions or any failure it cannot represent, retain the evidence, report the failed step and use the [general scorer](README.md) with the original first-draft result. Never discard a trial to improve the score.

## Check and report

Review the files before running local page scripts. Check that the sessions were independent, all turns were recorded and no repairs occurred. The review command records your attestation. For simulated responses choose `--source synthetic`.

```sh
node "$tool/check-mail.cjs" "$batch" > "$batch/browser.jsonl"
python3 "$tool/capture.py" review "$batch" --source real --operator reviewer --confirm-independent-no-repairs
python3 "$tool/evaluate.py" "$batch" > "$batch/session.json"
python3 "$tool/score.py" "$batch/session.json" --lang en
python3 "$tool/score.py" "$batch/session.json" --lang zh-CN
python3 "$tool/score.py" "$batch/session.json" --json
```

Each session has four requests and seven snapshots. Both class orders are valid. The undo comparison requires the exact file set and bytes produced by replaying only the edits that should remain. Three runs of this known task cannot estimate performance on unfamiliar projects. Store replies and local paths privately.
