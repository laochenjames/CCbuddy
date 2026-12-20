importScripts("prompts.js");

// 收录开关默认打开（只执行一次，之后尊重用户的选择）
chrome.storage.local.get(["ccGenOpts", "ccFilterDefaultOn"]).then((d) => {
  if (!d.ccFilterDefaultOn) {
    chrome.storage.local.set({ ccFilterDefaultOn: true, ccGenOpts: { ...(d.ccGenOpts || {}), auto_filter: true } });
  }
});

const MAX_CACHE_ENTRIES = 80;
const MAX_HISTORY_ENTRIES = 50;
const GROK_OAUTH = {
  clientId: "b1a00492-073a-47ea-816f-4c329264a828",
  scope: "openid offline_access grok-cli:access api:access",
  deviceEndpoint: "https://auth.x.ai/oauth2/device/code",
  tokenEndpoint: "https://auth.x.ai/oauth2/token",
  revokeEndpoint: "https://auth.x.ai/oauth2/revoke",
};
let _grokPollTimer = null;
let _grokRefreshPromise = null;
let _storageLock = Promise.resolve();

function withStorageLock(fn) {
  const next = _storageLock.then(fn, fn);
  _storageLock = next.catch(() => {});
  return next;
}

function resolveCredentials(byok, grokOAuth) {
  const b = byok || {};
  const provider = (b.provider || "xai").toLowerCase();
  let apiKey = (b.api_key || "").trim();
  if (!apiKey && provider === "xai" && grokOAuth && grokOAuth.accessToken) {
    apiKey = String(grokOAuth.accessToken).trim();
  }
  const usingGrokOAuth =
    provider === "xai" &&
    Boolean(grokOAuth && grokOAuth.refreshToken && apiKey && apiKey === grokOAuth.accessToken);
  return { apiKey, provider, usingGrokOAuth };
}

// 提示词模板、输入清洗与 buildLensPrompts 见 prompts.js

function makeCacheKey(url, text, personaId, customPersona, depth, qualifier) {
  const base = url && /\/status\/\d+/.test(url) ? url.split("?")[0] : (text || "").slice(0, 120);
  const customPart = personaId === "custom" ? `::${(customPersona || "").trim().slice(0, 60)}` : "";
  const depthPart = depth === "deep" ? "deep" : "fast";
  const qualPart = qualifier && personaId !== "custom" ? `::q${hashStr(qualifier)}` : "";
  return `${base}::${personaId}${customPart}${qualPart}::${depthPart}`;
}

function makeSnippet(text) {
  const lines = String(text || "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("链接：") && !l.startsWith("作者："));
  const raw = lines.join(" ").trim() || String(text || "").trim();
  return raw.length > 72 ? raw.slice(0, 72) + "…" : raw;
}

async function fetchImageInline(url) {
  try {
    if (!url || !url.startsWith("https://pbs.twimg.com/media/")) return null;
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const ctype = (resp.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
    if (!ctype.startsWith("image/")) return null;
    const buf = await resp.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > 2 * 1024 * 1024) return null;
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return { mimeType: ctype, data: btoa(bin) };
  } catch (_) {
    return null;
  }
}

async function readSSEStream(resp, onData) {
  if (!resp.body || typeof resp.body.getReader !== "function") {
    throw new Error("当前环境不支持流式响应");
  }
  const reader = resp.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let dataLines = [];

  const flushEvent = () => {
    if (!dataLines.length) return;
    const payload = dataLines.join("\n").trim();
    dataLines = [];
    if (!payload || payload === "[DONE]") return;
    onData(payload);
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, idx).replace(/\r$/, "");
      buffer = buffer.slice(idx + 1);
      if (line === "") {
        flushEvent();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
  }
  buffer += decoder.decode();
  if (buffer) {
    for (const raw of buffer.split(/\r?\n/)) {
      if (raw === "") flushEvent();
      else if (raw.startsWith("data:")) dataLines.push(raw.slice(5).trimStart());
    }
  }
  flushEvent();
}

async function resolveActiveLang() {
  try {
    const { ccUiLang } = await chrome.storage.local.get("ccUiLang");
    if (ccUiLang === "en" || ccUiLang === "zh") return ccUiLang;
  } catch (_) {}
  try {
    const ui = (chrome.i18n && chrome.i18n.getUILanguage && chrome.i18n.getUILanguage()) || "zh";
    return String(ui).toLowerCase().startsWith("zh") ? "zh" : "en";
  } catch (_) {
    return "zh";
  }
}

const REMOTE_MODELS = {
  gemini: "gemini-4-hydrogen",
  xai: "grok-4.3",
  deepseek: "deepseek-chat",
  custom: "free-chat",
};

function applyRemoteModelsConfig(models) {
  if (!models || typeof models !== "object") return;
  for (const k of ["gemini", "xai", "deepseek", "custom"]) {
    if (typeof models[k] === "string" && models[k].trim()) {
      REMOTE_MODELS[k] = models[k].trim();
    }
  }
}

async function callProviderDirect({ provider, model, apiKey, baseUrl, extraHeaders, skipLangOverride, systemPrompt, userPrompt, images, webSearch, noThinking, xVideo, maxTokens, temperature, onDelta, signal }) {
  const activeLang = await resolveActiveLang();
  if (!skipLangOverride && activeLang === "en" && typeof systemPrompt === "string") {
    systemPrompt =
      systemPrompt +
      "\n\n[OUTPUT LANGUAGE REQUIREMENT] The user's interface is set to English. Write ALL headings, bullet points, analysis, deep-dive conclusions, filter reasons, and reply drafts in natural, idiomatic English (never Chinese), while preserving the exact same structure, brevity, and constraints.";
  }
  const cleanImages = (Array.isArray(images) ? images : [])
    .filter((u) => typeof u === "string" && u.startsWith("https://pbs.twimg.com/media/"))
    .slice(0, 2);
  const useStream = typeof onDelta === "function";
  const tokenLimit = Number(maxTokens) || 700;
  const temp = typeof temperature === "number" ? temperature : 0.5;

  if (provider === "gemini") {
    const mdl = model || REMOTE_MODELS.gemini;
    const action = useStream ? "streamGenerateContent?alt=sse" : "generateContent";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mdl)}:${action}`;
    const parts = [{ text: userPrompt }];
    const inlineImgs = (await Promise.all(cleanImages.map((u) => fetchImageInline(u)))).filter(Boolean);
    for (const inline of inlineImgs) {
      parts.push({ inlineData: inline });
    }
    const genCfg = { temperature: temp, maxOutputTokens: tokenLimit };
    if (noThinking) genCfg.thinkingConfig = { thinkingBudget: 0 };
    const payload = { contents: [{ role: "user", parts }], generationConfig: genCfg };
    if (systemPrompt) payload.systemInstruction = { parts: [{ text: systemPrompt }] };
    if (webSearch) payload.tools = [{ google_search: {} }];

    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(payload),
      signal,
    });
    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      throw new Error((data.error && data.error.message) || `Gemini HTTP ${resp.status}`);
    }
    if (useStream) {
      let full = "";
      await readSSEStream(resp, (raw) => {
        try {
          const obj = JSON.parse(raw);
          const cParts = obj.candidates?.[0]?.content?.parts;
          if (!Array.isArray(cParts)) return;
          for (const part of cParts) {
            if (part && !part.thought && typeof part.text === "string" && part.text) {
              full += part.text;
              onDelta(part.text);
            }
          }
        } catch (_) {}
      });
      if (!full) throw new Error("Gemini 返回空内容");
      return { markdown: full, model: mdl };
    }
    const data = await resp.json().catch(() => ({}));
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const truncated = data.candidates?.[0]?.finishReason === "MAX_TOKENS";
    if (!text) throw new Error("Gemini 返回空内容");
    if (data.usageMetadata) {
      recordTokenUsage(data.usageMetadata.promptTokenCount, data.usageMetadata.candidatesTokenCount);
    }
    return { markdown: text, model: mdl, truncated };
  }

  if (provider === "xai") {
    const mdl = model || REMOTE_MODELS.xai;
    const inputVal = cleanImages.length
      ? [
          {
            role: "user",
            content: [
              { type: "input_text", text: userPrompt },
              ...cleanImages.map((u) => ({ type: "input_image", image_url: u, detail: "low" })),
            ],
          },
        ]
      : userPrompt;
    const payload = {
      model: mdl,
      instructions: systemPrompt || undefined,
      input: inputVal,
      temperature: temp,
      max_output_tokens: tokenLimit,
      store: false,
    };
    if (webSearch) {
      payload.tools = [
        { type: "web_search" },
        { type: "x_search", enable_image_understanding: true, enable_video_understanding: Boolean(xVideo) },
      ];
    }
    if (noThinking) payload.reasoning = { effort: "none" };
    if (useStream) payload.stream = true;

    const resp = await fetch("https://api.x.ai/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(payload),
      signal,
    });
    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      throw new Error((data.error && (data.error.message || data.error)) || `xAI HTTP ${resp.status}`);
    }
    if (useStream) {
      let full = "";
      let streamErr = "";
      await readSSEStream(resp, (raw) => {
        try {
          const obj = JSON.parse(raw);
          if (obj.type === "response.output_text.delta" && typeof obj.delta === "string" && obj.delta) {
            full += obj.delta;
            onDelta(obj.delta);
          } else if (obj.type === "error" || obj.type === "response.failed") {
            streamErr = (obj.error && (obj.error.message || obj.error)) || obj.response?.error?.message || "Grok 流式返回失败";
          } else if (obj.type === "response.completed" && !full) {
            const fallback = obj.response?.output_text || "";
            if (fallback) {
              full = fallback;
              onDelta(fallback);
            }
          }
        } catch (_) {}
      });
      if (streamErr && !full) throw new Error(streamErr);
      if (!full) throw new Error("Grok 返回空内容");
      return { markdown: full, model: mdl };
    }
    const data = await resp.json().catch(() => ({}));
    let text = data.output_text || "";
    if (!text && Array.isArray(data.output)) {
      const chunks = [];
      for (const item of data.output) {
        if (item && item.type === "message" && Array.isArray(item.content)) {
          for (const part of item.content) {
            if (part && (part.type === "output_text" || part.type === "text") && part.text) {
              chunks.push(part.text);
            }
          }
        }
      }
      text = chunks.join("\n");
    }
    if (!text) throw new Error("Grok 返回空内容");
    const truncated =
      data.status === "incomplete" ||
      (data.incomplete_details && data.incomplete_details.reason === "max_output_tokens");
    if (data.usage) {
      recordTokenUsage(data.usage.input_tokens || data.usage.prompt_tokens, data.usage.output_tokens || data.usage.completion_tokens);
    }
    return { markdown: text, model: mdl, truncated };
  }

  // OpenAI-compatible Chat Completions (xAI without web_search, DeepSeek, or Custom Base URL)
  const isDeepSeek = provider === "deepseek";
  const isCustom = provider === "custom";
  const mdl = model || (isDeepSeek ? REMOTE_MODELS.deepseek : isCustom ? REMOTE_MODELS.custom : REMOTE_MODELS.xai);
  let endpoint = isDeepSeek ? "https://api.deepseek.com/chat/completions" : "https://api.x.ai/v1/chat/completions";
  if (isCustom) {
    const rawBase = String(baseUrl || "").trim().replace(/\/+$/, "");
    if (!rawBase) throw new Error("请先在侧边栏填写自定义中转 Base URL");
    endpoint = /\/chat\/completions$/i.test(rawBase)
      ? rawBase
      : (/\/v\d+$/i.test(rawBase) ? `${rawBase}/chat/completions` : `${rawBase}/v1/chat/completions`);
  }
  const userContent =
    !isDeepSeek && !isCustom && cleanImages.length
      ? [
          { type: "text", text: userPrompt },
          ...cleanImages.map((u) => ({ type: "image_url", image_url: { url: u, detail: "low" } })),
        ]
      : userPrompt;

  const messages = [];
  if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
  messages.push({ role: "user", content: userContent });

  const payload = {
    model: mdl,
    messages,
    temperature: temp,
    max_tokens: tokenLimit,
  };
  if (useStream) payload.stream = true;

  const resp = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}`, ...(extraHeaders || {}) },
    body: JSON.stringify(payload),
    signal,
  });
  if (!resp.ok) {
    const data = await resp.json().catch(() => ({}));
    throw new Error((data.error && (data.error.message || data.error)) || `${provider} HTTP ${resp.status}`);
  }
  if (useStream) {
    let full = "";
    await readSSEStream(resp, (raw) => {
      try {
        const obj = JSON.parse(raw);
        const delta = obj.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta) {
          full += delta;
          onDelta(delta);
        }
      } catch (_) {}
    });
    if (!full) throw new Error(`${provider} 返回空内容`);
    return { markdown: full, model: mdl };
  }
  const data = await resp.json().catch(() => ({}));
  const text = data.choices?.[0]?.message?.content || "";
  const truncated = data.choices?.[0]?.finish_reason === "length";
  if (!text) throw new Error(`${provider} 返回空内容`);
  if (data.usage) {
    recordTokenUsage(data.usage.prompt_tokens || data.usage.input_tokens, data.usage.completion_tokens || data.usage.output_tokens);
  }
  return { markdown: text, model: mdl, truncated };
}

