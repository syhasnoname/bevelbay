# BevelBay website

English · [简体中文](README.zh-CN.md)

## Build and preview

From the root of a BevelBay checkout, run the following with Python 3.9 or later. The build uses the standard library and works offline.

```sh
python3 website/build.py
```

Open `dist/website/index.html` directly in a browser. For a local HTTP preview, run the command below and open [localhost](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/website
```

The build embeds the three desktops, scripts, styles, artwork and license in one file. Rebuild after edits. The [source template](index.html) uses relative links across the repository. Opening that template via `file://` can block the sandboxed desktops from loading their scripts. Use the built file for offline testing.

The website and [Skill](../skills/bevelbay/SKILL.md) are built separately. This command only writes the homepage. It does not deploy anything.

## Where to edit

| Area | Files |
| --- | --- |
| Layout, language switch, themes and installation | [index.html](index.html), [home.js](scripts/home.js), [home.css](styles/home.css) |
| Coast, room and floppy drive | [coast.js](scripts/coast.js), [journey.js](scripts/journey.js), [hardware.js](scripts/hardware.js), [boot.js](scripts/boot.js) |
| Component gallery | [components.js](scripts/components.js), [components.css](styles/components.css) |
| Disk session, save data and shutdown | [frame.js](demos/frame.js), [taskbar.js](demos/taskbar.js) |
| Artwork and shared components | [Wordmark](assets/wordmark.svg), [BevelBay assets](../skills/bevelbay/assets) |

Each demo has its own `index.html`, a `disk.js` for the artwork, title, app model and bilingual prompt, and a `bridge.js` for communication with the host. The script order in the homepage sets the order of the three disks and the prompt menu. Keep the disk IDs stable for deep links.

- [Yi OS 98](demos/yi98/disk.js) is a personal desktop. [Profile settings](demos/yi98/profile.js) are visible in the generated page. Guestbook entries last until reload.
- [Bay City 98](demos/baycity/disk.js) includes a city builder and a six-page guide. Save manually before switching disks. The host stores one city in local storage, with an in-memory fallback until reload.
- [WIN 98](demos/desktop98/disk.js) is a Chinese desktop with apps and games. Both [WIN 98](demos/desktop98/playlist.js) and [Yi OS 98](demos/yi98/playlist.js) use online music previews. External sites, GitHub data and music previews need a network connection.

## Browser checks

Use the repository's Node.js and Playwright Core setup. With Node.js 20 or later, run `npm ci` and `npm run browsers` once if needed. Build the homepage first. From the repository root, run the offline checks in a POSIX shell.

```sh
for suite in integration components dos get-started yi98 baycity desktop98; do
  node "website/tests/$suite.cjs" || exit 1
done
```

Chromium is the default. Set `ENGINE=firefox` or `ENGINE=webkit` for another engine. [Browser setup](../tests/browser.cjs) also accepts a custom executable. To check an HTTP preview, set `WEBSITE_URL` to its base URL without a query string or fragment. Run `node website/tests/winamp.cjs` separately for a live playback check in Chromium.
