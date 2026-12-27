(() => {
  'use strict';

  const ui = window.BevelBay;
  const byId = id => document.getElementById(id);
  const copy = {
    en: {
      title: 'Mail search', refresh: 'Refresh', find: 'Find in subject', clear: 'Clear',
      results: 'Results', count: n => n === 1 ? '1 match' : n + ' matches',
      selected: 'Selected', none: 'No selection', empty: 'No matching mail',
      reading: 'Reading pane', noMail: 'No message to display.', date: 'Fri, 17 Jul 1998',
      shortcut: 'Enter to confirm', total: 'Confirmed',
      reload: 'Switch between the original and revised local copies'
    },
    'zh-CN': {
      title: '邮件搜索', refresh: '刷新', find: '搜索主题', clear: '清除',
      results: '搜索结果', count: n => n + ' 封来信',
      selected: '已选', none: '未选择邮件', empty: '没有匹配的来信',
      reading: '阅读区', noMail: '没有可阅读的邮件。', date: '1998 年 7 月 17 日 · 星期五',
      shortcut: '回车确认选择', total: '已确认',
      reload: '切换本地原稿和修订稿'
    }
  };

  // A second offline copy includes corrections from the senders.
  const mail = [
    {
      id: 'M-01', time: '16:50',
      en: {
        subject: 'Film rolls from the pier', from: 'Qing Shen',
        body: 'Hi Xiaoman,\n\nI left two rolls of film at the photo shop by the pier. Look for the blue envelope with a little boat on it.\n\nQing',
        revised: 'Hi Xiaoman,\n\nThe shop has closed for the day. I picked up both rolls and left them with the ticket clerk instead.\n\nQing'
      },
      'zh-CN': {
        subject: '在码头拍的底片', from: '沈青',
        body: '小满，\n\n两卷底片放在码头边的照相馆了。找那个画着小船的蓝信封就行。\n\n沈青',
        revised: '小满，\n\n照相馆打烊了。两卷底片我都拿回来了，改放在售票员那儿。\n\n沈青'
      }
    },
    {
      id: 'M-02', time: '15:40',
      en: {
        subject: 'Saturday’s pier screening', from: 'Zhou Lin',
        body: 'Xiaoman,\n\nI found six folding chairs in the boathouse. Shall I bring them to the screening?\n\nZhou',
        revised: 'Xiaoman,\n\nThe chairs are already by the white wall. I’ll bring a spare lamp on Saturday.\n\nZhou'
      },
      'zh-CN': {
        subject: '周六的码头放映会', from: '林舟',
        body: '小满，\n\n我在船屋里找到六把折叠椅。放映会要我带过去吗？\n\n林舟',
        revised: '小满，\n\n椅子已经搬到白墙边了。周六我再带一盏备用灯。\n\n林舟'
      }
    },
    {
      id: 'M-03', time: '14:25',
      en: {
        subject: 'Saturday’s pier screening', from: 'Yao Song',
        body: 'Hi Xiaoman,\n\nMeet me at the old pier tomorrow at 6:30. The white wall by the lighthouse will be our screen. I’ll bring the projector.\n\nCan you bring the reel from last summer?\n\nYao',
        revised: 'Hi Xiaoman,\n\nA change of plan for tomorrow. Meet me at 7:00 by the lighthouse steps. We can set up as soon as the ferry leaves.\n\nYao'
      },
      'zh-CN': {
        subject: '周六的码头放映会', from: '宋遥',
        body: '小满，\n\n明晚六点半，老码头见。灯塔旁的白墙正好当银幕，我带放映机。\n\n你能带上去年夏天那卷胶片吗？\n\n宋遥',
        revised: '小满，\n\n明天改到晚上七点，在灯塔台阶旁碰头。等渡船一开，我们就能架放映机了。\n\n宋遥'
      }
    },
    {
      id: 'M-04', time: '11:30',
      en: {
        subject: 'Last ferry from the pier', from: 'Xiaolu Xu',
        body: 'The last ferry leaves at half past nine. If the film runs late, I can take you home by boat.\n\nXiaolu',
        revised: 'The last ferry now leaves at ten. I’ll wait at the south gate with the tickets.\n\nXiaolu'
      },
      'zh-CN': {
        subject: '老码头的末班船', from: '许小路',
        body: '末班船九点半开。要是片子放完太晚，我划船送你回家。\n\n许小路',
        revised: '末班船改到十点开了。我带着船票在南门等你。\n\n许小路'
      }
    },
    {
      id: 'M-05', time: '09:45',
      en: {
        subject: 'The old pier in July', from: 'Feng Chen',
        body: 'The archive label reads <Pier & Light>. Please keep the brackets when you copy the label onto the film can.\n\nFeng',
        revised: 'The label on the second can should read <Pier & Light II>. Both reels were shot in July.\n\nFeng'
      },
      'zh-CN': {
        subject: '七月的老码头', from: '陈枫',
        body: '档案标签上写着 <Pier & Light>。抄到胶片盒上时记得保留尖括号。\n\n陈枫',
        revised: '第二个盒子写 <Pier & Light II>。这两卷都是七月拍的。\n\n陈枫'
      }
    },
    {
      id: 'M-06', time: '08:10',
      en: {
        subject: 'A postcard from the bay', from: 'Dan Lin',
        body: 'Dear Xiaoman,\n\nThis is the first postcard I’ve sent from the island. I drew the bay as it looked from my window at sunrise. Can you see the little red boat behind the breakwater?\n\nEvery morning the postman brings a bundle of letters on the first ferry. When the wind picks up, he ties them to the handlebars of his bicycle with a length of green ribbon.\n\nI’m saving the stamps from your letters. One has a tiny lighthouse just like the one we climbed last summer. I’ll bring my album when I come back in August.\n\nWrite soon,\nDan',
        revised: 'Dear Xiaoman,\n\nI forgot to add the return address. Send your next card to Box 7 at the island post office.\n\nDan'
      },
      'zh-CN': {
        subject: '从海湾寄出的第一张明信片', from: '林丹',
        body: '小满，\n\n这是我从岛上寄出的第一张明信片。画的是清晨从窗口望出去的海湾。你能找到防波堤后面那艘小红船吗？\n\n每天一早，邮递员都搭第一班渡轮送信来。起风的时候，他就拿一条绿色缎带，把那一捆信牢牢系在自行车的车把上。\n\n你寄来的每一封信，邮票我都留着。其中有一枚画了小小的灯塔，像极了咱们去年夏天一起爬过的那座。八月回去时，我把集邮册也带上。\n\n等你的回信。\n\n林丹',
        revised: '小满，\n\n上次忘写回信地址了。下次寄到岛上邮局七号信箱就好。\n\n林丹'
      }
    }
  ];

  const query = byId('query');
  const root = byId('list');
  let revised = false;
  let matches = [];
  let t = copy[ui.pageLocale()];
  const list = ui.createList(root, { onChange: showSelection, emptyText: () => t.empty });

  const reading = byId('reading');
  // The article can keep its width when it moves below the list. Track its
  // position within the host so moving or scrolling the host is respected.
  let lastLayout;
  new ResizeObserver(([entry]) => {
    if (!entry.contentRect.width) return;
    const hostTop = entry.target.getBoundingClientRect().top;
    const {top, bottom} = reading.getBoundingClientRect();
    const stacked = top >= root.getBoundingClientRect().bottom;
    const before = lastLayout;
    lastLayout = {stacked, top: top - hostTop, bottom: bottom - hostTop};
    if (!stacked || !before || before.stacked || document.activeElement !== reading) return;
    const wasVisible = hostTop + before.bottom > 0 && hostTop + before.top < innerHeight;
    if (wasVisible && (top < 0 || bottom > innerHeight)) {
      reading.scrollIntoView({block: 'center', inline: 'nearest'});
    }
  }).observe(reading.closest('.mail-search'));

  let previous;
  function showMessage(item) {
    const same = item && previous?.id === item.id && previous.body === item.body;
    const top = same ? reading.scrollTop : 0;
    if (item) {
      const letter = byId('letter').content.cloneNode(true);
      letter.querySelector('h3').textContent = item.subject;
      letter.querySelector('strong').textContent = item.from + ' · ' + item.id;
      const time = letter.querySelector('time');
      time.dateTime = '1998-07-17T' + item.time;
      time.textContent = t.date + ' · ' + item.time;
      letter.querySelector('p').textContent = item.body;
      reading.replaceChildren(letter);
    } else {
      reading.replaceChildren(t.noMail);
    }
    reading.scrollTop = top;
    previous = item;
  }

  function showSelection() {
    const item = matches.find(row => row.id === list.selectedId);
    byId('selection').textContent = item ? t.selected + ' ' + item.id + ' · ' + item.from : t.none;
    showMessage(item);
  }

  function search() {
    const term = query.value.trim().toLowerCase();
    const locale = document.documentElement.lang;
    matches = mail.filter(row => Object.keys(copy).some(tag =>
      row[tag].subject.toLowerCase().includes(term)
    )).map(row => {
      const {subject, from, body, revised: correction} = row[locale];
      return {id: row.id, time: row.time, subject, from, body: revised ? correction : body};
    });

    const before = list.selectedId;
    list.setItems(matches.map(row => ({
      id: row.id, label: row.subject, description: row.from + ' · ' + row.id + ' · ' + row.time
    })));
    if (before === list.selectedId) showSelection();
    byId('count').textContent = t.count(matches.length);
    byId('clear').disabled = !query.value;
  }

  query.addEventListener('input', search);
  byId('clear').addEventListener('click', () => {
    query.value = '';
    search();
    query.focus({preventScroll: true});
  });
  byId('refresh').addEventListener('click', () => {
    revised = !revised;
    [mail[1], mail[2]] = [mail[2], mail[1]];
    search();
  });
  root.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || !list.selectedId || event.defaultPrevented ||
        event.isComposing || event.keyCode === 229 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (!event.repeat) byId('confirmed').value = Number(byId('confirmed').value) + 1;
  });
  ui.bindLanguage(byId('language'), locale => {
    t = copy[locale];
    document.title = t.title + ' · Teal98';
    for (const node of document.querySelectorAll('[data-copy]')) node.textContent = t[node.dataset.copy];
    byId('refresh').title = t.reload;
    search();
  });
})();
