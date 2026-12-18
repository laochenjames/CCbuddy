import os
import subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
VIDEO_IN = os.path.join(BASE_DIR, 'ccbuddy_promo_final.mp4')
WAV_OUT = os.path.join(BASE_DIR, 'promo_audio.wav')
VIDEO_TMP = os.path.join(BASE_DIR, 'ccbuddy_promo_final_audio.mp4')

SR = 48000
DUR = 17.05
N = int(SR * DUR)

rng = np.random.default_rng(42)
mix_l = np.zeros(N, dtype=np.float64)
mix_r = np.zeros(N, dtype=np.float64)


def add_stereo(buf_l, buf_r, start_sec, gain=1.0, pan=0.0):
    i0 = int(start_sec * SR)
    if i0 >= N:
        return
    i1 = min(N, i0 + len(buf_l))
    ln = i1 - i0
    if ln <= 0:
        return
    gl = gain * np.cos((pan + 1) * np.pi / 4)
    gr = gain * np.sin((pan + 1) * np.pi / 4)
    mix_l[i0:i1] += buf_l[:ln] * gl
    mix_r[i0:i1] += buf_r[:ln] * gr


def add_mono(buf, start_sec, gain=1.0, pan=0.0):
    add_stereo(buf, buf, start_sec, gain=gain, pan=pan)


def lowpass(x, cutoff, order=3):
    b, a = butter(order, cutoff / (SR / 2), btype='low')
    return lfilter(b, a, x)


def bandpass(x, lo, hi, order=2):
    b, a = butter(order, [lo / (SR / 2), hi / (SR / 2)], btype='band')
    return lfilter(b, a, x)


# ---------- 1. UPBEAT APPLE-STYLE BGM (120 BPM, bright & clean) ----------
# Chord progression: Fmaj7 -> G6 -> Em7 -> Am7 -> Fmaj7 -> G6 -> Cmaj9 (finale)
chords = [
    (0.0, 2.5, [174.61, 220.00, 261.63, 329.63]),   # Fmaj7
    (2.5, 5.0, [196.00, 246.94, 293.66, 329.63]),   # G6
    (5.0, 7.5, [164.81, 196.00, 246.94, 293.66]),   # Em7
    (7.5, 10.0, [220.00, 261.63, 329.63, 392.00]),  # Am7
    (10.0, 12.5, [174.61, 220.00, 261.63, 329.63]), # Fmaj7
    (12.5, 14.2, [196.00, 246.94, 293.66, 329.63]), # G6
    (14.2, 15.9, [174.61, 261.63, 329.63, 392.00]), # Fmaj9 build (montage)
    (15.9, 17.05, [261.63, 329.63, 392.00, 493.88, 587.33]),  # Cmaj9 resolve (Logo)
]

for t0, t1, freqs in chords:
    ln = int((t1 - t0) * SR)
    t = np.arange(ln) / SR
    pad_l = np.zeros(ln)
    pad_r = np.zeros(ln)
    for k, f in enumerate(freqs):
        # Slight detune for warm stereo width
        pad_l += np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 2 * t)
        pad_r += np.sin(2 * np.pi * (f * 1.003) * t) + 0.25 * np.sin(2 * np.pi * (f * 2.002) * t)
    env = np.minimum(1.0, t / 0.12) * np.minimum(1.0, (t1 - t0 - t) / 0.18)
    if t0 >= 15.9:
        env = np.minimum(1.0, t / 0.04) * np.exp(-t * 1.1)
    pad_l = lowpass(pad_l * env, 1800) / len(freqs)
    pad_r = lowpass(pad_r * env, 1800) / len(freqs)
    add_stereo(pad_l, pad_r, t0, gain=0.22 if t0 < 15.9 else 0.34, pan=0.0)

# Plucky synth arpeggio (16th notes @ 120 BPM = 0.25s eighth notes)
arp_notes = [523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 987.77, 783.99]
for step in range(64):
    ts = 0.25 * step
    if ts >= 15.8:
        break
    f = arp_notes[step % len(arp_notes)]
    ln = int(0.22 * SR)
    t = np.arange(ln) / SR
    pluck = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t * 16.0)
    pan = -0.35 if step % 2 == 0 else 0.35
    add_mono(pluck, ts, gain=0.11, pan=pan)

# Soft tight electronic kick & crisp hi-hat groove (0.5s -> 15.7s)
for beat in range(1, 33):
    tb = beat * 0.5
    if tb > 15.7:
        break
    # Kick
    ln = int(0.14 * SR)
    t = np.arange(ln) / SR
    f_kick = 135 * np.exp(-t * 28) + 46
    phase = 2 * np.pi * np.cumsum(f_kick) / SR
    kick = np.sin(phase) * np.exp(-t * 18)
    add_mono(kick, tb, gain=0.26, pan=0.0)

    # Offbeat crisp hi-hat
    th = tb + 0.25
    if th < 15.7:
        ln_h = int(0.05 * SR)
        th_arr = np.arange(ln_h) / SR
        hat = bandpass(rng.standard_normal(ln_h), 6500, 12000) * np.exp(-th_arr * 65)
        add_mono(hat, th, gain=0.09, pan=0.18)


