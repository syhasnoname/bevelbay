# CobaltXP 表单

[English](cobaltxp.md) · [相册设置](../assets/examples/album-settings.html)

离线打开示例，在地址末尾加 `?lang=zh-CN` 可直接用简体中文打开。改个相册名并保存。取消勾选「自动开始放映」，再点「还原」。刚保存的名字还在，复选框恢复勾选。刷新页面后，两项都会恢复初始值。试着清空名称再保存，可以同时看到错误提示和焦点框。

## 给表单加样式

下面假设页面与 `assets` 目录同级。引入一次 [theme.css](../assets/themes/cobaltxp/theme.css)，用到复选框时再加 [forms.css](../assets/themes/cobaltxp/forms.css)。已有表单保留原来的提交地址、事件、标签和字段名称。

```html
<link rel="stylesheet" href="assets/themes/cobaltxp/theme.css">
<link rel="stylesheet" href="assets/themes/cobaltxp/forms.css">

<form class="rui-theme-cobaltxp rui-panel">
  <label for="album-name">相册名称</label>
  <input class="rui-field" id="album-name" name="album" type="text"
         aria-describedby="album-hint" required>
  <small id="album-hint" class="rui-hint">必填</small>
  <strong id="album-error" class="rui-error" role="alert" hidden>请输入相册名称。</strong>
  <p><label><input type="checkbox" class="rui-check" name="automatic">
    自动开始放映</label></p>
  <button class="rui-btn rui-primary" type="submit">保存</button>
  <button class="rui-btn" type="reset">重置</button>
</form>
```

- 给最小的独立区域加上 `rui-theme-cobaltxp`。需要蓝色边框和暖灰底面时再加 `rui-panel`。不要放进 `rui98` 区域，也不要在同一元素上叠加两个主题类。
- `rui-primary` 给主按钮加蓝色内沿。实际操作由按钮类型和应用决定。原生重置会恢复初始值。[示例脚本](../assets/examples/album-settings.js)把最近保存的设置留在内存里，点「还原」时再读回来。
- 校验失败时设置 `aria-invalid="true"`，让 `aria-describedby` 指向已显示的错误。输入有效后清除错误状态，隐藏错误并重新关联提示。禁用和只读沿用原生 `disabled` 与 `readonly`。给控件四周的焦点框留出空间。
- 复制样式时附上[许可证](../LICENSE)。字体由设备提供，无需主题脚本、图标包、图片或外部请求。海湾风景和相册插画仅用于示例。

本次预览覆盖上述控件。已有 Teal98 桌面、工具栏等组件继续使用原样式。
