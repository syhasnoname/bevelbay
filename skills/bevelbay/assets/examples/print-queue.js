(() => {
  'use strict';
  const ui = window.BevelBay;
  const root = document.getElementById('print-queue');
  const find = selector => root.querySelector(selector);
  const queue = find('#list');
  const remove = find('#remove');
  const reset = find('#reset');
  const dialog = find('#confirm');

  const labels = {
    en: {
      title: 'Print Queue', notice: 'Sample jobs only. Nothing will be printed.',
      selected: id => 'Job ' + id + ' selected', none: 'No job selected',
      count: n => n === 1 ? '1 job' : n + ' jobs',
      description: job => 'Job ' + job.id + ' · ' + job.pages + (job.pages === 1 ? ' page' : ' pages'),
      remove: 'Remove', reset: 'Restore samples', empty: 'The queue is empty. Restore the samples to try again.',
      confirm: 'Remove print job', question: id => 'Remove job ' + id + ' from the queue?', cancel: 'Cancel'
    },
    'zh-CN': {
      title: '打印队列', notice: '以下是示例任务，不会实际打印。',
      selected: id => '已选任务 ' + id, none: '未选择任务',
      count: n => '共 ' + n + ' 个任务',
      description: job => '任务 ' + job.id + ' · ' + job.pages + ' 页',
      remove: '移除', reset: '恢复示例', empty: '打印队列已空。可恢复示例，再试一次。',
      confirm: '移除打印任务', question: id => '从队列中移除任务 ' + id + ' 吗？', cancel: '取消'
    }
  };
  const samples = [
    ['101', 4, 'Summer Album.pdf', '夏日相册.pdf'],
    ['102', 2, 'Summer Album.pdf', '夏日相册.pdf'],
    ['103', 1, 'Ferry Timetable.pdf', '渡轮时刻表.pdf'],
    ['104', 1, 'Harbor Map.png', '港口地图.png'],
    ['105', 3, 'Lighthouse Notes.doc', '灯塔笔记.doc'],
    ['106', 1, 'Sunset.jpg', '海边晚霞.jpg'],
    ['107', 6, 'Travel Journal.pdf', '旅行日记.pdf'],
    ['108', 2, 'Postcards.pdf', '明信片.pdf']
  ].map(([id, pages, en, zh]) => ({id, pages, en, 'zh-CN': zh}));

  let jobs = samples;
  let locale;
  let text;
  const list = ui.createList(queue, {
    emptyText: () => text?.empty || '',
    onChange: showSelection
  });

  function showSelection() {
    const id = list.selectedId;
    remove.disabled = !id;
    find('#selection').value = id ? text.selected(id) : text.none;
  }

  function render(preferredId) {
    const previous = list.selectedId;
    list.setItems(jobs.map(job => ({
      id: job.id, label: job[locale], description: text.description(job)
    })), preferredId);
    if (previous === list.selectedId) showSelection();
    reset.disabled = jobs === samples;
    find('#count').textContent = text.count(jobs.length);
  }

  async function ask(trigger) {
    const job = jobs.find(item => item.id === list.selectedId);
    if (!job || dialog.open) return;
    find('#question').textContent = text.question(job.id);
    find('#target').textContent = job[locale];
    if (!await ui.confirmAction(dialog, {trigger, fallback: queue})) return;
    jobs = jobs.filter(item => item.id !== job.id);
    render();
    // A Tab or click can move focus after native close but before the queued close event.
    const active = document.activeElement;
    if (active && active !== trigger && active !== document.body &&
        !dialog.contains(active) && !active.matches(':disabled')) return;
    if (list.selectedId) list.focus();
    else reset.focus();
  }

  root.addEventListener('keydown', event => {
    if (event.defaultPrevented) return;
    const composing = event.isComposing || event.keyCode === 229;
    if (event.target.matches('button') && (event.key === 'Enter' || event.key === ' ')) {
      if (event.repeat || composing) event.preventDefault();
      return;
    }
    if (event.target !== queue || event.key !== 'Delete' || composing || event.repeat ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !list.selectedId) return;
    event.preventDefault();
    ask(queue);
  });
  remove.addEventListener('click', () => ask(remove));
  reset.addEventListener('click', () => {
    jobs = samples;
    render(samples[0].id);
    list.focus();
  });

  ui.bindLanguage(find('#language'), lang => {
    locale = lang;
    text = labels[lang];
    document.title = text.title + ' · CobaltXP';
    find('#queue-title').textContent = text.title;
    find('#notice').textContent = text.notice;
    remove.textContent = text.remove + '…';
    reset.textContent = text.reset;
    find('#confirm-title').textContent = text.confirm;
    find('[value=confirm]').textContent = text.remove;
    find('[value=cancel]').textContent = text.cancel;
    render();
  });
  find('#language').hidden = false;
})();
