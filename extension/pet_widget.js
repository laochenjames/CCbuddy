// CCbuddy · 网页端纯陪伴 5 态桌宠（CCbd 分层眨眼 + 上下呼吸浮动 + 零网页行为监控）
(function () {
  "use strict";
  if (window.CCAgentPet) return;

  const LAYERED_EYE_ROLES = new Set(["chabit", "grok", "deepseek"]);

  const DEFAULT_CLICK_LINES = [
    "喝口水，继续按自己的节奏来就好。",
    "我在角落安静陪着你呢。",
    "遇到好内容随时收进书桌就行。",
  ];
  const DEFAULT_WAKE_LINES = [
    "嗯？我醒啦，继续陪你。",
    "刚才打了个盹，现在继续值班。",
  ];

  let enabled = false;
  let role = "chabit";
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

  // 注入轻微上下呼吸浮动样式与分层眼睛定位
  const styleEl = document.createElement("style");
  styleEl.textContent = `
    @keyframes ccax-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
    .ccax-pet-sprite-box { position:relative; width:100%; height:100%; animation:ccax-float 3.2s ease-in-out infinite; }
    .ccax-pet-eye-layer { position:absolute; left:37.11%; top:27.83%; width:24.90%; height:9.77%; pointer-events:none; display:none; }
  `;
  (document.head || document.documentElement).appendChild(styleEl);

  const root = document.createElement("div");
  root.className = "ccax-pet-root";
  root.hidden = true;
  root.innerHTML = `
    <div class="ccax-pet-bubble" role="status" aria-live="polite"></div>
    <div class="ccax-pet-menu" hidden>
      <button type="button" class="ccax-pet-menu-item" data-act="open-lib">📚 打开收录库与陪伴书桌</button>
      <button type="button" class="ccax-pet-menu-item" data-act="hide-pet">🙈 隐藏网页小人</button>
    </div>
    <div class="ccax-pet-avatar-wrap" title="左键互动 · 右键菜单 · 可拖拽">
      <div class="ccax-pet-sprite-box">
        <img class="ccax-pet-img" alt="CCbuddy 陪伴小人">
        <img class="ccax-pet-eye-layer" alt="">
      </div>
    </div>
  `;

  const bubbleEl = root.querySelector(".ccax-pet-bubble");
  const menuEl = root.querySelector(".ccax-pet-menu");
  const avatarWrap = root.querySelector(".ccax-pet-avatar-wrap");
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

  avatarWrap.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    const rect = root.getBoundingClientRect();
    startRight = window.innerWidth - rect.right;
    startBottom = window.innerHeight - rect.bottom;
    avatarWrap.setPointerCapture(e.pointerId);
  });

  avatarWrap.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
    if (!moved) return;
    root.style.right = `${Math.max(8, Math.min(window.innerWidth - 96, startRight - dx))}px`;
    root.style.bottom = `${Math.max(8, Math.min(window.innerHeight - 96, startBottom - dy))}px`;
  });

  avatarWrap.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    try { avatarWrap.releasePointerCapture(e.pointerId); } catch (_) {}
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

  avatarWrap.addEventListener("contextmenu", (e) => {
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
    if (enabled) setState(state);
  }

  function mount() {
    if (!document.body) return;
    document.body.appendChild(root);
    chrome.storage.local.get(["ccBuddyWebPetEnabled", "ccBuddyPetRole", "ccBuddyPetPersona"], applyConfig);
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      const patch = {};
      if (changes.ccBuddyWebPetEnabled) patch.ccBuddyWebPetEnabled = changes.ccBuddyWebPetEnabled.newValue;
      if (changes.ccBuddyPetRole) patch.ccBuddyPetRole = changes.ccBuddyPetRole.newValue;
      if (changes.ccBuddyPetPersona) patch.ccBuddyPetPersona = changes.ccBuddyPetPersona.newValue;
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
