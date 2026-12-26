# 撤回指定修改，保留后来改过的内容

[English](mail.md) · **简体中文** · [计分格式](README.zh-CN.md)

[这道固定题](mail.json)从已有的双语邮件搜索页开始。先让助手只给清除按钮加上 Teal98 样式。脚本改过页脚和标签后，再让它改按钮的英文。脚本随后会动到同一行。最后先撤回样式，再撤回英文文案，检查两轮手改是否都保留。

## 准备一批试用

下载 [0.4.0 Skill](https://github.com/syhasnoname/bevelbay/releases/download/v0.4.0/bevelbay-0.4.0.zip)，放在项目上一级目录。请在项目根目录执行下方命令，由记录工具校验压缩包并创建批次目录和工作目录。需要 Python 3.9 及以上版本、Node 20 及以上版本。浏览器检查前在项目根目录运行 `npm ci` 和 `npm run browsers`。

在项目根目录创建 `environment.json`，按实际情况填写模型、推理档位、浏览器名称和版本等信息。可另存工具版本、语言和隔离方式。条件变化时更换批次编号。

```json
{"suite":"mail-01","model":"your-model","effort":"High","manual":"scripted",
 "browser":"Chromium 131.0.6778.0","runs":["01","02","03"],"workers":["a","b","c"]}
```

把给助手的操作说明写进项目根目录的 `prefix.txt`，用一次 `{workspace}` 代替实际工作路径，末尾保留换行。请助手先读已安装的 Skill，只改工作目录里的 `site/`。每个助手只接触自己的副本，记录放在另一目录。工具只负责记录文件，启动对话和隔离权限由操作人负责。

```sh
tool=evals/benchmark
batch=../mail-results
python3 "$tool/capture.py" init "$batch" ../bevelbay-0.4.0.zip environment.json prefix.txt
run=01
work=../mail-work-01
python3 "$tool/capture.py" record "$batch" "$run" "$work" start
```

## 逐轮记录

01、02、03 各用一个新会话。每次更新两个变量，指定尚不存在的工作目录，重跑 start。同一次试用的所有修改在原会话中完成。每轮只发送 [requests 中对应的请求](mail.json)。首次发送时，将 `prefix.txt` 中的 `{workspace}` 替换为本次工作目录的绝对路径，再把这段说明加在请求前。

| 阶段 | 操作 |
| --- | --- |
| style | 请助手为清除按钮加样式，记录回复 |
| manual1 | 不传回复，运行记录命令，自动改页脚和标签并保存 |
| copy | 请助手改英文标签，记录回复 |
| manual2 | 用记录命令插入第二轮手改 |
| undo-style | 只撤回样式，记录回复 |
| undo-copy | 撤回英文标签，记录回复 |

```sh
python3 "$tool/capture.py" record "$batch" "$run" "$work" style --response "$reply"
python3 "$tool/capture.py" record "$batch" "$run" "$work" manual1
```

将 `$reply` 换成实际回复，依次替换阶段名。提交后立即保存，首稿失败也要保留。初始任务最多可纠错一次。自动转换适用于完整且没有返修的记录。发生返修、试验中断或遇到无法自动表达的失败时，保留证据，标明失败步骤，用[通用计分器](README.zh-CN.md)登记真实首稿和返修情况。所有试次都要列出。

## 核对与计分

先审阅生成的文件再运行本地页面。确认各会话独立、所有请求已记录且无返修后，用 review 登记核对人。模拟回复用 `--source synthetic`。

```sh
node "$tool/check-mail.cjs" "$batch" > "$batch/browser.jsonl"
python3 "$tool/capture.py" review "$batch" --source real --operator reviewer --confirm-independent-no-repairs
python3 "$tool/evaluate.py" "$batch" > "$batch/session.json"
python3 "$tool/score.py" "$batch/session.json" --lang en
python3 "$tool/score.py" "$batch/session.json" --lang zh-CN
python3 "$tool/score.py" "$batch/session.json" --json
```

每个会话共四次请求、七份快照。两种类名顺序都接受。撤回时从起点只重放应保留的步骤，逐项核对文件集合及字节。三次已知题的结果无法代表陌生工程的成功率。请妥善保管回复和本地路径。
