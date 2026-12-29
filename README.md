**English** | [简体中文](README.zh-CN.md)

<p align="center">
  <img src="skills/bevelbay/assets/brand/bevelbay.svg" width="128" height="128" alt="">
</p>

<h1 align="center">BevelBay</h1>

<p align="center"><strong>BevelBay is a retro UI design system for AI coding assistants.</strong></p>

<p align="center">
  <a href="https://syhasnoname.github.io/bevelbay/?lang=en">Site</a> ·
  <a href="https://syhasnoname.github.io/bevelbay/?lang=en#bb-gallery">Demos</a> ·
  <a href="#quick-start">Install</a> ·
  <a href="skills/bevelbay/references/components.md">Components</a> ·
  <a href="skills/bevelbay/SKILL.md">Docs</a>
</p>

https://github.com/user-attachments/assets/9019995c-a06d-43e7-aaa0-17369d522a20

<a id="quick-start"></a>

## <img src="docs/previews/teal98-folder.png" width="26" alt=""> Install the BevelBay Skill

Choose one installation method.

### Command line

Run this command from the project root.

```sh
npx skills add syhasnoname/bevelbay
```

Select your coding assistant and choose **Project** as the installation scope.

### Ask your coding assistant to install the latest stable release

Open the project in your assistant and send this prompt.

```text
Install skills/bevelbay for this project only.
Use the latest stable release tag of github.com/syhasnoname/bevelbay.
If project-level installation isn’t supported or BevelBay is already
installed, stop without overwriting anything.
Check for bevelbay/SKILL.md and report the install path and version.
```

### Manual installation

Download `bevelbay-<version>.zip` from the [latest stable release](https://github.com/syhasnoname/bevelbay/releases/latest). Unzip it and place the `bevelbay` folder in your assistant’s project-level skills directory.

For example, in Codex you should find `.agents/skills/bevelbay/SKILL.md`.

[Installation guide](docs/install.md)

## <img src="docs/previews/teal98-about.png" width="26" alt=""> Start building

Start a **new chat** in the same project and tell the AI what you want to build.

```text
Use $bevelbay and the Teal98 theme to build …
```

In Claude Code or Cursor, type `/` and select `bevelbay` instead.

---

<p align="center"><a href="CONTRIBUTING.md">Contributing</a> &nbsp;·&nbsp; <a href="LICENSE">MIT License</a></p>
