// CCbuddy 两列工作台：左侧扁平设置与导航栏，右侧双行置顶工具栏 + 左右等高对照阅读流
(function () {
  const main = document.getElementById("lib-main");
  if (!main) return;

  const page = document.createElement("div");
  page.className = "lib-page";

  const settingsSide = document.createElement("aside");
  settingsSide.className = "lib-settings-side";
  settingsSide.setAttribute("aria-label", "工作台侧栏");
  settingsSide.innerHTML = `
    <div class="ws-brand">
      <div class="ws-brand-main">
        <div class="ws-logo"><img src="icons/icon48.png" alt="CCbuddy"></div>
        <div style="min-width:0;">
          <div class="ws-brand-title">CCbuddy</div>
          <div class="ws-brand-sub">灵感收录 · 赛博老铁</div>
        </div>
      </div>
      <button type="button" id="btn-collapse-sidebar" class="ws-icon-btn" title="收起侧栏 (S)" aria-label="收起侧栏">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="m15 9-3 3 3 3"/></svg>
      </button>
    </div>

    <nav class="ws-nav" role="tablist" aria-label="主功能切换">
      <button type="button" class="ws-nav-item active" id="ws-nav-library" data-view="library" role="tab" aria-selected="true">
        <span class="ws-nav-item-left">
          <svg class="ws-nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
          <span class="ws-nav-label">灵感收录库</span>
        </span>
        <span id="ws-nav-lib-count" class="ws-nav-meta">0</span>
      </button>
      <button type="button" class="ws-nav-item" id="ws-nav-settings" data-view="settings" role="tab" aria-selected="false">
        <span class="ws-nav-item-left">
          <svg class="ws-nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          <span class="ws-nav-label">设置中心</span>
        </span>
      </button>
      <button type="button" class="ws-nav-item" id="ws-nav-desk">
        <span class="ws-nav-item-left">
          <svg class="ws-nav-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
          <span class="ws-nav-label">陪伴老铁</span>
        </span>
        <span class="ws-nav-meta">D</span>
      </button>
    </nav>

    <details class="ws-auth-disclosure" id="ws-auth-collapse">
      <summary>
        <span class="ws-auth-summary-left">
          <span class="ws-auth-caret" aria-hidden="true">▸</span>
          <span id="ws-auth-title">模型连接与授权</span>
        </span>
        <span class="ws-auth-status-text" id="ws-auth-badge">检查中</span>
      </summary>
      <div class="ws-auth-body" id="ws-auth-card">
        <div class="ws-side-hint" id="ws-auth-desc">登录 Grok 订阅或填入 API Key 后即可启用智能筛选与分析。</div>
        <div class="ws-auth-code hidden" id="ws-auth-code"></div>
        <div class="ws-auth-btns">
          <button type="button" class="ws-auth-btn primary" id="ws-btn-grok-login">登录 Grok</button>
        </div>
        <label class="ws-field">
          <span id="ws-lbl-provider">模型厂商（纯本地直连 / 中转）</span>
          <select id="ws-cfg-provider" class="ws-apikey-input">
            <option value="xai">xAI Grok（推荐）</option>
            <option value="gemini">Google Gemini</option>
            <option value="deepseek">DeepSeek</option>
            <option value="custom">自定义中转（OpenAI 兼容）</option>
          </select>
        </label>
        <label class="ws-field" id="ws-cfg-baseurl-wrap" style="display:none;">
          <span id="ws-lbl-baseurl">Base URL（中转地址）</span>
          <input id="ws-cfg-baseurl" class="ws-apikey-input" type="text" placeholder="如 https://openrouter.ai/api/v1">
        </label>
        <label class="ws-field">
          <span id="ws-lbl-model">模型名称（留空用默认）</span>
          <input id="ws-cfg-model" class="ws-apikey-input" type="text" placeholder="如 grok-4.3 / deepseek-chat">
        </label>
        <label class="ws-field">
          <span id="ws-lbl-key">API Key</span>
          <input id="ws-cfg-key" class="ws-apikey-input" type="password" placeholder="xai-... / AIza... / sk-...">
        </label>
        <button type="button" id="ws-btn-test-api" class="ws-auth-btn" style="display:none;">测试连通性</button>
        <div class="ws-apikey-status" id="ws-apikey-status">修改后自动保存</div>
      </div>
    </details>

    <div class="ws-side-card">
      <div class="ws-toggle-item">
        <label class="ws-toggle-row" for="ws-quick-collect">
          <span>灵感收录</span>
          <input type="checkbox" id="ws-quick-collect" class="ws-switch">
        </label>
        <div class="ws-toggle-desc">刷 X / 知乎时筛选高价值内容收进灵感库</div>
      </div>
      <div class="ws-toggle-item">
        <label class="ws-toggle-row" for="ws-quick-cc">
          <span>推文分析 (CC)</span>
          <input type="checkbox" id="ws-quick-cc" class="ws-switch">
        </label>
        <div class="ws-toggle-desc">在推文下方显示 CC 按钮，一键拆解或生成回复</div>
      </div>
      <div class="ws-toggle-item" hidden>
        <label class="ws-toggle-row" for="ws-quick-pet">
          <span>网页纯陪伴桌宠</span>
          <input type="checkbox" id="ws-quick-pet" class="ws-switch">
        </label>
        <div class="ws-toggle-desc">右下角轻量陪伴，无任何浏览行为监控</div>
      </div>
    </div>

    <div class="ws-side-footer">
      <div id="ws-theme-mount"></div>
      <label class="ws-toggle-row" for="ws-lang-select">
        <span id="ws-lang-label" style="font-size:12px;color:var(--ink-secondary);">界面语言</span>
        <select id="ws-lang-select" class="ws-apikey-input" style="width:auto;min-width:112px;padding:4px 8px;">
          <option value="auto">跟随浏览器</option>
          <option value="zh">简体中文</option>
          <option value="en">English</option>
        </select>
      </label>
    </div>
  `;

  const settingsView = document.createElement("section");
  settingsView.id = "cc-view-settings";
  settingsView.className = "cc-view-pane";
  settingsView.innerHTML = `
    <div class="cc-settings-main">
      <div class="cc-settings-head">
        <div class="cc-settings-head-left">
          <button type="button" class="cc-sidebar-open-btn" id="btn-open-sidebar-settings" aria-label="展开侧栏">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/></svg>
            <span>侧栏</span>
          </button>
          <h2>设置中心</h2>
        </div>
        <span>所有配置修改后自动保存生效</span>
      </div>
      <iframe class="lib-settings-frame" src="popup.html?embed=settings" scrolling="no" title="设置中心"></iframe>
    </div>
  `;

  const iframe = settingsView.querySelector(".lib-settings-frame");
  const syncIframeHeight = () => {
    try {
      const doc = iframe.contentDocument;
      if (!doc || !doc.body) return;
      const h = Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight);
      if (h > 100) iframe.style.height = `${h + 24}px`;
    } catch (_) {}
  };
  iframe.addEventListener("load", () => {
    syncIframeHeight();
    try {
      const doc = iframe.contentDocument;
      if (doc && doc.body && typeof ResizeObserver !== "undefined") {
        new ResizeObserver(syncIframeHeight).observe(doc.body);
      }
      if (doc) {
        doc.addEventListener("toggle", syncIframeHeight, true);
        doc.addEventListener("click", () => setTimeout(syncIframeHeight, 60), true);
      }
    } catch (_) {}
  });

  const col = document.createElement("div");
  col.className = "lib-col";

  const libraryView = document.createElement("section");
  libraryView.id = "cc-view-library";
  libraryView.className = "cc-view-pane active";

  const topSticky = document.createElement("div");
  topSticky.className = "lib-top-sticky";

  const headerEl = document.querySelector(".lib-header");
  const errEl = document.getElementById("lib-error-banner");
  const toolbarEl = document.querySelector(".lib-toolbar");
  const batchEl = document.querySelector(".lib-batch-bar");

  // Reorganize sticky top chrome into 2 clean, non-crowded rows:
  // Row 1 (Header): [Sidebar Open Btn + Brand] — [Unread/Read Tabs] — [Search + Density + Export + Shortcuts]
  // Row 2 (Subbar): [Lens Filters] — [Select All + Delete Selected + Primary Studio CTA]
  const subBar = document.createElement("div");
  subBar.className = "lib-subbar";

  if (headerEl && toolbarEl) {
    const brand = headerEl.querySelector(".lib-brand");
    const filters = headerEl.querySelector(".lib-filters");
    const lensFilters = toolbarEl.querySelector(".lib-lens-filters");
    const searchWrap = toolbarEl.querySelector(".lib-search-wrap");

    const headerLeft = document.createElement("div");
    headerLeft.className = "lib-header-left";
    const openSideBtn = document.createElement("button");
    openSideBtn.id = "btn-toggle-sidebar";
    openSideBtn.type = "button";
    openSideBtn.className = "cc-sidebar-open-btn";
    openSideBtn.setAttribute("aria-label", "展开侧栏");
    openSideBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/></svg><span id="btn-toggle-sidebar-label">侧栏</span>`;
    headerLeft.appendChild(openSideBtn);
    if (brand) headerLeft.appendChild(brand);

    const centerGroup = document.createElement("div");
    centerGroup.className = "lib-header-center";
    if (filters) centerGroup.appendChild(filters);

    const rightGroup = document.createElement("div");
    rightGroup.className = "cc-header-right";
    if (searchWrap) rightGroup.appendChild(searchWrap);

    const exportBtn = document.createElement("button");
    exportBtn.id = "btn-export-md";
    exportBtn.type = "button";
    exportBtn.className = "cc-export-md-btn";
    exportBtn.textContent = "导出 MD";
    exportBtn.title = "导出已选或当前筛选结果为 Markdown 文件";
    rightGroup.appendChild(exportBtn);

    headerEl.prepend(headerLeft);
    headerEl.appendChild(centerGroup);
    headerEl.appendChild(rightGroup);

    if (lensFilters) subBar.appendChild(lensFilters);
    if (batchEl) subBar.appendChild(batchEl);
  }

  const welcomeBanner = document.createElement("div");
  welcomeBanner.id = "cc-welcome-banner";
  welcomeBanner.className = "cc-welcome-banner hidden";
  welcomeBanner.innerHTML = `
    <div>
      <strong>欢迎来到 CCbuddy 赛博老铁</strong>：先在左侧「模型连接与授权」登录 Grok 或填入 API Key；开启「灵感收录」可在采风时自动沉淀高信噪比素材。
    </div>
    <button type="button" id="cc-welcome-close" class="lib-btn" style="flex-shrink:0;">知道了</button>
  `;

  main.before(page);
  if (headerEl) topSticky.appendChild(headerEl);
  topSticky.appendChild(subBar);
  topSticky.appendChild(welcomeBanner);
  if (errEl) topSticky.appendChild(errEl);
  if (toolbarEl) topSticky.appendChild(toolbarEl);
  libraryView.append(topSticky, main);
  col.append(libraryView, settingsView);
  page.append(settingsSide, col);

  // 侧边栏主视图切换（仅对带 data-view 的导航项生效，不再误伤陪伴书桌按钮）
  const switchView = (view) => {
    const isSettings = view === "settings";
    libraryView.classList.toggle("active", !isSettings);
    settingsView.classList.toggle("active", isSettings);
    settingsSide.querySelectorAll(".ws-nav-item[data-view]").forEach((btn) => {
      const act = btn.dataset.view === view;
      btn.classList.toggle("active", act);
      btn.setAttribute("aria-selected", act ? "true" : "false");
    });
    if (isSettings) setTimeout(syncIframeHeight, 40);
  };
  settingsSide.querySelectorAll(".ws-nav-item[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view || "library"));
  });

  // Hydrate unread count immediately on boot
  try {
    chrome.storage.local.get("ccLibrary", (d) => {
      const arr = Array.isArray(d && d.ccLibrary) ? d.ccLibrary : [];
      const badge = document.getElementById("ws-nav-lib-count");
      if (badge) badge.textContent = String(arr.filter((x) => x && x.status !== "read").length);
    });
  } catch (_) {}

  // 侧栏快捷开关双向同步
  const qCollect = settingsSide.querySelector("#ws-quick-collect");
  const qCC = settingsSide.querySelector("#ws-quick-cc");
  const qPet = settingsSide.querySelector("#ws-quick-pet");
  const syncQuickSwitches = async () => {
    try {
      const { ccGenOpts = {} } = await chrome.storage.local.get("ccGenOpts");
      if (qCollect) qCollect.checked = Boolean(ccGenOpts.auto_filter);
      if (qCC) qCC.checked = Boolean(ccGenOpts.show_buttons);
      if (qPet) qPet.checked = ccGenOpts.pet_enabled !== undefined ? Boolean(ccGenOpts.pet_enabled) : true;
    } catch (_) {}
  };
  syncQuickSwitches();
  if (qCollect) {
    qCollect.addEventListener("change", async () => {
      const { ccGenOpts = {} } = await chrome.storage.local.get("ccGenOpts");
      await chrome.storage.local.set({ ccGenOpts: { ...ccGenOpts, auto_filter: Boolean(qCollect.checked) } });
    });
  }
  if (qCC) {
    qCC.addEventListener("change", async () => {
      const { ccGenOpts = {} } = await chrome.storage.local.get("ccGenOpts");
      await chrome.storage.local.set({ ccGenOpts: { ...ccGenOpts, show_buttons: Boolean(qCC.checked) } });
    });
  }
  if (qPet) {
    qPet.addEventListener("change", async () => {
      const { ccGenOpts = {} } = await chrome.storage.local.get("ccGenOpts");
      await chrome.storage.local.set({ ccGenOpts: { ...ccGenOpts, pet_enabled: Boolean(qPet.checked) } });
    });
  }
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.ccGenOpts) syncQuickSwitches();
      if (area === "local" && (changes.ccByok || changes.ccGrokOAuth)) {
        syncAuthCard();
        loadSideApiKey();
      }
    });
  } catch (_) {}

  // 侧边栏 AI 授权状态与快捷配置
  const authDisclosure = settingsSide.querySelector("#ws-auth-collapse");
  const authBadge = settingsSide.querySelector("#ws-auth-badge");
  const authDesc = settingsSide.querySelector("#ws-auth-desc");
  const authCode = settingsSide.querySelector("#ws-auth-code");
  const btnGrokLogin = settingsSide.querySelector("#ws-btn-grok-login");
  const isWelcomeParam = new URLSearchParams(location.search).get("welcome") === "1";
  let welcomeDismissed = false;

  const syncAuthCard = async () => {
    try {
      const { ccByok, ccGrokOAuth } = await chrome.storage.local.get(["ccByok", "ccGrokOAuth"]);
      const hasOAuth = Boolean(ccGrokOAuth && ccGrokOAuth.accessToken);
      const hasKey = Boolean(ccByok && (ccByok.api_key || "").trim());
      const ok = hasOAuth || hasKey;
      const i18n = globalThis.CCI18n;
      const t = (k, v) => (i18n ? i18n.t(k, v) : k);

      if (authDisclosure) authDisclosure.classList.toggle("is-missing", !ok);
      if (authBadge) {
        authBadge.textContent = hasOAuth ? t("authGrokOk") : hasKey ? t("authKeyOk") : t("authMissing");
        authBadge.className = `ws-auth-status-text ${ok ? "ok" : "warn"}`;
      }
      if (authDesc) {
        authDesc.textContent = hasOAuth
          ? t("authDescGrok")
          : hasKey
          ? t("authDescKey", { provider: (ccByok && ccByok.provider) || "xai" })
          : t("authDescMissing");
      }
      if (btnGrokLogin) btnGrokLogin.textContent = hasOAuth ? t("btnGrokReauth") : t("btnGrokLogin");
      if (welcomeBanner && !welcomeDismissed) {
        welcomeBanner.classList.toggle("hidden", !isWelcomeParam && ok);
      }
    } catch (_) {}
  };
  syncAuthCard();

  const wsProvider = settingsSide.querySelector("#ws-cfg-provider");
  const wsBaseUrlWrap = settingsSide.querySelector("#ws-cfg-baseurl-wrap");
  const wsBaseUrl = settingsSide.querySelector("#ws-cfg-baseurl");
  const wsModel = settingsSide.querySelector("#ws-cfg-model");
  const wsKey = settingsSide.querySelector("#ws-cfg-key");
  const wsBtnTestApi = settingsSide.querySelector("#ws-btn-test-api");
  const wsKeyStatus = settingsSide.querySelector("#ws-apikey-status");
  let wsKeySaveTimer = null;

  const syncCustomUrlVisibility = () => {
    const isCustom = wsProvider && wsProvider.value === "custom";
    if (wsBaseUrlWrap) wsBaseUrlWrap.style.display = isCustom ? "flex" : "none";
    if (wsBtnTestApi) wsBtnTestApi.style.display = isCustom ? "inline-flex" : "none";
  };

  const loadSideApiKey = async () => {
    try {
      const { ccByok } = await chrome.storage.local.get("ccByok");
      const b = ccByok || { provider: "xai", model: "", api_key: "", base_url: "" };
      if (wsProvider && document.activeElement !== wsProvider) wsProvider.value = b.provider || "xai";
      if (wsBaseUrl && document.activeElement !== wsBaseUrl) wsBaseUrl.value = b.base_url || "";
      if (wsModel && document.activeElement !== wsModel) wsModel.value = b.model || "";
      if (wsKey && document.activeElement !== wsKey) wsKey.value = b.api_key || "";
      syncCustomUrlVisibility();
    } catch (_) {}
  };

  const saveSideApiKeyNow = async () => {
    if (wsKeySaveTimer) { clearTimeout(wsKeySaveTimer); wsKeySaveTimer = null; }
    syncCustomUrlVisibility();
    const next = {
      provider: (wsProvider && wsProvider.value) || "xai",
      base_url: ((wsBaseUrl && wsBaseUrl.value) || "").trim(),
      model: ((wsModel && wsModel.value) || "").trim(),
      api_key: ((wsKey && wsKey.value) || "").trim(),
    };
    await chrome.storage.local.set({ ccByok: next });
    if (wsKeyStatus) {
      wsKeyStatus.textContent = "已自动保存";
      setTimeout(() => { if (wsKeyStatus) wsKeyStatus.textContent = "修改后自动保存"; }, 1400);
    }
  };

  const scheduleSideApiKeySave = () => {
    if (wsKeySaveTimer) clearTimeout(wsKeySaveTimer);
    wsKeySaveTimer = setTimeout(saveSideApiKeyNow, 350);
  };

  if (wsProvider) wsProvider.addEventListener("change", saveSideApiKeyNow);
  if (wsBaseUrl) wsBaseUrl.addEventListener("input", scheduleSideApiKeySave);
  if (wsModel) {
    wsModel.addEventListener("input", scheduleSideApiKeySave);
    wsModel.addEventListener("change", saveSideApiKeyNow);
  }
  if (wsKey) {
    wsKey.addEventListener("input", scheduleSideApiKeySave);
    wsKey.addEventListener("change", saveSideApiKeyNow);
  }

  if (wsBtnTestApi) {
    wsBtnTestApi.addEventListener("click", async () => {
      await saveSideApiKeyNow();
      const rawUrl = ((wsBaseUrl && wsBaseUrl.value) || "").trim();
      const apiKey = ((wsKey && wsKey.value) || "").trim();
      const model = ((wsModel && wsModel.value) || "free-chat").trim();
      if (!rawUrl || !apiKey) {
        if (wsKeyStatus) wsKeyStatus.textContent = "请先填写 Base URL 和 API Key";
        return;
      }
      try {
        const u = new URL(rawUrl);
        if (chrome.permissions && chrome.permissions.request) {
          await chrome.permissions.request({ origins: [`${u.origin}/*`] }).catch(() => {});
        }
      } catch (_) {
        if (wsKeyStatus) wsKeyStatus.textContent = "Base URL 格式不正确";
        return;
      }
      wsBtnTestApi.disabled = true;
      if (wsKeyStatus) wsKeyStatus.textContent = "正在测试连通性…";
      chrome.runtime.sendMessage({ type: "CCAGENT_TEST_CUSTOM_API", base_url: rawUrl, api_key: apiKey, model }, (res) => {
        wsBtnTestApi.disabled = false;
        if (chrome.runtime.lastError) {
          if (wsKeyStatus) wsKeyStatus.textContent = "测试失败：" + chrome.runtime.lastError.message;
          return;
        }
        if (res && res.ok) {
          if (wsKeyStatus) wsKeyStatus.textContent = `连接成功（${res.model || model}）`;
        } else {
          if (wsKeyStatus) wsKeyStatus.textContent = (res && res.error) || "连接失败";
        }
      });
    });
  }
  loadSideApiKey();

  if (btnGrokLogin) {
    btnGrokLogin.addEventListener("click", () => {
      if (authCode) {
        authCode.textContent = "正在请求授权码…";
        authCode.classList.remove("hidden");
      }
      chrome.runtime.sendMessage({ type: "CCAGENT_GROK_OAUTH_START" }, (res) => {
        if (!authCode) return;
        if (chrome.runtime.lastError || !res || !res.ok) {
          authCode.textContent = (res && res.error) || (chrome.runtime.lastError && chrome.runtime.lastError.message) || "发起授权失败";
          return;
        }
        authCode.textContent = `授权短码：${res.user_code}（请在打开的官方页确认，后台将自动完成连接）`;
      });
    });
  }

  const welcomeClose = document.getElementById("cc-welcome-close");
  if (welcomeClose) {
    welcomeClose.addEventListener("click", () => {
      welcomeDismissed = true;
      welcomeBanner.classList.add("hidden");
    });
  }

  // 右上角导出为 Markdown
  const exportBtn = document.getElementById("btn-export-md");
  if (exportBtn) {
    exportBtn.addEventListener("click", async () => {
      try {
        const { ccLibrary = [] } = await chrome.storage.local.get("ccLibrary");
        const arr = Array.isArray(ccLibrary) ? ccLibrary : [];
        const visibleCards = Array.from(main.querySelectorAll(".lib-card"));
        const selectedCards = visibleCards.filter((c) => c.classList.contains("is-selected"));
        const targetCards = selectedCards.length ? selectedCards : visibleCards;
        const ids = targetCards.map((c) => c.dataset.id).filter(Boolean);
        const byId = new Map(arr.map((x) => [String(x.id), x]));
        const items = ids.map((id) => byId.get(id)).filter(Boolean);
        const i18n = globalThis.CCI18n;
        const t = (k, v) => (i18n ? i18n.t(k, v) : k);

        if (!items.length) {
          exportBtn.textContent = t("exportEmpty");
          setTimeout(() => { exportBtn.textContent = t("exportMd"); }, 1400);
          return;
        }
        const dateStr = new Date().toISOString().slice(0, 10);
        const lines = [`# CCbuddy · 灵感收录导出 (${dateStr})`, "", `共 ${items.length} 条`, ""];
        items.forEach((it, idx) => {
          const ts = it.firstSeenAt ? new Date(it.firstSeenAt).toLocaleString("zh-CN") : "";
          lines.push(`## ${idx + 1}. ${it.author || "未知作者"}`);
          if (it.url) lines.push(`- 原推文：${it.url}`);
          if (ts) lines.push(`- 收录时间：${ts}`);
          if (it.hits) lines.push(`- 命中视角：${it.hits}${it.reason ? `（${it.reason}）` : ""}`);
          lines.push("", "### 原文", (it.text || "").trim() || "（无正文）", "");
          if (it.analysis) {
            lines.push("### AI 分析", it.analysis.trim(), "");
          }
          if (it.deepAnalysis) {
            lines.push("### 联网深挖", it.deepAnalysis.trim(), "");
          }
          lines.push("---", "");
        });
        const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `CCbuddy-export-${dateStr}.md`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        exportBtn.textContent = t("exportDone", { n: items.length });
        setTimeout(() => { exportBtn.textContent = t("exportMd"); }, 1600);
      } catch (_) {}
    });
  }

  const syncTopHeight = () => {
    const h = Math.ceil(topSticky.getBoundingClientRect().height || 96);
    document.documentElement.style.setProperty("--cc-top-h", `${h}px`);
  };
  syncTopHeight();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(syncTopHeight).observe(topSticky);
  }

  const enhanceCard = (card) => {
    if (!card || card.dataset.splitReady === "1") return;
    card.dataset.splitReady = "1";

    const head = card.querySelector(".lib-card-head");
    const snippet = card.querySelector(".lib-snippet");
    const actions = card.querySelector(".lib-actions");
    const detail = card.querySelector(".lib-detail");
    const fastBox = card.querySelector(".lib-analysis-fast");
    const deepBox = card.querySelector(".lib-analysis-deep");

    const split = document.createElement("div");
    split.className = "lib-card-split";

    const left = document.createElement("div");
    left.className = "lib-card-left";
    if (head) left.appendChild(head);
    if (snippet) left.appendChild(snippet);
    if (actions) left.appendChild(actions);

    const right = document.createElement("div");
    right.className = "lib-card-right";
    const rightInner = document.createElement("div");
    rightInner.className = "lib-card-right-inner";
    if (fastBox) rightInner.appendChild(fastBox);
    if (deepBox) rightInner.appendChild(deepBox);

    const placeholder = document.createElement("div");
    placeholder.className = "lib-analysis-placeholder";
    placeholder.innerHTML = `<span>尚未生成 AI 解读</span><span>点击左侧「详细分析」或「深挖核实」即时展开</span>`;
    rightInner.appendChild(placeholder);
    right.appendChild(rightInner);

    const syncPlaceholder = () => {
      const fastVisible = fastBox && !fastBox.classList.contains("hidden");
      const deepVisible = deepBox && !deepBox.classList.contains("hidden");
      placeholder.classList.toggle("hidden", Boolean(fastVisible || deepVisible));
    };
    syncPlaceholder();
    if (fastBox) new MutationObserver(syncPlaceholder).observe(fastBox, { attributes: true, attributeFilter: ["class"] });
    if (deepBox) new MutationObserver(syncPlaceholder).observe(deepBox, { attributes: true, attributeFilter: ["class"] });

    if (detail) detail.remove();
    split.append(left, right);
    card.appendChild(split);
  };

  // AI 分析列滚到尽头后，继续滚轮会带动外层页面滚动（不再被内层列“吸住”）
  const findScrollableAncestor = (el) => {
    let cur = el.parentElement;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const oy = getComputedStyle(cur).overflowY;
      if ((oy === "auto" || oy === "scroll") && cur.scrollHeight > cur.clientHeight + 1) return cur;
      cur = cur.parentElement;
    }
    return document.scrollingElement || document.documentElement;
  };
  const innerScrollState = new WeakMap();
  main.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const inner = e.target && e.target.closest ? e.target.closest(".lib-card-right-inner") : null;
      if (!inner) return;
      const now = Date.now();
      const canScroll = inner.scrollHeight > inner.clientHeight + 1;
      if (!canScroll) {
        // 内容不足以滚动：直接交给外层
        const outer = findScrollableAncestor(inner);
        outer.scrollBy({ top: e.deltaY, behavior: "auto" });
        e.preventDefault();
        return;
      }
      const atTop = inner.scrollTop <= 1;
      const atBottom = inner.scrollTop + inner.clientHeight >= inner.scrollHeight - 2;
      const goingDown = e.deltaY > 0;
      const hitEdge = (goingDown && atBottom) || (!goingDown && atTop);
      const st = innerScrollState.get(inner) || { lastMove: 0 };
      if (!hitEdge) {
        // 未滚到底/顶时，强制只滚内部列，绝不让外层大框提前跟着滚
        inner.scrollTop += e.deltaY;
        st.lastMove = now;
        innerScrollState.set(inner, st);
        e.preventDefault();
        return;
      }
      // 刚滚到尽头的连续滚动先停一小会儿，避免误带动页面
      if (now - st.lastMove < 160) {
        st.lastMove = now;
        innerScrollState.set(inner, st);
        e.preventDefault();
        return;
      }
      const outer = findScrollableAncestor(inner);
      outer.scrollBy({ top: e.deltaY, behavior: "auto" });
      e.preventDefault();
    },
    { passive: false }
  );

  let blockedSet = new Set();
  const refreshBlockedSet = async () => {
    try {
      const { ccBlockAccounts = [] } = await chrome.storage.local.get("ccBlockAccounts");
      blockedSet = new Set((Array.isArray(ccBlockAccounts) ? ccBlockAccounts : []).map((s) => String(s).toLowerCase()));
    } catch (_) {}
  };

  const syncBlockButtons = () => {
    main.querySelectorAll(".act-block").forEach((btn) => {
      const handle = (btn.dataset.handle || "").toLowerCase();
      const isBlocked = Boolean(handle && blockedSet.has("@" + handle));
      btn.classList.toggle("is-blocked", isBlocked);
      const wantText = isBlocked ? "解除拉黑" : "拉黑作者";
      if (btn.textContent !== wantText) btn.textContent = wantText;
      if (btn.disabled) btn.disabled = false;
    });
  };

  const highlightSearchTerms = () => {
    const input = document.getElementById("lib-search");
    const raw = (input ? input.value : "").trim();
    if (!raw) return;
    const tokens = raw
      .split(/\s+/)
      .filter(Boolean)
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!tokens.length) return;
    const re = new RegExp(`(${tokens.join("|")})`, "gi");
    const targets = main.querySelectorAll(".lib-author, .lib-reason, .lib-snippet, .lib-analysis-fast, .lib-analysis-deep");
    targets.forEach((root) => {
      if (!root || root.dataset.ccHighlighted === raw) return;
      root.dataset.ccHighlighted = raw;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      const textNodes = [];
      let n;
      while ((n = walker.nextNode())) {
        if (!n.nodeValue || !re.test(n.nodeValue)) continue;
        re.lastIndex = 0;
        if (n.parentElement && n.parentElement.closest("button, mark.cc-search-mark, script, style")) continue;
        textNodes.push(n);
      }
      textNodes.forEach((node) => {
        const parts = node.nodeValue.split(re);
        if (parts.length <= 1) return;
        const frag = document.createDocumentFragment();
        parts.forEach((part, idx) => {
          if (!part) return;
          if (idx % 2 === 1) {
            const m = document.createElement("mark");
            m.className = "cc-search-mark";
            m.textContent = part;
            frag.appendChild(m);
          } else {
            frag.appendChild(document.createTextNode(part));
          }
        });
        node.parentNode.replaceChild(frag, node);
      });
    });
  };

  let applying = false;
  const applyAll = () => {
    if (applying) return;
    applying = true;
    try {
      main.querySelectorAll(".lib-card").forEach(enhanceCard);
      syncBlockButtons();
      highlightSearchTerms();
    } finally {
      applying = false;
    }
  };

  main.addEventListener("click", async (e) => {
    const block = e.target.closest(".act-block");
    if (!block) return;
    const handle = block.dataset.handle;
    if (!handle) return;
    const key = "@" + handle;
    const { ccBlockAccounts = [] } = await chrome.storage.local.get("ccBlockAccounts");
    const list = Array.isArray(ccBlockAccounts) ? ccBlockAccounts : [];
    const exists = list.some((x) => String(x).toLowerCase() === key.toLowerCase());
    const next = exists
      ? list.filter((x) => String(x).toLowerCase() !== key.toLowerCase())
      : [...list, key];
    await chrome.storage.local.set({ ccBlockAccounts: next });
    blockedSet = new Set(next.map((s) => String(s).toLowerCase()));
    syncBlockButtons();
  }, true);

  // 中英双语切换与实时翻译（使用显式 ID，彻底修复标签错位 Bug）
  const i18n = globalThis.CCI18n;
  const langSelect = settingsSide.querySelector("#ws-lang-select");
  const applyWorkbenchI18n = () => {
    if (!i18n) return;
    const t = i18n.t;
    const setTxt = (sel, key, root = document) => {
      const el = root.querySelector(sel);
      if (el) el.textContent = t(key);
    };
    setTxt(".ws-brand-title", "brandTitle", settingsSide);
    setTxt(".ws-brand-sub", "brandSub", settingsSide);
    setTxt('.ws-nav-item[data-view="library"] .ws-nav-label', "navLibrary", settingsSide);
    setTxt('.ws-nav-item[data-view="settings"] .ws-nav-label', "navSettings", settingsSide);
    setTxt("#ws-nav-desk .ws-nav-label", "navDesk", settingsSide);
    setTxt("#ws-auth-title", "authTitle", settingsSide);
    setTxt("#ws-lbl-provider", "providerLabel", settingsSide);
    setTxt("#ws-lbl-baseurl", "baseUrlLabel", settingsSide);
    setTxt("#ws-lbl-model", "modelLabel", settingsSide);
    setTxt("#ws-lbl-key", "apiKeyLabel", settingsSide);
    setTxt("#ws-apikey-status", "autoSavedHint", settingsSide);
    setTxt("#ws-lang-label", "langLabel", settingsSide);
    if (langSelect) {
      langSelect.value = i18n.getPref();
      if (langSelect.options[0]) langSelect.options[0].textContent = t("langAuto");
    }
    setTxt('label[for="ws-quick-collect"] span', "swCollect", settingsSide);
    setTxt('label[for="ws-quick-cc"] span', "swCC", settingsSide);
    setTxt('label[for="ws-quick-pet"] span', "swPet", settingsSide);
    const descs = settingsSide.querySelectorAll(".ws-toggle-desc");
    if (descs[0]) descs[0].textContent = t("swCollectDesc");
    if (descs[1]) descs[1].textContent = t("swCCDesc");
    if (descs[2]) descs[2].textContent = t("swPetDesc");

    setTxt(".cc-settings-head h2", "settingsHead", settingsView);
    setTxt(".cc-settings-head > span", "settingsSub", settingsView);
    setTxt("#btn-export-md", "exportMd");
    setTxt(".lib-brand h1", "navLibrary");
    const searchEl = document.getElementById("lib-search");
    if (searchEl) searchEl.placeholder = t("searchPlaceholder");
    setTxt(".lib-select-all-label span", "selectAll");
    setTxt("#btn-batch-all", "batchAll");
    setTxt("#btn-batch-new", "batchNew");
    const wbDiv = welcomeBanner.querySelector("div");
    if (wbDiv) wbDiv.innerHTML = t("welcomeHtml");
    setTxt("#cc-welcome-close", "welcomeClose", welcomeBanner);
    syncAuthCard();
  };

  if (langSelect && i18n) {
    langSelect.value = i18n.getPref();
    langSelect.addEventListener("change", () => i18n.setLang(langSelect.value));
    i18n.onChange(applyWorkbenchI18n);
    applyWorkbenchI18n();
  }

  refreshBlockedSet().then(syncBlockButtons);
  new MutationObserver(applyAll).observe(main, { childList: true });
  applyAll();
})();
