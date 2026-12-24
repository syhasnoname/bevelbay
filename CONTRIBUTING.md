# Contributing to BevelBay

**English** · [简体中文](CONTRIBUTING.zh-CN.md) · [Project overview](README.md)

We welcome bug reports, translation fixes and small examples. Reports about text clipping, keyboard focus, touch input and unexpected changes to an existing page are especially useful.

## Find the right files

Open [showcase/index.html](showcase/index.html) in your browser to try the components offline.

- The [theme and pixel icons](skills/bevelbay/assets/themes/teal98/) define the look. Scope styles to `.rui98` and use explicit control classes.
- The [desktop](skills/bevelbay/assets/components/) manages window positions, stacking, visibility and focus.
- The [page language helpers](skills/bevelbay/assets/locales/language.js) handle the initial language and switch button. The [examples](skills/bevelbay/assets/examples/) cover a complete desktop and an isolated settings form.
- The [Skill](skills/bevelbay/SKILL.md) and [reference guides](skills/bevelbay/references/) help coding assistants choose which files to use.

Keep native controls, validation and user content intact. For interface changes, check English and Simplified Chinese at wide and narrow widths. Try switching languages with the album open or with unsaved form edits. Check button labels, keyboard focus and accessible names.

## Run tests

Packaging requires Python 3.9 or later. Browser tests also require Node.js 20 or later. We recommend Node.js 22. From the project root, run these commands in a POSIX shell.

```sh
npm ci --ignore-scripts
npm run browsers
npm test
ENGINE=firefox npm test
ENGINE=webkit npm test
```

The first install downloads dependencies and browsers. For a locally installed Playwright-compatible browser, set `BROWSER_PATH` to its executable and select the matching `ENGINE`. See [Playwright's CI guide](https://playwright.dev/docs/ci) for Linux system dependencies.

`npm test` builds and checks the Skill archive, extracts it into a temporary project and tests the APIs, desktop and forms. It also checks the source showcase, including code copying and narrow layouts. Pages run offline. Chromium is the default engine and handles the swipe test. Note whether you used simulated touch or a real device.

The [GitHub Actions workflow](.github/test.yml.example) ships as a template. To run these tests on GitHub in your own fork, move the template to `.github/workflows/test.yml`.

## Build the archives

```sh
python3 scripts/pack.py --source
python3 scripts/check_candidate.py --release --files-only
```

The first command builds three ZIPs in `dist/`. The second checks their contents against the working tree and verifies the release attachments.

- **Skill** — Extract the `bevelbay/` directory into your project's `.agents/skills/`.
- **Source** — This includes the Skill, showcase, docs, developer tools and tests.
- **Static site** — Unzip `*-site.zip` into the directory you want to serve. Keep `index.html` alongside `skills/`, `guide.js`, `guide.css` and `LICENSE`.

For a release, use the two ZIPs and `SHA256SUMS` in `dist/release/v<version>/`. Run `sha256sum -c SHA256SUMS` from that directory on Linux. Keep the site ZIP separate.

After installing the browsers, run `python3 scripts/check_candidate.py --release` to test the packaged site at both `/` and `/bevelbay/` on a temporary local server. Run `npm test` separately for the components and source showcase.

When adding files, check the [packaging file list](scripts/pack.py). Keep local paths, private configuration and old test output out of distributed files.

## Submit a change

Focus on one change and describe how it affects users. Include test results and any environments you could not check. For visual changes, screenshots at desktop and mobile widths help reviewers. Keep the English and Simplified Chinese instructions in sync.

Credit the author, source and license for new assets. The project's code, documentation and original artwork use the [MIT license](LICENSE).
