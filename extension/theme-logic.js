/**
 * CCagentX Theme & UX Logic — Pure, decoupled module (Chrome Extension + Node testable)
 */
(function (root) {
  "use strict";

  const THEMES = [
    {
      id: "mono",
      label: "极简黑白",
      shortLabel: "黑白",
      desc: "柔和石墨灰与纯净留白，绿色开关，零冗余干扰",
      swatchBg: "#ffffff",
      swatchAccent: "#3f3f46",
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
      desc: "夜间深度阅读低眩光深色界面",
      swatchBg: "#0b0e14",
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
    if (key === "?" || (key === "/" && evt.shiftKey)) return "toggle-help";
    if (key === "1") return "theme:mono";
    if (key === "2") return "theme:anime";
    if (key === "3") return "theme:obsidian";
    if (key === "4") return "theme:editorial";
    return null;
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
  };

  root.CCThemeLogic = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
