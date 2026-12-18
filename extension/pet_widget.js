// CCbuddy · 网页端同步老铁悬浮球（与书桌内同款圆形场景样式、实时同步形象/天气/人设/大小，零网页行为监控）
(function () {
  "use strict";
  if (window.CCAgentPet) return;

  const LAYERED_EYE_ROLES = new Set(["chabit", "grok", "deepseek"]);
  const SCENES = [
    "morning", "afternoon", "dusk", "night", "rain", "snow", "spring",
    "wintermorning", "winterafternoon", "winterdusk", "winternight",
  ];

  const DEFAULT_CLICK_LINES = [
    "喝口水，继续按自己的节奏来就好。",
    "老铁在角落安静陪着你呢。",
    "遇到好内容随时收进书桌就行。",
  ];
  const DEFAULT_WAKE_LINES = [
    "嗯？老铁醒啦，继续陪你。",
    "刚才打了个盹，现在继续值班。",
  ];

  let enabled = false;
  let role = "chabit";
  let scene = "afternoon";
  let deskWidth = 320;
  let state = "working"; // working | daydreaming | sleeping | drinking
  let clickLines = DEFAULT_CLICK_LINES;
  let wakeLines = DEFAULT_WAKE_LINES;
  let lastClickAt = Date.now();
  let bubbleTimer = 0;
  let drinkTimer = 0;
  let blinkTimer = 0;

  function assetUrl(rel) {
    try {
      return chrome.runtime.getURL(rel);
    } catch (_) {
      return "";
    }
  }

  function baseSpriteUrl(st) {
    const isLayered = LAYERED_EYE_ROLES.has(role);
    if (st === "daydreaming") return assetUrl(`sprites/${role}/daydreaming.webp`);
    if (st === "sleeping") return assetUrl(`sprites/${role}/sleeping.webp`);
    if (st === "drinking") return assetUrl(`sprites/${role}/drinking.webp`);
    return assetUrl(isLayered ? `sprites/${role}/working.webp` : `sprites/${role}/working_normal.webp`);
  }

  function pick(arr) {
    if (!Array.isArray(arr) || !arr.length) return "";
    return arr[Math.floor(Math.random() * arr.length)];
  }

  const styleEl = document.createElement("style");
  styleEl.textContent = `
    @keyframes ccax-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
    .ccax-orb-shell {
      position: relative;
      width: 108px;
      height: 108px;
      border-radius: 50%;
      overflow: hidden;
      border: 3px solid rgba(255, 255, 255, 0.85);
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.32);
      background: #141824;
      cursor: grab;
      user-select: none;
    }
    .ccax-orb-shell:active { cursor: grabbing; }
    .ccax-orb-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      filter: brightness(0.9);
      pointer-events: none;
    }
    .ccax-pet-sprite-box {
      position: absolute;
      left: 50%;
      bottom: -4px;
      transform: translateX(-50%);
      width: 96px;
      height: 96px;
      pointer-events: none;
    }
    .ccax-pet-float-inner {
      position: relative;
      width: 100%;
      height: 100%;
      animation: ccax-float 3.2s ease-in-out infinite;
    }
    .ccax-pet-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.35));
    }
    .ccax-pet-eye-layer {
      position: absolute;
      left: 37.11%;
      top: 27.83%;
      width: 24.90%;
      height: 9.77%;
      pointer-events: none;
      display: none;
    }
  `;
  (document.head || document.documentElement).appendChild(styleEl);

  const root = document.createElement("div");
  root.className = "ccax-pet-root";
  root.hidden = true;
  root.style.transformOrigin = "bottom right";
  root.innerHTML = `
    <div class="ccax-pet-bubble" role="status" aria-live="polite"></div>
    <div class="ccax-pet-menu" hidden>
      <button type="button" class="ccax-pet-menu-item" data-act="open-lib">📚 打开老铁书桌</button>
      <button type="button" class="ccax-pet-menu-item" data-act="rand-scene">🎲 随机切换天气</button>
      <button type="button" class="ccax-pet-menu-item" data-act="hide-pet">🙈 暂时隐藏老铁</button>
    </div>
    <div class="ccax-orb-shell" title="左键互动 · 右键菜单 · 可拖拽">
      <img class="ccax-orb-bg" alt="">
      <div class="ccax-pet-sprite-box">
        <div class="ccax-pet-float-inner">
          <img class="ccax-pet-img" alt="CCbuddy 赛博老铁">
          <img class="ccax-pet-eye-layer" alt="">
        </div>
      </div>
    </div>
  `;

  const bubbleEl = root.querySelector(".ccax-pet-bubble");
  const menuEl = root.querySelector(".ccax-pet-menu");
  const orbShell = root.querySelector(".ccax-orb-shell");
  const bgEl = root.querySelector(".ccax-orb-bg");
  const imgEl = root.querySelector(".ccax-pet-img");
  const eyeEl = root.querySelector(".ccax-pet-eye-layer");

  function setState(next) {
    state = next;
    const url = baseSpriteUrl(next);
    if (url && imgEl.src !== url) imgEl.src = url;
    if (LAYERED_EYE_ROLES.has(role) && next === "working") {
      eyeEl.src = assetUrl(`sprites/${role}/eye_normal.webp`);
      eyeEl.style.display = "block";
    } else {
      eyeEl.style.display = "none";
    }
  }

  function applyScene(sc) {
    scene = sc || "afternoon";
    const u = assetUrl(`scenes/${scene}.webp`);
    if (u && bgEl.src !== u) bgEl.src = u;
  }

  function applyScale(w) {
    deskWidth = Number(w) || 320;
    const scale = Math.max(0.82, Math.min(1.35, deskWidth / 320));
    root.style.transform = `scale(${scale})`;
  }

  function showBubble(text, ms = 3600) {
    if (!text) return;
    bubbleEl.textContent = text;
    bubbleEl.classList.add("show");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubbleEl.classList.remove("show"), ms);
  }

  function scheduleBlink() {
    clearTimeout(blinkTimer);
    blinkTimer = setTimeout(() => {
      if (enabled && state === "working") {
        if (LAYERED_EYE_ROLES.has(role)) {
          eyeEl.src = assetUrl(`sprites/${role}/eye_closed.webp`);
          setTimeout(() => {
            if (state === "working" && LAYERED_EYE_ROLES.has(role)) {
              eyeEl.src = assetUrl(`sprites/${role}/eye_normal.webp`);
            }
          }, 150);
        } else {
          imgEl.src = assetUrl(`sprites/${role}/working_closed.webp`);
          setTimeout(() => {
            if (state === "working" && !LAYERED_EYE_ROLES.has(role)) {
              imgEl.src = assetUrl(`sprites/${role}/working_normal.webp`);
            }
          }, 150);
        }
      }
      scheduleBlink();
    }, 3200 + Math.random() * 3200);
  }
  scheduleBlink();

  setInterval(() => {
    if (!enabled || state === "drinking") return;
    const idleSec = (Date.now() - lastClickAt) / 1000;
    if (idleSec >= 240 && state !== "sleeping") {
      setState("sleeping");
    } else if (idleSec >= 90 && idleSec < 240 && state === "working") {
      setState("daydreaming");
    }
  }, 6000);

  let dragging = false;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let startRight = 24;
  let startBottom = 24;

  orbShell.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    const rect = root.getBoundingClientRect();
    startRight = window.innerWidth - rect.right;
    startBottom = window.innerHeight - rect.bottom;
    orbShell.setPointerCapture(e.pointerId);
  });

  orbShell.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
    if (!moved) return;
    root.style.right = `${Math.max(8, Math.min(window.innerWidth - 108, startRight - dx))}px`;
    root.style.bottom = `${Math.max(8, Math.min(window.innerHeight - 108, startBottom - dy))}px`;
  });

  orbShell.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    try { orbShell.releasePointerCapture(e.pointerId); } catch (_) {}
    if (moved) return;
    menuEl.hidden = true;
    lastClickAt = Date.now();
    if (state === "sleeping" || state === "daydreaming") {
      setState("working");
      showBubble(pick(wakeLines));
    } else {
      setState("drinking");
      showBubble(pick(clickLines));
      clearTimeout(drinkTimer);
      drinkTimer = setTimeout(() => {
        if (state === "drinking") setState("working");
      }, 3000);
    }
  });

  orbShell.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    menuEl.hidden = !menuEl.hidden;
  });

  menuEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    menuEl.hidden = true;
    const act = btn.dataset.act;
    if (act === "open-lib") {
      chrome.runtime.sendMessage({ type: "CCAGENT_OPEN_LIBRARY" });
    } else if (act === "rand-scene") {
      const next = pick(SCENES.filter((s) => s !== scene)) || "afternoon";
      applyScene(next);
      chrome.storage.local.set({ ccBuddyScene: next });
    } else if (act === "hide-pet") {
      enabled = false;
      root.hidden = true;
      chrome.storage.local.set({ ccBuddyWebPetEnabled: false });
    }
  });

  document.addEventListener("click", (e) => {
    if (!root.contains(e.target)) menuEl.hidden = true;
  });

  function applyConfig(d) {
    if (d.ccBuddyPetRole) role = d.ccBuddyPetRole;
    if (d.ccBuddyScene) applyScene(d.ccBuddyScene);
    if (d.ccBuddyDeskWidth) applyScale(d.ccBuddyDeskWidth);
    if (d.ccBuddyPetPersona) {
      if (Array.isArray(d.ccBuddyPetPersona.clickLines) && d.ccBuddyPetPersona.clickLines.length) {
        clickLines = d.ccBuddyPetPersona.clickLines;
      }
      if (Array.isArray(d.ccBuddyPetPersona.wakeLines) && d.ccBuddyPetPersona.wakeLines.length) {
        wakeLines = d.ccBuddyPetPersona.wakeLines;
      }
    }
    if (typeof d.ccBuddyWebPetEnabled === "boolean") {
      enabled = d.ccBuddyWebPetEnabled;
    }
    root.hidden = !enabled;
    if (enabled) {
      applyScene(scene);
      setState(state);
    }
  }

  function mount() {
    if (!document.body) return;
    document.body.appendChild(root);
    chrome.storage.local.get(
      ["ccBuddyWebPetEnabled", "ccBuddyPetRole", "ccBuddyScene", "ccBuddyPetPersona", "ccBuddyDeskWidth"],
      applyConfig
    );
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      const patch = {};
      if (changes.ccBuddyWebPetEnabled) patch.ccBuddyWebPetEnabled = changes.ccBuddyWebPetEnabled.newValue;
      if (changes.ccBuddyPetRole) patch.ccBuddyPetRole = changes.ccBuddyPetRole.newValue;
      if (changes.ccBuddyScene) patch.ccBuddyScene = changes.ccBuddyScene.newValue;
      if (changes.ccBuddyPetPersona) patch.ccBuddyPetPersona = changes.ccBuddyPetPersona.newValue;
      if (changes.ccBuddyDeskWidth) patch.ccBuddyDeskWidth = changes.ccBuddyDeskWidth.newValue;
      if (Object.keys(patch).length) applyConfig(patch);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }

  window.CCAgentPet = {
    notifyCollected: () => {},
    setWorking: () => {},
    setIdle: () => {},
    showBubble: () => {},
  };
})();
