function systemApps({ entries: savedEntries, desk, root, open, node, button, icon, menu, playTrack }) {
  const prompt = "C:\\YI>";
  const skills = profile.skills.length
    ? profile.skills.join(" · ")
    : "本站技术  JavaScript / Canvas / BevelBay";
  const programs = [
    ["README.txt", "readme", "readme"],
    ["Internet Explorer", "ie", "home"],
    ["Winamp", "amp", "music"],
    ["随笔本", "notes", "notes"],
    ["Outlook Express", "inbox", "contact"],
    ["任务管理器", "code", "tasks"],
    ["MS-DOS", "code", "dos"],
    ["留言簿", "readme", "guest"],
  ];
  function terminal(el) {
    el.classList.add("terminal");
    const screen = node("div", "dos-screen rui-well");
    const intro = node(
      "div",
      "",
      "Yi OS 98 [Version 4.10]\n输入 help 查看命令，输入 dir 查看程序。\n",
    );
    const log = node("div");
    log.setAttribute("role", "log");
    const line = node("label", "prompt", prompt);
    const input = node("input");
    input.setAttribute("aria-label", "MS-DOS 命令");
    input.autocomplete = "off";
    input.spellcheck = false;
    input.autocapitalize = "off";
    input.maxLength = 100;
    line.append(input);
    screen.append(intro, log, line);
    el.append(screen);
    const history = [];
    let position = 0,
      draft = "";
    const commands = {
      help: "whoami       关于我\nskills       技术栈\nlife --status  运行状态\ndir          程序目录\nopen 1       打开第 1 个程序\ncomputer     我的电脑\nreadme       回到 README.txt\nnotes        阅读随笔\ncontact      联系我\nwinamp       音乐播放器\ncat          叫醒小猫\ncls          清屏\nexit         退出",
      whoami: [profile.name, profile.role].filter(Boolean).join(" / ") + "\n" + profile.bio,
      skills,
      "life --status": "Online. Still debugging...",
      dir:
        prompt.slice(0, -1) +
        "\n" +
        programs.map(([name], i) => "  " + (i + 1) + "   " + name).join("\n"),
      cat: "  /\\_/\\\n ( o.o )  ♪  喵！试试输入 meow\n  > ^ <",
      meow: "喵，给我放首歌吧。",
    };
    const shortcuts = {
      computer: "computer",
      readme: "readme",
      notes: "notes",
      contact: "contact",
      winamp: "music",
      meow: "music",
    };
    function run(text) {
      const command = text.trim().toLowerCase();
      if (command === "cls" || command === "clear") {
        log.replaceChildren();
        intro.hidden = true;
        return;
      }
      log.append(node("div", "past", prompt + text));
      if (!command) return;
      if (Object.hasOwn(commands, command))
        log.append(node("div", "reply", commands[command]));
      if (Object.hasOwn(shortcuts, command)) open(shortcuts[command]);
      else if (command === "exit") desk.close("dos");
      else if (/^open \d+$/.test(command)) {
        const entry = programs[Number(command.slice(5)) - 1];
        if (entry) open(entry[2]);
        else log.append(node("div", "", "请用 dir 查看程序编号。"));
      } else if (!Object.hasOwn(commands, command))
        log.append(node("div", "", "没有这个命令。试试 help。"));
    }
    input.onkeydown = (e) => {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.keyCode === 229 ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey
      )
        return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (e.repeat) return;
        const text = input.value;
        if (text.trim()) history.push(text);
        position = history.length;
        input.value = draft = "";
        run(text);
        screen.scrollTop = screen.scrollHeight;
      } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        if (position === history.length) draft = input.value;
        position = Math.max(
          0,
          Math.min(history.length, position + (e.key === "ArrowUp" ? -1 : 1)),
        );
        input.value = history[position] ?? draft;
      }
    };
    screen.onclick = () => {
      if (!window.getSelection().toString()) input.focus();
    };
    return {
      focus() {
        input.focus();
        screen.scrollTop = screen.scrollHeight;
      },
    };
  }

  function computer(el) {
    el.classList.add("computer");
    const frame = el.parentElement;
    const app = Object.fromEntries(programs.map((entry) => [entry[2], entry]));
    const places = {
      root: [
        "我的电脑",
        "about",
        [
          ["3½ 英寸软盘 (A:)", "floppy", "floppy"],
          ["本地磁盘 (C:)", "drive", "disk"],
          ["音频 CD (D:)", "cd", "disc"],
          ["控制面板", "panel", "panel"],
          ["打印机", "printer", "printers"],
          ["拨号网络", "web", "network"],
        ],
      ],
      disk: [
        "C:\\",
        "drive",
        [
          ["Program Files", "folder", "software"],
          ["Windows", "folder", "windows"],
          ["YI", "folder", "user"],
        ],
      ],
      software: [
        "C:\\Program Files",
        "folder",
        [app.home, app.music, app.contact],
        "disk",
      ],
      windows: [
        "C:\\Windows",
        "folder",
        [app.tasks, app.dos, ["控制面板", "panel", "panel"]],
        "disk",
      ],
      user: ["C:\\YI", "folder", programs, "disk"],
      disc: [
        "音频 CD (D:)",
        "cd",
        playlist98.map((song, i) => [song.label, "amp", () => playTrack(i)]),
      ],
      panel: [
        "控制面板",
        "panel",
        [
          ["系统", "about", "properties"],
          ["多媒体", "speaker", "music"],
          ["Internet 选项", "ie", "home"],
          app.tasks,
        ],
      ],
      network: [
        "拨号网络",
        "web",
        [["Internet Explorer", "ie", "home"], app.contact],
      ],
      printers: ["打印机", "printer", [], "root", "没有安装打印机。"],
      floppy: [
        "3½ 英寸软盘 (A:)",
        "floppy",
        [],
        "root",
        "驱动器 A: 中没有软盘。",
      ],
      properties: ["系统属性", "about", [], "panel"],
    };
    const history = ["root"];
    let index = 0;
    const commands = {
      back: () => step(-1),
      forward: () => step(1),
      up: () => go(places[history[index]][3] || "root"),
      large: () => list.classList.remove("details"),
      details: () => list.classList.add("details"),
      close: () => desk.close("computer"),
    };
    function run(id) {
      if (Object.hasOwn(commands, id)) commands[id]();
      else if (Object.hasOwn(places, id)) go(id);
      else open(id);
    }
    const labels = {
      ...Object.fromEntries(
        Object.entries(places).map(([id, [name]]) => [id, name]),
      ),
      back: "后退",
      forward: "前进",
      up: "向上",
      large: "大图标",
      details: "列表",
    };
    const bar = menu(
      [
        ["文件(F)", "properties", "close"],
        ["查看(V)", "large", "details"],
        ["转到(G)", "root", "disk", "panel"],
        ["收藏(A)", "readme", "home", "notes"],
        ["帮助(H)", "properties"],
      ],
      run,
      labels,
    );
    bar.menus.setAttribute("aria-label", "资源管理器菜单");
    const strip = node("div", "menu-strip");
    const logo = node("div", "logo");
    logo.append(icon("start", 21));
    strip.append(bar.menus, logo);
    const toolbar = node("nav", "drive-tools");
    const tools = {};
    for (const [id, symbol] of [
      ["back", "◀"],
      ["forward", "▶"],
      ["up", "folder"],
      ["large", "tiles"],
      ["details", "list"],
    ]) {
      const action = button(labels[id], () => run(id));
      const mark =
        symbol.length === 1 ? node("b", "", symbol) : icon(symbol, 19);
      mark.setAttribute("aria-hidden", "true");
      action.prepend(mark);
      tools[id] = action;
      toolbar.append(action);
    }
    const address = node("label", "drive-address", "地址(D)");
    const path = node("select", "rui-select");
    for (const [id, [name]] of Object.entries(places))
      path.add(new Option(name, id));
    path.onchange = () => go(path.value);
    address.append(path);
    const view = node("div", "drive-body rui-well");
    const side = node("aside", "drive-side");
    const list = node("div", "drive-files");
    view.append(side, list);
    const status = node("footer", "rui-statusbar");
    const count = node("output", "rui-status-cell");
    const zone = node("span", "rui-status-cell", "我的电脑");
    zone.prepend(icon("about", 16));
    status.append(count, zone);
    el.append(strip, toolbar, address, view, status);
    function go(id) {
      if (id === history[index]) return;
      history.splice(++index, Infinity, id);
      render();
    }
    function step(delta) {
      if (history[index + delta]) {
        index += delta;
        render();
      }
    }
    function render() {
      const focused = document.activeElement;
      const inList = list.contains(focused);
      const id = history[index];
      const [name, symbol, items, , empty] = places[id];
      path.value = id;
      frame.querySelector(".rui-title").textContent = name;
      tools.back.disabled = index === 0;
      tools.forward.disabled = index === history.length - 1;
      tools.up.disabled = id === "root";
      side.replaceChildren(
        icon(symbol, 36),
        node("h2", "", name),
        node(
          "p",
          "",
          id === "root"
            ? "选择一个驱动器或文件夹，查看其中的内容。"
            : "点击图标打开，或点击「向上」返回上一级。",
        ),
      );
      list.replaceChildren();
      if (id === "properties") {
        list.append(
          node("h2", "", "Yi OS 98"),
          node("p", "", [profile.name, profile.role].filter(Boolean).join(" / ")),
          node("p", "", skills),
        );
        for (const text of profile.experience) list.append(node("p", "", text));
      } else if (empty) list.append(node("p", "", empty));
      for (const [label, iconName, target] of items) {
        const file = button(
          "",
          typeof target === "function" ? target : () => run(target),
        );
        file.className = "drive-item";
        file.append(icon(iconName, 32), node("span", "", label));
        list.append(file);
      }
      if (inList || focused?.disabled)
        (list.querySelector("button") || path).focus({ preventScroll: true });
      view.scrollTop = 0;
      count.textContent = id === "properties" ? name : items.length + " 个对象";
    }
    render();
    const instance = bar.mount();
    return { destroy: () => instance.destroy() };
  }
  function tasks(el) {
    const list = node("div", "rui-well running");
    const title = node("h2", "", "正在运行的应用");
    el.append(
      title,
      list,
      button("我的电脑", () => open("computer"), "about"),
    );
    function sync() {
      const active = new Set();
      for (const task of root.querySelectorAll(".rui-tasks .rui-task")) {
        const id = task.dataset.app;
        active.add(id);
        let row = list.querySelector('[data-process="' + id + '"]');
        if (!row) {
          row = button(task.textContent, () => open(id));
          row.dataset.process = id;
          row.append(node("span"));
          list.append(row);
        }
        const frame = root.querySelector('.rui-window[data-app="' + id + '"]');
        row.lastChild.textContent = frame.classList.contains("is-active")
          ? "活动中"
          : frame.hidden
            ? "后台"
            : "运行中";
      }
      for (const child of [...list.children])
        if (!active.has(child.dataset.process)) child.remove();
    }
    const observer = new MutationObserver(sync);
    observer.observe(root.querySelector(".rui-tasks"), {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-pressed"],
    });
    sync();
    return {
      destroy() {
        observer.disconnect();
      },
    };
  }
  function bin(el) {
    el.classList.add("recycle");
    const files = [
      {
        name: "README.TXT",
        kind: "文本文档",
        icon: "readme",
        text: "ELP  /  多语种视频平台\n\n",
      },
      {
        name: "STATUS.LOG",
        kind: "开发记录",
        icon: "code",
        text: "12.02 项目初始化\n...\n...\n最近在设计社区问答。",
      },
      {
        name: "TODO.TXT",
        kind: "文本文档",
        icon: "notes",
        text: "待办\n\n...\n[ ] VIP体系\n[ ] 会员支付\n    coupon=ELP-TS2X-NGHW-MWTP-ZTCS\n...\n[ ] 部署、生产验证与上线评估",
      },
    ];
    const bar = node("div", "bin-bar");
    const up = button(
      "向上",
      () => render(current ? "folder" : "root"),
      "folder",
    );
    const path = node("div", "rui-well bin-path");
    bar.append(up, path);
    const pane = node("div", "rui-well bin-pane");
    const footer = node("footer", "rui-statusbar");
    const status = node("output", "rui-status-cell");
    footer.append(status, node("span", "rui-status-cell", "回收站"));
    el.append(bar, pane, footer);
    let current;
    function row(item, action) {
      const entry = button("", action);
      entry.className = "bin-entry";
      entry.append(
        icon(item.icon, 22),
        node("span", "", item.name),
        node("span", "", item.kind),
      );
      pane.append(entry);
      return entry;
    }
    function render(level, file) {
      const last = current;
      const navigating = pane.hasChildNodes();
      current = file;
      up.disabled = level === "root";
      path.replaceChildren(
        icon(level === "root" ? "bin" : file?.icon || "folder", 16),
        "回收站" +
          (level === "root" ? "" : "\\ELP") +
          (file ? "\\" + file.name : ""),
      );
      pane.replaceChildren();
      pane.scrollTop = 0;
      if (file) {
        const doc = node("article", "elp-doc");
        doc.append(node("pre", "", file.text));
        pane.append(doc);
        status.textContent = file.kind + " · 只读";
        up.focus();
        return;
      }
      const heading = node("div", "bin-columns");
      heading.append(
        node("span", "", "名称"),
        node("span", "", level === "root" ? "原位置" : "类型"),
      );
      pane.append(heading);
      if (level === "root") {
        const project = row(
          { name: "ELP", kind: "C:\\Dev", icon: "folder" },
          () => render("folder"),
        );
        status.textContent = "1 个对象";
        if (navigating) project.focus();
      } else {
        for (const item of files) {
          const entry = row(item, () => render("file", item));
          if (item === (last || files[0])) entry.focus();
        }
        status.textContent = files.length + " 个文件";
      }
    }
    render("root");
  }
  function guest(el) {
    el.classList.add("guest");
    const heading = node("h2", "", "本地留言簿");
    const text = node("textarea", "rui-field");
    text.placeholder = "给这台电脑留句话…";
    text.maxLength = 300;
    text.setAttribute("aria-label", "留言内容");
    const entries = node("div", "rui-well entries");
    const feedback = node("output", "", "只保存在当前页面，Yi 不会收到。");
    const items = savedEntries;
    const render = () => {
      entries.replaceChildren();
      for (const item of items) entries.append(node("p", "", item));
      if (!items.length) entries.append(node("p", "", "这里还没有留言。"));
      entries.scrollTop = 0;
    };
    const save = button("留下足迹", () => {
      if (!text.value.trim()) {
        feedback.textContent = "请先填写留言。";
        text.focus();
        return;
      }
      items.unshift(
        new Date().toLocaleDateString("zh-CN") + "　" + text.value.trim(),
      );
      if (parent !== window) parent.postMessage({type:'yi98:journal', entries:items}, '*');
      feedback.textContent = "本页已保存，刷新后清空。Yi 不会收到。";
      text.value = "";
      render();
    });
    render();
    el.append(heading, entries, text, feedback, save);
  }
  return { terminal, computer, tasks, bin, guest };
}
