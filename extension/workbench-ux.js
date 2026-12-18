/**
 * CCagentX Workbench UX Controller (Chrome Extension + Web Preview native)
 * Adds:
 *   - 4-preset Theme Switcher (极简黑白 / 动漫风 / 静谧深灰 / 杂志编辑) persisted to localStorage + chrome.storage.local
 *   - Collapsible Settings Sidebar (auto-collapsed on narrow mobile viewports)
 *   - Split / Compact reading density toggle
 *   - Keyboard-first triage (J/K navigate, M mark read, / search, S sidebar, 1-4 theme, ? help)
 *   - Anime Studio visual emblem banner (only active in anime theme)
 */
(function () {
  "use strict";

  const LOGIC = globalThis.CCThemeLogic;
  if (!LOGIC) return;

  const THEME_STORAGE_KEY = "ccagentx:theme";
  const CHROME_THEME_KEY = "ccUiTheme";
  const VIEW_STORAGE_KEY = "ccagentx:view";
  const SIDEBAR_STORAGE_KEY = "ccagentx:sidebar";
  const ANIME_MASCOT_URL = "icons/anime-mascot.jpg";

  function readPref(key, fallback) {
    try {
      const val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writePref(key, val) {
    try {
      window.localStorage.setItem(key, String(val));
    } catch (_) {}
  }

  function readChromeTheme(cb) {
    try {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(CHROME_THEME_KEY, (data) => {
          if (data && data[CHROME_THEME_KEY]) cb(data[CHROME_THEME_KEY]);
        });
      }
    } catch (_) {}
  }

  function writeChromeTheme(themeId) {
    try {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ [CHROME_THEME_KEY]: themeId });
      }
    } catch (_) {}
  }

  // Embedded or standalone popup.html: stay synced with selected theme
  if (!document.getElementById("lib-main")) {
    const applyPopupTheme = (t) => {
      const resolved = LOGIC.resolveTheme(t);
      document.documentElement.setAttribute("data-theme", resolved);
      writePref(THEME_STORAGE_KEY, resolved);
    };
    applyPopupTheme(readPref(THEME_STORAGE_KEY, LOGIC.DEFAULT_THEME));
    readChromeTheme(applyPopupTheme);
    window.addEventListener("message", (evt) => {
      if (evt.origin !== window.location.origin) return;
      if (evt.data && evt.data.type === "CC_SET_THEME") {
        applyPopupTheme(evt.data.theme);
      }
    });
    try {
      if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
        chrome.storage.onChanged.addListener((changes, area) => {
          if (area === "local" && changes[CHROME_THEME_KEY] && changes[CHROME_THEME_KEY].newValue) {
            applyPopupTheme(changes[CHROME_THEME_KEY].newValue);
          }
        });
      }
    } catch (_) {}
    return;
  }

  // Main Library Workbench
  let currentTheme = LOGIC.resolveTheme(readPref(THEME_STORAGE_KEY, LOGIC.DEFAULT_THEME));
  let currentView = LOGIC.resolveViewMode(readPref(VIEW_STORAGE_KEY, LOGIC.DEFAULT_VIEW_MODE));
  let focusedCardIndex = -1;
  let toastTimer = 0;

  const savedSidebar = readPref(SIDEBAR_STORAGE_KEY, "");
  let sidebarCollapsed = savedSidebar ? savedSidebar === "collapsed" : true;

  // Create subtle UX toast
  const toastEl = document.createElement("div");
  toastEl.id = "cc-ux-toast";
  toastEl.className = "cc-ux-toast";
  toastEl.setAttribute("role", "status");
  toastEl.setAttribute("aria-live", "polite");
  document.body.appendChild(toastEl);

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2000);
  }

  function syncIframeTheme(themeId) {
    const iframe = document.querySelector("iframe.lib-settings-frame");
    if (!iframe) return;
    try {
      if (iframe.contentDocument && iframe.contentDocument.documentElement) {
        iframe.contentDocument.documentElement.setAttribute("data-theme", themeId);
      }
    } catch (_) {}
    try {
      if (iframe.contentWindow) {
        iframe.contentWindow.postMessage({ type: "CC_SET_THEME", theme: themeId }, window.location.origin);
      }
    } catch (_) {}
  }

  function applyTheme(themeId, announce, persistChrome) {
    currentTheme = LOGIC.resolveTheme(themeId);
    document.documentElement.setAttribute("data-theme", currentTheme);
    writePref(THEME_STORAGE_KEY, currentTheme);
    if (persistChrome !== false) {
      writeChromeTheme(currentTheme);
    }
    syncIframeTheme(currentTheme);

    document.querySelectorAll(".cc-theme-btn").forEach((btn) => {
      const active = btn.dataset.themeId === currentTheme;
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });

    if (announce) {
      const meta = LOGIC.THEMES.find((t) => t.id === currentTheme);
      if (meta) showToast(`已切换方案：${meta.label}`);
    }
  }

  function applyViewMode(mode) {
    currentView = LOGIC.resolveViewMode(mode);
    document.body.setAttribute("data-view", currentView);
    writePref(VIEW_STORAGE_KEY, currentView);
    document.querySelectorAll(".cc-view-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === currentView);
      btn.setAttribute("aria-pressed", btn.dataset.view === currentView ? "true" : "false");
    });
  }

  function applySidebarState(collapsed) {
    sidebarCollapsed = Boolean(collapsed);
    document.body.classList.toggle("sidebar-collapsed", sidebarCollapsed);
    writePref(SIDEBAR_STORAGE_KEY, sidebarCollapsed ? "collapsed" : "open");
    const toggleBtn = document.getElementById("btn-toggle-sidebar");
    if (toggleBtn) {
      const i18n = globalThis.CCI18n;
      const t = (k, v) => (i18n ? i18n.t(k, v) : k);
      toggleBtn.textContent = sidebarCollapsed ? t("toggleExpand") : t("toggleCollapse");
      toggleBtn.setAttribute("aria-expanded", sidebarCollapsed ? "false" : "true");
    }
  }

  // 1. Add Sidebar Close button inside settings header & Sidebar Toggle in top header
  const settingsHead = document.querySelector(".lib-settings-head");
  if (settingsHead && !settingsHead.querySelector(".cc-sidebar-close-btn")) {
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "cc-sidebar-close-btn";
    closeBtn.textContent = "收起";
    closeBtn.setAttribute("aria-label", "收起快捷设置侧栏");
    closeBtn.addEventListener("click", () => applySidebarState(true));
    settingsHead.appendChild(closeBtn);
  }

  const headerEl = document.querySelector(".lib-header");
  if (headerEl && !document.getElementById("btn-toggle-sidebar")) {
    const toggleBtn = document.createElement("button");
    toggleBtn.id = "btn-toggle-sidebar";
    toggleBtn.type = "button";
    toggleBtn.className = "lib-btn cc-sidebar-toggle-prominent";
    toggleBtn.addEventListener("click", () => applySidebarState(!sidebarCollapsed));
    document.body.appendChild(toggleBtn);
  }

  // 2. Build Theme Switcher + View Mode + Shortcut Help as collapsible box inside left settings sidebar
  const settingsSideEl = document.querySelector(".lib-settings-side");
  const settingsFrameEl = document.querySelector(".lib-settings-frame");
  if (settingsSideEl && !document.getElementById("cc-ux-bar")) {
    const uxBar = document.createElement("details");
    uxBar.id = "cc-ux-bar";
    uxBar.className = "cc-ux-bar cc-ux-in-sidebar";
    uxBar.setAttribute("aria-label", "视觉风格与阅读视图设置");

    const uxSummary = document.createElement("summary");
    uxSummary.className = "cc-ux-summary";
    uxSummary.innerHTML = '<span class="cc-ux-caret">▸</span><strong>🎨 风格方案</strong>';
    uxBar.appendChild(uxSummary);

    const uxBody = document.createElement("div");
    uxBody.className = "cc-ux-body";

    const themeGroup = document.createElement("div");
    themeGroup.className = "cc-ux-group";
    const themeLabel = document.createElement("span");
    themeLabel.className = "cc-ux-label";
    themeLabel.textContent = "风格方案";
    const switcher = document.createElement("div");
    switcher.className = "cc-theme-switcher";
    switcher.setAttribute("role", "radiogroup");
    switcher.setAttribute("aria-label", "界面风格方案");

    LOGIC.THEMES.forEach((t) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cc-theme-btn";
      btn.dataset.themeId = t.id;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", t.id === currentTheme ? "true" : "false");
      btn.title = t.desc;

      const swatch = document.createElement("span");
      swatch.className = "cc-swatch";
      swatch.setAttribute("aria-hidden", "true");
      swatch.style.setProperty("--sw-bg", t.swatchBg);
      swatch.style.setProperty("--sw-ac", t.swatchAccent);

      const text = document.createElement("span");
      text.textContent = t.label;

      btn.append(swatch, text);
      btn.addEventListener("click", () => applyTheme(t.id, true, true));
      switcher.appendChild(btn);
    });
    themeGroup.append(themeLabel, switcher);

    const helpBtn = document.createElement("button");
    helpBtn.id = "btn-shortcuts-help";
    helpBtn.type = "button";
    helpBtn.className = "cc-export-md-btn";
    helpBtn.textContent = "⌨️ 快捷键";
    helpBtn.setAttribute("aria-label", "查看键盘快捷键");
    const headerRight = document.querySelector(".cc-header-right") || document.querySelector(".lib-header");
    if (headerRight) headerRight.appendChild(helpBtn);

    uxBody.append(themeGroup);
    uxBar.appendChild(uxBody);
    if (settingsFrameEl && settingsFrameEl.parentNode === settingsSideEl) {
      settingsSideEl.insertBefore(uxBar, settingsFrameEl);
    } else {
      settingsSideEl.appendChild(uxBar);
    }

    // 3. Native <dialog> for Keyboard Shortcuts
    const dialog = document.createElement("dialog");
    dialog.id = "cc-shortcuts-dialog";
    dialog.className = "cc-shortcuts-dialog";
    dialog.innerHTML = `
      <div class="cc-dialog-head">
        <h2>键盘高效阅读快捷键</h2>
        <button id="btn-close-shortcuts" class="lib-btn" type="button" aria-label="关闭快捷键说明">关闭</button>
      </div>
      <div class="cc-dialog-body">
        <div class="cc-shortcut-row"><span>下一条 / 上一条推文</span><span><kbd class="cc-kbd">J</kbd> / <kbd class="cc-kbd">K</kbd></span></div>
        <div class="cc-shortcut-row"><span>切换当前推文已看状态</span><kbd class="cc-kbd">M</kbd></div>
        <div class="cc-shortcut-row"><span>聚焦搜索框</span><kbd class="cc-kbd">/</kbd></div>
        <div class="cc-shortcut-row"><span>收起 / 展开设置侧栏</span><kbd class="cc-kbd">S</kbd></div>
        <div class="cc-shortcut-row"><span>快速切换 4 套视觉方案</span><span><kbd class="cc-kbd">1</kbd> <kbd class="cc-kbd">2</kbd> <kbd class="cc-kbd">3</kbd> <kbd class="cc-kbd">4</kbd></span></div>
        <div class="cc-shortcut-row"><span>打开 / 关闭此帮助窗口</span><kbd class="cc-kbd">?</kbd></div>
      </div>
    `;
    document.body.appendChild(dialog);

    helpBtn.addEventListener("click", () => {
      if (dialog.open) dialog.close();
      else dialog.showModal();
    });
    dialog.querySelector("#btn-close-shortcuts").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  // 4. Anime Studio Emblem Banner removed per user preference
  if (false && mainEl && !document.getElementById("cc-anime-hero")) {
    const hero = document.createElement("aside");
    hero.id = "cc-anime-hero";
    hero.className = "cc-anime-hero";
    hero.setAttribute("aria-label", "动漫风工作台主题横幅");
    hero.innerHTML = `
      <div class="cc-anime-art-wrap">
        <img class="cc-anime-art" src="${ANIME_MASCOT_URL}" alt="CCagentX 动漫风信息拆解助手插画" referrerpolicy="no-referrer">
      </div>
      <div class="cc-anime-copy">
        <div class="cc-anime-kicker">动漫阅读室 · Studio Edition</div>
        <h2 class="cc-anime-title">今天也把有价值的推文全部装进收录库！</h2>
        <p class="cc-anime-sub">按 J / K 快速翻阅卡片，按 M 标记已看，或点击「详细分析 / 深挖」展开多视角解读。</p>
      </div>
    `;
    const img = hero.querySelector("img");
    if (img) {
      img.addEventListener("error", () => {
        img.style.display = "none";
      });
    }
    mainEl.parentNode.insertBefore(hero, mainEl);
  }

  // 5. Keyboard Triage Engine
  function updateCardFocus(newIndex) {
    const cards = Array.from(document.querySelectorAll("#lib-main .lib-card"));
    cards.forEach((c) => c.classList.remove("is-kb-focused"));
    if (!cards.length || newIndex < 0 || newIndex >= cards.length) {
      focusedCardIndex = -1;
      return;
    }
    focusedCardIndex = newIndex;
    const card = cards[focusedCardIndex];
    card.classList.add("is-kb-focused");
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  document.addEventListener("keydown", (evt) => {
    const action = LOGIC.resolveShortcutAction(evt);
    if (!action) return;

    const dialog = document.getElementById("cc-shortcuts-dialog");

    if (action === "escape") {
      if (dialog && dialog.open) {
        dialog.close();
        return;
      }
      if (document.activeElement && document.activeElement.id === "lib-search") {
        document.activeElement.blur();
      }
      updateCardFocus(-1);
      return;
    }

    if (action === "toggle-help") {
      evt.preventDefault();
      if (dialog) {
        if (dialog.open) dialog.close();
        else dialog.showModal();
      }
      return;
    }

    if (dialog && dialog.open) return;

    if (action === "focus-search") {
      evt.preventDefault();
      const input = document.getElementById("lib-search");
      if (input) input.focus();
      return;
    }

    if (action === "toggle-sidebar") {
      evt.preventDefault();
      applySidebarState(!sidebarCollapsed);
      return;
    }

    if (action.startsWith("theme:")) {
      evt.preventDefault();
      applyTheme(action.slice(6), true, true);
      return;
    }

    if (action === "next-card" || action === "prev-card") {
      const cards = document.querySelectorAll("#lib-main .lib-card");
      if (!cards.length) return;
      evt.preventDefault();
      const next = LOGIC.clampCardIndex(focusedCardIndex, action === "next-card" ? 1 : -1, cards.length);
      updateCardFocus(next);
      return;
    }

    if (action === "toggle-read") {
      const cards = document.querySelectorAll("#lib-main .lib-card");
      if (!cards.length) return;
      const idx = focusedCardIndex >= 0 && focusedCardIndex < cards.length ? focusedCardIndex : 0;
      const btn = cards[idx].querySelector(".act-status");
      if (btn) {
        evt.preventDefault();
        btn.click();
        showToast("已更新阅读状态");
      }
    }
  });

  // Sync theme into settings iframe once it finishes loading
  const iframe = document.querySelector("iframe.lib-settings-frame");
  if (iframe) {
    iframe.addEventListener("load", () => syncIframeTheme(currentTheme));
  }

  // Hydrate from chrome.storage.local if previously saved there
  readChromeTheme((saved) => {
    const resolved = LOGIC.resolveTheme(saved);
    if (resolved !== currentTheme) {
      applyTheme(resolved, false, false);
    }
  });

  // Apply initial states immediately
  applyTheme(currentTheme, false, false);
  const i18n = globalThis.CCI18n;
  if (i18n) {
    i18n.onChange(() => {
      applySidebarState(sidebarCollapsed);
      const helpEl = document.getElementById("btn-shortcuts-help");
      if (helpEl) helpEl.textContent = i18n.t("shortcutsBtn");
      const uxSum = document.querySelector("#cc-ux-bar > summary strong");
      if (uxSum) uxSum.textContent = i18n.t("themeBoxTitle");
    });
  }
  applyViewMode(currentView);
  applySidebarState(sidebarCollapsed);
})();
