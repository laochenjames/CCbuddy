// popup.js: CCbd 伴宠快捷开关弹窗面板
(async function () {
  'use strict';

  const tabStatusEl = document.getElementById('tab-status');
  const tabTextEl = document.getElementById('tab-text');
  const checkX = document.getElementById('pop-x');
  const checkBinance = document.getElementById('pop-binance');
  const checkOkx = document.getElementById('pop-okx');
  const checkWeibo = document.getElementById('pop-weibo');
  const checkZhihu = document.getElementById('pop-zhihu');
  const checkQuiet = document.getElementById('pop-quiet');
  const btnReload = document.getElementById('btn-reload');
  const btnOptions = document.getElementById('btn-options');
  const btnLang = document.getElementById('btn-lang');

  let currentTab = null;
  let settings = null;

  // 1. 获取当前正在浏览的标签页
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs && tabs.length > 0) {
      currentTab = tabs[0];
    }
  } catch (err) {
    console.warn('[CCbd Popup] 获取当前标签页失败:', err);
  }

  // 2. 加载伴宠配置
  try {
    settings = await XPET.loadSettings();
  } catch (err) {
    settings = XPET.defaultSettings();
  }

  function applyPopupLang() {
    CCBD_I18N.setLang(settings.lang);
    CCBD_I18N.applyDom(document);
    document.title = CCBD_I18N.t('popup.title');
    if (btnLang) btnLang.textContent = CCBD_I18N.isEn() ? '中文' : 'EN';
    renderTabStatus();
    renderTodayStats();
  }

  if (btnLang) {
    btnLang.addEventListener('click', async () => {
      settings.lang = CCBD_I18N.isEn() ? 'zh' : 'en';
      await XPET.saveSettings(settings);
      applyPopupLang();
    });
  }

  const sites = settings.sites || { x: true, binance: true, okx: true };
  checkX.checked = sites.x !== false;
  checkBinance.checked = sites.binance !== false;
  checkOkx.checked = sites.okx !== false;
  if (checkWeibo) checkWeibo.checked = sites.weibo !== false;
  if (checkZhihu) checkZhihu.checked = sites.zhihu !== false;
  if (checkQuiet) checkQuiet.checked = !!(settings.quietUntil && Date.now() < settings.quietUntil);

  // 3. 渲染当前标签页状态
  function renderTabStatus() {
    if (!currentTab || !currentTab.url) {
      tabStatusEl.className = 'status-card inactive';
      tabTextEl.textContent = CCBD_I18N.t('popup.noActiveTab');
      return;
    }
    const url = currentTab.url.toLowerCase();
    let host = '';
    try { host = new URL(url).hostname; } catch (e) {}
    const sk = XPET.siteKeyOf(host);
    const siteMeta = sk !== 'other' ? XPET.siteByKey(sk) : null;
    const siteKey = siteMeta ? siteMeta.key : null;
    const siteName = siteMeta ? `${siteMeta.icon} ${XPET.siteDisplayName(siteMeta)}` : '';

    if (siteKey) {
      const isEnabled = settings.sites && settings.sites[siteKey] !== false;
      if (isEnabled) {
        tabStatusEl.className = 'status-card active';
        tabTextEl.innerHTML = CCBD_I18N.t('popup.tabActiveHtml', { site: siteName });
      } else {
        tabStatusEl.className = 'status-card inactive';
        tabTextEl.innerHTML = CCBD_I18N.t('popup.tabInactiveHtml', { site: siteName });
      }
    } else {
      tabStatusEl.className = 'status-card inactive';
      tabTextEl.textContent = CCBD_I18N.t('popup.tabOther', { sites: XPET.SITES.map((s) => XPET.siteDisplayName(s)).join('/') });
    }
  }

  renderTabStatus();

  // 4. 开关切换保存
  async function updateSiteSetting(key, checked) {
    if (!settings.sites) {
      settings.sites = { x: true, binance: true, okx: true };
    }
    settings.sites[key] = checked;
    await XPET.saveSettings(settings);
    renderTabStatus();
  }

  checkX.addEventListener('change', () => updateSiteSetting('x', checkX.checked));
  checkBinance.addEventListener('change', () => updateSiteSetting('binance', checkBinance.checked));
  checkOkx.addEventListener('change', () => updateSiteSetting('okx', checkOkx.checked));
  if (checkWeibo) checkWeibo.addEventListener('change', () => updateSiteSetting('weibo', checkWeibo.checked));
  if (checkZhihu) checkZhihu.addEventListener('change', () => updateSiteSetting('zhihu', checkZhihu.checked));
  if (checkQuiet) {
    checkQuiet.addEventListener('change', async () => {
      if (checkQuiet.checked) {
        const end = new Date();
        end.setHours(24, 0, 0, 0);
        settings.quietUntil = end.getTime();
      } else {
        settings.quietUntil = 0;
      }
      await XPET.saveSettings(settings);
    });
  }

  // 5. 立即刷新当前标签页
  btnReload.addEventListener('click', () => {
    if (currentTab && currentTab.id) {
      try {
        chrome.tabs.reload(currentTab.id);
        const originalText = btnReload.textContent;
        btnReload.textContent = CCBD_I18N.t('popup.reloaded');
        btnReload.style.backgroundColor = '#00ba7c';
        setTimeout(() => {
          btnReload.textContent = originalText;
          btnReload.style.backgroundColor = '';
        }, 1200);
      } catch (e) {
        console.error('刷新标签页失败:', e);
      }
    }
  });

  // 6. 打开完整设置页
  btnOptions.addEventListener('click', () => {
    if (chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open(chrome.runtime.getURL('options.html'));
    }
    window.close();
  });

  // 7. 渲染今日统计数据（双层统计：总数 + 分站明细）
  async function renderTodayStats() {
    const totalEl = document.getElementById('pop-today-total');
    const sitesEl = document.getElementById('pop-today-sites');
    if (!totalEl || !sitesEl) return;

    try {
      const res = await chrome.storage.local.get(XPET.HIST_KEY);
      const h = res[XPET.HIST_KEY] || {};
      const d = new Date();
      const p = (n) => String(n).padStart(2, '0');
      const todayK = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
      const todayData = h[todayK] || {};

      const totalMins = Math.floor((todayData.seconds || 0) / 60);
      totalEl.textContent = XPET.fmtDur(totalMins);
      const actsEl = document.getElementById('pop-today-acts');
      if (actsEl) {
        const L = [
          [CCBD_I18N.t('popup.act.post'), 'post'],
          [CCBD_I18N.t('popup.act.like'), 'like'],
          [CCBD_I18N.t('popup.act.bookmark'), 'bookmark'],
          [CCBD_I18N.t('popup.act.repost'), 'repost'],
          [CCBD_I18N.t('popup.act.follow'), 'follow'],
        ];
        actsEl.textContent = L.map(([t, f]) => `${t} ${todayData[f] || 0}`).join(CCBD_I18N.isEn() ? ' · ' : '　');
      }

      const bs = todayData.bySite || {};
      const siteConfig = XPET.SITES.map((s) => ({ key: s.key, name: s.icon, fullName: XPET.siteDisplayName(s) }));

      sitesEl.innerHTML = '';
      siteConfig.forEach(({ key, name, fullName }) => {
        const item = bs[key] || {};
        const mins = Math.floor((item.seconds || 0) / 60);
        const chip = document.createElement('span');
        chip.className = `site-chip chip-${key}` + (mins > 0 ? ' has-time' : '');
        chip.textContent = `${name} ${mins}${CCBD_I18N.t('popup.unit.min')}`;
        const details = [];
        if (item.post) details.push(`${CCBD_I18N.t('popup.short.post')} ${item.post}`);
        if (item.like) details.push(`${CCBD_I18N.t('popup.short.like')} ${item.like}`);
        if (item.bookmark) details.push(`${CCBD_I18N.t('popup.short.bookmark')} ${item.bookmark}`);
        if (item.repost) details.push(`${CCBD_I18N.t('popup.short.repost')} ${item.repost}`);
        if (item.follow) details.push(`${CCBD_I18N.t('popup.short.follow')} ${item.follow}`);
        chip.title = `${fullName}: ${XPET.fmtDur(mins)}` + (details.length ? ` (${details.join(' · ')})` : '');
        sitesEl.appendChild(chip);
      });
    } catch (e) {
      console.warn('获取今日统计失败', e);
    }
  }

  applyPopupLang();
  try { const v = document.getElementById('pop-ver'); if (v) v.textContent = 'v' + chrome.runtime.getManifest().version; } catch (_) {}
})();
