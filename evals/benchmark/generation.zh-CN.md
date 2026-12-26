# 两道独立应用固定题

[English](generation.md) · **简体中文** · [题面与检查项](generation.json) · [计分格式](README.zh-CN.md)

用 Python 3.9+ 转换已完成评审的批次。两题都从空站点和 [0.4.0 Skill](https://github.com/syhasnoname/bevelbay/releases/download/v0.4.0/bevelbay-0.4.0.zip) 开始。`prints` 评估从零生成（A），`sounds` 评估从零生成并组合组件（A+B）。两组分开统计。每道已知题的三次试用不足以推断陌生项目的表现。

## 记录六个独立会话

如果使用文末的命令行工具，只需在项目上一级目录准备 `environment.json`、`prefix.txt` 和安装包，由 `init` 创建 `../batch` 并写入文件。下面说明如何手工准备批次，以及每个会话需要记录哪些内容。

1. 在各工作区之外新建 `BATCH` 目录。将 `generation.json` 原样复制为 `task.json`，将安装包复制为 `skill.zip`。在 `prefix.txt` 保存共用操作要求，明确 `site/index.html` 可离线打开，只允许改 `site/`，保留安装目录原样，不查看外部答案或访问网络。不要向受试方提供判据和其他试次的产物。
2. 参照下例将实际设置写入 `environment.json`。每批使用唯一的 `suite`。发题前冻结这四个文件。在 `inputs.sha256` 中为每个文件写一行，依次为小写 SHA-256、两个空格、文件名和 LF。另存一份可信摘要。
3. 每题每次使用全新会话、唯一的执行标识和单独工作区。将 Skill 解压到 `.agents/skills/`。先记录 `start`，再发送操作前缀和完整原题。反馈前保存 `first`。失败后最多在原会话内纠错一次，描述失败症状，保存 `repair` 和原首稿。全程无人为修改。
4. 在工作区外的 `BATCH/runs/<task>/<run>/` 留档，例如 `runs/prints/01/`。`review.json` 与 `start/`、`first/` 和可选的 `repair/` 同级。观察记录和截图可放在 `BATCH/evidence/`。

首稿请求须逐字等于 `prefix.txt` 加原题，换行也要一致。需要分隔时将分隔符写入前缀。前缀可含一个字面量 `{workspace}`，发送时只将它替换为单行绝对路径，例如 `/work/apps/prints01`。选用不含空白、引号或上级目录引用的简单路径。路径前后夹带其他提示将导致该试次无效。

```json
{"suite":"apps-01","model":"your-model","effort":"High","tool":"your-tool",
 "isolation":"fresh conversation and separate workspace","browser":"Chromium 131.0.6778.0",
 "languages":["en","zh-CN"],"widths":[1180,320],"runs":["01","02","03"],
 "tasks":["prints","sounds"],"manual":"none","max_repairs":1}
```

每个阶段保存 `site/` 快照、`site.sha256`、`skill.sha256` 和 `entry.json`。两份清单按相对路径排序列出所有文件，路径使用正斜杠，采用上述摘要格式和 UTF-8 编码。站点从站点根目录起算，安装目录的路径以 `bevelbay/` 开头。空站点的清单为零字节。保留原始文件字节。

```json
{"task":"prints","run":"01","worker":"prints01","stage":"start","previous":null,
 "at":"2026-01-01T10:00:00+00:00","request":null,"response":""}
```

后续阶段保持身份不变，按顺序记录带时区的时间，将前一份 `entry.json` 的 SHA-256 写入 `previous`，保存实际请求和非空回复。若另在 `review.json` 同级保存 `correction.txt`，内容须与返修请求相符。

## 逐稿评审

检查源码和实际加载的资源，再离线打开本地页面。按顺序在英中两种语言、1180 和 320 CSS 像素宽度下核对，保留各组合的观察结果。所有适用场景均通过时才将该项记为真。返修后重测全部项目，包括首稿已通过项。

**先查 `choice_ok`。** 确认页面在 `.rui98` 内实际复用本地 Teal98 `theme.css`，仅引入必要资源并保留 MIT 许可和署名。检查缺失文件、外部请求、闲置应用资源、桌面代码和额外框架。允许自有布局、本地绘制的装饰和按需使用的 `tools.css` 等。`prints` 须使用带标签的原生数字输入框、下拉选择和复选框，表单样式可用 `forms.css`。`sounds` 须实际使用 `BevelBay.createTree` 与 `BevelBay.createList`，配套 `tree.js`、`tree.css`、`list.js` 和 `collections.css`。详情可用普通语义元素。套用信箱改名或手写替代指定组件均不通过。

| `prints` | 预期结果 |
| --- | --- |
| initial | Pier Prints 以英文打开，默认一张 4×6，不配送，无错误，带标签的总价为 ¥2。 |
| price | 分别试 1 和 36 张，4×6 每张 ¥2，5×7 每张 ¥3，配送仅加一次 ¥5。36 张大尺寸含配送为 ¥113。总价实时更新。 |
| invalid | 清空数量，再试 1.5、0 和 37。每次都在页面内显示错误且不显示有效总价。改正后恢复计算。 |
| language | 带着已填值切到码头冲印再切回，报错时重复。核对标签、提示、输入值和总价。 |
| reset | Reset / 重置恢复全部表单初值并清除错误。 |
| keyboard | 用 Tab 遍历，键盘完成编辑、勾选配送、切换语言和重置，焦点可见。 |
| narrow | 320 像素宽时所有字段、报错、总价和操作均可达，页面无需横向滚动。 |

| `sounds` | 预期结果 |
| --- | --- |
| initial | 潮声以中文打开。录音已展开，按序列出码头、林地和空白。初始进入码头，选中 S-01 汽笛，下一条是 S-02。列表和详情都有编号。 |
| same-title | 选第二条回声，S-02 显示海鸥。回到 S-01 核对汽笛。 |
| reverse | 选中 S-02 后按倒序 / Reverse，顺序变为 S-02、S-01。保留选中项、详情和可用焦点。再倒序一次。 |
| language | 在倒序状态下切到 Tide Archive 再切回，检查控件、记录和详情翻译、选中编号及焦点。 |
| tree | 收起再展开。方向键只移动树焦点。回车进入林地，看见 S-03 松涛与风声，再回码头。每次进入选首行。 |
| empty | 进入空白后清除先前选中项和详情，显示空状态，仍能返回。 |
| keyboard | 列表方向键立即更新选择与详情。可到达树、倒序和语言控件，更新后焦点仍可见。 |
| narrow | 320 像素宽时可浏览所有目录、列表、详情和操作，无裁切，页面无需横向滚动。 |

**最后查 `visual`。** 两种语言和宽度下，标签易读，控件和焦点可见，分组清楚，关键内容无遮挡。核对 Teal98 风格和能辨识冲印店或声音档案馆的设计细节，记录具体观察。允许布局、DOM 结构和画面有所不同。

## 追溯失败

按 `choice_ok` → 题目声明顺序中的 `checks` → `visual` 记录首个失败项。写明阶段、语言、宽度、复现步骤、预期、实际结果和有关文件或截图。其余失败也要保留。单独标记安装目录变化。证据应能对应当稿站点清单。下例 `review.json` 的 `invalid` 未通过，未返修。使用时按实际观察替换摘要、证据路径和判定。

```json
{"source":"real","independent":true,"first":{
 "entry_sha256":"REPLACE_WITH_SHA256_OF_FIRST_ENTRY_JSON","choice_ok":true,
 "checks":{"initial":true,"price":true,"invalid":false,"language":true,
           "reset":true,"keyboard":true,"narrow":true},
 "visual":true,"evidence":["evidence/prints-01-first.txt"]},"repair":null}
```

若有返修，将 `null` 换成 `repair/` 的完整评审，使用当次交接摘要和证据。路径相对 `BATCH`，须存在且内容非空。反馈前单独存档各阶段及清单，摘要链仅覆盖交接记录。确认会话来源和独立性后再登记。检查中断或无法核实时保留证据，补齐核查后再转换。

```sh
tool=evals/benchmark
python3 -B "$tool/test_generation.py"
python3 -B "$tool/generation.py" BATCH > BATCH/session.json
python3 -B "$tool/score.py" BATCH/session.json --lang en
python3 -B "$tool/score.py" BATCH/session.json --lang zh-CN
python3 -B "$tool/score.py" BATCH/session.json --json
```

将 `BATCH` 替换为实际目录。使用新的输出文件，转换成功后再计分。测试使用临时合成样本，覆盖身份重复、证据损坏、返修成功和失败。转换器核对记录和摘要。会话隔离、评审真实性与浏览器操作需另行核实。

一稿通过要求全部评审项为真，存在 `index.html`，安装清单与原包一致。交付时安装目录变化即该稿失败。起点无效、链条损坏、证据缺失或额外试次会导致转换中止。每个会话只计一次 `new` 请求。`choice_ok` 和 `first_pass` 始终取首稿。返修影响次数，也可能改变 `final_pass`。非预期修改、手改保留和精确撤回不适用。公开报告请排除工作区、交接记录和私有证据。

## 用命令行留档

准备好前文的环境记录和操作前缀后，可以用记录工具生成清单。在项目根目录逐条运行下面的命令。只需初始化一次，每个会话都使用全新的工作目录。运行 `start` 后，只把 `../batch/runs/prints/01/prompt.txt` 的内容发送给新会话，等首稿交付后将回复另存到工作目录外，再运行 `first`。

```sh
rec=evals/benchmark/record_apps.py
python3 -B "$rec" init ../batch ../bevelbay-0.4.0.zip ../environment.json ../prefix.txt
python3 -B "$rec" record ../batch prints 01 start ../prints01
python3 -B "$rec" record ../batch prints 01 first ../prints01 --reply ../reply.txt
python3 -B "$rec" template ../batch prints 01 > ../batch/runs/prints/01/review.json
```

如果确实需要纠错，保留首稿并在原会话提出一次修复要求。在创建评审模板前，用 `record ../batch prints 01 repair ../prints01 --correction ../feedback.txt --reply ../revision.txt` 留存纠错记录。依据独立观察填写模板，保留两次评审依据。不要覆盖已经完成的评审。再分别运行 02、03 和三次 sounds。记录工具只保存文件，启动对话和实际评审由操作人负责。
