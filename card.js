// card.js: CCbuddy 赛博同桌 · 今日 / 本周工位卡（温暖手绘浅色风 1200x675 Canvas 生成器；20% 彩蛋概率触发摸鱼工位卡）
const CCBD_CARD = (() => {
  'use strict';

  const STORE_URL = 'https://chromewebstore.google.com/detail/bogepjknpileffdiipmdkopigfilpafp';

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

  async function render(opts) {
    const W = 1200;
    const H = 675;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const en = opts.lang === 'en';
    const isWeek = opts.period === 'week';
    const slacker = opts.slackerMode != null ? !!opts.slackerMode : Math.random() < 0.2;
    opts._slacker = slacker;

    // 1. 温暖手绘奶油浅色背景
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#FFFDF8');
    bgGrad.addColorStop(0.55, '#FFF7EA');
    bgGrad.addColorStop(1, '#FDEFD9');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 柔和装饰圆点光晕
    ctx.save();
    const glow1 = ctx.createRadialGradient(260, 320, 30, 260, 320, 270);
    glow1.addColorStop(0, 'rgba(255, 214, 158, 0.34)');
    glow1.addColorStop(1, 'rgba(255, 214, 158, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, 600, H);

    const glow2 = ctx.createRadialGradient(1040, 120, 20, 1040, 120, 240);
    glow2.addColorStop(0, 'rgba(255, 198, 172, 0.25)');
    glow2.addColorStop(1, 'rgba(255, 198, 172, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(720, 0, 480, 420);
    ctx.restore();

    // 外层手绘暖色细边框
    ctx.save();
    roundRect(ctx, 24, 24, W - 48, H - 48, 32);
    ctx.strokeStyle = 'rgba(218, 178, 134, 0.45)';
    ctx.lineWidth = 2.5;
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

    // 柔和底座圆盘（没开背景场景时也很好看）
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 198, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 196, 156, 0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    if (sceneImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 192, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalAlpha = 0.92;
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

    // 角色小名牌胶囊
    const badgeText = `🐾 ${opts.charName || 'CiCi'}`;
    ctx.save();
    ctx.font = '600 22px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    const bw = Math.max(120, ctx.measureText(badgeText).width + 44);
    roundRect(ctx, cx - bw / 2, 548, bw, 44, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(222, 182, 140, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#5C4332';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, cx, 571);
    ctx.restore();

    // 3. 右侧信息区
    const rx = 535;
    const rw = 605;

    // 顶部日期标签 + 标题
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const title = isWeek
      ? (en ? (slacker ? 'Weekly Slacking Card' : 'Weekly Desk Card') : (slacker ? '本周摸鱼工位卡' : '本周工位卡'))
      : (en ? (slacker ? 'Daily Slacking Card' : 'Daily Desk Card') : (slacker ? '今日摸鱼工位卡' : '今日工位卡'));
    ctx.font = '700 42px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = '#3D2B1F';
    ctx.fillText(title, rx, 66);

    // 日期胶囊
    const dateLabel = opts.dateRange || '';
    if (dateLabel) {
      ctx.font = '500 20px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
      const dw = ctx.measureText(dateLabel).width + 32;
      roundRect(ctx, rx + rw - dw, 74, dw, 36, 18);
      ctx.fillStyle = 'rgba(235, 198, 158, 0.32)';
      ctx.fill();
      ctx.fillStyle = '#7A5940';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dateLabel, rx + rw - dw / 2, 92);
    }
    ctx.restore();

    // 主数据大卡片：在线时长 + 累计陪伴天数
    ctx.save();
    roundRect(ctx, rx, 134, rw, 132, 24);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 196, 160, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const mins = Math.floor((opts.stats.seconds || 0) / 60);
    const durStr = typeof XPET !== 'undefined' ? XPET.fmtDur(mins) : `${mins}m`;
    const rankLabel = rankOf(mins, isWeek, en);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '500 20px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = '#8C6B53';
    const durLabel = isWeek
      ? (en ? (slacker ? 'Slacking Time (7d)' : 'Active Time (7d)') : (slacker ? '本周摸鱼时长' : '本周陪伴时长'))
      : (en ? (slacker ? 'Slacking Time Today' : 'Active Time Today') : (slacker ? '今日摸鱼时长' : '今日陪伴时长'));
    ctx.fillText(durLabel, rx + 30, 158);
    ctx.font = '700 48px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = '#D96B27';
    ctx.fillText(durStr, rx + 30, 192);

    // 摸鱼彩蛋触发时盖上摸鱼段位手绘印章
    if (slacker) {
      ctx.save();
      ctx.translate(rx + 286, 196);
      ctx.rotate(-0.11);
      ctx.font = '700 17px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
      const sw = Math.max(88, ctx.measureText(rankLabel).width + 24);
      roundRect(ctx, -sw / 2, -18, sw, 36, 8);
      ctx.fillStyle = 'rgba(217, 83, 56, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(217, 83, 56, 0.72)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#C8472E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rankLabel, 0, 1);
      ctx.restore();
    }

    // 右半边：累计陪伴天数
    ctx.beginPath();
    ctx.moveTo(rx + 360, 160);
    ctx.lineTo(rx + 360, 240);
    ctx.strokeStyle = 'rgba(222, 188, 154, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '500 20px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = '#8C6B53';
    ctx.fillText(en ? 'Days Together' : '累计陪伴', rx + 390, 158);
    ctx.font = '700 44px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = '#4A3525';
    ctx.fillText(en ? `${opts.xpDays || 1}d` : `${opts.xpDays || 1} 天`, rx + 390, 194);
    ctx.restore();

    // 4 格互动数据：发文 / 点赞 / 转发 / 收藏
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
      roundRect(ctx, x, cellY, cellW, cellH, 20);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(230, 196, 160, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 36px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
      ctx.fillStyle = val > 0 ? '#3D2B1F' : '#B8A494';
      ctx.fillText(String(val), x + cellW / 2, cellY + 46);

      ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
      ctx.fillStyle = '#8C6B53';
      ctx.fillText(label, x + cellW / 2, cellY + 86);
      ctx.restore();
    });

    // 伴宠嘴替语录气泡卡片
    const quote = opts.quote || (en ? 'Hanging out in the corner of your screen.' : '今天也在屏幕角落陪着。');
    ctx.save();
    roundRect(ctx, rx, 424, rw, 108, 22);
    ctx.fillStyle = 'rgba(255, 245, 230, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 184, 134, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '500 24px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = '#5B3F2B';
    const displayQuote = `“${quote.length > 26 ? quote.slice(0, 26) + '…' : quote}”`;
    ctx.fillText(displayQuote, rx + 28, 478);
    ctx.restore();

    // 底部极简品牌水印
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '600 20px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = '#8A6A52';
    ctx.fillText(en ? 'CCbuddy · Cyber DeskMate for Chrome' : 'CCbuddy 赛博同桌 · Chrome 扩展', rx, 582);

    ctx.textAlign = 'right';
    ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif';
    ctx.fillStyle = '#A88A74';
    ctx.fillText('#CCbuddy', rx + rw, 582);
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
    const posts = opts.stats.post || 0;
    const text = slacker
      ? (en
        ? (isWeek
          ? `My weekly slacking card with CCbuddy 🐟 ${durStr} (${rank}), ${posts} posts! #CCbuddy\n${STORE_URL}`
          : `Today's slacking card with CCbuddy 🐟 ${durStr} (${rank}), ${posts} posts! #CCbuddy\n${STORE_URL}`)
        : (isWeek
          ? `本周和赛博同桌偷偷摸了 ${durStr}（${rank}），发了 ${posts} 条帖 🐟 #CCbuddy\n${STORE_URL}`
          : `今天和赛博同桌偷偷摸了 ${durStr}（${rank}），发了 ${posts} 条帖 🐟 #CCbuddy\n${STORE_URL}`))
      : (en
        ? (isWeek
          ? `My weekly desk card with CCbuddy 🐾 ${durStr} together, ${posts} posts! #CCbuddy\n${STORE_URL}`
          : `Today's desk card with CCbuddy 🐾 ${durStr} together, ${posts} posts! #CCbuddy\n${STORE_URL}`)
        : (isWeek
          ? `本周和赛博同桌一起在线 ${durStr}，发了 ${posts} 条帖 🐾 #CCbuddy\n${STORE_URL}`
          : `今天和赛博同桌一起在线 ${durStr}，发了 ${posts} 条帖 🐾 #CCbuddy\n${STORE_URL}`));
    return 'https://x.com/intent/tweet?text=' + encodeURIComponent(text);
  }

  return { render, buildTweetUrl, STORE_URL };
})();
