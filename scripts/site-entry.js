// Old bookmarks opened a file manager or mailbox on the demo desktop.
// Resolve from the deployed directory, including on project Pages sites.
(() => {
  const query = new URLSearchParams(location.search);
  const app = query.get('app');
  if (query.has('disk') || (app !== 'files' && app !== 'inbox')) return;
  const example = new URL('skills/bevelbay/assets/examples/' + app + '.html', location.href);
  const lang = query.get('lang');
  if (lang === 'en' || lang === 'zh-CN') example.searchParams.set('lang', lang);
  location.replace(example.href);
})();
