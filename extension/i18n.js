// CCagentX 中英双语支持（跟随浏览器 / 简体中文 / English）
(function () {
  "use strict";

  const STORAGE_KEY = "ccUiLang";
  const LS_KEY = "ccagentx:lang";

  const DICT = {
    zh: {
      brandTitle: "什么值得看",
      brandSub: "CCagentX · 刷推滤镜",
      navLibrary: "干货收录库",
      navSettings: "设置中心",
      authTitle: "🔑 AI 模型授权",
      authChecking: "检查中",
      authGrokOk: "Grok 已连接",
      authKeyOk: "已配置 Key",
      authMissing: "未授权",
      authDescGrok: "已通过 Grok 订阅授权，刷推收录与分析已就绪。",
      authDescKey: "当前厂商：{provider}，已就绪。",
      authDescMissing: "请先登录 Grok 订阅或配置 API Key，否则无法收录与分析。",
      btnGrokLogin: "⚡ 登录 Grok",
      btnGrokReauth: "重新授权",
      btnConfigKey: "⚙️ 配置 Key",
      apiKeySummary: "🔧 配置 API Key",
      providerLabel: "模型厂商（纯本地直连）",
      modelLabel: "模型名称（留空用默认）",
      apiKeyLabel: "API Key",
      autoSavedHint: "修改后自动保存",
      savedToast: "已自动保存",
      swCollect: "📚 干货收录",
      swCollectDesc: "刷推特时后台自动筛选高价值推文并收入右侧库",
      swCC: "🐦 推文分析 (CC)",
      swCCDesc: "在每条推文下方显示 CC 按钮，随时一键分析或生成互动回复",
      swPet: "🐾 显示网页小人",
      swPetDesc: "在推特右下角播报收录反馈与快捷操作（已装 CCbuddy 时自动合并）",
      langLabel: "🌐 语言",
      langAuto: "跟随浏览器",
      langZh: "简体中文",
      langEn: "English",
      settingsHead: "⚙️ 设置中心",
      settingsSub: "修改后自动保存生效",
      exportMd: "📥 导出 MD",
      exportEmpty: "暂无可导出内容",
      exportDone: "✅ 已导出 {n} 条",
      shortcutsBtn: "⌨️ 快捷键",
      toggleCollapse: "收起设置",
      toggleExpand: "展开设置",
      themeBoxTitle: "🎨 风格方案",
      tabNew: "未看",
      tabRead: "已看",
      lensAll: "全部视角",
      lensMoney: "💰 赚钱",
      lensInvest: "📈 交易",
      lensAi: "🤖 AI",
      lensCustom: "✏️ 自定义",
      searchPlaceholder: "搜索作者、正文、分析或深挖内容…",
      selectAll: "全选当前",
      deleteSelected: "删除已选",
      batchAll: "一键分析",
      batchNew: "只分析新增",
      welcomeHtml:
        "<strong>👋 欢迎使用什么值得看（CCagentX）！</strong> 请先在左侧 <b>🔑 AI 模型授权</b> 点击「登录 Grok」或「配置 Key」完成授权。开启 <b>📚 干货收录</b> 可在刷推时自动筛选干货入库；开启 <b>🐦 推文分析 (CC)</b> 可在推文下点击 CC 按钮即时分析与生成回复。",
      welcomeClose: "知道了",
      petTitle: "🐾 什么值得看",
      petToday: "今日 {n} 条",
      petRecentTitle: "最近收录",
      petRecentEmpty: "暂无收录，开启干货收录后逛推即可自动入库",
      petOpenLib: "📚 打开收录库",
      petToggleCC: "🐦 开启/关闭推文分析",
      petSwitchRole: "🎨 切换小人形象",
      petHide: "🙈 隐藏网页小人",
      petSaved: "已收进库里啦（今日第 {n} 条）",
      petSavedSimple: "已收进库里啦",
      petCollectOn: "干货收录已开启",
      petCollectOff: "干货收录已暂停",
      petCCOn: "推文分析 (CC) 已开启",
      petCCOff: "推文分析 (CC) 已关闭",
      petRoleSwitched: "已切换为 {role}",
      ccBtnTitle: "什么值得看 · 一键分析",
    },
    en: {
      brandTitle: "CCagentX",
      brandSub: "X Feed Filter & AI Digest",
      navLibrary: "Digest Library",
      navSettings: "Settings",
      authTitle: "🔑 AI Authorization",
      authChecking: "Checking",
      authGrokOk: "Grok Connected",
      authKeyOk: "API Key Ready",
      authMissing: "Not Connected",
      authDescGrok: "Grok subscription connected. Auto-filter & analysis ready.",
      authDescKey: "Provider: {provider}. Ready to use.",
      authDescMissing: "Sign in with Grok or set an API Key to enable filtering & analysis.",
      btnGrokLogin: "⚡ Sign in Grok",
      btnGrokReauth: "Re-authorize",
      btnConfigKey: "⚙️ API Key",
      apiKeySummary: "🔧 Configure API Key",
      providerLabel: "Provider (100% Local BYOK)",
      modelLabel: "Model (blank = default)",
      apiKeyLabel: "API Key",
      autoSavedHint: "Auto-saves on change",
      savedToast: "Auto-saved",
      swCollect: "📚 Auto Collect",
      swCollectDesc: "Auto-filter high-signal X posts into your library while browsing",
      swCC: "🐦 Tweet Analysis (CC)",
      swCCDesc: "Show CC button under each post for 1-click AI breakdown & replies",
      swPet: "🐾 Desktop Pet",
      swPetDesc: "Show corner pet for live collect alerts (auto-merges with CCbuddy)",
      langLabel: "🌐 Language",
      langAuto: "Follow Browser",
      langZh: "简体中文",
      langEn: "English",
      settingsHead: "⚙️ Settings",
      settingsSub: "Changes auto-save immediately",
      exportMd: "📥 Export MD",
      exportEmpty: "Nothing to export",
      exportDone: "✅ Exported {n}",
      shortcutsBtn: "⌨️ Shortcuts",
      toggleCollapse: "Hide Sidebar",
      toggleExpand: "Show Sidebar",
      themeBoxTitle: "🎨 Theme",
      tabNew: "Unread",
      tabRead: "Read",
      lensAll: "All Lenses",
      lensMoney: "💰 Money",
      lensInvest: "📈 Trading",
      lensAi: "🤖 AI",
      lensCustom: "✏️ Custom",
      searchPlaceholder: "Search author, post, analysis or deep dive…",
      selectAll: "Select All",
      deleteSelected: "Delete Selected",
      batchAll: "Analyze All",
      batchNew: "Analyze New",
      welcomeHtml:
        "<strong>👋 Welcome to CCagentX!</strong> Connect your AI in <b>🔑 AI Authorization</b> on the left first. Turn on <b>📚 Auto Collect</b> to save high-signal posts while scrolling X, or <b>🐦 Tweet Analysis (CC)</b> to analyze any post in 1 click.",
      welcomeClose: "Got it",
      petTitle: "🐾 CCagentX",
      petToday: "Today: {n}",
      petRecentTitle: "Recently Collected",
      petRecentEmpty: "No posts yet. Enable Auto Collect and browse X.",
      petOpenLib: "📚 Open Library",
      petToggleCC: "🐦 Toggle CC Analysis",
      petSwitchRole: "🎨 Switch Avatar",
      petHide: "🙈 Hide Pet",
      petSaved: "Saved to library! (#{n} today)",
      petSavedSimple: "Saved to library!",
      petCollectOn: "Auto Collect enabled",
      petCollectOff: "Auto Collect paused",
      petCCOn: "CC Analysis enabled",
      petCCOff: "CC Analysis disabled",
      petRoleSwitched: "Switched to {role}",
      ccBtnTitle: "CCagentX · 1-Click AI Analysis",
    },
  };

  let rawPref = "auto";
  try {
    rawPref = window.localStorage.getItem(LS_KEY) || "auto";
  } catch (_) {}

  function detectBrowserLang() {
    const nav = (navigator.language || "zh").toLowerCase();
    return nav.startsWith("zh") ? "zh" : "en";
  }

  function resolveLang(pref) {
    const p = pref || rawPref || "auto";
    if (p === "zh" || p === "en") return p;
    return detectBrowserLang();
  }

  function getLang() {
    return resolveLang(rawPref);
  }

  function getPref() {
    return rawPref || "auto";
  }

  function t(key, vars) {
    const lang = getLang();
    let str = (DICT[lang] && DICT[lang][key]) || (DICT.zh && DICT.zh[key]) || key;
    if (vars && typeof vars === "object") {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(vars[k]));
      });
    }
    return str;
  }

  const listeners = new Set();
  function emitChange() {
    const lang = getLang();
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    listeners.forEach((fn) => {
      try { fn(lang, rawPref); } catch (_) {}
    });
  }

  async function setLang(pref) {
    rawPref = pref === "zh" || pref === "en" ? pref : "auto";
    try { window.localStorage.setItem(LS_KEY, rawPref); } catch (_) {}
    try {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.set({ [STORAGE_KEY]: rawPref });
      }
    } catch (_) {}
    emitChange();
  }

  function onChange(fn) {
    if (typeof fn === "function") listeners.add(fn);
  }

  try {
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(STORAGE_KEY).then((d) => {
        const next = (d && d[STORAGE_KEY]) || "auto";
        if (next !== rawPref) {
          rawPref = next;
          try { window.localStorage.setItem(LS_KEY, rawPref); } catch (_) {}
          emitChange();
        }
      }).catch(() => {});
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === "local" && changes[STORAGE_KEY]) {
          rawPref = changes[STORAGE_KEY].newValue || "auto";
          try { window.localStorage.setItem(LS_KEY, rawPref); } catch (_) {}
          emitChange();
        }
      });
    }
  } catch (_) {}

  document.documentElement.lang = getLang() === "en" ? "en" : "zh-CN";
  globalThis.CCI18n = { getLang, getPref, setLang, t, onChange, resolveLang };
})();