async function startGrokOAuthFlow() {
  if (_grokPollTimer) { clearTimeout(_grokPollTimer); _grokPollTimer = null; }
  const resp = await fetch(GROK_OAUTH.deviceEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: GROK_OAUTH.clientId,
      scope: GROK_OAUTH.scope,
    }),
  });
  const data = await resp.json();
  if (!resp.ok || !data.device_code || !data.user_code) {
    throw new Error(data.error_description || data.error || `HTTP ${resp.status}`);
  }
  const verifyUrl = data.verification_uri_complete || data.verification_uri || "https://auth.x.ai/oauth2/device";
  await chrome.storage.local.set({ ccGrokOAuthPending: { userCode: data.user_code, ts: Date.now() } });
  chrome.tabs.create({ url: verifyUrl });

  const deadline = Date.now() + (Number(data.expires_in) || 600) * 1000;
  let intervalMs = Math.max(3, Number(data.interval) || 5) * 1000;

  const poll = async () => {
    if (Date.now() > deadline) {
      await chrome.storage.local.remove("ccGrokOAuthPending");
      return;
    }
    try {
      const tr = await fetch(GROK_OAUTH.tokenEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
          client_id: GROK_OAUTH.clientId,
          device_code: data.device_code,
        }),
      });
      const td = await tr.json();
      if (tr.ok && td.access_token) {
        const oauthObj = {
          accessToken: td.access_token,
          refreshToken: td.refresh_token || "",
          expiresAt: Date.now() + (Number(td.expires_in) || 3600) * 1000,
        };
        const { ccByok = {} } = await chrome.storage.local.get("ccByok");
        const nextByok = {
          provider: "xai",
          model: (ccByok.provider === "xai" && ccByok.model) ? ccByok.model : "grok-4.3",
          api_key: oauthObj.accessToken,
        };
        await chrome.storage.local.set({ ccGrokOAuth: oauthObj, ccByok: nextByok });
        await chrome.storage.local.remove("ccGrokOAuthPending");
        setBgAuthExpired(false);
        setBgPausedUntil(0);
        getLibraryMirror().then((arr) => resumePendingBgAnalysis(arr)).catch(() => {});
        return;
      }
      if (td.error === "authorization_pending") {
        _grokPollTimer = setTimeout(poll, intervalMs);
        return;
      }
      if (td.error === "slow_down") {
        intervalMs += 3000;
        _grokPollTimer = setTimeout(poll, intervalMs);
        return;
      }
      await chrome.storage.local.remove("ccGrokOAuthPending");
    } catch (_) {
      _grokPollTimer = setTimeout(poll, intervalMs);
    }
  };
  _grokPollTimer = setTimeout(poll, intervalMs);
  return { ok: true, user_code: data.user_code };
}

async function refreshGrokOAuthToken(oauthObj) {
  if (!oauthObj || !oauthObj.refreshToken) {
    const err = new Error("Grok 授权已过期，请点右上角插件图标 →「设置」重新登录 Grok。");
    err.authExpired = true;
    throw err;
  }
  if (_grokRefreshPromise) return _grokRefreshPromise;
  _grokRefreshPromise = (async () => {
    const latest = await chrome.storage.local.get("ccGrokOAuth");
    const stored = latest && latest.ccGrokOAuth;
    if (
      stored &&
      stored.accessToken &&
      stored.accessToken !== oauthObj.accessToken &&
      Date.now() < (Number(stored.expiresAt) || 0) - 5 * 60 * 1000
    ) {
      return stored;
    }

    const resp = await fetch(GROK_OAUTH.tokenEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: GROK_OAUTH.clientId,
        refresh_token: (stored && stored.refreshToken) || oauthObj.refreshToken,
      }),
    });
    const td = await resp.json().catch(() => ({}));
    if (!resp.ok || !td.access_token) {
      const isPermanentAuth =
        resp.status === 400 || resp.status === 401 || td.error === "invalid_grant";
      const err = new Error(
        isPermanentAuth
          ? "Grok 授权已过期且自动续期失败，请点右上角插件图标 →「设置」重新登录 Grok。"
          : `Grok 续期临时失败（HTTP ${resp.status}）`
      );
      err.authExpired = isPermanentAuth;
      throw err;
    }
    const nextOAuth = {
      accessToken: td.access_token,
      refreshToken: td.refresh_token || (stored && stored.refreshToken) || oauthObj.refreshToken,
      expiresAt: Date.now() + (Number(td.expires_in) || 3600) * 1000,
    };
    const { ccByok = {} } = await chrome.storage.local.get("ccByok");
    const updates = { ccGrokOAuth: nextOAuth };
    if (!ccByok.api_key || ccByok.api_key === oauthObj.accessToken || (stored && ccByok.api_key === stored.accessToken)) {
      updates.ccByok = {
        provider: "xai",
        model: (ccByok.provider === "xai" && ccByok.model) ? ccByok.model : "grok-4.3",
        api_key: nextOAuth.accessToken,
      };
    }
    await chrome.storage.local.set(updates);
    return nextOAuth;
  })().finally(() => {
    _grokRefreshPromise = null;
  });
  return _grokRefreshPromise;
}

function isAuthError(err) {
  const msg = String((err && err.message) || "");
  return /\b401\b|unauthorized|invalid.*token|expired/i.test(msg);
}

// ── 作者档案：由 Grok 结合推文样本与联网资料生成，按周期（07/14 天）刷新，分析同一作者推文时注入提示词 ──
const AUTHOR_PROFILE_MAX = 300;
const AUTHOR_SAMPLE_MAX = 8;
const AUTHOR_RETRY_GAP_MS = 60 * 60 * 1000;
const _authorRefreshing = new Set();

function extractHandleFromUrl(url) {
  const m = /(?:x|twitter)\.com\/([A-Za-z0-9_]{1,30})\/status\//i.exec(String(url || ""));
  if (!m || !m[1] || m[1].toLowerCase() === "i") return "";
  return m[1].toLowerCase();
}

function extractProfileSummary(md) {
  const m = /\*\*一句话画像\*\*[：:]\s*([^\n]+)/.exec(String(md || ""));
  return m ? m[1].trim().slice(0, 80) : "";
}

async function refreshAuthorProfileIfDue(handle, text, url, { force = false } = {}) {
  const key = String(handle || "").toLowerCase();
  if (!key) return { ok: false, error: "缺少作者账号" };
  const data = await chrome.storage.local.get(["ccAuthorProfiles", "ccGenOpts", "ccByok", "ccGrokOAuth"]);
  const genOpts = data.ccGenOpts || {};
  if (genOpts.author_profile_enabled === false && !force) return { ok: false, skipped: true };
  const cycleDays = [7, 14].includes(Number(genOpts.author_profile_days)) ? Number(genOpts.author_profile_days) : 14;
  const now = Date.now();

  // 1) 先把这条推文记为样本（即使还没到更新周期）
  const idMatch = /\/status\/(\d+)/.exec(String(url || ""));
  const tweetId = idMatch ? idMatch[1] : "";
  const sampleText = String(text || "").replace(/\s+/g, " ").trim().slice(0, 400);
  await withStorageLock(async () => {
    const fresh = await chrome.storage.local.get("ccAuthorProfiles");
    const all = fresh.ccAuthorProfiles && typeof fresh.ccAuthorProfiles === "object" ? fresh.ccAuthorProfiles : {};
    const cur = all[key] || { handle: key, text: "", summary: "", updatedAt: 0, firstSeenAt: now, samples: [] };
    cur.lastSeenAt = now;
    if (sampleText && !cur.samples.some((s) => (tweetId && s.id === tweetId) || s.text === sampleText)) {
      cur.samples.push({ id: tweetId, text: sampleText, ts: now });
      if (cur.samples.length > AUTHOR_SAMPLE_MAX) cur.samples = cur.samples.slice(-AUTHOR_SAMPLE_MAX);
    }
    all[key] = cur;
    const keys = Object.keys(all);
    if (keys.length > AUTHOR_PROFILE_MAX) {
      keys
        .sort((a, b) => (all[a].lastSeenAt || 0) - (all[b].lastSeenAt || 0))
        .slice(0, keys.length - AUTHOR_PROFILE_MAX)
        .forEach((k) => delete all[k]);
    }
    await chrome.storage.local.set({ ccAuthorProfiles: all });
  });

  // 2) 判断是否到了更新周期
  const latest = (await chrome.storage.local.get("ccAuthorProfiles")).ccAuthorProfiles || {};
  const prof = latest[key];
  const due = force || !prof || !prof.text || now - (prof.updatedAt || 0) >= cycleDays * 24 * 60 * 60 * 1000;
  if (!due) return { ok: true, fresh: true };
  if (!force && prof && now - (prof.lastTryAt || 0) < AUTHOR_RETRY_GAP_MS) return { ok: true, skipped: true };
  if (_authorRefreshing.has(key)) return { ok: true, busy: true };

  let { apiKey, provider, usingGrokOAuth } = resolveCredentials(data.ccByok || {}, data.ccGrokOAuth || null);
  if (!apiKey) return { ok: false, error: "尚未配置模型" };

  _authorRefreshing.add(key);
  try {
    await withStorageLock(async () => {
      const fresh = await chrome.storage.local.get("ccAuthorProfiles");
      const all = fresh.ccAuthorProfiles || {};
      if (all[key]) all[key].lastTryAt = now;
      await chrome.storage.local.set({ ccAuthorProfiles: all });
    });

    let grokOAuth = data.ccGrokOAuth || null;
    if (usingGrokOAuth && Date.now() >= (Number(grokOAuth.expiresAt) || 0) - 5 * 60 * 1000) {
      grokOAuth = await refreshGrokOAuthToken(grokOAuth);
      apiKey = grokOAuth.accessToken;
    }
    const { systemPrompt, userPrompt } = buildAuthorProfilePrompt(
      key,
      (prof && prof.samples) || [],
      (prof && prof.text) || "",
      provider === "xai"
    );
    const callArgs = {
      provider,
      model: String((data.ccByok || {}).model || "").trim(),
      apiKey,
      baseUrl: String((data.ccByok || {}).base_url || "").trim(),
      systemPrompt,
      userPrompt,
      webSearch: provider === "xai",
      noThinking: true,
      xVideo: false,
      maxTokens: 1600,
    };
    let res;
    try {
      res = await callProviderDirect(callArgs);
    } catch (err) {
      if (usingGrokOAuth && isAuthError(err)) {
        grokOAuth = await refreshGrokOAuthToken(grokOAuth);
        callArgs.apiKey = grokOAuth.accessToken;
        res = await callProviderDirect(callArgs);
      } else {
        throw err;
      }
    }
    const md = String((res && res.markdown) || "").trim();
    if (!md) return { ok: false, error: "模型返回空内容" };
    await withStorageLock(async () => {
      const fresh = await chrome.storage.local.get("ccAuthorProfiles");
      const all = fresh.ccAuthorProfiles || {};
      const cur = all[key] || { handle: key, samples: [], firstSeenAt: now };
      cur.text = md.slice(0, 2400);
      cur.summary = extractProfileSummary(md);
      cur.updatedAt = Date.now();
      cur.cycleDays = cycleDays;
      cur.version = (Number(cur.version) || 0) + 1;
      all[key] = cur;
      await chrome.storage.local.set({ ccAuthorProfiles: all });
    });
    return { ok: true, updated: true };
  } catch (err) {
    return { ok: false, error: (err && err.message) || "生成作者档案失败" };
  } finally {
    _authorRefreshing.delete(key);
  }
}

