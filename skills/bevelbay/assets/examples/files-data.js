// A fresh, in-memory album for each instance. Only example labels are translated.
(() => {
  'use strict';
  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;
  const pair = (en, zh) => ({en, 'zh-CN': zh});

  ui.fileSample = function fileSample() {
    const nodes = [
      ['album', null, 'Album', '相册'],
      ['summer', 'album', 'Summer', '夏日'],
      ['winter', 'album', 'Winter', '冬日'],
      ['negatives', 'album', 'Negatives', '底片'],
      ['roll', 'negatives', 'Roll 07', '第 07 卷'],
      ['backup', 'album', 'Backup', '备份'],
      ['inbox', 'album', 'Inbox', '收件箱']
    ].map(([id, parentId, en, zh]) => ({id, parentId, label: pair(en, zh)}));

    function photo(folderId, id, en, zh, size, scene) {
      return {id, folderId, label: pair(en, zh), description: id + ' · ' + size + ' KB', scene};
    }
    function note(folderId, id, en, zh, text) {
      return {id, folderId, label: pair(en, zh), description: id + ' · 2 KB', text};
    }
    const files = [
      note('album', 'T-00', 'Read me.txt', '相册说明.txt', pair(
        'Summer holds three prints and my field notes. I left Winter empty for the next trip.',
        '「夏日」里有三张照片和一份拍摄说明。「冬日」还空着，留给下次旅行。')),
      photo('summer', 'P-01', 'Pier.bmp', '码头清晨.bmp', 180, 0),
      photo('summer', 'P-02', 'Coast-01.bmp', '海岸线-校样01.bmp', 264, 1),
      photo('summer', 'P-03', 'Coast-02.bmp', '海岸线-校样02.bmp', 318, 2),
      note('summer', 'T-04', 'Notes.txt', '拍摄说明.txt', pair(
        'July 18, 1998\n\nI took the first shot from the crossing. By the time the last tram went by, a cat had settled in to watch the lighthouse.\n\nKeep the second proof, P-03.',
        '1998 年 7 月 18 日\n\n第一张是在道口拍的。等末班电车开过去，已经有只猫坐在那里看灯塔了。\n\n记得留下第二张校样 P-03。')),
      note('negatives', 'T-05', 'Index.txt', '底片索引.txt', pair(
        'Roll 07 · The coast from noon to midnight. The last frame is my favorite.',
        '第 07 卷 · 从正午到午夜的海岸。我最喜欢最后一张。')),
      photo('roll', 'R-01', 'Frame-01.bmp', '第01格.bmp', 180, 0),
      photo('roll', 'R-02', 'Frame-02.bmp', '第02格.bmp', 264, 1),
      photo('roll', 'R-03', 'Frame-03.bmp', '第03格.bmp', 318, 2),
      photo('backup', 'B-03', 'Coast-02.bmp', '海岸线-校样02.bmp', 318, 2),
      note('inbox', 'T-06', 'Postcard.txt', '明信片.txt', pair(
        'Save me a seat on that little red tram next summer!\n\n— Lin',
        '明年夏天，记得在那辆红色小电车上给我留个座位！\n\n小林'))
    ];
    return {nodes, files};
  };

  // The desktop supplies the title, language and lifecycle. Standalone pages need no desktop.
  ui.fileManager = {
    id: 'files', icon: 'folder', width: 790, height: 510, compactHeight: 560,
    label: desk => desk.locale === 'zh-CN' ? '文件管理器' : 'Files',
    title: desk => desk.locale === 'zh-CN' ? '文件管理器' : 'File Manager',
    mount(container, desk) {
      return ui.mountFiles(container, {locale: desk.locale, iconProvider: desk.icon});
    }
  };
})();
