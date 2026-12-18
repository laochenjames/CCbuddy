// 收录页两列工作台：最左列设置直铺到底，右列顶部标签/搜索置顶，下方每条推文左右等高对照（右列超出自动滚动）
(function () {
  const main = document.getElementById("lib-main");
  if (!main) return;

  const style = document.createElement("style");
  style.textContent = `
    body { margin: 0; padding: 0; background: #faf7f2; }
    .lib-page {
      display: grid !important;
      grid-template-columns: 236px minmax(0, 1fr) !important;
      min-height: 100vh;
      align-items: start;
    }
    body.sidebar-collapsed .lib-page {
      grid-template-columns: minmax(0, 1fr) !important;
    }
    body.sidebar-collapsed .lib-settings-side {
      display: none !important;
    }
    .lib-settings-side {
      position: sticky;
      top: 0;
      height: 100vh;
      overflow-y: auto;
      overscroll-behavior: contain;
      border-right: 1px solid rgba(154, 52, 18, 0.16);
      background: var(--cc-surface, #f5f0e8);
      padding: 48px 12px 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      align-self: start;
    }
    .ws-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 2px 4px 10px;
      border-bottom: 1px solid rgba(120, 113, 108, 0.16);
    }
    .ws-logo {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(194, 65, 12, 0.12);
      flex: none;
      overflow: hidden;
      padding: 3px;
    }
    .ws-logo img { width: 100%; height: 100%; object-fit: contain; border-radius: 7px; }
    .ws-brand-title { font-size: 15px; font-weight: 700; line-height: 1.25; }
    .ws-brand-sub { font-size: 11px; color: #78716c; }
    .ws-nav { display: flex; flex-direction: column; gap: 6px; }
    .ws-nav-item {
      display: flex;
      align-items: center;
      gap: 9px;
      width: 100%;
      padding: 9px 12px;
      border-radius: 10px;
      border: 1px solid transparent;
      background: transparent;
      color: inherit;
      font-size: 13.5px;
      font-weight: 600;
      text-align: left;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s, color 0.15s;
    }
    .ws-nav-item:hover { background: rgba(120, 113, 108, 0.08); }
    .ws-nav-item.active {
      background: rgba(194, 65, 12, 0.12);
      border-color: rgba(194, 65, 12, 0.35);
      color: #c2410c;
    }
    .ws-nav-ico { font-size: 15px; }
    .ws-side-card {
      background: rgba(255, 255, 255, 0.55);
      border: 1px solid rgba(120, 113, 108, 0.18);
      border-radius: 12px;
      padding: 11px 12px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    [data-theme="dark"] .ws-side-card {
      background: rgba(255, 255, 255, 0.04);
    }
    .ws-toggle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      font-size: 12.5px;
      font-weight: 600;
    }
    .ws-switch {
      appearance: none;
      -webkit-appearance: none;
      width: 36px;
      height: 20px;
      border-radius: 999px;
      background: rgba(120, 113, 108, 0.32);
      position: relative;
      cursor: pointer;
      transition: background 0.18s;
      flex: none;
      margin: 0;
    }
    .ws-switch::after {
      content: "";
      position: absolute;
      top: 2px;
      left: 2px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
      transition: transform 0.18s;
    }
    .ws-switch:checked { background: #16a34a; }
    .ws-switch:checked::after { transform: translateX(16px); }
    .ws-side-hint { font-size: 11px; color: #78716c; line-height: 1.45; }
    .ws-toggle-desc { font-size: 11px; color: #78716c; line-height: 1.4; margin: -5px 0 2px; }
    .ws-auth-card {
      background: rgba(255, 255, 255, 0.72);
      border: 1px solid rgba(194, 65, 12, 0.25);
      border-radius: 12px;
      padding: 11px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .ws-auth-card.is-missing {
      border-color: rgba(220, 38, 38, 0.45);
      background: rgba(254, 242, 242, 0.85);
    }
    [data-theme="dark"] .ws-auth-card { background: rgba(255, 255, 255, 0.05); }
    [data-theme="dark"] .ws-auth-card.is-missing { background: rgba(127, 29, 29, 0.25); }
    .ws-auth-head { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; font-weight: 700; }
    .ws-auth-badge { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: rgba(120, 113, 108, 0.16); color: #57534e; font-weight: 600; }
    .ws-auth-badge.ok { background: rgba(22, 163, 74, 0.16); color: #15803d; }
    .ws-auth-badge.warn { background: rgba(220, 38, 38, 0.16); color: #dc2626; }
    .ws-auth-btns { display: flex; gap: 6px; flex-wrap: wrap; }
    .ws-auth-btn {
      flex: 1;
      padding: 5px 8px;
      border-radius: 8px;
      border: 1px solid rgba(120, 113, 108, 0.28);
      background: #fff;
      color: #1f1b16;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .ws-auth-btn.primary { background: #c2410c; border-color: #c2410c; color: #fff; }
    .ws-auth-code { font-size: 11px; color: #9a3412; background: rgba(194, 65, 12, 0.1); padding: 6px 8px; border-radius: 6px; word-break: break-all; }
    .ws-apikey-box {
      background: rgba(255, 255, 255, 0.65);
      border: 1px solid rgba(120, 113, 108, 0.2);
      border-radius: 12px;
      overflow: hidden;
    }
    [data-theme="dark"] .ws-apikey-box { background: rgba(255, 255, 255, 0.04); }
    .ws-apikey-box > summary {
      list-style: none;
      cursor: pointer;
      user-select: none;
      padding: 9px 12px;
      font-size: 12.5px;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .ws-apikey-box > summary::-webkit-details-marker { display: none; }
    .ws-apikey-body {
      padding: 8px 12px 12px;
      border-top: 1px solid rgba(120, 113, 108, 0.14);
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .ws-apikey-body label { display: flex; flex-direction: column; gap: 3px; font-size: 11.5px; color: #57534e; }
    [data-theme="dark"] .ws-apikey-body label { color: #a8a29e; }
    .ws-apikey-input {
      width: 100%;
      box-sizing: border-box;
      padding: 5px 8px;
      border-radius: 7px;
      border: 1px solid rgba(120, 113, 108, 0.28);
      background: #fff;
      color: #1f1b16;
      font-size: 12px;
    }
    [data-theme="dark"] .ws-apikey-input { background: rgba(0, 0, 0, 0.25); color: #f5f5f4; border-color: rgba(255, 255, 255, 0.16); }
    .ws-apikey-status { font-size: 11px; color: #16a34a; min-height: 14px; }
    .cc-welcome-banner {
      margin: 8px 20px 0;
      padding: 10px 14px;
      border-radius: 10px;
      border: 1px solid rgba(194, 65, 12, 0.35);
      background: rgba(255, 247, 237, 0.95);
      color: #7c2d12;
      font-size: 12.5px;
      line-height: 1.55;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    [data-theme="dark"] .cc-welcome-banner { background: rgba(154, 52, 18, 0.22); color: #fed7aa; }
    .cc-welcome-banner.hidden { display: none !important; }
    .cc-header-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .cc-export-md-btn {
      padding: 6px 11px;
      border-radius: 999px;
      border: 1px solid rgba(120, 113, 108, 0.3);
      background: rgba(255, 255, 255, 0.85);
      color: #1f1b16;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .cc-export-md-btn:hover { border-color: #c2410c; color: #c2410c; }
    .cc-view-pane { display: none; }
    .cc-view-pane.active { display: block; }
    .cc-settings-main {
      max-width: 920px;
      margin: 0 auto;
      padding: 20px 24px 48px;
    }
    .cc-settings-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 12px;
      padding-bottom: 10px;
      border-bottom: 1px solid rgba(120, 113, 108, 0.18);
    }
    .cc-settings-head h2 { margin: 0; font-size: 20px; }
    .cc-settings-head span { font-size: 12px; color: #78716c; }
    .lib-settings-frame {
      width: 100%;
      min-height: 520px;
      border: 0;
      background: transparent;
      display: block;
      overflow: hidden;
      flex-shrink: 0;
    }
    #btn-toggle-sidebar.cc-sidebar-toggle-prominent {
      position: fixed !important;
      top: 10px !important;
      left: 12px !important;
      z-index: 999 !important;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 6px 12px !important;
      font-size: 12.5px !important;
      font-weight: 700 !important;
      border-radius: 999px !important;
      border: 1.5px solid #c2410c !important;
      background: rgba(250, 247, 242, 0.94) !important;
      backdrop-filter: blur(6px);
      color: #9a3412 !important;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      flex-shrink: 0;
    }
    body.sidebar-collapsed .lib-top-sticky .lib-header {
      padding-left: 118px !important;
    }
    body.sidebar-collapsed .cc-settings-main {
      padding-top: 52px;
    }
    .cc-sidebar-toggle-prominent:hover {
      background: #c2410c !important;
      color: #fff !important;
    }
    .cc-ux-in-sidebar {
      display: block !important;
      flex-shrink: 0 !important;
      margin: 10px 12px 0 !important;
      padding: 0 !important;
      border: 1px solid rgba(154, 52, 18, 0.18) !important;
      border-radius: 10px !important;
      background: rgba(255, 255, 255, 0.65) !important;
      overflow: hidden;
    }
    .cc-ux-summary {
      list-style: none;
      cursor: pointer;
      user-select: none;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 9px 12px;
      font-size: 12.5px;
      color: #1f1b16;
    }
    .cc-ux-summary::-webkit-details-marker { display: none; }
    .cc-ux-caret {
      display: inline-block;
      transition: transform 0.15s ease;
      color: #78716c;
    }
    .cc-ux-in-sidebar[open] .cc-ux-caret {
      transform: rotate(90deg);
      color: #c2410c;
    }
    .cc-ux-body {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 8px 12px 12px;
      border-top: 1px solid rgba(154, 52, 18, 0.12);
    }
    .cc-ux-in-sidebar .cc-ux-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .cc-ux-in-sidebar .cc-theme-switcher {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .lib-head-actions {
      display: none !important;
    }
    .lib-top-sticky .lib-header {
      position: static;
      background: transparent;
      backdrop-filter: none;
      border-bottom: 1px solid rgba(120, 113, 108, 0.12);
      padding: 8px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
    }
    .lib-header-center {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 10px;
      flex: 1 1 auto;
    }
    .lib-top-sticky .lib-header .lib-lens-filters {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .lib-top-sticky .lib-header .lib-search-wrap {
      flex: 0 1 240px;
      min-width: 170px;
      max-width: 260px;
    }
    .lib-top-sticky .lib-toolbar {
      display: none !important;
    }
    .lib-top-sticky .lib-batch-bar {
      max-width: none !important;
      margin: 8px 20px 0 !important;
      padding: 0 !important;
    }
    .lib-card-left .lib-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-top: auto;
      padding-top: 6px;
    }
    .lib-card-left .lib-actions .act-remove {
      margin-left: auto;
    }
    .lib-card-left .lib-actions .act-block.is-blocked {
      background: rgba(220, 38, 38, 0.1);
      border-color: #dc2626;
      color: #dc2626;
      font-weight: 600;
    }
    .cc-search-mark {
      background: #fef08a;
      color: #7c2d12;
      padding: 0 2px;
      border-radius: 3px;
      font-weight: 600;
    }
    [data-theme="dark"] .cc-search-mark {
      background: rgba(250, 204, 21, 0.28);
      color: #fde047;
    }
    .lib-col {
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .lib-top-sticky {
      position: sticky;
      top: 0;
      z-index: 15;
      background: rgba(250, 247, 242, 0.96);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid rgba(154, 52, 18, 0.16);
      padding-bottom: 10px;
    }
    .lib-top-sticky .lib-header {
      position: static;
      background: transparent;
      backdrop-filter: none;
      border-bottom: 1px solid rgba(120, 113, 108, 0.12);
      padding: 10px 20px;
    }
    .lib-top-sticky .lib-toolbar,
    .lib-top-sticky .lib-batch-bar {
      max-width: none;
      margin: 8px 20px 0;
      padding: 0;
    }
    #lib-main {
      max-width: none !important;
      margin: 0 !important;
      padding: 14px 20px 40px !important;
    }
    #lib-main .lib-card {
      padding: 14px 16px;
      margin-bottom: 12px;
      border-radius: 12px;
      border: 1px solid rgba(120, 113, 108, 0.22);
      background: #fff;
      cursor: default;
    }
    .lib-card-split {
      display: grid;
      grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.35fr);
      gap: 16px;
      align-items: stretch;
    }
    .lib-card-left {
      min-width: 0;
      min-height: 150px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .lib-card-left .lib-actions {
      margin-top: auto;
      padding-top: 4px;
    }
    .lib-card-right {
      position: relative;
      min-width: 0;
      min-height: 150px;
      border-left: 1px solid rgba(120, 113, 108, 0.16);
    }
    .lib-card-right-inner {
      position: absolute;
      inset: 0 0 0 16px;
      overflow-y: auto;
      overscroll-behavior: contain;
      padding-right: 4px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .lib-card-right-inner .lib-analysis {
      margin: 0 !important;
    }
    .lib-analysis-placeholder {
      font-size: 12.5px;
      color: #a8a29e;
      padding: 16px 12px;
      border-radius: 8px;
      border: 1px dashed rgba(120, 113, 108, 0.25);
      background: #faf7f2;
      text-align: center;
      margin: auto 0;
    }
    .lib-full { display: none; }
    @media (max-width: 1080px) {
      .lib-card-split { grid-template-columns: 1fr; }
      .lib-card-right { border-left: 0; border-top: 1px solid rgba(120, 113, 108, 0.16); min-height: 0; padding-top: 10px; }
      .lib-card-right-inner { position: static; max-height: 360px; padding-right: 0; }
    }
    @media (max-width: 820px) {
      .lib-page { grid-template-columns: 1fr; }
      .lib-settings-side { min-height: auto; border-right: 0; border-bottom: 1px solid rgba(154, 52, 18, 0.16); }
    }
  `;
  document.head.appendChild(style);

  const page = document.createElement("div");
  page.className = "lib-page";

  const settingsSide = document.createElement("aside");
  settingsSide.className = "lib-settings-side";
  settingsSide.innerHTML = `
    <div class="ws-brand">
      <div class="ws-logo"><img src="icons/icon48.png" alt="CC"></div>
      <div>
        <div class="ws-brand-title">CCbuddy 赛博老铁</div>
        <div class="ws-brand-sub">灵感收录 · 陪伴书桌</div>
      </div>
    </div>
    <nav class="ws-nav" role="tablist" aria-label="主功能切换">
      <button type="button" class="ws-nav-item active" data-view="library" role="tab" aria-selected="true">
        <span class="ws-nav-ico">📚</span>
        <span>干货收录库</span>
      </button>
      <button type="button" class="ws-nav-item" data-view="settings" role="tab" aria-selected="false">
        <span class="ws-nav-ico">⚙️</span>
        <span>设置中心</span>
      </button>
      <button type="button" class="ws-nav-item" id="ws-nav-desk">
        <span class="ws-nav-ico">🐾</span>
        <span>陪伴书桌 · 番茄钟</span>
      </button>
    </nav>
    <details class="ws-apikey-box" id="ws-auth-collapse">
      <summary style="justify-content:space-between;">
        <span style="display:inline-flex;align-items:center;gap:6px;"><span>▸</span><span>🔑 模型授权与 API Key</span></span>
        <span class="ws-auth-badge" id="ws-auth-badge">检查中</span>
      </summary>
      <div class="ws-apikey-body" style="padding-top:8px;">
        <div class="ws-auth-card" id="ws-auth-card" style="margin:0;padding:8px;">
          <div class="ws-side-hint" id="ws-auth-desc">连接 Grok 订阅或配置 API Key 后即可自动筛选与分析。</div>
          <div class="ws-auth-code hidden" id="ws-auth-code"></div>
          <div class="ws-auth-btns">
            <button type="button" class="ws-auth-btn primary" id="ws-btn-grok-login">⚡ 登录 Grok</button>
            <button type="button" class="ws-auth-btn" id="ws-btn-open-auth">⚙️ 配置 Key</button>
          </div>
        </div>
        <details class="ws-apikey-box" id="ws-apikey-box" open style="margin-top:6px;">
          <summary><span>▸</span><span>🔧 API Key 与中转配置</span></summary>
          <div class="ws-apikey-body">
            <label>
              <span>模型厂商（纯本地直连 / 中转）</span>
              <select id="ws-cfg-provider" class="ws-apikey-input">
                <option value="xai">xAI Grok（推荐）</option>
                <option value="gemini">Google Gemini</option>
                <option value="deepseek">DeepSeek</option>
                <option value="custom">自定义中转（OpenAI 兼容）</option>
              </select>
            </label>
            <label id="ws-cfg-baseurl-wrap" style="display:none;">
              <span>Base URL（中转地址）</span>
              <input id="ws-cfg-baseurl" class="ws-apikey-input" type="text" placeholder="如 https://openrouter.ai/api/v1">
            </label>
            <label>
              <span>模型名称（留空用默认）</span>
              <input id="ws-cfg-model" class="ws-apikey-input" type="text" placeholder="如 grok-4.3 / deepseek-chat / free-chat">
            </label>
            <label>
              <span>API Key</span>
              <input id="ws-cfg-key" class="ws-apikey-input" type="password" placeholder="xai-... / AIza... / sk-...">
            </label>
            <button type="button" id="ws-btn-test-api" class="ws-auth-btn" style="display:none;margin-top:2px;">🧪 测试连通性</button>
            <div class="ws-apikey-status" id="ws-apikey-status">修改后自动保存</div>
          </div>
        </details>
      </div>
    </details>
    <div class="ws-side-card">
      <label class="ws-toggle-row" for="ws-quick-collect">
        <span>📚 干货收录</span>
        <input type="checkbox" id="ws-quick-collect" class="ws-switch">
      </label>
      <div class="ws-toggle-desc">刷推特/知乎时筛选高价值内容并收入右侧库</div>
      <label class="ws-toggle-row" for="ws-quick-cc">
        <span>🐦 推文分析 (CC)</span>
        <input type="checkbox" id="ws-quick-cc" class="ws-switch">
      </label>
      <div class="ws-toggle-desc">在每条推文下方显示 CC 按钮，随时一键分析或生成互动回复</div>
      <label class="ws-toggle-row" for="ws-quick-pet">
        <span>🐾 显示网页小人</span>
        <input type="checkbox" id="ws-quick-pet" class="ws-switch">
      </label>
      <div class="ws-toggle-desc">在网页右下角显示纯陪伴小人（无行为监控，点击喝水互动）</div>
    </div>
    <div class="ws-side-card" style="margin-top:auto;">
      <label class="ws-toggle-row" for="ws-lang-select">
        <span id="ws-lang-label">🌐 语言</span>
        <select id="ws-lang-select" class="ws-apikey-input" style="width:auto;min-width:112px;">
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
        <h2>⚙️ 设置中心</h2>
        <span>修改后自动保存生效</span>
      </div>
      <iframe class="lib-settings-frame" src="popup.html?embed=settings" scrolling="no" title="设置"></iframe>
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

  // 将品牌、状态筛选、视角选择居中归组，搜索栏靠右
  if (headerEl && toolbarEl) {
    const brand = headerEl.querySelector(".lib-brand");
    const filters = headerEl.querySelector(".lib-filters");
    const lensFilters = toolbarEl.querySelector(".lib-lens-filters");
    const searchWrap = toolbarEl.querySelector(".lib-search-wrap");
    const centerGroup = document.createElement("div");
    centerGroup.className = "lib-header-center";
    if (brand) centerGroup.appendChild(brand);
    if (filters) centerGroup.appendChild(filters);
    if (lensFilters) centerGroup.appendChild(lensFilters);
    headerEl.appendChild(centerGroup);
    if (searchWrap) {
      const rightGroup = document.createElement("div");
      rightGroup.className = "cc-header-right";
      rightGroup.appendChild(searchWrap);
      const exportBtn = document.createElement("button");
      exportBtn.id = "btn-export-md";
      exportBtn.type = "button";
      exportBtn.className = "cc-export-md-btn";
      exportBtn.textContent = "📥 导出 MD";
      exportBtn.title = "导出已选或当前筛选结果为 Markdown 文件";
      rightGroup.appendChild(exportBtn);
      headerEl.appendChild(rightGroup);
    }
  }

  const welcomeBanner = document.createElement("div");
  welcomeBanner.id = "cc-welcome-banner";
  welcomeBanner.className = "cc-welcome-banner hidden";
  welcomeBanner.innerHTML = `
    <div>
      <strong>👋 欢迎使用什么值得看（CCagentX）！</strong>
      请先在左侧 <b>🔑 AI 模型授权</b> 点击「登录 Grok」或「配置 Key」完成授权。
      开启 <b>📚 干货收录</b> 可在刷推时自动筛选干货入库；开启 <b>🐦 推文分析 (CC)</b> 可在推文下点击 CC 按钮即时分析与生成回复。
    </div>
    <button type="button" id="cc-welcome-close" class="lib-btn" style="flex-shrink:0;">知道了</button>
  `;

  main.before(page);
  if (headerEl) topSticky.appendChild(headerEl);
  topSticky.appendChild(welcomeBanner);
  if (errEl) topSticky.appendChild(errEl);
  if (toolbarEl) topSticky.appendChild(toolbarEl);
  if (batchEl) topSticky.appendChild(batchEl);
  libraryView.append(topSticky, main);
  col.append(libraryView, settingsView);
  page.append(settingsSide, col);

  // 侧边栏主视图切换（收录库 <-> 设置中心）
  const switchView = (view) => {
    const isSettings = view === "settings";
    libraryView.classList.toggle("active", !isSettings);
    settingsView.classList.toggle("active", isSettings);
    settingsSide.querySelectorAll(".ws-nav-item").forEach((btn) => {
      const act = btn.dataset.view === view;
      btn.classList.toggle("active", act);
      btn.setAttribute("aria-selected", act ? "true" : "false");
    });
    if (isSettings) setTimeout(syncIframeHeight, 40);
  };
  settingsSide.querySelectorAll(".ws-nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view || "library"));
  });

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

  // 侧边栏 AI 授权状态与快捷登录
  const authCard = settingsSide.querySelector("#ws-auth-card");
  const authBadge = settingsSide.querySelector("#ws-auth-badge");
  const authDesc = settingsSide.querySelector("#ws-auth-desc");
  const authCode = settingsSide.querySelector("#ws-auth-code");
  const btnGrokLogin = settingsSide.querySelector("#ws-btn-grok-login");
  const btnOpenAuth = settingsSide.querySelector("#ws-btn-open-auth");
  const isWelcomeParam = new URLSearchParams(location.search).get("welcome") === "1";
  let welcomeDismissed = false;

  const syncAuthCard = async () => {
    try {
      const { ccByok, ccGrokOAuth } = await chrome.storage.local.get(["ccByok", "ccGrokOAuth"]);
      const hasOAuth = Boolean(ccGrokOAuth && ccGrokOAuth.accessToken);
      const hasKey = Boolean(ccByok && (ccByok.api_key || "").trim());
      const ok = hasOAuth || hasKey;
      if (authCard) authCard.classList.toggle("is-missing", !ok);
      if (authBadge) {
        authBadge.textContent = hasOAuth ? "Grok 已连接" : hasKey ? "已配置 Key" : "未授权";
        authBadge.className = `ws-auth-badge ${ok ? "ok" : "warn"}`;
      }
      if (authDesc) {
        authDesc.textContent = hasOAuth
          ? "已通过 Grok 订阅授权，刷推收录与分析已就绪。"
          : hasKey
          ? `当前厂商：${(ccByok && ccByok.provider) || "xai"}，已就绪。`
          : "请先登录 Grok 订阅或配置 API Key，否则无法收录与分析。";
      }
      if (btnGrokLogin) btnGrokLogin.textContent = hasOAuth ? "重新授权" : "⚡ 登录 Grok";
      if (welcomeBanner && !welcomeDismissed) {
        welcomeBanner.classList.toggle("hidden", !isWelcomeParam && ok);
      }
    } catch (_) {}
  };
  syncAuthCard();

  const apiKeyBox = settingsSide.querySelector("#ws-apikey-box");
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
    if (wsBtnTestApi) wsBtnTestApi.style.display = isCustom ? "block" : "none";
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
  if (wsBaseUrl) wsBaseUrl.addEventListener("input", () => scheduleSideApiKeySave());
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
          if (wsKeyStatus) wsKeyStatus.textContent = `✅ 连接成功（${res.model || model}）`;
        } else {
          if (wsKeyStatus) wsKeyStatus.textContent = "❌ " + ((res && res.error) || "连接失败");
        }
      });
    });
  }
  const scheduleSideApiKeySave = () => {
    if (wsKeySaveTimer) clearTimeout(wsKeySaveTimer);
    wsKeySaveTimer = setTimeout(saveSideApiKeyNow, 350);
  };
  if (wsProvider) wsProvider.addEventListener("change", saveSideApiKeyNow);
  if (wsModel) {
    wsModel.addEventListener("input", scheduleSideApiKeySave);
    wsModel.addEventListener("change", saveSideApiKeyNow);
  }
  if (wsKey) {
    wsKey.addEventListener("input", scheduleSideApiKeySave);
    wsKey.addEventListener("change", saveSideApiKeyNow);
  }
  loadSideApiKey();

  if (btnOpenAuth) {
    btnOpenAuth.addEventListener("click", () => {
      if (apiKeyBox) {
        apiKeyBox.open = !apiKeyBox.open;
        if (apiKeyBox.open && wsKey) wsKey.focus();
      }
    });
  }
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
        if (!items.length) {
          exportBtn.textContent = "暂无可导出内容";
          setTimeout(() => { exportBtn.textContent = "📥 导出 MD"; }, 1400);
          return;
        }
        const dateStr = new Date().toISOString().slice(0, 10);
        const lines = [`# 什么值得看 · 干货收录导出 (${dateStr})`, "", `共 ${items.length} 条`, ""];
        items.forEach((it, idx) => {
          const ts = it.ts ? new Date(it.ts).toLocaleString("zh-CN") : "";
          lines.push(`## ${idx + 1}. ${it.author || "未知作者"}`);
          if (it.url) lines.push(`- 原推文：${it.url}`);
          if (ts) lines.push(`- 收录时间：${ts}`);
          if (it.hits) lines.push(`- 命中视角：${it.hits}${it.reason ? `（${it.reason}）` : ""}`);
          lines.push("");
          lines.push("### 原文");
          lines.push((it.text || "").trim() || "（无正文）");
          lines.push("");
          if (it.analysisMd) {
            lines.push("### AI 分析");
            lines.push(it.analysisMd.trim());
            lines.push("");
          }
          if (it.deepMd) {
            lines.push("### 🔍 深挖");
            lines.push(it.deepMd.trim());
            lines.push("");
          }
          lines.push("---", "");
        });
        const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `CCagentX-收录导出-${dateStr}.md`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        exportBtn.textContent = `✅ 已导出 ${items.length} 条`;
        setTimeout(() => { exportBtn.textContent = "📥 导出 MD"; }, 1600);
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
    placeholder.textContent = "暂无分析，点击左侧「详细分析」或「🔍 深挖」查看 AI 解读";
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

  // 中英双语切换与实时翻译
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
    setTxt('.ws-nav-item[data-view="library"] span:last-child', "navLibrary", settingsSide);
    setTxt('.ws-nav-item[data-view="settings"] span:last-child', "navSettings", settingsSide);
    setTxt(".ws-auth-head span:first-child", "authTitle", settingsSide);
    setTxt("#ws-btn-open-auth", "btnConfigKey", settingsSide);
    setTxt("#ws-apikey-box > summary span:last-child", "apiKeySummary", settingsSide);
    setTxt("#ws-lang-label", "langLabel", settingsSide);
    if (langSelect) {
      langSelect.value = i18n.getPref();
      if (langSelect.options[0]) langSelect.options[0].textContent = t("langAuto");
    }
    const labels = settingsSide.querySelectorAll(".ws-apikey-body label > span");
    if (labels[0]) labels[0].textContent = t("providerLabel");
    if (labels[1]) labels[1].textContent = t("modelLabel");
    if (labels[2]) labels[2].textContent = t("apiKeyLabel");
    setTxt("#ws-apikey-status", "autoSavedHint", settingsSide);
    setTxt('label[for="ws-quick-collect"] span', "swCollect", settingsSide);
    setTxt('label[for="ws-quick-cc"] span', "swCC", settingsSide);
    setTxt('label[for="ws-quick-pet"] span', "swPet", settingsSide);
    const descs = settingsSide.querySelectorAll(".ws-toggle-desc");
    if (descs[0]) descs[0].textContent = t("swCollectDesc");
    if (descs[1]) descs[1].textContent = t("swCCDesc");
    if (descs[2]) descs[2].textContent = t("swPetDesc");

    setTxt(".cc-settings-head h2", "settingsHead", settingsView);
    setTxt(".cc-settings-head span", "settingsSub", settingsView);
    setTxt("#btn-export-md", "exportMd");
    setTxt(".lib-brand h1", "navLibrary");
    setTxt('.lib-tab[data-filter="new"]', "tabNew");
    setTxt('.lib-tab[data-filter="read"]', "tabRead");
    setTxt('.lib-lens-pill[data-lens="all"]', "lensAll");
    setTxt('.lib-lens-pill[data-lens="M"]', "lensMoney");
    setTxt('.lib-lens-pill[data-lens="I"]', "lensInvest");
    setTxt('.lib-lens-pill[data-lens="L"]', "lensAi");
    setTxt('.lib-lens-pill[data-lens="C"]', "lensCustom");
    const searchEl = document.getElementById("lib-search");
    if (searchEl) searchEl.placeholder = t("searchPlaceholder");
    setTxt(".lib-select-all-label span", "selectAll");
    setTxt("#btn-delete-selected", "deleteSelected");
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