// 对外入口：先完成本次推文分析，再在后台按周期更新作者档案（不阻塞、不影响分析结果）
async function runLensAnalysis(msg, opts) {
  const result = await runLensAnalysisCore(msg, opts);
  try {
    const handle = extractHandleFromUrl(msg && msg.url);
    if (result && result.ok && handle && !(msg && msg.bg_auto)) {
      refreshAuthorProfileIfDue(handle, msg.text, msg.url).catch(() => {});
    }
  } catch (_) {}
  return result;
}

async function runLensAnalysisCore(msg, { onDelta, signal } = {}) {
  const data = await chrome.storage.local.get([
    "ccByok",
    "ccGrokOAuth",
    "ccGenOpts",
    "ccLensPersona",
    "ccLensCustom",
    "ccLensCache",
    "ccLensQualifiers",
    "ccCollectQualifiers",
    "ccAuthorProfiles",
  ]);
  const byok = data.ccByok || {};
  let grokOAuth = data.ccGrokOAuth || null;
  const genOpts = data.ccGenOpts || {};
  const personaId = msg.persona_id || data.ccLensPersona || "money";
  const customPersona = msg.custom_persona !== undefined ? msg.custom_persona : (data.ccLensCustom || "");
  const depth = msg.depth === "deep" ? "deep" : "fast";
  const tweetUrl = msg.url || "";
  const rawText = msg.text || "";
  const qualSource = msg.bg_auto && data.ccCollectQualifiers ? data.ccCollectQualifiers : data.ccLensQualifiers;
  const qualifier = personaId === "custom" ? getQualifier(qualSource, "custom") : getQualifier(qualSource, personaId);

  const updates = {};
  if (msg.persona_id && !msg.no_persist) updates.ccLensPersona = msg.persona_id;
  if (msg.custom_persona !== undefined) updates.ccLensCustom = msg.custom_persona;
  if (Object.keys(updates).length) await chrome.storage.local.set(updates);

  const cache = data.ccLensCache && typeof data.ccLensCache === "object" ? data.ccLensCache : {};
  const cacheKey = makeCacheKey(tweetUrl, rawText, personaId, customPersona, depth, qualifier);
  const currentQualSig = hashStr(personaId === "custom" ? customPersona : qualifier);
  if (!msg.force && depth === "fast") {
    const idMatch = /\/status\/(\d+)/.exec(tweetUrl);
    if (idMatch) {
      const libList = await getLibraryMirror();
      const libItem = libList.find((x) => x && x.id === idMatch[1]) || null;
      if (
        libItem &&
        libItem.analysis &&
        libItem.analysisLens === personaId &&
        (libItem.analysisQualifierSig || "") === currentQualSig
      ) {
        return {
          ok: true,
          cached: true,
          fromLibrary: true,
          markdown: libItem.analysis,
          persona_id: personaId,
          custom_persona: customPersona,
          depth,
          model: "",
          provider: "",
          notice: "",
        };
      }
    }
  }
  if (!msg.force && cache[cacheKey] && cache[cacheKey].markdown) {
    const hit = cache[cacheKey];
    return {
      ok: true,
      cached: true,
      markdown: hit.markdown,
      persona_id: personaId,
      custom_persona: customPersona,
      depth,
      model: hit.model || "",
      provider: hit.provider || "",
      notice: hit.notice || "",
    };
  }

  let { apiKey, provider, usingGrokOAuth } = resolveCredentials(byok, grokOAuth);
  if (!apiKey) {
    return {
      ok: false,
      error: "尚未配置模型：请点击右上角插件图标 →「设置」，登录 Grok 订阅或填写你自己的 API Key。",
      persona_id: personaId,
      depth,
    };
  }
  if (usingGrokOAuth && Date.now() >= (Number(grokOAuth.expiresAt) || 0) - 5 * 60 * 1000) {
    grokOAuth = await refreshGrokOAuthToken(grokOAuth);
    apiKey = grokOAuth.accessToken;
  }

  const isBgAuto = Boolean(msg.bg_auto);
  const useWebSearch = depth === "deep" || (!isBgAuto && Boolean(genOpts.web_search));
  const maxTokens = Number(msg.max_tokens_override) || (depth === "deep" ? 3000 : 1400);
  const notice =
    depth === "deep" && provider === "deepseek"
      ? "当前模型（DeepSeek）不支持联网，以下深挖仅基于模型已有知识。"
      : "";

  let priorAnalysis = typeof msg.prior_analysis === "string" ? msg.prior_analysis : "";
  let priorStale = Boolean(msg.prior_stale);
  const tweetIdMatch = /\/status\/(\d+)/.exec(tweetUrl);
  if (depth === "deep" && !priorAnalysis && tweetIdMatch) {
    const libList = await getLibraryMirror();
    const libItem = libList.find((x) => x && x.id === tweetIdMatch[1]) || null;
    if (libItem && libItem.analysis && libItem.analysisLens === personaId) {
      priorAnalysis = libItem.analysis;
      priorStale = (libItem.analysisQualifierSig || "") !== currentQualSig;
    }
  }

  const authorHandle = extractHandleFromUrl(tweetUrl);
  const authorProfileText =
    authorHandle && genOpts.author_profile_enabled !== false && data.ccAuthorProfiles && data.ccAuthorProfiles[authorHandle]
      ? String(data.ccAuthorProfiles[authorHandle].text || "")
      : "";

  const { systemPrompt, userPrompt } = buildLensPrompts(
    personaId,
    rawText,
    customPersona,
    depth,
    useWebSearch,
    Boolean(msg.prejudged),
    qualifier,
    msg.pre_reason,
    priorAnalysis,
    priorStale,
    authorProfileText
  );
  const callArgs = {
    provider,
    model: (byok.model || "").trim(),
    apiKey,
    baseUrl: (byok.base_url || "").trim(),
    systemPrompt,
    userPrompt,
    images: msg.images,
    webSearch: useWebSearch,
    noThinking: genOpts.no_thinking !== undefined ? Boolean(genOpts.no_thinking) : true,
    xVideo: isBgAuto ? false : Boolean(genOpts.x_video),
    maxTokens,
    onDelta,
    signal,
  };
  let res;
  try {
    res = await callProviderDirect(callArgs);
  } catch (err) {
    if (usingGrokOAuth && isAuthError(err)) {
      grokOAuth = await refreshGrokOAuthToken(grokOAuth);
      callArgs.apiKey = grokOAuth.accessToken;
      res = await callProviderDirect(callArgs);
    } else {
      throw err;
    }
  }

  let md = (res.markdown || "").trim();
  const truncated = Boolean(res.truncated);
  if (truncated && !isBgAuto && md) {
    md += "\n\n（输出被截断）";
  }
  const now = Date.now();
  let deepSaved = false;
  let deepSaveError = "";
  if (depth === "deep" && !msg.no_library_save && md && tweetIdMatch) {
    const libList = await getLibraryMirror();
    if (libList.some((x) => x && x.id === tweetIdMatch[1])) {
      const sr = await handleLibraryAction({
        action: "save_deep",
        id: tweetIdMatch[1],
        deepAnalysis: md,
        deepAnalyzedAt: now,
        deepLens: personaId,
      });
      if (sr && sr.ok) deepSaved = true;
      else deepSaveError = (sr && sr.error) || "保存深挖结果失败";
    }
  }
  if (!msg.no_history) {
    await withStorageLock(async () => {
      const fresh = await chrome.storage.local.get(["ccLensCache", "ccLensHistory"]);
      const freshCache = fresh.ccLensCache && typeof fresh.ccLensCache === "object" ? fresh.ccLensCache : {};
      freshCache[cacheKey] = { markdown: md, model: res.model || "", provider, depth, notice, ts: now };
      const keys = Object.keys(freshCache);
      if (keys.length > MAX_CACHE_ENTRIES) {
        keys
          .sort((a, b) => (freshCache[a].ts || 0) - (freshCache[b].ts || 0))
          .slice(0, keys.length - MAX_CACHE_ENTRIES)
          .forEach((k) => delete freshCache[k]);
      }

      const history = Array.isArray(fresh.ccLensHistory) ? fresh.ccLensHistory : [];
      const filtered = history.filter((h) => h.cacheKey !== cacheKey);
      filtered.unshift({
        id: `${now}_${Math.random().toString(36).slice(2, 6)}`,
        cacheKey,
        ts: now,
        url: tweetUrl,
        snippet: makeSnippet(rawText),
        persona_id: personaId,
        custom_persona: customPersona,
        depth,
        markdown: md,
        model: res.model || "",
      });
      if (filtered.length > MAX_HISTORY_ENTRIES) filtered.length = MAX_HISTORY_ENTRIES;

      await chrome.storage.local.set({ ccLensCache: freshCache, ccLensHistory: filtered });
    });
  }

  return {
    ok: true,
    cached: false,
    markdown: md,
    truncated,
    deepSaved,
    deepSaveError,
    persona_id: personaId,
    custom_persona: customPersona,
    depth,
    model: res.model || "",
    provider,
    notice,
  };
}

