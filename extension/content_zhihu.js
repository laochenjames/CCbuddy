// CCbuddy · 知乎干货收录脚本（支持手动「📥 收进书桌」+ 开启干货收录时静默收录长文回答）
(function () {
  "use strict";
  if (window.__CCBuddyZhihuLoaded) return;
  window.__CCBuddyZhihuLoaded = true;

  const SEEN = new Set();

  function hashId(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    }
    return `zh_${Math.abs(h)}`;
  }

  function showToast(msg) {
    const el = document.createElement("div");
    el.textContent = msg;
    Object.assign(el.style, {
      position: "fixed",
      right: "20px",
      bottom: "24px",
      zIndex: "2147483647",
      background: "rgba(24,26,32,0.92)",
      color: "#fff",
      padding: "8px 14px",
      borderRadius: "10px",
      fontSize: "12px",
      boxShadow: "0 6px 20px rgba(0,0,0,0.3)",
      pointerEvents: "none",
    });
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1800);
  }

  async function saveToLibrary(item, silent) {
    if (!item || !item.text || item.text.length < 30) return;
    const stored = await chrome.storage.local.get(["ccLibrary"]);
    const lib = Array.isArray(stored.ccLibrary) ? stored.ccLibrary : [];
    if (lib.some((x) => x && (x.id === item.id || x.url === item.url))) {
      if (!silent) showToast("已在 CCbuddy 收录库中");
      return;
    }
    lib.unshift({
      id: item.id,
      author: item.author || "知乎答主",
      handle: "知乎",
      text: item.text.slice(0, 2000),
      url: item.url,
      ts: Date.now(),
      read: false,
      source: "zhihu",
    });
    await chrome.storage.local.set({ ccLibrary: lib.slice(0, 1500) });
    if (!silent) showToast("📥 已收进 CCbuddy 收录库");
  }

  function extractCard(card) {
    const titleEl = card.querySelector(".ContentItem-title a, h1.QuestionHeader-title, h1.Post-Title");
    const title = titleEl ? titleEl.textContent.trim() : document.title.replace(/\s*-\s*知乎$/, "");
    const authorEl = card.querySelector(".AuthorInfo-name, .UserLink-link");
    const author = authorEl ? authorEl.textContent.trim() : "知乎答主";
    const bodyEl = card.querySelector(".RichContent-inner, .Post-RichText");
    const body = bodyEl ? bodyEl.innerText.trim() : "";
    const linkEl = card.querySelector(".ContentItem-title a[href]");
    const url = linkEl ? new URL(linkEl.getAttribute("href"), location.origin).href : location.href;
    const text = title ? `【${title}】\n${body}` : body;
    return { id: hashId(url + text.slice(0, 80)), author, text, url };
  }

  function injectButtons() {
    const cards = document.querySelectorAll(".ContentItem.AnswerItem, .ContentItem.ArticleItem, .Post-Main");
    cards.forEach((card) => {
      if (card.dataset.ccbInjected) return;
      card.dataset.ccbInjected = "1";
      const actions = card.querySelector(".ContentItem-actions");
      if (!actions) return;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "📥 收进灵感库";
      Object.assign(btn.style, {
        marginLeft: "12px",
        background: "transparent",
        border: "1px solid rgba(128,128,128,0.3)",
        borderRadius: "6px",
        padding: "2px 8px",
        fontSize: "12px",
        color: "#8590a6",
        cursor: "pointer",
      });
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        saveToLibrary(extractCard(card), false);
      });
      actions.appendChild(btn);

      // 若开启干货收录且正文为深度长文（>= 320 字），静默入库（不发远程 AI）
      chrome.storage.local.get(["ccAutoFilter"], (d) => {
        if (!d.ccAutoFilter) return;
        const item = extractCard(card);
        if (item.text.length >= 320 && !SEEN.has(item.id)) {
          SEEN.add(item.id);
          saveToLibrary(item, true);
        }
      });
    });
  }

  injectButtons();
  const obs = new MutationObserver(() => injectButtons());
  obs.observe(document.body, { childList: true, subtree: true });
})();
