// CCbuddy · 圆形悬浮陪伴球 + 独立锚定设置面板（零偏移原地展开收起 + 四边碰撞约束 + 可视化角色/场景 + 番茄钟 + 白噪音 + 工位卡）
(function () {
  "use strict";
  if (window.__CCBuddyDeskMounted) return;
  window.__CCBuddyDeskMounted = true;

  const logic = window.CCThemeLogic || {};
  const LAYERED_EYE_ROLES = new Set(["chabit"]);
  const ORB_POS_KEY = "ccbuddy:orb_pos_v1";

  const ROLES = [
    { id: "chabit", label: "小狗 CICI" },
    { id: "chabit2", label: "小狗 CICI · 2" },
    ...Array.from({ length: 12 }, (_, i) => ({ id: `grok${i + 2}`, label: i === 0 ? "ANI · 初始" : `ANI · 时装 ${i}` })),
    ...Array.from({ length: 18 }, (_, i) => ({ id: `deepseek${i + 2}`, label: i === 0 ? "大肥鱼 · 初始" : `大肥鱼 · 时装 ${i}` })),
    ...Array.from({ length: 21 }, (_, i) => ({ id: `xiaoc${i + 1}`, label: i === 0 ? "小C · 初始" : `小C · 时装 ${i}` })),
    ...Array.from({ length: 16 }, (_, i) => ({ id: `maomao${i + 1}`, label: i === 0 ? "猫猫 · 初始" : `猫猫 · 时装 ${i}` })),
    ...Array.from({ length: 27 }, (_, i) => ({ id: `longniang${i + 1}`, label: i === 0 ? "龙娘 · 初始" : `龙娘 · 时装 ${i}` })),
    { id: "baozou1", label: "暴走 · 1" },
    { id: "baozou2", label: "暴走 · 2" },
  ];

  // ── 每日轮流解锁表：每个角色初始套第 0 天可用，之后每天解锁 1 套，5 个角色轮流解锁 ──
  const UNLOCK_DAY_MAP = (() => {
    const map = {
      chabit: 0, chabit2: 0, baozou1: 0, baozou2: 0,
      grok2: 0, deepseek2: 0, xiaoc1: 0, maomao1: 0, longniang1: 0,
    };
    const pools = [
      Array.from({ length: 11 }, (_, i) => `grok${i + 3}`),
      Array.from({ length: 17 }, (_, i) => `deepseek${i + 3}`),
      Array.from({ length: 20 }, (_, i) => `xiaoc${i + 2}`),
      Array.from({ length: 15 }, (_, i) => `maomao${i + 2}`),
      Array.from({ length: 26 }, (_, i) => `longniang${i + 2}`),
    ];
    let day = 1;
    let remaining = true;
    while (remaining) {
      remaining = false;
      for (const pool of pools) {
        if (pool.length) {
          map[pool.shift()] = day++;
          remaining = true;
        }
      }
    }
    return map;
  })();

  let installedDays = 0;
  function getUnlockDay(roleId) {
    return UNLOCK_DAY_MAP[roleId] ?? 0;
  }
  function isRoleUnlocked(roleId) {
    return installedDays >= getUnlockDay(roleId);
  }

  function assetUrl(rel) {
    if (typeof rel === "string" && /^https?:\/\//i.test(rel)) return rel;
    try {
      if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.getURL) {
        return chrome.runtime.getURL(rel);
      }
    } catch (_) {}
    return rel;
  }

  const SCENES = [
    { id: "morning", label: "清晨微光", file: assetUrl("scenes/morning.webp") },
    { id: "afternoon", label: "午后阳光", file: assetUrl("scenes/afternoon.webp") },
    { id: "dusk", label: "黄昏微光", file: assetUrl("scenes/dusk.webp") },
    { id: "night", label: "深夜台灯", file: assetUrl("scenes/night.webp") },
    { id: "rain", label: "窗外听雨", file: assetUrl("scenes/rain.webp") },
    { id: "snow", label: "冬日落雪", file: assetUrl("scenes/snow.webp") },
    { id: "spring", label: "春日书房", file: assetUrl("scenes/spring.webp") },
    { id: "wintermorning", label: "冬晨", file: assetUrl("scenes/wintermorning.webp") },
    { id: "winterafternoon", label: "冬午", file: assetUrl("scenes/winterafternoon.webp") },
    { id: "winterdusk", label: "冬暮", file: assetUrl("scenes/winterdusk.webp") },
    { id: "winternight", label: "冬夜", file: assetUrl("scenes/winternight.webp") },
  ];

  const DEFAULT_PERSONA = {
    style: "安静温柔的 Chill With You 陪伴搭子",
    clickLines: [
      "喝口水，继续按自己的节奏来就好。",
      "我在旁边陪着你呢，不用着急。",
      "先把眼前这一条整理完，已经很棒了。",
      "稍微活动一下肩膀，喝口水继续。",
    ],
    pomoStartLines: [
      "番茄钟开始了，这会儿我安静陪你。",
      "进入专注时段，我在旁边一起工位值班。",
    ],
    pomoDoneLines: [
      "这一轮专注完成了，起来伸个懒腰吧。",
      "辛苦了！刚刚的专注已经记进今天的工位记录里了。",
    ],
    wakeLines: [
      "嗯？你回来了，继续一起工作吧。",
      "刚才发了会儿呆，现在重新上线陪你。",
    ],
  };

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function pick(arr) {
    if (!Array.isArray(arr) || !arr.length) return "";
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function getRoleMeta(id) {
    return ROLES.find((r) => r.id === id) || ROLES[0];
  }

  function getSceneMeta(id) {
    return SCENES.find((s) => s.id === id) || SCENES[1];
  }

  const OUTFIT_CDN_BASE = "https://ccbuddy.mycici.top/sprites";
  const LOCAL_BUNDLED_ROLES = new Set([
    "chabit", "chabit2", "baozou1", "baozou2",
    "grok2", "deepseek2", "xiaoc1", "maomao1", "longniang1",
  ]);

  function spriteAssetUrl(roleId, filename) {
    if (LOCAL_BUNDLED_ROLES.has(roleId)) {
      return assetUrl(`sprites/${roleId}/${filename}`);
    }
    return `${OUTFIT_CDN_BASE}/${roleId}/${filename}`;
  }

  function baseSpritePath(roleId, state) {
    const isLayered = LAYERED_EYE_ROLES.has(roleId);
    if (state === "daydreaming") return spriteAssetUrl(roleId, "daydreaming.webp");
    if (state === "sleeping") return spriteAssetUrl(roleId, "sleeping.webp");
    if (state === "drinking") return spriteAssetUrl(roleId, "drinking.webp");
    return spriteAssetUrl(roleId, isLayered ? "working.webp" : "working_normal.webp");
  }

  function formatPomo(sec) {
    if (typeof logic.formatPomoTime === "function") return logic.formatPomoTime(sec);
    const safe = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function calcProgress(presetMin, sec) {
    if (typeof logic.computePomoProgress === "function") return logic.computePomoProgress(presetMin, sec);
    if (presetMin <= 0) return Math.min(100, Math.round(((sec % 1500) / 1500) * 100));
    const total = presetMin * 60;
    return Math.min(100, Math.round((Math.max(0, total - sec) / total) * 100));
  }

  let ROLE_GROUPS =
    typeof logic.groupRolesByFamily === "function"
      ? logic.groupRolesByFamily(ROLES)
      : [{ key: "all", label: "全部", roles: ROLES }];

  function rebuildRoleGroups() {
    ROLE_GROUPS =
      typeof logic.groupRolesByFamily === "function"
        ? logic.groupRolesByFamily(ROLES)
        : [{ key: "all", label: "全部", roles: ROLES }];
  }

  function findFamilyKeyForRole(roleId) {
    const found = ROLE_GROUPS.find((g) => g.roles.some((r) => r.id === roleId));
    return found ? found.key : ROLE_GROUPS[0].key;
  }

  // ── 1. 构建圆形悬浮陪伴球（独立固定坐标，绝不因展开面板而漂移） ──
  const RING_RADIUS = 53;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  const orbWrap = document.createElement("div");
  orbWrap.id = "ccb-orb-wrap";
  orbWrap.className = "ccb-orb-wrap";
  orbWrap.setAttribute("aria-label", "陪伴老铁悬浮球");
  orbWrap.innerHTML = `
    <div id="ccb-stage-bubble" class="ccb-stage-bubble" aria-live="polite"></div>
    <div id="ccb-orb-shell" class="ccb-orb-shell" role="button" tabindex="0" title="按住拖动 · 轻点互动喝水" aria-label="轻点与宠物互动，按住拖动位置">
      <svg class="ccb-orb-ring-svg" viewBox="0 0 112 112" aria-hidden="true">
        <circle class="ccb-orb-ring-track" cx="56" cy="56" r="${RING_RADIUS}"></circle>
        <circle id="ccb-orb-ring-fill" class="ccb-orb-ring-fill" cx="56" cy="56" r="${RING_RADIUS}" stroke-dasharray="${RING_CIRCUMFERENCE}" stroke-dashoffset="${RING_CIRCUMFERENCE}"></circle>
      </svg>
      <div class="ccb-orb-stage">
        <img id="ccb-stage-bg" class="ccb-stage-bg" src="${assetUrl("scenes/afternoon.webp")}" alt="老铁场景" draggable="false">
        <div class="ccb-pet-sprite-wrap">
          <img id="ccb-pet-img" class="ccb-stage-pet-img" src="${assetUrl("sprites/chabit/working.webp")}" alt="陪伴老铁" draggable="false">
          <img id="ccb-pet-eye-overlay" class="ccb-pet-eye-overlay" src="${assetUrl("sprites/chabit/eye_normal.webp")}" alt="" draggable="false">
        </div>
      </div>
      <button id="ccb-orb-hide" class="ccb-orb-hide-btn" type="button" title="暂时隐藏悬浮球" aria-label="暂时隐藏悬浮球">×</button>
    </div>
    <button id="ccb-toggle-expand" class="ccb-orb-toggle-btn" type="button" aria-expanded="false" title="展开或收起老铁设置">
      <span id="ccb-orb-timer" class="ccb-orb-toggle-timer hidden">25:00</span>
      <span id="ccb-toggle-label">展开</span>
      <span class="ccb-orb-toggle-chevron" aria-hidden="true">▾</span>
    </button>
  `;
  document.body.appendChild(orbWrap);

  const audioCatalog = window.CCAudioCatalog || null;
  const PANEL_TAB_KEY = "ccbuddy:panel_tab_v1";
  const AUDIO_VOL_KEY = "ccbuddy:audio_vol_v2";

  // ── 2. 构建独立锚定的浮动设置面板（顶部固定番茄钟 + 3 个标签页：专注与声音 / 场景与换装 / AI 定制） ──
  const panel = document.createElement("aside");
  panel.id = "ccb-desk-drawer";
  panel.className = "ccb-desk-panel hidden";
  panel.setAttribute("aria-label", "老铁设置面板");
  panel.innerHTML = `
    <div class="ccb-desk-head">
      <div class="ccb-desk-head-left">
        <span class="ccb-desk-title">赛博老铁</span>
        <span class="ccb-desk-sep" aria-hidden="true">·</span>
        <span id="ccb-state-pill" class="ccb-desk-state">专注陪伴</span>
      </div>
      <span class="ccb-card-meta" style="font-size:11px;opacity:0.72;">Alt+P 老板键</span>
      <button id="ccb-desk-close" class="ccb-desk-close" type="button" title="收起面板" aria-label="收起面板">×</button>
    </div>

    <div class="ccb-pomo-track" aria-hidden="true">
      <div id="ccb-pomo-progress" class="ccb-pomo-progress"></div>
    </div>

    <div class="ccb-mini-bar">
      <div id="ccb-pomo-time" class="ccb-pomo-time">25:00</div>
      <div class="ccb-mini-actions">
        <button id="ccb-pomo-start" class="ccb-btn primary" type="button">开始</button>
        <button id="ccb-pomo-reset" class="ccb-btn" type="button">重置</button>
        <button id="ccb-open-card" class="ccb-btn" type="button" title="生成赛博老铁工位卡">生成老铁卡</button>
      </div>
    </div>

    <div class="ccb-panel-tabs" role="tablist" aria-label="设置面板分区">
      <button class="ccb-panel-tab active" data-panel-tab="focus" role="tab" aria-selected="true" aria-controls="ccb-tab-focus" type="button">专注与声音</button>
      <button class="ccb-panel-tab" data-panel-tab="dress" role="tab" aria-selected="false" aria-controls="ccb-tab-dress" type="button">场景与换装</button>
      <button class="ccb-panel-tab" data-panel-tab="ai" role="tab" aria-selected="false" aria-controls="ccb-tab-ai" type="button">AI 定制</button>
    </div>

    <div id="ccb-expand-body" class="ccb-expand-body">
      <section id="ccb-tab-focus" class="ccb-tab-pane active" role="tabpanel" data-tab-pane="focus">
        <div class="ccb-card">
          <div class="ccb-card-title">
            <span>番茄计时</span>
            <span id="ccb-focus-summary" class="ccb-card-meta">今日 0 番茄 · 0 分钟</span>
          </div>
          <div id="ccb-pomo-presets" class="ccb-pomo-presets">
            <button class="ccb-pill" data-min="15" type="button">15m</button>
            <button class="ccb-pill active" data-min="25" type="button">25m</button>
            <button class="ccb-pill" data-min="45" type="button">45m</button>
            <button class="ccb-pill" data-min="0" type="button">正计时</button>
          </div>
          <div class="ccb-row" style="margin-top:4px;">
            <input id="ccb-pomo-custom-min" class="ccb-input" type="number" min="1" max="180" placeholder="自定义分钟 (1-180)" aria-label="自定义专注分钟数">
            <button id="ccb-pomo-custom-apply" class="ccb-btn" type="button">设为专注时长</button>
          </div>
        </div>

        <div class="ccb-card">
          <div class="ccb-card-title">
            <span>Lo-Fi 音乐</span>
            <div class="ccb-title-right">
              <span id="ccb-music-now" class="ccb-card-meta">10 首无版权 · 点击即播</span>
              <button id="ccb-noise-mute" class="ccb-btn ghost hidden" type="button">全部静音</button>
            </div>
          </div>
          <div class="ccb-vol-bar">
            <span class="ccb-vol-label">音乐音量</span>
            <input id="ccb-music-vol" type="range" min="0" max="100" value="75" aria-label="Lo-Fi 音乐音量">
            <span id="ccb-music-vol-val" class="ccb-noise-vol">75%</span>
          </div>
          <div id="ccb-music-player" class="ccb-seek-bar is-idle" aria-label="音乐进度控制">
            <button id="ccb-music-toggle-play" class="ccb-seek-play-btn" type="button" disabled aria-label="暂停或继续播放" title="暂停 / 继续">▶</button>
            <span id="ccb-music-cur" class="ccb-seek-time">0:00</span>
            <input id="ccb-music-seek" type="range" min="0" max="100" step="0.1" value="0" disabled aria-label="调整音乐播放进度">
            <span id="ccb-music-dur" class="ccb-seek-time">0:00</span>
          </div>
          <div id="ccb-lofi-grid" class="ccb-disc-grid" role="radiogroup" aria-label="选择 Lo-Fi 音乐碟片"></div>
        </div>

        <div class="ccb-card">
          <div class="ccb-card-title">
            <span>环境白噪音</span>
            <span id="ccb-ambient-now" class="ccb-card-meta">10 种音效 · 单选播放</span>
          </div>
          <div class="ccb-vol-bar">
            <span class="ccb-vol-label">音效音量</span>
            <input id="ccb-ambient-vol" type="range" min="0" max="100" value="70" aria-label="环境白噪音音量">
            <span id="ccb-ambient-vol-val" class="ccb-noise-vol">70%</span>
          </div>
          <div id="ccb-ambient-grid" class="ccb-disc-grid" role="radiogroup" aria-label="选择环境白噪音"></div>
        </div>
      </section>

      <section id="ccb-tab-dress" class="ccb-tab-pane" role="tabpanel" data-tab-pane="dress">
        <div class="ccb-card ccb-card-dress">
          <div class="ccb-card-title">
            <span>形象与场景</span>
            <span id="ccb-current-role-label" class="ccb-card-meta">小狗 CICI</span>
          </div>
          <select id="ccb-role-select" class="ccb-sr-only" aria-label="选择宠物形象"></select>
          <select id="ccb-scene-select" class="ccb-sr-only" aria-label="选择老铁场景"></select>

          <div class="ccb-picker-label">
            <span>天气与场景</span>
            <span id="ccb-current-scene-label">午后阳光</span>
          </div>
          <label class="ccb-toggle-line ccb-toggle-compact">
            <span>天气按本地时间自动切换</span>
            <input id="ccb-scene-auto-sw" type="checkbox">
          </label>
          <div id="ccb-scene-strip" class="ccb-scene-strip" role="radiogroup" aria-label="选择老铁场景"></div>

          <div class="ccb-picker-label" style="margin-top:2px;">
            <span>陪伴老铁与换装</span>
            <span id="ccb-family-count"></span>
          </div>
          <label class="ccb-toggle-line ccb-toggle-compact">
            <span>固定角色随机换装</span>
            <input id="ccb-outfit-auto-sw" type="checkbox">
          </label>
          <div id="ccb-family-tabs" class="ccb-family-tabs" role="tablist" aria-label="角色系列"></div>
          <div id="ccb-role-grid" class="ccb-role-grid" role="radiogroup" aria-label="选择老铁形象"></div>

          <label class="ccb-toggle-line">
            <span>外部网页同步显示老铁</span>
            <input id="ccb-web-pet-toggle" type="checkbox">
          </label>
        </div>
      </section>

      <section id="ccb-tab-ai" class="ccb-tab-pane" role="tabpanel" data-tab-pane="ai">
        <div class="ccb-card">
          <div class="ccb-card-title">
            <span>AI 定制台词风格</span>
            <span class="ccb-card-meta">BYOK / Grok</span>
          </div>
          <div class="ccb-row">
            <input id="ccb-persona-input" class="ccb-input" type="text" placeholder="例：克制温柔的写作搭子…" aria-label="输入定制宠物台词风格">
            <button id="ccb-persona-gen" class="ccb-btn primary" type="button">生成</button>
          </div>
          <div class="ccb-style-presets" id="ccb-style-presets" aria-label="快捷风格预设">
            <button type="button" class="ccb-style-chip" data-style="安静温柔的 Chill With You 写作搭子">温柔写作</button>
            <button type="button" class="ccb-style-chip" data-style="嘴硬心软的毒舌代码督促官">毒舌督促</button>
            <button type="button" class="ccb-style-chip" data-style="深夜电台风治愈系陪读主播">深夜电台</button>
            <button type="button" class="ccb-style-chip" data-style="元气满满的二次元赛博老铁">元气老铁</button>
          </div>
          <div id="ccb-persona-status" class="ccb-status-note">当前风格：安静温柔的 Chill With You 陪伴搭子</div>
        </div>

        <div class="ccb-card">
          <div class="ccb-card-title">
            <span>今日工位记录与导出</span>
            <span class="ccb-card-meta">PNG 卡片</span>
          </div>
          <div class="ccb-status-note">一键生成包含今日灵感收录、产出统计与当前老铁场景的分享卡片。</div>
          <div class="ccb-row">
            <button id="ccb-open-card-tab" class="ccb-btn primary" style="flex:1" type="button">生成老铁卡</button>
            <button id="ccb-open-analytics-tab" class="ccb-btn" type="button">专注统计</button>
          </div>
        </div>
      </section>
    </div>
  `;
  document.body.appendChild(panel);

  // 老铁卡弹窗（支持 4 套 CCbd 风格切换 + 复制图片 + 下载 PNG）
  const cardModal = document.createElement("div");
  cardModal.id = "ccb-card-modal";
  cardModal.className = "ccb-card-modal hidden";
  cardModal.innerHTML = `
    <div class="ccb-card-dialog" role="dialog" aria-modal="true" aria-label="CCbuddy 赛博老铁卡">
      <div class="ccb-desk-head">
        <span class="ccb-desk-title">CCbuddy 赛博老铁卡</span>
        <button id="ccb-card-close" class="ccb-desk-close" type="button" aria-label="关闭">×</button>
      </div>
      <div class="ccb-pomo-presets" id="ccb-card-themes" style="margin-bottom:4px;">
        <button class="ccb-pill active" data-card-theme="dark" type="button">暗夜工位</button>
        <button class="ccb-pill" data-card-theme="mono" type="button">极简黑白</button>
        <button class="ccb-pill" data-card-theme="anime" type="button">动漫风</button>
        <button class="ccb-pill" data-card-theme="warm" type="button">温润纸感</button>
      </div>
      <canvas id="ccb-card-canvas" width="1200" height="675" style="display:none"></canvas>
      <img id="ccb-card-preview" class="ccb-card-preview" alt="老铁卡预览">
      <div class="ccb-row">
        <button id="ccb-card-copy" class="ccb-btn" style="flex:1" type="button">复制图片</button>
        <button id="ccb-card-download" class="ccb-btn primary" style="flex:1" type="button">下载 PNG</button>
        <button id="ccb-card-close-btn" class="ccb-btn" type="button">关闭</button>
      </div>
    </div>
  `;
  document.body.appendChild(cardModal);

  // 隐藏态召回按钮
  const fabBtn = document.createElement("button");
  fabBtn.id = "ccb-desk-fab";
  fabBtn.type = "button";
  fabBtn.className = "ccb-desk-fab hidden";
  fabBtn.setAttribute("aria-label", "显示陪伴悬浮球");
  fabBtn.innerHTML = `
    <img id="ccb-fab-avatar" class="ccb-desk-fab-avatar" src="${assetUrl("sprites/chabit/working.webp")}" alt="">
    <span>陪伴老铁</span>
    <span id="ccb-fab-timer" class="ccb-desk-fab-timer hidden"></span>
  `;
  document.body.appendChild(fabBtn);

  // ── 3. 状态变量与元素引用 ──
  const $ = (id) => document.getElementById(id);
  const orbShell = $("ccb-orb-shell");
  const orbRingFill = $("ccb-orb-ring-fill");
  const orbTimerEl = $("ccb-orb-timer");
  const toggleBtn = $("ccb-toggle-expand");
  const toggleLabel = $("ccb-toggle-label");
  const roleSel = $("ccb-role-select");
  const sceneSel = $("ccb-scene-select");
  const petImg = $("ccb-pet-img");
  const eyeOverlay = $("ccb-pet-eye-overlay");
  const stageBg = $("ccb-stage-bg");
  const bubbleEl = $("ccb-stage-bubble");
  const statePill = $("ccb-state-pill");
  const progressBar = $("ccb-pomo-progress");
  const sceneStrip = $("ccb-scene-strip");
  const familyTabsEl = $("ccb-family-tabs");
  const roleGridEl = $("ccb-role-grid");
  const roleLabelEl = $("ccb-current-role-label");
  const sceneLabelEl = $("ccb-current-scene-label");
  const familyCountEl = $("ccb-family-count");
  const muteAllBtn = $("ccb-noise-mute");
  const fabAvatar = $("ccb-fab-avatar");
  const fabTimer = $("ccb-fab-timer");

  ROLES.forEach((r) => {
    const opt = document.createElement("option");
    opt.value = r.id;
    opt.textContent = r.label;
    roleSel.appendChild(opt);
  });
  SCENES.forEach((s) => {
    const opt = document.createElement("option");
    opt.value = s.id;
    opt.textContent = s.label;
    sceneSel.appendChild(opt);
  });

  let currentRole = "chabit";
  let currentFamily = "chabit";
  let currentScene = "afternoon";
  let petState = "daydreaming";
  let persona = { ...DEFAULT_PERSONA };
  let focusStats = { date: todayKey(), pomos: 0, minutes: 0, totalPomos: 0, totalMinutes: 0 };

  let lastInteractAt = Date.now();
  let bubbleTimer = 0;
  let drinkTimer = 0;
  let blinkTimer = 0;

  let pomoPresetMin = 25;
  let pomoSec = 25 * 60;
  let pomoRunning = false;
  let pomoInterval = 0;

  let panelOpen = false;
  let orbLeft = 0;
  let orbTop = 0;

  // ── 四边吸边缩进（上/下/左/右均可）：移开立刻缩进成统一小条，与悬浮球大小无关 ──
  const DOCK_SNAP = 32;
  let dockSide = ""; // "" | "left" | "right" | "top" | "bottom"
  let dockTimer = 0;
  let orbHovering = false;
  let lastUndockAt = 0;

  const STATE_LABEL = {
    working: "专注陪伴",
    daydreaming: "发呆中",
    sleeping: "打盹中",
    drinking: "喝口水中",
  };

  // ── 4. 悬浮球坐标定位（四边碰撞约束 + 独立面板自动避让，绝不偏移球体） ──
  function getOrbDims() {
    const rect = orbWrap.getBoundingClientRect();
    return {
      width: rect.width || 112,
      height: rect.height || 124,
    };
  }

  function applyOrbPosition(nextLeft, nextTop, persist) {
    const { width, height } = getOrbDims();
    const clampFn = logic.clampFloatingRect;
    const clamped =
      typeof clampFn === "function"
        ? clampFn({
            left: nextLeft,
            top: nextTop,
            width,
            height,
            viewportW: window.innerWidth,
            viewportH: window.innerHeight,
            margin: 10,
          })
        : {
            left: Math.max(10, Math.min(window.innerWidth - width - 10, nextLeft)),
            top: Math.max(10, Math.min(window.innerHeight - height - 10, nextTop)),
          };
    orbLeft = clamped.left;
    orbTop = clamped.top;
    orbWrap.style.left = `${orbLeft}px`;
    orbWrap.style.top = `${orbTop}px`;
    if (orbWrap.classList.contains("is-docked")) applyDockVisual(true);

    // Keep speech bubble inside viewport
    bubbleEl.classList.toggle("is-below", orbTop < 100);
    bubbleEl.classList.toggle("is-left", orbLeft < 180);

    if (persist) {
      try {
        window.localStorage.setItem(ORB_POS_KEY, JSON.stringify({ left: orbLeft, top: orbTop, dock: dockSide }));
      } catch (_) {}
    }
    if (panelOpen) {
      positionPanelRelativeToOrb();
    }
  }

  function syncDockedOrbCoords() {
    if (!dockSide) return;
    const { width, height } = getOrbDims();
    if (dockSide === "left") {
      orbLeft = 8;
    } else if (dockSide === "right") {
      orbLeft = Math.max(8, window.innerWidth - width - 8);
    } else if (dockSide === "top") {
      orbTop = 8;
    } else if (dockSide === "bottom") {
      orbTop = Math.max(8, window.innerHeight - height - 8);
    }
    const clamped = clampOrbPosition(orbLeft, orbTop);
    orbLeft = clamped.left;
    orbTop = clamped.top;
  }

  function applyDockVisual(docked) {
    const on = Boolean(docked && dockSide);
    orbWrap.classList.toggle("is-docked", on);
    orbWrap.dataset.dock = on ? dockSide : "";
    if (!on) {
      syncDockedOrbCoords();
      orbWrap.style.left = `${orbLeft}px`;
      orbWrap.style.top = `${orbTop}px`;
      return;
    }
    const { width, height } = getOrbDims();
    if (dockSide === "left") {
      orbWrap.style.left = "0px";
      orbWrap.style.top = `${Math.max(12, Math.min(window.innerHeight - 76, orbTop + height / 2 - 32))}px`;
    } else if (dockSide === "right") {
      orbWrap.style.left = `${window.innerWidth - 24}px`;
      orbWrap.style.top = `${Math.max(12, Math.min(window.innerHeight - 76, orbTop + height / 2 - 32))}px`;
    } else if (dockSide === "top") {
      orbWrap.style.left = `${Math.max(12, Math.min(window.innerWidth - 76, orbLeft + width / 2 - 32))}px`;
      orbWrap.style.top = "0px";
    } else if (dockSide === "bottom") {
      orbWrap.style.left = `${Math.max(12, Math.min(window.innerWidth - 76, orbLeft + width / 2 - 32))}px`;
      orbWrap.style.top = `${window.innerHeight - 24}px`;
    }
  }

  function updateDockSideFromPosition() {
    const { width, height } = getOrbDims();
    const dLeft = orbLeft;
    const dRight = window.innerWidth - (orbLeft + width);
    const dTop = orbTop;
    const dBottom = window.innerHeight - (orbTop + height);
    const min = Math.min(dLeft, dRight, dTop, dBottom);
    if (min > DOCK_SNAP) {
      dockSide = "";
    } else if (min === dLeft) {
      dockSide = "left";
    } else if (min === dRight) {
      dockSide = "right";
    } else if (min === dTop) {
      dockSide = "top";
    } else {
      dockSide = "bottom";
    }
  }

  function undockOrb() {
    clearTimeout(dockTimer);
    lastUndockAt = Date.now();
    applyDockVisual(false);
  }

  function scheduleDock(delay) {
    clearTimeout(dockTimer);
    if (!dockSide) return;
    const sinceUndock = Date.now() - lastUndockAt;
    const minCooldown = sinceUndock < 320 ? 320 - sinceUndock : 0;
    const ms = Math.max(delay == null ? 240 : delay, minCooldown);
    dockTimer = setTimeout(() => {
      if (!orbHovering && !panelOpen && !dragging && !orbWrap.classList.contains("hidden")) {
        applyDockVisual(true);
      }
    }, ms);
  }

  function positionPanelRelativeToOrb() {
    if (orbWrap.classList.contains("hidden")) return;
    const orbRect = orbWrap.getBoundingClientRect();
    const calcFn = logic.computeOrbPopoverRect;
    const targetW = 416;
    const layout =
      typeof calcFn === "function"
        ? calcFn({
            orbRect,
            panelWidth: targetW,
            viewportW: window.innerWidth,
            viewportH: window.innerHeight,
            gap: 10,
            margin: 10,
          })
        : {
            placement: orbRect.top > window.innerHeight / 2 ? "above" : "below",
            left: Math.max(10, Math.min(window.innerWidth - targetW - 10, orbRect.right - targetW)),
            anchorY: orbRect.top > window.innerHeight / 2 ? "bottom" : "top",
            offsetY: orbRect.top > window.innerHeight / 2 ? window.innerHeight - orbRect.top + 10 : orbRect.bottom + 10,
            maxHeight: Math.min(710, window.innerHeight - 150),
            width: Math.min(targetW, window.innerWidth - 20),
          };

    panel.style.width = `${layout.width}px`;
    panel.style.left = `${layout.left}px`;
    panel.style.right = "auto";
    if (layout.anchorY === "top") {
      panel.style.top = `${layout.offsetY}px`;
      panel.style.bottom = "auto";
    } else {
      panel.style.top = "auto";
      panel.style.bottom = `${layout.offsetY}px`;
    }
    panel.style.maxHeight = `${Math.min(710, layout.maxHeight)}px`;
  }

  function setPanelOpen(nextOpen) {
    panelOpen = Boolean(nextOpen);
    panel.classList.toggle("hidden", !panelOpen);
    toggleBtn.classList.toggle("is-open", panelOpen);
    toggleBtn.setAttribute("aria-expanded", String(panelOpen));
    toggleLabel.textContent = panelOpen ? "收起" : "展开";
    if (panelOpen) {
      undockOrb();
      positionPanelRelativeToOrb();
    } else {
      scheduleDock(1500);
    }
  }

  function showOrb() {
    orbWrap.classList.remove("hidden");
    fabBtn.classList.add("hidden");
    applyOrbPosition(orbLeft, orbTop, false);
    lastInteractAt = Date.now();
  }

  function hideOrb() {
    setPanelOpen(false);
    orbWrap.classList.add("hidden");
    fabBtn.classList.remove("hidden");
  }

  function initOrbPosition() {
    const startHidden = window.innerWidth <= 640;
    if (startHidden) {
      orbWrap.classList.add("hidden");
      fabBtn.classList.remove("hidden");
    }
    let saved = null;
    try {
      const raw = window.localStorage.getItem(ORB_POS_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (_) {}

    const defaultLeft = window.innerWidth - 112 - 20;
    const defaultTop = window.innerHeight - 124 - 20;
    orbLeft = saved && Number.isFinite(saved.left) ? saved.left : defaultLeft;
    orbTop = saved && Number.isFinite(saved.top) ? saved.top : defaultTop;
    dockSide = saved && ["left", "right", "top", "bottom"].includes(saved.dock) ? saved.dock : "";

    if (!startHidden) {
      applyOrbPosition(orbLeft, orbTop, false);
      if (dockSide) scheduleDock(0);
    }
  }

  orbWrap.addEventListener("mouseenter", () => {
    orbHovering = true;
    clearTimeout(dockTimer);
    if (dockSide && orbWrap.classList.contains("is-docked")) undockOrb();
  });
  orbWrap.addEventListener("mouseleave", () => {
    orbHovering = false;
    scheduleDock(240);
  });

  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    lastInteractAt = Date.now();
    setPanelOpen(!panelOpen);
  });

  $("ccb-desk-close").addEventListener("click", () => {
    setPanelOpen(false);
  });

  $("ccb-orb-hide").addEventListener("click", (e) => {
    e.stopPropagation();
    hideOrb();
  });

  window.addEventListener("resize", () => {
    if (!orbWrap.classList.contains("hidden")) {
      syncDockedOrbCoords();
      applyOrbPosition(orbLeft, orbTop, false);
    }
  });

  // ── 5. 悬浮球拖拽 & 轻点互动（拖拽移动球，短按轻点喝水，与展开/收起完全分离） ──
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let dragOriginLeft = 0;
  let dragOriginTop = 0;

  function triggerPetInteraction() {
    lastInteractAt = Date.now();
    if (petState === "sleeping") {
      setPetState(pomoRunning ? "working" : "daydreaming");
      showBubble(pick(persona.wakeLines || DEFAULT_PERSONA.wakeLines));
      return;
    }
    setPetState("drinking");
    showBubble(pick(persona.clickLines || DEFAULT_PERSONA.clickLines));
    clearTimeout(drinkTimer);
    drinkTimer = setTimeout(() => {
      if (petState === "drinking") setPetState(pomoRunning ? "working" : "daydreaming");
    }, 3000);
  }

  orbShell.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    clearTimeout(dockTimer);
    dragOriginLeft = orbLeft;
    dragOriginTop = orbTop;
    try { orbShell.setPointerCapture(e.pointerId); } catch (_) {}
  });

  orbShell.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!moved && Math.hypot(dx, dy) > 5) {
      moved = true;
      orbWrap.classList.add("is-dragging");
      orbWrap.classList.remove("is-docked");
    }
    if (moved) {
      applyOrbPosition(dragOriginLeft + dx, dragOriginTop + dy, false);
    }
  });

  orbShell.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    orbWrap.classList.remove("is-dragging");
    try { orbShell.releasePointerCapture(e.pointerId); } catch (_) {}
    if (moved) {
      updateDockSideFromPosition();
      if (dockSide && panelOpen) setPanelOpen(false);
      applyOrbPosition(orbLeft, orbTop, true);
      scheduleDock(1000);
    } else {
      triggerPetInteraction();
      scheduleDock(2500);
    }
  });

  orbShell.addEventListener("pointercancel", (e) => {
    if (!dragging) return;
    dragging = false;
    orbWrap.classList.remove("is-dragging");
    try { orbShell.releasePointerCapture(e.pointerId); } catch (_) {}
    if (moved) {
      updateDockSideFromPosition();
      if (dockSide && panelOpen) setPanelOpen(false);
      applyOrbPosition(orbLeft, orbTop, true);
      scheduleDock(1000);
    }
  });

  orbShell.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerPetInteraction();
    }
  });

  // ── 6. 可视化场景 & 角色选择器渲染 ──
  function renderSceneStrip() {
    sceneStrip.innerHTML = "";
    SCENES.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ccb-scene-thumb" + (s.id === currentScene ? " active" : "");
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(s.id === currentScene));
      btn.setAttribute("aria-label", s.label);
      btn.dataset.scene = s.id;
      btn.innerHTML = `<img src="${s.file}" alt="${s.label}" loading="lazy"><span>${s.label}</span>`;
      btn.addEventListener("click", () => applyScene(s.id, true));
      sceneStrip.appendChild(btn);
    });
  }

  function renderFamilyTabs() {
    familyTabsEl.innerHTML = "";
    ROLE_GROUPS.forEach((group) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "ccb-family-tab" + (group.key === currentFamily ? " active" : "");
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(group.key === currentFamily));
      tab.textContent = group.label;
      tab.addEventListener("click", () => {
        currentFamily = group.key;
        renderFamilyTabs();
        renderRoleGrid();
      });
      familyTabsEl.appendChild(tab);
    });
  }

  function renderRoleGrid() {
    const group = ROLE_GROUPS.find((g) => g.key === currentFamily) || ROLE_GROUPS[0];
    const unlockedInGroup = group.roles.filter((r) => isRoleUnlocked(r.id)).length;
    if (familyCountEl) {
      familyCountEl.textContent = `已安装 ${installedDays} 天 · 解锁 ${unlockedInGroup}/${group.roles.length}`;
    }
    roleGridEl.innerHTML = "";
    group.roles.forEach((r) => {
      const unlocked = isRoleUnlocked(r.id);
      const needDay = getUnlockDay(r.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ccb-role-tile" + (r.id === currentRole ? " active" : "") + (unlocked ? "" : " locked");
      if (!unlocked) btn.style.opacity = "0.45";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(r.id === currentRole));
      btn.setAttribute("aria-label", unlocked ? r.label : `${r.label}（安装第 ${needDay} 天解锁）`);
      btn.title = unlocked ? r.label : `${r.label} · 安装满 ${needDay} 天解锁（还差 ${Math.max(1, needDay - installedDays)} 天）`;
      const thumbSrc = baseSpritePath(r.id, "working");
      const shortName = unlocked ? (r.label.replace(/^.*?·\s*/, "") || r.label) : `🔒 第${needDay}天`;
      btn.innerHTML = `<img src="${thumbSrc}" alt="" loading="lazy"><span>${shortName}</span>`;
      btn.addEventListener("click", () => {
        if (!unlocked) {
          showBubble(`这套服装将在安装第 ${needDay} 天解锁（还差 ${Math.max(1, needDay - installedDays)} 天）`, 3200);
          return;
        }
        applyRole(r.id, true);
      });
      roleGridEl.appendChild(btn);
    });
  }

  function applyRole(roleId, persist) {
    currentRole = getRoleMeta(roleId).id;
    currentFamily = findFamilyKeyForRole(currentRole);
    roleSel.value = currentRole;
    if (roleLabelEl) roleLabelEl.textContent = getRoleMeta(currentRole).label;
    if (fabAvatar) fabAvatar.src = baseSpritePath(currentRole, "working");
    setPetState(petState);
    renderFamilyTabs();
    renderRoleGrid();
    if (persist) chrome.storage.local.set({ ccBuddyPetRole: currentRole });
  }

  function applyScene(sceneId, persist) {
    const s = getSceneMeta(sceneId);
    currentScene = s.id;
    sceneSel.value = currentScene;
    stageBg.src = s.file;
    if (sceneLabelEl) sceneLabelEl.textContent = s.label;
    sceneStrip.querySelectorAll(".ccb-scene-thumb").forEach((btn) => {
      const active = btn.dataset.scene === currentScene;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    if (persist) chrome.storage.local.set({ ccBuddyScene: currentScene });
  }

  renderSceneStrip();
  renderFamilyTabs();
  renderRoleGrid();

  // ── 7. 状态机与分层眨眼逻辑 ──
  function setPetState(next) {
    petState = next;
    petImg.src = baseSpritePath(currentRole, next);
    const isLayered = LAYERED_EYE_ROLES.has(currentRole);
    if (isLayered && next === "working") {
      eyeOverlay.src = assetUrl(`sprites/${currentRole}/eye_normal.webp`);
      eyeOverlay.style.display = "block";
    } else {
      eyeOverlay.style.display = "none";
    }
    statePill.textContent = STATE_LABEL[next] || "安静陪伴";
  }

  function showBubble(text, ms = 4200) {
    if (!text) return;
    if (orbWrap.classList.contains("is-docked")) {
      undockOrb();
      scheduleDock(ms + 600);
    }
    bubbleEl.textContent = text;
    bubbleEl.classList.add("show");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubbleEl.classList.remove("show"), ms);
  }

  function scheduleBlink() {
    clearTimeout(blinkTimer);
    const delay = 3200 + Math.random() * 3200;
    blinkTimer = setTimeout(() => {
      if (petState === "working" && !orbWrap.classList.contains("hidden")) {
        if (LAYERED_EYE_ROLES.has(currentRole)) {
          eyeOverlay.src = spriteAssetUrl(currentRole, "eye_closed.webp");
          setTimeout(() => {
            if (petState === "working" && LAYERED_EYE_ROLES.has(currentRole)) {
              eyeOverlay.src = spriteAssetUrl(currentRole, "eye_normal.webp");
            }
          }, 150);
        } else {
          petImg.src = spriteAssetUrl(currentRole, "working_closed.webp");
          setTimeout(() => {
            if (petState === "working" && !LAYERED_EYE_ROLES.has(currentRole)) {
              petImg.src = spriteAssetUrl(currentRole, "working_normal.webp");
            }
          }, 150);
        }
      }
      scheduleBlink();
    }, delay);
  }
  scheduleBlink();

  // 屏幕失焦计时：未开番茄钟且窗口失焦/切走超过 120 秒进入 sleeping，回到焦点自动醒来
  let blurredSince = 0;
  function markBlurred() {
    if (!blurredSince) blurredSince = Date.now();
  }
  function markFocused() {
    blurredSince = 0;
    if (petState === "sleeping") {
      setPetState(pomoRunning ? "working" : "daydreaming");
    }
  }
  window.addEventListener("blur", markBlurred);
  window.addEventListener("focus", markFocused);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) markBlurred();
    else markFocused();
  });

  setInterval(() => {
    if (pomoRunning || petState === "drinking") return;
    if (blurredSince && (Date.now() - blurredSince) / 1000 >= 120 && petState !== "sleeping") {
      setPetState("sleeping");
    }
  }, 5000);

  // ── 8. 面板 3 标签切换 + Chill With You 风格 CD 碟片音频引擎（10 首无版权 Lo-Fi + 10 种柔和环境音效） ──
  let activePanelTab = "focus";
  try {
    const savedTab = window.localStorage.getItem(PANEL_TAB_KEY);
    activePanelTab = audioCatalog ? audioCatalog.resolvePanelTab(savedTab) : (savedTab || "focus");
  } catch (_) {}

  function setPanelTab(tabId, persist) {
    activePanelTab = audioCatalog ? audioCatalog.resolvePanelTab(tabId) : tabId;
    panel.querySelectorAll(".ccb-panel-tab").forEach((btn) => {
      const isAct = btn.dataset.panelTab === activePanelTab;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
    });
    panel.querySelectorAll(".ccb-tab-pane").forEach((pane) => {
      pane.classList.toggle("active", pane.dataset.tabPane === activePanelTab);
    });
    const scrollBody = $("ccb-expand-body");
    if (scrollBody) scrollBody.scrollTop = 0;
    if (persist) {
      try { window.localStorage.setItem(PANEL_TAB_KEY, activePanelTab); } catch (_) {}
    }
  }

  panel.querySelectorAll(".ccb-panel-tab").forEach((btn) => {
    btn.addEventListener("click", () => setPanelTab(btn.dataset.panelTab, true));
  });
  setPanelTab(activePanelTab, false);

  let savedVols = { music: 75, ambient: 70 };
  try {
    const rawVol = window.localStorage.getItem(AUDIO_VOL_KEY);
    if (rawVol) {
      const parsed = JSON.parse(rawVol);
      if (parsed && Number.isFinite(parsed.music)) savedVols.music = parsed.music;
      if (parsed && Number.isFinite(parsed.ambient)) savedVols.ambient = parsed.ambient;
    }
  } catch (_) {}

  const lofiGridEl = $("ccb-lofi-grid");
  const ambientGridEl = $("ccb-ambient-grid");
  const musicVolInput = $("ccb-music-vol");
  const musicVolVal = $("ccb-music-vol-val");
  const ambientVolInput = $("ccb-ambient-vol");
  const ambientVolVal = $("ccb-ambient-vol-val");
  const musicNowEl = $("ccb-music-now");
  const ambientNowEl = $("ccb-ambient-now");
  const musicPlayerEl = $("ccb-music-player");
  const musicTogglePlayBtn = $("ccb-music-toggle-play");
  const musicSeekInput = $("ccb-music-seek");
  const musicCurEl = $("ccb-music-cur");
  const musicDurEl = $("ccb-music-dur");
  let isSeekingMusic = false;

  const fmtTime = (sec) => (audioCatalog && typeof audioCatalog.formatDuration === "function" ? audioCatalog.formatDuration(sec) : "0:00");

  function syncMusicProgressUI(prog) {
    if (!musicPlayerEl || !musicSeekInput || !musicTogglePlayBtn || !musicCurEl || !musicDurEl) return;
    const active = Boolean(prog && prog.trackId);
    musicPlayerEl.classList.toggle("is-idle", !active);
    musicTogglePlayBtn.disabled = !active;
    musicTogglePlayBtn.textContent = active && !prog.paused ? "⏸" : "▶";
    musicTogglePlayBtn.setAttribute("aria-label", active && !prog.paused ? "暂停音乐" : "继续播放音乐");

    const dur = active && Number.isFinite(prog.duration) && prog.duration > 0 ? prog.duration : 0;
    const cur = active && Number.isFinite(prog.currentTime) ? prog.currentTime : 0;
    musicSeekInput.disabled = !active || dur <= 0;
    if (!isSeekingMusic) {
      musicSeekInput.max = dur > 0 ? String(dur) : "100";
      musicSeekInput.value = dur > 0 ? String(Math.min(dur, cur)) : "0";
      musicCurEl.textContent = fmtTime(cur);
    }
    musicDurEl.textContent = fmtTime(dur);

    if (lofiGridEl) {
      const playingTile = lofiGridEl.querySelector(".ccb-disc-tile.is-playing");
      if (playingTile) playingTile.classList.toggle("is-paused", Boolean(prog && prog.paused));
    }
  }

  const audioCtrl = audioCatalog
    ? audioCatalog.createAudioController({
        assetUrl,
        musicVolume: savedVols.music,
        ambientVolume: savedVols.ambient,
        onMusicProgress: syncMusicProgressUI,
      })
    : null;

  if (musicVolInput) musicVolInput.value = String(savedVols.music);
  if (musicVolVal) musicVolVal.textContent = `${savedVols.music}%`;
  if (ambientVolInput) ambientVolInput.value = String(savedVols.ambient);
  if (ambientVolVal) ambientVolVal.textContent = `${savedVols.ambient}%`;

  function saveAudioVolumes() {
    if (!audioCtrl) return;
    const st = audioCtrl.getState();
    try {
      window.localStorage.setItem(AUDIO_VOL_KEY, JSON.stringify({ music: st.musicVolume, ambient: st.ambientVolume }));
    } catch (_) {}
  }

  function createDiscTile(item, isPlaying, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ccb-disc-tile" + (isPlaying ? " is-playing" : "");
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(isPlaying));
    btn.setAttribute("aria-label", `${item.title} ${item.sub}`);
    btn.title = `${item.title} · ${item.sub}`;
    const [c1, c2, c3] = item.colors || ["#1e293b", "#334155", "#f59e0b"];
    btn.innerHTML = `
      <span class="ccb-disc-art" style="--disc-c1:${c1};--disc-c2:${c2};--disc-c3:${c3};" aria-hidden="true">
        <span class="ccb-disc-vinyl">
          <span class="ccb-disc-label"></span>
        </span>
      </span>
      <span class="ccb-disc-title">${item.title}</span>
      <span class="ccb-disc-sub">${item.sub}</span>
    `;
    btn.addEventListener("click", onClick);
    return btn;
  }

  function renderAudioGrids() {
    if (!audioCatalog || !audioCtrl) return;
    const st = audioCtrl.getState();

    if (lofiGridEl) {
      lofiGridEl.innerHTML = "";
      audioCatalog.LOFI_TRACKS.forEach((track) => {
        const playing = st.musicId === track.id;
        lofiGridEl.appendChild(
          createDiscTile(track, playing, () => {
            audioCtrl.selectMusic(track.id);
            renderAudioGrids();
          })
        );
      });
    }

    if (ambientGridEl) {
      ambientGridEl.innerHTML = "";
      audioCatalog.AMBIENT_SOUNDS.forEach((snd) => {
        const playing = st.ambientId === snd.id;
        ambientGridEl.appendChild(
          createDiscTile(snd, playing, () => {
            audioCtrl.selectAmbient(snd.id);
            renderAudioGrids();
          })
        );
      });
    }

    if (musicNowEl) {
      const curTrack = audioCatalog.getTrackById(audioCatalog.LOFI_TRACKS, st.musicId);
      musicNowEl.textContent = curTrack ? `播放中：${curTrack.title}` : "10 首无版权 · 点击即播";
    }
    if (ambientNowEl) {
      const curAmb = audioCatalog.getTrackById(audioCatalog.AMBIENT_SOUNDS, st.ambientId);
      ambientNowEl.textContent = curAmb ? `播放中：${curAmb.title}` : "10 种音效 · 单选播放";
    }
    if (muteAllBtn) {
      muteAllBtn.classList.toggle("hidden", !st.anyPlaying);
    }
    syncMusicProgressUI(audioCtrl.getMusicProgress());
  }

  if (musicTogglePlayBtn && audioCtrl) {
    musicTogglePlayBtn.addEventListener("click", () => {
      audioCtrl.toggleMusicPause();
    });
  }
  if (musicSeekInput && audioCtrl) {
    musicSeekInput.addEventListener("pointerdown", () => { isSeekingMusic = true; });
    musicSeekInput.addEventListener("pointerup", () => { isSeekingMusic = false; });
    musicSeekInput.addEventListener("blur", () => { isSeekingMusic = false; });
    musicSeekInput.addEventListener("input", () => {
      const target = Number(musicSeekInput.value);
      if (musicCurEl) musicCurEl.textContent = fmtTime(target);
      audioCtrl.seekMusic(target);
    });
    musicSeekInput.addEventListener("change", () => {
      isSeekingMusic = false;
      audioCtrl.seekMusic(Number(musicSeekInput.value));
    });
  }
  if (musicVolInput && audioCtrl) {
    musicVolInput.addEventListener("input", () => {
      const v = audioCtrl.setMusicVolume(Number(musicVolInput.value));
      if (musicVolVal) musicVolVal.textContent = `${v}%`;
      saveAudioVolumes();
    });
  }
  if (ambientVolInput && audioCtrl) {
    ambientVolInput.addEventListener("input", () => {
      const v = audioCtrl.setAmbientVolume(Number(ambientVolInput.value));
      if (ambientVolVal) ambientVolVal.textContent = `${v}%`;
      saveAudioVolumes();
    });
  }
  if (muteAllBtn && audioCtrl) {
    muteAllBtn.addEventListener("click", () => {
      audioCtrl.stopAll();
      renderAudioGrids();
    });
  }
  renderAudioGrids();

  function playChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(528, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.35);
      g.gain.setValueAtTime(0.14, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.95);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 1.0);
      setTimeout(() => { try { ctx.close(); } catch (_) {} }, 1200);
    } catch (_) {}
  }

  // ── 9. 番茄钟逻辑（进度同步到悬浮球外环 + 按钮小计时） ──
  function renderPomo() {
    const text = formatPomo(pomoSec);
    $("ccb-pomo-time").textContent = text;
    const pct = calcProgress(pomoPresetMin, pomoSec);
    if (progressBar) {
      progressBar.style.width = `${pct}%`;
    }
    if (orbRingFill) {
      const offset = RING_CIRCUMFERENCE * (1 - pct / 100);
      orbRingFill.style.strokeDashoffset = String(offset);
    }
    if (orbTimerEl) {
      orbTimerEl.textContent = text;
      orbTimerEl.classList.toggle("hidden", !pomoRunning);
    }
    if (fabTimer) {
      fabTimer.textContent = text;
      fabTimer.classList.toggle("hidden", !pomoRunning);
    }
  }

  function renderFocusSummary() {
    if (focusStats.date !== todayKey()) {
      focusStats.date = todayKey();
      focusStats.pomos = 0;
      focusStats.minutes = 0;
    }
    $("ccb-focus-summary").textContent = `今日 ${focusStats.pomos} 番茄 · ${focusStats.minutes} 分钟`;
  }

  async function recordFocus(mins) {
    if (focusStats.date !== todayKey()) {
      focusStats.date = todayKey();
      focusStats.pomos = 0;
      focusStats.minutes = 0;
    }
    focusStats.pomos += 1;
    focusStats.minutes += mins;
    focusStats.totalPomos = (focusStats.totalPomos || 0) + 1;
    focusStats.totalMinutes = (focusStats.totalMinutes || 0) + mins;
    await chrome.storage.local.set({ ccBuddyFocusStats: focusStats });
    renderFocusSummary();
  }

  panel.querySelectorAll("#ccb-pomo-presets .ccb-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (pomoRunning) return;
      panel.querySelectorAll("#ccb-pomo-presets .ccb-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      pomoPresetMin = Number(btn.dataset.min) || 0;
      pomoSec = pomoPresetMin * 60;
      renderPomo();
    });
  });

  $("ccb-pomo-start").addEventListener("click", () => {
    lastInteractAt = Date.now();
    if (pomoRunning) {
      clearInterval(pomoInterval);
      pomoRunning = false;
      $("ccb-pomo-start").textContent = "继续";
      setPetState("daydreaming");
      renderPomo();
      return;
    }
    pomoRunning = true;
    $("ccb-pomo-start").textContent = "暂停";
    setPanelOpen(false);
    setPetState("working");
    renderPomo();
    showBubble(pick(persona.pomoStartLines || DEFAULT_PERSONA.pomoStartLines));
    pomoInterval = setInterval(async () => {
      if (pomoPresetMin === 0) {
        pomoSec += 1;
        renderPomo();
      } else {
        pomoSec -= 1;
        renderPomo();
        if (pomoSec <= 0) {
          clearInterval(pomoInterval);
          pomoRunning = false;
          $("ccb-pomo-start").textContent = "开始";
          pomoSec = pomoPresetMin * 60;
          renderPomo();
          playChime();
          await recordFocus(pomoPresetMin);
          setPetState("drinking");
          showBubble(pick(persona.pomoDoneLines || DEFAULT_PERSONA.pomoDoneLines), 6000);
          setTimeout(() => { if (petState === "drinking") setPetState("daydreaming"); }, 3500);
        }
      }
    }, 1000);
  });

  $("ccb-pomo-reset").addEventListener("click", () => {
    clearInterval(pomoInterval);
    pomoRunning = false;
    $("ccb-pomo-start").textContent = "开始";
    pomoSec = pomoPresetMin * 60;
    setPetState("daydreaming");
    renderPomo();
  });

  // ── 10. 兼容旧 <select> 事件与外部网页开关 ──
  roleSel.addEventListener("change", () => applyRole(roleSel.value, true));
  sceneSel.addEventListener("change", () => applyScene(sceneSel.value, true));

  $("ccb-web-pet-toggle").addEventListener("change", (e) => {
    const enabled = Boolean(e.target.checked);
    const wsQuickPet = $("ws-quick-pet");
    if (wsQuickPet) wsQuickPet.checked = enabled;
    chrome.storage.local.set({ ccBuddyWebPetEnabled: enabled });
  });

  // ── 11. AI 定制宠物风格（支持快捷预设一键填入） ──
  $("ccb-style-presets")?.addEventListener("click", (e) => {
    const chip = e.target.closest(".ccb-style-chip");
    if (!chip) return;
    const input = $("ccb-persona-input");
    if (input) {
      input.value = chip.dataset.style || "";
      input.focus();
    }
  });

  $("ccb-persona-gen").addEventListener("click", async () => {
    const style = ($("ccb-persona-input").value || "").trim();
    if (!style) {
      $("ccb-persona-status").textContent = "请先输入想要的宠物风格，例如：克制温柔的写作搭子";
      return;
    }
    const btn = $("ccb-persona-gen");
    btn.disabled = true;
    btn.textContent = "生成中…";
    $("ccb-persona-status").textContent = "正在生成专属台词库…";
    try {
      const res = await chrome.runtime.sendMessage({ type: "CC_GENERATE_PET_PERSONA", style });
      if (!res || !res.ok || !res.persona) {
        throw new Error((res && res.error) || "生成失败，请先配置模型 API Key");
      }
      persona = { ...DEFAULT_PERSONA, ...res.persona, style };
      await chrome.storage.local.set({ ccBuddyPetPersona: persona });
      $("ccb-persona-status").textContent = `当前风格：${style}`;
      showBubble(pick(persona.clickLines), 5000);
    } catch (err) {
      $("ccb-persona-status").textContent = `生成失败：${err.message || err}`;
    } finally {
      btn.disabled = false;
      btn.textContent = "生成";
    }
  });

  // ── 12. 工位卡生成 ──
  function loadImg(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  let cardTheme = "dark";
  const CARD_FONT_STACK = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const CARD_STYLES = {
    dark: {
      bg: ["#0f172a", "#1e293b"], bgAlpha: 0.88, frame: "rgba(255,255,255,0.22)",
      title: "#ffffff", sub: "#e2e8f0",
      boxBg: "rgba(15,23,42,0.78)", boxBorder: "rgba(226,232,240,0.24)",
      label: "#f1f5f9", val: "#fbbf24", quote: "#f8fafc", footer: "#cbd5e1",
    },
    mono: {
      bg: ["#ffffff", "#f4f4f5"], bgAlpha: 0.92, frame: "#111111",
      title: "#09090b", sub: "#27272a",
      boxBg: "#ffffff", boxBorder: "#18181b",
      label: "#27272a", val: "#09090b", quote: "#18181b", footer: "#3f3f46",
    },
    anime: {
      bg: ["#fffdf7", "#ffedf4"], bgAlpha: 0.90, frame: "#1e182e",
      title: "#1e182e", sub: "#433457",
      boxBg: "rgba(255,255,255,0.95)", boxBorder: "#1e182e",
      label: "#3b2c4e", val: "#e11d48", quote: "#2e1f40", footer: "#524168",
    },
    warm: {
      bg: ["#fdf8f1", "#f3e8d8"], bgAlpha: 0.91, frame: "#785a36",
      title: "#2e2112", sub: "#594329",
      boxBg: "rgba(255,253,248,0.94)", boxBorder: "rgba(120,90,54,0.45)",
      label: "#4d3921", val: "#9a5b13", quote: "#3b2c1a", footer: "#664f33",
    },
  };

  async function renderWorkstationCard() {
    let stored = {};
    try {
      stored = await chrome.storage.local.get(["ccLibrary", "ccBuddyFocusStats", "ccPetGrowth"]);
    } catch (_) {}
    const lib = Array.isArray(stored.ccLibrary) ? stored.ccLibrary : [];
    const totalCollected = lib.length;
    const totalOrganized = lib.filter((x) => x && (x.status === "read" || x.analysis || x.deepAnalysis)).length;
    const totalOut = Number((stored.ccPetGrowth && stored.ccPetGrowth.outCount) || 0);
    const fs = stored.ccBuddyFocusStats || focusStats;
    const todayPomos = fs.date === todayKey() ? (fs.pomos || 0) : 0;

    let browsingMin = 0;
    let deskMin = fs.date === todayKey() ? (fs.minutes || 0) : 0;
    try {
      const timeRes = await chrome.runtime.sendMessage({ type: "CC_GET_DAILY_TIME_STATS" });
      if (timeRes && timeRes.ok && timeRes.today) {
        const byDom = timeRes.today.browsing_seconds_by_domain || {};
        const totalBrowseSec = Object.values(byDom).reduce((acc, v) => acc + (Number(v) || 0), 0);
        browsingMin = Math.round(totalBrowseSec / 60);
        const deskSec = Number(timeRes.today.desk_focus_seconds) || 0;
        deskMin = Math.max(deskMin, Math.round(deskSec / 60));
      }
    } catch (_) {}

    const pal = CARD_STYLES[cardTheme] || CARD_STYLES.dark;
    const canvas = $("ccb-card-canvas");
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const sceneObj = getSceneMeta(currentScene);
    const bgImg = await loadImg(sceneObj.file);
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, W, H);
    }

    // 高对比度遮罩层盖在背景图上方，确保所有文字清晰锐利
    ctx.save();
    ctx.globalAlpha = pal.bgAlpha;
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, pal.bg[0]);
    grad.addColorStop(1, pal.bg[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    ctx.strokeStyle = pal.frame;
    ctx.lineWidth = cardTheme === "anime" ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(24, 24, W - 48, H - 48, 22);
    ctx.stroke();

    ctx.fillStyle = pal.title;
    ctx.font = `700 42px ${CARD_FONT_STACK}`;
    ctx.fillText("CCbuddy · 赛博老铁卡", 64, 98);

    ctx.fillStyle = pal.sub;
    ctx.font = `600 22px ${CARD_FONT_STACK}`;
    ctx.fillText(`${todayKey()}  ·  ${getRoleMeta(currentRole).label} 值班中  ·  ${sceneObj.label}`, 64, 140);

    const metrics = [
      { label: "灵感收录", val: `${totalCollected} 条` },
      { label: "合成产出", val: `${totalOut} 篇 · 整理 ${totalOrganized}` },
      { label: "今日采风 (X/知乎)", val: `${browsingMin} 分钟` },
      { label: "今日老铁专注", val: `${deskMin} 分钟 · ${todayPomos} 番茄` },
    ];

    metrics.forEach((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 64 + col * 336;
      const y = 186 + row * 150;

      ctx.fillStyle = pal.boxBg;
      ctx.strokeStyle = pal.boxBorder;
      ctx.lineWidth = cardTheme === "anime" ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(x, y, 312, 128, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.label;
      ctx.font = `600 22px ${CARD_FONT_STACK}`;
      ctx.fillText(m.label, x + 24, y + 46);

      ctx.fillStyle = pal.val;
      ctx.font = `700 34px ${CARD_FONT_STACK}`;
      ctx.fillText(m.val, x + 24, y + 98);
    });

    const petX = 790;
    const petY = 160;
    const petSize = 340;
    const pet = await loadImg(baseSpritePath(currentRole, "working"));
    if (pet) {
      ctx.drawImage(pet, petX, petY, petSize, petSize);
      if (LAYERED_EYE_ROLES.has(currentRole)) {
        const eyes = await loadImg(assetUrl(`sprites/${currentRole}/eye_normal.webp`));
        if (eyes) {
          ctx.drawImage(
            eyes,
            petX + petSize * 0.3711,
            petY + petSize * 0.2783,
            petSize * 0.249,
            petSize * 0.0977
          );
        }
      }
    }

    ctx.fillStyle = pal.footer;
    ctx.font = `600 19px ${CARD_FONT_STACK}`;
    ctx.fillText("CCbuddy 赛博老铁 · Local-First Companion Desk", 64, 602);

    $("ccb-card-preview").src = canvas.toDataURL("image/png");
  }

  $("ccb-card-themes")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-card-theme]");
    if (!btn) return;
    cardTheme = btn.dataset.cardTheme || "dark";
    $("ccb-card-themes").querySelectorAll(".ccb-pill").forEach((b) => b.classList.toggle("active", b === btn));
    renderWorkstationCard();
  });

  $("ccb-card-copy")?.addEventListener("click", async () => {
    const btn = $("ccb-card-copy");
    try {
      const canvas = $("ccb-card-canvas");
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      btn.textContent = "已复制图片";
      setTimeout(() => { btn.textContent = "复制图片"; }, 1800);
    } catch (_) {
      btn.textContent = "复制失败，请点下载";
      setTimeout(() => { btn.textContent = "复制图片"; }, 2000);
    }
  });

  async function openCardModal() {
    await renderWorkstationCard();
    cardModal.classList.remove("hidden");
  }
  $("ccb-open-card").addEventListener("click", openCardModal);
  $("ccb-open-card-tab")?.addEventListener("click", openCardModal);
  $("ccb-open-analytics-tab")?.addEventListener("click", () => {
    if (typeof window.__CCBuddyOpenAnalytics === "function") {
      window.__CCBuddyOpenAnalytics();
    }
  });
  $("ccb-card-close").addEventListener("click", () => cardModal.classList.add("hidden"));
  $("ccb-card-close-btn").addEventListener("click", () => cardModal.classList.add("hidden"));
  cardModal.addEventListener("click", (e) => {
    if (e.target === cardModal) cardModal.classList.add("hidden");
  });
  $("ccb-card-download").addEventListener("click", () => {
    const a = document.createElement("a");
    a.download = `CCbuddy-workstation-${todayKey()}.png`;
    a.href = $("ccb-card-canvas").toDataURL("image/png");
    a.click();
  });

  // ── 13. 自定义番茄时长 + 按时间/随机天气 + 固定角色随机换装 ──
  function resolveSceneByLocalTime() {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMonth() + 1;
    const isWinter = m === 11 || m === 12 || m === 1 || m === 2;
    if (h >= 5 && h < 11) return isWinter ? "wintermorning" : "morning";
    if (h >= 11 && h < 17) return isWinter ? "winterafternoon" : "afternoon";
    if (h >= 17 && h < 20) return isWinter ? "winterdusk" : "dusk";
    return isWinter ? "winternight" : "night";
  }

  const customMinInput = $("ccb-pomo-custom-min");
  const customMinBtn = $("ccb-pomo-custom-apply");
  if (customMinBtn && customMinInput) {
    customMinBtn.addEventListener("click", () => {
      if (pomoRunning) return;
      const v = Math.max(1, Math.min(180, Math.round(Number(customMinInput.value) || 0)));
      if (!v) return;
      panel.querySelectorAll("#ccb-pomo-presets .ccb-pill").forEach((b) => b.classList.remove("active"));
      pomoPresetMin = v;
      pomoSec = v * 60;
      renderPomo();
      showBubble(`番茄钟已设为 ${v} 分钟，随时开干！`, 2600);
    });
  }

  const sceneAutoSw = $("ccb-scene-auto-sw");
  if (sceneAutoSw) {
    sceneAutoSw.addEventListener("change", () => {
      const on = Boolean(sceneAutoSw.checked);
      chrome.storage.local.set({ ccBuddyAutoScene: on });
      if (on) {
        applyScene(resolveSceneByLocalTime(), true);
        showBubble("已开启天气按本地时间自动切换。", 2600);
      }
    });
  }

  const outfitAutoSw = $("ccb-outfit-auto-sw");
  function pickRandomOutfitInFamily() {
    const famKey = findFamilyKeyForRole(currentRole);
    const group = ROLE_GROUPS.find((g) => g.key === famKey);
    const allInGroup = (group && group.roles && group.roles.length > 1) ? group.roles : ROLES;
    const list = allInGroup.filter((r) => isRoleUnlocked(r.id));
    if (!list.length) return getRoleMeta(currentRole);
    const pool = list.filter((r) => r.id !== currentRole);
    const next = pick(pool) || list[0];
    applyRole(next.id, true);
    return next;
  }
  if (outfitAutoSw) {
    outfitAutoSw.addEventListener("change", () => {
      const on = Boolean(outfitAutoSw.checked);
      chrome.storage.local.set({ ccBuddyAutoOutfit: on });
      if (on) {
        const next = pickRandomOutfitInFamily();
        showBubble(`已开启随机换装：${next.label}`, 2600);
      }
    });
  }

  setInterval(() => {
    if (sceneAutoSw && sceneAutoSw.checked) {
      const target = resolveSceneByLocalTime();
      if (target !== currentScene) applyScene(target, true);
    }
  }, 5 * 60 * 1000);

  // ── 13. 陪伴书桌总开关 + 大小滑块（移除右上角打叉与右下角常驻小条）+ 数据分析弹窗 ──
  const deskCloseBtn = $("ccb-desk-close");
  if (deskCloseBtn) deskCloseBtn.style.display = "none";
  if (fabBtn) fabBtn.style.setProperty("display", "none", "important");

  let deskEnabled = false;
  let deskWidth = 320;

  function applyDeskVisibility(on) {
    deskEnabled = Boolean(on);
    if (deskEnabled) {
      orbWrap.classList.remove("hidden");
      orbWrap.style.display = "";
      panel.style.display = "";
    } else {
      orbWrap.classList.add("hidden");
      orbWrap.style.display = "none";
      setPanelOpen(false);
      panel.style.display = "none";
    }
    if (fabBtn) fabBtn.style.setProperty("display", "none", "important");
  }

  function applyDeskSize(px) {
    deskWidth = Math.max(220, Math.min(440, Number(px) || 320));
    // 直接改悬浮球真实宽高（避免 transform:scale 拉伸位图导致发糊），不缩小下方设置面板
    const orbPx = Math.round(Math.max(84, Math.min(168, (deskWidth / 320) * 112)));
    orbWrap.style.transform = "none";
    orbShell.style.width = `${orbPx}px`;
    orbShell.style.height = `${orbPx}px`;
  }

  // 在左侧栏挂载「陪伴书桌开关 + 悬浮窗大小滑块」
  const sideCard = document.querySelector(".ws-side-card");
  let deskToggleChk = null;
  let deskSizeSlider = null;
  let deskSizeWrap = null;
  if (sideCard && !$("ws-desk-master-toggle")) {
    const block = document.createElement("div");
    block.style.cssText = "margin-top:8px;padding-top:8px;border-top:1px solid rgba(128,128,128,0.18);";
    block.innerHTML = `
      <label class="ws-toggle-row" for="ws-desk-master-toggle">
        <span>🐾 老铁悬浮窗</span>
        <input type="checkbox" id="ws-desk-master-toggle" class="ws-switch">
      </label>
      <div id="ws-desk-size-wrap" style="display:none;margin-top:6px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;opacity:0.75;margin-bottom:3px;">
          <span>悬浮窗大小</span><span id="ws-desk-size-val">320px</span>
        </div>
        <input type="range" id="ws-desk-size-slider" min="220" max="440" value="320" style="width:100%;accent-color:#5b7cfa;">
      </div>
    `;
    sideCard.appendChild(block);
    deskToggleChk = $("ws-desk-master-toggle");
    deskSizeSlider = $("ws-desk-size-slider");
    deskSizeWrap = $("ws-desk-size-wrap");

    deskToggleChk.addEventListener("change", () => {
      const on = Boolean(deskToggleChk.checked);
      applyDeskVisibility(on);
      if (deskSizeWrap) deskSizeWrap.style.display = on ? "block" : "none";
      chrome.storage.local.set({ ccBuddyDeskVisible: on });
    });

    deskSizeSlider.addEventListener("input", () => {
      const v = Number(deskSizeSlider.value) || 320;
      $("ws-desk-size-val").textContent = `${v}px`;
      applyDeskSize(v);
      chrome.storage.local.set({ ccBuddyDeskWidth: v });
    });
  }

  function toggleDesk() {
    const next = !deskEnabled;
    applyDeskVisibility(next);
    if (deskToggleChk) deskToggleChk.checked = next;
    if (deskSizeWrap) deskSizeWrap.style.display = next ? "block" : "none";
    chrome.storage.local.set({ ccBuddyDeskVisible: next });
  }
  window.__ccToggleDesk = toggleDesk;

  const wsNavDesk = $("ws-nav-desk");
  if (wsNavDesk) wsNavDesk.style.display = "none";

  const wsQuickPet = $("ws-quick-pet");
  if (wsQuickPet) {
    wsQuickPet.addEventListener("change", () => {
      const v = Boolean(wsQuickPet.checked);
      $("ccb-web-pet-toggle").checked = v;
      chrome.storage.local.set({ ccBuddyWebPetEnabled: v });
    });
  }

  // ── 14. 灵感与专注数据分析弹窗（14 天趋势柱状图 + 28 天日历热力图）──
  const analyticsModal = document.createElement("div");
  analyticsModal.id = "ccb-analytics-modal";
  analyticsModal.className = "ccb-card-modal hidden";
  analyticsModal.innerHTML = `
    <div class="ccb-card-dialog" style="max-width:640px;">
      <div class="ccb-desk-head" style="padding:0 0 8px 0;cursor:default;">
        <span>📊 灵感收录与专注数据分析</span>
        <button id="ccb-analytics-close" class="ccb-desk-close" type="button">×</button>
      </div>
      <div id="ccb-analytics-kpis" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;"></div>
      <div class="ccb-card" style="margin:0;">
        <div class="ccb-card-title"><span>📈 近 14 天灵感收录趋势</span><span class="ccb-status-note">本地最多保留 1500 条</span></div>
        <div id="ccb-analytics-bars" style="display:flex;align-items:flex-end;gap:4px;height:110px;padding-top:10px;"></div>
      </div>
      <div class="ccb-card" style="margin:0;">
        <div class="ccb-card-title"><span>🗓 近 28 天创作日历</span><span class="ccb-status-note">颜色越深代表当日收录越活跃</span></div>
        <div id="ccb-analytics-cal" style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px;"></div>
      </div>
    </div>
  `;
  document.body.appendChild(analyticsModal);
  $("ccb-analytics-close").addEventListener("click", () => analyticsModal.classList.add("hidden"));
  analyticsModal.addEventListener("click", (e) => {
    if (e.target === analyticsModal) analyticsModal.classList.add("hidden");
  });

  window.__CCBuddyOpenAnalytics = async () => {
    const stored = await chrome.storage.local.get(["ccLibrary", "ccPetGrowth", "ccBuddyFocusStats"]);
    const lib = Array.isArray(stored.ccLibrary) ? stored.ccLibrary : [];
    const totalIn = lib.length;
    const totalAnalyzed = lib.filter((x) => x && (x.analysis || x.read)).length;
    const totalOut = Number((stored.ccPetGrowth && stored.ccPetGrowth.outCount) || 0);

    let todayBrowseMin = 0;
    let todayDeskMin = 0;
    try {
      const tr = await chrome.runtime.sendMessage({ type: "CC_GET_DAILY_TIME_STATS" });
      if (tr && tr.ok && tr.today) {
        const byDom = tr.today.browsing_seconds_by_domain || {};
        todayBrowseMin = Math.round(Object.values(byDom).reduce((a, b) => a + (Number(b) || 0), 0) / 60);
        todayDeskMin = Math.round((Number(tr.today.desk_focus_seconds) || 0) / 60);
      }
    } catch (_) {}

    $("ccb-analytics-kpis").innerHTML = [
      { label: "累计收录", val: `${totalIn} 条` },
      { label: "已整理/分析", val: `${totalAnalyzed} 条` },
      { label: "合成产出", val: `${totalOut} 篇` },
      { label: "今日采风/专注", val: `${todayBrowseMin}m / ${todayDeskMin}m` },
    ].map((k) => `
      <div style="background:rgba(128,128,128,0.1);border-radius:10px;padding:10px;text-align:center;">
        <div style="font-size:11px;opacity:0.72;">${k.label}</div>
        <div style="font-size:16px;font-weight:700;margin-top:4px;color:#7c9cff;">${k.val}</div>
      </div>
    `).join("");

    // 按日期统计最近 28 天收录数
    const counts = {};
    lib.forEach((item) => {
      const ts = Number(item && (item.ts || item.savedAt || item.createdAt)) || 0;
      if (!ts) return;
      const d = new Date(ts);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      counts[key] = (counts[key] || 0) + 1;
    });

    const days28 = [];
    for (let i = 27; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      days28.push({ key, label: `${d.getMonth() + 1}/${d.getDate()}`, count: counts[key] || 0 });
    }

    const days14 = days28.slice(-14);
    const max14 = Math.max(1, ...days14.map((x) => x.count));
    $("ccb-analytics-bars").innerHTML = days14.map((d) => {
      const h = Math.max(6, Math.round((d.count / max14) * 86));
      return `
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;" title="${d.key}：${d.count} 条">
          <div style="font-size:10px;opacity:0.65;">${d.count || ""}</div>
          <div style="width:100%;height:${h}px;border-radius:4px 4px 0 0;background:${d.count ? "#5b7cfa" : "rgba(128,128,128,0.18)"};"></div>
          <div style="font-size:9px;opacity:0.55;">${d.label.split("/")[1]}</div>
        </div>
      `;
    }).join("");

    $("ccb-analytics-cal").innerHTML = days28.map((d) => {
      const alpha = d.count === 0 ? 0.08 : Math.min(0.95, 0.25 + d.count * 0.14);
      return `
        <div title="${d.key}：收录 ${d.count} 条" style="border-radius:6px;padding:6px 4px;text-align:center;font-size:10px;background:rgba(91,124,250,${alpha});color:${d.count >= 3 ? "#fff" : "inherit"};">
          <div>${d.label}</div>
          <div style="font-weight:700;margin-top:2px;">${d.count}</div>
        </div>
      `;
    }).join("");

    analyticsModal.classList.remove("hidden");
  };

  initOrbPosition();

  const isExternalPage = location.protocol !== "chrome-extension:";

  // ── 15. Alt+P 老板键一键隐藏/显示 + 外部网页主题与收录库同步 ──
  document.addEventListener("keydown", (e) => {
    if (e.altKey && (e.code === "KeyP" || String(e.key || "").toLowerCase() === "p")) {
      e.preventDefault();
      toggleDesk();
    }
  });

  const EXTERNAL_THEME_VARS = {
    mono: { bg: "#ffffff", fg: "#111111", border: "#e5e5e5", card: "#fafafa", accent: "#111111" },
    anime: { bg: "#fffdf7", fg: "#1e182e", border: "#1e182e", card: "#fff6ec", accent: "#e11d48" },
    obsidian: { bg: "#121621", fg: "#f1f5f9", border: "rgba(255,255,255,0.14)", card: "rgba(255,255,255,0.05)", accent: "#7c9cff" },
    editorial: { bg: "#fdf8f1", fg: "#2c2218", border: "rgba(140,109,70,0.28)", card: "#f6efe3", accent: "#9a5b13" },
  };
  function syncExternalTheme(themeId) {
    const id = EXTERNAL_THEME_VARS[themeId] ? themeId : "mono";
    if (!isExternalPage) return;
    const t = EXTERNAL_THEME_VARS[id];
    [orbWrap, panel, cardModal].forEach((el) => {
      if (!el) return;
      el.setAttribute("data-theme", id);
      el.style.setProperty("--bg-card", t.bg);
      el.style.setProperty("--text-main", t.fg);
      el.style.setProperty("--border", t.border);
      el.style.setProperty("--ccb-panel-bg", t.bg);
      el.style.setProperty("--ccb-text", t.fg);
      el.style.setProperty("--ccb-border", t.border);
      el.style.setProperty("--ccb-card-bg", t.card);
      el.style.setProperty("--ccb-accent", t.accent);
      if (el === panel) {
        el.style.background = t.bg;
        el.style.color = t.fg;
        el.style.borderColor = t.border;
      }
    });
  }

  // 在收录库内实时把 data-theme 同步到 chrome.storage.local，供外部网页老铁实时沿用
  if (!isExternalPage) {
    const pushLibTheme = () => {
      const cur = document.documentElement.getAttribute("data-theme") || "mono";
      chrome.storage.local.set({ ccBuddyTheme: cur });
    };
    pushLibTheme();
    try {
      const thObs = new MutationObserver(pushLibTheme);
      thObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    } catch (_) {}
  }

  chrome.storage.local.get(
    [
      "ccBuddyPetRole", "ccBuddyScene", "ccBuddyPetPersona", "ccBuddyFocusStats",
      "ccBuddyWebPetEnabled", "ccBuddyDeskVisible", "ccBuddyDeskWidth",
      "ccBuddyAutoScene", "ccBuddyAutoOutfit", "ccBuddyTheme", "ccBuddyInstalledAt",
    ],
    (d) => {
      let instAt = Number(d.ccBuddyInstalledAt) || 0;
      if (!instAt) {
        instAt = Date.now();
        chrome.storage.local.set({ ccBuddyInstalledAt: instAt });
      }
      installedDays = Math.max(0, Math.floor((Date.now() - instAt) / 86400000));
      if (d.ccBuddyTheme) syncExternalTheme(d.ccBuddyTheme);
      if (d.ccBuddyPetRole) currentRole = d.ccBuddyPetRole;
      if (d.ccBuddyScene) currentScene = d.ccBuddyScene;
      if (d.ccBuddyPetPersona) persona = { ...DEFAULT_PERSONA, ...d.ccBuddyPetPersona };
      if (d.ccBuddyFocusStats) focusStats = { ...focusStats, ...d.ccBuddyFocusStats };

      const autoScene = Boolean(d.ccBuddyAutoScene);
      const autoOutfit = Boolean(d.ccBuddyAutoOutfit);
      if (sceneAutoSw) sceneAutoSw.checked = autoScene;
      if (outfitAutoSw) outfitAutoSw.checked = autoOutfit;
      if (autoScene) currentScene = resolveSceneByLocalTime();

      applyRole(currentRole, false);
      applyScene(currentScene, false);
      if (autoOutfit && !isExternalPage) {
        pickRandomOutfitInFamily();
      }
      renderFocusSummary();
      renderPomo();
      $("ccb-persona-input").value = persona.style || "";
      $("ccb-persona-status").textContent = `当前风格：${persona.style || DEFAULT_PERSONA.style}`;
      const webPetOn = Boolean(d.ccBuddyWebPetEnabled);
      $("ccb-web-pet-toggle").checked = webPetOn;
      if (wsQuickPet) wsQuickPet.checked = webPetOn;

      const visible = isExternalPage ? webPetOn : Boolean(d.ccBuddyDeskVisible);
      const w = Number(d.ccBuddyDeskWidth) || 320;
      applyDeskSize(w);
      applyDeskVisibility(visible);
      if (deskToggleChk) deskToggleChk.checked = visible;
      if (deskSizeSlider) deskSizeSlider.value = String(w);
      if ($("ws-desk-size-val")) $("ws-desk-size-val").textContent = `${w}px`;
      if (deskSizeWrap) deskSizeWrap.style.display = visible ? "block" : "none";
    }
  );

  // 跨页面实时同步（外部网页与工作台内老铁形象/天气/人设/大小/开关 100% 同步）
  try {
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area !== "local") return;
      if (ch.ccBuddyPetRole && ch.ccBuddyPetRole.newValue && ch.ccBuddyPetRole.newValue !== currentRole) {
        applyRole(ch.ccBuddyPetRole.newValue, false);
      }
      if (ch.ccBuddyScene && ch.ccBuddyScene.newValue && ch.ccBuddyScene.newValue !== currentScene) {
        applyScene(ch.ccBuddyScene.newValue, false);
      }
      if (ch.ccBuddyDeskWidth && ch.ccBuddyDeskWidth.newValue) {
        applyDeskSize(ch.ccBuddyDeskWidth.newValue);
      }
      if (ch.ccBuddyPetPersona && ch.ccBuddyPetPersona.newValue) {
        persona = { ...DEFAULT_PERSONA, ...ch.ccBuddyPetPersona.newValue };
      }
      if (isExternalPage && ch.ccBuddyWebPetEnabled) {
        applyDeskVisibility(Boolean(ch.ccBuddyWebPetEnabled.newValue));
      }
      if (isExternalPage && ch.ccBuddyTheme && ch.ccBuddyTheme.newValue) {
        syncExternalTheme(ch.ccBuddyTheme.newValue);
      }
    });
  } catch (_) {}

  // ── 16. 云端热更新清单（https://ccbuddy.mycici.top/catalog.json：音乐 / 音效 / 天气场景）──
  const REMOTE_CATALOG_URL = "https://ccbuddy.mycici.top/catalog.json";
  const REMOTE_CATALOG_BASE = "https://ccbuddy.mycici.top/";
  const REMOTE_CATALOG_TTL = 30 * 60 * 1000;

  function toCdnUrl(path) {
    if (!path || typeof path !== "string") return "";
    if (/^https?:\/\//i.test(path)) return path;
    return REMOTE_CATALOG_BASE + path.replace(/^\/+/, "");
  }

  function mergeRemoteCatalog(cat) {
    if (!cat || typeof cat !== "object") return;
    let sceneChanged = false;
    let audioChanged = false;
    let roleChanged = false;

    if (Array.isArray(cat.roles)) {
      cat.roles.forEach((r) => {
        if (!r || typeof r.id !== "string" || !r.id.trim()) return;
        const id = r.id.trim();
        const label = typeof r.label === "string" && r.label.trim() ? r.label.trim() : id;
        const existing = ROLES.find((x) => x.id === id);
        if (existing) {
          existing.label = label;
        } else {
          ROLES.push({ id, label });
          if (roleSel) {
            const opt = document.createElement("option");
            opt.value = id;
            opt.textContent = label;
            roleSel.appendChild(opt);
          }
        }
        if (typeof r.unlockDay === "number" && Number.isFinite(r.unlockDay)) {
          UNLOCK_DAY_MAP[id] = Math.max(0, Math.floor(r.unlockDay));
        }
        if (r.layeredEye === true) {
          LAYERED_EYE_ROLES.add(id);
        }
        roleChanged = true;
      });
    }

    if (cat.persona && typeof cat.persona === "object") {
      ["clickLines", "pomoStartLines", "pomoDoneLines", "wakeLines"].forEach((k) => {
        if (Array.isArray(cat.persona[k])) {
          const clean = cat.persona[k].filter((s) => typeof s === "string" && s.trim());
          if (clean.length) DEFAULT_PERSONA[k] = clean;
        }
      });
    }

    if (Array.isArray(cat.stylePresets) && cat.stylePresets.length) {
      const box = $("ccb-style-presets");
      if (box) {
        cat.stylePresets.forEach((p) => {
          if (!p || typeof p.label !== "string" || typeof p.style !== "string") return;
          const exists = Array.from(box.querySelectorAll("button")).some((b) => b.dataset.style === p.style);
          if (!exists) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "ccb-style-chip";
            btn.dataset.style = p.style;
            btn.textContent = p.label;
            box.appendChild(btn);
          }
        });
      }
    }

    if (Array.isArray(cat.scenes)) {
      cat.scenes.forEach((s) => {
        if (!s || !s.id || !s.file) return;
        const fileUrl = toCdnUrl(s.file);
        const existing = SCENES.find((x) => x.id === s.id);
        if (existing) {
          existing.label = s.label || existing.label;
          existing.file = fileUrl;
        } else {
          SCENES.push({ id: s.id, label: s.label || s.id, file: fileUrl });
          const opt = document.createElement("option");
          opt.value = s.id;
          opt.textContent = s.label || s.id;
          sceneSel.appendChild(opt);
        }
        sceneChanged = true;
      });
    }

    if (audioCatalog && Array.isArray(cat.lofi) && Array.isArray(audioCatalog.LOFI_TRACKS)) {
      cat.lofi.forEach((t) => {
        if (!t || !t.id || !t.file) return;
        const fileUrl = toCdnUrl(t.file);
        const existing = audioCatalog.LOFI_TRACKS.find((x) => x.id === t.id);
        if (existing) {
          existing.title = t.title || existing.title;
          existing.sub = t.sub || existing.sub;
          existing.file = fileUrl;
          if (Array.isArray(t.colors)) existing.colors = t.colors;
        } else {
          audioCatalog.LOFI_TRACKS.push({
            id: t.id,
            title: t.title || t.id,
            sub: t.sub || "云端音乐",
            file: fileUrl,
            colors: Array.isArray(t.colors) ? t.colors : ["#1e293b", "#334155", "#7c9cff"],
          });
        }
        audioChanged = true;
      });
    }

    if (audioCatalog && Array.isArray(cat.ambient) && Array.isArray(audioCatalog.AMBIENT_SOUNDS)) {
      cat.ambient.forEach((a) => {
        if (!a || !a.id) return;
        const existing = audioCatalog.AMBIENT_SOUNDS.find((x) => x.id === a.id);
        const fileUrl = a.file ? toCdnUrl(a.file) : undefined;
        if (existing) {
          existing.title = a.title || existing.title;
          existing.sub = a.sub || existing.sub;
          if (fileUrl) existing.file = fileUrl;
          if (Array.isArray(a.colors)) existing.colors = a.colors;
        } else {
          audioCatalog.AMBIENT_SOUNDS.push({
            id: a.id,
            title: a.title || a.id,
            sub: a.sub || "云端音效",
            file: fileUrl,
            colors: Array.isArray(a.colors) ? a.colors : ["#1e3a5f", "#335c81", "#93c5fd"],
          });
        }
        audioChanged = true;
      });
    }

    if (roleChanged) {
      rebuildRoleGroups();
      if (typeof renderRoleStrip === "function") renderRoleStrip();
    }
    if (sceneChanged) {
      renderSceneStrip();
      applyScene(currentScene, false);
    }
    if (audioChanged) {
      renderAudioGrids();
    }
  }

  (async function syncRemoteCatalog() {
    try {
      const cached = await chrome.storage.local.get(["ccBuddyRemoteCatalog", "ccBuddyRemoteCatalogAt"]);
      if (cached.ccBuddyRemoteCatalog) {
        mergeRemoteCatalog(cached.ccBuddyRemoteCatalog);
      }
      const lastAt = Number(cached.ccBuddyRemoteCatalogAt) || 0;
      if (Date.now() - lastAt < REMOTE_CATALOG_TTL) return;
      const resp = await fetch(REMOTE_CATALOG_URL, { cache: "no-store" });
      if (!resp.ok) return;
      const json = await resp.json();
      if (!json || typeof json !== "object") return;
      await chrome.storage.local.set({ ccBuddyRemoteCatalog: json, ccBuddyRemoteCatalogAt: Date.now() });
      mergeRemoteCatalog(json);
    } catch (_) {}
  })();
})();
