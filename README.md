<p align="center">
  <img src="skills/bevelbay/assets/brand/bevelbay.svg" width="88" height="88" alt="BevelBay pixel lighthouse">
</p>

# BevelBay

**English** · [简体中文](README.zh-CN.md)

BevelBay is a retro UI design system for the web. With **Teal98**, the first theme, your homepage works like a Windows 98 desktop. Open your bio in one window and a photo album in another, then drag them around or minimize them to the taskbar.

For a Windows XP look, try [CobaltXP](skills/bevelbay/references/cobaltxp.md) on a [settings form](skills/bevelbay/assets/examples/album-settings.html?lang=en). Give it a blue frame and rounded buttons while the rest of the page keeps its own styles.

It’s all plain HTML, CSS, and JavaScript. Borrow the button styles for an existing page, or build a site with your coding assistant and the [BevelBay Skill](skills/bevelbay/SKILL.md).

[Live demo](https://syhasnoname.github.io/bevelbay/?lang=en) · [Downloads](https://github.com/syhasnoname/bevelbay/releases) · [Teal98 guide](docs/teal98.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [MIT](LICENSE)

![Teal98 desktop with About Me and Summer Album open](docs/previews/desktop-en.png)

## Try the demo

Clone the repo or unzip the source archive, then open [showcase/index.html](showcase/index.html) in your browser. It runs offline with no setup. If the desktop opens in Chinese, click **EN** on the taskbar.

In **Summer Album**, click **Next** to see the red tram at sunset. Switch to Chinese with **中** on the taskbar. The filename changes from `Sunset.bmp` to `晚霞.bmp`, but the tram stays put.

Switch back with **EN** and click the **Components** lighthouse. Choose **Buttons** and hold down **OK** to see the border sink in. Click **Copy code** to get the HTML. If your browser blocks clipboard access, copy the highlighted code by hand. Include [theme.css](skills/bevelbay/assets/themes/teal98/theme.css) on your page.

- To make the [personal homepage](skills/bevelbay/assets/examples/index.html) your own, find `BevelBay.createHome` in the HTML and edit `name`, `bio`, and `message`.
- Try [two themes side by side](skills/bevelbay/assets/examples/album-pair.html?lang=en). Start editing the personal album, then switch its theme. The shared album stays in Teal98. Open the [CobaltXP tool](skills/bevelbay/assets/examples/album-tool.html?lang=en) to see its title and status bars, or [use just the form controls](skills/bevelbay/references/cobaltxp.md).
- In the [CobaltXP print queue](skills/bevelbay/assets/examples/print-queue.html?lang=en), select job **102** and press **Delete**. Check the job number, then cancel or remove it. Job **101** has the same filename. The demo never sends anything to a printer.
- In [Teal98 album settings](skills/bevelbay/assets/examples/preferences.html), choose **Reverse**, then **Start preview**. Saved settings last until you reload the page.
- Open the [photo caption editor](skills/bevelbay/assets/examples/states.html) to see Teal98 on just one form. The rest of the page keeps its own styles. See [Styling existing controls](skills/bevelbay/references/controls.md) to try it on your site.
- Open the bookmark manager in [Teal98](skills/bevelbay/assets/examples/bookmarks.html?lang=en) or [CobaltXP](skills/bevelbay/assets/examples/bookmarks-xp.html?lang=en). Search for `fonts` and select the second **Pixel Fonts**. Switch languages. The name changes, but the address still ends in `/han`. [Lists and actions](skills/bevelbay/references/collections.md) shows how the two pages share the same controls.
- Open [Photo Desk](skills/bevelbay/assets/examples/commands.html). Choose **View → Next**, then open the photo from the toolbar. [Menu bars and toolbars](skills/bevelbay/references/commands.md) shows how to wire both controls to the same action.
- In [Album Folders](skills/bevelbay/assets/examples/folders.html), use the arrow keys to browse to Winter, then press **Enter**. The [folder tree guide](skills/bevelbay/references/tree.md) shows how your app decides when to switch folders.
- Try [File Manager](skills/bevelbay/assets/examples/files.html) on its own or launch **Files** from the [local desktop](showcase/index.html). Open a photo, switch languages and go back to the same file. See [how the controls work together](skills/bevelbay/references/files.md).
- Open [Bay Mail](skills/bevelbay/assets/examples/inbox.html?lang=en) and read part of M-06. Narrow the window and switch languages to keep reading. Try it [on the desktop](showcase/index.html?lang=en&app=inbox), or see how [Mail search](skills/bevelbay/assets/examples/mail-search.html?lang=en) adds just a reading pane to a list.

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

For an existing site, tell the assistant which form should change and what should stay put.

> Use $bevelbay to give the shipping address form a Windows XP look. Keep the billing form and order summary as they are.

Already have a site? The [guide to updating a page](skills/bevelbay/references/changes.md) shows how to reuse your existing controls and keep hand edits between requests.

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

## Test an assistant’s edits

Start with the [sample session](evals/benchmark/README.md#try-a-synthetic-session) in the source ZIP. Run it offline with Python 3.9+ to see how a failed first draft and a successful repair appear in the same report.

The three fixed exercises below use the **0.4.0 Skill** for reproducibility. To test a different package, use the [general scorer](evals/benchmark/README.md#prepare-a-real-input) or compare two versions in pairs.

Will your assistant keep your edits when it undoes an earlier change? Try the [mail filter task](evals/benchmark/mail.md) in the source tree and [score the results](evals/benchmark/README.md).

[Try two standalone app tasks](evals/benchmark/generation.md) to see how an assistant builds a print calculator and combines a tree, list and reading pane in a sound archive.

Try [Harbor pickup](evals/benchmark/harbor.md) to see how a change holds up in a Vite build, after repeated mounts and through two selective undos.

Changing one control? [Check that its neighbors stay put](evals/benchmark/layout.md). To compare two Skills, [review the same edit in pairs](evals/benchmark/paired.md).

Already using the fixed tasks? [Set aside a fresh task](evals/benchmark/holdout.md) and compare the results with your plan before you share any counts.

## Version and license

[Try the photo club demo](tests/fixtures/album-host/demo.html?lang=en) in the [0.8.0-alpha.3 preview](docs/releases/0.8.0-alpha.3.md#english). Give the personal album XP buttons, then switch to a toolbar. Press Tab in each album to hear or see which controls take focus. The shared album keeps its original shortcuts.

Try [Bay Album](docs/releases/0.8.0-alpha.2.md#english) in [Teal98](skills/bevelbay/assets/examples/bay-album.html?lang=en) or [CobaltXP](skills/bevelbay/assets/examples/bay-album-xp.html?lang=en). Give the two photos named `Bay.bmp` different notes, then swap their order. Each note stays with its photo.

In the [0.8.0-alpha.1 preview](docs/releases/0.8.0-alpha.1.md#english), try the standalone toolbar in [CobaltXP](skills/bevelbay/assets/examples/toolbar-xp.html?lang=en) or [Teal98](skills/bevelbay/assets/examples/toolbar.html?lang=en). Use the arrow keys to move between buttons, then press Space to mark a favorite.

[BevelBay 0.7.0](docs/releases/0.7.0.md#english) brings lists and confirmation dialogs to CobaltXP. Try the bookmark manager in [Teal98](skills/bevelbay/assets/examples/bookmarks.html?lang=en) or [CobaltXP](skills/bevelbay/assets/examples/bookmarks-xp.html?lang=en). In a copy of the [two-collection test page](tests/fixtures/bookmark-host/index.html?lang=en), ask your assistant to restyle only the personal bookmarks and their delete dialog.

[BevelBay 0.6.0](docs/releases/0.6.0.md#english) adds CobaltXP for forms and small tools. Existing Teal98 pages need no changes. For customized installations, see the [0.7.0 upgrade guide](docs/releases/0.7.0.md#install-or-upgrade-from-060).

[BevelBay 0.5.0](docs/releases/0.5.0.md#english) introduced the benchmark tools in the source ZIP.

The [0.4.0 release notes](docs/releases/0.4.0.md) cover offline examples, installation and upgrading a customized 0.3.0 site. For the early Retro UI preview, see the [migration notes](docs/teal98.md#migration).

The [MIT license](LICENSE) covers the code, documentation, and original artwork. Copyright (c) 2026 BevelBay contributors.
