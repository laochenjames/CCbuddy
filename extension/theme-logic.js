/**
 * CCbuddy Theme, Timer & Workbench UX Logic — Pure, decoupled module (Chrome Extension + Node testable)
 */
(function (root) {
  "use strict";

  const THEMES = [
    {
      id: "mono",
      label: "极简黑白",
      shortLabel: "黑白",
      desc: "柔和石墨灰与纯净留白，零冗余干扰",
      swatchBg: "#ffffff",
      swatchAccent: "#18181b",
    },
    {
      id: "anime",
      label: "动漫风",
      shortLabel: "动漫",
      desc: "日漫赛璐璐描边与网点纸质感，樱粉与天青撞色",
      swatchBg: "#fffdf7",
      swatchAccent: "#ff4d6d",
    },
    {
      id: "obsidian",
      label: "静谧深灰",
      shortLabel: "深灰",
      desc: "低眩光暗色阅读界面，夜间长时间使用友好",
      swatchBg: "#0d1117",
      swatchAccent: "#f59e0b",
    },
    {
      id: "editorial",
      label: "杂志编辑",
      shortLabel: "杂志",
      desc: "温润典藏纸感与衬线标题，典雅阅读节奏",
      swatchBg: "#f6f3ec",
      swatchAccent: "#b83b17",
    },
  ];

  const THEME_IDS = THEMES.map((t) => t.id);
  const DEFAULT_THEME = "mono";
  const DEFAULT_VIEW_MODE = "split";

  function resolveTheme(input) {
    const val = String(input || "").trim().toLowerCase();
    return THEME_IDS.includes(val) ? val : DEFAULT_THEME;
  }

  function resolveViewMode(input) {
    const val = String(input || "").trim().toLowerCase();
    return val === "compact" ? "compact" : DEFAULT_VIEW_MODE;
  }

  function clampCardIndex(current, delta, total) {
    if (!Number.isFinite(total) || total <= 0) return -1;
    if (!Number.isFinite(current) || current < 0) {
      return delta >= 0 ? 0 : total - 1;
    }
    const next = current + delta;
    if (next < 0) return 0;
    if (next >= total) return total - 1;
    return next;
  }

  function isEditableTarget(target) {
    if (!target) return false;
    const tag = String(target.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if (target.isContentEditable) return true;
    return false;
  }

  function resolveShortcutAction(evt) {
    if (!evt || evt.ctrlKey || evt.metaKey || evt.altKey) return null;
    const key = String(evt.key || "");
    if (key === "Escape") return "escape";
    if (isEditableTarget(evt.target)) return null;

    if (key === "j" || key === "J" || key === "ArrowDown") return "next-card";
    if (key === "k" || key === "K" || key === "ArrowUp") return "prev-card";
    if (key === "m" || key === "M") return "toggle-read";
    if (key === "/") return "focus-search";
    if (key === "s" || key === "S") return "toggle-sidebar";
    if (key === "v" || key === "V") return "toggle-view";
    if (key === "d" || key === "D") return "toggle-desk";
    if (key === "?" || (key === "/" && evt.shiftKey)) return "toggle-help";
    if (key === "1") return "theme:mono";
    if (key === "2") return "theme:anime";
    if (key === "3") return "theme:obsidian";
    if (key === "4") return "theme:editorial";
    return null;
  }

  function formatPomoTime(totalSeconds) {
    const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function computePomoProgress(presetMin, currentSec) {
    const preset = Number(presetMin) || 0;
    const sec = Math.max(0, Number(currentSec) || 0);
    if (preset <= 0) {
      // Stopwatch mode: gentle repeating 25m visual cycle
      return Math.min(100, Math.round(((sec % 1500) / 1500) * 100));
    }
    const total = preset * 60;
    const elapsed = Math.max(0, total - sec);
    return Math.min(100, Math.round((elapsed / total) * 100));
  }

  function computeFilterCounts(items, statusFilter) {
    const arr = Array.isArray(items) ? items : [];
    const unread = arr.filter((x) => x && x.status !== "read").length;
    const read = arr.filter((x) => x && x.status === "read").length;

    const scoped =
      statusFilter === "read"
        ? arr.filter((x) => x && x.status === "read")
        : statusFilter === "new"
        ? arr.filter((x) => x && x.status !== "read")
        : arr;

    const letterLens = { M: "money", I: "invest", L: "learn", C: "custom" };
    const lenses = { all: scoped.length, M: 0, I: 0, L: 0, C: 0 };
    scoped.forEach((x) => {
      if (!x) return;
      const hits = String(x.hits || "");
      Object.keys(letterLens).forEach((k) => {
        const lens = letterLens[k];
        if (hits.includes(k) || x.analysisLens === lens || x.deepLens === lens) {
          lenses[k] += 1;
        }
      });
    });

    return { total: arr.length, unread, read, lenses };
  }

  const ROLE_FAMILY_ORDER = [
    { key: "chabit", label: "小狗 CICI", match: (id) => id.startsWith("chabit") },
    { key: "grok", label: "Grok", match: (id) => id.startsWith("grok") },
    { key: "deepseek", label: "DeepSeek", match: (id) => id.startsWith("deepseek") },
    { key: "xiaoc", label: "小C", match: (id) => id.startsWith("xiaoc") },
    { key: "maomao", label: "猫猫", match: (id) => id.startsWith("maomao") },
    { key: "longniang", label: "龙娘", match: (id) => id.startsWith("longniang") },
    { key: "baozou", label: "暴走", match: (id) => id.startsWith("baozou") },
  ];

  function groupRolesByFamily(roles) {
    const list = Array.isArray(roles) ? roles : [];
    return ROLE_FAMILY_ORDER.map((fam) => ({
      key: fam.key,
      label: fam.label,
      roles: list.filter((r) => r && fam.match(String(r.id || ""))),
    })).filter((g) => g.roles.length > 0);
  }

  function clampFloatingRect(opts) {
    const margin = Number.isFinite(opts && opts.margin) ? opts.margin : 8;
    const vw = Math.max(100, Number(opts && opts.viewportW) || 1024);
    const vh = Math.max(100, Number(opts && opts.viewportH) || 768);
    const w = Math.min(vw - margin * 2, Math.max(0, Number(opts && opts.width) || 0));
    const h = Math.min(vh - margin * 2, Math.max(0, Number(opts && opts.height) || 0));
    const maxLeft = Math.max(margin, vw - w - margin);
    const maxTop = Math.max(margin, vh - h - margin);
    const left = Math.max(margin, Math.min(maxLeft, Number(opts && opts.left) || 0));
    const top = Math.max(margin, Math.min(maxTop, Number(opts && opts.top) || 0));
    const right = Math.max(margin, Math.round(vw - left - w));
    const bottom = Math.max(margin, Math.round(vh - top - h));
    return {
      left: Math.round(left),
      top: Math.round(top),
      right,
      bottom,
    };
  }

  function chooseExpandDirection(opts) {
    const vh = Math.max(100, Number(opts && opts.viewportH) || 768);
    const top = Math.max(0, Number(opts && opts.top) || 0);
    const bottom =
      opts && Number.isFinite(opts.bottom)
        ? Math.max(0, opts.bottom)
        : Math.max(0, vh - top - (Number(opts && opts.height) || 0));
    return bottom >= top ? "down" : "up";
  }

  function computeExpandedAnchor(opts) {
    const margin = Number.isFinite(opts && opts.margin) ? opts.margin : 8;
    const vw = Math.max(100, Number(opts && opts.viewportW) || 1024);
    const vh = Math.max(100, Number(opts && opts.viewportH) || 768);
    const rect = (opts && opts.rect) || { top: 0, bottom: 250, right: vw - 20, width: 248, height: 250 };
    const expandedW = Math.min(vw - margin * 2, Number(opts && opts.expandedWidth) || 348);

    const spaceAbove = Math.max(0, rect.top);
    const spaceBelow = Math.max(0, vh - rect.bottom);
    const direction = chooseExpandDirection({ top: spaceAbove, bottom: spaceBelow, viewportH: vh });

    const rawRight = Math.round(vw - rect.right);
    const maxRight = Math.max(margin, Math.round(vw - expandedW - margin));
    const right = Math.max(margin, Math.min(maxRight, rawRight));

    if (direction === "down") {
      const top = Math.max(margin, Math.min(Math.round(rect.top), Math.max(margin, vh - margin - 220)));
      const maxHeight = Math.max(240, vh - top - margin);
      return { direction: "down", right, anchorY: "top", offsetY: top, maxHeight };
    }
    const bottom = Math.max(margin, Math.min(Math.round(vh - rect.bottom), Math.max(margin, vh - margin - 220)));
    const maxHeight = Math.max(240, vh - bottom - margin);
    return { direction: "up", right, anchorY: "bottom", offsetY: bottom, maxHeight };
  }

  function computeOrbPopoverRect(opts) {
    const margin = Number.isFinite(opts && opts.margin) ? opts.margin : 10;
    const gap = Number.isFinite(opts && opts.gap) ? opts.gap : 10;
    const vw = Math.max(200, Number(opts && opts.viewportW) || 1024);
    const vh = Math.max(200, Number(opts && opts.viewportH) || 768);
    const orb = (opts && opts.orbRect) || { left: vw - 136, top: vh - 160, right: vw - 20, bottom: vh - 20, width: 116, height: 140 };
    const panelW = Math.min(vw - margin * 2, Number(opts && opts.panelWidth) || 336);

    const spaceAbove = Math.max(0, orb.top - gap - margin);
    const spaceBelow = Math.max(0, vh - orb.bottom - gap - margin);
    const placement = spaceBelow >= spaceAbove ? "below" : "above";

    const orbCenterX = orb.left + orb.width / 2;
    const rawLeft = orbCenterX > vw / 2 ? orb.right - panelW : orb.left;
    const left = Math.max(margin, Math.min(vw - panelW - margin, rawLeft));

    if (placement === "below") {
      return {
        placement: "below",
        left: Math.round(left),
        anchorY: "top",
        offsetY: Math.round(orb.bottom + gap),
        maxHeight: Math.max(220, Math.round(spaceBelow)),
        width: Math.round(panelW),
      };
    }
    return {
      placement: "above",
      left: Math.round(left),
      anchorY: "bottom",
      offsetY: Math.round(vh - orb.top + gap),
      maxHeight: Math.max(220, Math.round(spaceAbove)),
      width: Math.round(panelW),
    };
  }

  const api = {
    THEMES,
    THEME_IDS,
    DEFAULT_THEME,
    DEFAULT_VIEW_MODE,
    resolveTheme,
    resolveViewMode,
    clampCardIndex,
    isEditableTarget,
    resolveShortcutAction,
    formatPomoTime,
    computePomoProgress,
    computeFilterCounts,
    groupRolesByFamily,
    clampFloatingRect,
    chooseExpandDirection,
    computeExpandedAnchor,
    computeOrbPopoverRect,
  };

  root.CCThemeLogic = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
