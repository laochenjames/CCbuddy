import os
import subprocess
from playwright.sync_api import sync_playwright

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
HTML_PATH = os.path.join(BASE_DIR, 'promo_workcard.html')
OUT_MP4 = os.path.join(BASE_DIR, 'ccbuddy_promo_16s.mp4')
FPS = 60
DURATION = 14.5
TOTAL_FRAMES = int(FPS * DURATION)

ffmpeg_cmd = [
    'ffmpeg', '-y', '-loglevel', 'error',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-r', str(FPS),
    '-i', '-',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-crf', '18',
    '-preset', 'medium',
    '-movflags', '+faststart',
    OUT_MP4,
]

proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE)

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
    page.add_init_script('window.__HEADLESS_CAPTURE__ = true;')
    page.goto('file:///' + HTML_PATH.replace('\\', '/'))
    page.evaluate('() => window.__ready')

    for i in range(TOTAL_FRAMES):
        t = i / FPS
        page.evaluate('(t) => window.renderAt(t)', t)
        jpg_bytes = page.screenshot(type='jpeg', quality=96)
        proc.stdin.write(jpg_bytes)
        if (i + 1) % 120 == 0:
            print(f'Rendered {i + 1}/{TOTAL_FRAMES} frames...', flush=True)

    browser.close()

proc.stdin.close()
ret = proc.wait()
if ret != 0:
    raise RuntimeError(f'ffmpeg failed with code {ret}')

size_mb = os.path.getsize(OUT_MP4) / (1024 * 1024)
print(f'Done! Saved {OUT_MP4} ({size_mb:.2f} MB)')
