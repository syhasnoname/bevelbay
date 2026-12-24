// Optional page helpers. No network access or global language preference required.
(() => {
  'use strict';
  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;

  function supported(tag) {
    if (/^zh(?:-|$)/i.test(tag)) return 'zh-CN';
    if (/^en(?:-|$)/i.test(tag)) return 'en';
  }

  ui.pageLocale = function pageLocale() {
    const requested = new URLSearchParams(location.search).get('lang');
    return supported(requested) || (navigator.languages || [navigator.language]).map(supported).find(Boolean) || 'en';
  };

  // This button names the language it opens. The caller owns the page content.
  ui.languageLabel = function languageLabel(button, locale) {
    const chinese = locale === 'zh-CN';
    button.textContent = chinese ? 'EN' : '中';
    button.lang = chinese ? 'en' : 'zh-CN';
    button.title = chinese ? 'Switch to English' : '切换到简体中文';
    button.setAttribute('aria-label', button.title);
  };

  ui.bindLanguage = function bindLanguage(button, render) {
    function set(locale) {
      document.documentElement.lang = locale;
      ui.languageLabel(button, locale);
      render(locale);
    }
    set(ui.pageLocale());
    button.addEventListener('click', () => set(document.documentElement.lang === 'en' ? 'zh-CN' : 'en'));
  };
})();