// ===== 自动过滤：批量判断「值不值得看」=====
// 只判相关性和信息量，不分析、不核实。失败/信息不足一律按「?」处理（点亮），宁可多亮不错杀。
const FILTER_DAILY_CAP_DEFAULT = 1500;
const FILTER_CACHE_MAX = 800;
const FILTER_FEEDBACK_MAX = 100;
const FILTER_BATCH_LIMIT = 15;
const FILTER_TIMEOUT_MS = 25000;
const LIBRARY_MAX_ENTRIES = 500;
const LIBRARY_TEXT_MAX = 1500;
const ANALYSIS_DAILY_CAP_DEFAULT = 100;
const FILTER_LOG_MAX = 1000;
const BG_ANALYSIS_CONCURRENCY = 2;
const BG_ANALYSIS_FLUSH_MS = 2000;
const BG_ANALYSIS_FLUSH_BATCH = 5;
const BG_ANALYSIS_PAUSE_MS = 5 * 60 * 1000;
const LETTER_TO_PERSONA = { M: "money", I: "invest", L: "learn", R: "reply", C: "custom" };

function ensureTodayStats(st, today) {
  if (!st || st.date !== today) {
    return {
      date: today,
      count: 0,
      hits: 0,
      unk: 0,
      miss: 0,
      localSkip: 0,
      analysisOk: 0,
      analysisFail: 0,
      tokensIn: 0,
      tokensOut: 0,
      latencies: [],
      avgLatencyMs: 0,
    };
  }
  return {
    date: today,
    count: Number(st.count) || 0,
    hits: Number(st.hits) || 0,
    unk: Number(st.unk) || 0,
    miss: Number(st.miss) || 0,
    localSkip: Number(st.localSkip) || 0,
    analysisOk: Number(st.analysisOk) || 0,
    analysisFail: Number(st.analysisFail) || 0,
    tokensIn: Number(st.tokensIn) || 0,
    tokensOut: Number(st.tokensOut) || 0,
    latencies: Array.isArray(st.latencies) ? st.latencies : [],
    avgLatencyMs: Number(st.avgLatencyMs) || 0,
  };
}

function recordStatsDelta(delta) {
  if (!delta || typeof delta !== "object") return Promise.resolve();
  const today = getTodayStr();
  return withStorageLock(async () => {
    const fresh = await chrome.storage.local.get("ccFilterStats");
    const st = ensureTodayStats(fresh.ccFilterStats, today);
    for (const k of ["count", "hits", "unk", "miss", "localSkip", "analysisOk", "analysisFail", "tokensIn", "tokensOut"]) {
      if (delta[k]) st[k] = (st[k] || 0) + Number(delta[k]);
    }
    await chrome.storage.local.set({ ccFilterStats: st });
  }).catch(() => {});
}

function recordTokenUsage(inTok, outTok) {
  const i = Math.max(0, Number(inTok) || 0);
  const o = Math.max(0, Number(outTok) || 0);
  if (!i && !o) return;
  recordStatsDelta({ tokensIn: i, tokensOut: o });
}

const FILTER_LOG_FLUSH_MS = 2000;
const FILTER_LOG_FLUSH_BATCH = 20;
let pendingLogBuffer = [];
let filterLogFlushTimer = 0;
let filterLogFlushing = false;
let filterLogClearEpoch = 0;

async function flushFilterLogs() {
  if (filterLogFlushing || !pendingLogBuffer.length) return;
  filterLogFlushing = true;
  const myEpoch = filterLogClearEpoch;
  const batch = pendingLogBuffer.splice(0, pendingLogBuffer.length);
  try {
    await withStorageLock(async () => {
      if (myEpoch !== filterLogClearEpoch) return;
      const { ccFilterLog } = await chrome.storage.local.get("ccFilterLog");
      const arr = Array.isArray(ccFilterLog) ? ccFilterLog : [];
      const next = [...batch, ...arr].slice(0, FILTER_LOG_MAX);
      await chrome.storage.local.set({ ccFilterLog: next });
    });
  } catch (_) {
  } finally {
    filterLogFlushing = false;
    if (pendingLogBuffer.length > 0) scheduleFilterLogFlush();
  }
}

function scheduleFilterLogFlush() {
  if (pendingLogBuffer.length >= FILTER_LOG_FLUSH_BATCH) {
    clearTimeout(filterLogFlushTimer);
    filterLogFlushTimer = 0;
    flushFilterLogs();
    return;
  }
  if (!filterLogFlushTimer && pendingLogBuffer.length > 0) {
    filterLogFlushTimer = setTimeout(() => {
      filterLogFlushTimer = 0;
      flushFilterLogs();
    }, FILTER_LOG_FLUSH_MS);
  }
}

function appendFilterLogs(entries) {
  if (!Array.isArray(entries) || !entries.length) return;
  const now = Date.now();
  const formatted = entries.map((e) => ({
    id: String((e && e.id) || ""),
    ts: Number(e && e.ts) || now,
    author: String((e && e.author) || "").slice(0, 50),
    snippet: String((e && e.snippet) || "").replace(/\s+/g, " ").trim().slice(0, 32),
    result: String((e && e.result) || "").slice(0, 40),
  }));
  pendingLogBuffer.unshift(...formatted);
  scheduleFilterLogFlush();
}
let _filterQueue = Promise.resolve();
// 过滤提示词与 parseFilterOutput 见 prompts.js

async function runFilterBatch(msg) {
  const items = (Array.isArray(msg.items) ? msg.items : [])
    .filter((it) => it && it.id && typeof it.text === "string")
    .slice(0, FILTER_BATCH_LIMIT);
  if (!items.length) return { ok: true, results: {} };

  const data = await chrome.storage.local.get([
    "ccByok", "ccGrokOAuth", "ccGenOpts", "ccSwitchPersonas", "ccLensCustom", "ccFilterCache", "ccFilterStats", "ccLensQualifiers", "ccCollectQualifiers",
  ]);
  const genOpts = data.ccGenOpts || {};
  if (!genOpts.auto_filter) return { ok: false, error: "自动过滤未开启", results: {} };

  const customPersona = data.ccLensCustom || "";
  const letters = getFilterLetters((data.ccSwitchPersonas || []).filter((p) => p !== "reply"), customPersona);
  const results = {};
  if (!letters.length) {
    items.forEach((it) => { results[it.id] = { hits: "?", reason: "" }; });
    return { ok: true, results };
  }
  const letterToLens = { M: "money", I: "invest", L: "learn", R: "reply" };
  const qmap = {};
  letters.forEach((l) => {
    if (l === "C") return;
    const q = getQualifier(data.ccCollectQualifiers, letterToLens[l]) || getQualifier(data.ccLensQualifiers, letterToLens[l]);
    if (q) qmap[l] = q;
  });
  const lensSig =
    letters.join("") +
    (letters.includes("C") ? ":" + hashStr(customPersona.trim().slice(0, 300)) : "") +
    (Object.keys(qmap).length ? "~" + hashStr(JSON.stringify(qmap)) : "");

  const cache = data.ccFilterCache && typeof data.ccFilterCache === "object" ? data.ccFilterCache : {};
  const todo = [];
  for (const it of items) {
    const hit = cache[`${it.id}::${lensSig}`];
    if (hit) results[it.id] = { hits: hit.h, reason: hit.r || "" };
    else todo.push(it);
  }
  if (!todo.length) return { ok: true, results };

  const today = getTodayStr();
  const dailyCap = Math.max(50, Math.min(10000, Number(genOpts.filter_daily_cap) || FILTER_DAILY_CAP_DEFAULT));
  let stats = ensureTodayStats(data.ccFilterStats, today);
  if (stats.count + todo.length > dailyCap) {
    appendFilterLogs(
      todo.map((it) => ({
        id: it.id,
        author: it.author || "",
        snippet: it.snippet || it.text || "",
        result: "超每日判断上限",
      }))
    );
    return { ok: false, capped: true, error: `今日自动过滤已达 ${dailyCap} 条上限`, results };
  }

  const byok = data.ccByok || {};
  let apiKey = (byok.api_key || "").trim();
  if (!apiKey) return { ok: false, error: "尚未配置模型（点插件图标 → 设置）", results };
  let grokOAuth = data.ccGrokOAuth || null;
  const provider = (byok.provider || "xai").toLowerCase();
  const usingGrokOAuth =
    provider === "xai" && Boolean(grokOAuth && grokOAuth.refreshToken && apiKey === grokOAuth.accessToken);
  if (usingGrokOAuth && Date.now() >= (Number(grokOAuth.expiresAt) || 0) - 5 * 60 * 1000) {
    grokOAuth = await refreshGrokOAuthToken(grokOAuth);
    apiKey = grokOAuth.accessToken;
  }

  const { systemPrompt, userPrompt } = buildFilterPrompts(letters, customPersona, todo, qmap);
  const filterModel = (genOpts.filter_model || "").trim() || (byok.model || "").trim();
  const callArgs = {
    provider,
    model: filterModel,
    apiKey,
    baseUrl: (byok.base_url || "").trim(),
    systemPrompt,
    userPrompt,
    images: [],
    webSearch: false,
    noThinking: true,
    xVideo: false,
    // 给足余量：部分模型的思考 token 会占用输出上限
    maxTokens: 60 * todo.length + 150,
    temperature: 0.1,
  };
  const callWithTimeout = async (args) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FILTER_TIMEOUT_MS);
    try {
      return await callProviderDirect({ ...args, signal: ctrl.signal });
    } catch (err) {
      if (ctrl.signal.aborted || (err && err.name === "AbortError")) {
        throw new Error("过滤请求超时");
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  };
  const t0 = Date.now();
  let res;
  try {
    res = await callWithTimeout(callArgs);
  } catch (err) {
    if (usingGrokOAuth && isAuthError(err)) {
      grokOAuth = await refreshGrokOAuthToken(grokOAuth);
      callArgs.apiKey = grokOAuth.accessToken;
      res = await callWithTimeout(callArgs);
    } else {
      throw err;
    }
  }
  const latencyMs = Math.max(0, Date.now() - t0);

  const parsed = parseFilterOutput(res.markdown, todo.length, letters);
  todo.forEach((it, i) => {
    results[it.id] = { hits: parsed[i].hits, reason: parsed[i].reason };
  });

  const logBatch = [];
  todo.forEach((it, i) => {
    const h = parsed[i].hits;
    if (h === "0") {
      logBatch.push({ id: it.id, author: it.author || "", snippet: it.snippet || it.text || "", result: "判断为 0" });
    } else if (h === "?") {
      logBatch.push({ id: it.id, author: it.author || "", snippet: it.snippet || it.text || "", result: "判断为 ?" });
    } else {
      logBatch.push({ id: it.id, author: it.author || "", snippet: it.snippet || it.text || "", result: `命中(${h})` });
    }
  });

  await withStorageLock(async () => {
    const fresh = await chrome.storage.local.get(["ccFilterCache", "ccFilterStats"]);
    const fc = fresh.ccFilterCache && typeof fresh.ccFilterCache === "object" ? fresh.ccFilterCache : {};
    const now = Date.now();
    todo.forEach((it, i) => {
      if (parsed[i].missing) return; // 模型漏输出的不缓存，下次重试
      fc[`${it.id}::${lensSig}`] = { h: parsed[i].hits, r: parsed[i].reason, ts: now };
    });
    const keys = Object.keys(fc);
    if (keys.length > FILTER_CACHE_MAX) {
      keys
        .sort((a, b) => (fc[a].ts || 0) - (fc[b].ts || 0))
        .slice(0, keys.length - FILTER_CACHE_MAX)
        .forEach((k) => delete fc[k]);
    }
    let st = ensureTodayStats(fresh.ccFilterStats, today);
    st.count += todo.length;
    todo.forEach((it, i) => {
      const h = parsed[i].hits;
      if (h === "0") st.miss += 1;
      else if (h === "?") st.unk += 1;
      else st.hits += 1;
    });
    const lats = Array.isArray(st.latencies) ? st.latencies.slice(-19) : [];
    lats.push(latencyMs);
    st.latencies = lats;
    st.avgLatencyMs = Math.round(lats.reduce((a, b) => a + b, 0) / lats.length);
    await chrome.storage.local.set({ ccFilterCache: fc, ccFilterStats: st });
  });

  if (logBatch.length) appendFilterLogs(logBatch);
  getLibraryMirror().then((arr) => resumePendingBgAnalysis(arr)).catch(() => {});

  return { ok: true, results };
}

