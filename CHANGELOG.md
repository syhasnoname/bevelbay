# BevelBay changelog

[English](#english) · [简体中文](#简体中文)

## English

### 0.1.0-rc.3 · First public prerelease

- English and Simplified Chinese are available in the Teal98 showcase, homepage and album settings. The demos follow browser preferences, accept `?lang=en` or `?lang=zh-CN` and let visitors change languages without reloading.
- Each desktop supports its own locale and message overrides. Switching languages keeps open windows, the current photo, playback and form edits. Existing desktop calls without a locale keep their Chinese default.
- The Skill distinguishes the language of the conversation from that of the resulting site. Setup, development and integration guides are available in both languages.
- For the bilingual starter, copy `assets/locales/language.js` along with the updated examples. See the [migration guide](docs/teal98.md#migration).

### 0.1.0-rc.2 · Early preview

- Named the project BevelBay and its first theme Teal98. Added the pixel lighthouse, the `$bevelbay` Skill, MIT license, separate source and Skill archives and three-engine browser tests.
- Introduced the `BevelBay` API with support for the original `RetroUI` alias and `.rui98` classes.

### 0.1.0-rc.1 · Early preview

- Introduced the Retro UI desktop, Start menu, taskbar, photo album, native form styles and standalone settings example.

## 简体中文

### 0.1.0-rc.3 · 首个公开预发布版

- Teal98 展示页、主页和相册设置支持英文与简体中文。可跟随浏览器语言，通过 `?lang=en` 或 `?lang=zh-CN` 指定初始语言，也能在页面内切换。
- 每个桌面可独立指定语言和覆盖文案。切换时保留窗口、照片、放映进度和表单修改。旧项目调用桌面接口时未指定语言，仍沿用中文。
- Skill 区分对话语言与网页语言。安装、贡献及接入指南提供中英文版本。
- 更新双语样例时，记得一起复制 `assets/locales/language.js`。详见[迁移说明](docs/teal98.zh-CN.md#从早期预览迁移)。

### 0.1.0-rc.2 · 早期预览

- 项目定名为 BevelBay，首款主题名为 Teal98。新增像素灯塔、`$bevelbay` Skill、MIT 许可、独立 Skill 包和源码包，以及三引擎浏览器测试。
- 新代码使用 `BevelBay`。旧 `RetroUI` 入口与 `.rui98` 样式仍可使用。

### 0.1.0-rc.1 · 早期预览

- 以 Retro UI 为工作名。支持中文桌面、开始菜单、任务栏、窗口切换、相册、原生表单换肤和独立设置示例。
