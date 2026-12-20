/**
 * CCbuddy Audio Catalog & Studio Web Audio Engine
 * - 10 genuinely distinct, full-volume copyright-free tracks (bundled under audio/lofi/*.mp3)
 * - 10 rich, clearly audible ambient soundscapes (single-select CD disc mode + soft compressor)
 * - Full music progress tracking, seek scrubber, and pause/resume controls
 * - Pure state helpers exported for Node unit tests + browser runtime
 */
(function (root) {
  "use strict";

  const PANEL_TABS = [
    { id: "focus", label: "专注与声音" },
    { id: "dress", label: "场景与换装" },
    { id: "ai", label: "AI 定制" },
  ];

  const AUDIO_CDN = "https://ccbuddy.mycici.top/audio";

  const LOFI_TRACKS = [
    { id: "coffee_shop", title: "咖啡馆爵士", sub: "爵士咖啡", file: `${AUDIO_CDN}/lofi/coffee_shop.mp3`, colors: ["#451a03", "#78350f", "#fbbf24"] },
    { id: "jazz_bistro", title: "午后小酒馆", sub: "爵士旋律", file: `${AUDIO_CDN}/lofi/jazz_bistro.mp3`, colors: ["#4c1d4b", "#7e2256", "#fb7185"] },
    { id: "chill_breeze", title: "慵懒微风", sub: "Chill 节拍", file: `${AUDIO_CDN}/lofi/chill_breeze.mp3`, colors: ["#1e3a5f", "#2b5278", "#7dd3fc"] },
    { id: "midnight_groove", title: "深夜律动", sub: "轻快律动", file: `${AUDIO_CDN}/lofi/midnight_groove.mp3`, colors: ["#1e293b", "#334155", "#f59e0b"] },
    { id: "velvet_chill", title: "丝绒慢调", sub: "舒缓放松", file: `${AUDIO_CDN}/lofi/velvet_chill.mp3`, colors: ["#3f3f36", "#57534e", "#e7e5e4"] },
    { id: "velvet_jazz", title: "霓虹爵士", sub: "夜色爵士", file: `${AUDIO_CDN}/lofi/velvet_jazz.mp3`, colors: ["#50203a", "#832b54", "#fbcfe8"] },
    { id: "cloud_lofi", title: "云端放空", sub: "轻盈治愈", file: `${AUDIO_CDN}/lofi/cloud_lofi.mp3`, colors: ["#1e3a4c", "#2c5364", "#a5f3fc"] },
    { id: "sunset_chill", title: "日落余晖", sub: "晚风慢拍", file: `${AUDIO_CDN}/lofi/sunset_chill.mp3`, colors: ["#4a2511", "#7c3f1c", "#fdba74"] },
    { id: "deep_focus", title: "沉浸专注", sub: "专注伴写", file: `${AUDIO_CDN}/lofi/deep_focus.mp3`, colors: ["#27272a", "#3f3f46", "#fde047"] },
    { id: "night_jazz", title: "深夜蓝调", sub: "蓝调爵士", file: `${AUDIO_CDN}/lofi/night_jazz.mp3`, colors: ["#172554", "#1e3a8a", "#c4b5fd"] },
  ];

  const AMBIENT_SOUNDS = [
    { id: "rain", title: "窗外细雨", sub: "轻柔雨声", file: `${AUDIO_CDN}/ambient/rain.mp3`, colors: ["#1e3a5f", "#335c81", "#93c5fd"] },
    { id: "forest", title: "森林风雨", sub: "林风细雨", file: `${AUDIO_CDN}/ambient/forest.mp3`, colors: ["#14532d", "#166534", "#86efac"] },
    { id: "ocean", title: "海浪潮汐", sub: "缓浪拍岸", file: `${AUDIO_CDN}/ambient/ocean.mp3`, colors: ["#0c4a6e", "#0369a1", "#7dd3fc"] },
    { id: "cafe", title: "咖啡馆", sub: "低语氛围", file: `${AUDIO_CDN}/ambient/cafe.mp3`, colors: ["#3e2723", "#5d4037", "#d7ccc8"] },
    { id: "campfire", title: "壁炉篝火", sub: "木柴噼啪", colors: ["#7c2d12", "#b45309", "#fdba74"] },
  ];

  function toggleSingleTrack(currentId, clickedId) {
    if (!clickedId) return null;
    return currentId === clickedId ? null : clickedId;
  }

  function clampVolume(val, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return Number.isFinite(fallback) ? fallback : 70;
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

  function formatDuration(seconds) {
    const s = Number(seconds);
    if (!Number.isFinite(s) || s < 0) return "0:00";
    const total = Math.floor(s);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${String(secs).padStart(2, "0")}`;
  }

  function clampSeekTime(seconds, duration) {
    const d = Number(duration);
    const s = Number(seconds);
    if (!Number.isFinite(s) || s <= 0) return 0;
    if (!Number.isFinite(d) || d <= 0) return 0;
    return Math.max(0, Math.min(d, s));
  }

  // ── Normalized Stereo Noise Generator (Full-Headroom, Seamless Loop) ──
  function makeNoiseBuffer(ctx, color, seconds) {
    const len = Math.floor(ctx.sampleRate * (seconds || 5));
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let peak = 1e-5;
      if (color === "brown") {
        let last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          last = (last + 0.022 * w) / 1.022;
          data[i] = last;
          const a = Math.abs(last);
          if (a > peak) peak = a;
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
          const v = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
          b6 = w * 0.115926;
          data[i] = v;
          const a = Math.abs(v);
          if (a > peak) peak = a;
        }
      } else {
        for (let i = 0; i < len; i++) {
          const v = Math.random() * 2 - 1;
          data[i] = v;
          const a = Math.abs(v);
          if (a > peak) peak = a;
        }
      }
      // Normalize cleanly so every noise color has strong, consistent loudness
      const targetPeak = color === "white" ? 0.45 : 0.62;
      const scale = targetPeak / peak;
      for (let i = 0; i < len; i++) data[i] *= scale;

      // Seamless loop crossfade (140ms)
      const fade = Math.min(Math.floor(ctx.sampleRate * 0.14), Math.floor(len / 8));
      for (let i = 0; i < fade; i++) {
        const t = i / fade;
        data[i] = data[i] * t + data[len - fade + i] * (1 - t);
      }
    }
    return buf;
  }

  function createAudioController(opts) {
    const resolveUrl = (opts && opts.assetUrl) || ((p) => p);
    const onMusicProgress = (opts && typeof opts.onMusicProgress === "function") ? opts.onMusicProgress : null;
    let audioCtx = null;
    let currentMusicId = null;
    let currentAmbientId = null;
    let musicVolume = clampVolume(opts && opts.musicVolume, 75);
    let ambientVolume = clampVolume(opts && opts.ambientVolume, 70);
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

    function emitMusicProgress() {
      if (!onMusicProgress) return;
      try {
        onMusicProgress(getMusicProgress());
      } catch (_) {}
    }

    function startFallbackLofiSynth(trackId, vol) {
      const ctx = ensureCtx();
      if (!ctx) return null;
      const master = ctx.createGain();
      master.gain.value = (vol / 100) * 0.48;
      master.connect(ctx.destination);

      const PRESETS = {
        midnight_tea: { ms: 2400, chords: [[220, 261.6, 329.6, 392], [196, 246.9, 293.7, 392]] },
        rainy_window: { ms: 2800, chords: [[293.7, 349.2, 440, 523.3], [233.1, 293.7, 349.2, 440]] },
        sunday_coffee: { ms: 1800, chords: [[196, 246.9, 293.7, 370], [164.8, 196, 246.9, 293.7]] },
        tokyo_dusk: { ms: 2000, chords: [[311.1, 392, 466.2, 587.3], [261.6, 311.1, 392, 466.2]] },
        paper_notes: { ms: 2100, chords: [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392]] },
        sakura_breeze: { ms: 2200, chords: [[233.1, 293.7, 349.2, 440], [293.7, 349.2, 440, 523.3]] },
        study_lamp: { ms: 2600, chords: [[261.6, 311.1, 392, 466.2], [349.2, 415.3, 523.3, 622.3]] },
        cloud_drift: { ms: 3400, chords: [[277.2, 349.2, 415.3, 523.3], [233.1, 277.2, 349.2, 415.3]] },
        autumn_walk: { ms: 1600, chords: [[329.6, 392, 493.9, 587.3], [293.7, 370, 440, 523.3]] },
        starry_desk: { ms: 3000, chords: [[329.6, 415.3, 493.9, 622.3], [277.2, 329.6, 415.3, 493.9]] },
      };
      const preset = PRESETS[trackId] || PRESETS.midnight_tea;
      let step = 0;
      let paused = false;
      const activeOscs = new Set();

      function playChord() {
        if (paused) return;
        const now = ctx.currentTime;
        const notes = preset.chords[step % preset.chords.length];
        step++;
        notes.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const lp = ctx.createBiquadFilter();
          osc.type = "triangle";
          osc.frequency.value = f;
          lp.type = "lowpass";
          lp.frequency.value = 1400;
          g.gain.setValueAtTime(0.0001, now + idx * 0.03);
          g.gain.linearRampToValueAtTime(0.22, now + idx * 0.03 + 0.08);
          g.gain.exponentialRampToValueAtTime(0.0008, now + preset.ms / 1000);
          osc.connect(lp);
          lp.connect(g);
          g.connect(master);
          osc.start(now + idx * 0.03);
          osc.stop(now + preset.ms / 1000 + 0.1);
          activeOscs.add(osc);
          osc.onended = () => activeOscs.delete(osc);
        });
      }

      playChord();
      const timer = setInterval(playChord, preset.ms);
      return {
        setVol(v) {
          master.gain.setTargetAtTime((v / 100) * 0.48, ctx.currentTime, 0.05);
        },
        togglePause() {
          paused = !paused;
          emitMusicProgress();
          return paused;
        },
        seek() {
          return 0;
        },
        getProgress() {
          return { currentTime: 0, duration: 0, paused, ready: false };
        },
        stop() {
          clearInterval(timer);
          activeOscs.forEach((o) => { try { o.stop(); } catch (_) {} });
          activeOscs.clear();
          try { master.disconnect(); } catch (_) {}
        },
      };
    }

    // ── Rich, Vivid, Full-Volume 10 Ambient Soundscapes ──
    function startAmbientSynth(id, vol) {
      const ctx = ensureCtx();
      if (!ctx) return null;

      // Soft studio limiter/compressor keeps ambient full and loud without ever clipping harshly
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.008;
      comp.release.value = 0.18;

      const master = ctx.createGain();
      const baseScale = id === "warm" ? 0.72 : 0.92;
      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.linearRampToValueAtTime((vol / 100) * baseScale, ctx.currentTime + 0.25);
      master.connect(comp);
      comp.connect(ctx.destination);

      const cleanups = [];
      const timers = [];

      function addLoopNoise(color, filterType, freq, q, gainVal) {
        const src = ctx.createBufferSource();
        src.buffer = makeNoiseBuffer(ctx, color, 5.0);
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
        // Steady stereo rain wash + windowpane raindrop plinks
        addLoopNoise("pink", "bandpass", 1550, 0.45, 0.78);
        addLoopNoise("brown", "lowpass", 420, 0.6, 0.45);
        const dropBuf = makeNoiseBuffer(ctx, "white", 0.035);
        const t = setInterval(() => {
          const drops = 1 + (Math.random() < 0.5 ? 1 : 0);
          for (let d = 0; d < drops; d++) {
            const now = ctx.currentTime + Math.random() * 0.22;
            const s = ctx.createBufferSource();
            s.buffer = dropBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 1800 + Math.random() * 2400;
            bp.Q.value = 3.2;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.28 + Math.random() * 0.22, now + 0.003);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
            s.connect(bp);
            bp.connect(g);
            g.connect(master);
            s.start(now);
            s.stop(now + 0.032);
          }
        }, 210);
        timers.push(t);
      } else if (id === "warm") {
        // Cozy warm breeze/heater hum: clearly audible on laptop speakers yet silky smooth & zero hiss
        const bed = addLoopNoise("brown", "lowpass", 420, 0.75, 0.78);
        addLfo(bed.filt.frequency, 0.16, 130);
        addLfo(bed.gain.gain, 0.12, 0.14);
        const midWarm = addLoopNoise("pink", "bandpass", 310, 0.85, 0.36);
        addLfo(midWarm.filt.frequency, 0.13, 70);
      } else if (id === "cafe") {
        // Warm coffee-shop chatter murmur + clear ceramic cup clinks + occasional espresso steam
        const murmur1 = addLoopNoise("pink", "bandpass", 480, 1.1, 0.72);
        addLfo(murmur1.filt.frequency, 0.28, 140);
        addLfo(murmur1.gain.gain, 0.19, 0.16);
        const murmur2 = addLoopNoise("pink", "bandpass", 1050, 1.3, 0.38);
        addLfo(murmur2.filt.frequency, 0.35, 220);
        addLoopNoise("brown", "lowpass", 260, 0.6, 0.35);

        const steamBuf = makeNoiseBuffer(ctx, "pink", 1.1);
        const t = setInterval(() => {
          const now = ctx.currentTime;
          const roll = Math.random();
          if (roll < 0.62) {
            // Crisp ceramic cup & spoon clink
            [0, 0.11].slice(0, Math.random() < 0.45 ? 2 : 1).forEach((off) => {
              const osc = ctx.createOscillator();
              const osc2 = ctx.createOscillator();
              const g = ctx.createGain();
              const f = 2250 + Math.random() * 900;
              osc.type = "sine";
              osc2.type = "sine";
              osc.frequency.value = f;
              osc2.frequency.value = f * 1.48;
              g.gain.setValueAtTime(0.001, now + off);
              g.gain.linearRampToValueAtTime(0.16, now + off + 0.004);
              g.gain.exponentialRampToValueAtTime(0.0005, now + off + 0.24);
              osc.connect(g);
              osc2.connect(g);
              g.connect(master);
              osc.start(now + off);
              osc2.start(now + off);
              osc.stop(now + off + 0.26);
              osc2.stop(now + off + 0.26);
            });
          } else if (roll < 0.82) {
            // Gentle espresso milk steamer hiss
            const st = ctx.createBufferSource();
            st.buffer = steamBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 2600;
            bp.Q.value = 1.0;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.22, now + 0.15);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
            st.connect(bp);
            bp.connect(g);
            g.connect(master);
            st.start(now);
            st.stop(now + 1.0);
          }
        }, 1750);
        timers.push(t);
      } else if (id === "ocean") {
        // Dramatic rolling ocean waves: sweeping surf crest + white foam wash + deep tide
        const surf = addLoopNoise("pink", "lowpass", 880, 0.65, 0.72);
        addLfo(surf.gain.gain, 0.13, 0.44);
        addLfo(surf.filt.frequency, 0.13, 620);
        const foam = addLoopNoise("white", "bandpass", 1800, 0.7, 0.2);
        addLfo(foam.gain.gain, 0.13, 0.16);
        addLoopNoise("brown", "lowpass", 240, 0.5, 0.48);
      } else if (id === "campfire") {
        // Warm crackling fireplace: deep fire rumble + vivid, unmistakable wood pops & crackles
        addLoopNoise("brown", "lowpass", 280, 0.65, 0.64);
        const crackleBuf = makeNoiseBuffer(ctx, "white", 0.065);
        const t = setInterval(() => {
          const bursts = 2 + (Math.random() < 0.5 ? 2 : 0);
          for (let k = 0; k < bursts; k++) {
            const now = ctx.currentTime + Math.random() * 0.26;
            const s = ctx.createBufferSource();
            s.buffer = crackleBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 1400 + Math.random() * 2800;
            bp.Q.value = 1.8;
            const g = ctx.createGain();
            const peak = 0.34 + Math.random() * 0.42;
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(peak, now + 0.002);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.022 + Math.random() * 0.03);
            s.connect(bp);
            bp.connect(g);
            g.connect(master);
            s.start(now);
            s.stop(now + 0.06);
          }
        }, 290);
        timers.push(t);
      } else if (id === "forest") {
        // Rustling sunlit leaves + lively, unmistakable morning songbird trills
        const leaves = addLoopNoise("pink", "bandpass", 920, 0.55, 0.56);
        addLfo(leaves.gain.gain, 0.18, 0.22);
        addLfo(leaves.filt.frequency, 0.15, 280);
        const birdNotes = [2217, 2489, 2793, 3136, 3520];
        const t = setInterval(() => {
          if (Math.random() > 0.78) return;
          const now = ctx.currentTime;
          const base = birdNotes[Math.floor(Math.random() * birdNotes.length)];
          const chirps = Math.random() < 0.55 ? [0, 0.12, 0.24] : [0, 0.14];
          chirps.forEach((offset, idx) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            const f1 = base * (idx % 2 === 1 ? 1.15 : 1.0);
            const f2 = base * (idx % 2 === 1 ? 0.94 : 1.24);
            osc.frequency.setValueAtTime(f1, now + offset);
            osc.frequency.exponentialRampToValueAtTime(f2, now + offset + 0.085);
            g.gain.setValueAtTime(0.001, now + offset);
            g.gain.linearRampToValueAtTime(0.2, now + offset + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.105);
            osc.connect(g);
            g.connect(master);
            osc.start(now + offset);
            osc.stop(now + offset + 0.115);
          });
        }, 1350);
        timers.push(t);
      } else if (id === "crickets") {
        // Warm summer night air + authentic rhythmic pulsing cricket chorus
        addLoopNoise("brown", "lowpass", 290, 0.5, 0.36);
        const t = setInterval(() => {
          const now = ctx.currentTime;
          for (let p = 0; p < 4; p++) {
            const st = now + p * 0.065;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            osc.frequency.value = 4120 + (p % 2) * 160;
            g.gain.setValueAtTime(0.0005, st);
            g.gain.linearRampToValueAtTime(0.16, st + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0005, st + 0.05);
            osc.connect(g);
            g.connect(master);
            osc.start(st);
            osc.stop(st + 0.056);
          }
        }, 980);
        timers.push(t);
      } else if (id === "library") {
        // Quiet study room tone + clear wooden clock tick-tock + crisp book page turns
        addLoopNoise("brown", "lowpass", 310, 0.5, 0.32);
        const pageBuf = makeNoiseBuffer(ctx, "pink", 0.32);
        let tickParity = 0;
        const t = setInterval(() => {
          const now = ctx.currentTime;
          const isTick = (tickParity++ % 2) === 0;
          // Distinct wooden tick / tock alternation
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.value = isTick ? 1020 : 810;
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.24, now + 0.002);
          g.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
          osc.connect(g);
          g.connect(master);
          osc.start(now);
          osc.stop(now + 0.035);

          // Frequent soft book page turn
          if (Math.random() < 0.32) {
            const p = ctx.createBufferSource();
            p.buffer = pageBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 1650;
            bp.Q.value = 0.85;
            const pg = ctx.createGain();
            pg.gain.setValueAtTime(0.001, now + 0.18);
            pg.gain.linearRampToValueAtTime(0.38, now + 0.27);
            pg.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
            p.connect(bp);
            bp.connect(pg);
            pg.connect(master);
            p.start(now + 0.18);
            p.stop(now + 0.48);
          }
        }, 920);
        timers.push(t);
      } else if (id === "train") {
        // Warm night train cabin hum + unmistakable rhythmic "ka-chunk, ka-chunk" rail-joint clacks
        const hum = addLoopNoise("brown", "lowpass", 290, 0.75, 0.68);
        addLfo(hum.gain.gain, 0.32, 0.12);
        const clackBuf = makeNoiseBuffer(ctx, "pink", 0.095);
        const t = setInterval(() => {
          const now = ctx.currentTime;
          [0, 0.17, 0.48, 0.65].forEach((offset, idx) => {
            const s = ctx.createBufferSource();
            s.buffer = clackBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = idx % 2 === 0 ? 420 : 540;
            bp.Q.value = 1.1;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.001, now + offset);
            g.gain.linearRampToValueAtTime(0.55, now + offset + 0.008);
            g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.075);
            s.connect(bp);
            bp.connect(g);
            g.connect(master);
            s.start(now + offset);
            s.stop(now + offset + 0.088);
          });
        }, 1480);
        timers.push(t);
      } else if (id === "keyboard") {
        // Crisp, satisfying mechanical keyboard thock bursts + deeper spacebar
        addLoopNoise("brown", "lowpass", 220, 0.5, 0.14);
        const keyBuf = makeNoiseBuffer(ctx, "white", 0.045);
        const t = setInterval(() => {
          if (Math.random() < 0.14) return;
          const count = 2 + Math.floor(Math.random() * 4);
          for (let k = 0; k < count; k++) {
            const now = ctx.currentTime + k * (0.075 + Math.random() * 0.06);
            const isSpace = k === count - 1 && Math.random() < 0.4;
            const s = ctx.createBufferSource();
            s.buffer = keyBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = isSpace ? 420 : 980 + Math.random() * 680;
            bp.Q.value = isSpace ? 1.8 : 2.1;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(isSpace ? 0.62 : 0.45 + Math.random() * 0.16, now + 0.002);
            g.gain.exponentialRampToValueAtTime(0.001, now + (isSpace ? 0.036 : 0.024));
            s.connect(bp);
            bp.connect(g);
            g.connect(master);
            s.start(now);
            s.stop(now + 0.04);
          }
        }, 360);
        timers.push(t);
      } else {
        addLoopNoise("pink", "lowpass", 850, 0.6, 0.62);
      }

      return {
        setVol(v) {
          master.gain.setTargetAtTime((v / 100) * baseScale, ctx.currentTime, 0.05);
        },
        stop() {
          timers.forEach((idTimer) => clearInterval(idTimer));
          cleanups.forEach((fn) => fn());
          try { master.disconnect(); comp.disconnect(); } catch (_) {}
        },
      };
    }

    function selectMusic(trackId) {
      const nextId = toggleSingleTrack(currentMusicId, trackId);
      stopHandle(activeMusicHandle);
      activeMusicHandle = null;
      currentMusicId = nextId;
      if (!nextId) {
        emitMusicProgress();
        return null;
      }

      const track = getTrackById(LOFI_TRACKS, nextId);
      if (!track) {
        currentMusicId = null;
        emitMusicProgress();
        return null;
      }

      if (typeof Audio === "function") {
        const audio = new Audio(resolveUrl(track.file));
        audio.preload = "metadata";
        audio.loop = true;
        audio.volume = Math.max(0, Math.min(1, musicVolume / 100));

        const onUpdate = () => {
          if (activeMusicHandle === handle) emitMusicProgress();
        };
        audio.addEventListener("loadedmetadata", onUpdate);
        audio.addEventListener("durationchange", onUpdate);
        audio.addEventListener("timeupdate", onUpdate);
        audio.addEventListener("play", onUpdate);
        audio.addEventListener("pause", onUpdate);
        audio.addEventListener("seeked", onUpdate);

        const handle = {
          setVol(v) {
            audio.volume = Math.max(0, Math.min(1, v / 100));
          },
          seek(sec) {
            const target = clampSeekTime(sec, audio.duration);
            try { audio.currentTime = target; } catch (_) {}
            emitMusicProgress();
            return target;
          },
          togglePause() {
            if (audio.paused) {
              const p = audio.play();
              if (p && typeof p.catch === "function") p.catch(() => {});
            } else {
              try { audio.pause(); } catch (_) {}
            }
            emitMusicProgress();
            return audio.paused;
          },
          getProgress() {
            const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
            const cur = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
            return {
              currentTime: cur,
              duration: dur,
              paused: Boolean(audio.paused),
              ready: dur > 0,
            };
          },
          stop() {
            audio.removeEventListener("loadedmetadata", onUpdate);
            audio.removeEventListener("durationchange", onUpdate);
            audio.removeEventListener("timeupdate", onUpdate);
            audio.removeEventListener("play", onUpdate);
            audio.removeEventListener("pause", onUpdate);
            audio.removeEventListener("seeked", onUpdate);
            try { audio.pause(); audio.currentTime = 0; } catch (_) {}
          },
        };
        activeMusicHandle = handle;
        emitMusicProgress();

        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (currentMusicId === nextId && activeMusicHandle === handle) {
              handle.stop();
              activeMusicHandle = startFallbackLofiSynth(nextId, musicVolume);
              emitMusicProgress();
            }
          });
        }
      } else {
        activeMusicHandle = startFallbackLofiSynth(nextId, musicVolume);
        emitMusicProgress();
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
      if (sound.file && typeof Audio === "function") {
        const audio = new Audio(resolveUrl(sound.file));
        audio.loop = true;
        audio.volume = Math.max(0, Math.min(1, ambientVolume / 100));
        let stopped = false;
        const handle = {
          setVol: (v) => { audio.volume = Math.max(0, Math.min(1, clampVolume(v, ambientVolume) / 100)); },
          stop: () => {
            stopped = true;
            try { audio.pause(); audio.currentTime = 0; } catch (_) {}
          },
        };
        activeAmbientHandle = handle;
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (stopped || currentAmbientId !== nextId) return;
            activeAmbientHandle = startAmbientSynth(nextId, ambientVolume);
          });
        }
        return currentAmbientId;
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

    function seekMusic(seconds) {
      if (!activeMusicHandle || typeof activeMusicHandle.seek !== "function") return 0;
      return activeMusicHandle.seek(seconds);
    }

    function toggleMusicPause() {
      if (!activeMusicHandle || typeof activeMusicHandle.togglePause !== "function") return true;
      return activeMusicHandle.togglePause();
    }

    function getMusicProgress() {
      const base = (activeMusicHandle && typeof activeMusicHandle.getProgress === "function")
        ? activeMusicHandle.getProgress()
        : { currentTime: 0, duration: 0, paused: true, ready: false };
      return {
        trackId: currentMusicId,
        currentTime: base.currentTime,
        duration: base.duration,
        paused: base.paused,
        ready: base.ready,
      };
    }

    function stopAll() {
      stopHandle(activeMusicHandle);
      stopHandle(activeAmbientHandle);
      activeMusicHandle = null;
      activeAmbientHandle = null;
      currentMusicId = null;
      currentAmbientId = null;
      emitMusicProgress();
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
      seekMusic,
      toggleMusicPause,
      getMusicProgress,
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
    formatDuration,
    clampSeekTime,
    createAudioController,
  };

  root.CCAudioCatalog = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
