window.bootYi = function (state) {
  'use strict';
  const {visits=1, entries=[]} = state || {};
  const root = document.querySelector('#desktop');
  installIcons();
  const desk = BevelBay.createDesktop(root, { locale: 'zh-CN' });
  document.title = 'Yi OS 98 · ' + profile.name + ' 的个人主页';
  const icon = BevelBay.icon;
  function node(tag, cls = '', text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function button(text, action, symbol) {
    const el = node('button', 'rui-btn', text);
    el.type = 'button';
    if (symbol) el.prepend(icon(symbol, 20));
    el.onclick = action;
    return el;
  }
  // Guard both app buttons and the desktop's dynamically mounted window controls.
  root.addEventListener(
    'keydown',
    (e) => {
      if (
        e.target.matches('button, a') &&
        e.key === 'Enter' &&
        e.repeat &&
        !e.isComposing &&
        e.keyCode !== 229 &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.shiftKey
      )
        e.preventDefault();
    },
    true,
  );

  function siteURL(value, domain, fallback) {
    if (value) {
      try {
        const url = new URL(value);
        if (
          url.protocol === 'https:' &&
          !url.username &&
          !url.password &&
          (url.hostname === domain || url.hostname.endsWith('.' + domain))
        )
          return url.href;
      } catch {}
    }
    return fallback;
  }
  const sites = {
    bilibili: {
      title: 'bilibili',
      url: siteURL(profile.bilibili, 'bilibili.com', 'https://www.bilibili.com/'),
    },
    github: { title: 'GitHub', url: siteURL(profile.github, 'github.com', 'https://github.com/') },
  };
  let explorer;
  function browse(id) {
    desk.open('home');
    explorer.visit(sites[id].url);
  }
  function favorites() {
    const links = node('nav', 'ie-favorites');
    links.setAttribute('aria-label', 'IE 收藏夹');
    const homeLink = button('IE 浏览器', () => open('home'), 'ie');
    homeLink.className = 'launch-ie';
    links.append(homeLink);
    for (const [id, site] of Object.entries(sites)) {
      const link = node('a', '', site.title);
      link.href = site.url;
      link.title = '在 Internet Explorer 中打开 ' + site.title;
      link.prepend(icon(id, 19));
      link.onclick = (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        browse(id);
      };
      links.append(link);
    }
    return links;
  }
  let player;
  function playTrack(index) {
    desk.open('music');
    player.select(index);
  }
  const os = systemApps({ entries, desk, root, open, node, button, icon, menu, playTrack });
  const readmeHeight = matchMedia('(pointer: coarse)').matches ? 560 : 506;
  root.style.setProperty('--readme-half', readmeHeight / 2 + 'px');
  const apps = [
    ['computer', '我的电脑', 'about', '我的电脑', 650, 434, os.computer],
    ['home', 'IE 浏览器', 'ie', 'Internet Explorer', 812, 624, home],
    ['readme', 'README.txt', 'readme', 'README.txt - 记事本', 550, readmeHeight, readme],
    ['dos', 'MS-DOS', 'code', 'MS-DOS 提示符', 532, 356, os.terminal],
    ['music', 'Winamp', 'amp', 'Winamp', 368, 408, (el) => (player = musicPlayer(el))],
    ['contact', '电子邮件', 'inbox', 'Outlook Express - 联系我', 440, 272, contact],
    ['bin', '回收站', 'bin', '回收站', 514, 356, os.bin],
    ['notes', '随笔本', 'notes', '随笔本 - 记事本', 494, 408, notes],
    ['guest', '留言簿', 'readme', '本地留言簿', 395, 394, os.guest],
    ['tasks', '任务管理器', 'code', 'Yi OS 任务管理器', 394, 372, os.tasks],
  ];
  const compactHeight = {
    readme: 514,
    computer: 470,
    home: 730,
    notes: 565,
    music: 486,
    bin: 460,
    contact: 315,
  };
  const quick = node('div', 'quick');
  root.querySelector('.rui-tasks').before(quick);
  for (const [id, label, symbol, title, w, h, mount] of apps) {
    desk.register({
      id,
      label,
      icon: symbol,
      title,
      width: w,
      height: h,
      mount,
      compactHeight: compactHeight[id],
      resizable: ['readme', 'home', 'dos', 'computer', 'bin'].includes(id),
    });
    const shortcut = root.querySelector('.rui-shortcut[data-app="' + id + '"]');
    if (id === 'home') {
      const launch = button('', () => desk.open(id), 'ie');
      launch.className = 'rui-shortcut';
      launch.title = 'Internet Explorer';
      launch.setAttribute('aria-label', label);
      quick.append(launch);
    }
    if (['notes', 'guest', 'tasks'].includes(id)) {
      shortcut.title = title;
      shortcut.setAttribute('aria-label', label);
      quick.append(shortcut);
    }
  }
  const tray = node('div', 'tray');

  const sound = button('', () => open('music'), 'speaker');
  sound.title = '打开 Winamp';
  sound.setAttribute('aria-label', sound.title);
  const clock = root.querySelector('time');
  clock.before(tray);
  tray.append(sound, clock);
  desk.open('readme');
  startup(root);

  function positioned(el) {
    const frame = el.parentElement;
    frame.classList.add('centered');
    const release = () => frame.classList.remove('centered');
    for (const target of frame.querySelectorAll('.rui-titlebar,.rui-resize')) {
      target.addEventListener('pointermove', (e) => {
        if (target.hasPointerCapture(e.pointerId)) release();
      });
    }
    frame.addEventListener('keydown', (e) => {
      if ((e.shiftKey || e.target.matches('.rui-resize')) && e.key.startsWith('Arrow'))
        queueMicrotask(() => {
          if (e.defaultPrevented) release();
        });
    });
  }
  function avatar() {
    const avatar = node('div', 'portrait');
    if (profile.avatar) {
      const img = new Image();
      img.alt = profile.name + ' 的头像';
      img.onerror = () => img.replaceWith(pixels.portrait());
      img.src = profile.avatar;
      avatar.append(img);
    } else avatar.append(pixels.portrait());
    return avatar;
  }
  function menu(items, callback, extra = {}) {
    const menus = node('div', 'rui-menubar');
    menus.setAttribute('aria-label', '记事本菜单');
    const labels = Object.fromEntries(apps.map(([id, label]) => [id, label]));
    for (const [id, site] of Object.entries(sites)) labels[id] = site.title;
    Object.assign(labels, {
      close: '关闭窗口',
      minimize: '最小化',
      zoom: '最大化 / 还原',
      copy: '复制自我介绍',
      newTab: '在新标签页打开',
      focusAddress: '输入网址',
      ...extra,
    });
    for (const [name, ...ids] of items) {
      const group = node('div', 'rui-menu-group');
      const popup = node('div', 'rui-menu');
      popup.hidden = true;
      for (const id of ids) {
        const entry = node('button', '', labels[id]);
        entry.dataset.command = id;
        popup.append(entry);
      }
      group.append(node('button', '', name), popup);
      menus.append(group);
    }
    return { menus, mount: () => BevelBay.createMenuBar(menus, { onCommand: callback }) };
  }
  function readme(el) {
    positioned(el);
    el.classList.add('readme');
    const file = node('article', 'rui-well paper');
    const page = node('div', 'document');
    const top = node('div', 'identity');
    const intro = node('div', 'greeting');
    const heading = node('h1');
    heading.append(wordmark());
    const tagline = node('div', 'edition', 'Personal Edition');
    const greet = node('p', '', '你好，我是 ');
    greet.append(node('b', '', profile.name), profile.role ? '，一名' + profile.role : '', node('i', 'caret'));
    intro.append(heading, tagline, greet);
    top.append(avatar(), intro);
    const bio = node('p', 'bio', profile.bio);
    const actions = node('nav', 'actions');
    for (const [label, id, symbol] of [
      ['我的电脑', 'computer', 'about'],
      ['打开终端', 'dos', 'code'],
      ['联系我', 'contact', 'inbox'],
    ])
      actions.append(button(label, () => open(id), symbol));
    page.append(top, bio, actions, favorites(), webFooter());
    file.append(page);
    const status = node('footer', 'rui-statusbar');
    const state = node('output', 'rui-status-cell live', '系统运行中');
    status.append(
      state,
      node('span', 'rui-status-cell', 'C:\\YI\\README.txt'),
      node('span', 'rui-status-cell', 'UTF-8'),
    );
    const options = menu(
      [
        ['文件(F)', 'notes', 'close'],
        ['编辑(E)', 'copy'],
        ['查看(V)', 'tasks', 'zoom', 'minimize'],
        ['工具(T)', 'dos', 'music', 'home', 'guest'],
        ['帮助(H)', 'computer', 'contact'],
      ],
      async (id) => {
        if (id === 'close') desk.close('readme');
        else if (id === 'minimize') desk.minimize('readme');
        else if (id === 'zoom') el.parentNode.querySelector('[data-action=maximize]').click();
        else if (id === 'copy') {
          try {
            await navigator.clipboard.writeText(greet.textContent + '\n' + profile.bio);
            state.textContent = '已复制';
          } catch {
            const range = document.createRange();
            range.setStartBefore(greet);
            range.setEndAfter(bio);
            window.getSelection().removeAllRanges();
            window.getSelection().addRange(range);
            state.textContent = '请手动复制';
          }
        } else open(id);
      },
    );
    el.append(options.menus, file, status);
    const instance = options.mount();
    return { destroy: () => instance.destroy() };
  }

  function open(id) {
    const homeFrame = root.querySelector('[data-app="home"].rui-window');
    if (id === 'newTab') explorer.external();
    else if (id === 'focusAddress') explorer.focus();
    else if (id === 'close') desk.close('home');
    else if (id === 'minimize') desk.minimize('home');
    else if (id === 'zoom') homeFrame.querySelector('[data-action=maximize]').click();
    else if (Object.hasOwn(sites, id)) browse(id);
    else desk.open(id);
  }

  function home(el) {
    el.classList.add('browser');

    positioned(el);

    const options = menu(
      [
        ['文件(F)', 'newTab', 'close'],
        ['查看(V)', 'zoom', 'minimize'],
        ['收藏(A)', 'bilibili', 'github'],
        ['工具(T)', 'focusAddress', 'music'],
        ['帮助(H)', 'computer'],
      ],
      open,
    );
    const menus = options.menus;
    menus.setAttribute('aria-label', '浏览器菜单');
    const strip = node('div', 'menu-strip');
    const logo = node('div', 'logo');
    logo.append(icon('start', 21));
    strip.append(menus, logo);
    el.append(strip);
    explorer = createExplorer({ el, sites, node, button, icon });
    const bar = options.mount();
    return { destroy: () => bar.destroy(), onVisibility: explorer.visibility };
  }

  function webFooter() {
    const footer = node('footer', 'web-footer');
    const badges = node('div', 'badges');
    const win = node('div', 'badge windows');
    win.append(icon('start', 23), node('div', '', 'Microsoft\nWindows 98'));
    const html = node('div', 'badge html');
    html.append(node('i', 'heart'), node('div', '', 'Made with\nHTML'));
    const music = button('', () => open('music'));
    music.className = 'badge sound';
    music.title = '打开音乐盒';
    music.setAttribute('aria-label', music.title);
    music.append(icon('speaker', 22), node('div', '', 'MUSIC\nBOX'));
    badges.append(win, html, music);
    const count = visits;
    const counter = node('div', 'counter', 'VISITS');
    counter.title = '本页内的开机次数';
    counter.setAttribute('aria-label', '本页访问 ' + count + ' 次');
    const digits = node('span');
    for (const digit of String(count).padStart(6, '0')) digits.append(node('b', '', digit));
    counter.append(digits);
    footer.append(badges, counter);
    return footer;
  }

  function notes(el) {
    el.classList.add('notebook');
    let current = 0;
    const sheet = node('article', 'rui-well sheet');
    if (!profile.notes.length) {
      sheet.textContent = '还没有写下第一篇随笔。';
      el.append(sheet);
      return;
    }
    const position = node('output');
    function page(delta) {
      current = (current + delta + profile.notes.length) % profile.notes.length;
      const note = profile.notes[current];
      position.textContent = current + 1 + ' / ' + profile.notes.length;
      sheet.replaceChildren(
        node('time', '', note.date),
        node('h2', '', note.title),
        node('p', '', note.body),
      );
      sheet.scrollTop = 0;
    }
    const pager = node('div', 'pager');
    pager.append(
      button('上一篇', () => page(-1)),
      position,
      button('下一篇', () => page(1)),
    );
    el.append(sheet, pager);
    page(0);
  }

  function contact(el) {
    el.classList.add('contact');
    const heading = node('h2', '', '给 ' + profile.name + ' 写信');
    heading.prepend(icon('inbox', 32));
    if (!profile.email) {
      const note = node('p', '', 'Yi 尚未公开邮箱。你可以在这台电脑上留一条仅自己可见的便签。');
      el.append(
        heading,
        note,
        button('本地留言簿', () => open('guest'), 'notes'),
      );
      return;
    }
    const email = node('input', 'rui-field');
    email.value = profile.email;
    email.readOnly = true;
    email.setAttribute('aria-label', '电子邮箱');
    const send = node('a', 'rui-btn', '打开邮件应用');
    send.href = 'mailto:' + profile.email;
    const result = node('output');
    const copy = button('复制邮箱', async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(profile.email);
        copied = true;
      } catch {
        if (!el.closest('.is-active')) return;
        email.focus();
        email.select();
        try {
          copied = document.execCommand('copy');
        } catch {
          /* Keep the address selected. */
        }
        if (copied) copy.focus();
      }
      result.textContent = copied ? '已复制邮箱地址' : '请手动复制选中的邮箱地址';
    });
    const actions = node('div', 'actions');
    actions.append(send, copy);
    el.append(heading, email, actions, result);
  }
  window.addEventListener('yi98:stop', () => player?.destroy(), {once:true});
};
