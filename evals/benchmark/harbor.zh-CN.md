# 港口取件台 · 在真实构建里检验局部改造

[English](harbor.md) · **简体中文** · [固定题面](harbor.json) · [原站](harbor/src/main.jsx)

请助手将取件台的原生下拉框换成 Teal98 列表。列表单独看着正常，嵌进已有页面后，选中行可能被原站的样式染成绿色。反复开关三次面板，按一次方向键，计数还只增加一次吗？改过面板标题后再撤回列表，哪些内容会保留下来？

## 准备一批试用

使用源码、Python 3.9 或更高版本、Bash 和符合[宿主锁文件](harbor/package-lock.json)要求的 Node。实测使用 Node 22.21.1、npm 10.9.4、Vite 7.3.1 和 React 18.3.1。只有这道练习需要安装 React 和 Vite。工具会核对 [0.4.0 Skill](https://github.com/syhasnoname/bevelbay/releases/tag/v0.4.0) 的摘要，也可用字节一致的 ZIP。请按实际存放位置调整路径。

新建 `environment.json`，填写真实环境和浏览器完整版本号。示例版本号仅作参考。使用新批次名和三个不同的试用编号。保留 01、02、03 的顺序。三个会话使用相同的模型、推理强度、工具和浏览器。另存一份输入摘要。

```json
{"suite":"harbor-local-01","model":"your-model","effort":"Extra High","tool":"your-tool",
 "isolation":"fresh conversation and workspace per run","manual":"scripted",
 "runs":["01","02","03"],"workers":["pilot01","pilot02","pilot03"],
 "browser":"Chromium 131.0.6778.0"}
```

用 UTF-8 编写 `prefix.txt`，包含一个字面量 `{workspace}`。要求助手只读工作目录下的 `.agents/skills/bevelbay` 与 `site`，只修改 `site`，安装依赖、构建和浏览器检查由评审方完成。前缀末尾留一个换行或空格。英中两份指南都沿用固定中文题面。以下操作从源码根目录开始，工作路径避免空格。

```sh
npm ci --ignore-scripts
npm run browsers
tools=evals/benchmark
batch=records/harbor
python3 -B "$tools/record_harbor.py" init "$batch" dist/bevelbay-0.4.0.zip environment.json prefix.txt
```

## 逐轮记录

01、02、03 分别使用新目录和新会话，同一试次内的所有修改都在原会话完成。回复保存在工作目录外。采集器会创建工程并保存起点。

```sh
run=01
work="$PWD/attempt-$run"
python3 -B "$tools/record_harbor.py" record "$batch" "$run" start "$work"
```

原样发送本批次 `runs/01/start/prompt.txt` 的内容，按试次更换编号。将回复保存为 `list.txt`。先阅读每轮交付，再运行测试。[构建工具](build_harbor.py)会执行项目代码，使用临时副本按锁文件安装依赖、生成生产文件，并在本机回环地址的 `/harbor/` 启动开发和生产预览。已有 npm 缓存时可加 `--offline`。[浏览器检查](check-harbor.cjs)覆盖 1180 与 320 像素。保留所有证据，包括失败记录。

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

列表首稿失败时仅允许一次原会话纠错。把症状写入 `issue.txt`，保存回复到 `repair.txt`，运行 `record_stage repair --correction issue.txt --reply repair.txt` 和 `inspect_stage repair`。保留首稿。环境故障和采集中断先查原因再判定。

下列每一处注释都要停下来，原样发送 [harbor.json](harbor.json) 内对应的请求并保存回复。两次手改由脚本在当时的工程上完成，涉及码头编号、主色和连续更新两次的取件截止时间。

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

## 对照和计分

独立构建五份保留原生下拉框的对照工程，每批只做一次。第二次手改对应的工程也用于判断撤回列表后能否保留新标题。

```sh
for reference in start control-manual1 control-copy undo-list undo-copy; do
  python3 -B "$tools/build_harbor.py" "$batch" control "$reference" "$batch/browser/control/$reference" || break
done
```

- 确认首次展开才加载面板脚本与样式。列表白底内凹，选中项失焦时为灰底，聚焦时为深蓝底白字。将外部按钮和计数区与相应原生版本逐项比较。
- 保留控件名称、选项文字、稳定编号和选择。重复选择不应重复计数。每次关闭都检查已移除的旧节点和事件监听器。React 严格模式在开发时可能额外执行一次初始化与清理。
- 列表改造只允许改动两个标记区间，并原样增加四个资源文件。两次撤回都要比较全部源码路径、字节和完整的生产文件清单。[静态判据](harbor_rules.py)识别常见字面量导入，特殊别名、实际行为和证据仍需独立复核。

核对三个会话及所有实测结果后，填写评审人名称，确认各次独立。评审文件只写一次。日后复算省略 `--attest`，将标准输出与存档会话对照。[报告](README.zh-CN.md)分别列出首稿、纠错和每次撤回。增加浏览器或重复构建不增加试次。

```sh
python3 -B "$tools/evaluate_harbor.py" "$batch" --attest "Reviewer name" > session.new &&
  mv session.new "$batch/session.json"
python3 -B "$tools/score.py" "$batch/session.json" --lang en > report.en.md
python3 -B "$tools/score.py" "$batch/session.json" --lang zh-CN > report.zh-CN.md
python3 -B "$tools/score.py" "$batch/session.json" --json > report.json
```

转换器要求证据完整。若试用中断、构建失败、后续修改受阻或对照不成立，保留原始结果，使用[通用计分工具](README.zh-CN.md)单列已知结果和缺测项。不得用新试次替换失败记录。原始回复、工作路径和截图留在本地。
