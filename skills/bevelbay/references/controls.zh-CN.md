# 用 Teal98 给局部换肤

[English](controls.md)

新建 BevelBay 页面默认使用 Teal98。已有页面未要求换肤时保留目标区域的外观。需要 Windows XP 风格或已有 XP 区域时，参阅 [CobaltXP](cobaltxp.zh-CN.md)。[只改文案](changes.zh-CN.md)时只动指定实例和语言。

调整外观前，找到原有元素、样式、事件绑定和状态来源，核对用户的手改。确认 Teal98 的 [theme.css](../assets/themes/teal98/theme.css) 支持所需状态。优先复用项目中兼容的文件，只把缺少的原件连同 [MIT 许可](../LICENSE) 复制到项目中。按站点的部署路径加载样式，每份只加载一次。不要直接引用本机的 Skill 安装目录。

## 只给一个按钮换肤

沿用已有的 `.rui98` 祖先元素，或给最近的无主题独立容器加上这个类。不要嵌套或叠加主题根。下面只给「预览」加 `rui-btn`，「取消」保留原有样式。

```html
<div class="actions rui98">
  <button class="preview rui-btn" type="button" data-action="preview">预览</button>
  <button type="button">取消</button>
</div>
```

保留原节点、类名、ID、标签、字段名、类型、值、表单归属和事件处理。增加包裹元素前，检查直接子元素选择器和 flex 或 grid 布局。复用已有主题容器，保留局部定制的 `--rui-*` 变量和手动修改。

## 控件会重新渲染时

修改模板或渲染函数。只给当前节点加类，节点被替换后样式就会消失。同一条记录可能出现在多个视图里，要同时核对组件实例、稳定的记录 ID 和具体操作。保留宿主的渲染键、状态和事件绑定。

以图库的「收藏」按钮为例。每次渲染时，把应用原本生成的类名数组作为 `base` 传入，用返回的字符串设置按钮类名。`aria-pressed` 仍由应用设置。只有目标按钮获得局部标记 `gallery-accent`。更换 `target` 后，原按钮恢复原有类名，包括之前就有的 `rui-btn`。

```js
function favoriteClasses(base, viewId, photoId, target) {
  const names = new Set(base);
  if (target && viewId === target.viewId && photoId === target.photoId) {
    names.add('rui-btn').add('gallery-accent');
  }
  return [...names].join(' ');
}
```

优先更新原节点。若宿主会替换节点，沿用其焦点处理逻辑。重绘前记住焦点所在的记录 ID 和操作，只有焦点确实丢失且对应控件仍可用时才恢复。若用户已移走焦点，就让焦点留在新位置。

