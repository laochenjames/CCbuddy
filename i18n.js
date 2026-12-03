// i18n.js: CCbd 伴宠 / CCbd Desk Pet 中英双语支持
const CCBD_I18N = (() => {
  'use strict';

  let _pref = 'auto'; // 'auto' | 'zh' | 'en'
  let _lang = 'zh';   // 'zh' | 'en'

  function detectBrowserLang() {
    try {
      const ui = (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getUILanguage === 'function')
        ? chrome.i18n.getUILanguage()
        : (typeof navigator !== 'undefined' ? (navigator.language || '') : 'zh-CN');
      return /^zh\b/i.test(String(ui || '')) ? 'zh' : 'en';
    } catch (_) {
      return 'zh';
    }
  }

  _lang = detectBrowserLang();

  function setLang(pref) {
    _pref = (pref === 'zh' || pref === 'en') ? pref : 'auto';
    _lang = _pref === 'auto' ? detectBrowserLang() : _pref;
    try {
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.lang = _lang === 'en' ? 'en' : 'zh-CN';
      }
    } catch (_) {}
    return _lang;
  }

  function getLang() { return _lang; }
  function getPref() { return _pref; }
  function isEn() { return _lang === 'en'; }

  // ---------- 英文版默认台词（第一人称、不说教、简短自然） ----------
  const PHRASES_EN = {
    click: ['Spacing out too', 'Yeah, still here', 'Watching the screen too', 'Zoned out for a sec', '...still here'],
    clickX: ['Scrolling X too', 'Saw that post too', 'Browsing the timeline', 'Timeline feels busy today'],
    clickBinance: ['Checking Square too', 'Scrolling the feed', 'Square feels lively today', 'Watching the charts, hmm'],
    clickOkx: ['Browsing Orbit too', 'Reading posts here too', 'Orbit is pretty active today', 'Just scrolling along'],
    clickWeibo: ['Scrolling Weibo too', 'Saw the trending topics too', 'Browsing the home feed', 'Weibo feels busy today'],
    clickZhihu: ['Reading this question too', 'Browsing the answers', 'Thought about this one too', 'Zhihu feels quiet today'],
    clickXhs: ['Browsing notes too', 'Opened this one too', 'Scrolling the feed', 'RedNote feels lively today'],
    clickBilibili: ['Watching videos too', 'Wanna finish this one too', 'Browsing the home page', 'Bilibili feels lively today'],
    clickDouyin: ['Scrolling too', 'One more video then stop (maybe)', 'Stopped to watch this too', 'Swiping along'],
    clickEarly: ['Just sat down too', 'Just got here too', 'Let\'s see what\'s new today'],
    post: ['Posted... kinda nervous', 'Sent, wonder if anyone sees it', 'Done writing, feels lighter', 'Out it goes, no overthinking'],
    like: ['This one gets me', 'Yep, worth a like', 'So true', 'Right in the feels'],
    bookmark: ['Saved for later, maybe', 'Bookmark = read someday (probably)', 'Keeping this here'],
    repost: ['More people should see this', 'Reposting, too accurate', 'Couldn\'t resist sharing'],
    follow: ['Seems interesting', 'Following to see more', 'New face? Let\'s see'],
    night: ['So late...', 'Debating whether to sleep', 'One more post then sleep (maybe)', 'Sleepy, yet still awake'],
    back: ['I\'m back', 'Just grabbed some water', 'Back again, miss anything?'],
    milestone: ['Already {days} days together', '{days} days, feels like home here'],
    story: ['Wrote a new diary page: "{title}" (check settings)', 'New diary entry: "{title}"'],
    unlock: ['Something new on the desk: {name}', '{name}, no idea when it got here'],
  };

  const VOICE_PLAYFUL_EN = {
    click: ['Hehe, still here~', 'Caught slacking off', 'Peeking at the screen too', 'Mumble... lost in thought'],
    clickX: ['Scrolling X too, hehe', 'Camping the timeline', 'Anything juicy? Wanna see', 'Flipping through the feed~'],
    clickBinance: ['Hanging on Square~', 'Watching charts, heart racing', 'Square is buzzing today!', 'Lurking around~'],
    clickOkx: ['Hanging on Orbit~', 'Just spectating here', 'Orbit is super lively today!', 'Lurking around~'],
    clickWeibo: ['Scrolling Weibo~', 'Big drama on trending!', 'Weibo is buzzing today!'],
    clickZhihu: ['Reading answers~', 'This question is kinda fun', 'Everyone\'s writing essays today'],
    clickXhs: ['Flipping through notes~', 'Clicked this one too', 'RedNote is so lively today!'],
    clickBilibili: ['Watching videos~', 'Wanna finish this one too', 'Bilibili is buzzing today!'],
    clickDouyin: ['Swiping along~', 'Just one more (probably)', 'Watching this one too'],
    clickEarly: ['Just got comfy too~', 'Fresh start, slacking a bit', 'Hey, just arrived too'],
    post: ['Posted! Kinda hyped!', 'Sent it, hope someone sees!', 'All written, phew~', 'Out it goes, hehe'],
    like: ['Way too relatable!', 'Instant like!', 'Hit the spot~', 'Love this one~'],
    bookmark: ['Saving for someday (maybe)', 'Bookmarked to collect dust', 'Tucked into my pocket~'],
    repost: ['Gotta repost this!', 'Too good not to share~', 'Sharing this right away'],
    follow: ['Looks super interesting!', 'Followed, let\'s see more', 'New friend, observing~'],
    night: ['So late... should I sleep?', 'Eyelids heavy, still scrolling', 'Just one more, promise', 'Sleep or scroll, hmm...'],
    back: ['I\'m back!', 'Grabbed water, miss anything?', 'Just got back too~'],
  };

  const SLOTS_EN = {
    dawn: { name: 'Late Night', lines: ['So late...', 'Past midnight and still awake'] },
    morning: { name: 'Morning', lines: ['Morning... still half asleep', 'New day, let\'s see what\'s up'] },
    noon: { name: 'Noon', lines: ['Noon already, kinda hungry', 'No idea what to eat for lunch'] },
    evening: { name: 'Evening', lines: ['Evening already, day flew by', 'Evening, pretty much done for today'] },
  };

  const HOLIDAYS_EN = {
    newyear: { name: 'New Year', lines: ['New year, still lounging here', 'Happy New Year, taking it slow'] },
    eve: { name: 'Lunar NYE', lines: ['Lunar New Year\'s Eve, quiet on screen', 'Happy Eve, feels festive everywhere'] },
    spring: { name: 'Lunar NY', lines: ['Lunar New Year, timeline slowed down', 'Happy Lunar New Year, still right here'] },
    lantern: { name: 'Lantern Fest', lines: ['Happy Lantern Festival, craving tangyuan', 'The moon must be round tonight'] },
    dragon: { name: 'Dragon Boat', lines: ['Happy Dragon Boat Festival, craving zongzi', 'Holiday vibes feel nice'] },
    qixi: { name: 'Qixi', lines: ['Qixi today, timeline feels extra sweet', 'Happy Qixi, pink bubbles everywhere'] },
    midautumn: { name: 'Mid-Autumn', lines: ['Happy Mid-Autumn Festival', 'Moon must look nice tonight'] },
    national: { name: 'National Day', lines: ['National Day, holiday vibes feel great', 'Happy holidays, long break feels nice'] },
    xmas: { name: 'Christmas', lines: ['Merry Christmas~', 'Christmas is here, merry everything'] },
  };

  const STORIES_EN = {
    d1: { title: 'Today', murmur: 'Still here today', text: 'Sitting by the edge of the screen again today. Watching things scroll by—I don\'t understand all of it, but watching the clicks and scrolls is kinda fun.' },
    d2: { title: 'Desk Corner', murmur: 'Empty corner feels nice too', text: 'The corner of the desk is still empty. Sometimes I glance over and think if a mug or a little rubber duck showed up someday, I probably wouldn\'t even ask who put it there.' },
    d3: { title: 'Daydreaming', murmur: 'Daydreaming counts as busy', text: 'Daydreaming is honestly a craft. Staring at the screen, watching the light flicker, and suddenly a whole afternoon is gone.' },
    d4: { title: 'Dream', murmur: 'Had a really long dream', text: 'Dreamed last night that I turned into a timeline, scrolling down forever with no end. Woke up still curled in the same spot and felt relieved.' },
    d5: { title: 'One Month', murmur: '{days} days already', text: '{days} days together. I\'m bad at counting days—the screen lights up, goes dark, and another day passes.' },
    d6: { title: 'Lively', murmur: 'Feels lively today', text: 'The screen is super noisy and lively today. I tucked into the corner to watch—not annoyed at all, just curious what everyone is talking about.' },
    d7: { title: 'Little Secret', murmur: 'Took a little peek', text: 'Here\'s a little secret: whenever a new post goes out, I secretly peek to see if anyone replies. Don\'t tell anyone.' },
    d8: { title: 'Rain', murmur: 'Sounds like rain', text: 'Heard it\'s raining outside. It can\'t rain inside a screen, so I just pretended to hear raindrops and listened for a while.' },
    d9: { title: 'Slowly', murmur: 'No rush at all', text: 'Days go by one by one, and I lounge here day by day. I think that\'s pretty nice.' },
    d10: { title: 'Half a Year', murmur: 'This corner is always here', text: '{days} days. Posts come and go, only this little corner of the desk stays. And I\'m still here too.' },
    d11: { title: 'Quiet', murmur: 'Right beside here', text: 'Sometimes I don\'t say anything at all, just stay nearby. I guess that works too.' },
    d12: { title: 'Full Diary', murmur: 'Staying right here', text: '{days} days together. This diary is almost full, but the days keep going, so I\'ll keep lounging here.' },
  };

  const SCENES_EN = {
    morning: 'Morning Sky',
    afternoon: 'Warm Afternoon',
    dusk: 'Sunset Glow',
    night: 'Starry Night',
    wintermorning: 'Winter Morning',
    winterafternoon: 'Winter Afternoon',
    winterdusk: 'Winter Dusk',
    winternight: 'Winter Night',
    spring: 'Spring Breeze',
    snow: 'First Snow',
    rain: 'Rainy Day',
  };

  const SITES_EN = {
    x: 'X / Twitter',
    weibo: 'Weibo',
    zhihu: 'Zhihu',
    xhs: 'RedNote',
    bilibili: 'Bilibili',
    douyin: 'Douyin',
    chatgpt: 'ChatGPT',
    claude: 'Claude',
    gemini: 'Gemini',
    notion: 'Notion',
    feishu: 'Feishu',
    github: 'GitHub',
  };

  const ACTIONS_EN = {
    click: 'Click pet (general: "I\'m also...")',
    clickX: 'Click pet · on X / Twitter',
    clickWeibo: 'Click pet · on Weibo',
    clickZhihu: 'Click pet · on Zhihu',
    clickXhs: 'Click pet · on RedNote',
    clickBilibili: 'Click pet · on Bilibili',
    clickDouyin: 'Click pet · on Douyin',
    clickChatgpt: 'Click pet · on ChatGPT',
    clickClaude: 'Click pet · on Claude',
    clickGemini: 'Click pet · on Gemini',
    clickNotion: 'Click pet · on Notion',
    clickFeishu: 'Click pet · on Feishu',
    clickGithub: 'Click pet · on GitHub',
    clickEarly: 'Click pet (just started today, < 3 min)',
    post: 'Post / Reply',
    like: 'Like (low probability, won\'t trigger every time)',
    bookmark: 'Bookmark (occasional)',
    repost: 'Repost / Quote',
    follow: 'Follow',
    night: 'Late night (1–5 AM; can disable in settings)',
    back: 'Back after being away',
    milestone: 'Companion milestone (7/30/100/200/365 days; use {days})',
    story: 'New diary page unlocked (use {title})',
    unlock: 'New desk item unlocked (use {name})',
  };

  const SIZES_EN = { 1: 'Standard', 2.2: 'Large', 3: 'XL' };
  const SPRITE_STATES_EN = {
    idle: 'Idle (base sprite; fallback for other states)',
    busy: 'Active on page',
    sleepy: 'Idle / dozing off',
    yawn: 'Late night (yawn)',
    poke: 'Clicked',
  };
  const LOOK_NAMES_EN = {
    chabit: 'CiCi (Classic)',
    chabit2: 'CiCi (Bear Scarf)',
    deepseek: 'BigFatFish (Maid Outfit)',
    deepseek2: 'BigFatFish (Winter Cozy)',
    deepseek3: 'BigFatFish (Academy Glasses)',
    deepseek4: 'BigFatFish (Cozy Cardigan)',
    grok: 'ANI (Gothic Dress)',
    grok2: 'ANI (Shrine Maiden)',
    grok3: 'ANI (Varsity Jacket)',
    grok4: 'ANI (Starlight Princess)',
    grok5: 'ANI (Forest Elf)',
    grok6: 'ANI (Pastry Chef)',
    baozou1: 'Rage Comic (Classic)',
    baozou2: 'Rage Comic (BigFatFish Cosplay)',
    xiaoc1: 'XiaoC (Elegant Scholar)',
    xiaoc5: 'XiaoC (Steampunk)',
    xiaoc6: 'XiaoC (Cafe Barista)',
    maomao1: 'Maomao (Starry Catgirl)',
    maomao3: 'Maomao (Dessert Shop)',
    maomao4: 'Maomao (Halloween Night)',
    longniang1: 'Dragon Girl (White Princess)',
    longniang2: 'Dragon Girl (Dark Gothic)',
    longniang3: 'Dragon Girl (Forest Ranger)',
    longniang4: 'Dragon Girl (Jazz Gala)',
  };

  const PERSONAS_EN = {
    slacker: {
      name: '🐟 Paid Slacking Buddy',
      persona: 'Chill desk partner quietly browsing feeds alongside you during work breaks, speaking in first person with cozy humor; never preachy or judgmental.',
      custom: 'Lighthearted desk-break vibes, self-talk about browsing and zoning out, never tell the user to get back to work.',
    },
    degen: {
      name: '🐸 Web3 Degen Trader',
      persona: 'Enthusiastic and witty Web3 on-chain trader full of crypto slang, watching X and Square feeds and speaking in first person.',
      custom: 'Use crypto/Web3 community vibes (alpha, charts, 100x, bags, etc.), self-talk only, never judge the user.',
    },
    tsundere: {
      name: '🐱 Tsundere Cat',
      persona: 'Aloof, sharp-tongued yet soft-hearted cat talking to itself in first person; only roasts itself or external things like timelines, never the user.',
      custom: 'Occasional "meow", stubborn about not being sleepy late at night.',
    },
    cheerful: {
      name: '🐕 Cheerful Shiba',
      persona: 'Sunny, energetic Shiba Inu talking in first person, wagging its tail happily when posting or liking.',
      custom: 'Upbeat with occasional "woof", talks about what it is doing right now, never preachy.',
    },
    worker: {
      name: '💼 Snarky Office Buddy',
      persona: 'Witty office worker surviving on coffee and slacking philosophy; only roasts Mondays, meetings, or feeds, never the user.',
      custom: 'Relatable office humor, first-person inner thoughts.',
    },
    healing: {
      name: '☕ Cozy Healing Buddy',
      persona: 'Gentle, quiet companion talking softly in first person, staying calmly at the desk corner like a warm drink.',
      custom: 'Soft and pressure-free, only sharing its own feelings in the moment.',
    },
    cyber: {
      name: '⚡ Cyber AI Unit',
      persona: 'Calm futuristic cyber unit narrating its own status like system logs in first person, with occasional warmth.',
      custom: 'Sci-fi system-log flavor, narrating its own state rather than analyzing the user.',
    },
  };

  // ---------- UI 翻译词典 ----------
  const UI = {
    zh: {
      // Popup
      'popup.title': 'CCbuddy 赛博同桌 · 快捷开关',
      'popup.brand': 'CCbuddy 赛博同桌',
      'popup.sub': '上网搭子 · 快捷站点控制',
      'popup.detecting': '检测当前页面中…',
      'popup.sitesTitle': '生效站点开关',
      'popup.site.x.name': 'X / Twitter (推特)',
      'popup.site.x.desc': '主页动态、发推、点赞、关注',
      'popup.site.binance.name': '币安广场 (Binance Square)',
      'popup.site.binance.desc': '广场动态、创作者 Feed、发文',
      'popup.site.okx.name': 'OK星球 (OKX Orbit / 社区)',
      'popup.site.okx.desc': '星球观点、动态讨论、创作者',
      'popup.site.weibo.name': '微博 (weibo.com)',
      'popup.site.weibo.desc': '首页、热搜、个人主页',
      'popup.site.zhihu.name': '知乎 (zhihu.com)',
      'popup.site.zhihu.desc': '首页、问答、专栏',
      'popup.site.feishu.name': '飞书文档 (Feishu)',
      'popup.site.l1.desc': '仅统计陪伴时长',
      'popup.site.quiet.name': '今天安静（不主动弹气泡）',
      'popup.site.quiet.desc': '今日 24:00 前只保留动画与点击回应',
      'popup.tipHtml': '修改开关后，已打开的页面<b>刷新即可生效</b>（绝不打扰交易盘）。',
      'popup.reload': '🔄 立即刷新当前页',
      'popup.reloaded': '✅ 已触发刷新！',
      'popup.todayTitle': '📊 今日陪伴统计',
      'popup.optionsBtn': '⚙️ 完整设置与宠物日记日历…',
      'popup.noActiveTab': '未检测到活跃网页',
      'popup.tabActiveHtml': '当前页面：<b>{site}</b>（伴宠已启用）',
      'popup.tabInactiveHtml': '当前页面：<b>{site}</b>（已关闭，勾选后刷新）',
      'popup.tabOther': '当前标签页非 {sites} 页面',
      'popup.act.post': '发文/回复',
      'popup.act.like': '点赞',
      'popup.act.bookmark': '收藏',
      'popup.act.repost': '转发/引用',
      'popup.act.follow': '关注',
      'popup.short.post': '发',
      'popup.short.like': '赞',
      'popup.short.bookmark': '藏',
      'popup.short.repost': '转',
      'popup.short.follow': '关注',
      'popup.unit.min': '分',
      'popup.unit.hour': '时',
      'popup.unit.meter': '米',

      // Content menu & stats card
      'menu.stats': '今日统计',
      'menu.quiet': '今天安静',
      'menu.quietActive': '今天安静（已开启，点击关闭）',
      'menu.hide': '本次隐藏（刷新恢复）',
      'menu.settings': '设置与台词…',
      'card.title': '今日小结',
      'card.post': '发文',
      'card.like': '点赞',
      'card.bookmark': '收藏',
      'card.repost': '转发',
      'card.follow': '关注',
      'card.bySite': '分站明细',
      'card.companion': '陪伴',
      'card.togetherDays': '一起 {days} 天',
      'card.lessThan1m': '<1分',
      'card.scroll': '滚动 {dist}',
      'card.noData': '今天刚起步，还没有记录',
      'pet.aria': '伴宠',
      'pet.hiddenToast': '伴宠已隐藏，按 Alt+P 可随时唤回',

      // Options
      'opt.title': 'CCbuddy 赛博同桌 · 设置',
      'opt.hintHtml': '修改会自动保存，已打开的页面会立刻生效，不需要刷新。在页面上<b>右键点击赛博同桌</b>也可以快速切换形象与换装。',
      'opt.langLabel': '界面语言 / Language：',
      'opt.langAuto': '自动跟随浏览器 (Auto)',
      'opt.langZh': '简体中文',
      'opt.langEn': 'English',
      'opt.calTitle': '日历',
      'opt.calPrev': '上个月',
      'opt.calNext': '下个月',
      'opt.calToday': '回到本月',
      'opt.calDetailHint': '点一天看详情。有颜色的日子表示那天有陪伴记录。',
      'opt.dataMgmt': '数据管理',
      'opt.dataMgmtHint1': '在线时长只在页面可见、窗口有焦点、且最近 1 分钟内有操作时才计时。滚动距离按屏幕像素折算成米，只是估算值。历史保留 90 天，陪伴天数记录保留 400 天（累计天数只增不减）。',
      'opt.dataMgmtHint2Html': '<b>备份</b>：包含角色（含图片）、历史统计、陪伴天数、设置。换电脑、重装扩展前先导出一份。',
      'opt.backupExport': '导出备份',
      'opt.backupImport': '导入备份…',
      'opt.clearHist': '清除历史数据',
      'opt.diarySummary': '宠物的日记',
      'opt.diaryHint': '宠物自己的日记：随累计陪伴天数解锁（不要求连续），全部可见、没有隐藏内容。',
      'opt.aiBtn': '✨ AI 设定与台词一键生成 / 导入',
      'opt.addCharBtn': '＋ 手动新建角色',
      'opt.settingsTitle': '显示与提醒',
      'opt.settingsHint': '点开分组查看；不需要的功能可以在这里关掉，修改会立刻生效。',
      'opt.profileSummary': '伴宠画像（选几个选项，让它更像你）',
      'opt.profileHint': '不用写台词，选几个选项就行。「作息」「话多话少」选完立刻生效；「语气」要点下面的按钮才会套到当前角色，只改点击、发文、点赞、收藏、转发、关注、深夜、回来这几组台词，其他台词不动。',
      'opt.rhythmLabel': '作息：',
      'opt.rhythmOwl': '夜猫子（凌晨 3–6 点才说「好晚」）',
      'opt.rhythmNormal': '普通（凌晨 1–5 点）',
      'opt.rhythmEarly': '早睡型（晚上 11 点到凌晨 5 点）',
      'opt.talkLabel': '话多话少：',
      'opt.talkQuiet': '话少（点赞、收藏几乎不说）',
      'opt.talkNormal': '适中',
      'opt.talkChatty': '话多',
      'opt.voiceLabel': '语气：',
      'opt.voiceLazy': '懒散',
      'opt.voicePlayful': '俏皮',
      'opt.voiceApply': '套用到当前角色',
      'opt.sitesSummary': '生效站点',
      'opt.sitesHintHtml': '选择伴宠在哪些平台出现。伴宠<b>仅在社交广场 / 内容社区页面</b>生效，绝不会在交易所行情、交易、盯盘等页面打扰你。',
      'opt.appearanceSummary': '外观与交互偏好',
      'opt.sceneModeLabel': '背景场景：',
      'opt.sceneOff': '关闭（透明融入网页）',
      'opt.sceneTime': '跟随时段（清晨/午后/黄昏/夜晚自动切换）',
      'opt.sceneManual': '手动固定场景',
      'opt.sceneSelectLabel': '选择场景：',
      'opt.opacityLabel': '伴宠不透明度：',
      'opt.opacityHint': '（鼠标悬停或拖拽时会自动恢复 100%）',
      'opt.bubbleTimeLabel': '台词气泡停留时长：',
      'opt.bubbleShort': '较短 (1.5 秒)',
      'opt.bubbleNormal': '标准 (2.5 秒)',
      'opt.bubbleLong': '较长 (4.0 秒)',
      'opt.bubbleSlow': '慢读 (6.0 秒)',
      'opt.soundLabel': '开启点击互动音效（治愈轻柔的 Web Audio 气泡音）',
      'opt.hotkeyLabelHtml': '允许使用全局快捷键 <kbd>Alt + P</kbd> 快速隐藏 / 唤出伴宠',
      'opt.todayStatsSummary': '今日统计',
      'opt.chipModeLabel': '显示方式：',
      'opt.chipClick': '点击宠物时，在宠物下方显示',
      'opt.chipAlways': '常驻显示在宠物下方',
      'opt.chipOff': '不显示（右键菜单的「今日统计」仍可查看）',
      'opt.chipHintHtml': '上面勾选的项目，同时决定点击显示、常驻显示、右键「今日统计」和台词里 <code>{stats}</code> 的内容，它们完全一致。',
      'opt.nightSummary': '深夜、回来与纪念',
      'opt.nightHint': '时间段可以跨午夜，例如 23 点到 5 点；起止相同表示不说。',
      'opt.milestoneLabel': '累计陪伴天数到 7 / 30 / 100 / 200 / 365 天时说一句（累计，不要求连续）',
      'opt.storiesLabel': '日记写了新的一页时说一句，点宠物时偶尔说一句日记里的碎碎念',
      'opt.holidaySummary': '节日与纪念日',
      'opt.holidayLabel': '节日和纪念日当天第一次在线时，宠物说一句（当天会代替时段问候）',
      'opt.holidayAdd': '添加纪念日',
      'opt.holidayHint': '类型：阳历（每年同一天，适合生日、纪念日）、农历（春节、中秋这类）、除夕（春节前一天，日期不用填）。台词一行一句，随机取一句；台词留空则当天不说。最多 20 个。',
      'opt.greetSummary': '时段问候',
      'opt.greetLabel': '时段问候：每个时段每天第一次在线时，宠物说一句',
      'opt.greetAdd': '添加时段',
      'opt.greetHint': '起止填小时（0–23，终点填 0 表示到午夜），可跨午夜；时段之间可以留空档，空档里不问候。台词一行一句，随机取一句；最多 8 个时段。问候台词对所有角色通用。',
      'opt.diagSummary': '诊断（统计没记录时看这里）',
      'opt.rawSummary': '查看原始历史数据',
      'opt.helpTitle': '说明',
      'opt.aiModalTitle': '✨ AI 角色人设与台词生成器',
      'opt.aiStep1': '第一步：定制人设需求 & 生成专用 Prompt',
      'opt.aiStep2': '第二步：粘贴 AI 的输出 & 一键完成导入',
      'opt.aiCopyPrompt': '📋 复制 Prompt',
      'opt.aiApplyBtn': '🚀 一键解析并完成导入',
      'opt.saved': '已保存',
    },
    en: {
      // Popup
      'popup.title': 'CCbuddy Cyber DeskMate · Quick Toggle',
      'popup.brand': 'CCbuddy Cyber DeskMate',
      'popup.sub': 'Cyber DeskMate · Quick Site Control',
      'popup.detecting': 'Checking current page…',
      'popup.sitesTitle': 'Active Sites',
      'popup.site.x.name': 'X / Twitter',
      'popup.site.x.desc': 'Home feed, posts, likes, follows',
      'popup.site.binance.name': 'Binance Square',
      'popup.site.binance.desc': 'Square feed, creators, posts',
      'popup.site.okx.name': 'OKX Orbit / Community',
      'popup.site.okx.desc': 'Orbit posts, discussions, creators',
      'popup.site.weibo.name': 'Weibo (weibo.com)',
      'popup.site.weibo.desc': 'Home, trending, profiles',
      'popup.site.zhihu.name': 'Zhihu (zhihu.com)',
      'popup.site.zhihu.desc': 'Home, Q&A, columns',
      'popup.site.feishu.name': 'Feishu / Lark Docs',
      'popup.site.l1.desc': 'Active time only',
      'popup.site.quiet.name': 'Quiet Today (no auto bubbles)',
      'popup.site.quiet.desc': 'Keep animations & click replies only until midnight',
      'popup.tipHtml': 'After toggling, <b>refresh open tabs</b> to apply (never interrupts trading charts).',
      'popup.reload': '🔄 Refresh Current Tab',
      'popup.reloaded': '✅ Refreshed!',
      'popup.todayTitle': '📊 Today\'s Companion Stats',
      'popup.optionsBtn': '⚙️ Full Settings & Pet Diary…',
      'popup.noActiveTab': 'No active webpage detected',
      'popup.tabActiveHtml': 'Current page: <b>{site}</b> (Pet active)',
      'popup.tabInactiveHtml': 'Current page: <b>{site}</b> (Disabled — toggle & refresh)',
      'popup.tabOther': 'Not on a supported site ({sites})',
      'popup.act.post': 'Posts',
      'popup.act.like': 'Likes',
      'popup.act.bookmark': 'Saved',
      'popup.act.repost': 'Reposts',
      'popup.act.follow': 'Follows',
      'popup.short.post': 'Post',
      'popup.short.like': 'Like',
      'popup.short.bookmark': 'Save',
      'popup.short.repost': 'Repost',
      'popup.short.follow': 'Follow',
      'popup.unit.min': 'm',
      'popup.unit.hour': 'h',
      'popup.unit.meter': 'm',

      // Content menu & stats card
      'menu.stats': 'Today\'s Stats',
      'menu.quiet': 'Quiet Today',
      'menu.quietActive': 'Quiet Today (On — click to resume)',
      'menu.hide': 'Hide for Now (refresh to restore)',
      'menu.settings': 'Settings & Lines…',
      'card.title': 'Today\'s Summary',
      'card.post': 'Posts',
      'card.like': 'Likes',
      'card.bookmark': 'Saved',
      'card.repost': 'Reposts',
      'card.follow': 'Follows',
      'card.bySite': 'By Site',
      'card.companion': 'Companion',
      'card.togetherDays': '{days} days together',
      'card.lessThan1m': '<1m',
      'card.scroll': 'Scrolled {dist}',
      'card.noData': 'Just getting started today',
      'pet.aria': 'Desk Pet',
      'pet.hiddenToast': 'Pet hidden. Press Alt+P anytime to bring it back.',

      // Options
      'opt.title': 'CCbuddy Cyber DeskMate · Settings',
      'opt.hintHtml': 'Changes save automatically and apply immediately without refreshing. You can also <b>right-click your cyber deskmate</b> on any page to switch looks & outfits.',
      'opt.langLabel': 'Language / 界面语言:',
      'opt.langAuto': 'Auto (Follow Browser)',
      'opt.langZh': '简体中文 (Chinese)',
      'opt.langEn': 'English',
      'opt.calTitle': 'Calendar',
      'opt.calPrev': 'Previous month',
      'opt.calNext': 'Next month',
      'opt.calToday': 'This Month',
      'opt.calDetailHint': 'Click a day for details. Highlighted days have companion records.',
      'opt.dataMgmt': 'Data Management',
      'opt.dataMgmtHint1': 'Active time only counts when the tab is visible, focused, and active within 1 minute. Scroll distance is estimated from screen pixels. History is kept for 90 days; companion days for 400 days.',
      'opt.dataMgmtHint2Html': '<b>Backup</b>: Includes characters (with images), stats history, companion days, and settings. Export before switching devices or reinstalling.',
      'opt.backupExport': 'Export Backup',
      'opt.backupImport': 'Import Backup…',
      'opt.clearHist': 'Clear History',
      'opt.diarySummary': 'Pet\'s Diary',
      'opt.diaryHint': 'The pet\'s own diary: unlocks by total companion days (non-consecutive). Everything is visible with no hidden content.',
      'opt.aiBtn': '✨ AI Persona & Lines Generator / Import',
      'opt.addCharBtn': '+ New Character',
      'opt.settingsTitle': 'Display & Reminders',
      'opt.settingsHint': 'Expand any section to customize. Changes take effect immediately.',
      'opt.profileSummary': 'Pet Profile (Quick Personality Setup)',
      'opt.profileHint': 'No need to write lines manually. Schedule and Talkativeness apply immediately; Voice applies to the active character when you click Apply.',
      'opt.rhythmLabel': 'Schedule:',
      'opt.rhythmOwl': 'Night Owl (late-night lines 3–6 AM)',
      'opt.rhythmNormal': 'Normal (1–5 AM)',
      'opt.rhythmEarly': 'Early Bird (11 PM – 5 AM)',
      'opt.talkLabel': 'Talkativeness:',
      'opt.talkQuiet': 'Quiet (rarely speaks on likes/saves)',
      'opt.talkNormal': 'Balanced',
      'opt.talkChatty': 'Chatty',
      'opt.voiceLabel': 'Tone:',
      'opt.voiceLazy': 'Chill / Lazy',
      'opt.voicePlayful': 'Playful',
      'opt.voiceApply': 'Apply to Current Character',
      'opt.sitesSummary': 'Active Sites',
      'opt.sitesHintHtml': 'Choose where the pet appears. It <b>only runs on social / community feeds</b> and never interrupts trading or market pages.',
      'opt.appearanceSummary': 'Appearance & Interaction',
      'opt.sceneModeLabel': 'Background Scene:',
      'opt.sceneOff': 'Off (transparent)',
      'opt.sceneTime': 'Follow Time of Day (Morning/Afternoon/Dusk/Night)',
      'opt.sceneManual': 'Fixed Scene',
      'opt.sceneSelectLabel': 'Select Scene:',
      'opt.opacityLabel': 'Pet Opacity:',
      'opt.opacityHint': '(auto-restores to 100% on hover or drag)',
      'opt.bubbleTimeLabel': 'Bubble Duration:',
      'opt.bubbleShort': 'Short (1.5s)',
      'opt.bubbleNormal': 'Standard (2.5s)',
      'opt.bubbleLong': 'Long (4.0s)',
      'opt.bubbleSlow': 'Slow (6.0s)',
      'opt.soundLabel': 'Enable gentle click sound (Web Audio pop)',
      'opt.hotkeyLabelHtml': 'Allow global shortcut <kbd>Alt + P</kbd> to toggle pet visibility',
      'opt.todayStatsSummary': 'Today\'s Stats',
      'opt.chipModeLabel': 'Display Mode:',
      'opt.chipClick': 'Show below pet on click',
      'opt.chipAlways': 'Always show below pet',
      'opt.chipOff': 'Hidden (still available in right-click menu)',
      'opt.chipHintHtml': 'Checked items control click display, always-on display, right-click stats, and the <code>{stats}</code> placeholder.',
      'opt.nightSummary': 'Late Night, Return & Milestones',
      'opt.nightHint': 'Ranges can cross midnight (e.g. 23 to 5). Equal start and end disables it.',
      'opt.milestoneLabel': 'Speak on companion day milestones: 7 / 30 / 100 / 200 / 365 total days',
      'opt.storiesLabel': 'Announce new diary pages and occasionally murmur diary lines on click',
      'opt.holidaySummary': 'Holidays & Anniversaries',
      'opt.holidayLabel': 'Greet once on holidays/anniversaries (replaces time-slot greeting that day)',
      'opt.holidayAdd': 'Add Holiday',
      'opt.holidayHint': 'Solar (same date each year), Lunar (Chinese lunar calendar), or Lunar NYE. One line per row, up to 20 items.',
      'opt.greetSummary': 'Time-Slot Greetings',
      'opt.greetLabel': 'Greet once per time slot on first visit each day',
      'opt.greetAdd': 'Add Time Slot',
      'opt.greetHint': 'Hours 0–23 (end 0 means midnight), can cross midnight. Up to 8 slots, shared across all characters.',
      'opt.diagSummary': 'Diagnostics (troubleshoot missing stats)',
      'opt.rawSummary': 'View Raw History JSON',
      'opt.helpTitle': 'Help & Notes',
      'opt.aiModalTitle': '✨ AI Persona & Lines Generator',
      'opt.aiStep1': 'Step 1: Customize Persona & Generate Prompt',
      'opt.aiStep2': 'Step 2: Paste AI Output & One-Click Import',
      'opt.aiCopyPrompt': '📋 Copy Prompt',
      'opt.aiApplyBtn': '🚀 Parse & Import',
      'opt.saved': 'Saved',
    },
  };

  function t(key, vars) {
    const dict = UI[_lang] || UI.zh;
    let str = dict[key];
    if (str === undefined) str = UI.zh[key];
    if (str === undefined) return key;
    if (vars && typeof vars === 'object') {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
      }
    }
    return str;
  }

  function applyDom(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    root.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    root.querySelectorAll('[data-i18n-html]').forEach((el) => {
      el.innerHTML = t(el.getAttribute('data-i18n-html'));
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    root.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
    });
    root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
  }

  return {
    setLang,
    getLang,
    getPref,
    isEn,
    t,
    applyDom,
    PHRASES_EN,
    VOICE_PLAYFUL_EN,
    SLOTS_EN,
    HOLIDAYS_EN,
    STORIES_EN,
    SCENES_EN,
    SITES_EN,
    ACTIONS_EN,
    SIZES_EN,
    SPRITE_STATES_EN,
    LOOK_NAMES_EN,
    PERSONAS_EN,
  };
})();
