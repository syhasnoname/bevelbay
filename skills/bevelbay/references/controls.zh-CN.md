# 用 Teal98 给局部换肤

[English](controls.md)

先加载 [theme.css](../assets/themes/teal98/theme.css)，将 `.rui98` 加到用户指定范围内最小的合适容器。保留原来的类名、ID、标签、字段名、输入类型、校验、框架绑定和提交事件。独立按钮缺少容器时，先检查增加包裹元素是否会影响布局。

| 元素 | 添加的类 |
| --- | --- |
| 提交按钮、普通按钮 | `rui-btn` |
| 文本、邮箱等输入框 | `rui-field` |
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

沿用原有标签层级和界面语言。下面示意类的组合。

```html
<section class="rui98">
  <form class="rui-panel">
    <label for="mail">联系邮箱</label>
    <input class="rui-field" id="mail" name="email" type="email" required>
    <button class="rui-btn" type="submit">保存</button>
  </form>
</section>
```

局部换肤只需 CSS，样式覆盖限定在目标表单内。独立的[相册设置示例](../assets/examples/preferences.html)还使用自己的 CSS、JavaScript 和 `locales/language.js` 演示双语切换。仅换肤时无需引入这些脚本。

对于邮箱表单，分别试用空值、错误和有效邮箱。确认一次操作只提交一次，表单外的样式和行为保持原样。
