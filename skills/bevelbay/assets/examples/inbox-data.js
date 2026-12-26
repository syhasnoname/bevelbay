// Fresh, local records for each instance. Only the sample letters have translations.
(() => {
  'use strict';
  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;
  const pair = (en, zh) => ({en, 'zh-CN': zh});

  ui.inboxSample = function inboxSample() {
    const nodes = [
      ['local', 'Local mail', '本地信箱'],
      ['inbox', 'Inbox', '收件箱'],
      ['club', 'Film club', '放映社'],
      ['archive', 'Archive', '存档'],
      ['empty', 'Unsorted', '待整理']
    ].map(([id, en, zh]) => ({id, parentId: id === 'local' ? null : 'local', label: pair(en, zh)}));

    const qing = pair('Qing Shen', '沈青');
    const zhou = pair('Zhou Lin', '林舟');
    const yao = pair('Yao Song', '宋遥');
    const xiaolu = pair('Xiaolu Xu', '许小路');
    const feng = pair('Feng Chen', '陈枫');
    const dan = pair('Dan Lin', '林丹');
    const screening = pair('Saturday’s pier screening', '周六的码头放映会');

    // Matching paragraphs let the reader find the same passage after switching languages.
    const postcard = [
      ['Dear Xiaoman,', '小满，'],
      ['I finally bought a postcard at the little post office on the island. By the time I’d written your address, there was hardly room for the news. So here’s the letter that should go with it.',
        '我总算在岛上的小邮局买到了明信片。才写完你的地址，背面就没剩多少地方了。想说的话只好写在这封信里，跟明信片一起寄给你。'],
      ['The view on the front is from the hill behind the school. If you hold the card up to the window, you can see a tiny white dot just beyond the fishing boats. That’s the ferry we took last summer.',
        '明信片上的海湾是从学校后面的小山上拍的。你把它举到窗前，仔细看那几条渔船后面，有个小白点。那就是去年夏天我们坐过的渡轮。'],
      ['I climbed the hill again on Tuesday. Someone had put a bench under the pines. I sat there until the morning boats came in and tried to draw the wake of each one before it disappeared.',
        '星期二我又爬了一趟后山。松树底下不知谁放了条长凳，我坐在那里，一直坐到早班船进港。每过一条船，我就赶在水纹消失前把它画下来。'],
      ['On the way down I ran into the postman. He still ties the letters to his handlebars with a green ribbon. He asked whether you ever found the little brass key you lost on the landing.',
        '下山路上碰到了邮递员。他还是用那条绿缎带，把一捆信系在自行车的车把上。他问我，你去年落在登船口的那把小铜钥匙找到了没有。'],
      ['There’s a new blue door at the lighthouse. The keeper saved a piece of the old door for us. You can still make out our pencil marks, the ones we made to see who’d grown taller.',
        '灯塔换了扇蓝门。守塔人给我们留了一小块旧门板，上面还能看出两道铅笔印。记得吗？去年我们背靠着门，比谁又长高了一点。'],
      ['The keeper also found our missing reel. It was in a biscuit tin on the top shelf, right behind a stack of tide tables. The label says July, but the first shot is of rain on the roof of the ferry.',
        '守塔人还找到了我们丢的那卷胶片。铁皮饼干盒搁在架子最上层，藏在一摞潮汐表后面。标签上写着七月，开头却是大雨落在渡轮顶棚上的镜头。'],
      ['We ran it through the little viewer in the kitchen. Near the end, a girl in a yellow coat waves at the camera. I had forgotten you were standing just behind me with that enormous umbrella.',
        '我们在厨房里用小看片机看了一遍。快到结尾时，一个穿黄雨衣的姑娘朝镜头挥手。我都忘了，当时你就站在我身后，撑着那把大得出奇的伞。'],
      ['I’ve wrapped the tin in yesterday’s paper and left it at the ticket office. Ask for it when you pick up your tickets. The clerk knows it’s for the Saturday show.',
        '我用昨天的报纸把铁盒包好，寄放在售票处了。你去拿船票时顺便问一声。售票员知道这是周六放映会要用的片子。'],
      ['Keep an eye out for the stamp on the postcard. The postmaster let me pick it out myself. It shows our lighthouse exactly as it was, right down to the old red door.',
        '收到明信片，记得看看邮票。邮局的阿姨让我自己挑了一枚。上面那座灯塔还是我们熟悉的样子，连那扇旧红门都画上去了。'],
      ['See you in August. Save me a seat on the last boat home.', '八月见。回家那趟末班船，记得给我留个座位。'],
      ['Dan', '林丹']
    ];

    function letter(id, folderId, from, time, subject, en, zh) {
      return {id, folderId, from: {...from}, time, subject: {...subject}, body: pair(en, zh)};
    }
    const messages = [
      letter('M-01', 'inbox', qing, '16:50', pair('Film rolls from the pier', '在码头拍的底片'),
        'Hi Xiaoman,\n\nI left two rolls of film at the photo shop by the pier. Look for the blue envelope with a little boat on it.\n\nQing',
        '小满，\n\n两卷底片放在码头边的照相馆了。找那个画着小船的蓝信封就行。\n\n沈青'),
      letter('M-02', 'inbox', zhou, '15:40', screening,
        'Xiaoman,\n\nI found six folding chairs in the boathouse. Shall I bring them to the screening?\n\nZhou',
        '小满，\n\n我在船屋里找到六把折叠椅。放映会要我带过去吗？\n\n林舟'),
      letter('M-03', 'inbox', yao, '14:25', screening,
        'Hi Xiaoman,\n\nMeet me at the old pier tomorrow at 6:30. The white wall by the lighthouse will be our screen. I’ll bring the projector.\n\nCan you bring the reel from last summer?\n\nYao',
        '小满，\n\n明晚六点半，老码头见。灯塔旁的白墙正好当银幕，我带放映机。\n\n你能带上去年夏天那卷胶片吗？\n\n宋遥'),
      letter('M-04', 'inbox', xiaolu, '11:30', pair('Last ferry from the pier', '老码头的末班船'),
        'The last ferry leaves at half past nine. If the film runs late, I can take you home by boat.\n\nXiaolu',
        '末班船九点半开。要是片子放完太晚，我划船送你回家。\n\n许小路'),
      letter('M-05', 'inbox', feng, '09:45', pair('The old pier in July', '七月的老码头'),
        'The archive label reads <Pier & Light>. Please keep the brackets when you copy the label onto the film can.\n\nFeng',
        '档案标签上写着 <Pier & Light>。抄到胶片盒上时记得保留尖括号。\n\n陈枫'),
      letter('M-06', 'inbox', dan, '08:10', pair('A postcard from the bay', '从海湾寄来的第一张明信片'),
        postcard.map(p => p[0]).join('\n\n'), postcard.map(p => p[1]).join('\n\n')),
      letter('C-01', 'club', yao, '16:00', pair('Projection test', '试放'),
        'We can try the projector in the boathouse at five. Bring the short reel.', '五点在船屋试放。记得带那卷短片。'),
      letter('C-02', 'club', zhou, '13:35', pair('Front row seats', '第一排的座位'),
        'The little benches are for the front row. The children can see over the rail from there.', '小长凳放第一排。孩子们坐在那里就能看过栏杆了。'),
      letter('C-03', 'club', qing, '10:05', pair('Tickets', '入场券'),
        'I’ve left a stack of yellow tickets at the bookshop. Admission is free.', '黄色的入场券放在书店柜台上，免费领取。'),
      letter('A-01', 'archive', feng, '17:30', pair('Last summer’s programme', '去年的节目单'),
        'I found the handbill inside a book of sea charts.', '去年的节目单夹在一本海图册里。'),
      letter('A-02', 'archive', qing, '16:10', pair('Contact sheet', '底片小样'),
        'Circle the frames you like and I’ll make prints.', '挑好照片就用笔圈起来，我来冲印。'),
      letter('A-03', 'archive', dan, '14:00', pair('The blue door', '蓝门'),
        'I used the last frame on the lighthouse door.', '最后一张底片留给了灯塔的新门。'),
      letter('A-04', 'archive', xiaolu, '12:50', pair('High tide', '涨潮'),
        'We filmed the tide from the top of the steps.', '上次涨潮的镜头是在台阶顶上拍的。'),
      letter('A-05', 'archive', yao, '11:05', pair('The missing reel', '找不到的胶片'),
        'Has anyone looked in the lighthouse kitchen?', '有人去灯塔的厨房里找过吗？'),
      letter('A-06', 'archive', zhou, '10:20', pair('A spare seat', '空座'),
        'There’s room in the boat for one more passenger.', '船上还能再坐一个人。'),
      letter('A-07', 'archive', qing, '08:15', pair('The old camera', '旧相机'),
        'The light meter still works. I put in a fresh battery.', '换了新电池，测光表还能用。'),
      letter('A-08', 'archive', feng, '07:05', pair('First light', '天刚亮'),
        'The first boat is already on its way to the island.', '第一班船已经往岛上去了。')
    ];
    return {nodes, messages, currentId: 'inbox'};
  };
})();
