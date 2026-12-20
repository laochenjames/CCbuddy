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
    .ccax-pet-root.is-dragging {
      transition: none !important;
    }
    .ccax-pet-root.is-docked {
      width: auto !important;
      height: auto !important;
      opacity: 0.92;
      transform: none !important;
    }
    .ccax-pet-root.is-docked .ccax-pet-bubble,
    .ccax-pet-root.is-docked .ccax-pet-menu,
    .ccax-pet-root.is-docked .ccax-orb-bg,
    .ccax-pet-root.is-docked .ccax-pet-sprite-box {
      display: none !important;
    }
    .ccax-pet-root.is-docked .ccax-orb-shell {
      padding: 0 !important;
      border: none !important;
      background: #5b7cfa !important;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.28) !important;
    }
    .ccax-pet-root.is-docked[data-dock="left"] .ccax-orb-shell {
      width: 24px !important;
      height: 64px !important;
      border-radius: 0 12px 12px 0 !important;
    }
    .ccax-pet-root.is-docked[data-dock="right"] .ccax-orb-shell {
      width: 24px !important;
      height: 64px !important;
      border-radius: 12px 0 0 12px !important;
    }
    .ccax-pet-root.is-docked[data-dock="top"] .ccax-orb-shell {
      width: 64px !important;
      height: 24px !important;
      border-radius: 0 0 12px 12px !important;
    }
    .ccax-pet-root.is-docked[data-dock="bottom"] .ccax-orb-shell {
      width: 64px !important;
      height: 24px !important;
      border-radius: 12px 12px 0 0 !important;
    }
  `;
  (document.head || document.documentElement).appendChild(styleEl);

  const root = document.createElement("div");
  root.className = "ccax-pet-root";
  root.hidden = true;
  root.style.transformOrigin = "top left";
  root.style.right = "auto";
  root.style.bottom = "auto";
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

  const ORB_POS_KEY = "ccbuddy_web_orb_pos_v1";
  const DOCK_SNAP = 32;
  let orbLeft = 0;
  let orbTop = 0;
  let dockSide = ""; // "" | "left" | "right" | "top" | "bottom"
  let dockTimer = 0;
  let orbHovering = false;
  let lastUndockAt = 0;

  function getScale() {
    return Math.max(0.82, Math.min(1.35, (Number(deskWidth) || 320) / 320));
  }

  function getOrbDims() {
    const s = getScale();
    return { width: 108 * s, height: 108 * s };
  }

  function clampOrbPosition(left, top) {
    const { width, height } = getOrbDims();
    const maxL = Math.max(8, window.innerWidth - width - 8);
    const maxT = Math.max(8, window.innerHeight - height - 8);
    return {
      left: Math.max(8, Math.min(maxL, Math.round(left))),
      top: Math.max(8, Math.min(maxT, Math.round(top))),
    };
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
    root.classList.toggle("is-docked", on);
    root.dataset.dock = on ? dockSide : "";
    if (!on) {
      syncDockedOrbCoords();
      root.style.left = `${orbLeft}px`;
      root.style.top = `${orbTop}px`;
      root.style.transform = `scale(${getScale()})`;
      return;
    }
    const { width, height } = getOrbDims();
    if (dockSide === "left") {
      root.style.left = "0px";
      root.style.top = `${Math.max(12, Math.min(window.innerHeight - 76, orbTop + height / 2 - 32))}px`;
    } else if (dockSide === "right") {
      root.style.left = `${window.innerWidth - 24}px`;
      root.style.top = `${Math.max(12, Math.min(window.innerHeight - 76, orbTop + height / 2 - 32))}px`;
    } else if (dockSide === "top") {
      root.style.left = `${Math.max(12, Math.min(window.innerWidth - 76, orbLeft + width / 2 - 32))}px`;
      root.style.top = "0px";
    } else if (dockSide === "bottom") {
      root.style.left = `${Math.max(12, Math.min(window.innerWidth - 76, orbLeft + width / 2 - 32))}px`;
      root.style.top = `${window.innerHeight - 24}px`;
    }
  }

  function applyOrbPosition(left, top, persist) {
    const pos = clampOrbPosition(left, top);
    orbLeft = pos.left;
    orbTop = pos.top;
    root.style.left = `${orbLeft}px`;
    root.style.top = `${orbTop}px`;
    if (root.classList.contains("is-docked")) applyDockVisual(true);
    if (persist) {
      try {
        window.localStorage.setItem(ORB_POS_KEY, JSON.stringify({ left: orbLeft, top: orbTop, dock: dockSide }));
      } catch (_) {}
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
      if (!orbHovering && menuEl.hidden && !dragging && !root.hidden) {
        applyDockVisual(true);
      }
    }, ms);
  }

  function initOrbPosition() {
    let saved = null;
    try {
      const raw = window.localStorage.getItem(ORB_POS_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (_) {}
    const { width, height } = getOrbDims();
    const defaultLeft = window.innerWidth - width - 22;
    const defaultTop = window.innerHeight - height - 24;
    orbLeft = saved && Number.isFinite(saved.left) ? saved.left : defaultLeft;
    orbTop = saved && Number.isFinite(saved.top) ? saved.top : defaultTop;
    dockSide = saved && ["left", "right", "top", "bottom"].includes(saved.dock) ? saved.dock : "";
    applyOrbPosition(orbLeft, orbTop, false);
    if (dockSide && !root.hidden) scheduleDock(0);
  }

  function applyScale(w) {
    deskWidth = Number(w) || 320;
    if (!root.classList.contains("is-docked")) {
      root.style.transform = `scale(${getScale()})`;
    }
    applyOrbPosition(orbLeft, orbTop, false);
  }

  root.addEventListener("mouseenter", () => {
    orbHovering = true;
    clearTimeout(dockTimer);
    if (dockSide && root.classList.contains("is-docked")) undockOrb();
  });
  root.addEventListener("mouseleave", () => {
    orbHovering = false;
    scheduleDock(240);
  });
  window.addEventListener("resize", () => {
    if (!root.hidden) {
      syncDockedOrbCoords();
      applyOrbPosition(orbLeft, orbTop, false);
    }
  });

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
  let dragOriginLeft = 0;
  let dragOriginTop = 0;

  orbShell.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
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
      root.classList.add("is-dragging");
      root.classList.remove("is-docked");
      root.style.transform = `scale(${getScale()})`;
    }
    if (!moved) return;
    applyOrbPosition(dragOriginLeft + dx, dragOriginTop + dy, false);
  });

  orbShell.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    root.classList.remove("is-dragging");
    try { orbShell.releasePointerCapture(e.pointerId); } catch (_) {}
    if (moved) {
      updateDockSideFromPosition();
      if (dockSide && !menuEl.hidden) menuEl.hidden = true;
      applyOrbPosition(orbLeft, orbTop, true);
      scheduleDock(1000);
      return;
    }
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
    scheduleDock(2500);
  });

  orbShell.addEventListener("pointercancel", (e) => {
    if (!dragging) return;
    dragging = false;
    root.classList.remove("is-dragging");
    try { orbShell.releasePointerCapture(e.pointerId); } catch (_) {}
    if (moved) {
      updateDockSideFromPosition();
      if (dockSide && !menuEl.hidden) menuEl.hidden = true;
      applyOrbPosition(orbLeft, orbTop, true);
      scheduleDock(1000);
    }
  });

  orbShell.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    menuEl.hidden = !menuEl.hidden;
    if (!menuEl.hidden) {
      undockOrb();
    } else {
      scheduleDock(1500);
    }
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
      initOrbPosition();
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
