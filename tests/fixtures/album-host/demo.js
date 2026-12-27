// This switcher belongs to the comparison page. The club and its albums work without it.
(() => {
  'use strict';
  const copy = {
    en: {
      title: 'Personal album only', original: 'Original', style: 'XP buttons', toolbar: 'XP toolbar',
      help: {
        original: 'Each available button has a Tab stop. Try changing the buttons, then return here to undo.',
        style: 'Tab still visits each available button. The shared album keeps its own theme.',
        toolbar: 'Tab enters the toolbar once. Use ← and → to move, then press Enter to choose.'
      },
      pending: 'Loading the controls…',
      error: 'Could not switch. Check the toolbar files and their paths, then try again.'
    },
    'zh-CN': {
      title: '只改个人相册', original: '原有按钮', style: '仅换外观', toolbar: '启用工具栏',
      help: {
        original: 'Tab 逐个访问可用按钮。试过另外两种模式后，选回这里就能撤回接入。',
        style: 'Tab 仍逐个访问可用按钮。共享相册保留原有外观和操作。',
        toolbar: '按一次 Tab 进入工具栏，用 ← → 移动焦点，按回车执行。'
      },
      pending: '正在加载控件…',
      error: '切换失败。请核对工具栏文件和路径后再试。'
    }
  };
  const panel = document.createElement('aside');
  panel.id = 'compare';
  panel.setAttribute('aria-labelledby', 'compare-title');
  const heading = document.createElement('h2');
  heading.id = 'compare-title';
  const controls = document.createElement('div');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  panel.append(heading, controls, status);

  let mode = 'original';
  let busy = false;
  let failed = false;
  function render() {
    const text = copy[document.documentElement.lang] || copy.en;
    heading.textContent = text.title;
    for (const button of controls.children) {
      button.textContent = text[button.dataset.mode];
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
      button.setAttribute('aria-disabled', String(busy));
    }
    status.textContent = busy ? text.pending : failed ? text.error : text.help[mode];
  }
  async function switchTo(next) {
    if (busy) return;
    busy = true;
    failed = false;
    render();
    try {
      if (next === 'original') await window.personalTools.remove();
      else await window.personalTools.apply(next);
      mode = next;
    } catch (error) {
      failed = true;
      console.warn(error);
    } finally {
      busy = false;
      render();
    }
  }
  for (const id of ['original', 'style', 'toolbar']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.mode = id;
    button.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button === 0 && document.activeElement.closest('.club')) {
        event.preventDefault();
      }
    });
    button.addEventListener('click', () => switchTo(id));
    controls.append(button);
  }
  render();
  document.body.append(panel);
  new MutationObserver(render).observe(document.documentElement, {attributeFilter: ['lang']});
})();
