# 检查改动区域外的布局

[English](layout.md)

选出改造时应保持原位的可见控件。在改动前后分别进入相同状态，采集这些控件的位置和尺寸。按浏览器、显示模式和页面状态逐组配对。差异数组为空表示该组通过，抛出异常或采集失败均按检查失败处理。

## 跑一次前后对照

使用 Node.js 18 或更高版本，在 `layout.cjs` 所在目录运行 `node test_layout.cjs`，仅凭 Node 内置模块即可离线自测。以下浏览器示例还需要本机已有的 `playwright-core` 和 Chromium。如果浏览器可执行文件在 Playwright 缓存之外，用 `BROWSER_PATH` 指定路径。将代码保存为同目录下的 `pair.cjs`，运行 `node pair.cjs`。

示例改动展开后的详情区，保护它下方的合计金额和 Next 按钮。

```js
const { chromium } = require('playwright-core');
const { capture, compare } = require('./layout.cjs');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 480 }, offline: true });
    const context = 'chromium ' + browser.version() + ' | narrow | details open';
    const anchors = ['#total', '#next'];
    async function measure(css) {
      await page.setContent(`
        <style>${css}</style>
        <details><summary>Details</summary><div id="details">Shipping included</div></details>
        <output id="total">$12</output> <button id="next">Next</button>
      `);
      await page.locator('summary').click();
      await page.locator('#details').waitFor({ state: 'visible' });
      return capture(page, anchors, context);
    }
    const before = await measure('');
    const after = await measure('#details { color: teal }');
    const changes = compare(before, after);
    console.log(changes);
    if (changes.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
```

预期输出为 `[]`。把 `color: teal` 换成 `padding-bottom: 1px`，即可看到两个控件都下移了一个 CSS 像素，进程退出码为 1。

用于自己的页面时，把 `setContent` 换成分别打开两个本地版本的导航操作。保持数据、操作和滚动位置相同，等应用、图片和过渡动画就绪。两次使用相同的浏览器版本、视口高度、设备像素比、缩放、输入模式、语言和字体。在上下文字符串中写明引擎、模式和状态。折叠与展开、窄屏与宽屏分别配对。需要滚动时，按可见范围分组采集。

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
