**English** | [简体中文](CONTRIBUTING.zh-CN.md)

# Contributing to BevelBay

We welcome everything from translation fixes to new components. You can also improve the Skill’s instructions or [share a prompt and an example](https://github.com/syhasnoname/bevelbay/issues/new).

## <img src="docs/previews/teal98-about.png" width="26" alt=""> Report a problem

When you [open an issue](https://github.com/syhasnoname/bevelbay/issues/new?template=bug.md), include the BevelBay version, steps to reproduce the problem, what you expected, and what happened.

- **UI or interaction issues.** Which page did you open? Did you use a keyboard, mouse, or touchscreen? Include the browser, device, viewport width, and language.
- **Unexpected AI output.** Share a prompt and a small example that reproduces the problem. Remove private details first. For a follow-up edit, mention what the assistant should have left alone.

> **Example report** — I renamed “OK” to “Save” by hand. When I asked the assistant to undo just the styling, it changed the label back to “OK” too.

## <img src="docs/previews/teal98-folder.png" width="26" alt=""> Local development

```sh
git clone https://github.com/syhasnoname/bevelbay.git
cd bevelbay
```

In your local `skills/bevelbay/assets/examples/` folder, open the [starter desktop](skills/bevelbay/assets/examples/index.html) (`index.html`) or [album settings](skills/bevelbay/assets/examples/preferences.html) (`preferences.html`) in a browser. Both work offline without installing dependencies or running a server.

| What you’re changing | Where to look |
| --- | --- |
| Appearance | [Component index](skills/bevelbay/references/components.md) · [Teal98](skills/bevelbay/assets/themes/teal98/) · [CobaltXP](skills/bevelbay/assets/themes/cobaltxp/) |
| Keyboard behavior and focus | [Component scripts](skills/bevelbay/assets/components/) · [Desktop windows](skills/bevelbay/assets/components/desktop.js) · [Confirmations](skills/bevelbay/assets/components/confirm.js) |
| Examples and translations | [Pages and scripts](skills/bevelbay/assets/examples/) · [Language switching](skills/bevelbay/assets/locales/language.js) |
| Skill instructions | [SKILL.md](skills/bevelbay/SKILL.md) · [Dependencies](skills/bevelbay/references/components.md#minimum-files--最少文件) · [Follow-up edits](skills/bevelbay/references/changes.md) |
| Website | [Website build and test guide](website/README.md) |

Scope Teal98 styles to `.rui98` and CobaltXP styles to `.rui-theme-cobaltxp`. Never nest theme roots or put both classes on one element. Target controls with explicit classes and preserve native behavior, form validation, and user input.

## Check your changes

**Docs and translations.** Compare both languages and follow any links you changed. Update both English and Simplified Chinese when revising instructions.

**UI and interactions.** Try both languages at wide and narrow widths. Check for clipped labels, incorrect accessible names, and lost keyboard focus. After a language switch, the album should show the same photo and the form should keep your edits.

> In Album Settings, change **Interval** from **3 sec** to **5 sec**. Select **中** to switch to Chinese without saving. The interval should still read **5 秒** and the status should say **更改未保存**.

**Skill instructions.** Try the same prompt before and after your edit. Note which components the assistant chose, which files it changed, and whether it touched anything outside the requested scope.

<details>
<summary><strong>Run browser tests</strong></summary>

Use a POSIX shell in the repository root. Browser tests require Node.js 20+ (22 recommended). Packaging also requires Python 3.9+. The first install downloads dependencies and browsers.

```sh
npm ci --ignore-scripts
npm run browsers
```

Choose a test to run against the source. The first checks album settings. The second checks the Teal98 bookmark manager, including deletion of bookmarks with identical titles.

```sh
node tests/preferences.cjs
node tests/bookmarks.cjs
```

To test the packaged Skill, choose one of the following commands. [Chromium is the default](tests/browser.cjs).

```sh
npm test
ENGINE=firefox npm test
ENGINE=webkit npm test
```

`npm test` rebuilds the current version’s Skill ZIP in `dist/`, compares it with the source, and extracts it into a temporary project. It checks installation, component APIs, forms, the desktop, and narrow layouts.

Only Chromium runs the [desktop album swipe test](tests/starter-desktop.cjs), which uses simulated touch. When reporting touch results, say whether you used emulation or a real device.

**Local browsers and continuous integration**

To use a local Playwright-compatible browser, set `BROWSER_PATH` to its executable and `ENGINE` to the matching engine. See [Playwright’s CI guide](https://playwright.dev/docs/ci) for Linux dependencies.

To enable automated tests on your fork, copy the [GitHub Actions template](.github/test.yml.example) to `.github/workflows/test.yml`.

</details>

## Open a pull request

Keep each PR focused on one change. Use the [PR template](.github/PULL_REQUEST_TEMPLATE.md) to describe the change and how you tested it.

- **What changed?** Explain what users will notice and link any related issues. Screenshots at wide and narrow widths help with visual changes.
- **How did you check it?** List the commands you ran, browsers and languages you tried, results, and anything you couldn’t test.

For new assets, credit the author and include the source and license. If you add files for distribution, check the [packaging list](scripts/pack.py).

<a id="build-the-archives"></a>

<details>
<summary><strong>Build the archives and verify a release</strong></summary>

These commands run locally and publish nothing. Keep local paths, private settings, and previous test output out of the archives.

**To verify existing archives**, run `python3 scripts/verify_release.py`. Omit `--build` and skip the packaging commands to avoid overwriting the originals.

**To build fresh archives and check the files** without browsers, run the following commands.

```sh
python3 scripts/pack.py --source
python3 scripts/verify_release.py --files-only
```

The first command creates three ZIPs in `dist/`. The second compares them with the working tree, checks the release attachments, and rebuilds from the source ZIP for a byte-for-byte comparison.

- **Skill** contains the `bevelbay/` folder to extract into a project’s `.agents/skills/`.
- **Source** includes the Skill, website sources, documentation, developer tools, and tests.
- **Static site** ships separately for deployment. Extract `*-site.zip` into the directory you serve, keeping `index.html`, `skills/`, and `LICENSE` together.

Release attachments in `dist/release/v<version>/` include the Skill ZIP, source ZIP, and `SHA256SUMS`. On Linux, run `sha256sum -c SHA256SUMS` in that directory.

**To build fresh archives and run the full checks**, install the browsers, then run `python3 scripts/verify_release.py --build`.

The full check extracts a clean source copy for each of Chromium, Firefox, and WebKit. It runs component and offline website tests, then checks the packaged site at both `/` and `/bevelbay/`. It also checks bilingual docs, local links, the license, and version numbers, then compares rebuilt archives and attachments byte for byte.

Use `--engine firefox` to run a single engine and `--offline` for a cached npm install. The script writes JSON reports to `dist/checks/` and exits with a nonzero status on failure.

</details>

## License

BevelBay’s code, documentation, and original artwork use the [MIT license](LICENSE).

[Back to the project](README.md)
