// background.js: 打开设置页 + 云端时装按需下载与本地缓存（绕开目标页面 CSP/CORS）
const OUTFIT_CDN_BASE = 'https://cdn.jsdelivr.net/gh/laochenjames/CCbuddy@main/sprites';
const OUTFIT_CACHE_PREFIX = 'xpetOutfitCache:';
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

async function fetchOutfitFromCdn(lookId) {
  if (!/^[a-z0-9_-]{1,32}$/i.test(lookId)) {
    return { ok: false, error: 'invalid_look_id' };
  }
  const cacheKey = OUTFIT_CACHE_PREFIX + lookId;
  try {
    const cached = await chrome.storage.local.get(cacheKey);
    if (cached && cached[cacheKey] && cached[cacheKey].working_normal) {
      return { ok: true, frames: cached[cacheKey], fromCache: true };
    }
  } catch (_) {}

  const frames = {};
  const results = await Promise.all(
    OUTFIT_FRAMES.map(async (name) => {
      const url = `${OUTFIT_CDN_BASE}/${lookId}/${name}.webp`;
      const resp = await fetch(url, { cache: 'force-cache' });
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
});
