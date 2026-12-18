(function () {
  const MISSED_VISIBLE_MS = 1500;
  const BATCH_CONCURRENCY = 2;
  const LETTER_LABEL = { M: "赚钱", I: "交易", L: "AI", R: "互动", C: "自定义" };
  const LETTER_LENS = { M: "money", I: "invest", L: "learn", R: "reply", C: "custom" };

  let allItems = [];
  let qualifiers = {};
  let customPersona = "";
  let currentFilter = "new";
  let currentLensFilter = "all";
  let searchQuery = "";
  let searchTimer = 0;
  let batchRunning = false;
  let batchCancelled = false;
  const selectedIds = new Set();
  let lastVisibleIds = [];
  const activePorts = new Map();

  function hashStr(s) {
    let h = 5381;
    const str = String(s || "");
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  function currentQualSigFor(personaId) {
    if (personaId === "custom") return hashStr(customPersona || "");
    const q = qualifiers && typeof qualifiers[personaId] === "string" ? qualifiers[personaId].trim().slice(0, 60) : "";
    return hashStr(q);
  }

  function primaryPersonaOf(it) {
    const firstLetter = String(it.hits || "").split("").find((l) => LETTER_LENS[l]) || "M";
    return LETTER_LENS[firstLetter] || "money";
  }

  function isAnalysisStale(it) {
    if (!it.analysis) return false;
    const pid = it.analysisLens || primaryPersonaOf(it);
    return (it.analysisQualifierSig || "") !== currentQualSigFor(pid);
  }

  function needsAnalysis(it) {
    return !it.analysis;
  }

  const { escapeHtml, renderSimpleMarkdown } = globalThis.CCShared;

  function isMissed() {
    return false;
  }

  function fmtDay(ts) {
    const d = new Date(ts || Date.now());
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function fmtTime(ts) {
    const d = new Date(ts || Date.now());
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function fmtViewInfo(it) {
    if (it.engaged) return "已互动";
    const ms = Number(it.visibleMs) || 0;
    if (ms < 100) return "快速收录";
    return `停留 ${(ms / 1000).toFixed(1)}s`;
  }

  function cleanSnippet(text) {
    const lines = String(text || "")
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("作者：") && !l.startsWith("链接："));
    const body = lines.join("\n").trim() || "（无正文）";
    return body.length > 280 ? body.slice(0, 280) + "…" : body;
  }

  function formatHitsText(hitsStr) {
    const labels = String(hitsStr || "")
      .split("")
      .map((l) => LETTER_LABEL[l])
      .filter(Boolean);
    return labels.length ? labels.join(" / ") : "精选";
  }

  function updateCountsAndTabs() {
    const logic = globalThis.CCThemeLogic;
    const counts = logic
      ? logic.computeFilterCounts(allItems, currentFilter)
      : {
          total: allItems.length,
          unread: allItems.filter((x) => x.status !== "read").length,
          read: allItems.filter((x) => x.status === "read").length,
          lenses: { all: allItems.length, M: 0, I: 0, L: 0, C: 0 },
        };

    const i18n = globalThis.CCI18n;
    const t = (k) => (i18n ? i18n.t(k) : k);

    const tabNew = document.querySelector('.lib-tab[data-filter="new"]');
    const tabRead = document.querySelector('.lib-tab[data-filter="read"]');
    if (tabNew) {
      tabNew.innerHTML = `${escapeHtml(t("tabNew"))} <span class="lib-tab-count">${counts.unread}</span>`;
      tabNew.setAttribute("aria-selected", currentFilter === "new" ? "true" : "false");
    }
    if (tabRead) {
      tabRead.innerHTML = `${escapeHtml(t("tabRead"))} <span class="lib-tab-count">${counts.read}</span>`;
      tabRead.setAttribute("aria-selected", currentFilter === "read" ? "true" : "false");
    }

    const lensMap = {
      all: t("lensAll"),
      M: t("lensMoney"),
      I: t("lensInvest"),
      L: t("lensAi"),
      C: t("lensCustom"),
    };
    document.querySelectorAll(".lib-lens-pill").forEach((btn) => {
      const k = btn.dataset.lens || "all";
      const label = lensMap[k] || k;
      const n = counts.lenses[k] ?? 0;
      btn.innerHTML = n > 0 ? `${escapeHtml(label)} <span class="lib-lens-count">${n}</span>` : escapeHtml(label);
      btn.setAttribute("aria-selected", currentLensFilter === k ? "true" : "false");
    });

    const summaryEl = document.getElementById("lib-summary");
    if (summaryEl) {
      summaryEl.textContent = `共 ${counts.total} 条 · 未看 ${counts.unread}`;
    }

    const navCount = document.getElementById("ws-nav-lib-count");
    if (navCount) navCount.textContent = String(counts.unread);
  }

  function updateSummaryAndEstimate() {
    updateCountsAndTabs();
    const pendingAll = allItems.filter(needsAnalysis).length;
    const pendingNew = allItems.filter((x) => x.status !== "read" && needsAnalysis(x)).length;
    const btnAll = document.getElementById("btn-batch-all");
    const btnNew = document.getElementById("btn-batch-new");
    if (btnAll) {
      btnAll.textContent = `一键分析（${pendingAll}）`;
      btnAll.disabled = batchRunning || pendingAll === 0;
    }
    if (btnNew) {
      btnNew.textContent = `只分析新增（${pendingNew}）`;
      btnNew.disabled = batchRunning || pendingNew === 0;
    }
    const estEl = document.getElementById("batch-estimate");
    if (estEl) {
      estEl.textContent = `待分析 ${pendingAll} 条（新增 ${pendingNew} 条）`;
    }
  }

  function sendAction(payload) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: "CCAGENT_LIBRARY_ACTION", ...payload }, (res) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message || "通信失败" });
          return;
        }
        resolve(res || { ok: false, error: "请求失败" });
      });
    });
  }

  function requestAnalyzeOnce(item) {
    const personaId = primaryPersonaOf(item);
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(
        {
          type: "CCAGENT_LENS_ANALYZE",
          text: item.text || "",
          url: item.url || "",
          images: item.images || [],
          persona_id: personaId,
          depth: "fast",
          prejudged: true,
          pre_reason: item.reason || "",
          no_persist: true,
          no_history: true,
          force: true,
        },
        (res) => {
          const err = chrome.runtime.lastError;
          if (err || !res || !res.ok) {
            resolve({ ok: false, error: (res && res.error) || (err && err.message) || "请求失败" });
          } else {
            resolve({ ok: true, markdown: res.markdown || "", personaId });
          }
        }
      );
    });
  }

  async function runBatchAnalyze(onlyNew) {
    if (batchRunning) return;
    const queue = allItems.filter((x) => needsAnalysis(x) && (!onlyNew || x.status !== "read"));
    if (!queue.length) return;

    batchRunning = true;
    batchCancelled = false;
    updateSummaryAndEstimate();

    const wrap = document.getElementById("batch-progress-wrap");
    const txt = document.getElementById("batch-progress-text");
    const fill = document.getElementById("batch-progress-fill");
    wrap.classList.remove("hidden");

    let done = 0;
    let okCount = 0;
    let failCount = 0;
    let cursor = 0;
    const total = queue.length;

    const updateProgress = () => {
      const pct = Math.round((done / total) * 100);
      fill.style.width = `${pct}%`;
      txt.textContent = batchCancelled
        ? `已取消（完成 ${okCount}/${total}，失败 ${failCount}）`
        : `分析中 ${done}/${total}（成功 ${okCount}，失败 ${failCount}）…`;
    };
    updateProgress();

    const worker = async () => {
      while (!batchCancelled && cursor < total) {
        const item = queue[cursor++];
        let res = await requestAnalyzeOnce(item);
        if (!res.ok && !batchCancelled) {
          res = await requestAnalyzeOnce(item);
        }
        if (res.ok && res.markdown) {
          const qualSig = currentQualSigFor(res.personaId);
          item.analysis = res.markdown;
          item.analysisLens = res.personaId;
          item.analyzedAt = Date.now();
          item.analysisQualifierSig = qualSig;
          await sendAction({
            action: "save_analysis",
            id: item.id,
            analysis: item.analysis,
            analysisLens: item.analysisLens,
            analyzedAt: item.analyzedAt,
            analysisQualifierSig: qualSig,
          });
          okCount++;
          updateCardAnalysis(item);
        } else {
          failCount++;
        }
        done++;
        updateProgress();
        updateSummaryAndEstimate();
      }
    };

    const workers = [];
    for (let i = 0; i < Math.min(BATCH_CONCURRENCY, total); i++) workers.push(worker());
    await Promise.all(workers);

    batchRunning = false;
    updateSummaryAndEstimate();
    if (!batchCancelled) {
      txt.textContent = `已完成 ${okCount}/${total}${failCount ? `（失败 ${failCount} 条，可再次点击续跑）` : ""}`;
      setTimeout(() => {
        if (!batchRunning) wrap.classList.add("hidden");
      }, 3000);
    } else {
      setTimeout(() => {
        if (!batchRunning) wrap.classList.add("hidden");
      }, 2000);
    }
  }

  function runItemAnalysis(item, depth, boxEl, force) {
    const oldPort = activePorts.get(item.id);
    if (oldPort) {
      try { oldPort.disconnect(); } catch (_) {}
      activePorts.delete(item.id);
    }
    boxEl.classList.remove("hidden");
    boxEl.innerHTML = `<div class="lib-analysis-status">${depth === "deep" ? "正在联网深挖核实…" : "正在生成阅读导航…"}</div>`;

    const personaId = primaryPersonaOf(item);
    const port = chrome.runtime.connect({ name: "cc-lens-stream" });
    activePorts.set(item.id, port);
    let streamText = "";
    let finished = false;

    const kickerHtml =
      depth === "deep"
        ? `<div class="lib-analysis-kicker"><span>联网深挖核查</span><span>${escapeHtml({ money: "赚钱", invest: "交易", learn: "AI", reply: "互动", custom: "自定义" }[personaId] || personaId)}</span></div>`
        : `<div class="lib-analysis-kicker"><span>快速解读</span><span>${escapeHtml({ money: "赚钱", invest: "交易", learn: "AI", reply: "互动", custom: "自定义" }[personaId] || personaId)}</span></div>`;

    port.onMessage.addListener(async (res) => {
      if (!res) return;
      if (res.type === "delta" && res.text) {
        streamText += res.text;
        boxEl.innerHTML = `${kickerHtml}${renderSimpleMarkdown(streamText)}`;
      } else if (res.type === "done") {
        finished = true;
        const md = res.markdown || streamText;
        const notice = res.notice ? `<div class="lib-analysis-status" style="margin-bottom:6px;">${escapeHtml(res.notice)}</div>` : "";
        boxEl.innerHTML = `${kickerHtml}${notice}${renderSimpleMarkdown(md)}`;
        if (depth === "fast" && md) {
          const qualSig = currentQualSigFor(personaId);
          const saveRes = await sendAction({
            action: "save_analysis",
            id: item.id,
            analysis: md,
            analysisLens: personaId,
            analyzedAt: Date.now(),
            analysisQualifierSig: qualSig,
          });
          if (!saveRes.ok) {
            renderErrorBanner({ reason: saveRes.error || "保存分析失败" });
          } else {
            item.analysis = md;
            item.analysisLens = personaId;
            item.analyzedAt = Date.now();
            item.analysisQualifierSig = qualSig;
            item.analysisState = "done";
            const card = document.querySelector(`.lib-card[data-id="${CSS.escape(String(item.id))}"]`);
            const fastBtn = card && card.querySelector(".act-fast");
            if (fastBtn) fastBtn.textContent = "重跑分析";
            updateSummaryAndEstimate();
          }
        } else if (depth === "deep" && md) {
          if (res.deepSaveError) {
            renderErrorBanner({ reason: res.deepSaveError });
          } else {
            item.deepAnalysis = md.length > 4000 ? md.slice(0, 3990) + "…（已截断保存）" : md;
            item.deepAnalyzedAt = Date.now();
            item.deepLens = personaId;
            const card = document.querySelector(`.lib-card[data-id="${CSS.escape(String(item.id))}"]`);
            const deepBtn = card && card.querySelector(".act-deep");
            if (deepBtn) deepBtn.textContent = "重新深挖";
          }
        }
        activePorts.delete(item.id);
        try { port.disconnect(); } catch (_) {}
      } else if (res.type === "error") {
        finished = true;
        boxEl.innerHTML = `<div class="lib-analysis-err">${escapeHtml(res.error || "分析失败")}</div>`;
        activePorts.delete(item.id);
        try { port.disconnect(); } catch (_) {}
      }
    });

    port.onDisconnect.addListener(() => {
      if (activePorts.get(item.id) === port) activePorts.delete(item.id);
      if (!finished && !streamText) {
        boxEl.innerHTML = '<div class="lib-analysis-err">连接中断，请重试</div>';
      }
    });

    const msg = {
      type: "CCAGENT_LENS_ANALYZE",
      text: item.text || "",
      url: item.url || "",
      images: item.images || [],
      persona_id: personaId,
      depth,
      no_persist: true,
      no_history: depth === "fast",
      force: Boolean(force),
    };
    if (depth !== "deep") {
      msg.prejudged = true;
      if (item.reason) msg.pre_reason = item.reason;
    } else if (item.analysis && item.analysisLens === personaId) {
      msg.prior_analysis = item.analysis;
      msg.prior_stale = isAnalysisStale(item);
    }
    port.postMessage(msg);
  }

  function renderErrorBanner(err) {
    const el = document.getElementById("lib-error-banner");
    if (!el) return;
    if (err) {
      const detail = err.reason ? `（${err.reason}）` : "";
      el.innerHTML = `<span>${escapeHtml(`收录写入失败，已清理旧条目 / 请清理库${detail}`)}</span><button type="button" class="lib-btn lib-err-dismiss">知道了</button>`;
      el.classList.remove("hidden");
      const btn = el.querySelector(".lib-err-dismiss");
      if (btn) {
        btn.addEventListener("click", async () => {
          await sendAction({ action: "dismiss_error" });
          renderErrorBanner(null);
        });
      }
    } else {
      el.innerHTML = "";
      el.classList.add("hidden");
    }
  }

  function updateCardAnalysis(it) {
    if (!it || !it.id) return;
    const card = document.querySelector(`.lib-card[data-id="${CSS.escape(String(it.id))}"]`);
    if (!card) return;
    const hasAnalysis = Boolean(it.analysis);
    const stale = isAnalysisStale(it);
    const fastBtn = card.querySelector(".act-fast");
    if (fastBtn) {
      fastBtn.textContent = hasAnalysis ? (stale ? "重新分析" : "重跑分析") : "详细分析";
    }
    if (activePorts.has(it.id)) return;
    const box = card.querySelector(".lib-analysis-fast");
    if (box && hasAnalysis) {
      box.classList.remove("hidden");
      const lensText = { money: "赚钱", invest: "交易", learn: "AI", reply: "互动", custom: "自定义" }[it.analysisLens || primaryPersonaOf(it)] || "解读";
      box.innerHTML = `<div class="lib-analysis-kicker"><span>快速解读</span><span>${escapeHtml(lensText)}</span></div>${stale ? '<div class="lib-stale-tag">定语已变更，建议重跑分析</div>' : ""}${renderSimpleMarkdown(it.analysis)}`;
    }
  }

  function updateSelectionUI() {
    const validIds = new Set(allItems.map((x) => String(x.id)));
    for (const id of selectedIds) {
      if (!validIds.has(id)) selectedIds.delete(id);
    }
    const chkAll = document.getElementById("chk-select-all");
    const delBtn = document.getElementById("btn-delete-selected");
    const visibleTotal = lastVisibleIds.length;
    const visibleSelected = lastVisibleIds.filter((id) => selectedIds.has(id)).length;
    if (chkAll) {
      chkAll.disabled = visibleTotal === 0;
      chkAll.checked = visibleTotal > 0 && visibleSelected === visibleTotal;
      chkAll.indeterminate = visibleSelected > 0 && visibleSelected < visibleTotal;
    }
    if (delBtn) {
      const count = selectedIds.size;
      delBtn.disabled = count === 0;
      delBtn.textContent = count > 0 ? `删除已选 (${count})` : "删除已选";
    }
  }

  function render() {
    const savedScrollY = window.scrollY;
    updateSummaryAndEstimate();
    const main = document.getElementById("lib-main");
    let list = allItems.slice();
    if (currentFilter === "missed") list = list.filter(isMissed);
    else if (currentFilter === "new") list = list.filter((x) => x.status !== "read");
    else if (currentFilter === "read") list = list.filter((x) => x.status === "read");

    if (currentLensFilter !== "all") {
      const targetLens = LETTER_LENS[currentLensFilter];
      list = list.filter((x) => {
        if (String(x.hits || "").includes(currentLensFilter)) return true;
        if (targetLens && (x.analysisLens === targetLens || x.deepLens === targetLens)) return true;
        return false;
      });
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const tokens = q.split(/\s+/).filter(Boolean);
      list = list.filter((x) => {
        const hay = `${x.author || ""}\n${x.text || ""}\n${x.reason || ""}\n${x.analysis || ""}\n${x.deepAnalysis || ""}`.toLowerCase();
        return tokens.every((tk) => hay.includes(tk));
      });
    }

    if (!list.length) {
      lastVisibleIds = [];
      updateSelectionUI();
      const hasSubFilter = currentLensFilter !== "all" || Boolean(q);
      if (hasSubFilter) {
        main.innerHTML = `
          <div class="lib-empty">
            <h3 class="lib-empty-title">没有找到匹配的灵感条目</h3>
            <p class="lib-empty-desc">当前筛选条件（视角或搜索词）下暂无结果，可以清空条件查看全部收录。</p>
            <button type="button" id="btn-reset-filters" class="lib-btn primary">重置筛选条件</button>
          </div>
        `;
        const resetBtn = document.getElementById("btn-reset-filters");
        if (resetBtn) {
          resetBtn.addEventListener("click", () => {
            currentLensFilter = "all";
            searchQuery = "";
            const input = document.getElementById("lib-search");
            if (input) input.value = "";
            const clear = document.getElementById("lib-search-clear");
            if (clear) clear.classList.add("hidden");
            document.querySelectorAll(".lib-lens-pill").forEach((b) => b.classList.toggle("active", b.dataset.lens === "all"));
            render();
          });
        }
      } else {
        const isReadView = currentFilter === "read";
        main.innerHTML = `
          <div class="lib-empty">
            <h3 class="lib-empty-title">${isReadView ? "还没有标为已看的条目" : "灵感书桌目前干干净净"}</h3>
            <p class="lib-empty-desc">${isReadView ? "在「未看」列表中阅读并按 M 键标记已看后，会归档在这里方便日后复盘。" : "在左侧开启「干货收录」后正常浏览 X 或知乎，高信噪比推文与回答会自动沉淀到这里。"}</p>
          </div>
        `;
      }
      window.scrollTo(0, savedScrollY);
      return;
    }

    lastVisibleIds = list.map((x) => String(x.id));
    updateSelectionUI();

    const groups = new Map();
    list.forEach((it) => {
      const day = fmtDay(it.firstSeenAt);
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day).push(it);
    });

    const days = [...groups.keys()].sort((a, b) => (a < b ? 1 : -1));
    main.innerHTML = "";

    days.forEach((day) => {
      const section = document.createElement("section");
      section.className = "lib-day-group";
      const items = groups.get(day).sort((a, b) => {
        const ma = isMissed(a) ? 1 : 0;
        const mb = isMissed(b) ? 1 : 0;
        if (ma !== mb) return mb - ma;
        const ha = (a.hits || "").length;
        const hb = (b.hits || "").length;
        if (ha !== hb) return hb - ha;
        return (b.firstSeenAt || 0) - (a.firstSeenAt || 0);
      });

      const title = document.createElement("h2");
      title.className = "lib-day-title";
      title.innerHTML = `<span>${escapeHtml(day)}</span><span>${items.length} 条收录</span>`;
      section.appendChild(title);

      items.forEach((it) => {
        const sid = String(it.id);
        const isSel = selectedIds.has(sid);
        const card = document.createElement("article");
        card.className = "lib-card" + (it.status === "read" ? " is-read" : "") + (isSel ? " is-selected" : "");
        card.dataset.id = sid;
        const hitsText = formatHitsText(it.hits);
        const failedTag = !it.analysis && it.analysisState === "failed" ? '<span class="lib-analysis-err">分析失败</span>' : "";
        const stale = isAnalysisStale(it);
        const hasAnalysis = Boolean(it.analysis);
        const hasDeep = Boolean(it.deepAnalysis);
        const fastLensText = { money: "赚钱", invest: "交易", learn: "AI", reply: "互动", custom: "自定义" }[it.analysisLens || primaryPersonaOf(it)] || "解读";
        const deepLensText = { money: "赚钱", invest: "交易", learn: "AI", reply: "互动", custom: "自定义" }[it.deepLens] || "";

        const urlHandleMatch = !it.author && /(?:x|twitter)\.com\/([^/]+)\/status\//.exec(it.url || "");
        const displayAuthor = it.author || (urlHandleMatch && urlHandleMatch[1] && urlHandleMatch[1].toLowerCase() !== "i" ? `@${urlHandleMatch[1]}` : "未知作者");

        card.innerHTML = `
          <div class="lib-card-head">
            <div class="lib-meta-left">
              <input class="lib-card-check" type="checkbox" ${isSel ? "checked" : ""} aria-label="选择 ${escapeHtml(displayAuthor)} 的收录">
              <span class="lib-author">${escapeHtml(displayAuthor)}</span>
              <span class="lib-hits">${escapeHtml(hitsText)}</span>
              ${it.reason ? `<span class="lib-reason">${escapeHtml(it.reason)}</span>` : ""}
            </div>
            <div class="lib-meta-right">
              ${failedTag}
              <span>${escapeHtml(fmtViewInfo(it))}</span>
              <span>${escapeHtml(fmtTime(it.firstSeenAt))}</span>
            </div>
          </div>
          <div class="lib-snippet">${escapeHtml(cleanSnippet(it.text))}</div>
          <div class="lib-actions">
            <button class="lib-btn primary act-fast" type="button">${hasAnalysis ? (stale ? "重新分析" : "重跑分析") : "详细分析"}</button>
            <button class="lib-btn act-deep" type="button">${hasDeep ? "重新深挖" : "深挖核实"}</button>
            <button class="lib-btn act-status" type="button">${it.status === "read" ? "标为未看" : "标为已看"}</button>
            ${it.url ? '<button class="lib-btn ghost act-open" type="button">原推文 ↗</button>' : ""}
            <button class="lib-btn act-up ${it.vote === "up" ? "active" : ""}" type="button" aria-label="点赞">👍</button>
            <button class="lib-btn act-down ${it.vote === "down" ? "active" : ""}" type="button" aria-label="踩">👎</button>
            <button class="lib-btn ghost danger act-remove" type="button">移除</button>
            ${/(?:x|twitter)\.com\/(\w+)\/status\//.test(it.url || "") ? `<button class="lib-btn ghost danger act-block" type="button" data-handle="${/\.com\/(\w+)\/status\//.exec(it.url)[1]}">拉黑作者</button>` : ""}
          </div>
          <div class="lib-detail">
            <div class="lib-full">${escapeHtml(it.text || "")}</div>
            <div class="lib-analysis lib-analysis-fast ${hasAnalysis ? "" : "hidden"}">
              ${hasAnalysis ? `<div class="lib-analysis-kicker"><span>快速解读</span><span>${escapeHtml(fastLensText)}</span></div>` : ""}
              ${stale ? '<div class="lib-stale-tag">定语已变更，建议重跑分析</div>' : ""}
              ${hasAnalysis ? renderSimpleMarkdown(it.analysis) : ""}
            </div>
            <div class="lib-analysis lib-analysis-deep ${hasDeep ? "" : "hidden"}">
              ${hasDeep ? `<div class="lib-analysis-kicker"><span>联网深挖核查</span><span>${escapeHtml(deepLensText)}</span></div>` + renderSimpleMarkdown(it.deepAnalysis) : ""}
            </div>
          </div>
        `;

        const fastBox = card.querySelector(".lib-analysis-fast");
        const deepBox = card.querySelector(".lib-analysis-deep");
        const chkEl = card.querySelector(".lib-card-check");
        if (chkEl) {
          chkEl.addEventListener("change", () => {
            if (chkEl.checked) selectedIds.add(sid);
            else selectedIds.delete(sid);
            card.classList.toggle("is-selected", chkEl.checked);
            updateSelectionUI();
          });
        }
        const openBtn = card.querySelector(".act-open");
        if (openBtn && it.url) {
          openBtn.addEventListener("click", () => {
            chrome.tabs.create({ url: it.url });
            if (it.status !== "read") card.querySelector(".act-status").click();
          });
        }
        card.querySelector(".act-fast").addEventListener("click", () => runItemAnalysis(it, "fast", fastBox, Boolean(it.analysis)));
        card.querySelector(".act-deep").addEventListener("click", () => runItemAnalysis(it, "deep", deepBox, Boolean(it.deepAnalysis)));
        const handleEvicted = async (res) => {
          if (res && res.evicted) {
            await loadLibrary();
            renderErrorBanner({ reason: "为腾出空间已清理最旧条目" });
            return true;
          }
          return false;
        };
        card.querySelector(".act-status").addEventListener("click", async () => {
          const prev = it.status;
          const next = it.status === "read" ? "new" : "read";
          it.status = next;
          const res = await sendAction({ action: "status", id: it.id, status: next });
          if (!res.ok) {
            it.status = prev;
            renderErrorBanner({ reason: res.error || "写入失败" });
          } else if (await handleEvicted(res)) return;
          render();
        });
        card.querySelector(".act-up").addEventListener("click", async () => {
          const prev = it.vote;
          it.vote = it.vote === "up" ? "" : "up";
          const res = await sendAction({ action: "vote", id: it.id, vote: "up" });
          if (!res.ok) {
            it.vote = prev;
            renderErrorBanner({ reason: res.error || "写入失败" });
          } else if (await handleEvicted(res)) return;
          render();
        });
        card.querySelector(".act-down").addEventListener("click", async () => {
          const prev = it.vote;
          it.vote = it.vote === "down" ? "" : "down";
          const res = await sendAction({ action: "vote", id: it.id, vote: "down" });
          if (!res.ok) {
            it.vote = prev;
            renderErrorBanner({ reason: res.error || "写入失败" });
          } else if (await handleEvicted(res)) return;
          render();
        });
        card.querySelector(".act-remove").addEventListener("click", async () => {
          const prevList = allItems;
          allItems = allItems.filter((x) => x.id !== it.id);
          const res = await sendAction({ action: "remove", id: it.id });
          if (!res.ok) {
            allItems = prevList;
            renderErrorBanner({ reason: res.error || "写入失败" });
          } else if (await handleEvicted(res)) return;
          render();
        });

        section.appendChild(card);
      });

      main.appendChild(section);
    });
    window.scrollTo(0, savedScrollY);
  }

  async function loadLibrary() {
    const [data, sessionData] = await Promise.all([
      chrome.storage.local.get(["ccLibrary", "ccLensQualifiers", "ccLensCustom"]),
      chrome.storage.session ? chrome.storage.session.get("ccLibraryError").catch(() => ({})) : Promise.resolve({}),
    ]);
    allItems = Array.isArray(data.ccLibrary) ? data.ccLibrary : [];
    qualifiers = data.ccLensQualifiers && typeof data.ccLensQualifiers === "object" ? data.ccLensQualifiers : {};
    customPersona = data.ccLensCustom || "";
    renderErrorBanner((sessionData && sessionData.ccLibraryError) || null);
    render();
  }

  document.querySelectorAll(".lib-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter || "all";
      document.querySelectorAll(".lib-tab").forEach((b) => b.classList.toggle("active", b === btn));
      render();
    });
  });

  document.querySelectorAll(".lib-lens-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentLensFilter = btn.dataset.lens || "all";
      document.querySelectorAll(".lib-lens-pill").forEach((b) => b.classList.toggle("active", b === btn));
      render();
    });
  });

  const searchInput = document.getElementById("lib-search");
  const searchClear = document.getElementById("lib-search-clear");
  const syncSearchClear = () => {
    if (searchClear) searchClear.classList.toggle("hidden", !searchInput.value);
  };
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      syncSearchClear();
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        searchQuery = searchInput.value || "";
        render();
      }, 120);
    });
  }
  if (searchClear) {
    searchClear.addEventListener("click", () => {
      searchInput.value = "";
      searchQuery = "";
      syncSearchClear();
      render();
      searchInput.focus();
    });
  }

  const chkSelectAll = document.getElementById("chk-select-all");
  if (chkSelectAll) {
    chkSelectAll.addEventListener("change", () => {
      if (chkSelectAll.checked) {
        lastVisibleIds.forEach((id) => selectedIds.add(id));
      } else {
        lastVisibleIds.forEach((id) => selectedIds.delete(id));
      }
      document.querySelectorAll(".lib-card").forEach((card) => {
        const sel = selectedIds.has(card.dataset.id);
        card.classList.toggle("is-selected", sel);
        const chk = card.querySelector(".lib-card-check");
        if (chk) chk.checked = sel;
      });
      updateSelectionUI();
    });
  }

  const btnDeleteSelected = document.getElementById("btn-delete-selected");
  if (btnDeleteSelected) {
    btnDeleteSelected.addEventListener("click", async () => {
      const ids = [...selectedIds];
      if (!ids.length) return;
      const idSet = new Set(ids);
      const prevList = allItems;
      allItems = allItems.filter((x) => !idSet.has(String(x.id)));
      selectedIds.clear();
      render();
      const res = await sendAction({ action: "remove_batch", ids });
      if (!res.ok) {
        allItems = prevList;
        ids.forEach((id) => selectedIds.add(id));
        renderErrorBanner({ reason: res.error || "批量删除失败" });
        render();
      }
    });
  }

  const btnBatchAll = document.getElementById("btn-batch-all");
  const btnBatchNew = document.getElementById("btn-batch-new");
  const btnBatchCancel = document.getElementById("btn-batch-cancel");
  const btnRefresh = document.getElementById("btn-refresh");
  const btnClearLib = document.getElementById("btn-clear-lib");

  if (btnBatchAll) btnBatchAll.addEventListener("click", () => runBatchAnalyze(false));
  if (btnBatchNew) btnBatchNew.addEventListener("click", () => runBatchAnalyze(true));
  if (btnBatchCancel) btnBatchCancel.addEventListener("click", () => { batchCancelled = true; });
  if (btnRefresh) btnRefresh.addEventListener("click", loadLibrary);
  if (btnClearLib) {
    btnClearLib.addEventListener("click", async () => {
      if (!allItems.length || !confirm("确定清空收录库？此操作不可恢复。")) return;
      const prevList = allItems;
      allItems = [];
      const res = await sendAction({ action: "clear" });
      if (!res.ok) {
        allItems = prevList;
        renderErrorBanner({ reason: res.error || "清空失败" });
      } else {
        renderErrorBanner(null);
      }
      render();
    });
  }

  if (globalThis.CCI18n) {
    globalThis.CCI18n.onChange(() => updateCountsAndTabs());
  }

  loadLibrary();
})();
