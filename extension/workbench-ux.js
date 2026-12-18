/**
 * CCbuddy Workbench UX Controller (Chrome Extension + Web Preview native)
 * Provides:
 *   - 4-preset Theme Switcher (极简黑白 / 动漫风 / 静谧深灰 / 杂志编辑) persisted to localStorage + chrome.storage.local
 *   - Clean Inline Sidebar Toggle (open on desktop by default, auto-collapsed on narrow mobile viewports)
 *   - Split / Compact reading density switcher right in the header
 *   - Keyboard-first triage (J/K navigate, M mark read, / search, S sidebar, V view density, D companion desk, 1-4 theme, ? help)
 */
(function () {
  "use strict";

  const LOGIC = globalThis.CCThemeLogic;
  if (!LOGIC) return;

  const THEME_STORAGE_KEY = "ccagentx:theme";
  const CHROME_THEME_KEY = "ccUiTheme";
  const VIEW_STORAGE_KEY = "ccagentx:view";
  const SIDEBAR_STORAGE_KEY = "ccagentx:sidebar";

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
  // Desktop defaults open for immediate workspace discoverability; narrow mobile defaults collapsed
  let sidebarCollapsed = savedSidebar ? savedSidebar === "collapsed" : window.innerWidth <= 860;

  // Non-colliding bottom-center UX toast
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
  window.__ccShowToast = showToast;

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

    document.querySelectorAll(".ws-theme-chip").forEach((btn) => {
      const active = btn.dataset.themeId === currentTheme;
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });

    if (announce) {
      const meta = LOGIC.THEMES.find((t) => t.id === currentTheme);
      if (meta) showToast(`已切换外观：${meta.label}`);
    }
  }
  window.__ccApplyTheme = applyTheme;

  function applyViewMode(mode, announce) {
    currentView = LOGIC.resolveViewMode(mode);
    document.body.setAttribute("data-view", currentView);
    writePref(VIEW_STORAGE_KEY, currentView);
    document.querySelectorAll(".cc-view-btn").forEach((btn) => {
      const active = btn.dataset.view === currentView;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (announce) {
      showToast(currentView === "compact" ? "已切换为紧凑单栏视图" : "已切换为左右分栏对照视图");
    }
  }

  function applySidebarState(collapsed) {
    sidebarCollapsed = Boolean(collapsed);
    document.body.classList.toggle("sidebar-collapsed", sidebarCollapsed);
    writePref(SIDEBAR_STORAGE_KEY, sidebarCollapsed ? "collapsed" : "open");
    const openBtn = document.getElementById("btn-toggle-sidebar");
    if (openBtn) {
      openBtn.setAttribute("aria-expanded", sidebarCollapsed ? "false" : "true");
    }
  }

  // 1. Wire Sidebar Collapse & Expand Buttons (clean inline controls, zero fixed floating hacks)
  const collapseBtn = document.getElementById("btn-collapse-sidebar");
  if (collapseBtn) {
    collapseBtn.addEventListener("click", () => applySidebarState(true));
  }
  const openBtn = document.getElementById("btn-toggle-sidebar");
  if (openBtn) {
    openBtn.addEventListener("click", () => applySidebarState(false));
  }
  const openSettingsSideBtn = document.getElementById("btn-open-sidebar-settings");
  if (openSettingsSideBtn) {
    openSettingsSideBtn.addEventListener("click", () => applySidebarState(false));
  }

  // Responsive breakpoint sync: auto-collapse sidebar when crossing into narrow mobile viewport
  if (typeof window.matchMedia === "function") {
    const mobileMq = window.matchMedia("(max-width: 860px)");
    const handleMq = (e) => {
      if (e.matches && !sidebarCollapsed) {
        applySidebarState(true);
      }
    };
    if (typeof mobileMq.addEventListener === "function") {
      mobileMq.addEventListener("change", handleMq);
    }
  }

  // 2. Mount Compact 4-Theme Quick Switcher inside Sidebar Footer
  const themeMount = document.getElementById("ws-theme-mount");
  if (themeMount && !themeMount.querySelector(".ws-theme-row")) {
    const row = document.createElement("div");
    row.className = "ws-theme-row";
    row.setAttribute("role", "radiogroup");
    row.setAttribute("aria-label", "界面外观主题");

    LOGIC.THEMES.forEach((t) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ws-theme-chip";
      btn.dataset.themeId = t.id;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", t.id === currentTheme ? "true" : "false");
      btn.title = `${t.label}：${t.desc}`;

      const swatch = document.createElement("span");
      swatch.className = "cc-swatch";
      swatch.setAttribute("aria-hidden", "true");
      swatch.style.setProperty("--sw-bg", t.swatchBg);
      swatch.style.setProperty("--sw-ac", t.swatchAccent);

      const label = document.createElement("span");
      label.textContent = t.shortLabel;

      btn.append(swatch, label);
      btn.addEventListener("click", () => applyTheme(t.id, true, true));
      row.appendChild(btn);
    });
    themeMount.appendChild(row);
  }

  // 3. Mount Reading Density Switcher (Split / Compact) & Shortcuts Button in Header Right
  const headerRight = document.querySelector(".cc-header-right");
  if (headerRight && !document.getElementById("cc-view-switcher")) {
    const viewSwitch = document.createElement("div");
    viewSwitch.id = "cc-view-switcher";
    viewSwitch.className = "cc-view-switcher";
    viewSwitch.setAttribute("role", "group");
    viewSwitch.setAttribute("aria-label", "阅读视图密度");

    const btnSplit = document.createElement("button");
    btnSplit.type = "button";
    btnSplit.className = "cc-view-btn";
    btnSplit.dataset.view = "split";
    btnSplit.textContent = "分栏";

    const btnCompact = document.createElement("button");
    btnCompact.type = "button";
    btnCompact.className = "cc-view-btn";
    btnCompact.dataset.view = "compact";
    btnCompact.textContent = "紧凑";

    btnSplit.addEventListener("click", () => applyViewMode("split", true));
    btnCompact.addEventListener("click", () => applyViewMode("compact", true));
    viewSwitch.append(btnSplit, btnCompact);

    const exportBtn = document.getElementById("btn-export-md");
    if (exportBtn) headerRight.insertBefore(viewSwitch, exportBtn);
    else headerRight.appendChild(viewSwitch);

    const helpBtn = document.createElement("button");
    helpBtn.id = "btn-shortcuts-help";
    helpBtn.type = "button";
    helpBtn.className = "cc-export-md-btn";
    helpBtn.textContent = "快捷键";
    helpBtn.setAttribute("aria-label", "查看键盘快捷键");
    headerRight.appendChild(helpBtn);

    // Native <dialog> for Keyboard Shortcuts
    const dialog = document.createElement("dialog");
    dialog.id = "cc-shortcuts-dialog";
    dialog.className = "cc-shortcuts-dialog";
    dialog.innerHTML = `
      <div class="cc-dialog-head">
        <h2>键盘高效阅读快捷键</h2>
        <button id="btn-close-shortcuts" class="lib-btn" type="button" aria-label="关闭快捷键说明">关闭</button>
      </div>
      <div class="cc-dialog-body">
        <div class="cc-shortcut-row"><span>下一条 / 上一条灵感</span><span><kbd class="cc-kbd">J</kbd> / <kbd class="cc-kbd">K</kbd></span></div>
        <div class="cc-shortcut-row"><span>切换当前条目已看状态</span><kbd class="cc-kbd">M</kbd></div>
        <div class="cc-shortcut-row"><span>聚焦搜索框</span><kbd class="cc-kbd">/</kbd></div>
        <div class="cc-shortcut-row"><span>展开 / 收起侧栏</span><kbd class="cc-kbd">S</kbd></div>
        <div class="cc-shortcut-row"><span>切换分栏 / 紧凑视图</span><kbd class="cc-kbd">V</kbd></div>
        <div class="cc-shortcut-row"><span>打开 / 隐藏陪伴书桌</span><kbd class="cc-kbd">D</kbd></div>
        <div class="cc-shortcut-row"><span>切换 4 套外观主题</span><span><kbd class="cc-kbd">1</kbd> <kbd class="cc-kbd">2</kbd> <kbd class="cc-kbd">3</kbd> <kbd class="cc-kbd">4</kbd></span></div>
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

  // 4. Keyboard Triage Engine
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
      // Close any open custom modal backdrop (Studio / Theme / Workstation Card)
      const openBackdrop = document.querySelector(".cc-modal-backdrop:not(.hidden), .ccb-card-modal:not(.hidden)");
      if (openBackdrop) {
        openBackdrop.classList.add("hidden");
        return;
      }
      if (document.activeElement && document.activeElement.id === "lib-search") {
        document.activeElement.blur();
      }
      updateCardFocus(-1);
      return;
    }

    // Do not intercept single-key shortcuts while any modal is open
    if ((dialog && dialog.open) || document.querySelector(".cc-modal-backdrop:not(.hidden), .ccb-card-modal:not(.hidden)")) {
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

    if (action === "toggle-view") {
      evt.preventDefault();
      applyViewMode(currentView === "split" ? "compact" : "split", true);
      return;
    }

    if (action === "toggle-desk") {
      evt.preventDefault();
      if (typeof window.__ccToggleDesk === "function") {
        window.__ccToggleDesk();
      }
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

  const i18n = globalThis.CCI18n;
  if (i18n) {
    const syncUxI18n = () => {
      const helpEl = document.getElementById("btn-shortcuts-help");
      if (helpEl) helpEl.textContent = i18n.t("shortcutsBtn");
      const splitBtn = document.querySelector('.cc-view-btn[data-view="split"]');
      const compactBtn = document.querySelector('.cc-view-btn[data-view="compact"]');
      if (splitBtn) splitBtn.textContent = i18n.t("viewSplit");
      if (compactBtn) compactBtn.textContent = i18n.t("viewCompact");
      const toggleLabel = document.getElementById("btn-toggle-sidebar-label");
      if (toggleLabel) toggleLabel.textContent = i18n.t("toggleExpand");
    };
    i18n.onChange(syncUxI18n);
    syncUxI18n();
  }

  applyTheme(currentTheme, false, false);
  applyViewMode(currentView, false);
  applySidebarState(sidebarCollapsed);
})();
