// CCbuddy · 可拖拽悬浮陪伴书桌（CCbd 分层眨眼 + 上下呼吸浮动 + 收起态番茄倒计时 + 展开态设置/白噪音/AI人设/工位卡）
(function () {
  "use strict";
  if (window.__CCBuddyDeskMounted) return;
  window.__CCBuddyDeskMounted = true;

  const LAYERED_EYE_ROLES = new Set(["chabit", "grok", "deepseek"]);

  const ROLES = [
    { id: "chabit", label: "小狗 CICI" },
    { id: "chabit2", label: "小狗 CICI · 2" },
    { id: "grok", label: "Grok 搭子" },
    ...Array.from({ length: 11 }, (_, i) => ({ id: `grok${i + 2}`, label: `Grok 搭子 · ${i + 2}` })),
    { id: "deepseek", label: "DeepSeek 搭子" },
    ...Array.from({ length: 10 }, (_, i) => ({ id: `deepseek${i + 2}`, label: `DeepSeek 搭子 · ${i + 2}` })),
    ...Array.from({ length: 13 }, (_, i) => ({ id: `xiaoc${i + 1}`, label: `小C · ${i + 1}` })),
    ...Array.from({ length: 11 }, (_, i) => ({ id: `maomao${i + 1}`, label: `猫猫 · ${i + 1}` })),
    ...Array.from({ length: 13 }, (_, i) => ({ id: `longniang${i + 1}`, label: `龙娘 · ${i + 1}` })),
    { id: "baozou1", label: "暴走 · 1" },
    { id: "baozou2", label: "暴走 · 2" },
  ];

  const SCENES = [
    { id: "morning", label: "清晨书桌", file: "scenes/morning.webp" },
    { id: "afternoon", label: "午后阳光", file: "scenes/afternoon.webp" },
    { id: "dusk", label: "黄昏微光", file: "scenes/dusk.webp" },
    { id: "night", label: "深夜台灯", file: "scenes/night.webp" },
    { id: "rain", label: "窗外听雨", file: "scenes/rain.webp" },
    { id: "snow", label: "冬日落雪", file: "scenes/snow.webp" },
    { id: "spring", label: "春日书房", file: "scenes/spring.webp" },
    { id: "wintermorning", label: "冬晨", file: "scenes/wintermorning.webp" },
    { id: "winterafternoon", label: "冬午", file: "scenes/winterafternoon.webp" },
    { id: "winterdusk", label: "冬暮", file: "scenes/winterdusk.webp" },
    { id: "winternight", label: "冬夜", file: "scenes/winternight.webp" },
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

  function baseSpritePath(roleId, state) {
    const isLayered = LAYERED_EYE_ROLES.has(roleId);
    if (state === "daydreaming") return `sprites/${roleId}/daydreaming.webp`;
    if (state === "sleeping") return `sprites/${roleId}/sleeping.webp`;
    if (state === "drinking") return `sprites/${roleId}/drinking.webp`;
    return isLayered ? `sprites/${roleId}/working.webp` : `sprites/${roleId}/working_normal.webp`;
  }

  // ── 1. 构建可拖拽悬浮陪伴书桌（默认收起态：宠物 + 下方倒计时栏）──
  const drawer = document.createElement("aside");
  drawer.id = "ccb-desk-drawer";
  drawer.className = "ccb-desk-drawer hidden";
  drawer.innerHTML = `
    <div class="ccb-desk-head" id="ccb-drag-handle" title="按住拖动位置">
      <div class="ccb-desk-head-left">
        <span>🐾 陪伴书桌</span>
        <span id="ccb-state-pill" class="ccb-desk-state-pill">专注陪伴</span>
      </div>
      <button id="ccb-desk-close" class="ccb-desk-close" type="button" title="隐藏">×</button>
    </div>

    <div class="ccb-stage">
      <img id="ccb-stage-bg" class="ccb-stage-bg" src="scenes/afternoon.webp" alt="书桌场景">
      <div id="ccb-stage-bubble" class="ccb-stage-bubble"></div>
      <button id="ccb-pet-btn" class="ccb-stage-pet-btn" type="button">
        <div class="ccb-pet-sprite-wrap">
          <img id="ccb-pet-img" class="ccb-stage-pet-img" src="sprites/chabit/working.webp" alt="陪伴宠物">
          <img id="ccb-pet-eye-overlay" class="ccb-pet-eye-overlay" src="sprites/chabit/eye_normal.webp" alt="">
        </div>
      </button>
    </div>

    <div class="ccb-mini-bar">
      <div id="ccb-pomo-time" class="ccb-pomo-time">25:00</div>
      <div class="ccb-mini-actions">
        <button id="ccb-pomo-start" class="ccb-btn primary" type="button">开始</button>
        <button id="ccb-toggle-expand" class="ccb-btn" type="button">▾ 展开</button>
      </div>
    </div>

    <div id="ccb-expand-body" class="ccb-expand-body hidden">
      <div class="ccb-card">
        <div class="ccb-card-title">
          <span>⏱ 番茄设置</span>
          <span id="ccb-focus-summary" class="ccb-status-note">今日 0 番茄 · 0 分钟</span>
        </div>
        <div class="ccb-pomo-presets">
          <button class="ccb-pill" data-min="15" type="button">15m</button>
          <button class="ccb-pill active" data-min="25" type="button">25m</button>
          <button class="ccb-pill" data-min="45" type="button">45m</button>
          <button class="ccb-pill" data-min="0" type="button">正计时</button>
        </div>
        <div class="ccb-row">
          <button id="ccb-pomo-reset" class="ccb-btn" style="flex:1" type="button">重置计时</button>
        </div>
      </div>

      <div class="ccb-card">
        <div class="ccb-card-title"><span>🎧 书桌白噪音</span><span class="ccb-status-note">离线可用</span></div>
        <div class="ccb-noise-row">
          <label><input id="ccb-snd-rain" type="checkbox"> 🌧 雨声</label>
          <input id="ccb-vol-rain" type="range" min="0" max="100" value="45">
        </div>
        <div class="ccb-noise-row">
          <label><input id="ccb-snd-warm" type="checkbox"> 🔥 暖风</label>
          <input id="ccb-vol-warm" type="range" min="0" max="100" value="35">
        </div>
        <div class="ccb-noise-row">
          <label><input id="ccb-snd-lofi" type="checkbox"> 🎹 氛围</label>
          <input id="ccb-vol-lofi" type="range" min="0" max="100" value="30">
        </div>
      </div>

      <div class="ccb-card">
        <div class="ccb-card-title"><span>🎨 形象与场景</span></div>
        <div class="ccb-row">
          <select id="ccb-role-select" class="ccb-select" aria-label="选择宠物形象"></select>
          <select id="ccb-scene-select" class="ccb-select" aria-label="选择书桌场景"></select>
        </div>
        <label class="ccb-toggle-line">
          <span>在外部网页显示纯陪伴桌宠</span>
          <input id="ccb-web-pet-toggle" type="checkbox">
        </label>
      </div>

      <div class="ccb-card">
        <div class="ccb-card-title"><span>✨ AI 定制宠物风格（Grok / BYOK）</span></div>
        <div class="ccb-row">
          <input id="ccb-persona-input" class="ccb-input" type="text" placeholder="例：毒舌但温柔的写作搭子…">
          <button id="ccb-persona-gen" class="ccb-btn primary" type="button">生成</button>
        </div>
        <div id="ccb-persona-status" class="ccb-status-note">当前风格：安静温柔的 Chill With You 陪伴搭子</div>
      </div>

      <div class="ccb-row">
        <button id="ccb-open-card" class="ccb-btn primary" style="flex:1" type="button">🪪 生成今日工位卡</button>
      </div>
    </div>
  `;
  document.body.appendChild(drawer);

  // 工位卡弹窗
  const cardModal = document.createElement("div");
  cardModal.id = "ccb-card-modal";
  cardModal.className = "ccb-card-modal hidden";
  cardModal.innerHTML = `
    <div class="ccb-card-dialog">
      <div class="ccb-desk-head" style="padding:0 0 8px 0;cursor:default">
        <span>🪪 CCbuddy 创作工位卡</span>
        <button id="ccb-card-close" class="ccb-desk-close" type="button">×</button>
      </div>
      <canvas id="ccb-card-canvas" width="900" height="540" style="display:none"></canvas>
      <img id="ccb-card-preview" class="ccb-card-preview" alt="工位卡预览">
      <div class="ccb-row">
        <button id="ccb-card-download" class="ccb-btn primary" style="flex:1" type="button">⬇ 下载 PNG 工位卡</button>
        <button id="ccb-card-close-btn" class="ccb-btn" type="button">关闭</button>
      </div>
    </div>
  `;
  document.body.appendChild(cardModal);

  // ── 2. 状态变量与元素引用 ──
  const $ = (id) => document.getElementById(id);
  const roleSel = $("ccb-role-select");
  const sceneSel = $("ccb-scene-select");
  const petImg = $("ccb-pet-img");
  const eyeOverlay = $("ccb-pet-eye-overlay");
  const stageBg = $("ccb-stage-bg");
  const bubbleEl = $("ccb-stage-bubble");
  const statePill = $("ccb-state-pill");
  const expandBody = $("ccb-expand-body");
  const expandBtn = $("ccb-toggle-expand");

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
  let currentScene = "afternoon";
  let petState = "working"; // working | daydreaming | sleeping | drinking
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

  const STATE_LABEL = {
    working: "专注陪伴",
    daydreaming: "发呆中",
    sleeping: "打盹中",
    drinking: "喝口水中",
  };

  function setExpanded(exp) {
    expandBody.classList.toggle("hidden", !exp);
    drawer.classList.toggle("expanded", exp);
    expandBtn.textContent = exp ? "▴ 收起" : "▾ 展开";
  }

  expandBtn.addEventListener("click", () => {
    setExpanded(expandBody.classList.contains("hidden"));
  });

  // ── 3. CCbd 风格状态与分层眨眼逻辑 ──
  function setPetState(next) {
    petState = next;
    petImg.src = baseSpritePath(currentRole, next);
    const isLayered = LAYERED_EYE_ROLES.has(currentRole);
    if (isLayered && next === "working") {
      eyeOverlay.src = `sprites/${currentRole}/eye_normal.webp`;
      eyeOverlay.style.display = "block";
    } else {
      eyeOverlay.style.display = "none";
    }
    statePill.textContent = STATE_LABEL[next] || "安静陪伴";
  }

  function showBubble(text, ms = 4200) {
    if (!text) return;
    bubbleEl.textContent = text;
    bubbleEl.classList.add("show");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubbleEl.classList.remove("show"), ms);
  }

  function scheduleBlink() {
    clearTimeout(blinkTimer);
    const delay = 3200 + Math.random() * 3200;
    blinkTimer = setTimeout(() => {
      if (petState === "working" && !drawer.classList.contains("hidden")) {
        if (LAYERED_EYE_ROLES.has(currentRole)) {
          eyeOverlay.src = `sprites/${currentRole}/eye_closed.webp`;
          setTimeout(() => {
            if (petState === "working" && LAYERED_EYE_ROLES.has(currentRole)) {
              eyeOverlay.src = `sprites/${currentRole}/eye_normal.webp`;
            }
          }, 150);
        } else {
          petImg.src = `sprites/${currentRole}/working_closed.webp`;
          setTimeout(() => {
            if (petState === "working" && !LAYERED_EYE_ROLES.has(currentRole)) {
              petImg.src = `sprites/${currentRole}/working_normal.webp`;
            }
          }, 150);
        }
      }
      scheduleBlink();
    }, delay);
  }
  scheduleBlink();

  // 闲置状态机：未开番茄钟时 90s → 发呆，240s → 睡觉
  setInterval(() => {
    if (pomoRunning || petState === "drinking") return;
    const idleSec = (Date.now() - lastInteractAt) / 1000;
    if (idleSec >= 240 && petState !== "sleeping") {
      setPetState("sleeping");
    } else if (idleSec >= 90 && idleSec < 240 && petState === "working") {
      setPetState("daydreaming");
    }
  }, 5000);

  $("ccb-pet-btn").addEventListener("click", () => {
    lastInteractAt = Date.now();
    if (petState === "sleeping" || petState === "daydreaming") {
      setPetState("working");
      showBubble(pick(persona.wakeLines || DEFAULT_PERSONA.wakeLines));
      return;
    }
    setPetState("drinking");
    showBubble(pick(persona.clickLines || DEFAULT_PERSONA.clickLines));
    clearTimeout(drinkTimer);
    drinkTimer = setTimeout(() => {
      if (petState === "drinking") setPetState("working");
    }, 3000);
  });

  // ── 4. 拖拽悬浮窗 ──
  const dragHandle = $("ccb-drag-handle");
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let startRight = 20;
  let startBottom = 20;

  dragHandle.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const rect = drawer.getBoundingClientRect();
    startRight = window.innerWidth - rect.right;
    startBottom = window.innerHeight - rect.bottom;
    dragHandle.setPointerCapture(e.pointerId);
  });

  dragHandle.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const nextRight = Math.max(8, Math.min(window.innerWidth - 120, startRight - dx));
    const nextBottom = Math.max(8, Math.min(window.innerHeight - 120, startBottom - dy));
    drawer.style.right = `${nextRight}px`;
    drawer.style.bottom = `${nextBottom}px`;
  });

  dragHandle.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    try { dragHandle.releasePointerCapture(e.pointerId); } catch (_) {}
  });

  // ── 5. 白噪音混音器（优先本地 audio/*.mp3，兜底离线 Web Audio）──
  let audioCtx = null;
  const activeTracks = {};

  function ensureAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function createNoiseBuffer(ctx, type) {
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (type === "warm") {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      } else {
        data[i] = white * 0.25;
      }
    }
    return buf;
  }

  function startWebAudioTrack(name, vol) {
    const ctx = ensureAudioCtx();
    const gain = ctx.createGain();
    gain.gain.value = (vol / 100) * 0.35;
    gain.connect(ctx.destination);

    if (name === "lofi") {
      const freqs = [220, 277.18, 329.63];
      const oscs = freqs.map((f) => {
        const o = ctx.createOscillator();
        o.type = "sine";
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = 0.06;
        o.connect(g);
        g.connect(gain);
        o.start();
        return o;
      });
      activeTracks[name] = {
        setVol: (v) => { gain.gain.value = (v / 100) * 0.35; },
        stop: () => { oscs.forEach((o) => o.stop()); gain.disconnect(); },
      };
    } else {
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, name);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = name === "rain" ? "bandpass" : "lowpass";
      filter.frequency.value = name === "rain" ? 1100 : 420;
      src.connect(filter);
      filter.connect(gain);
      src.start();
      activeTracks[name] = {
        setVol: (v) => { gain.gain.value = (v / 100) * 0.35; },
        stop: () => { src.stop(); gain.disconnect(); },
      };
    }
  }

  function toggleNoise(name, enabled, vol) {
    if (!enabled) {
      if (activeTracks[name]) {
        try { activeTracks[name].stop(); } catch (_) {}
        delete activeTracks[name];
      }
      return;
    }
    if (activeTracks[name]) {
      activeTracks[name].setVol(vol);
      return;
    }
    const audio = new Audio(`audio/${name}.mp3`);
    audio.loop = true;
    audio.volume = Math.max(0, Math.min(1, vol / 100));
    audio.play().then(() => {
      activeTracks[name] = {
        setVol: (v) => { audio.volume = Math.max(0, Math.min(1, v / 100)); },
        stop: () => { audio.pause(); audio.currentTime = 0; },
      };
    }).catch(() => {
      startWebAudioTrack(name, vol);
    });
  }

  ["rain", "warm", "lofi"].forEach((name) => {
    const chk = $(`ccb-snd-${name}`);
    const vol = $(`ccb-vol-${name}`);
    chk.addEventListener("change", () => toggleNoise(name, chk.checked, Number(vol.value)));
    vol.addEventListener("input", () => { if (chk.checked) toggleNoise(name, true, Number(vol.value)); });
  });

  function playChime() {
    try {
      const ctx = ensureAudioCtx();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(528, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.35);
      g.gain.setValueAtTime(0.16, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.0);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 1.05);
    } catch (_) {}
  }

  // ── 6. 番茄钟逻辑（开始专注自动收起为紧凑悬浮倒计时态）──
  function renderPomo() {
    const m = Math.floor(pomoSec / 60);
    const s = pomoSec % 60;
    $("ccb-pomo-time").textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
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

  drawer.querySelectorAll(".ccb-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (pomoRunning) return;
      drawer.querySelectorAll(".ccb-pill").forEach((b) => b.classList.remove("active"));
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
      return;
    }
    pomoRunning = true;
    $("ccb-pomo-start").textContent = "暂停";
    setExpanded(false); // 开始专注后自动收起为紧凑悬浮倒计时态
    setPetState("working");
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
          setTimeout(() => { if (petState === "drinking") setPetState("working"); }, 3500);
        }
      }
    }, 1000);
  });

  $("ccb-pomo-reset").addEventListener("click", () => {
    clearInterval(pomoInterval);
    pomoRunning = false;
    $("ccb-pomo-start").textContent = "开始";
    pomoSec = pomoPresetMin * 60;
    renderPomo();
  });

  // ── 7. 形象、场景与网页纯陪伴开关 ──
  roleSel.addEventListener("change", () => {
    currentRole = roleSel.value;
    setPetState(petState);
    chrome.storage.local.set({ ccBuddyPetRole: currentRole });
  });

  sceneSel.addEventListener("change", () => {
    currentScene = sceneSel.value;
    const s = SCENES.find((x) => x.id === currentScene) || SCENES[1];
    stageBg.src = s.file;
    chrome.storage.local.set({ ccBuddyScene: currentScene });
  });

  $("ccb-web-pet-toggle").addEventListener("change", (e) => {
    const enabled = Boolean(e.target.checked);
    const wsQuickPet = $("ws-quick-pet");
    if (wsQuickPet) wsQuickPet.checked = enabled;
    chrome.storage.local.set({ ccBuddyWebPetEnabled: enabled });
  });

  // ── 8. AI 定制宠物风格（复用 background.js 的 Grok / BYOK 连接）──
  $("ccb-persona-gen").addEventListener("click", async () => {
    const style = ($("ccb-persona-input").value || "").trim();
    if (!style) {
      $("ccb-persona-status").textContent = "请先输入想要的宠物风格，例如：毒舌但温柔的写作搭子";
      return;
    }
    const btn = $("ccb-persona-gen");
    btn.disabled = true;
    btn.textContent = "生成中…";
    $("ccb-persona-status").textContent = "正在通过已连接的模型生成专属台词库…";
    try {
      const res = await chrome.runtime.sendMessage({ type: "CC_GENERATE_PET_PERSONA", style });
      if (!res || !res.ok || !res.persona) {
        throw new Error((res && res.error) || "生成失败，请先在设置中登录 Grok 或配置 API Key");
      }
      persona = { ...DEFAULT_PERSONA, ...res.persona, style };
      await chrome.storage.local.set({ ccBuddyPetPersona: persona });
      $("ccb-persona-status").textContent = `已切换风格：${style}`;
      showBubble(pick(persona.clickLines), 5000);
    } catch (err) {
      $("ccb-persona-status").textContent = `生成失败：${err.message || err}`;
    } finally {
      btn.disabled = false;
      btn.textContent = "生成";
    }
  });

  // ── 9. 工位卡生成（收录/整理/今日采风/今日书桌专注）──
  function loadImg(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function renderWorkstationCard() {
    const stored = await chrome.storage.local.get(["ccLibrary", "ccBuddyFocusStats"]);
    const lib = Array.isArray(stored.ccLibrary) ? stored.ccLibrary : [];
    const totalCollected = lib.length;
    const totalOrganized = lib.filter((x) => x && (x.read || x.analysis)).length;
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

    const canvas = $("ccb-card-canvas");
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;

    const sceneObj = SCENES.find((s) => s.id === currentScene) || SCENES[1];
    const bgImg = await loadImg(sceneObj.file);
    ctx.fillStyle = "#141722";
    ctx.fillRect(0, 0, W, H);
    if (bgImg) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.drawImage(bgImg, 0, 0, W, H);
      ctx.restore();
    }

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "rgba(18, 21, 32, 0.88)");
    grad.addColorStop(1, "rgba(18, 21, 32, 0.62)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px system-ui, -apple-system, sans-serif";
    ctx.fillText("CCbuddy · 今日创作工位卡", 48, 76);

    ctx.fillStyle = "rgba(255,255,255,0.68)";
    ctx.font = "18px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${todayKey()}  ·  ${getRoleMeta(currentRole).label} 值班中`, 48, 112);

    const metrics = [
      { label: "累计收录灵感", val: `${totalCollected} 条` },
      { label: "已整理 / 分析", val: `${totalOrganized} 条` },
      { label: "今日采风 (X/知乎)", val: `${browsingMin} 分钟` },
      { label: "今日书桌专注", val: `${deskMin} 分钟 (${todayPomos}🍅)` },
    ];

    metrics.forEach((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 48 + col * 260;
      const y = 156 + row * 124;
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath();
      ctx.roundRect(x, y, 236, 102, 16);
      ctx.fill();

      ctx.fillStyle = "rgba(255,255,255,0.68)";
      ctx.font = "16px system-ui, -apple-system, sans-serif";
      ctx.fillText(m.label, x + 22, y + 36);

      ctx.fillStyle = "#a5b8ff";
      ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
      ctx.fillText(m.val, x + 22, y + 78);
    });

    const pet = await loadImg(baseSpritePath(currentRole, "working"));
    if (pet) {
      ctx.drawImage(pet, 585, 130, 260, 260);
    }

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "italic 18px system-ui, -apple-system, sans-serif";
    const quote = pick(persona.clickLines || DEFAULT_PERSONA.clickLines);
    ctx.fillText(`“${quote}”`, 48, 466);

    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "14px system-ui, -apple-system, sans-serif";
    ctx.fillText("Local-First · Chill With You Body Doubling", 48, 502);

    $("ccb-card-preview").src = canvas.toDataURL("image/png");
  }

  $("ccb-open-card").addEventListener("click", async () => {
    await renderWorkstationCard();
    cardModal.classList.remove("hidden");
  });
  $("ccb-card-close").addEventListener("click", () => cardModal.classList.add("hidden"));
  $("ccb-card-close-btn").addEventListener("click", () => cardModal.classList.add("hidden"));
  $("ccb-card-download").addEventListener("click", () => {
    const a = document.createElement("a");
    a.download = `CCbuddy-workstation-${todayKey()}.png`;
    a.href = $("ccb-card-canvas").toDataURL("image/png");
    a.click();
  });

  // ── 10. 开关悬浮窗与初始化 ──
  const fabBtn = document.createElement("button");
  fabBtn.id = "ccb-desk-fab";
  fabBtn.type = "button";
  fabBtn.className = "ccb-desk-fab";
  fabBtn.textContent = "🐾 陪伴书桌";
  document.body.appendChild(fabBtn);

  function toggleDrawer() {
    drawer.classList.toggle("hidden");
    const isOpen = !drawer.classList.contains("hidden");
    fabBtn.classList.toggle("hidden", isOpen);
    lastInteractAt = Date.now();
  }

  const wsNavDesk = $("ws-nav-desk");
  if (wsNavDesk) wsNavDesk.addEventListener("click", toggleDrawer);
  fabBtn.addEventListener("click", toggleDrawer);

  $("ccb-desk-close").addEventListener("click", () => {
    drawer.classList.add("hidden");
    fabBtn.classList.remove("hidden");
  });

  const wsQuickPet = $("ws-quick-pet");
  if (wsQuickPet) {
    wsQuickPet.addEventListener("change", () => {
      const v = Boolean(wsQuickPet.checked);
      $("ccb-web-pet-toggle").checked = v;
      chrome.storage.local.set({ ccBuddyWebPetEnabled: v });
    });
  }

  chrome.storage.local.get(
    ["ccBuddyPetRole", "ccBuddyScene", "ccBuddyPetPersona", "ccBuddyFocusStats", "ccBuddyWebPetEnabled"],
    (d) => {
      if (d.ccBuddyPetRole) currentRole = d.ccBuddyPetRole;
      if (d.ccBuddyScene) currentScene = d.ccBuddyScene;
      if (d.ccBuddyPetPersona) persona = { ...DEFAULT_PERSONA, ...d.ccBuddyPetPersona };
      if (d.ccBuddyFocusStats) focusStats = { ...focusStats, ...d.ccBuddyFocusStats };

      roleSel.value = currentRole;
      sceneSel.value = currentScene;
      const s = SCENES.find((x) => x.id === currentScene) || SCENES[1];
      stageBg.src = s.file;
      setPetState("working");
      renderFocusSummary();
      $("ccb-persona-input").value = persona.style || "";
      $("ccb-persona-status").textContent = `当前风格：${persona.style || DEFAULT_PERSONA.style}`;
      const webPetOn = Boolean(d.ccBuddyWebPetEnabled);
      $("ccb-web-pet-toggle").checked = webPetOn;
      if (wsQuickPet) wsQuickPet.checked = webPetOn;
    }
  );
})();