换肤前先[核对可用空间](changes.zh-CN.md#保持周边布局)。按钮的字体、行高、图标间距和基线可能挤动样式未变的其他控件。Teal98 的内阴影不占布局空间。核对实际边框和内边距，也要检查强制颜色模式。在目标范围内保留宿主的尺寸，让长文本能换行，避免裁切。

## 在目标控件上解决样式冲突

用浏览器开发者工具逐个检查受影响的状态，从计算样式追溯到实际生效的规则，核对层叠层、选择器优先级和源码顺序。主题已生效时无需覆盖。保留共享样式，避免全局重置，也不要在共享选择器上加 `:where(:not(.rui-btn))`，否则已有主题按钮也可能失去原有样式。

假设 `.gallery .favorite:hover` 只覆盖了 `background-color`。在应用样式表中，仅为带标记的按钮覆盖这一项。悬停时保留选中底色，即使按钮已禁用。

```css
.rui98 .favorite.rui-btn.gallery-accent:hover {
  background-color: var(--rui-face);
}
.rui98 .favorite.rui-btn.gallery-accent[aria-pressed="true"]:hover {
  background-color: var(--rui-light);
}
```

若行内按钮发生位移，只在该按钮上恢复原有对齐方式、字体和上下内边距，不要为修正一个按钮把整行改成 flex 布局。下例仅适用于 `#main` 中这几项原本采用浏览器默认值的目标按钮。

```css
#main.rui98 .favorite.gallery-accent {
  vertical-align: baseline;
  font: revert;
  padding-block: revert;
}
```

## CSS Modules 与按需加载的样式

- 先查宿主从哪里引入样式。复用全局的 `theme.css`，按需加载的样式仍由原路由或组件引入。只改源文件，不要写死构建生成的类名或打包文件路径。
- 保留全局类名 `rui98` 和 `rui-btn`。若样式模块以 `styles` 导入，局部标记定义为 `.accent`，上例的目标分支就用 `names.add('rui-btn').add(styles.accent)`。若项目支持 `:global()`，悬停选择器可写成 `:global(.rui98) .accent:global(.rui-btn):hover`。选中态也按相同方式限定范围。
- 沿用项目已有的命令和依赖。在开发环境和生产构建预览中，分别直接打开目标页面，再切到其他页面后返回。待样式加载完毕，比较目标及相邻控件上实际生效的规则。若样式表顺序影响结果，调整局部选择器的优先级，再复测两种环境。
- 续改前重读当前源码。换目标时只改 `target`，确认原按钮恢复原有类名。保留用户的手动修改。仅改文案时只动指定文字。

## 选择类名

下列元素只需 `theme.css`。

| 元素 | 添加的类 |
| --- | --- |
| 提交按钮、普通按钮 | `rui-btn` |
| 文本、邮箱或搜索输入框 | `rui-field` |
| 提示或错误文字 | `rui-hint` 或 `rui-error` |
| 凸起面板 | `rui-panel` |
| 下凹图片区或输出框 | `rui-well` |

使用下列控件时，在主题后加载 [forms.css](../assets/themes/teal98/forms.css)。将类名直接加到原生标签。

| 元素 | 添加的类 | 保留的行为 |
| --- | --- | --- |
| `input[type=checkbox]` | `rui-check` | 关联标签扩大点击区域。半选状态由 `input.indeterminate` 控制 |
| `input[type=radio]` | `rui-radio` | 同组使用相同名称，保留原有值 |
| 单选 `select` | `rui-select` | 沿用原生菜单、选项和禁用状态 |
| `progress` | `rui-progress` | 保留 `max`、`value` 和可访问名称 |
| `fieldset` | `rui-group` | 以 `legend` 命名一组相关控件 |

## 由应用管理状态

- 普通按钮用 `:active` 表现按下的瞬间。只有应用管理开关状态的切换按钮才使用 `aria-pressed`。当 `aria-pressed="true"` 的按钮被禁用时，仍能看出它已选中，但按下没有反馈。
- `readonly` 文本框仍可聚焦、复制，有字段名时仍会提交值。输入框直接设置 `disabled` 或从 `fieldset` 继承禁用状态后，Tab 会跳过它，表单也不会提交它的值。
- 保留原生校验和应用显示错误的时机。只有可编辑输入框设置了 `aria-invalid="true"`，主题才显示错误标记。必填框初始为空时，即使匹配 `:invalid`，主题也不会提前标错。

给整个表单换肤时，沿用页面语言和已有的描述关联。下例初始显示提示，错误文字保持隐藏。

```html
<section class="rui98">
  <form class="rui-panel">
    <label for="mail">联系邮箱</label>
    <input class="rui-field" id="mail" name="email" type="email" required aria-describedby="mail-hint">
    <small class="rui-hint" id="mail-hint">收据将发到这个邮箱。</small>
    <small class="rui-error" id="mail-error" hidden>请输入有效的邮箱地址。</small>
    <button class="rui-btn" type="submit">保存</button>
  </form>
</section>
```

应用报告错误时，给输入框设置 `aria-invalid="true"`，移除错误文字的 `hidden`，将 `aria-describedby` 扩展为 `mail-hint mail-error`。纠正后只撤销这几项变化。仅换肤时沿用应用的现有行为，无需引入[控件状态示例](../assets/examples/states.html)和[相册设置](../assets/examples/preferences.html)的脚本。

## 核对改动

- 对照需求检查文件差异和实际加载的资源。比较改动前后相邻的普通控件、已有主题控件和另一视图中同一记录的计算样式与行为，覆盖悬停、按下、选中和禁用状态。
- 让两条记录同名，重排或筛选后再还原。重绘后核对换肤目标的 ID 和 Tab 顺序。分别用键盘和触摸操作，确认每次只触发一次。
- 在 320 像素宽的容器中测试 Tab、触摸和长文本。确认焦点与选中或错误标记同时可见，强制颜色下也要检查。
- 对上面的邮箱表单，分别试用空值、格式错误和有效的邮箱地址。只有有效输入才能提交，且仅提交一次，字段名和值保持原样。
