// CCbuddy: 合规引导弹窗 + 跨帖干货合成台（4 套中文模板 + 富文本预览/源码切换 + 多渠道一键复制）+ 成长伴侣卡片
(function () {
  "use strict";

  const STYLE_ID = "cc-studio-style";
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      /* 首屏减负：隐藏旧批量分析按钮 */
      #btn-batch-all, #btn-batch-new, #batch-estimate, .lib-batch-sep {
        display: none !important;
      }

      /* 旧二元小人开关由 3 档桌宠模式接管 */
      label[for="ws-quick-pet"],
      label[for="ws-quick-pet"] + .ws-toggle-desc {
        display: none !important;
      }

      /* 侧边栏成长卡片（100% 跟随 themes.css 变量） */
      .cc-growth-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .cc-growth-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 12px;
        font-weight: 700;
        color: var(--ink, #18181b);
      }
      .cc-growth-week {
        font-size: 11px;
        font-weight: 500;
        color: var(--ink-muted, #71717a);
      }
      .cc-growth-stats {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .cc-growth-stat {
        padding: 7px 9px;
        border-radius: var(--radius-ctrl, 7px);
        background: var(--surface-subtle, #f4f4f5);
        border: 1px solid var(--divider, #ececef);
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .cc-growth-stat strong {
        font-family: var(--font-mono, monospace);
        font-size: 15px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: var(--ink, #18181b);
        line-height: 1.2;
      }
      .cc-growth-stat span {
        font-size: 11px;
        color: var(--ink-muted, #71717a);
      }
      .cc-growth-bar {
        height: 5px;
        border-radius: 999px;
        background: var(--divider, #ececef);
        overflow: hidden;
      }
      .cc-growth-bar-fill {
        height: 100%;
        border-radius: 999px;
        background: var(--accent, #18181b);
        transition: width 240ms ease;
      }
      .cc-growth-mode-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding-top: 4px;
        border-top: 1px solid var(--divider, #ececef);
        font-size: 12px;
        color: var(--ink-secondary, #3f3f46);
      }
      .cc-growth-mode-row select {
        width: auto;
        min-width: 102px;
        padding: 4px 7px;
        font-size: 11.5px;
      }

      /* 合成台主按钮 & 预览切换 */
      .cc-studio-trigger {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 6px 13px;
        border-radius: var(--radius-ctrl, 7px);
        border: var(--ctrl-border-w, 1px) solid var(--accent, #18181b);
        background: var(--accent, #18181b);
        color: var(--accent-ink, #ffffff);
        font-size: 12.5px;
        font-weight: 700;
        font-family: inherit;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 140ms ease, border-color 140ms ease, transform 120ms ease;
      }
      .cc-studio-trigger:hover:not(:disabled) {
        background: var(--accent-hover, #27272a);
        border-color: var(--accent-hover, #27272a);
      }
      .cc-studio-trigger:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      html[data-theme="anime"] .cc-studio-trigger {
        border-color: #18181b;
        box-shadow: 2px 2px 0 #18181b;
      }
      .cc-studio-mode-seg {
        display: inline-flex;
        align-items: center;
        padding: 2px;
        border-radius: var(--radius-ctrl, 7px);
        background: var(--surface-subtle, #f4f4f5);
        border: 1px solid var(--border, #e4e4e7);
        gap: 2px;
      }
      .cc-studio-mode-btn {
        border: none;
        background: transparent;
        color: var(--ink-muted, #71717a);
        font-size: 11.5px;
        font-weight: 600;
        padding: 4px 9px;
        border-radius: calc(var(--radius-ctrl, 7px) - 2px);
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 140ms ease, color 140ms ease;
      }
      .cc-studio-mode-btn.active {
        background: var(--surface, #ffffff);
        color: var(--ink, #18181b);
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
      }
      .cc-studio-char-count {
        font-family: var(--font-mono, monospace);
        font-size: 11.5px;
        font-variant-numeric: tabular-nums;
        color: var(--ink-muted, #71717a);
        white-space: nowrap;
      }
      .cc-studio-trial-badge {
        font-size: 12px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: var(--ink-secondary, #3f3f46);
      }
      .cc-studio-trial-badge.is-ok {
        color: var(--success, #15803d);
      }
      .cc-studio-trial-badge.is-warn {
        color: var(--danger, #dc2626);
      }
    `;
    document.head.appendChild(st);
  }

  function showToast(msg) {
    if (typeof window.__ccShowToast === "function") {
      window.__ccShowToast(msg);
    }
  }

  // ── 1. 首次打开合规引导弹窗 ──
  async function checkOnboarding() {
    try {
      const { ccOnboardingDone, ccGenOpts = {} } = await chrome.storage.local.get(["ccOnboardingDone", "ccGenOpts"]);
      if (ccOnboardingDone) return;
      const backdrop = document.createElement("div");
      backdrop.className = "cc-modal-backdrop";
      backdrop.id = "cc-onboarding-modal";
      backdrop.innerHTML = `
        <div class="cc-modal-card cc-onboard-card" role="dialog" aria-modal="true" aria-label="使用说明与数据边界">
          <div class="cc-modal-head">
            <h2>欢迎使用 CCbuddy · 灵感收录与合成台</h2>
          </div>
          <div class="cc-modal-body">
            <div style="font-size:13px;color:var(--ink-secondary);">在开始前，请了解本扩展的运行机制与数据边界：</div>
            <ul class="cc-onboard-list">
              <li><b>本地静默捕获</b>：仅在您正常浏览 X (Twitter) 或知乎时，在浏览器本地读取可见内容并按关注视角筛选入库，所有收录默认仅保存在本地浏览器。</li>
              <li><b>发送至 AI 的数据边界</b>：仅将筛选或主动勾选的正文与作者信息发送至您配置的 AI 接口（官方 API 或自定义 Base URL），绝不读取或上传您的账号密码、Cookie 或私信。</li>
              <li><b>随时可控</b>：您可以随时在左侧边栏暂停收录，或在收录库中批量清除本地数据。</li>
            </ul>
            <label class="cc-onboard-check">
              <input type="checkbox" id="cc-ob-collect" ${ccGenOpts.auto_filter !== false ? "checked" : ""}>
              <span>开启静默干货收录（浏览时自动筛选高价值英/中内容入库）</span>
            </label>
            <button type="button" class="cc-onboard-start" id="cc-ob-start">同意并开始使用</button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);
      backdrop.querySelector("#cc-ob-start").addEventListener("click", async () => {
        const autoFilter = Boolean(backdrop.querySelector("#cc-ob-collect").checked);
        const latest = await chrome.storage.local.get("ccGenOpts");
        await chrome.storage.local.set({
          ccOnboardingDone: true,
          ccGenOpts: { ...(latest.ccGenOpts || {}), auto_filter: autoFilter },
        });
        backdrop.remove();
      });
    } catch (_) {}
  }
  checkOnboarding();

  // ── 2. 跨帖干货合成台（4 套中文优先模板 + 富文本预览/源码切换 + 多渠道一键复制） ──
  const TEMPLATES = [
    {
      id: "contrarian",
      title: "本周反常识选题",
      desc: "扫描 10–30 条收录，提炼 3–5 个存在观点冲突或信息差的非共识切入点",
      buildSystem: (langLabel) =>
        `你是服务海外华人 X（AI / Web3 / 出海）博主的资深选题主编。
请基于用户提供的多条原始推文（可能包含英文一手推文与中文推文），提炼 3–5 个最具信息差、反常识或存在观点冲突的创作切入点。
硬性要求：
1. 输出语言：必须使用自然地道的${langLabel}，彻底杜绝翻译腔（禁用“综上所述”“值得注意的是”“不难发现”等词）。
2. 保留英文专有名词、产品名、技术缩写（如 Agent、MCP、ARR、TVL、LLM 等）。
3. 每个选题必须包含：【反常识标题】、【为什么反直觉/信息差在哪】、【信源背书（必须列出原始作者 @handle 与原推链接）】。
4. 只基于提供的素材提炼，不凭空编造未出现的数据或事实。`,
    },
    {
      id: "thread",
      title: "中文长推骨架 (Thread)",
      desc: "基于勾选的 3–5 条收录，生成强 Hook + 带英文信源分论点 + 互动结尾",
      buildSystem: (langLabel) =>
        `你是擅长写爆款中文 X 长推（Thread）的海外华人创作者操盘手。
请将用户提供的多条英/中一手推文，合成为一篇可直接发布的中文 X 长推骨架。
硬性要求：
1. 输出语言：自然地道的${langLabel}，短句有力，像真人写推，严禁翻译腔和公众号腔。
2. 保留英文专有名词与项目名。
3. 严格按以下结构分段输出（使用 1/、2/、3/ 编号，每段控制在 140–240 字内）：
   - 1/ 【强钩子首推】：用反常识结论或具体数字吸引停留，点明这篇长推能帮读者省下什么时间/看懂什么机会。
   - 2/ ~ 5/ 【3–4 个核心分论点】：每段聚焦一个洞见，必须自然嵌入原始英文作者 @handle 与原推链接作为信源背书。
   - 最后一段 【总结 + 评论区互动问题】：抛一个能让同行/读者顺手留言的具体问题。`,
    },
    {
      id: "newsletter",
      title: "精选周报 / 每日情报",
      desc: "排版成高质量一手情报摘要（分类标题 + 核心洞察 + 原文短链 + 点评留白）",
      buildSystem: (langLabel) =>
        `你是海外华人科技/出海/Web3 精选周报主编。
请把用户提供的多条英/中收录推文，整理成一份可直接发给订阅者或社群的「一手情报周报」。
硬性要求：
1. 输出语言：地道精炼的${langLabel}，无翻译腔，保留英文专有名词。
2. 按主题自动归类（如：AI 产品与工具 / 增长与出海 / 行业争议与信号）。
3. 每条情报固定格式：
   - **标题**（一句话点透核心价值）
   - 核心洞察：2–3 句大白话讲清发生了什么、为什么重要
   - 信源：@原推作者 · 原文链接
   - 我的点评：[留白，供博主填入 1 句个人观点]`,
    },
    {
      id: "quote",
      title: "引用借力灵感 (Quote)",
      desc: "针对单条英/中长推，生成反面假设、案例补充、底层拆解 3 种二创角度",
      buildSystem: (langLabel) =>
        `你是擅长用 Quote Tweet（引用转发）和深度回复在中文 X 圈涨粉的策略顾问。
请针对用户提供的原推（优先聚焦第一条或最核心的一条），给出 3 种不同视角的中文深度二创切入点。
硬性要求：
1. 输出语言：自然口语化的${langLabel}，零翻译腔，保留英文专有名词。
2. 必须输出以下 3 个独立角度，每个角度包含「切入逻辑（1 句）」+「可直接发的中文草稿（80–160 字）」：
   - 角度一：反面假设 / 边界条件（不抬杠，指出在什么场景下原观点会失效）
   - 角度二：案例补充 / 中文圈映射（结合出海/华人创作者语境补充一个具体落地视角）
   - 角度三：底层拆解（用一句大白话把原推复杂的观点浓缩成可复用的框架）
3. 末尾附带原推作者 @handle 与链接，方便引用。`,
    },
  ];

  function toXThreadFormat(md) {
    const clean = String(md || "").replace(/^#+\s*/gm, "").replace(/\*\*(.+?)\*\*/g, "$1").trim();
    if (/^\s*1\//m.test(clean)) return clean;
    const blocks = clean.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
    return blocks.map((b, i) => `${i + 1}/ ${b}`).join("\n\n---\n\n");
  }

  function toCommunityFormat(md) {
    return String(md || "")
      .replace(/^###\s+(.+)$/gm, "· $1")
      .replace(/^##\s+(.+)$/gm, "【$1】")
      .replace(/^#\s+(.+)$/gm, "▌$1")
      .replace(/\*\*(.+?)\*\*/g, "「$1」")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g, "$1 ($2)")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  async function copyTextWithFeedback(btn, text, okLabel) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      const orig = btn.textContent;
      btn.textContent = okLabel || "已复制";
      showToast(okLabel || "已复制到剪贴板");
      setTimeout(() => { btn.textContent = orig; }, 1600);
    } catch (_) {
      showToast("复制失败，请手动选中复制");
    }
  }

  async function collectMaterialsForStudio() {
    const selectedIds = new Set();
    document.querySelectorAll(".lib-card").forEach((card) => {
      const chk = card.querySelector(".lib-card-check");
      if (chk && chk.checked && card.dataset.id) selectedIds.add(card.dataset.id);
    });
    const { ccLibrary = [] } = await chrome.storage.local.get("ccLibrary");
    const all = Array.isArray(ccLibrary) ? ccLibrary : [];
    if (selectedIds.size > 0) {
      return { mode: "selected", items: all.filter((x) => x && selectedIds.has(x.id)) };
    }
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recent = all
      .filter((x) => x && (x.firstSeenAt || 0) >= weekAgo)
      .sort((a, b) => (b.firstSeenAt || 0) - (a.firstSeenAt || 0))
      .slice(0, 25);
    if (recent.length > 0) return { mode: "week", items: recent };
    return { mode: "latest", items: all.slice(0, 20) };
  }

  function formatMaterialsPrompt(items) {
    return items
      .map((it, idx) => {
        const m = !it.author && /(?:x|twitter)\.com\/([^/]+)\/status\//.exec(it.url || "");
        const author = it.author || (m && m[1] ? `@${m[1]}` : "未知作者");
        const body = String(it.text || "").replace(/\s+/g, " ").trim().slice(0, 500);
        return `[素材 ${idx + 1}] 作者: ${author}\n链接: ${it.url || "无"}\n内容: ${body}`;
      })
      .join("\n\n");
  }

  // 创建合成台弹窗
  let lastResultMd = "";
  let studioViewMode = "preview"; // "preview" | "raw"
  const studioBackdrop = document.createElement("div");
  studioBackdrop.className = "cc-modal-backdrop hidden";
  studioBackdrop.id = "cc-studio-modal";
  studioBackdrop.innerHTML = `
    <div class="cc-modal-card" role="dialog" aria-modal="true" aria-label="跨帖干货合成台">
      <div class="cc-modal-head">
        <h2>跨帖干货合成台</h2>
        <button type="button" class="cc-modal-close" id="cc-studio-close" title="关闭" aria-label="关闭合成台">×</button>
      </div>
      <div class="cc-modal-body">
        <div class="cc-studio-meta">
          <span id="cc-studio-source-info">正在读取收录素材…</span>
          <div class="cc-studio-meta-right">
            <span id="cc-studio-trial-badge" class="cc-studio-trial-badge"></span>
            <label class="cc-studio-lang">
              <span>输出语言</span>
              <select id="cc-studio-lang-select">
                <option value="简体中文">简体中文</option>
                <option value="繁体中文">繁體中文</option>
              </select>
            </label>
          </div>
        </div>
        <div class="cc-studio-templates" id="cc-studio-templates">
          ${TEMPLATES.map(
            (t, idx) => `
            <button type="button" class="cc-tpl-btn${idx === 0 ? " active" : ""}" data-tpl="${t.id}">
              <span class="cc-tpl-title">${t.title}</span>
              <span class="cc-tpl-desc">${t.desc}</span>
            </button>`
          ).join("")}
        </div>
        <div class="cc-studio-run-row">
          <span id="cc-studio-picked-hint" style="font-size:12.5px;color:var(--ink-secondary);">当前模板：本周反常识选题</span>
          <button type="button" class="cc-studio-trigger" id="cc-studio-run">开始合成</button>
        </div>
        <div class="cc-studio-output-wrap">
          <div class="cc-studio-export-bar">
            <div class="cc-studio-export-group">
              <button type="button" class="cc-exp-btn" id="cc-exp-md" disabled>复制 Markdown</button>
              <button type="button" class="cc-exp-btn" id="cc-exp-thread" disabled>复制 X 长推</button>
              <button type="button" class="cc-exp-btn" id="cc-exp-tg" disabled>复制社群格式</button>
            </div>
            <div class="cc-studio-export-group">
              <span id="cc-studio-char-count" class="cc-studio-char-count"></span>
              <div class="cc-studio-mode-seg" role="group" aria-label="输出格式切换">
                <button type="button" class="cc-studio-mode-btn active" data-out-mode="preview">排版预览</button>
                <button type="button" class="cc-studio-mode-btn" data-out-mode="raw">Markdown 源码</button>
              </div>
            </div>
          </div>
          <div class="cc-studio-output" id="cc-studio-output">
            <div class="cc-studio-output-placeholder">选择上方任意创作模板后，点击「开始合成」即可提炼已选或近期收录内容。</div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(studioBackdrop);

  const sourceInfoEl = studioBackdrop.querySelector("#cc-studio-source-info");
  const trialBadgeEl = studioBackdrop.querySelector("#cc-studio-trial-badge");
  const langSelectEl = studioBackdrop.querySelector("#cc-studio-lang-select");
  const outputEl = studioBackdrop.querySelector("#cc-studio-output");
  const charCountEl = studioBackdrop.querySelector("#cc-studio-char-count");
  const btnExpMd = studioBackdrop.querySelector("#cc-exp-md");
  const btnExpThread = studioBackdrop.querySelector("#cc-exp-thread");
  const btnExpTg = studioBackdrop.querySelector("#cc-exp-tg");

  function renderStudioOutput() {
    if (!lastResultMd) {
      if (charCountEl) charCountEl.textContent = "";
      return;
    }
    if (charCountEl) charCountEl.textContent = `${lastResultMd.length} 字`;
    if (studioViewMode === "raw" || !window.CCShared || typeof window.CCShared.renderSimpleMarkdown !== "function") {
      outputEl.classList.add("is-raw");
      outputEl.textContent = lastResultMd;
    } else {
      outputEl.classList.remove("is-raw");
      outputEl.innerHTML = window.CCShared.renderSimpleMarkdown(lastResultMd);
    }
  }

  studioBackdrop.querySelectorAll(".cc-studio-mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      studioViewMode = btn.dataset.outMode === "raw" ? "raw" : "preview";
      studioBackdrop.querySelectorAll(".cc-studio-mode-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.outMode === studioViewMode);
      });
      if (lastResultMd) renderStudioOutput();
    });
  });

  function refreshTrialBadge() {
    chrome.runtime.sendMessage({ type: "CCAGENT_GET_TRIAL_STATUS" }, (st) => {
      if (chrome.runtime.lastError || !st || !st.ok || !trialBadgeEl) return;
      trialBadgeEl.classList.remove("is-ok", "is-warn");
      if (st.hasOwnKey) {
        trialBadgeEl.textContent = "使用自有 API Key";
        trialBadgeEl.classList.add("is-ok");
      } else {
        const left = Math.max(0, (st.limit || 5) - (st.used || 0));
        trialBadgeEl.textContent = `免 Key 体验剩余 ${left}/${st.limit || 5} 次`;
        trialBadgeEl.classList.add(left > 0 ? "is-ok" : "is-warn");
      }
    });
  }

  const setExportEnabled = (enabled) => {
    btnExpMd.disabled = !enabled;
    btnExpThread.disabled = !enabled;
    btnExpTg.disabled = !enabled;
  };

  btnExpMd.addEventListener("click", () => copyTextWithFeedback(btnExpMd, lastResultMd, "已复制 Markdown"));
  btnExpThread.addEventListener("click", () => copyTextWithFeedback(btnExpThread, toXThreadFormat(lastResultMd), "已复制 X 长推"));
  btnExpTg.addEventListener("click", () => copyTextWithFeedback(btnExpTg, toCommunityFormat(lastResultMd), "已复制社群格式"));

  studioBackdrop.querySelector("#cc-studio-close").addEventListener("click", () => studioBackdrop.classList.add("hidden"));
  studioBackdrop.addEventListener("click", (e) => {
    if (e.target === studioBackdrop) studioBackdrop.classList.add("hidden");
  });

  let studioBusy = false;
  let currentMaterials = [];
  let selectedTplId = TEMPLATES[0].id;
  const pickedHintEl = studioBackdrop.querySelector("#cc-studio-picked-hint");
  const btnStudioRun = studioBackdrop.querySelector("#cc-studio-run");

  async function openStudio() {
    studioBackdrop.classList.remove("hidden");
    refreshTrialBadge();
    const { mode, items } = await collectMaterialsForStudio();
    currentMaterials = items;
    if (!items.length) {
      sourceInfoEl.textContent = "当前收录库为空，请先收录至少 1 条内容后再合成。";
    } else if (mode === "selected") {
      sourceInfoEl.textContent = `已锁定勾选的 ${items.length} 条收录作为素材`;
    } else if (mode === "week") {
      sourceInfoEl.textContent = `未手动勾选，将自动使用本周最近 ${items.length} 条收录`;
    } else {
      sourceInfoEl.textContent = `未手动勾选，将自动使用最近 ${items.length} 条收录`;
    }
  }

  studioBackdrop.querySelectorAll(".cc-tpl-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (studioBusy) return;
      const tpl = TEMPLATES.find((t) => t.id === btn.dataset.tpl);
      if (!tpl) return;
      selectedTplId = tpl.id;
      studioBackdrop.querySelectorAll(".cc-tpl-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      if (pickedHintEl) pickedHintEl.textContent = `当前模板：${tpl.title}`;
    });
  });

  if (btnStudioRun) {
    btnStudioRun.addEventListener("click", () => {
      if (studioBusy) return;
      const tpl = TEMPLATES.find((t) => t.id === selectedTplId) || TEMPLATES[0];
      if (!currentMaterials.length) {
        outputEl.classList.remove("is-raw");
        outputEl.innerHTML = `<div class="cc-studio-output-placeholder">请先收录至少 1 条内容后再开始合成。</div>`;
        return;
      }
      studioBusy = true;
      btnStudioRun.disabled = true;
      btnStudioRun.textContent = "合成中…";
      lastResultMd = "";
      if (charCountEl) charCountEl.textContent = "";
      setExportEnabled(false);
      outputEl.classList.remove("is-raw");
      outputEl.innerHTML = `<div class="cc-studio-output-placeholder">正在使用「${tpl.title}」提炼 ${currentMaterials.length} 条素材，请稍候…</div>`;

      const langLabel = langSelectEl.value || "简体中文";
      const systemPrompt = tpl.buildSystem(langLabel);
      const userPrompt = `以下是 ${currentMaterials.length} 条原始收录素材，请按要求合成输出：\n\n${formatMaterialsPrompt(currentMaterials)}`;

      chrome.runtime.sendMessage(
        { type: "CCAGENT_SYNTHESIZE", systemPrompt, userPrompt, maxTokens: 2800 },
        (res) => {
          studioBusy = false;
          btnStudioRun.disabled = false;
          btnStudioRun.textContent = "重新合成";
          if (chrome.runtime.lastError) {
            outputEl.textContent = "合成失败：" + chrome.runtime.lastError.message;
            return;
          }
          if (!res || !res.ok) {
            outputEl.textContent = (res && res.error) || "合成失败，请检查左侧模型连接与 API Key 配置";
            return;
          }
          lastResultMd = String(res.markdown || "").trim();
          if (lastResultMd) {
            renderStudioOutput();
            setExportEnabled(true);
            refreshTrialBadge();
            recordSynthGrowth().then(refreshGrowthCard).catch(() => {});
          } else {
            outputEl.innerHTML = `<div class="cc-studio-output-placeholder">模型返回空内容，请重试。</div>`;
          }
        }
      );
    });
  }

  // ── 3. 成长伴侣卡片（本周输入/输出比 + 3 档桌宠模式） ──
  function calcGrowthInfo(exp) {
    const levels = [
      { lv: 1, title: "见习觅食犬", need: 0, next: 80 },
      { lv: 2, title: "灵感嗅探员", need: 80, next: 220 },
      { lv: 3, title: "干货消化师", need: 220, next: 450 },
      { lv: 4, title: "爆款炼金师", need: 450, next: 800 },
      { lv: 5, title: "顶级内容搭档", need: 800, next: 1500 },
    ];
    let cur = levels[0];
    for (const it of levels) if (exp >= it.need) cur = it;
    const pct = cur.lv >= 5 ? 100 : Math.min(100, Math.round(((exp - cur.need) / Math.max(1, cur.next - cur.need)) * 100));
    return { lv: cur.lv, title: cur.title, pct };
  }

  async function recordSynthGrowth() {
    const { ccPetGrowth = {} } = await chrome.storage.local.get("ccPetGrowth");
    const list = Array.isArray(ccPetGrowth.synthTs) ? ccPetGrowth.synthTs : [];
    const nextList = [...list.slice(-199), Date.now()];
    await chrome.storage.local.set({
      ccPetGrowth: {
        exp: (Number(ccPetGrowth.exp) || 0) + 40,
        synthTs: nextList,
      },
    });
  }

  async function refreshGrowthCard() {
    const card = document.getElementById("cc-growth-side-card");
    if (!card) return;
    try {
      const { ccLibrary = [], ccPetGrowth = {}, ccGenOpts = {} } = await chrome.storage.local.get([
        "ccLibrary",
        "ccPetGrowth",
        "ccGenOpts",
      ]);
      const lib = Array.isArray(ccLibrary) ? ccLibrary : [];
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const weekIn = lib.filter((x) => Number(x.firstSeenAt || x.ts || 0) >= weekAgo).length;
      const synthTs = Array.isArray(ccPetGrowth.synthTs) ? ccPetGrowth.synthTs : [];
      const weekOut = synthTs.filter((ts) => Number(ts) >= weekAgo).length;
      const exp = (Number(ccPetGrowth.exp) || 0) + lib.length * 10;
      const info = calcGrowthInfo(exp);
      const lvEl = card.querySelector("#cc-g-lv");
      const inEl = card.querySelector("#cc-g-in");
      const outEl = card.querySelector("#cc-g-out");
      const fillEl = card.querySelector("#cc-g-fill");
      const modeSel = card.querySelector("#cc-pet-mode-select");
      if (lvEl) lvEl.textContent = `Lv.${info.lv} ${info.title}`;
      if (inEl) inEl.textContent = String(weekIn);
      if (outEl) outEl.textContent = String(weekOut);
      if (fillEl) fillEl.style.width = `${info.pct}%`;
      if (modeSel) {
        const curMode = ccGenOpts.pet_mode || (ccGenOpts.pet_enabled === false ? "hidden" : "peek");
        modeSel.value = curMode;
      }
    } catch (_) {}
  }

  function mountStudioTrigger() {
    const side = document.querySelector(".lib-settings-side");
    if (side && !side.querySelector("#cc-growth-side-card")) {
      const gCard = document.createElement("div");
      gCard.className = "ws-side-card cc-growth-card";
      gCard.id = "cc-growth-side-card";
      gCard.innerHTML = `
        <div class="cc-growth-top">
          <span id="cc-g-lv">Lv.1 见习觅食犬</span>
          <button type="button" id="cc-open-analytics" class="cc-growth-week" style="cursor:pointer;border:none;background:rgba(91,124,250,0.14);color:inherit;padding:2px 8px;border-radius:999px;">📊 近 7 天 · 分析</button>
        </div>
        <div class="cc-growth-stats">
          <div class="cc-growth-stat"><strong id="cc-g-in">0</strong><span>灵感收录</span></div>
          <div class="cc-growth-stat"><strong id="cc-g-out">0</strong><span>合成产出</span></div>
        </div>
        <div class="cc-growth-bar"><div class="cc-growth-bar-fill" id="cc-g-fill" style="width:0%"></div></div>
        <label class="cc-growth-mode-row" style="margin-top:6px;">
          <span>网页显示桌宠</span>
          <input type="checkbox" id="cc-web-pet-master" class="ws-switch">
        </label>
        <label class="cc-growth-mode-row" id="cc-pet-mode-wrap" style="display:none;margin-top:4px;">
          <span>网页桌宠模式</span>
          <select id="cc-pet-mode-select" class="ws-apikey-input">
            <option value="peek">轻扰（推荐）</option>
            <option value="always">陪伴常驻</option>
          </select>
        </label>
      `;

      const masterChk = gCard.querySelector("#cc-web-pet-master");
      const modeWrap = gCard.querySelector("#cc-pet-mode-wrap");
      const modeSel = gCard.querySelector("#cc-pet-mode-select");

      function syncWebPetUI(enabled, mode) {
        masterChk.checked = Boolean(enabled);
        modeWrap.style.display = enabled ? "" : "none";
        if (mode === "peek" || mode === "always") modeSel.value = mode;
      }

      chrome.storage.local.get(["ccBuddyWebPetEnabled", "ccGenOpts"], (d) => {
        const opts = d.ccGenOpts || {};
        const enabled = typeof d.ccBuddyWebPetEnabled === "boolean"
          ? d.ccBuddyWebPetEnabled
          : (opts.pet_enabled !== false && opts.pet_mode !== "hidden");
        syncWebPetUI(enabled, opts.pet_mode || "peek");
      });

      masterChk.addEventListener("change", async () => {
        const enabled = Boolean(masterChk.checked);
        const mode = enabled ? (modeSel.value || "peek") : "hidden";
        modeWrap.style.display = enabled ? "" : "none";
        const { ccGenOpts = {} } = await chrome.storage.local.get("ccGenOpts");
        await chrome.storage.local.set({
          ccBuddyWebPetEnabled: enabled,
          ccGenOpts: { ...ccGenOpts, pet_mode: mode, pet_enabled: enabled },
        });
      });

      modeSel.addEventListener("change", async (e) => {
        const mode = e.target.value;
        const { ccGenOpts = {} } = await chrome.storage.local.get("ccGenOpts");
        await chrome.storage.local.set({
          ccBuddyWebPetEnabled: true,
          ccGenOpts: { ...ccGenOpts, pet_mode: mode, pet_enabled: true },
        });
      });

      gCard.querySelector("#cc-open-analytics").addEventListener("click", () => {
        if (typeof window.__CCBuddyOpenAnalytics === "function") {
          window.__CCBuddyOpenAnalytics();
        }
      });

      const footer = side.querySelector(".ws-side-footer");
      if (footer) {
        side.insertBefore(gCard, footer);
      } else {
        side.appendChild(gCard);
      }
      refreshGrowthCard();
      try {
        chrome.storage.onChanged.addListener((ch, area) => {
          if (area === "local" && (ch.ccLibrary || ch.ccPetGrowth || ch.ccGenOpts)) refreshGrowthCard();
        });
      } catch (_) {}
    }

    if (document.getElementById("btn-open-studio")) return;
    const controls = document.querySelector(".lib-batch-controls");
    if (!controls) return;
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.id = "btn-open-studio";
    trigger.className = "cc-studio-trigger";
    trigger.textContent = "选题合成台";
    trigger.addEventListener("click", openStudio);
    controls.appendChild(trigger);
  }
  mountStudioTrigger();
})();