async function saveFilterFeedback(item) {
  if (!item || typeof item !== "object") return;
  await withStorageLock(async () => {
    const { ccFilterFeedback } = await chrome.storage.local.get("ccFilterFeedback");
    const arr = Array.isArray(ccFilterFeedback) ? ccFilterFeedback : [];
    const next = arr.filter((x) => x.id !== item.id);
    next.unshift({
      id: String(item.id || ""),
      kind: "clicked_miss",
      reason: String(item.reason || "").slice(0, 40),
      snippet: String(item.snippet || "").slice(0, 160),
      ts: Date.now(),
    });
    if (next.length > FILTER_FEEDBACK_MAX) next.length = FILTER_FEEDBACK_MAX;
    await chrome.storage.local.set({ ccFilterFeedback: next });
  });
}

let libraryMirror = null;
let libraryMirrorPromise = null;
let libraryError = null;

async function readSessionError() {
  try {
    if (!chrome.storage.session) return null;
    const d = await chrome.storage.session.get("ccLibraryError");
    return (d && d.ccLibraryError) || null;
  } catch (_) {
    return null;
  }
}

function writeSessionError(err) {
  try {
    if (!chrome.storage.session) return;
    if (err) chrome.storage.session.set({ ccLibraryError: err }).catch(() => {});
    else chrome.storage.session.remove("ccLibraryError").catch(() => {});
  } catch (_) {}
}

async function getLibraryMirror() {
  if (libraryMirror !== null) return libraryMirror;
  if (!libraryMirrorPromise) {
    libraryMirrorPromise = Promise.all([
      chrome.storage.local.get("ccLibrary"),
      readSessionError(),
    ])
      .then(([d, sessionErr]) => {
        libraryMirror = Array.isArray(d && d.ccLibrary) ? d.ccLibrary : [];
        libraryError = sessionErr;
        return libraryMirror;
      })
      .catch((err) => {
        libraryMirrorPromise = null;
        throw err;
      });
  }
  return libraryMirrorPromise;
}

function updateLibraryBadge(arr, err = libraryError) {
  try {
    if (err) {
      chrome.action.setBadgeText({ text: "!" });
      chrome.action.setBadgeBackgroundColor({ color: "#dc2626" });
      return;
    }
    const list = Array.isArray(arr) ? arr : [];
    const unread = list.filter((x) => x && x.status !== "read").length;
    const text = unread > 0 ? (unread > 99 ? "99+" : String(unread)) : "";
    chrome.action.setBadgeText({ text });
    if (unread > 0) chrome.action.setBadgeBackgroundColor({ color: "#c2410c" });
  } catch (_) {}
}

function evictOldestOne(list) {
  if (!list.length) return list;
  const readItems = list.filter((x) => x && x.status === "read").sort((a, b) => (a.firstSeenAt || 0) - (b.firstSeenAt || 0));
  const target = readItems.length
    ? readItems[0]
    : [...list].sort((a, b) => (a.firstSeenAt || 0) - (b.firstSeenAt || 0))[0];
  if (!target) return list;
  return list.filter((x) => x !== target);
}

async function saveLibraryMirror(next, { clearErrorOnSuccess = false } = {}) {
  try {
    await chrome.storage.local.set({ ccLibrary: next });
    libraryMirror = next;
    if (clearErrorOnSuccess && libraryError) {
      libraryError = null;
      writeSessionError(null);
    }
    updateLibraryBadge(libraryMirror, libraryError);
    return { ok: true };
  } catch (err) {
    const trimmed = evictOldestOne(next);
    if (trimmed.length < next.length) {
      try {
        await chrome.storage.local.set({ ccLibrary: trimmed });
        libraryMirror = trimmed;
        if (clearErrorOnSuccess && libraryError) {
          libraryError = null;
          writeSessionError(null);
        }
        updateLibraryBadge(libraryMirror, libraryError);
        return { ok: true, evicted: true };
      } catch (err2) {
        err = err2;
      }
    }
    libraryError = {
      at: Date.now(),
      reason: String((err && err.message) || err || "存储写入失败").slice(0, 120),
    };
    writeSessionError(libraryError);
    updateLibraryBadge(libraryMirror, libraryError);
    return { ok: false, error: libraryError.reason };
  }
}

getLibraryMirror()
  .then((arr) => {
    updateLibraryBadge(arr, libraryError);
    resumePendingBgAnalysis(arr);
  })
  .catch(() => {});

// ===== B2-B4: 命中后后台静默分析 + 每日分析上限 + 合并写入 =====
const pendingAnalysisWrites = new Map();
let analysisFlushTimer = 0;
let libraryWriteCount = 0;
const bgAnalysisQueue = [];
const bgAnalysisQueuedSet = new Set();
const bgAnalysisActiveSet = new Set();
let bgAnalysisActive = 0;
let bgAnalysisConsecFails = 0;
let bgAnalysisPausedUntil = 0;
let bgNoCredLogged = false;

function scheduleFlushAnalysisWrites() {
  if (pendingAnalysisWrites.size >= BG_ANALYSIS_FLUSH_BATCH) {
    clearTimeout(analysisFlushTimer);
    analysisFlushTimer = 0;
    flushPendingAnalysisWrites();
    return;
  }
  if (!analysisFlushTimer && pendingAnalysisWrites.size > 0) {
    analysisFlushTimer = setTimeout(() => {
      analysisFlushTimer = 0;
      flushPendingAnalysisWrites();
    }, BG_ANALYSIS_FLUSH_MS);
  }
}

async function flushPendingAnalysisWrites() {
  if (!pendingAnalysisWrites.size) return;
  const batch = new Map(pendingAnalysisWrites);
  pendingAnalysisWrites.clear();
  await withStorageLock(async () => {
    const base = await getLibraryMirror();
    const arr = base.map((x) => ({ ...x }));
    let changed = false;
    for (const item of arr) {
      const patch = batch.get(item.id);
      if (!patch) continue;
      Object.assign(item, patch);
      changed = true;
    }
    if (!changed) return;
    libraryWriteCount += 1;
    const res = await saveLibraryMirror(arr, { clearErrorOnSuccess: false });
    if (!res.ok) {
      // 写失败时在内存镜像中递增尝试次数，达上限转 failed，避免下次唤醒重复烧额度
      if (Array.isArray(libraryMirror)) {
        for (const item of libraryMirror) {
          if (!item || !batch.has(item.id)) continue;
          item.analysisAttempts = (Number(item.analysisAttempts) || 0) + 1;
          if (item.analysisAttempts >= 2) item.analysisState = "failed";
        }
      }
      appendFilterLogs(
        [...batch.keys()].map((id) => ({ id, author: "", snippet: "", result: "库写入失败" }))
      );
    }
  });
}

const PERSONA_TO_LETTER = { money: "M", invest: "I", learn: "L", reply: "R", custom: "C" };
function primaryPersonaOfHits(hits, switchPersonas) {
  const hitSet = new Set(String(hits || "").split(""));
  const order = Array.isArray(switchPersonas) && switchPersonas.length
    ? switchPersonas
    : ["money", "invest", "learn", "custom"];
  for (const p of order) {
    const letter = PERSONA_TO_LETTER[p];
    if (letter && hitSet.has(letter)) return p;
  }
  for (const p of ["money", "invest", "learn", "reply", "custom"]) {
    const letter = PERSONA_TO_LETTER[p];
    if (letter && hitSet.has(letter)) return p;
  }
  return "money";
}

async function getBgPausedUntil() {
  if (bgAnalysisPausedUntil > Date.now()) return bgAnalysisPausedUntil;
  try {
    if (chrome.storage.session) {
      const d = await chrome.storage.session.get("ccBgAnalysisPausedUntil");
      const ts = Number(d && d.ccBgAnalysisPausedUntil) || 0;
      if (ts > bgAnalysisPausedUntil) bgAnalysisPausedUntil = ts;
    }
  } catch (_) {}
  return bgAnalysisPausedUntil;
}

function setBgPausedUntil(ts) {
  bgAnalysisPausedUntil = ts;
  try {
    if (chrome.storage.session) {
      chrome.storage.session.set({ ccBgAnalysisPausedUntil: ts }).catch(() => {});
    }
  } catch (_) {}
}

async function getBgAuthExpired() {
  try {
    if (!chrome.storage.session) return false;
    const d = await chrome.storage.session.get("ccBgAuthExpired");
    return Boolean(d && d.ccBgAuthExpired);
  } catch (_) {
    return false;
  }
}

function setBgAuthExpired(flag) {
  try {
    if (!chrome.storage.session) return;
    if (flag) chrome.storage.session.set({ ccBgAuthExpired: true }).catch(() => {});
    else chrome.storage.session.remove("ccBgAuthExpired").catch(() => {});
  } catch (_) {}
}

function enqueueBgAnalysis(ids) {
  if (libraryError) return;
  if (!Array.isArray(ids) || !ids.length) return;
  let added = false;
  for (const id of ids) {
    if (!id || bgAnalysisQueuedSet.has(id) || bgAnalysisActiveSet.has(id)) continue;
    bgAnalysisQueuedSet.add(id);
    bgAnalysisQueue.push(id);
    added = true;
  }
  if (added) drainBgAnalysis();
}

