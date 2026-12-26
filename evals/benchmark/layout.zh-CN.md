# 检查改动区域外的布局

[English](layout.md)

选出改造时应保持原位的可见控件。在改动前后分别进入相同状态，采集这些控件的位置和尺寸。按浏览器、显示模式和页面状态逐组配对。差异数组为空表示该组通过，抛出异常或采集失败均按检查失败处理。

## 同时检查普通颜色和强制颜色

使用 Node.js 18 或更高版本，在 `layout.cjs` 所在目录运行 `node test_layout.cjs`，仅凭 Node 内置模块即可离线自测。以下浏览器示例还需要本机已有的 `playwright-core` 和 Chromium。如果浏览器可执行文件在 Playwright 缓存之外，用 `BROWSER_PATH` 指定路径。将代码保存为同目录下的 `pair.cjs`，运行 `node pair.cjs`。

示例在结账页的配送说明外加一圈边框。原面板在强制颜色下已有边框，需要保护它下方的合计金额和 Next 按钮。

```js
const { chromium } = require('playwright-core');
const { compareModes } = require('./layout.cjs');

function show(css) {
  return page => page.setContent(`<!doctype html><html lang="en">
    <style>
      section { line-height: 20px; padding: 6px }
      @media (forced-colors: active) { section { border: 1px solid } }
      ${css}
    </style>
    <section>Shipping included</section>
    <output id="total">$12</output> <button id="next">Next</button>
  </html>`);
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH });
  try {
    const frame = 'section { border: 1px solid; padding: 5px }';
    const fit = '@media (forced-colors: active) { section { padding: 6px } }';
    const result = await compareModes(browser, {
      selectors: ['#total', '#next'],
      context: 'chromium ' + browser.version() + ' | en | shipping shown',
      pageOptions: { viewport: { width: 320, height: 480 }, offline: true },
      before: show(''),
      after: show(frame + fit)
    });
    console.log(result.differences);
    if (result.differences.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
```

预期输出为 `[]`。将最后一个回调改为 `after: show(frame)`，普通颜色下仍然一致，强制颜色下两个锚点都会上移 2 个 CSS 像素。两条差异的 `mode` 为 `active`，`field` 为 `y`，`delta` 为 `-2`，进程退出码为 1。`fit` 增加的内距恢复了原有占位。实际修正前要确认有权改动相应布局。

### 配对规则

- `await compareModes(browser, {selectors, context, pageOptions, before, after})` 创建四个独立的 Playwright 页面。在 `none` 下依次等待 `before(page)` 和 `after(page)` 完成，再在 `active` 下重复这两步。每页用后关闭，失败时也会关闭。只有 `pageOptions` 可省略。四页共用同一份锚点清单和同一个非空白状态标签。函数自行设置 `forcedColors`，拒绝覆盖该选项或传入任何 `tolerance`。
- 用于实际应用时，在两个回调中分别打开对应版本。每个新页面都要重现相同的数据、语言、焦点、悬停、输入方式、滚动位置和展开状态。等待图片、过渡动画与应用更新完成。保持字体、浏览器版本和缩放一致。不同状态和宽度分别调用。函数无法判断业务状态，也无法发现未列入清单的控件。
- 每次稳定采样都通过两条 `matchMedia` 查询核实请求的模式。四页实际 CSS 视口、设备像素比、可视视口、文档语言及窗口滚动位置须一致。函数还会核对各锚点自身和祖先的非零滚动偏移及其相对锚点的层级。传入 `pageOptions.viewport` 时，实测 CSS 视口宽高也须与之相符。模拟手机时记得设置移动端 viewport 元标签。采集不会主动滚动，必要时按可见区域分组。
- 返回值为 `{none, active, differences}`。两种模式各含一组沿用原格式的 `{before, after}` 快照，上下文末尾自动附加 ` | forced-colors: none` 或 ` | forced-colors: active`。只在同一模式内对照，每条差异在原字段外增加 `mode`。复核时建议一起保留四份快照。
- 只有成功返回且 `differences.length === 0` 才算通过，亚像素位移也会报告。条件不符、模拟不受支持，或锚点隐藏、完全被裁切、缺失、重复匹配、不稳定，都会导致本轮失败。先记录并查明原因再重试。

## 对照存档

`capture` 和 `snapshot` 均生成可存为 JSON 的 `{context, width, rects}`。解析两份存档后可直接交给 `compare`。如果已有浏览器测量值，可在同一目录用 Node 运行以下代码。

```js
const { snapshot, compare } = require('./layout.cjs');
const context = 'chromium | narrow | details open';
const a = snapshot(context, 320, { '#next': [80, 44, 52, 24] });
const b = snapshot(context, 320, { '#next': [80.25, 44, 52, 24] });
console.log(compare(a, b));
console.log(compare(a, b, { tolerance: 0.25 }));
```

第一次返回的数组包含 `{ kind: 'change', selector: '#next', field: 'x', before: 80, after: 80.25, delta: 0.25 }`。第二次返回 `[]`。建议保留默认严格比较，确有依据时再预先指定容差。

## 接口与边界

- `await capture(page, selectors, context)` 接收 Playwright 页面、由互不重复的 CSS 选择器字符串组成的非空数组，以及非空白的上下文字符串。每个选择器必须在主文档中恰好匹配一个元素，隐藏的匹配项也计数。元素须可见，裁切后与视口相交的面积须大于零。采集不会滚动页面。它会等待文档字体就绪，并要求连续三次采样时元素身份、位置、尺寸和视口宽度一致，限时三秒。缺失、多重匹配、不可见或不稳定均导致采集失败。
- `snapshot(context, width, rects)` 复制一份非空的选择器映射。视口宽度取正整数 `window.innerWidth`。每个值均为 `getBoundingClientRect()` 返回的 `[x, y, width, height]`，相对视口，单位为 CSS 像素，保留小数。各项须为有限数值，宽、高须为正。导入仅校验数据格式，选择器匹配、可见性和上下文标记需在采集端核实。
- `compare(before, after, options = {})` 校验两份记录，返回全部差异。输入无效会抛错。每个变动字段的差值为改动后减去改动前。显式指定的 `tolerance` 须为有限非负数，分别作用于每个坐标和尺寸，等于阈值时通过，默认为零。`context`、`viewport`、`missing` 和 `extra` 差异均不受容差影响。两次须使用相同的锚点名称，并单独核对必查清单。两份快照均遗漏的控件无法被发现。
- 使用支持 `IntersectionObserver` 和 `Element.checkVisibility` 的现代浏览器。选择器不跨框架或影子根。此检查只测量几何布局，部分可见的控件也可能通过，浮层遮挡也可能漏检。文字、外观、焦点、无障碍和交互需另行验证。
