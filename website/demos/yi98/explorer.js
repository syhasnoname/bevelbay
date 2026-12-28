// One IE window, with a history of addresses entered in this desktop.
function createExplorer({ el, sites, node, button, icon }) {
  const frame = el.parentElement;
  const title = frame.querySelector('.rui-title');
  const history = [''];
  let position = 0;
  let suspended = false;
  const controls = node('nav', 'ie-controls');
  controls.setAttribute('aria-label', '浏览器导航');
  const back = button('后退', () => step(-1));
  const forward = button('前进', () => step(1));
  const refresh = button('刷新', render);
  const start = button('主页', () => visit(''));
  for (const [btn, symbol] of [
    [back, '◀'],
    [forward, '▶'],
    [refresh, '↻'],
    [start, '⌂'],
  ]) {
    const mark = node('b', '', symbol);
    mark.setAttribute('aria-hidden', 'true');
    btn.prepend(mark);
  }
  const external = button('新标签页 ↗', openExternal);
  external.classList.add('original');
  controls.append(back, forward, refresh, start, external);

  const row = node('form', 'address');
  const label = node('label', '', '地址(D)');
  const field = node('div', 'address-field');
  const address = node('input', 'rui-field');
  label.htmlFor = address.id = 'address';
  address.inputMode = 'url';
  address.autocomplete = 'off';
  address.autocapitalize = 'off';
  address.spellcheck = false;
  address.setAttribute('aria-label', '地址');
  address.placeholder = '输入网址';
  const favorites = node('datalist');
  favorites.id = 'ie-favorites';
  address.setAttribute('list', favorites.id);
  for (const site of Object.values(sites)) favorites.append(new Option(site.title, site.url));
  field.append(icon('web', 16), address, favorites);
  const go = node('button', 'rui-btn', '转到');
  go.prepend(node('i', 'arrow'));
  row.append(label, field, go);
  const viewport = node('section', 'rui-well ie-viewport');
  const status = node('footer', 'rui-statusbar');
  const ready = node('output', 'rui-status-cell');
  const zone = node('span', 'rui-status-cell', 'Internet');
  zone.prepend(icon('web', 16));
  status.append(ready, zone);
  el.append(controls, row, viewport, status);

  function focus() {
    address.focus();
    address.select();
  }
  function getURL() {
    const input = address.value.trim();
    if (input) {
      try {
        const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(input) && !/^[^/\s:]+:\d+(?:[/?#]|$)/.test(input);
        const url = new URL(hasScheme ? input : 'https://' + input.replace(/^\/\//, ''));
        if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url;
      } catch {}
    }
    ready.textContent = '请输入 HTTP 或 HTTPS 网址';
    focus();
  }
  function openExternal() {
    const url = getURL();
    if (url) window.open(url.href, '_blank', 'noopener,noreferrer');
  }
  row.onsubmit = (e) => {
    e.preventDefault();
    const url = getURL();
    if (url) visit(url.href);
  };
  address.onkeydown = (e) => {
    if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
    // WebKit can consume Enter in a field with a datalist. Submit once via
    // the same form as Go, which may load a page or fetch GitHub data.
    if (e.key === 'Enter' && (e.repeat || (!e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey))) {
      e.preventDefault();
      if (!e.repeat) row.requestSubmit();
    }
    if (e.key === 'Escape') {
      address.value = history[position];
      focus();
    }
  };
  function step(amount) {
    const focused = document.activeElement;
    position += amount;
    render();
    if (focused?.disabled) focus();
  }
  function visit(url) {
    if (url !== history[position]) history.splice(++position, Infinity, url);
    render();
  }
  let githubRetryAt = 0;
  function githubPreview(site) {
    const [user, repo] = site.pathname.split('/').filter(Boolean);
    const term = user === 'search' ? site.searchParams.get('q')?.trim() || '' : '';
    const section = node('article', 'github-preview');
    const header = node('header');
    header.append(icon('github', 31), node('h2', '', 'GitHub'), node('small', '', '公开仓库预览'));
    const form = node('form', 'repo-search');
    const query = node('input', 'rui-field');
    query.type = 'search';
    query.value = term;
    query.placeholder = '搜索 GitHub 公开仓库';
    query.setAttribute('aria-label', query.placeholder);
    query.maxLength = 180;
    form.append(query, node('button', 'rui-btn', '搜索'));
    const subtitle = node('h3');
    const results = node('div', 'repo-results');
    section.append(header, form, subtitle, results);
    viewport.append(section);
    form.onsubmit = (e) => {
      e.preventDefault();
      const q = query.value.trim();
      visit(
        q ? 'https://github.com/search?type=repositories&q=' + encodeURIComponent(q) : sites.github.url,
      );
    };
    query.onkeydown = (e) => {
      if (e.key === 'Enter' && e.repeat && !e.isComposing && e.keyCode !== 229) e.preventDefault();
    };

    function inPlaceLink(label, href) {
      const link = node('a', '', label);
      link.href = href;
      link.onclick = (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        visit(href);
      };
      return link;
    }
    const isUser = user && user !== 'search';
    const detail = isUser && repo;
    const owner = encodeURIComponent(user || '');
    let path;
    if (detail) {
      subtitle.textContent = user + ' / ' + repo;
      path = '/repos/' + owner + '/' + encodeURIComponent(repo);
    } else if (isUser) {
      subtitle.textContent = user + ' 的公开仓库';
      path = '/users/' + owner + '/repos?sort=updated&per_page=30';
    } else {
      subtitle.textContent = term ? '搜索结果 · ' + term : '热门开源项目';
      path =
        '/search/repositories?sort=stars&per_page=10&q=' + encodeURIComponent(term || 'stars:>10000');
    }
    function fallback() {
      const saved = profile.githubFallback;
      const [account, project] = (saved?.name || '').split('/');
      const matches =
        saved &&
        isUser &&
        user.toLowerCase() === account.toLowerCase() &&
        (!repo || repo.toLowerCase() === project?.toLowerCase());
      const found = saved && term && saved.name.toLowerCase().includes(term.toLowerCase());
      const reason = !navigator.onLine
        ? '当前离线'
        : githubRetryAt > Date.now()
          ? 'GitHub 请求次数已达上限'
          : '暂时无法连接 GitHub';
      ready.textContent = reason;
      results.replaceChildren();
      if (!matches && !found) {
        results.textContent = reason + '，请稍后刷新。';
        return;
      }
      const item = node('article');
      const url = 'https://github.com/' + saved.name;
      item.append(
        detail ? node('strong', '', saved.name) : inPlaceLink(saved.name, url),
        node('p', '', saved.description),
        node('small', '', '本地预览 · ' + reason),
      );
      results.append(item);
      if (detail)
        results.append(inPlaceLink('查看 ' + account + ' 的公开仓库', 'https://github.com/' + account));
    }
    if (!navigator.onLine || githubRetryAt > Date.now()) {
      fallback();
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    async function load() {
      ready.textContent = '正在连接 GitHub…';
      results.textContent = '正在读取公开仓库…';
      try {
        const response = await fetch('https://api.github.com' + path, {
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          signal: controller.signal,
        });
        if (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0') {
          githubRetryAt = Number(response.headers.get('x-ratelimit-reset')) * 1000 || Date.now() + 60000;
        }
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!section.isConnected) return;
        const items = detail ? [data] : isUser ? data : data.items;
        results.replaceChildren();
        for (const item of items) {
          const article = node('article');
          const name = detail
            ? node('strong', '', item.full_name)
            : inPlaceLink(item.full_name, item.html_url);
          article.append(name, node('small', '', '★ ' + item.stargazers_count.toLocaleString('zh-CN')));
          if (item.description) article.append(node('p', '', item.description));
          if (detail) {
            const updated = new Date(item.pushed_at).toLocaleDateString('zh-CN');
            article.append(
              node(
                'p',
                '',
                [item.language, '分支 ' + item.default_branch, '最近推送 ' + updated]
                  .filter(Boolean)
                  .join(' · '),
              ),
              inPlaceLink('查看 ' + item.owner.login + ' 的公开仓库', item.owner.html_url),
            );
          }
          results.append(article);
        }
        if (!items.length) results.textContent = '没有找到公开仓库。';
        ready.textContent = 'GitHub · 公开数据';
      } catch {
        if (section.isConnected) fallback();
      } finally {
        clearTimeout(timer);
      }
    }
    load();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }

  let cleanup;
  function clearPage() {
    cleanup?.();
    cleanup = null;
    viewport.replaceChildren();
    viewport.scrollTop = 0;
  }
  function render() {
    suspended = false;
    clearPage();
    const href = history[position];
    address.value = href;
    back.disabled = position === 0;
    forward.disabled = position === history.length - 1;
    const site = href && new URL(href);
    title.textContent = site ? site.host + ' - Internet Explorer' : 'Internet Explorer';
    frame.setAttribute('aria-label', title.textContent);
    if (!site) {
      ready.textContent = '请输入网址';
      focus();
      return;
    }
    const host = site.hostname;
    if (/^(www\.)?github\.com$/.test(host)) {
      cleanup = githubPreview(site);
      return;
    }
    const base = location.protocol === 'about:' ? new URL(document.baseURI) : location;
    if ((base.protocol === 'https:' && site.protocol === 'http:') || site.origin === base.origin) {
      ready.textContent = '请在新标签页浏览';
      return;
    }
    if (!navigator.onLine) {
      ready.textContent = '当前离线，联网后请刷新';
      return;
    }
    const view = node('iframe', 'ie-frame');
    view.title = site.host;
    view.allowFullscreen = true;
    view.referrerPolicy = 'no-referrer';
    view.sandbox = 'allow-scripts allow-same-origin allow-forms';
    if (/(^|\.)bilibili\.com$/.test(host)) view.classList.add('bili-page');
    ready.textContent = '如未显示，请点「新标签页」';
    view.src = href;
    viewport.append(view);
  }
  render();
  return {
    visit,
    focus,
    external: openExternal,
    visibility(visible, reason) {
      if (reason === 'close') {
        clearPage();
        suspended = true;
      } else if (visible && suspended) {
        queueMicrotask(() => {
          if (suspended && !frame.hidden) render();
        });
      }
    },
  };
}