function resumePendingBgAnalysis(arr) {
  if (libraryError) return;
  if (!Array.isArray(arr) || !arr.length) return;
  const pendingIds = arr
    .filter((x) => x && x.id && x.analysisState === "pending" && String(x.text || "").trim().length > 0)
    .map((x) => x.id);
  if (pendingIds.length) enqueueBgAnalysis(pendingIds);
}

async function drainBgAnalysis() {
  if (libraryError || (await getBgAuthExpired())) return;
  const pausedUntil = await getBgPausedUntil();
  if (Date.now() < pausedUntil) return;
  while (bgAnalysisActive < BG_ANALYSIS_CONCURRENCY && bgAnalysisQueue.length > 0) {
    if (libraryError || Date.now() < bgAnalysisPausedUntil) break;
    const id = bgAnalysisQueue.shift();
    bgAnalysisQueuedSet.delete(id);
    if (bgAnalysisActiveSet.has(id)) continue;
    bgAnalysisActiveSet.add(id);
    bgAnalysisActive += 1;
    runOneBgAnalysis(id)
      .catch(() => {})
      .finally(() => {
        bgAnalysisActiveSet.delete(id);
        bgAnalysisActive -= 1;
        if (!libraryError && bgAnalysisQueue.length > 0 && Date.now() >= bgAnalysisPausedUntil) {
          drainBgAnalysis();
        }
      });
  }
}

async function runOneBgAnalysis(id) {
  if (libraryError) return;
  const cfg = await chrome.storage.local.get([
    "ccByok",
    "ccGrokOAuth",
    "ccGenOpts",
    "ccFilterStats",
    "ccLensQualifiers",
    "ccCollectQualifiers",
    "ccLensCustom",
    "ccSwitchPersonas",
  ]);
  const cred = resolveCredentials(cfg.ccByok, cfg.ccGrokOAuth);
  if (!cred.apiKey) {
    pendingAnalysisWrites.set(id, { analysisState: "" });
    scheduleFlushAnalysisWrites();
    if (!bgNoCredLogged) {
      bgNoCredLogged = true;
      appendFilterLogs([{ id, author: "", snippet: "", result: "未配置模型，自动分析已跳过" }]);
    }
    return;
  }
  bgNoCredLogged = false;

  const genOpts = cfg.ccGenOpts || {};
  const analysisCap = Math.max(1, Math.min(5000, Number(genOpts.analysis_daily_cap) || ANALYSIS_DAILY_CAP_DEFAULT));
  const today = getTodayStr();
  const st = ensureTodayStats(cfg.ccFilterStats, today);
  if (st.analysisOk >= analysisCap) {
    pendingAnalysisWrites.set(id, { analysisState: "" });
    scheduleFlushAnalysisWrites();
    return;
  }

  const mirror = await getLibraryMirror();
  const item = mirror.find((x) => x && x.id === id);
  if (!item) return;
  const body = String(item.text || "").trim();
  if (!body) {
    pendingAnalysisWrites.set(id, { analysisState: "" });
    scheduleFlushAnalysisWrites();
    return;
  }

  const personaId = primaryPersonaOfHits(item.hits, cfg.ccSwitchPersonas);
  const qualifiers = cfg.ccLensQualifiers && typeof cfg.ccLensQualifiers === "object" ? cfg.ccLensQualifiers : {};
  const customPersona = cfg.ccLensCustom || "";
  const qualText = personaId === "custom" ? customPersona : qualifiers[personaId] || "";
  const currentQualSig = hashStr(qualText);

  if (item.analysis && item.analysisLens === personaId && (item.analysisQualifierSig || "") === currentQualSig) {
    if (item.analysisState !== "done") {
      pendingAnalysisWrites.set(id, { analysisState: "done" });
      scheduleFlushAnalysisWrites();
    }
    return;
  }

  const msg = {
    text: body,
    url: item.url || "",
    images: [],
    persona_id: personaId,
    depth: "fast",
    bg_auto: true,
    force: true,
    no_persist: true,
    no_history: true,
    prejudged: true,
    pre_reason: item.reason || "",
  };

  let res = null;
  let attempts = Number(item.analysisAttempts) || 0;
  let authExpired = false;
  for (let i = 0; i < 2; i++) {
    try {
      res = await runLensAnalysis(msg);
      if (res && res.ok && res.markdown) {
        if (res.truncated && i === 0) {
          msg.max_tokens_override = 2400;
          attempts += 1;
          continue;
        }
        attempts += 1;
        break;
      }
      if (res && res.authExpired) {
        authExpired = true;
        break;
      }
      attempts += 1;
    } catch (err) {
      const errMsg = (err && err.message) || "分析失败";
      res = { ok: false, error: errMsg };
      if (Boolean(err && err.authExpired)) {
        authExpired = true;
        break;
      }
      attempts += 1;
    }
  }

  if (authExpired) {
    setBgAuthExpired(true);
    setBgPausedUntil(Date.now() + BG_ANALYSIS_PAUSE_MS);
    bgAnalysisConsecFails = 0;
    appendFilterLogs([
      { id: item.id, author: item.author || "", snippet: body, result: "登录已过期，自动分析已暂停" },
    ]);
    return;
  }

  if (res && res.ok && res.markdown) {
    bgAnalysisConsecFails = 0;
    let finalMd = String(res.markdown);
    if (res.truncated) finalMd += "\n\n（输出被截断）";
    pendingAnalysisWrites.set(id, {
      analysis: finalMd.slice(0, 4000),
      analysisLens: personaId,
      analyzedAt: Date.now(),
      analysisQualifierSig: currentQualSig,
      analysisState: "done",
      analysisAttempts: attempts,
    });
    scheduleFlushAnalysisWrites();
    recordStatsDelta({ analysisOk: 1 });
  } else {
    bgAnalysisConsecFails += 1;
    if (bgAnalysisConsecFails >= 3) {
      setBgPausedUntil(Date.now() + BG_ANALYSIS_PAUSE_MS);
      bgAnalysisConsecFails = 0;
    }
    appendFilterLogs([
      { id: item.id, author: item.author || "", snippet: body, result: "分析失败" },
    ]);
    pendingAnalysisWrites.set(id, {
      analysisState: "failed",
      analysisAttempts: attempts,
    });
    scheduleFlushAnalysisWrites();
    recordStatsDelta({ analysisFail: 1 });
  }
}

