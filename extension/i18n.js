// CCbuddy 中英双语支持（跟随浏览器 / 简体中文 / English）
(function () {
  "use strict";

  const STORAGE_KEY = "ccUiLang";
  const LS_KEY = "ccagentx:lang";

  const DICT = {
    zh: {
      brandTitle: "CCbuddy",
      brandSub: "灵感收录 · 赛博老铁",
      navLibrary: "灵感收录库",
      navSettings: "设置中心",
      navDesk: "陪伴老铁",
      authTitle: "模型连接与授权",
      authChecking: "检查中",
      authGrokOk: "Grok 已连接",
      authKeyOk: "已配置 Key",
      authMissing: "未连接",
      authDescGrok: "已通过 Grok 订阅授权，收录与分析已就绪。",
      authDescKey: "当前厂商：{provider}，已就绪。",
      authDescMissing: "登录 Grok 订阅或填入 API Key 后即可启用智能筛选与分析。",
      btnGrokLogin: "登录 Grok",
      btnGrokReauth: "重新授权",
      btnConfigKey: "测试连接",
      providerLabel: "模型厂商（纯本地直连 / 中转）",
      baseUrlLabel: "Base URL（中转地址）",
      modelLabel: "模型名称（留空用默认）",
      apiKeyLabel: "API Key",
      autoSavedHint: "修改后自动保存",
      savedToast: "已自动保存",
      swCollect: "灵感收录",
      swCollectDesc: "刷 X / 知乎时筛选高价值内容收进灵感库",
      swCC: "推文分析 (CC)",
      swCCDesc: "在推文下方显示 CC 按钮，一键拆解或生成回复",
      swPet: "网页纯陪伴桌宠",
      swPetDesc: "右下角轻量陪伴，无任何浏览行为监控",
      langLabel: "界面语言",
      langAuto: "跟随浏览器",
      langZh: "简体中文",
      langEn: "English",
      settingsHead: "设置中心",
      settingsSub: "所有配置修改后自动保存生效",
      exportMd: "导出 MD",
      exportEmpty: "暂无可导出内容",
      exportDone: "已导出 {n} 条",
      shortcutsBtn: "快捷键",
      toggleCollapse: "收起侧栏",
      toggleExpand: "展开侧栏",
      themeBoxTitle: "外观主题",
      viewSplit: "分栏",
      viewCompact: "紧凑",
      tabNew: "未看",
      tabRead: "已看",
      lensAll: "全部视角",
      lensMoney: "赚钱",
      lensInvest: "交易",
      lensAi: "AI",
      lensCustom: "自定义",
      searchPlaceholder: "搜索作者、正文或分析… (/)",
      selectAll: "全选当前",
      deleteSelected: "删除已选",
      batchAll: "一键分析",
      batchNew: "只分析新增",
      welcomeHtml:
        "<strong>欢迎来到 CCbuddy 赛博老铁</strong>：先在左侧「模型连接与授权」登录 Grok 或填入 API Key；开启「灵感收录」可在采风时自动沉淀高信噪比素材，点击右上角或勾选素材即可进入「选题合成台」。",
      welcomeClose: "知道了",
      petTitle: "CCbuddy",
      petToday: "今日 {n} 条",
      petRecentTitle: "最近收录",
      petRecentEmpty: "暂无收录，开启灵感收录后逛推即可自动入库",
      petOpenLib: "打开收录库",
      petToggleCC: "开启/关闭推文分析",
      petSwitchRole: "切换小人形象",
      petHide: "隐藏网页小人",
      petSaved: "已收进库里啦（今日第 {n} 条）",
      petSavedSimple: "已收进库里啦",
      petCollectOn: "灵感收录已开启",
      petCollectOff: "灵感收录已暂停",
      petCCOn: "推文分析 (CC) 已开启",
      petCCOff: "推文分析 (CC) 已关闭",
      petRoleSwitched: "已切换为 {role}",
      ccBtnTitle: "CCbuddy · 一键分析",
    },
    en: {
      brandTitle: "CCbuddy",
      brandSub: "Digest · Companion Desk",
      navLibrary: "Library",
      navSettings: "Settings",
      navDesk: "Companion Desk",
      authTitle: "Model & API Key",
      authChecking: "Checking",
      authGrokOk: "Grok Ready",
      authKeyOk: "Key Ready",
      authMissing: "Not Set",
      authDescGrok: "Connected via Grok subscription. Ready to filter and analyze.",
      authDescKey: "Provider: {provider}. Ready to use.",
      authDescMissing: "Sign in with Grok or configure an API Key to enable AI features.",
      btnGrokLogin: "Sign in Grok",
      btnGrokReauth: "Re-authorize",
      btnConfigKey: "Test API",
      providerLabel: "Provider (Local BYOK / Proxy)",
      baseUrlLabel: "Base URL (Proxy Endpoint)",
      modelLabel: "Model (blank = default)",
      apiKeyLabel: "API Key",
      autoSavedHint: "Auto-saves on change",
      savedToast: "Auto-saved",
      swCollect: "Auto Collect",
      swCollectDesc: "Capture high-signal posts while browsing X / Zhihu",
      swCC: "Tweet Analysis (CC)",
      swCCDesc: "Show 1-click AI breakdown button under each post",
      swPet: "Web Companion Pet",
      swPetDesc: "Quiet corner buddy with zero browsing tracking",
      langLabel: "Language",
      langAuto: "Follow Browser",
      langZh: "简体中文",
      langEn: "English",
      settingsHead: "Settings Center",
      settingsSub: "All changes save automatically",
      exportMd: "Export MD",
      exportEmpty: "Nothing to export",
      exportDone: "Exported {n}",
      shortcutsBtn: "Shortcuts",
      toggleCollapse: "Hide Sidebar",
      toggleExpand: "Sidebar",
      themeBoxTitle: "Appearance",
      viewSplit: "Split",
      viewCompact: "Compact",
      tabNew: "Unread",
      tabRead: "Read",
      lensAll: "All Lenses",
      lensMoney: "Money",
      lensInvest: "Trading",
      lensAi: "AI",
      lensCustom: "Custom",
      searchPlaceholder: "Search author, post, or analysis… (/)",
      selectAll: "Select All",
      deleteSelected: "Delete Selected",
      batchAll: "Analyze All",
      batchNew: "Analyze New",
      welcomeHtml:
        "<strong>Welcome to CCbuddy Desk</strong>: Connect Grok or enter an API Key in the sidebar to begin. Enable Auto Collect to capture high-signal posts, then select cards to synthesize threads and newsletters.",
      welcomeClose: "Got it",
      petTitle: "CCbuddy",
      petToday: "Today: {n}",
      petRecentTitle: "Recently Collected",
      petRecentEmpty: "No posts yet. Enable Auto Collect and browse X.",
      petOpenLib: "Open Library",
      petToggleCC: "Toggle CC Analysis",
      petSwitchRole: "Switch Avatar",
      petHide: "Hide Pet",
      petSaved: "Saved to library! (#{n} today)",
      petSavedSimple: "Saved to library!",
      petCollectOn: "Auto Collect enabled",
      petCollectOff: "Auto Collect paused",
      petCCOn: "CC Analysis enabled",
      petCCOff: "CC Analysis disabled",
      petRoleSwitched: "Switched to {role}",
      ccBtnTitle: "CCbuddy · 1-Click AI Analysis",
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
