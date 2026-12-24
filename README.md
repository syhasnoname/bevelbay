<p align="center">
  <img src="skills/bevelbay/assets/brand/bevelbay.svg" width="88" height="88" alt="BevelBay pixel lighthouse">
</p>

# BevelBay

**English** · [简体中文](README.zh-CN.md)

BevelBay is a retro UI design system for the web. With **Teal98**, the first theme, your homepage works like a Windows 98 desktop. Open your bio in one window and a photo album in another, then drag them around or minimize them to the taskbar.

It’s all plain HTML, CSS, and JavaScript. Borrow the button styles for an existing page, or build a site with your coding assistant and the [BevelBay Skill](skills/bevelbay/SKILL.md).

[Live demo](https://syhasnoname.github.io/bevelbay/?lang=en) · [Downloads](https://github.com/syhasnoname/bevelbay/releases) · [Teal98 guide](docs/teal98.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [MIT](LICENSE)

![Teal98 desktop with About Me and Summer Album open](docs/previews/desktop-en.png)

## Try the demo

Clone the repo or unzip the source archive, then open [showcase/index.html](showcase/index.html) in your browser. It runs offline with no setup. If the desktop opens in Chinese, click **EN** on the taskbar.

In **Summer Album**, click **Next** to see the red tram at sunset. Switch to Chinese with **中** on the taskbar. The filename changes from `Sunset.bmp` to `晚霞.bmp`, but the tram stays put.

Switch back with **EN** and click the **Components** lighthouse. Choose **Buttons** and hold down **OK** to see the border sink in. Click **Copy code** to get the HTML. If your browser blocks clipboard access, copy the highlighted code by hand. Include [theme.css](skills/bevelbay/assets/themes/teal98/theme.css) on your page.

- To make the [personal homepage](skills/bevelbay/assets/examples/index.html) your own, find `BevelBay.createHome` in the HTML and edit `name`, `bio`, and `message`.
- In [album settings](skills/bevelbay/assets/examples/preferences.html), choose **Reverse**, then **Start preview**. Saved settings last until you reload the page.
- Open the [photo caption editor](skills/bevelbay/assets/examples/states.html) to see Teal98 on just one form. The rest of the page keeps its own styles. See [Styling existing controls](skills/bevelbay/references/controls.md) to try it on your site.
- In the [standalone bookmark manager](skills/bevelbay/assets/examples/bookmarks.html), search for `fonts`. Both results have the same name. Pick one and press **Delete** to check the address before you confirm. [Lists and actions](skills/bevelbay/references/collections.md) explains how to use the same controls in your own app.

The demos follow your browser’s language preferences and fall back to English. To override this, add `?lang=en` or `?lang=zh-CN` to the URL.

## Build a site with a coding assistant

The Skill bundles the demo components with instructions for your coding assistant.

For [Codex](https://developers.openai.com/codex/skills/), copy `skills/bevelbay/` from the repo into your project’s `.agents/skills/` directory. If you have the Skill ZIP, extract it into that directory instead. Check for local edits before replacing an existing copy.

You should now have `.agents/skills/bevelbay/SKILL.md`. If your assistant can read this repo, you can also point it directly to [skills/bevelbay/SKILL.md](skills/bevelbay/SKILL.md).

> Use $bevelbay and the Teal98 theme to build my homepage in English. Put About Me and Summer Album in separate windows. I’d like to swipe through the photos on my phone.

Edit a line or two of your bio, then ask for another window.

> Add a Notes window with two short posts. Use the existing desktop and taskbar. Keep the bio I just wrote.

The site and the conversation can be in different languages.

> Use $bevelbay to build a homepage in Simplified Chinese with 关于我 and 夏日相册. Reply in English.

## Style a button with CSS

Copy [theme.css](skills/bevelbay/assets/themes/teal98/theme.css) next to your HTML file and keep the [license](LICENSE) with it. The `.rui98` wrapper limits the styles to this part of the page.

```html
<link rel="stylesheet" href="./theme.css">
<div class="rui98">
  <button class="rui-btn" type="button">Open album</button>
</div>
```

For checkboxes, radio buttons, select menus, progress bars, and fieldsets, load [forms.css](skills/bevelbay/assets/themes/teal98/forms.css) after `theme.css`. See the [controls guide](skills/bevelbay/references/controls.md) for the CSS classes. Your existing validation and submit handlers stay in place.

<p>
  <img src="docs/previews/mobile-en.png" width="288" alt="Summer Album on a phone">
  <img src="docs/previews/preferences-en.png" width="288" alt="Teal98 applied to the album settings panel">
</p>

## Version and license

This is the [0.2.0-rc.1 release candidate](docs/releases/0.2.0-rc.1.md). For this exact version, use the examples in the source archive. The [previous public preview](https://github.com/syhasnoname/bevelbay/releases/tag/v0.1.0-rc.3) predates the bookmark manager and photo caption editor. If you used the early Retro UI preview, see the [migration notes](docs/teal98.md#migration).

The [MIT license](LICENSE) covers the code, documentation, and original artwork. Copyright (c) 2026 BevelBay contributors.
