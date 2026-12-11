// background.js: 打开设置页 + 云端时装按需下载、版本校验与本地缓存（绕开目标页面 CSP/CORS）
const OUTFIT_CDN_BASE = 'https://ccbuddy.mycici.top/sprites';
const OUTFIT_CACHE_PREFIX = 'xpetOutfitCache:';
const OUTFIT_VERSIONS_KEY = 'xpetOutfitVersionsMeta';
const VERSIONS_TTL_MS = 12 * 60 * 60 * 1000; // 每 12 小时检查一次云端资源版本
const REMOTE_RULES_KEY = 'xpetRemoteRulesMeta';
const RULES_TTL_MS = 12 * 60 * 60 * 1000; // 每 12 小时检查一次云端站点规则
const OUTFIT_FRAMES = [
  'working',
  'working_normal',
  'working_tired',
  'working_closed',
  'drinking',
  'daydreaming',
  'stretching',
  'sleeping',
];

function arrayBufferToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

let inflightVersions = null;
let inflightRules = null;
const inflightOutfits = new Map();

async function getRemoteRules() {
  let cachedMeta = null;
  try {
    const res = await chrome.storage.local.get(REMOTE_RULES_KEY);
    cachedMeta = res && res[REMOTE_RULES_KEY];
    if (cachedMeta && cachedMeta.rules && (Date.now() - (cachedMeta.fetchedAt || 0) < RULES_TTL_MS)) {
      return { ok: true, rules: cachedMeta.rules, fromCache: true };
    }
  } catch (_) {}

  if (inflightRules) return inflightRules;
  inflightRules = (async () => {
    try {
      const resp = await fetch(`${OUTFIT_CDN_BASE}/rules.json?t=${Date.now()}`, { cache: 'no-store' });
      if (resp.ok) {
        const data = await resp.json();
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          try {
            await chrome.storage.local.set({
              [REMOTE_RULES_KEY]: { fetchedAt: Date.now(), rules: data },
            });
          } catch (_) {}
          return { ok: true, rules: data, fromCache: false };
        }
      }
    } catch (_) {}
    if (cachedMeta && cachedMeta.rules) {
      return { ok: true, rules: cachedMeta.rules, fromCache: true };
    }
    return { ok: false, rules: null, fromCache: false };
  })().finally(() => {
    inflightRules = null;
  });
  return inflightRules;
}

async function getRemoteVersions() {
  let cachedMeta = null;
  try {
    const res = await chrome.storage.local.get(OUTFIT_VERSIONS_KEY);
    cachedMeta = res && res[OUTFIT_VERSIONS_KEY];
    if (cachedMeta && cachedMeta.versions && (Date.now() - (cachedMeta.fetchedAt || 0) < VERSIONS_TTL_MS)) {
      return cachedMeta.versions;
    }
  } catch (_) {}

  if (inflightVersions) return inflightVersions;
  inflightVersions = (async () => {
    try {
      const resp = await fetch(`${OUTFIT_CDN_BASE}/versions.json?t=${Date.now()}`, { cache: 'no-store' });
      if (resp.ok) {
        const data = await resp.json();
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          try {
            await chrome.storage.local.set({
              [OUTFIT_VERSIONS_KEY]: { fetchedAt: Date.now(), versions: data },
            });
          } catch (_) {}
          return data;
        }
      }
    } catch (_) {}
    return (cachedMeta && cachedMeta.versions) || {};
  })().finally(() => {
    inflightVersions = null;
  });
  return inflightVersions;
}

async function fetchOutfitFromCdn(lookId) {
  if (!/^[a-z0-9_-]{1,32}$/i.test(lookId)) {
    return { ok: false, error: 'invalid_look_id' };
  }
  if (inflightOutfits.has(lookId)) {
    return inflightOutfits.get(lookId);
  }
  const task = (async () => {
    const versions = await getRemoteVersions();
    const remoteVer = Number(versions[lookId]) || 1;
    const cacheKey = OUTFIT_CACHE_PREFIX + lookId;
    try {
      const cached = await chrome.storage.local.get(cacheKey);
      const entry = cached && cached[cacheKey];
      if (entry && entry.working_normal && (Number(entry._v) || 1) >= remoteVer) {
        return { ok: true, frames: entry, fromCache: true };
      }
    } catch (_) {}

    const frames = { _v: remoteVer };
    const results = await Promise.all(
      OUTFIT_FRAMES.map(async (name) => {
        const url = `${OUTFIT_CDN_BASE}/${lookId}/${name}.webp?v=${remoteVer}`;
        const resp = await fetch(url, { cache: remoteVer > 1 ? 'reload' : 'force-cache' });
        if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${name}`);
        const buf = await resp.arrayBuffer();
        frames[name] = 'data:image/webp;base64,' + arrayBufferToBase64(buf);
      })
    );
    if (results.length !== OUTFIT_FRAMES.length) {
      return { ok: false, error: 'incomplete' };
    }
    try {
      await chrome.storage.local.set({ [cacheKey]: frames });
    } catch (_) {}
    return { ok: true, frames, fromCache: false };
  })().finally(() => {
    inflightOutfits.delete(lookId);
  });
  inflightOutfits.set(lookId, task);
  return task;
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg) return;
  if (msg.type === 'openOptions') {
    chrome.runtime.openOptionsPage();
    return;
  }
  if (msg.type === 'fetchOutfit' && msg.lookId) {
    fetchOutfitFromCdn(String(msg.lookId))
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: String(err && err.message || err) }));
    return true; // 保持异步消息通道
  }
  if (msg.type === 'fetchRules') {
    getRemoteRules()
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: String(err && err.message || err) }));
    return true;
  }
});