# ---------- 2. SFX: LIKE / REPOST / BOOKMARK CLICKS (2.65s, 3.85s, 5.05s) ----------
for idx, tc in enumerate([2.65, 3.85, 5.05]):
    ln = int(0.14 * SR)
    t = np.arange(ln) / SR
    click = bandpass(rng.standard_normal(ln), 2000, 6000) * np.exp(-t * 150)
    f_pop = 520 + idx * 120
    pop = np.sin(2 * np.pi * f_pop * t) * np.exp(-t * 24)
    add_mono(click * 0.5 + pop * 0.45, tc, gain=0.40, pan=-0.1 + idx * 0.1)


# ---------- 3. SFX: MECHANICAL KEYBOARD TYPING (6.45s -> 7.65s) ----------
for i in range(10):
    tk = 6.45 + i * 0.12
    ln = int(0.055 * SR)
    t = np.arange(ln) / SR
    click = bandpass(rng.standard_normal(ln), 2200 + i * 80, 5500) * np.exp(-t * 140)
    thock = np.sin(2 * np.pi * (185 + (i % 3) * 18) * t) * np.exp(-t * 85)
    add_mono(click * 0.75 + thock * 0.45, tk, gain=0.38, pan=-0.12)


# ---------- 4. SFX: POST BUTTON CLICK + SENT CHIME (8.35s) ----------
ln = int(0.05 * SR)
t = np.arange(ln) / SR
mouse_click = bandpass(rng.standard_normal(ln), 1800, 6000) * np.exp(-t * 160)
add_mono(mouse_click, 8.35, gain=0.48, pan=0.05)
for j, f in enumerate([659.25, 987.77]):
    ln_c = int(0.28 * SR)
    tc = np.arange(ln_c) / SR
    chime = np.sin(2 * np.pi * f * tc) * np.exp(-tc * 11)
    add_mono(chime, 8.42 + j * 0.06, gain=0.24, pan=0.1)


# ---------- 5. SFX: PET CLICK + TODAY CARD POP (9.75s) ----------
ln = int(0.22 * SR)
t = np.arange(ln) / SR
f_pop = 420 + 680 * (1 - np.exp(-t * 35))
pop = np.sin(2 * np.pi * np.cumsum(f_pop) / SR) * np.exp(-t * 22)
ding = np.sin(2 * np.pi * 1318.5 * t) * np.exp(-t * 14)
add_mono(pop * 0.65 + ding * 0.45, 9.75, gain=0.40, pan=0.3)


# ---------- 6. SFX: EXTENSION CLICK (11.55s) + MONTAGE TICKS + LOGO SHIMMER (15.9s) ----------
add_mono(mouse_click, 11.55, gain=0.48, pan=0.35)
montage_t = [14.05, 14.12, 14.19, 14.27, 14.36, 14.46, 14.58, 14.72, 14.88, 15.07, 15.30, 15.57]
for idx, tm in enumerate(montage_t):
    ln = int(0.08 * SR)
    t = np.arange(ln) / SR
    f_tick = 520 * (1.055 ** idx)
    tick = (np.sin(2 * np.pi * f_tick * t) * np.exp(-t * 42)
            + 0.35 * bandpass(rng.standard_normal(ln), 2500, 7000) * np.exp(-t * 110))
    add_mono(tick, tm, gain=0.30, pan=(idx % 2 - 0.5) * 0.35)

logo_freqs = [523.25, 659.25, 783.99, 1046.50, 1318.51]
ln = int(1.15 * SR)
t = np.arange(ln) / SR
shimmer_l = np.zeros(ln)
shimmer_r = np.zeros(ln)
for f in logo_freqs:
    shimmer_l += np.sin(2 * np.pi * f * t)
    shimmer_r += np.sin(2 * np.pi * (f * 1.0025) * t)
env_s = np.minimum(1.0, t / 0.015) * np.exp(-t * 2.4)
shimmer_l = shimmer_l * env_s / len(logo_freqs)
shimmer_r = shimmer_r * env_s / len(logo_freqs)
add_stereo(shimmer_l, shimmer_r, 15.9, gain=0.45, pan=0.0)
sub = np.sin(2 * np.pi * 65.41 * t) * np.minimum(1.0, t / 0.02) * np.exp(-t * 3.2)
add_mono(sub, 15.9, gain=0.32, pan=0.0)


# ---------- MASTERING: SOFT LIMIT + FADE OUT ----------
stereo = np.stack([mix_l, mix_r], axis=1)
# Gentle fade-out on last 0.25s
fade_n = int(0.25 * SR)
stereo[-fade_n:, :] *= np.linspace(1.0, 0.0, fade_n)[:, None]

# Soft clip / normalize to -1 dB
peak = np.max(np.abs(stereo))
if peak > 0:
    stereo = np.tanh(stereo / max(peak, 0.85) * 1.15)
    stereo = stereo / np.max(np.abs(stereo)) * 0.89

pcm = (stereo * 32767).astype(np.int16)
wavfile.write(WAV_OUT, SR, pcm)
print(f'Generated audio: {WAV_OUT}')

# Mux video + audio cleanly (replace any existing audio track with WAV_OUT)
cmd = [
    'ffmpeg', '-y', '-loglevel', 'error',
    '-i', VIDEO_IN,
    '-i', WAV_OUT,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    '-movflags', '+faststart',
    VIDEO_TMP,
]
subprocess.run(cmd, check=True)
os.replace(VIDEO_TMP, VIDEO_IN)
os.remove(WAV_OUT)

size_mb = os.path.getsize(VIDEO_IN) / (1024 * 1024)
print(f'Done! Muxed audio into {VIDEO_IN} ({size_mb:.2f} MB)')
