// card.js: CCbuddy 赛博工位卡 · 今日 / 本周工位卡（支持 4 套视觉主题：极简黑白 / 动漫风 / 暗夜工位 / 温润纸感；1200x675 Canvas 生成器）
const CCBD_CARD = (() => {
  'use strict';

  const STORE_URL = 'https://chromewebstore.google.com/detail/bogepjknpileffdiipmdkopigfilpafp';

  const CARD_PALETTES = {
    mono: {
      id: 'mono',
      bgStops: ['#FFFFFF', '#FAFAFA', '#F4F4F4'],
      glow1: null,
      glow2: null,
      halftone: false,
      frameStroke: '#111111',
      frameWidth: 2,
      frameRadius: 14,
      cardRadius: 10,
      shadowOffset: 0,
      shadowColor: 'transparent',
      circleFill: '#F5F5F5',
      circleStroke: '#111111',
      circleWidth: 2,
      badgeFill: '#111111',
      badgeStroke: '#111111',
      badgeText: '#FFFFFF',
      titleColor: '#0A0A0A',
      dateBg: '#F0F0F0',
      dateStroke: '#D4D4D4',
      dateText: '#404040',
      mainCardFill: '#FFFFFF',
      mainCardStroke: '#111111',
      mainCardWidth: 2,
      labelColor: '#666666',
      accentText: '#0A0A0A',
      strongText: '#0A0A0A',
      mutedZero: '#BDBDBD',
      divider: '#E5E5E5',
      metricFill: '#FAFAFA',
      metricStroke: '#E0E0E0',
      quoteFill: '#F5F5F5',
      quoteStroke: '#D4D4D4',
      quoteText: '#1A1A1A',
      footerText: '#555555',
      footerTag: '#888888',
      stampFill: 'rgba(10, 10, 10, 0.06)',
      stampStroke: '#0A0A0A',
      stampText: '#0A0A0A',
    },
    anime: {
      id: 'anime',
      bgStops: ['#FFFDF7', '#FFF6EC', '#FFEDF4'],
      glow1: 'rgba(255, 209, 102, 0.34)',
      glow2: 'rgba(44, 182, 246, 0.22)',
      halftone: true,
      halftoneColor: 'rgba(30, 24, 46, 0.07)',
      frameStroke: '#1E182E',
      frameWidth: 4,
      frameRadius: 28,
      cardRadius: 20,
      shadowOffset: 6,
      shadowColor: '#1E182E',
      circleFill: '#FFFFFF',
      circleStroke: '#1E182E',
      circleWidth: 4,
      badgeFill: '#FFD166',
      badgeStroke: '#1E182E',
      badgeText: '#1E182E',
      titleColor: '#1E182E',
      dateBg: '#2CB6F6',
      dateStroke: '#1E182E',
      dateText: '#FFFFFF',
      mainCardFill: '#FFFFFF',
      mainCardStroke: '#1E182E',
      mainCardWidth: 3,
      labelColor: '#5B5170',
      accentText: '#FF477E',
      strongText: '#1E182E',
      mutedZero: '#B6AEC4',
      divider: '#1E182E',
      metricFill: '#FFFDF9',
      metricStroke: '#1E182E',
      quoteFill: '#FFF0F5',
      quoteStroke: '#1E182E',
      quoteText: '#1E182E',
      footerText: '#5B5170',
      footerTag: '#FF477E',
      stampFill: '#FFD166',
      stampStroke: '#1E182E',
      stampText: '#1E182E',
    },
    obsidian: {
      id: 'obsidian',
      bgStops: ['#0B0F16', '#101723', '#0D131D'],
      glow1: 'rgba(52, 211, 153, 0.16)',
      glow2: 'rgba(56, 189, 248, 0.12)',
      halftone: false,
      frameStroke: '#253247',
      frameWidth: 2,
      frameRadius: 26,
      cardRadius: 18,
      shadowOffset: 0,
      shadowColor: 'transparent',
      circleFill: '#151E2C',
      circleStroke: '#34D399',
      circleWidth: 2.5,
      badgeFill: '#152A24',
      badgeStroke: '#34D399',
      badgeText: '#34D399',
      titleColor: '#EEF2F7',
      dateBg: '#162030',
      dateStroke: '#2A3950',
      dateText: '#94A3B8',
      mainCardFill: '#131B28',
      mainCardStroke: '#263449',
      mainCardWidth: 1.5,
      labelColor: '#94A3B8',
      accentText: '#34D399',
      strongText: '#EEF2F7',
      mutedZero: '#475569',
      divider: '#243144',
      metricFill: '#131B28',
      metricStroke: '#233043',
      quoteFill: '#111F24',
      quoteStroke: '#21473C',
      quoteText: '#D8F3E6',
      footerText: '#94A3B8',
      footerTag: '#34D399',
      stampFill: 'rgba(52, 211, 153, 0.14)',
      stampStroke: '#34D399',
      stampText: '#34D399',
    },
    paper: {
      id: 'paper',
      bgStops: ['#FBF8F1', '#F4F1EA', '#ECE7DC'],
      glow1: 'rgba(218, 198, 165, 0.28)',
      glow2: 'rgba(134, 178, 152, 0.16)',
      halftone: false,
      frameStroke: 'rgba(47, 111, 78, 0.35)',
      frameWidth: 2,
      frameRadius: 26,
      cardRadius: 18,
      shadowOffset: 0,
      shadowColor: 'transparent',
      circleFill: 'rgba(255, 253, 248, 0.86)',
      circleStroke: 'rgba(181, 168, 146, 0.65)',
      circleWidth: 2.5,
      badgeFill: '#FCFBF7',
      badgeStroke: '#D5CBB8',
      badgeText: '#2F6F4E',
      titleColor: '#1E241E',
      dateBg: 'rgba(47, 111, 78, 0.10)',
      dateStroke: 'rgba(47, 111, 78, 0.25)',
      dateText: '#2F6F4E',
      mainCardFill: '#FCFBF7',
      mainCardStroke: '#DDD5C7',
      mainCardWidth: 1.5,
      labelColor: '#666E64',
      accentText: '#2F6F4E',
      strongText: '#1E241E',
      mutedZero: '#B2B5AB',
      divider: '#E2DACB',
      metricFill: '#FCFBF7',
      metricStroke: '#E2DACB',
      quoteFill: '#F2EEE4',
      quoteStroke: '#D8CEBC',
      quoteText: '#334036',
      footerText: '#666E64',
      footerTag: '#2F6F4E',
      stampFill: 'rgba(196, 87, 56, 0.08)',
      stampStroke: 'rgba(196, 87, 56, 0.72)',
      stampText: '#B84428',
    },
  };

  function getPalette(themeId) {
    if (themeId && Object.prototype.hasOwnProperty.call(CARD_PALETTES, themeId)) {
      return CARD_PALETTES[themeId];
    }
    return CARD_PALETTES.paper;
  }

  function rankOf(mins, isWeek, en) {
    const m = isWeek ? mins / 5 : mins;
    if (m < 15) return en ? 'Quick Break' : '浅摸一下';
    if (m < 60) return en ? 'Desk Surfer' : '带薪冲浪';
    if (m < 180) return en ? 'Pro Slacker' : '资深摸鱼人';
    return en ? 'Desk Legend' : '工位钉子户';
  }

  function loadImg(url) {
    return new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStyledBox(ctx, pal, x, y, w, h, r, fill, stroke, lineWidth) {
    if (pal.shadowOffset > 0) {
      ctx.save();
      roundRect(ctx, x + pal.shadowOffset, y + pal.shadowOffset, w, h, r);
      ctx.fillStyle = pal.shadowColor;
      ctx.fill();
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || pal.mainCardWidth;
      ctx.stroke();
    }
  }

  async function render(opts) {
    const W = 1200;
    const H = 675;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const en = opts.lang === 'en';
    const isWeek = opts.period === 'week';
    const slacker = !!opts.slackerMode;
    opts._slacker = slacker;
    const pal = getPalette(opts.theme);

    // 1. 背景
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, pal.bgStops[0]);
    bgGrad.addColorStop(0.55, pal.bgStops[1]);
    bgGrad.addColorStop(1, pal.bgStops[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 柔和装饰光晕（极简黑白不画光晕）
    if (pal.glow1 || pal.glow2) {
      ctx.save();
      if (pal.glow1) {
        const glow1 = ctx.createRadialGradient(260, 320, 30, 260, 320, 270);
        glow1.addColorStop(0, pal.glow1);
        glow1.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow1;
        ctx.fillRect(0, 0, 600, H);
      }
      if (pal.glow2) {
        const glow2 = ctx.createRadialGradient(1040, 120, 20, 1040, 120, 240);
        glow2.addColorStop(0, pal.glow2);
        glow2.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow2;
        ctx.fillRect(720, 0, 480, 420);
      }
      ctx.restore();
    }

    // 动漫风网点纹理
    if (pal.halftone) {
      ctx.save();
      ctx.fillStyle = pal.halftoneColor;
      for (let gx = 42; gx < W - 36; gx += 22) {
        for (let gy = 42; gy < H - 36; gy += 22) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 外层边框
    ctx.save();
    roundRect(ctx, 24, 24, W - 48, H - 48, pal.frameRadius);
    ctx.strokeStyle = pal.frameStroke;
    ctx.lineWidth = pal.frameWidth;
    ctx.stroke();
    ctx.restore();

    // 2. 左侧：背景场景 + 伴宠立绘
    const [sceneImg, petImg, petEyeImg] = await Promise.all([
      loadImg(opts.sceneImgUrl),
      loadImg(opts.petImgUrl),
      loadImg(opts.petEyeImgUrl),
    ]);

    const cx = 275;
    const cy = 330;

    ctx.save();
    if (pal.shadowOffset > 0) {
      ctx.beginPath();
      ctx.arc(cx + 6, cy + 6, 198, 0, Math.PI * 2);
      ctx.fillStyle = pal.shadowColor;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 198, 0, Math.PI * 2);
    ctx.fillStyle = pal.circleFill;
    ctx.fill();
    ctx.strokeStyle = pal.circleStroke;
    ctx.lineWidth = pal.circleWidth;
    ctx.stroke();
    ctx.restore();

    if (sceneImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 192, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalAlpha = pal.id === 'mono' ? 0.85 : 0.92;
      if (pal.id === 'mono') ctx.filter = 'grayscale(100%) contrast(1.06)';
      ctx.drawImage(sceneImg, cx - 205, cy - 217, 410, 410);
      ctx.restore();
    }

    if (petImg) {
      const petSize = 370;
      const petX = cx - petSize / 2;
      const petY = cy - petSize / 2 + 24;
      ctx.drawImage(petImg, petX, petY, petSize, petSize);
      if (petEyeImg && opts.petEyeRect) {
        const r = opts.petEyeRect;
        ctx.drawImage(petEyeImg, petX + r.x * petSize, petY + r.y * petSize, r.w * petSize, r.h * petSize);
      }
    }

    // 角色名牌
    const badgeText = opts.charName || 'CiCi';
    ctx.save();
    ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    const bw = Math.max(120, ctx.measureText(badgeText).width + 48);
    drawStyledBox(ctx, pal, cx - bw / 2, 548, bw, 44, pal.id === 'mono' ? 6 : 22, pal.badgeFill, pal.badgeStroke, pal.id === 'anime' ? 3 : 1.5);
    ctx.fillStyle = pal.badgeText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, cx, 571);
    ctx.restore();

    // 3. 右侧信息区
    const rx = 535;
    const rw = 605;

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const title = isWeek
      ? (en ? (slacker ? 'Weekly Slacking Receipt' : 'Weekly Work Report') : (slacker ? '本周摸鱼日结单' : '本周严肃搬砖战报'))
      : (en ? (slacker ? 'Daily Slacking Receipt' : 'Daily Work Report') : (slacker ? '今日摸鱼日结单' : '今日严肃搬砖战报'));
    ctx.font = '700 42px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = pal.titleColor;
    ctx.fillText(title, rx, 66);

    const dateLabel = opts.dateRange || '';
    if (dateLabel) {
      ctx.font = '600 19px "JetBrains Mono", "PingFang SC", -apple-system, sans-serif';
      const dw = ctx.measureText(dateLabel).width + 32;
      drawStyledBox(ctx, pal, rx + rw - dw, 74, dw, 36, pal.id === 'mono' ? 6 : 18, pal.dateBg, pal.dateStroke, pal.id === 'anime' ? 2.5 : 1.5);
      ctx.fillStyle = pal.dateText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dateLabel, rx + rw - dw / 2, 92);
    }
    ctx.restore();

    // 主数据大卡片：在线时长 + 累计陪伴天数
    ctx.save();
    drawStyledBox(ctx, pal, rx, 134, rw, 132, pal.cardRadius, pal.mainCardFill, pal.mainCardStroke, pal.mainCardWidth);

    const mins = Math.floor((opts.stats.seconds || 0) / 60);
    const durStr = typeof XPET !== 'undefined' ? XPET.fmtDur(mins) : `${mins}m`;
    const rankLabel = rankOf(mins, isWeek, en);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '600 20px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = pal.labelColor;
    const durLabel = isWeek
      ? (en ? (slacker ? 'Slacking Time (7d)' : 'Active Time (7d)') : (slacker ? '本周摸鱼时长' : '本周陪伴时长'))
      : (en ? (slacker ? 'Slacking Time Today' : 'Active Time Today') : (slacker ? '今日摸鱼时长' : '今日陪伴时长'));
    ctx.fillText(durLabel, rx + 30, 158);
    ctx.font = '700 48px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = pal.accentText;
    ctx.fillText(durStr, rx + 30, 192);

    if (slacker) {
      ctx.save();
      ctx.translate(rx + 286, 196);
      ctx.rotate(-0.11);
      ctx.font = '700 17px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
      const sw = Math.max(88, ctx.measureText(rankLabel).width + 24);
      roundRect(ctx, -sw / 2, -18, sw, 36, 8);
      ctx.fillStyle = pal.stampFill;
      ctx.fill();
      ctx.strokeStyle = pal.stampStroke;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = pal.stampText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rankLabel, 0, 1);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.moveTo(rx + 360, 160);
    ctx.lineTo(rx + 360, 240);
    ctx.strokeStyle = pal.divider;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '600 20px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = pal.labelColor;
    ctx.fillText(en ? 'Days Together' : '累计陪伴', rx + 390, 158);
    ctx.font = '700 44px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = pal.strongText;
    ctx.fillText(en ? `${opts.xpDays || 1}d` : `${opts.xpDays || 1} 天`, rx + 390, 194);
    ctx.restore();

    // 4 格互动数据
    const metrics = en
      ? [
          ['Posts', opts.stats.post || 0],
          ['Likes', opts.stats.like || 0],
          ['Reposts', opts.stats.repost || 0],
          ['Saved', opts.stats.bookmark || 0],
        ]
      : [
          ['发文', opts.stats.post || 0],
          ['点赞', opts.stats.like || 0],
          ['转发', opts.stats.repost || 0],
          ['收藏', opts.stats.bookmark || 0],
        ];
    const gap = 16;
    const cellW = (rw - gap * 3) / 4;
    const cellY = 286;
    const cellH = 114;

    metrics.forEach(([label, val], idx) => {
      const x = rx + idx * (cellW + gap);
      ctx.save();
      drawStyledBox(ctx, pal, x, cellY, cellW, cellH, Math.max(8, pal.cardRadius - 4), pal.metricFill, pal.metricStroke, pal.id === 'anime' ? 3 : 1.5);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 36px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
      ctx.fillStyle = val > 0 ? pal.strongText : pal.mutedZero;
      ctx.fillText(String(val), x + cellW / 2, cellY + 46);

      ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
      ctx.fillStyle = pal.labelColor;
      ctx.fillText(label, x + cellW / 2, cellY + 86);
      ctx.restore();
    });

    // 语录 / 摸鱼日结对比卡片
    let quote = opts.quote || (en ? 'Hanging out in the corner of your screen.' : '今天也在屏幕角落陪着。');
    if (slacker) {
      const grp = (typeof XPET !== 'undefined' && XPET.summarizeSiteGroups && opts.stats && opts.stats.bySite)
        ? XPET.summarizeSiteGroups(opts.stats.bySite)
        : null;
      const prodMins = grp ? Math.round(((grp.code || 0) + (grp.ai || 0)) / 60) : 0;
      const chillMins = grp ? Math.round(((grp.social || 0) + (grp.fun || 0)) / 60) : 0;
      if (prodMins > 0 || chillMins > 0) {
        const fmt = (m) => (typeof XPET !== 'undefined' ? XPET.fmtDur(m) : `${m}m`);
        quote = en
          ? `Output ${fmt(prodMins)} / Scrolling & chill ${fmt(chillMins)}`
          : `有效输出 ${fmt(prodMins)} / 高强度刷推吃瓜 ${fmt(chillMins)}`;
      } else {
        quote = en
          ? 'Certified desk slacker. Emotionally stable.'
          : '今日赛博牛马日结完成，主打一个情绪稳定。';
      }
    }
    ctx.save();
    drawStyledBox(ctx, pal, rx, 424, rw, 108, pal.cardRadius, pal.quoteFill, pal.quoteStroke, pal.id === 'anime' ? 3 : 1.5);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '600 22px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = pal.quoteText;
    const maxLen = slacker ? 34 : 26;
    const displayQuote = slacker ? quote : `“${quote.length > maxLen ? quote.slice(0, maxLen) + '…' : quote}”`;
    ctx.fillText(displayQuote, rx + 28, 478);
    ctx.restore();

    // 底部品牌水印（含防作弊标识与官方域名）
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '600 20px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = pal.footerText;
    ctx.fillText(en ? 'CCbuddy · Proof of Work' : 'CCbuddy · 赛博工位卡', rx, 582);

    ctx.textAlign = 'right';
    ctx.font = '700 17px "JetBrains Mono", "SFMono-Regular", Consolas, monospace';
    ctx.fillStyle = pal.footerTag;
    ctx.fillText('✓ Verified by CCbd · buddy.mycici.top', rx + rw, 582);
    ctx.restore();

    return canvas;
  }

  function buildTweetUrl(opts) {
    const en = opts.lang === 'en';
    const isWeek = opts.period === 'week';
    const slacker = !!opts._slacker;
    const mins = Math.floor((opts.stats.seconds || 0) / 60);
    const durStr = typeof XPET !== 'undefined' ? XPET.fmtDur(mins) : `${mins}m`;
    const rank = rankOf(mins, isWeek, en);
    const posts = (opts.stats.post || 0) + (opts.stats.reply || 0);
    const text = slacker
      ? (en
        ? (isWeek
          ? `My weekly slacking card with CCbuddy 🐟 ${durStr} (${rank}), ${posts} posts! #CCbuddy\n${STORE_URL}`
          : `Today's slacking card with CCbuddy 🐟 ${durStr} (${rank}), ${posts} posts! #CCbuddy\n${STORE_URL}`)
        : (isWeek
          ? `本周摸鱼日结单：工位在线 ${durStr}（${rank}），发了 ${posts} 条帖 🐟 #CCbuddy\n${STORE_URL}`
          : `今日摸鱼日结单：工位在线 ${durStr}（${rank}），发了 ${posts} 条帖 🐟 #CCbuddy\n${STORE_URL}`))
      : (en
        ? (isWeek
          ? `My weekly work report with CCbuddy 🐾 ${durStr} active, ${posts} posts! #CCbuddy\n${STORE_URL}`
          : `Today's work report with CCbuddy 🐾 ${durStr} active, ${posts} posts! #CCbuddy\n${STORE_URL}`)
        : (isWeek
          ? `本周严肃搬砖战报：在线 ${durStr}，发了 ${posts} 条帖 🐾 #CCbuddy\n${STORE_URL}`
          : `今日严肃搬砖战报：在线 ${durStr}，发了 ${posts} 条帖 🐾 #CCbuddy\n${STORE_URL}`));
    return 'https://x.com/intent/tweet?text=' + encodeURIComponent(text);
  }

  return { render, buildTweetUrl, getPalette, CARD_PALETTES, STORE_URL };
})();

if (typeof module === 'object' && module.exports) {
  module.exports = CCBD_CARD;
}
