# Add an app to a desktop

[简体中文](extend.zh-CN.md)

Find the existing `createHome`, `createDesktop`, `register(` calls and app IDs. Reuse the site's window manager and theme. Edit the registration point and the new app's files. Keep the user's profile and existing apps intact.

On either [desktop](desktop.md), register an icon by name. For artwork inside `mount(container, d)`, use the instance’s `d.icon('notes', 16)`. It draws with the function chosen when the desktop was created. If an older host lacks `desk.icon`, preserve its existing calls and check compatibility before upgrading.

The [XP starter](../assets/examples/index-xp.html) already registers `files` and `inbox`. Use `desk.open(id)` for registered apps. Check the actual IDs in older projects first.

## Notes window

Register once in the scope of the existing `desk`. The caller supplies `articles`, each with a `title` and `body`. This example translates the window and navigation labels while preserving the selected article and its original text.

```js
desk.register({
  id: 'notes', icon: 'notes', width: 420, height: 330,
  title: d => d.locale === 'zh-CN' ? '随笔' : 'Notes',
  mount(container, d) {
    const list = document.createElement('nav');
    function localize() {
      list.setAttribute('aria-label', d.locale === 'zh-CN' ? '文章目录' : 'Articles');
    }
    localize();
    const body = document.createElement('article');
    body.className = 'rui-well';
    body.style.whiteSpace = 'pre-wrap';
    for (const item of articles) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'rui-btn';
      button.textContent = item.title;
      button.onclick = () => { body.textContent = item.body; };
      list.append(button);
    }
    container.append(list, body);
    list.firstElementChild?.click();
    return { onLocaleChange: localize };
  }
});
```

One registration creates both a shortcut and a Start menu entry. Use a short `label` for a long `title`. Both accept strings or functions of the desktop instance. For old projects without `setLocale`, use plain strings in the site's language. The built-in icons are `about`, `album`, `start`, `folder`, `inbox`, `notes`, `help`, `speaker` and `code`.

The [Bay Mail](inbox.md) example sets `resizable: true` on its registration. Drag the lower-right grip or focus it and press an arrow key for a 16 px step. Esc returns focus to the app. Resizing respects the workspace bounds and a 304 × 220 px minimum outer size where space permits. Maximizing hides the grip. Other apps opt in individually.

## State and lifecycle

Use `desk.open(id)`, `desk.minimize(id)`, `desk.restore(id)` and `desk.close(id)` for window actions. The desktop manages focus, stacking and the taskbar. The app owns its content state. Closing a window retains its mounted content. A mount function can return `focus()`, `onVisibility(visible, reason)`, `onLocaleChange(locale)` and `destroy()` for focus, timers, text updates and cleanup.

Use `onVisibility` to pause and resume work. Avoid saving zero scroll positions measured while hidden. When the host removes the entire desktop, `desk.destroy()` calls each mounted app's `destroy()` hook.

Check long titles, reopening from another entry and restoring from the taskbar. In a bilingual app, switch languages while reading the second article and confirm the selection survives.
