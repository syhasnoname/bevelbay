// 个人资料。留空时使用像素头像、本地留言。
const profile = {
  name: "Yi",
  role: "",
  avatar: "",
  bio: "时空是个圆圈，直行或是转弯\n我们最终都会相见。",
  email: "sssyy10677@gmail.com",
  github: "https://github.com/syhasnoname",
  // 离线或 GitHub 限流时使用的公开仓库简介。
  githubFallback: {
    name: "syhasnoname/bevelbay",
    description:
      "用 HTML、CSS 和 JavaScript 搭建复古桌面的 UI 组件库。本站使用了其中的 Teal98 主题。",
  },
  bilibili: "https://space.bilibili.com/51635585",
  skills: [],
  experience: [],
  // 可选，按歌单顺序填写有权使用的本地音频路径。留空时使用官方试听。
  musicFiles: [],
  notes: [
    {
      title: "Windows 95 登场",
      date: "1995-08-24",
      body: "桌面第一次有了任务栏和开始菜单。开机不再只是黑底白字，而是一个可以点、可以拖、可以找的世界。很多人第一次觉得，电脑像一张真正的书桌。",
    },
    {
      title: "拨号上网",
      date: "1996",
      body: "电话线里传来一阵刺耳的嘶鸣，屏幕上的小图标慢慢变成“已连接”。网页打开得很慢，但每一次等待都像在等一封远方的信。",
    },
    {
      title: "OICQ 上线",
      date: "1999-02-10",
      body: "申请一个数字号码，加几个网友，等待对方通过验证。滴滴的提示音响起时，屏幕那端的人，好像突然离自己很近。",
    },
    {
      title: "千年虫",
      date: "2000-01-01",
      body: "人们担心电脑会在 2000 年 1 月 1 日集体失灵。有人提前备份文件，有人盯着新闻，也有人照常守岁。最后，世界平稳跨过了世纪之交。",
    },
    {
      title: "MP3 与 Winamp",
      date: "2001",
      body: "一张光盘里能装下很多首歌，播放器的可视化界面随着节奏跳动。耳机一戴，电脑就不再只是工具，而是一个人的小世界。",
    },
    {
      title: "博客时代",
      date: "2005",
      body: "越来越多人开始在网上写日记、写影评、写生活。没有粉丝数据，也没有算法推荐，只是想把今天的想法留给未来的自己。",
    },
  ],
};
