(function () {
  "use strict";
  try {
    var t = window.localStorage.getItem("ccagentx:theme") || "mono";
    if (["mono", "anime", "obsidian", "editorial"].indexOf(t) === -1) t = "mono";
    document.documentElement.setAttribute("data-theme", t);
  } catch (_) {
    document.documentElement.setAttribute("data-theme", "mono");
  }
})();
