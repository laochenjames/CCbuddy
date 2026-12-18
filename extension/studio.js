// CCagentX v1.4.0: 首屏减负 + 合规引导弹窗 + 跨帖干货合成台（4 套中文模板 + 多渠道一键复制）
(function () {
  "use strict";

  const STYLE_ID = "cc-studio-style";
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      /* 首屏减负：隐藏批量分析按钮 */
      #btn-batch-all, #btn-batch-new, #batch-estimate, .lib-batch-sep {
        display: none !important;
      }

      /* 侧边栏高度不足时允许独立滚动，预留极细滚动条槽位防止展开时框体变形抖动 */
      .lib-settings-side {
        overflow-y: auto !important;
        overflow-x: hidden !important;
        scrollbar-gutter: stable;
        scrollbar-width: thin;
      }
      .lib-settings-side::-webkit-scrollbar {
        width: 5px;
      }
      .lib-settings-side::-webkit-scrollbar-track {
        background: transparent;
      }
      .lib-settings-side::-webkit-scrollbar-thumb {
        background: rgba(120, 113, 108, 0.28);
        border-radius: 999px;
      }
      .lib-settings-side::-webkit-scrollbar-thumb:hover {
        background: rgba(120, 113, 108, 0.5);
      }
      .lib-settings-side > * {
        flex-shrink: 0 !important;
      }

      /* 左上角收起/展开按钮正下方的固定顶部遮罩，防止侧边栏滚动时内容穿过按钮 */
      .cc-side-top-mask {
        position: fixed;
        top: 0;
        left: 0;
        width: 235px;
        height: 50px;
        background-color: #faf7f2;
        border-bottom: 1px solid rgba(0, 0, 0, 0.06);
        z-index: 90;
        pointer-events: none;
      }
      body.sidebar-collapsed .cc-side-top-mask {
        display: none !important;
      }
      [data-theme="mono"] .cc-side-top-mask { background-color: #fafafa; }
      [data-theme="editorial"] .cc-side-top-mask { background-color: #f8f5ef; }
      [data-theme="anime"] .cc-side-top-mask { background-color: #fffbf5; }

      /* 侧边栏原内联风格方案下拉框整体隐藏，统一走弹窗按钮；旧二元小人开关由 3 档模式卡片接管 */
      .cc-ux-in-sidebar,
      .cc-ux-in-sidebar .cc-theme-switcher,
      label[for="ws-quick-pet"],
      label[for="ws-quick-pet"] + .ws-toggle-desc {
        display: none !important;
      }
      .cc-growth-card {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .cc-growth-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12.5px;
        font-weight: 700;
      }
      .cc-growth-stats {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .cc-growth-stat {
        padding: 6px 8px;
        border-radius: 8px;
        background: rgba(234, 88, 12, 0.07);
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .cc-growth-stat strong { font-size: 15px; color: #ea580c; }
      .cc-growth-stat span { font-size: 11px; opacity: 0.78; }
      .cc-growth-bar {
        height: 6px;
        border-radius: 999px;
        background: rgba(0, 0, 0, 0.08);
        overflow: hidden;
      }
      [data-theme="obsidian"] .cc-growth-bar { background: rgba(255, 255, 255, 0.1); }
      .cc-growth-bar-fill {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #ea580c, #f59e0b);
        transition: width 0.25s ease;
      }
      .cc-theme-modal-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      .cc-theme-pick-card {
        text-align: left;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1.5px solid rgba(0, 0, 0, 0.12);
        background: rgba(0, 0, 0, 0.02);
        color: inherit;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 4px;
        transition: all 0.15s ease;
      }
      .cc-theme-pick-card:hover,
      .cc-theme-pick-card.active {
        border-color: #ea580c;
        background: rgba(234, 88, 12, 0.08);
      }
      [data-theme="obsidian"] .cc-theme-pick-card {
        border-color: rgba(255, 255, 255, 0.14);
        background: #23252c;
      }

      /* 静谧深灰 (obsidian) 侧边栏与合成台暗色适配 */
      [data-theme="obsidian"] .lib-settings-side {
        background: #16171b !important;
        color: #e4e4e7 !important;
        border-right-color: rgba(255, 255, 255, 0.08) !important;
      }
      [data-theme="obsidian"] .cc-side-top-mask {
        background-color: #16171b !important;
        border-bottom-color: rgba(255, 255, 255, 0.08) !important;
      }
      [data-theme="obsidian"] .ws-brand-title,
      [data-theme="obsidian"] .ws-nav-item,
      [data-theme="obsidian"] .ws-auth-head,
      [data-theme="obsidian"] .ws-toggle-row,
      [data-theme="obsidian"] .ws-apikey-box > summary {
        color: #f4f4f5 !important;
      }
      [data-theme="obsidian"] .ws-brand-sub,
      [data-theme="obsidian"] .ws-side-hint,
      [data-theme="obsidian"] .ws-toggle-desc,
      [data-theme="obsidian"] .ws-apikey-body label {
        color: #a1a1aa !important;
      }
      [data-theme="obsidian"] .ws-side-card,
      [data-theme="obsidian"] .ws-auth-card,
      [data-theme="obsidian"] .ws-apikey-box,
      [data-theme="obsidian"] .cc-ux-in-sidebar .cc-theme-switcher {
        background: rgba(255, 255, 255, 0.04) !important;
        border-color: rgba(255, 255, 255, 0.09) !important;
      }
      [data-theme="obsidian"] .ws-auth-card.is-missing {
        background: rgba(153, 27, 27, 0.22) !important;
        border-color: rgba(248, 113, 113, 0.3) !important;
      }
      [data-theme="obsidian"] .ws-nav-item:hover {
        background: rgba(255, 255, 255, 0.06) !important;
      }
      [data-theme="obsidian"] .ws-nav-item.active {
        background: rgba(234, 88, 12, 0.18) !important;
        color: #fb923c !important;
      }
      [data-theme="obsidian"] .ws-apikey-input,
      [data-theme="obsidian"] .ws-auth-btn {
        background: #22242a !important;
        color: #f4f4f5 !important;
        border-color: rgba(255, 255, 255, 0.14) !important;
      }
      [data-theme="obsidian"] .ws-auth-btn.primary {
        background: #ea580c !important;
        color: #fff !important;
        border-color: transparent !important;
      }
      [data-theme="obsidian"] .cc-modal-card {
        background: #1b1c21;
        color: #f4f4f5;
        border-color: rgba(255, 255, 255, 0.12);
      }
      [data-theme="obsidian"] .cc-modal-head { border-bottom-color: rgba(255, 255, 255, 0.1); }
      [data-theme="obsidian"] .cc-tpl-btn,
      [data-theme="obsidian"] .cc-exp-btn,
      [data-theme="obsidian"] .cc-studio-lang select {
        background: #23252c;
        color: #f4f4f5;
        border-color: rgba(255, 255, 255, 0.14);
      }
      [data-theme="obsidian"] .cc-studio-output {
        background: rgba(0, 0, 0, 0.28);
        border-color: rgba(255, 255, 255, 0.12);
      }

      /* 合成台入口按钮 */
      .cc-studio-trigger {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 14px;
        border-radius: 999px;
        border: none;
        background: linear-gradient(135deg, #ea580c, #f97316);
        color: #fff;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 2px 8px rgba(234, 88, 12, 0.25);
        transition: transform 0.12s ease, box-shadow 0.12s ease;
      }
      .cc-studio-trigger:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(234, 88, 12, 0.35);
      }

      /* 通用模态遮罩（合规引导 & 合成台） */
      .cc-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 99990;
        background: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
      }
      .cc-modal-backdrop.hidden { display: none !important; }
      .cc-modal-card {
        width: min(920px, 96vw);
        max-height: 90vh;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        background: #ffffff;
        color: #1c1917;
        border-radius: 16px;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.28);
        border: 1px solid rgba(0, 0, 0, 0.08);
      }
      [data-theme="dark"] .cc-modal-card {
        background: #1c1917;
        color: #f5f5f4;
        border-color: rgba(255, 255, 255, 0.12);
      }
      .cc-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 20px;
        border-bottom: 1px solid rgba(0, 0, 0, 0.08);
      }
      [data-theme="dark"] .cc-modal-head { border-bottom-color: rgba(255, 255, 255, 0.1); }
      .cc-modal-head h2 { margin: 0; font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
      .cc-modal-close {
        border: none;
        background: transparent;
        color: inherit;
        font-size: 20px;
        cursor: pointer;
        padding: 4px 8px;
        border-radius: 8px;
        opacity: 0.7;
      }
      .cc-modal-close:hover { opacity: 1; background: rgba(0, 0, 0, 0.06); }
      .cc-modal-body {
        padding: 18px 20px;
        overflow-y: auto;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      /* 合成台内部控件 */
      .cc-studio-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        background: rgba(234, 88, 12, 0.07);
        font-size: 12.5px;
      }
      .cc-studio-lang {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-weight: 600;
      }
      .cc-studio-lang select {
        padding: 4px 8px;
        border-radius: 6px;
        border: 1px solid rgba(0, 0, 0, 0.18);
        background: #fff;
        color: #1c1917;
        font-size: 12px;
      }
      [data-theme="dark"] .cc-studio-lang select {
        background: #292524;
        color: #f5f5f4;
        border-color: rgba(255, 255, 255, 0.2);
      }
      .cc-studio-templates {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
        gap: 10px;
      }
      .cc-tpl-btn {
        text-align: left;
        padding: 12px;
        border-radius: 12px;
        border: 1px solid rgba(0, 0, 0, 0.12);
        background: rgba(0, 0, 0, 0.02);
        color: inherit;
        cursor: pointer;
        transition: all 0.15s ease;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      [data-theme="dark"] .cc-tpl-btn {
        border-color: rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.03);
      }
      .cc-tpl-btn:hover, .cc-tpl-btn.active {
        border-color: #ea580c;
        background: rgba(234, 88, 12, 0.08);
      }
      .cc-tpl-title { font-size: 13.5px; font-weight: 700; }
      .cc-tpl-desc { font-size: 11.5px; opacity: 0.75; line-height: 1.4; }
      .cc-studio-output-wrap {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .cc-studio-export-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .cc-exp-btn {
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px solid rgba(0, 0, 0, 0.15);
        background: #fff;
        color: #1c1917;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      [data-theme="dark"] .cc-exp-btn {
        background: #292524;
        color: #f5f5f4;
        border-color: rgba(255, 255, 255, 0.16);
      }
      .cc-exp-btn:hover { border-color: #ea580c; color: #ea580c; }
      .cc-exp-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .cc-studio-output {
        min-height: 240px;
        max-height: 46vh;
        overflow-y: auto;
        padding: 14px 16px;
        border-radius: 12px;
        border: 1px solid rgba(0, 0, 0, 0.12);
        background: rgba(0, 0, 0, 0.02);
        font-size: 13.5px;
        line-height: 1.65;
        white-space: pre-wrap;
        word-break: break-word;
      }
      [data-theme="dark"] .cc-studio-output {
        background: rgba(0, 0, 0, 0.25);
        border-color: rgba(255, 255, 255, 0.12);
      }

      /* 合规引导弹窗 */
      .cc-onboard-card { width: min(540px, 94vw); }
      .cc-onboard-list {
        margin: 0;
        padding-left: 18px;
        font-size: 13px;
        line-height: 1.65;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .cc-onboard-check {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        border-radius: 10px;
        background: rgba(0, 0, 0, 0.03);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .cc-onboard-start {
        width: 100%;
        padding: 11px 16px;
        border-radius: 10px;
        border: none;
        background: #ea580c;
        color: #fff;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
      }
      .cc-onboard-start:hover { background: #c2410c; }
    `;
    document.head.appendChild(st);
  }

  // ── 1. 首次打开强制合规说明弹窗 ──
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
            <h2>👋 欢迎使用 CCagentX · 跨语种选题合成台</h2>
          </div>
          <div class="cc-modal-body">
            <div style="font-size:13px;opacity:0.85;">在开始前，请了解本扩展的运行机制与数据边界：</div>
            <ul class="cc-onboard-list">
              <li><b>本地静默捕获</b>：仅在您正常浏览 X (Twitter) 时，在浏览器本地读取可见推文并按您的关注视角筛选入库，所有收录默认存储在您的本地浏览器中。</li>
              <li><b>发送至 AI 的数据边界</b>：仅将筛选或您主动勾选的推文正文与作者信息发送至您配置的 AI 接口（官方 API 或您填写的中转站 Base URL），绝不读取或上传您的 X 密码、Cookie 或私信。</li>
              <li><b>随时可控</b>：您可以随时在左侧边栏暂停收录，或在收录库中通过「全选当前 → 删除已选」彻底清除本地数据。</li>
            </ul>
            <label class="cc-onboard-check">
              <input type="checkbox" id="cc-ob-collect" ${ccGenOpts.auto_filter !== false ? "checked" : ""}>
              <span>开启静默干货收录（刷推时自动筛选高价值英/中推文入库）</span>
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

  // ── 3. 跨帖干货合成台（4 套中文优先模板 + 多渠道一键复制） ──
  const TEMPLATES = [
    {
      id: "contrarian",
      icon: "🔥",
      title: "本周反常识选题",
      desc: "扫描 10–30 条收录，提炼 3–5 个存在观点冲突/信息差的非共识切入点",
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
      icon: "🧵",
      title: "中文长推骨架 (Thread)",
      desc: "基于勾选的 3–5 条收录，生成高转化 Hook + 带英文信源分论点 + 互动结尾",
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
      icon: "📰",
      title: "精选周报 / 每日情报",
      desc: "一键排版成高质量一手情报摘要（分类标题 + 核心洞察 + 原文短链 + 点评留白）",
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
      icon: "💬",
      title: "引用借力灵感 (Quote)",
      desc: "针对单条英文/中文长推，生成反面假设、案例补充、底层拆解 3 种二创角度",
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

  // 多渠道导出格式转换
  function toXThreadFormat(md) {
    const clean = String(md || "").replace(/^#+\s*/gm, "").replace(/\*\*(.+?)\*\*/g, "$1").trim();
    if (/^\s*1\//m.test(clean)) return clean;
    const blocks = clean.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
    return blocks.map((b, i) => `${i + 1}/ ${b}`).join("\n\n---\n\n");
  }

  function toCommunityFormat(md) {
    return String(md || "")
      .replace(/^###\s+(.+)$/gm, "🔸 $1")
      .replace(/^##\s+(.+)$/gm, "📌 $1")
      .replace(/^#\s+(.+)$/gm, "🔥 $1")
      .replace(/\*\*(.+?)\*\*/g, "【$1】")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g, "$1 ($2)")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  async function copyTextWithFeedback(btn, text, okLabel) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      const orig = btn.textContent;
      btn.textContent = okLabel || "✅ 已复制";
      setTimeout(() => { btn.textContent = orig; }, 1600);
    } catch (_) {}
  }

  // 获取当前选中的条目，若未选中则取最近 7 天（最多 25 条）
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
  const studioBackdrop = document.createElement("div");
  studioBackdrop.className = "cc-modal-backdrop hidden";
  studioBackdrop.id = "cc-studio-modal";
  studioBackdrop.innerHTML = `
    <div class="cc-modal-card" role="dialog" aria-modal="true" aria-label="跨帖干货合成台">
      <div class="cc-modal-head">
        <h2>✨ 跨帖干货合成台 · 跨语种信息差引擎</h2>
        <button type="button" class="cc-modal-close" id="cc-studio-close" title="关闭">×</button>
      </div>
      <div class="cc-modal-body">
        <div class="cc-studio-meta">
          <span id="cc-studio-source-info">正在读取收录素材…</span>
          <span id="cc-studio-trial-badge" style="font-size:12px;font-weight:600;color:#ea580c;"></span>
          <label class="cc-studio-lang">
            <span>输出中文：</span>
            <select id="cc-studio-lang-select">
              <option value="简体中文">简体中文（默认）</option>
              <option value="繁体中文">繁體中文</option>
            </select>
          </label>
        </div>
        <div class="cc-studio-templates" id="cc-studio-templates">
          ${TEMPLATES.map(
            (t, idx) => `
            <button type="button" class="cc-tpl-btn${idx === 0 ? " active" : ""}" data-tpl="${t.id}">
              <span class="cc-tpl-title">${t.icon} ${t.title}</span>
              <span class="cc-tpl-desc">${t.desc}</span>
            </button>`
          ).join("")}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <span id="cc-studio-picked-hint" style="font-size:12.5px;opacity:0.8;">已选模板：🔥 本周反常识选题</span>
          <button type="button" class="cc-studio-trigger" id="cc-studio-run">✨ 确认开始合成</button>
        </div>
        <div class="cc-studio-output-wrap">
          <div class="cc-studio-export-bar">
            <button type="button" class="cc-exp-btn" id="cc-exp-md" disabled>📋 复制 Markdown（Obsidian/飞书/Notion）</button>
            <button type="button" class="cc-exp-btn" id="cc-exp-thread" disabled>🧵 复制中文 X 长推分段</button>
            <button type="button" class="cc-exp-btn" id="cc-exp-tg" disabled>📢 复制 TG / 微信群 / 币安广场格式</button>
          </div>
          <div class="cc-studio-output" id="cc-studio-output">先选择上方任意模板，再点击「确认开始合成」，避免误点消耗额度…</div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(studioBackdrop);

  const sourceInfoEl = studioBackdrop.querySelector("#cc-studio-source-info");
  const trialBadgeEl = studioBackdrop.querySelector("#cc-studio-trial-badge");
  const langSelectEl = studioBackdrop.querySelector("#cc-studio-lang-select");

  function refreshTrialBadge() {
    chrome.runtime.sendMessage({ type: "CCAGENT_GET_TRIAL_STATUS" }, (st) => {
      if (chrome.runtime.lastError || !st || !st.ok || !trialBadgeEl) return;
      if (st.hasOwnKey) {
        trialBadgeEl.textContent = "🔑 使用自带 API Key";
        trialBadgeEl.style.color = "#16a34a";
      } else {
        const left = Math.max(0, (st.limit || 5) - (st.used || 0));
        trialBadgeEl.textContent = `🎁 免 Key 体验剩余 ${left}/${st.limit || 5} 次`;
        trialBadgeEl.style.color = left > 0 ? "#ea580c" : "#dc2626";
      }
    });
  }
  const outputEl = studioBackdrop.querySelector("#cc-studio-output");
  const btnExpMd = studioBackdrop.querySelector("#cc-exp-md");
  const btnExpThread = studioBackdrop.querySelector("#cc-exp-thread");
  const btnExpTg = studioBackdrop.querySelector("#cc-exp-tg");

  const setExportEnabled = (enabled) => {
    btnExpMd.disabled = !enabled;
    btnExpThread.disabled = !enabled;
    btnExpTg.disabled = !enabled;
  };

  btnExpMd.addEventListener("click", () => copyTextWithFeedback(btnExpMd, lastResultMd, "✅ 已复制 Markdown"));
  btnExpThread.addEventListener("click", () => copyTextWithFeedback(btnExpThread, toXThreadFormat(lastResultMd), "✅ 已复制 X 长推"));
  btnExpTg.addEventListener("click", () => copyTextWithFeedback(btnExpTg, toCommunityFormat(lastResultMd), "✅ 已复制社群格式"));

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
      sourceInfoEl.textContent = "⚠️ 当前收录库为空，请先逛逛 X 收录几条推文后再合成。";
    } else if (mode === "selected") {
      sourceInfoEl.textContent = `✅ 已锁定你勾选的 ${items.length} 条推文作为合成素材`;
    } else if (mode === "week") {
      sourceInfoEl.textContent = `📚 未手动勾选，将自动使用本周最近 ${items.length} 条收录作为素材`;
    } else {
      sourceInfoEl.textContent = `📚 未手动勾选，将自动使用最近 ${items.length} 条收录作为素材`;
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
      if (pickedHintEl) pickedHintEl.textContent = `已选模板：${tpl.icon} ${tpl.title}`;
    });
  });

  if (btnStudioRun) {
    btnStudioRun.addEventListener("click", () => {
      if (studioBusy) return;
      const tpl = TEMPLATES.find((t) => t.id === selectedTplId) || TEMPLATES[0];
      if (!currentMaterials.length) {
        outputEl.textContent = "请先收录至少 1 条推文后再开始合成。";
        return;
      }
      studioBusy = true;
      btnStudioRun.disabled = true;
      btnStudioRun.textContent = "⏳ 正在合成…";
      lastResultMd = "";
      setExportEnabled(false);
      outputEl.textContent = `⏳ 正在使用「${tpl.title}」跨语种提炼 ${currentMaterials.length} 条素材，请稍候…`;

      const langLabel = langSelectEl.value || "简体中文";
      const systemPrompt = tpl.buildSystem(langLabel);
      const userPrompt = `以下是 ${currentMaterials.length} 条原始收录推文素材，请按要求合成输出：\n\n${formatMaterialsPrompt(currentMaterials)}`;

      chrome.runtime.sendMessage(
        { type: "CCAGENT_SYNTHESIZE", systemPrompt, userPrompt, maxTokens: 2800 },
        (res) => {
          studioBusy = false;
          btnStudioRun.disabled = false;
          btnStudioRun.textContent = "✨ 确认开始合成";
          if (chrome.runtime.lastError) {
            outputEl.textContent = "❌ 合成失败：" + chrome.runtime.lastError.message;
            return;
          }
          if (!res || !res.ok) {
            outputEl.textContent = "❌ " + ((res && res.error) || "合成失败，请检查左侧 API Key / 中转站配置");
            return;
          }
          lastResultMd = String(res.markdown || "").trim();
          outputEl.textContent = lastResultMd || "（模型返回空内容）";
          setExportEnabled(Boolean(lastResultMd));
          refreshTrialBadge();
          if (lastResultMd) {
            recordSynthGrowth().then(refreshGrowthCard).catch(() => {});
          }
        }
      );
    });
  }

  // 风格方案弹窗
  const THEME_OPTIONS = [
    { id: "mono", title: "⚪ 极简黑白", desc: "高对比、零干扰的现代阅读体验" },
    { id: "anime", title: "🌸 动漫风", desc: "轻暖色纸感，柔和明快" },
    { id: "obsidian", title: "🌙 静谧深灰", desc: "低眩光暗色，夜间长时间刷推友好" },
    { id: "editorial", title: "📰 杂志编辑", desc: "温润米白衬线质感，适合深度阅读" },
  ];
  const themeModal = document.createElement("div");
  themeModal.className = "cc-modal-backdrop hidden";
  themeModal.id = "cc-theme-modal";
  themeModal.innerHTML = `
    <div class="cc-modal-card cc-onboard-card" role="dialog" aria-modal="true" aria-label="选择风格方案">
      <div class="cc-modal-head">
        <h2>🎨 选择风格方案</h2>
        <button type="button" class="cc-modal-close" id="cc-theme-modal-close" title="关闭">×</button>
      </div>
      <div class="cc-modal-body">
        <div class="cc-theme-modal-grid">
          ${THEME_OPTIONS.map(
            (th) => `
            <button type="button" class="cc-theme-pick-card" data-theme-pick="${th.id}">
              <span style="font-size:13.5px;font-weight:700;">${th.title}</span>
              <span style="font-size:11.5px;opacity:0.75;">${th.desc}</span>
            </button>`
          ).join("")}
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(themeModal);
  const syncThemePickActive = () => {
    const cur = document.documentElement.getAttribute("data-theme") || "mono";
    themeModal.querySelectorAll(".cc-theme-pick-card").forEach((c) => {
      c.classList.toggle("active", c.dataset.themePick === cur);
    });
  };
  themeModal.querySelector("#cc-theme-modal-close").addEventListener("click", () => themeModal.classList.add("hidden"));
  themeModal.addEventListener("click", (e) => { if (e.target === themeModal) themeModal.classList.add("hidden"); });
  themeModal.querySelectorAll(".cc-theme-pick-card").forEach((card) => {
    card.addEventListener("click", () => {
      const targetId = card.dataset.themePick;
      const origBtn = document.querySelector(`.cc-theme-btn[data-theme-id="${targetId}"]`);
      if (origBtn) origBtn.click();
      else document.documentElement.setAttribute("data-theme", targetId);
      syncThemePickActive();
      themeModal.classList.add("hidden");
    });
  });

  // ── 成长伴侣：记录合成产出经验 + 渲染侧边栏「本周输入/输出比」与 3 档桌宠模式 ──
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
      if (lvEl) lvEl.textContent = `🐾 Lv.${info.lv} ${info.title}`;
      if (inEl) inEl.textContent = String(weekIn);
      if (outEl) outEl.textContent = String(weekOut);
      if (fillEl) fillEl.style.width = `${info.pct}%`;
      if (modeSel) {
        const curMode = ccGenOpts.pet_mode || (ccGenOpts.pet_enabled === false ? "hidden" : "peek");
        modeSel.value = curMode;
      }
    } catch (_) {}
  }

  // 在顶部操作栏注入「✨ 选题合成台」入口按钮 + 固定顶部遮罩 + 成长伴侣卡片 + 「🎨 风格方案」弹窗按钮
  function mountStudioTrigger() {
    if (!document.querySelector(".cc-side-top-mask")) {
      const mask = document.createElement("div");
      mask.className = "cc-side-top-mask";
      mask.setAttribute("aria-hidden", "true");
      document.body.appendChild(mask);
    }
    const side = document.querySelector(".lib-settings-side");
    if (side && !side.querySelector("#cc-growth-side-card")) {
      const gCard = document.createElement("div");
      gCard.className = "ws-side-card cc-growth-card";
      gCard.id = "cc-growth-side-card";
      gCard.innerHTML = `
        <div class="cc-growth-top">
          <span id="cc-g-lv">🐾 Lv.1 见习觅食犬</span>
          <span style="font-size:11px;opacity:0.7;">本周</span>
        </div>
        <div class="cc-growth-stats">
          <div class="cc-growth-stat"><strong id="cc-g-in">0</strong><span>觅食收录</span></div>
          <div class="cc-growth-stat"><strong id="cc-g-out">0</strong><span>合成产出</span></div>
        </div>
        <div class="cc-growth-bar"><div class="cc-growth-bar-fill" id="cc-g-fill" style="width:0%"></div></div>
        <label class="ws-toggle-row" style="margin-top:2px;">
          <span style="font-size:12px;">桌宠模式</span>
          <select id="cc-pet-mode-select" class="ws-apikey-input" style="width:auto;min-width:104px;padding:3px 6px;">
            <option value="peek">轻扰（推荐）</option>
            <option value="always">陪伴常驻</option>
            <option value="hidden">极简隐身</option>
          </select>
        </label>
      `;
      gCard.querySelector("#cc-pet-mode-select").addEventListener("change", async (e) => {
        const mode = e.target.value;
        const { ccGenOpts = {} } = await chrome.storage.local.get("ccGenOpts");
        await chrome.storage.local.set({
          ccGenOpts: { ...ccGenOpts, pet_mode: mode, pet_enabled: mode !== "hidden" },
        });
      });
      side.appendChild(gCard);
      refreshGrowthCard();
      try {
        chrome.storage.onChanged.addListener((ch, area) => {
          if (area === "local" && (ch.ccLibrary || ch.ccPetGrowth || ch.ccGenOpts)) refreshGrowthCard();
        });
      } catch (_) {}
    }
    if (side && !side.querySelector("#ws-btn-theme-modal")) {
      const btnWrap = document.createElement("div");
      btnWrap.className = "ws-side-card";
      btnWrap.innerHTML = `<button type="button" id="ws-btn-theme-modal" class="ws-auth-btn" style="width:100%;justify-content:center;">🎨 风格方案</button>`;
      btnWrap.querySelector("#ws-btn-theme-modal").addEventListener("click", () => {
        syncThemePickActive();
        themeModal.classList.remove("hidden");
      });
      side.appendChild(btnWrap);
    }
    if (document.getElementById("btn-open-studio")) return;
    const controls = document.querySelector(".lib-batch-controls");
    if (!controls) return;
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.id = "btn-open-studio";
    trigger.className = "cc-studio-trigger";
    trigger.textContent = "✨ 选题合成台";
    trigger.addEventListener("click", openStudio);
    controls.appendChild(trigger);
  }
  mountStudioTrigger();
})();
