/**
 * CCbuddy Audio Catalog & Gentle Web Audio Engine
 * - 10 original copyright-free Lo-Fi tracks (bundled under audio/lofi/*.mp3)
 * - 10 cozy ambient soundscapes (single-select CD disc mode, zero harsh noise)
 * - Pure state helpers exported for Node unit tests + browser runtime
 */
(function (root) {
  "use strict";

  const PANEL_TABS = [
    { id: "focus", label: "专注与声音" },
    { id: "dress", label: "场景与换装" },
    { id: "ai", label: "AI 定制" },
  ];

  const LOFI_TRACKS = [
    { id: "midnight_tea", title: "深夜茶香", sub: "72 BPM · 电钢", file: "audio/lofi/midnight_tea.mp3", colors: ["#1e293b", "#334155", "#f59e0b"] },
    { id: "rainy_window", title: "雨落窗台", sub: "68 BPM · 柔琴", file: "audio/lofi/rainy_window.mp3", colors: ["#1e3a5f", "#2b5278", "#7dd3fc"] },
    { id: "sunday_coffee", title: "周日手冲", sub: "78 BPM · 爵士", file: "audio/lofi/sunday_coffee.mp3", colors: ["#451a03", "#78350f", "#fbbf24"] },
    { id: "tokyo_dusk", title: "黄昏电车", sub: "74 BPM · 晚霞", file: "audio/lofi/tokyo_dusk.mp3", colors: ["#4c1d4b", "#7e2256", "#fb7185"] },
    { id: "paper_notes", title: "纸页微风", sub: "70 BPM · 轻拨", file: "audio/lofi/paper_notes.mp3", colors: ["#3f3f36", "#57534e", "#e7e5e4"] },
    { id: "sakura_breeze", title: "樱吹雪", sub: "76 BPM · 清甜", file: "audio/lofi/sakura_breeze.mp3", colors: ["#50203a", "#832b54", "#fbcfe8"] },
    { id: "study_lamp", title: "台灯微光", sub: "66 BPM · 暖夜", file: "audio/lofi/study_lamp.mp3", colors: ["#27272a", "#3f3f46", "#fde047"] },
    { id: "cloud_drift", title: "云端漫步", sub: "72 BPM · 氛围", file: "audio/lofi/cloud_drift.mp3", colors: ["#1e3a4c", "#2c5364", "#a5f3fc"] },
    { id: "autumn_walk", title: "秋日散步", sub: "80 BPM · 律动", file: "audio/lofi/autumn_walk.mp3", colors: ["#4a2511", "#7c3f1c", "#fdba74"] },
    { id: "starry_desk", title: "星空工位", sub: "64 BPM · 助眠", file: "audio/lofi/starry_desk.mp3", colors: ["#172554", "#1e3a8a", "#c4b5fd"] },
  ];

  const AMBIENT_SOUNDS = [
    { id: "rain", title: "窗外细雨", sub: "轻柔雨滴", colors: ["#1e3a5f", "#335c81", "#93c5fd"] },
    { id: "warm", title: "柔和暖风", sub: "微风不吵", colors: ["#5c3a21", "#8a5a36", "#fcd34d"] },
    { id: "cafe", title: "咖啡馆", sub: "低语氛围", colors: ["#3e2723", "#5d4037", "#d7ccc8"] },
    { id: "ocean", title: "海浪潮汐", sub: "缓浪拍岸", colors: ["#0c4a6e", "#0369a1", "#7dd3fc"] },
    { id: "campfire", title: "壁炉篝火", sub: "木柴噼啪", colors: ["#7c2d12", "#b45309", "#fdba74"] },
    { id: "forest", title: "清晨森林", sub: "林风鸟鸣", colors: ["#14532d", "#166534", "#86efac"] },
    { id: "crickets", title: "夏夜虫鸣", sub: "晚风轻吟", colors: ["#1e1b4b", "#312e81", "#a5b4fc"] },
    { id: "library", title: "安静书房", sub: "静谧翻页", colors: ["#44403c", "#57534e", "#e7e5e4"] },
    { id: "train", title: "夜行铁轨", sub: "远方车声", colors: ["#1f2937", "#374151", "#9ca3af"] },
    { id: "keyboard", title: "轻柔键盘", sub: "伴写节拍", colors: ["#27272a", "#3f3f46", "#d4d4d8"] },
  ];

  function toggleSingleTrack(currentId, clickedId) {
    if (!clickedId) return null;
    return currentId === clickedId ? null : clickedId;
  }

  function clampVolume(val, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return Number.isFinite(fallback) ? fallback : 50;
    return Math.max(0, Math.min(100, Math.round(n)));
  }

  function resolvePanelTab(tabId) {
    const valid = PANEL_TABS.some((t) => t.id === tabId);
    return valid ? tabId : PANEL_TABS[0].id;
  }

  function getTrackById(list, id) {
    if (!Array.isArray(list) || !id) return null;
    return list.find((item) => item.id === id) || null;
  }

  // ── Gentle Procedural Audio Helpers (Browser Runtime Only) ──
  function makeNoiseBuffer(ctx, color, seconds) {
    const len = Math.floor(ctx.sampleRate * (seconds || 4));
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      if (color === "brown") {
        let last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          last = (last + 0.015 * w) / 1.015;
          data[i] = last * 2.2;
        }
      } else if (color === "pink") {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045;
          b6 = w * 0.115926;
        }
      } else {
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.22;
        }
      }
      // Smooth loop seam crossfade (120ms)
      const fade = Math.min(Math.floor(ctx.sampleRate * 0.12), Math.floor(len / 8));
      for (let i = 0; i < fade; i++) {
        const t = i / fade;
        data[i] = data[i] * t + data[len - fade + i] * (1 - t);
      }
    }
    return buf;
  }

  function createAudioController(opts) {
    const resolveUrl = (opts && opts.assetUrl) || ((p) => p);
    let audioCtx = null;
    let currentMusicId = null;
    let currentAmbientId = null;
    let musicVolume = clampVolume(opts && opts.musicVolume, 55);
    let ambientVolume = clampVolume(opts && opts.ambientVolume, 45);
    let activeMusicHandle = null;
    let activeAmbientHandle = null;

    function ensureCtx() {
      const Ctx = root.AudioContext || root.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function stopHandle(handle) {
      if (!handle) return;
      try { handle.stop(); } catch (_) {}
    }

    function startFallbackLofiSynth(vol) {
      const ctx = ensureCtx();
      if (!ctx) return null;
      const master = ctx.createGain();
      master.gain.value = (vol / 100) * 0.22;
      master.connect(ctx.destination);

      const chords = [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 392.0],
      ];
      let step = 0;
      const activeOscs = new Set();

      function playChord() {
        const now = ctx.currentTime;
        const notes = chords[step % chords.length];
        step++;
        notes.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const lp = ctx.createBiquadFilter();
          osc.type = "triangle";
          osc.frequency.value = f;
          lp.type = "lowpass";
          lp.frequency.value = 950;
          g.gain.setValueAtTime(0.0001, now + idx * 0.03);
          g.gain.linearRampToValueAtTime(0.12, now + idx * 0.03 + 0.12);
          g.gain.exponentialRampToValueAtTime(0.0008, now + 3.0);
          osc.connect(lp);
          lp.connect(g);
          g.connect(master);
          osc.start(now + idx * 0.03);
          osc.stop(now + 3.1);
          activeOscs.add(osc);
          osc.onended = () => activeOscs.delete(osc);
        });
      }

      playChord();
      const timer = setInterval(playChord, 3200);
      return {
        setVol(v) {
          master.gain.setTargetAtTime((v / 100) * 0.22, ctx.currentTime, 0.06);
        },
        stop() {
          clearInterval(timer);
          activeOscs.forEach((o) => { try { o.stop(); } catch (_) {} });
          activeOscs.clear();
          try { master.disconnect(); } catch (_) {}
        },
      };
    }

    function startAmbientSynth(id, vol) {
      const ctx = ensureCtx();
      if (!ctx) return null;
      const master = ctx.createGain();
      const baseScale = id === "warm" ? 0.22 : 0.34;
      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.linearRampToValueAtTime((vol / 100) * baseScale, ctx.currentTime + 0.35);
      master.connect(ctx.destination);

      const cleanups = [];
      const timers = [];

      function addLoopNoise(color, filterType, freq, q, gainVal) {
        const src = ctx.createBufferSource();
        src.buffer = makeNoiseBuffer(ctx, color, 4.5);
        src.loop = true;
        const filt = ctx.createBiquadFilter();
        filt.type = filterType;
        filt.frequency.value = freq;
        if (q) filt.Q.value = q;
        const g = ctx.createGain();
        g.gain.value = gainVal;
        src.connect(filt);
        filt.connect(g);
        g.connect(master);
        src.start();
        cleanups.push(() => { try { src.stop(); } catch (_) {} });
        return { src, filt, gain: g };
      }

      function addLfo(targetParam, rateHz, depth) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = "sine";
        lfo.frequency.value = rateHz;
        lfoGain.gain.value = depth;
        lfo.connect(lfoGain);
        lfoGain.connect(targetParam);
        lfo.start();
        cleanups.push(() => { try { lfo.stop(); } catch (_) {} });
      }

      if (id === "rain") {
        addLoopNoise("pink", "bandpass", 1150, 0.55, 0.65);
        addLoopNoise("brown", "lowpass", 360, 0.7, 0.35);
      } else if (id === "warm") {
        // Ultra-gentle, non-harsh warm air cushion (lowpass 230Hz + slow breathing wave)
        const bed = addLoopNoise("brown", "lowpass", 220, 0.5, 0.62);
        addLfo(bed.filt.frequency, 0.14, 48);
        addLfo(bed.gain.gain, 0.11, 0.10);
      } else if (id === "cafe") {
        const murmur = addLoopNoise("pink", "bandpass", 420, 0.85, 0.52);
        addLfo(murmur.filt.frequency, 0.22, 95);
        addLoopNoise("brown", "lowpass", 200, 0.7, 0.28);
        const t = setInterval(() => {
          if (Math.random() > 0.55) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = 1850 + Math.random() * 900;
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.018, now + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
          osc.connect(g);
          g.connect(master);
          osc.start(now);
          osc.stop(now + 0.25);
        }, 2400);
        timers.push(t);
      } else if (id === "ocean") {
        const surf = addLoopNoise("pink", "lowpass", 460, 0.6, 0.58);
        addLfo(surf.gain.gain, 0.11, 0.34);
        addLfo(surf.filt.frequency, 0.11, 240);
        addLoopNoise("brown", "lowpass", 180, 0.5, 0.26);
      } else if (id === "campfire") {
        addLoopNoise("brown", "lowpass", 190, 0.6, 0.45);
        const crackleBuf = makeNoiseBuffer(ctx, "white", 0.06);
        const t = setInterval(() => {
          const bursts = 1 + (Math.random() < 0.35 ? 1 : 0);
          for (let k = 0; k < bursts; k++) {
            const now = ctx.currentTime + Math.random() * 0.28;
            const s = ctx.createBufferSource();
            s.buffer = crackleBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 1600 + Math.random() * 2400;
            bp.Q.value = 2.2;
            const g = ctx.createGain();
            const peak = 0.08 + Math.random() * 0.14;
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(peak, now + 0.004);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.025 + Math.random() * 0.02);
            s.connect(bp);
            bp.connect(g);
            g.connect(master);
            s.start(now);
            s.stop(now + 0.055);
          }
        }, 380);
        timers.push(t);
      } else if (id === "forest") {
        const leaves = addLoopNoise("pink", "bandpass", 720, 0.6, 0.34);
        addLfo(leaves.gain.gain, 0.16, 0.12);
        const birdNotes = [2093, 2349, 2637, 3136];
        const t = setInterval(() => {
          if (Math.random() > 0.52) return;
          const now = ctx.currentTime;
          const base = birdNotes[Math.floor(Math.random() * birdNotes.length)];
          [0, 0.13].forEach((offset, idx) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(base * (idx ? 1.12 : 1), now + offset);
            osc.frequency.exponentialRampToValueAtTime(base * (idx ? 0.96 : 1.18), now + offset + 0.09);
            g.gain.setValueAtTime(0.0001, now + offset);
            g.gain.linearRampToValueAtTime(0.028, now + offset + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.11);
            osc.connect(g);
            g.connect(master);
            osc.start(now + offset);
            osc.stop(now + offset + 0.12);
          });
        }, 2100);
        timers.push(t);
      } else if (id === "crickets") {
        addLoopNoise("brown", "lowpass", 240, 0.5, 0.22);
        const t = setInterval(() => {
          const now = ctx.currentTime;
          for (let p = 0; p < 3; p++) {
            const st = now + p * 0.07;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            osc.frequency.value = 3950 + (p % 2) * 140;
            g.gain.setValueAtTime(0.0001, st);
            g.gain.linearRampToValueAtTime(0.024, st + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, st + 0.055);
            osc.connect(g);
            g.connect(master);
            osc.start(st);
            osc.stop(st + 0.06);
          }
        }, 1250);
        timers.push(t);
      } else if (id === "library") {
        addLoopNoise("brown", "lowpass", 260, 0.5, 0.28);
        const pageBuf = makeNoiseBuffer(ctx, "pink", 0.28);
        const t = setInterval(() => {
          const now = ctx.currentTime;
          // Soft distant clock tick
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.value = 920;
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.026, now + 0.003);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
          osc.connect(g);
          g.connect(master);
          osc.start(now);
          osc.stop(now + 0.03);

          // Occasional soft page turn
          if (Math.random() < 0.18) {
            const p = ctx.createBufferSource();
            p.buffer = pageBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 1400;
            bp.Q.value = 0.9;
            const pg = ctx.createGain();
            pg.gain.setValueAtTime(0.0001, now + 0.2);
            pg.gain.linearRampToValueAtTime(0.11, now + 0.28);
            pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
            p.connect(bp);
            bp.connect(pg);
            pg.connect(master);
            p.start(now + 0.2);
            p.stop(now + 0.47);
          }
        }, 1000);
        timers.push(t);
      } else if (id === "train") {
        const hum = addLoopNoise("brown", "lowpass", 210, 0.7, 0.52);
        addLfo(hum.gain.gain, 0.28, 0.08);
        const clackBuf = makeNoiseBuffer(ctx, "brown", 0.09);
        const t = setInterval(() => {
          const now = ctx.currentTime;
          [0, 0.19, 0.54, 0.73].forEach((offset) => {
            const s = ctx.createBufferSource();
            s.buffer = clackBuf;
            const lp = ctx.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = 340;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, now + offset);
            g.gain.linearRampToValueAtTime(0.24, now + offset + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.075);
            s.connect(lp);
            lp.connect(g);
            g.connect(master);
            s.start(now + offset);
            s.stop(now + offset + 0.085);
          });
        }, 1750);
        timers.push(t);
      } else if (id === "keyboard") {
        addLoopNoise("brown", "lowpass", 180, 0.5, 0.10);
        const keyBuf = makeNoiseBuffer(ctx, "pink", 0.04);
        const t = setInterval(() => {
          if (Math.random() < 0.22) return;
          const count = 1 + Math.floor(Math.random() * 3);
          for (let k = 0; k < count; k++) {
            const now = ctx.currentTime + k * (0.09 + Math.random() * 0.07);
            const s = ctx.createBufferSource();
            s.buffer = keyBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 680 + Math.random() * 420;
            bp.Q.value = 1.6;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.18 + Math.random() * 0.08, now + 0.003);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
            s.connect(bp);
            bp.connect(g);
            g.connect(master);
            s.start(now);
            s.stop(now + 0.036);
          }
        }, 420);
        timers.push(t);
      } else {
        addLoopNoise("pink", "lowpass", 650, 0.6, 0.45);
      }

      return {
        setVol(v) {
          master.gain.setTargetAtTime((v / 100) * baseScale, ctx.currentTime, 0.06);
        },
        stop() {
          timers.forEach((idTimer) => clearInterval(idTimer));
          cleanups.forEach((fn) => fn());
          try { master.disconnect(); } catch (_) {}
        },
      };
    }

    function selectMusic(trackId) {
      const nextId = toggleSingleTrack(currentMusicId, trackId);
      stopHandle(activeMusicHandle);
      activeMusicHandle = null;
      currentMusicId = nextId;
      if (!nextId) return null;

      const track = getTrackById(LOFI_TRACKS, nextId);
      if (!track) {
        currentMusicId = null;
        return null;
      }

      if (typeof Audio === "function") {
        const audio = new Audio(resolveUrl(track.file));
        audio.loop = true;
        audio.volume = Math.max(0, Math.min(1, musicVolume / 100));
        const handle = {
          setVol(v) {
            audio.volume = Math.max(0, Math.min(1, v / 100));
          },
          stop() {
            try { audio.pause(); audio.currentTime = 0; } catch (_) {}
          },
        };
        activeMusicHandle = handle;
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (currentMusicId === nextId && activeMusicHandle === handle) {
              activeMusicHandle = startFallbackLofiSynth(musicVolume);
            }
          });
        }
      } else {
        activeMusicHandle = startFallbackLofiSynth(musicVolume);
      }
      return currentMusicId;
    }

    function selectAmbient(soundId) {
      const nextId = toggleSingleTrack(currentAmbientId, soundId);
      stopHandle(activeAmbientHandle);
      activeAmbientHandle = null;
      currentAmbientId = nextId;
      if (!nextId) return null;

      const sound = getTrackById(AMBIENT_SOUNDS, nextId);
      if (!sound) {
        currentAmbientId = null;
        return null;
      }
      activeAmbientHandle = startAmbientSynth(nextId, ambientVolume);
      return currentAmbientId;
    }

    function setMusicVolume(vol) {
      musicVolume = clampVolume(vol, musicVolume);
      if (activeMusicHandle && typeof activeMusicHandle.setVol === "function") {
        activeMusicHandle.setVol(musicVolume);
      }
      return musicVolume;
    }

    function setAmbientVolume(vol) {
      ambientVolume = clampVolume(vol, ambientVolume);
      if (activeAmbientHandle && typeof activeAmbientHandle.setVol === "function") {
        activeAmbientHandle.setVol(ambientVolume);
      }
      return ambientVolume;
    }

    function stopAll() {
      stopHandle(activeMusicHandle);
      stopHandle(activeAmbientHandle);
      activeMusicHandle = null;
      activeAmbientHandle = null;
      currentMusicId = null;
      currentAmbientId = null;
    }

    function getState() {
      return {
        musicId: currentMusicId,
        ambientId: currentAmbientId,
        musicVolume,
        ambientVolume,
        anyPlaying: Boolean(currentMusicId || currentAmbientId),
      };
    }

    return {
      selectMusic,
      selectAmbient,
      setMusicVolume,
      setAmbientVolume,
      stopAll,
      getState,
    };
  }

  const api = {
    PANEL_TABS,
    LOFI_TRACKS,
    AMBIENT_SOUNDS,
    toggleSingleTrack,
    clampVolume,
    resolvePanelTab,
    getTrackById,
    createAudioController,
  };

  root.CCAudioCatalog = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