async function upsertLibraryItems(items) {
  if (!Array.isArray(items) || !items.length) return;
  const newlyPending = [];
  await withStorageLock(async () => {
    const arr = await getLibraryMirror();
    const map = new Map();
    arr.forEach((x) => {
      if (x && x.id) map.set(x.id, { ...x });
    });
    const now = Date.now();
    const bl = await chrome.storage.local.get(["ccBlockAccounts", "ccBlockIds"]);
    const blockedNames = new Set((bl.ccBlockAccounts || []).map((s) => String(s).trim().replace(/^@/, "").toLowerCase()).filter(Boolean));
    const blockedIds = new Set(bl.ccBlockIds || []);
    for (const raw of items) {
      if (!raw || !raw.id) continue;
      const id = String(raw.id);
      const handle = (/(?:x|twitter)\.com\/([^/]+)\/status\//.exec(String(raw.url || "")) || [])[1] || "";
      const name = String(raw.author || "").split(" @")[0].trim();
      if (blockedIds.has(id) || blockedNames.has(handle.toLowerCase()) || blockedNames.has(name.toLowerCase())) continue;
      const hits = String(raw.hits || "");
      const existing = map.get(id);
      if (existing) {
        if (hits && /[MILC]/.test(hits)) existing.hits = hits;
        if (raw.reason) existing.reason = String(raw.reason).slice(0, 40);
        if (raw.text) {
          const clipped = String(raw.text).slice(0, LIBRARY_TEXT_MAX);
          if (!existing.text || clipped.length > existing.text.length) {
            existing.text = clipped;
          }
        }
        if (raw.author && !existing.author) existing.author = String(raw.author).slice(0, 80);
        if (raw.url && !existing.url) existing.url = String(raw.url);
        if (Array.isArray(raw.images) && raw.images.length && (!existing.images || !existing.images.length)) {
          existing.images = raw.images.slice(0, 2);
        }
        existing.visibleMs = Math.max(Number(existing.visibleMs) || 0, Math.max(0, Number(raw.visibleMs) || 0));
        existing.engaged = Boolean(existing.engaged || raw.engaged);
        if (raw.captureMode && !existing.captureMode) existing.captureMode = String(raw.captureMode);
      } else if (/[MILC]/.test(hits)) {
        const clippedText = String(raw.text || "").slice(0, LIBRARY_TEXT_MAX);
        const hasText = clippedText.trim().length > 0;
        map.set(id, {
          id,
          url: String(raw.url || ""),
          author: String(raw.author || "").slice(0, 80),
          text: clippedText,
          images: Array.isArray(raw.images) ? raw.images.slice(0, 2) : [],
          hits,
          reason: String(raw.reason || "").slice(0, 40),
          firstSeenAt: Number(raw.firstSeenAt) || now,
          visibleMs: Math.max(0, Number(raw.visibleMs) || 0),
          engaged: Boolean(raw.engaged),
          captureMode: String(raw.captureMode || "dwell"),
          status: "new",
          vote: "",
          analysis: "",
          analysisLens: "",
          analyzedAt: 0,
          analysisQualifierSig: "",
          analysisState: hasText ? "pending" : "",
          analysisAttempts: 0,
        });
        if (hasText) newlyPending.push(id);
      }
    }
    let next = [...map.values()];
    if (next.length > LIBRARY_MAX_ENTRIES) {
      const readItems = next.filter((x) => x.status === "read").sort((a, b) => (a.firstSeenAt || 0) - (b.firstSeenAt || 0));
      const newItems = next.filter((x) => x.status !== "read").sort((a, b) => (a.firstSeenAt || 0) - (b.firstSeenAt || 0));
      let excess = next.length - LIBRARY_MAX_ENTRIES;
      const dropIds = new Set();
      for (const x of readItems) {
        if (excess <= 0) break;
        dropIds.add(x.id);
        excess--;
      }
      for (const x of newItems) {
        if (excess <= 0) break;
        dropIds.add(x.id);
        excess--;
      }
      next = next.filter((x) => !dropIds.has(x.id));
    }
    const saveRes = await saveLibraryMirror(next, { clearErrorOnSuccess: true });
    if (!saveRes.ok) {
      appendFilterLogs(
        items.map((raw) => ({
          id: raw && raw.id,
          author: (raw && raw.author) || "",
          snippet: (raw && raw.text) || "",
          result: "库写入失败",
        }))
      );
    }
  });
  if (newlyPending.length) enqueueBgAnalysis(newlyPending);
}

async function handleLibraryAction(msg) {
  const action = msg && msg.action;
  return await withStorageLock(async () => {
    if (action === "dismiss_error") {
      const arr = await getLibraryMirror();
      libraryError = null;
      writeSessionError(null);
      updateLibraryBadge(arr, null);
      return { ok: true };
    }
    const base = await getLibraryMirror();
    let arr = base.map((x) => ({ ...x }));
    if ((action === "remove" && msg.id) || (action === "remove_batch" && Array.isArray(msg.ids))) {
      const gone = (action === "remove" ? [msg.id] : msg.ids).map(String);
      const { ccBlockIds } = await chrome.storage.local.get("ccBlockIds");
      await chrome.storage.local.set({ ccBlockIds: [...new Set([...(ccBlockIds || []), ...gone])].slice(-2000) });
    }
    if (action === "clear") {
      arr = [];
    } else if (action === "remove" && msg.id) {
      arr = arr.filter((x) => x.id !== msg.id);
    } else if (action === "remove_batch" && Array.isArray(msg.ids)) {
      const idSet = new Set(msg.ids.map((id) => String(id)));
      arr = arr.filter((x) => !idSet.has(String(x.id)));
    } else if (action === "status" && msg.id) {
      const item = arr.find((x) => x.id === msg.id);
      if (item) item.status = msg.status === "read" ? "read" : "new";
    } else if (action === "vote" && msg.id) {
      const item = arr.find((x) => x.id === msg.id);
      if (item) {
        const v = msg.vote === "up" || msg.vote === "down" ? msg.vote : "";
        item.vote = item.vote === v ? "" : v;
      }
    } else if (action === "save_analysis" && msg.id) {
      const item = arr.find((x) => x.id === msg.id);
      if (item && msg.analysis !== undefined) {
        item.analysis = String(msg.analysis || "").slice(0, 4000);
        item.analysisLens = String(msg.analysisLens || "");
        item.analyzedAt = Number(msg.analyzedAt) || Date.now();
        item.analysisQualifierSig = String(msg.analysisQualifierSig || "");
        item.analysisState = "done";
      }
    } else if (action === "save_deep" && msg.id) {
      const item = arr.find((x) => x.id === msg.id);
      if (item) {
        const rawDeep = String(msg.deepAnalysis || "");
        item.deepAnalysis = rawDeep.length > 4000 ? rawDeep.slice(0, 3990) + "…（已截断保存）" : rawDeep;
        item.deepAnalyzedAt = Number(msg.deepAnalyzedAt) || Date.now();
        item.deepLens = String(msg.deepLens || "");
      }
    }
    return await saveLibraryMirror(arr, { clearErrorOnSuccess: action === "clear" });
  });
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "cc-lens-stream") return;
  let controller = null;
  let disconnected = false;
  const safePost = (payload) => {
    if (disconnected) return;
    try { port.postMessage(payload); } catch (_) {}
  };
  port.onDisconnect.addListener(() => {
    disconnected = true;
    if (controller) {
      try { controller.abort(); } catch (_) {}
      controller = null;
    }
  });
  port.onMessage.addListener((msg) => {
    if (!msg || msg.type !== "CCAGENT_LENS_ANALYZE") return;
    if (controller) {
      try { controller.abort(); } catch (_) {}
    }
    controller = new AbortController();
    const myCtrl = controller;
    runLensAnalysis(msg, {
      signal: myCtrl.signal,
      onDelta: (text) => safePost({ type: "delta", text }),
    })
      .then((res) => {
        if (myCtrl.signal.aborted) return;
        if (res.ok) safePost({ type: "done", ...res });
        else safePost({ type: "error", ...res });
      })
      .catch((err) => {
        if (myCtrl.signal.aborted || (err && err.name === "AbortError")) return;
        safePost({ type: "error", ok: false, error: (err && err.message) || "请求失败，请检查网络或 API Key" });
      });
  });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg !== "object") return;
  if (msg.type === "CCAGENT_AUTHOR_PROFILE_REFRESH") {
    const handle = String(msg.handle || "").replace(/^@/, "").toLowerCase();
    refreshAuthorProfileIfDue(handle, "", "", { force: true })
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || "刷新失败" }));
    return true;
  }
  if (msg.type === "CCAGENT_GROK_OAUTH_START") {
    startGrokOAuthFlow()
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || "发起授权失败" }));
    return true;
  }
  if (msg.type === "CCAGENT_FILTER_BATCH") {
    // 串行执行，避免并发触发限流
    const job = _filterQueue.then(() => runFilterBatch(msg));
    _filterQueue = job.catch(() => {});
    job
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || "过滤请求失败", results: {} }));
    return true;
  }
  if (msg.type === "CCAGENT_FILTER_FEEDBACK") {
    saveFilterFeedback(msg.item)
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg.type === "CCAGENT_LIBRARY_UPSERT") {
    upsertLibraryItems(msg.items)
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg.type === "CCAGENT_FILTER_LOG") {
    const entries = Array.isArray(msg.entries) ? msg.entries : [];
    const extraSkip = Math.max(0, Number(msg.localSkipCount) || 0);
    const localSkips = extraSkip + entries.filter((e) => e && String(e.result || "").startsWith("本地跳过")).length;
    Promise.all([
      entries.length ? appendFilterLogs(entries) : Promise.resolve(),
      localSkips ? recordStatsDelta({ localSkip: localSkips }) : Promise.resolve(),
    ])
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg.type === "CCAGENT_FILTER_LOG_CLEAR") {
    filterLogClearEpoch += 1;
    pendingLogBuffer = [];
    clearTimeout(filterLogFlushTimer);
    filterLogFlushTimer = 0;
    withStorageLock(async () => {
      await chrome.storage.local.set({ ccFilterLog: [] });
    })
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg.type === "CCAGENT_LIBRARY_ACTION") {
    handleLibraryAction(msg)
      .then((res) => sendResponse(res || { ok: true }))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || "操作失败" }));
    return true;
  }
  if (msg.type === "CCAGENT_LENS_ANALYZE") {
    const tidMatch = /\/status\/(\d+)/.exec(String(msg.tweet_url || ""));
    const tid = tidMatch ? tidMatch[1] : "";
    if (tid && !msg.force && bgAnalysisActiveSet.has(tid)) {
      sendResponse({ ok: true, skipped: true, reason: "后台正在分析中，已跳过重复请求" });
      return true;
    }
    if (tid && bgAnalysisQueuedSet.has(tid)) {
      bgAnalysisQueuedSet.delete(tid);
      const qIdx = bgAnalysisQueue.indexOf(tid);
      if (qIdx !== -1) bgAnalysisQueue.splice(qIdx, 1);
    }
    runLensAnalysis(msg)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || "请求失败，请检查网络或 API Key" }));
    return true;
  }
  if (msg.type === "CCAGENT_TEST_CUSTOM_API") {
    (async () => {
      const baseUrl = String(msg.base_url || "").trim();
      const apiKey = String(msg.api_key || "").trim();
      const model = String(msg.model || "free-chat").trim();
      if (!baseUrl || !apiKey) throw new Error("请填写 Base URL 和 API Key");
      const res = await callProviderDirect({
        provider: "custom",
        baseUrl,
        apiKey,
        model,
        skipLangOverride: true,
        systemPrompt: "You are a connectivity test assistant.",
        userPrompt: "Reply with OK only.",
        maxTokens: 16,
        temperature: 0,
      });
      return { ok: true, reply: (res && res.markdown || "OK").slice(0, 60), model: res && res.model };
    })()
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || "连接失败" }));
    return true;
  }
  if (msg.type === "CCAGENT_GET_TRIAL_STATUS") {
    (async () => {
      const stored = await chrome.storage.local.get(["ccByok", "ccGrokOAuth", "ccTrialState"]);
      const byok = stored.ccByok || {};
      const hasOwnKey = Boolean((byok.api_key || "").trim()) || Boolean(stored.ccGrokOAuth && stored.ccGrokOAuth.accessToken);
      const trial = stored.ccTrialState || { used: 0, limit: 5 };
      return { ok: true, hasOwnKey, used: Number(trial.used) || 0, limit: Number(trial.limit) || 5 };
    })()
      .then((res) => sendResponse(res))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg.type === "CCAGENT_SYNTHESIZE") {
    (async () => {
      const DEFAULT_TRIAL_PROXY_URL = "https://ccagentx.mycici.top/api/trial";
      const stored = await chrome.storage.local.get(["ccByok", "ccGrokOAuth", "ccTrialState", "ccTrialProxyUrl", "ccDeviceId"]);
      const byok = stored.ccByok || {};
      let provider = byok.provider || "xai";
      let apiKey = (byok.api_key || "").trim();
      let model = (byok.model || "").trim();
      let baseUrl = (byok.base_url || "").trim();
      let usingTrial = false;
      let extraHeaders = {};

      if (!apiKey && stored.ccGrokOAuth && stored.ccGrokOAuth.accessToken) {
        provider = "xai";
        apiKey = stored.ccGrokOAuth.accessToken;
        if (!model) model = "grok-4.3";
      }

      if (!apiKey) {
        const trial = stored.ccTrialState || { used: 0, limit: 5 };
        if ((trial.used || 0) >= (trial.limit || 5)) {
          throw new Error("5 次免 Key 体验额度已用完，请在左侧「🔧 配置 API Key」填入自带 Key 或中转站继续使用");
        }
        let deviceId = String(stored.ccDeviceId || "").trim();
        if (!deviceId) {
          deviceId = (globalThis.crypto && crypto.randomUUID)
            ? crypto.randomUUID()
            : `cc-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
          await chrome.storage.local.set({ ccDeviceId: deviceId });
        }
        provider = "custom";
        baseUrl = String(stored.ccTrialProxyUrl || DEFAULT_TRIAL_PROXY_URL).trim();
        apiKey = "trial";
        model = "free-chat";
        extraHeaders = { "X-CC-Device-Id": deviceId };
        usingTrial = true;
      }

      const res = await callProviderDirect({
        provider,
        model,
        apiKey,
        baseUrl,
        extraHeaders,
        skipLangOverride: true,
        systemPrompt: String(msg.systemPrompt || ""),
        userPrompt: String(msg.userPrompt || ""),
        maxTokens: Number(msg.maxTokens) || 2600,
        temperature: 0.65,
      });
      let trialUsed = 0;
      let trialLimit = 5;
      if (usingTrial) {
        const prev = stored.ccTrialState || { used: 0, limit: 5 };
        trialUsed = (prev.used || 0) + 1;
        trialLimit = prev.limit || 5;
        await chrome.storage.local.set({ ccTrialState: { used: trialUsed, limit: trialLimit } });
      }
      return {
        ok: true,
        markdown: res.markdown || "",
        model: res.model || model,
        truncated: Boolean(res.truncated),
        usingTrial,
        trialUsed,
        trialLimit,
      };
    })()
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || "合成失败" }));
    return true;
  }
});

// ── 远程纯 JSON 提示词 / 视角 / 模型 / 选择器热更新（每 30 分钟静默刷新，无任何远程代码执行）──
const REMOTE_PROMPTS_URL = "https://ccbuddy.mycici.top/prompts.json";
const REMOTE_PROMPTS_TTL_MS = 30 * 60 * 1000;

async function hydrateRemoteConfigFromCache() {
  try {
    const stored = await chrome.storage.local.get(["ccRemotePrompts", "ccRemoteModels"]);
    if (stored.ccRemotePrompts && typeof applyRemotePromptsConfig === "function") {
      applyRemotePromptsConfig(stored.ccRemotePrompts);
    }
    if (stored.ccRemoteModels) {
      applyRemoteModelsConfig(stored.ccRemoteModels);
    }
  } catch (_) {}
}

async function refreshRemoteConfigIfNeeded(force) {
  try {
    await hydrateRemoteConfigFromCache();
    const stored = await chrome.storage.local.get(["ccRemotePromptsAt"]);
    const lastAt = Number(stored.ccRemotePromptsAt) || 0;
    if (!force && Date.now() - lastAt < REMOTE_PROMPTS_TTL_MS) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const resp = await fetch(REMOTE_PROMPTS_URL, { cache: "no-store", signal: ctrl.signal });
    clearTimeout(timer);
    if (!resp.ok) return;
    const json = await resp.json();
    if (!json || typeof json !== "object") return;

    const toSave = { ccRemotePrompts: json, ccRemotePromptsAt: Date.now() };
    if (typeof applyRemotePromptsConfig === "function") {
      applyRemotePromptsConfig(json);
    }
    if (json.models && typeof json.models === "object") {
      applyRemoteModelsConfig(json.models);
      toSave.ccRemoteModels = json.models;
    }
    if (Array.isArray(json.lenses)) {
      const cleanLenses = json.lenses
        .filter((l) => l && typeof l.id === "string" && l.id.trim())
        .map((l) => ({
          id: l.id.trim().toLowerCase(),
          label: typeof l.label === "string" ? l.label.trim() : l.id.trim(),
          fullLabel: typeof l.fullLabel === "string" ? l.fullLabel.trim() : (typeof l.label === "string" ? l.label.trim() : l.id.trim()),
          shortLabel: typeof l.shortLabel === "string" ? l.shortLabel.trim() : (typeof l.label === "string" ? l.label.trim() : l.id.trim()),
          letter: typeof l.letter === "string" ? l.letter.trim().toUpperCase() : "",
          icon: typeof l.icon === "string" ? l.icon.trim() : "",
        }));
      toSave.ccRemoteLenses = cleanLenses;
    }
    if (json.selectors && typeof json.selectors === "object") {
      const keys = ["article", "actionBar", "actionItem", "tweetText", "author", "quoteBoundary"];
      const clean = {};
      for (const k of keys) {
        if (Array.isArray(json.selectors[k])) {
          const list = json.selectors[k].filter((s) => typeof s === "string" && s.trim().length > 0 && s.length < 160);
          if (list.length) clean[k] = list.slice(0, 10);
        }
      }
      if (Object.keys(clean).length) {
        toSave.ccRemoteSelectors = clean;
        toSave.ccRemoteSelectorsAt = Date.now();
      }
    }
    await chrome.storage.local.set(toSave);
  } catch (_) {}
}

chrome.runtime.onStartup?.addListener(() => { refreshRemoteConfigIfNeeded(); });
chrome.runtime.onInstalled?.addListener((details) => {
  refreshRemoteConfigIfNeeded(true);
  if (details && details.reason === "install") {
    try {
      chrome.tabs.create({ url: chrome.runtime.getURL("library.html?welcome=1") });
    } catch (_) {}
  }
});
refreshRemoteConfigIfNeeded();

async function openOrFocusLibraryTab() {
  const url = chrome.runtime.getURL("library.html");
  try {
    const tabs = await chrome.tabs.query({ url: `${url}*` });
    if (tabs && tabs.length) {
      await chrome.tabs.update(tabs[0].id, { active: true });
      if (tabs[0].windowId != null) {
        await chrome.windows.update(tabs[0].windowId, { focused: true });
      }
      return;
    }
  } catch (_) {}
  chrome.tabs.create({ url });
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "CCAGENT_OPEN_LIBRARY") {
    openOrFocusLibraryTab().then(() => sendResponse({ ok: true })).catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg && msg.type === "CC_GENERATE_PET_PERSONA") {
    (async () => {
      const style = String(msg.style || "").trim();
      if (!style) return { ok: false, error: "请输入风格描述" };
      const data = await chrome.storage.local.get(["ccByok", "ccGrokOAuth"]);
      const byok = data.ccByok || {};
      let grokOAuth = data.ccGrokOAuth || null;
      let { apiKey, provider, usingGrokOAuth } = resolveCredentials(byok, grokOAuth);
      if (!apiKey) {
        return { ok: false, error: "尚未配置模型：请先在设置中登录 Grok 或填写 API Key。" };
      }
      if (usingGrokOAuth && Date.now() >= (Number(grokOAuth.expiresAt) || 0) - 5 * 60 * 1000) {
        grokOAuth = await refreshGrokOAuthToken(grokOAuth);
        apiKey = grokOAuth.accessToken;
      }
      const systemPrompt =
        "你是 Chill With You 风格的桌宠文案设计师。桌宠平时安静陪伴（Body Doubling），不主动打扰，只在被点击喝水、开始/结束番茄钟、或从打盹被唤醒时说一句简短自然的话（每句 10~26 字，不要油腻、不要 emoji 堆砌）。请严格返回纯 JSON，不要包含 Markdown 代码块，格式为：{\"clickLines\":[4句],\"pomoStartLines\":[2句],\"pomoDoneLines\":[2句],\"wakeLines\":[2句]}";
      const userPrompt = `请按以下人设风格生成一组台词：${style}`;
      const callArgs = {
        provider,
        model: (byok.model || "").trim(),
        apiKey,
        baseUrl: (byok.base_url || "").trim(),
        systemPrompt,
        userPrompt,
        webSearch: false,
        noThinking: true,
        maxTokens: 600,
      };
      let res;
      try {
        res = await callProviderDirect(callArgs);
      } catch (err) {
        if (usingGrokOAuth && isAuthError(err)) {
          grokOAuth = await refreshGrokOAuthToken(grokOAuth);
          callArgs.apiKey = grokOAuth.accessToken;
          res = await callProviderDirect(callArgs);
        } else {
          throw err;
        }
      }
      const raw = String(res.markdown || "").trim();
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("模型未返回有效 JSON");
      const parsed = JSON.parse(jsonMatch[0]);
      return { ok: true, persona: parsed };
    })()
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || "生成失败" }));
    return true;
  }
  if (msg && msg.type === "CC_GET_DAILY_TIME_STATS") {
    getSettledDailyTimeStats()
      .then((res) => sendResponse({ ok: true, ...res }))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || "读取时长失败" }));
    return true;
  }
});

// ── 定向本地活跃时长统计（MV3 事件驱动时间戳差值法 · 严守白名单 + 60s 空闲剔除 + 失焦停表）──
const TIME_SESSION_KEY = "ccActiveTimeSession";
const TIME_STATS_KEY = "ccBuddyDailyTimeStats";
const DESK_PAGE_PREFIX = chrome.runtime.getURL("library.html");

function localDateKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function classifyWhitelistedTarget(url) {
  if (!url || typeof url !== "string") return null;
  if (url.startsWith(DESK_PAGE_PREFIX)) return { kind: "desk", domain: "desk" };
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname.toLowerCase();
    if (host === "x.com" || host.endsWith(".x.com") || host === "twitter.com" || host.endsWith(".twitter.com")) {
      return { kind: "domain", domain: "x.com" };
    }
    if (host === "zhihu.com" || host.endsWith(".zhihu.com")) {
      return { kind: "domain", domain: "zhihu.com" };
    }
  } catch (_) {}
  return null;
}

async function settleActiveTimeSession(restartWithTarget = null) {
  const now = Date.now();
  const sessWrap = await chrome.storage.session.get([TIME_SESSION_KEY]);
  const sess = sessWrap && sessWrap[TIME_SESSION_KEY];

  if (sess && sess.startTime && sess.domain) {
    const deltaSec = Math.floor((now - Number(sess.startTime)) / 1000);
    // 合理上限保护（单次不超过 4 小时，避免系统休眠异常跳变）
    if (deltaSec > 0 && deltaSec < 14400) {
      const date = localDateKey(now);
      const stored = await chrome.storage.local.get([TIME_STATS_KEY]);
      const all = (stored && stored[TIME_STATS_KEY] && typeof stored[TIME_STATS_KEY] === "object")
        ? stored[TIME_STATS_KEY]
        : {};
      const day = all[date] || {
        date,
        browsing_seconds_by_domain: {},
        desk_focus_seconds: 0,
      };
      if (sess.kind === "desk") {
        day.desk_focus_seconds = (Number(day.desk_focus_seconds) || 0) + deltaSec;
      } else {
        day.browsing_seconds_by_domain = day.browsing_seconds_by_domain || {};
        day.browsing_seconds_by_domain[sess.domain] =
          (Number(day.browsing_seconds_by_domain[sess.domain]) || 0) + deltaSec;
      }
      all[date] = day;
      // 仅保留最近 90 天聚合记录
      const keys = Object.keys(all).sort();
      while (keys.length > 90) {
        delete all[keys.shift()];
      }
      await chrome.storage.local.set({ [TIME_STATS_KEY]: all });
    }
  }

  if (restartWithTarget) {
    await chrome.storage.session.set({
      [TIME_SESSION_KEY]: {
        kind: restartWithTarget.kind,
        domain: restartWithTarget.domain,
        startTime: now,
      },
    });
  } else {
    await chrome.storage.session.remove(TIME_SESSION_KEY);
  }
}

async function syncCurrentActiveTab() {
  try {
    const idleState = await new Promise((resolve) => {
      if (!chrome.idle || !chrome.idle.queryState) return resolve("active");
      chrome.idle.queryState(60, (st) => resolve(st || "active"));
    });
    if (idleState !== "active") {
      await settleActiveTimeSession(null);
      return;
    }
    const win = await chrome.windows.getLastFocused({ populate: false });
    if (!win || !win.focused) {
      await settleActiveTimeSession(null);
      return;
    }
    const tabs = await chrome.tabs.query({ active: true, windowId: win.id });
    const tab = tabs && tabs[0];
    const target = tab ? classifyWhitelistedTarget(tab.url) : null;
    await settleActiveTimeSession(target);
  } catch (_) {
    await settleActiveTimeSession(null);
  }
}

async function getSettledDailyTimeStats() {
  await syncCurrentActiveTab();
  const date = localDateKey();
  const stored = await chrome.storage.local.get([TIME_STATS_KEY]);
  const all = (stored && stored[TIME_STATS_KEY]) || {};
  const today = all[date] || { date, browsing_seconds_by_domain: {}, desk_focus_seconds: 0 };
  return { today, all };
}

try {
  chrome.idle?.setDetectionInterval?.(60);
  chrome.idle?.onStateChanged?.addListener((newState) => {
    if (newState === "active") syncCurrentActiveTab();
    else settleActiveTimeSession(null);
  });
  chrome.windows?.onFocusChanged?.addListener((windowId) => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) settleActiveTimeSession(null);
    else syncCurrentActiveTab();
  });
  chrome.tabs?.onActivated?.addListener(() => { syncCurrentActiveTab(); });
  chrome.tabs?.onUpdated?.addListener((_tabId, changeInfo, tab) => {
    if (tab && tab.active && changeInfo.url) syncCurrentActiveTab();
  });
} catch (_) {}

chrome.action?.onClicked?.addListener(openOrFocusLibraryTab);
