#!/usr/bin/env python3
"""Turn the green-screen avatar clip into the hero assets: a cut-out video (colour | matte), poster, portrait, OG image.

Usage:  .venv/bin/python scripts/build-hero-assets.py [source.mp4] [--crop W:H:X:Y] [--cv-python PATH]

Needs numpy + pillow in the venv; ffmpeg comes from imageio-ffmpeg or PATH. The badge is painted out by
scripts/clean-badge.py in a second interpreter that has opencv (default: scripts/.venv-cv, see README).
Steps: frames -> badge inpaint -> crop head+shoulders (drops the bottom-right "Veo" mark) and scale to
960x720 -> chroma key (green minus max(red, blue)) with background un-mixing and despill ->
hero.mp4 = 1920x720 H.264, left half the premultiplied colour, right half the matte (grey), original audio.
The page joins both halves in a WebGL shader: real transparency in Chrome, Safari and Firefox.
No colour grading: skin stays as shot.
"""
import argparse, os, re, shutil, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SRC = os.path.join(os.path.dirname(ROOT), "video-v10-green.mp4")
CROP = "960:720:160:0"  # 4:3 around head+shoulders of the 1280x720 source (v6 is framed tighter), 1:1 to 960x720
OUT_W, OUT_H = 960, 720
CV_PY = os.path.join(ROOT, "scripts/.venv-cv/bin/python")  # python3 -m venv scripts/.venv-cv && scripts/.venv-cv/bin/pip install opencv-python-headless numpy

try:
    import imageio_ffmpeg
    FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
except ImportError:
    FFMPEG = shutil.which("ffmpeg")
if not FFMPEG:
    sys.exit("ffmpeg not found: pip install imageio-ffmpeg")


def run(*args, **kw):
    subprocess.run([FFMPEG, "-v", "error", "-y", *map(str, args)], check=True, **kw)


def read_frames(src, crop, tmp, cv_python):
    """Frames -> badge-free PNGs -> cropped + scaled RGB array."""
    fps = float(re.search(r"([\d.]+) fps", subprocess.run([FFMPEG, "-i", src], capture_output=True, text=True).stderr).group(1))
    fr, cl = os.path.join(tmp, "fr"), os.path.join(tmp, "cl")
    os.makedirs(fr)
    run("-i", src, os.path.join(fr, "%03d.png"))
    if os.environ.get("NO_BADGE"):
        cl = fr  # the clip has no badge: skip the inpaint
    else:
        subprocess.run([cv_python, os.path.join(ROOT, "scripts/clean-badge.py"), fr, cl], check=True)
    raw = subprocess.run([FFMPEG, "-v", "error", "-framerate", str(fps), "-i", os.path.join(cl, "%03d.png"),
                          "-vf", f"crop={crop},scale={OUT_W}:{OUT_H}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, OUT_H, OUT_W, 3), fps


def key(frames):
    """Chroma key. d = green - max(red, blue) is ~0 on the grey jacket, skin and hair and large on the screen.
    Edge pixels are un-mixed from the screen colour (F = (C - (1-a)B) / a), then any green left is clipped."""
    n, H, W, _ = frames.shape
    alpha = np.empty((n, H, W), np.float32)
    prem = np.empty(frames.shape, np.uint8)
    for i in range(n):
        f = frames[i].astype(np.float32)
        d = ndi.gaussian_filter(f[..., 1] - np.maximum(f[..., 0], f[..., 2]), 1.3)  # smooth the key so sleeve edges have no stair-steps
        hi = max(np.percentile(d[:, :60], 5), 20) * 0.8  # screen strength, measured on the left margin
        t = np.clip((d - 3) / (hi - 3), 0, 1)
        a = np.clip((1 - t * t * (3 - 2 * t) - 0.12) / 0.88, 0, 1)  # pull the edge in ~1px: no green rim
        a = ndi.gaussian_filter(a, 1.2)
        bgm = a < 0.02
        B = np.median(f[bgm], axis=0) if bgm.sum() > 1000 else np.array([70, 160, 90], np.float32)
        F = (f - (1 - a)[..., None] * B) / np.maximum(a, 0.08)[..., None]
        F = np.clip(F, 0, 255)
        F[..., 1] = np.minimum(F[..., 1], np.maximum(F[..., 0], F[..., 2]) - np.where(a < 0.99, 4, -2))  # despill harder on edges
        F = np.clip(F, 0, 255)
        alpha[i] = a
        prem[i] = (F * a[..., None]).round().astype(np.uint8)
    return alpha, prem


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src", nargs="?", default=DEFAULT_SRC)
    ap.add_argument("--crop", default=CROP, help="W:H:X:Y, 4:3")
    ap.add_argument("--cv-python", default=CV_PY)
    ap.add_argument("--poster", type=float, default=0.2, help="poster time in seconds")
    ap.add_argument("--portrait", type=float, default=6.0, help="portrait-bust time in seconds")
    a = ap.parse_args()
    out = os.path.join(ROOT, "public")
    os.makedirs(os.path.join(out, "hero"), exist_ok=True)
    tmp = tempfile.mkdtemp()

    frames, fps = read_frames(a.src, a.crop, tmp, a.cv_python)
    n, H, W, _ = frames.shape
    print(f"crop={a.crop} frames={n} fps={fps}")
    al, prem = key(frames)

    # ---- hero.mp4: [premultiplied colour | matte], original audio, no loop blend
    stacked = np.empty((n, H, W * 2, 3), np.uint8)
    stacked[:, :, :W] = prem
    stacked[:, :, W:] = (al * 255).round().astype(np.uint8)[..., None]
    rawv = os.path.join(tmp, "v.rgb")
    stacked.tofile(rawv)
    run("-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W * 2}x{H}", "-r", fps, "-i", rawv, "-i", a.src,
        "-map", "0:v", "-map", "1:a", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
        "-c:v", "libx264", "-crf", 17, "-preset", "slow", "-c:a", "aac", "-b:a", "96k", "-shortest",
        "-movflags", "+faststart", os.path.join(out, "hero/hero.mp4"))

    # phones: half-size copy of the same clip (decode + texture upload cost a quarter of the pixels)
    run("-i", os.path.join(out, "hero/hero.mp4"), "-vf", f"scale={W * 4 // 3}:{H * 2 // 3}:flags=lanczos", "-c:v", "libx264", "-crf", 24, "-preset", "slow",
        "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", os.path.join(out, "hero/hero-m.mp4"))

    def cutout(t):
        i = min(int(t * fps), n - 1)
        c = np.clip(prem[i] / np.maximum(al[i], 0.02)[..., None], 0, 255).astype(np.uint8)
        return Image.fromarray(np.dstack([c, (al[i] * 255).round().astype(np.uint8)]), "RGBA")

    cutout(a.poster).save(os.path.join(out, "hero/poster.webp"), quality=92)

    # portrait for the ID card: the card has its own background, so keep the alpha
    pw, ph = 496, 620
    px = (W - pw) // 2
    cutout(a.portrait).crop((px, 0, px + pw, ph)).resize((480, 600), Image.LANCZOS).save(
        os.path.join(out, "portrait-bust.webp"), quality=90)

    # OG image: cut-out on a cool gradient
    og = Image.new("RGB", (1200, 630))
    yy, xx = np.mgrid[0:630, 0:1200]
    t = np.clip(np.hypot((xx - 900) / 700, (yy - 220) / 520), 0, 1)[..., None]
    og = Image.fromarray((np.array((205, 218, 245)) * (1 - t) + np.array((232, 235, 241)) * t).astype(np.uint8))
    p = cutout(a.portrait)
    p = p.resize((int(960 * 630 / 720 * 1.1), int(630 * 1.1)), Image.LANCZOS)
    og.paste(p, (1200 - p.width + 60, 630 - p.height + 10), p)
    d = ImageDraw.Draw(og)
    def font(size):
        for f in ("/System/Library/Fonts/Helvetica.ttc", "/Library/Fonts/Arial.ttf"):
            if os.path.exists(f):
                return ImageFont.truetype(f, size)
        return ImageFont.load_default()
    d.text((80, 230), "Wilson Patro", font=font(84), fill=(10, 11, 13))
    d.text((84, 340), "Lead Software Engineer", font=font(36), fill=(90, 98, 112))
    d.text((84, 392), "Backend and AI products, Bengaluru", font=font(26), fill=(90, 98, 112))
    og.save(os.path.join(out, "og.jpg"), quality=88)

    # natural-skin check: face mean in the source vs the decoded hero.mp4 (colour half, un-premultiplied)
    fy, fx = slice(100, 290), slice(420, 560)
    dec = subprocess.run([FFMPEG, "-v", "error", "-ss", "3", "-i", os.path.join(out, "hero/hero.mp4"), "-frames:v", "1", "-vf", "scale=in_color_matrix=bt709:in_range=tv",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    dec = np.frombuffer(dec, np.uint8).reshape(H, W * 2, 3)
    i = int(3 * fps)
    solid = (dec[:, W:, 0][fy, fx] > 250)  # fully opaque pixels only: edge pixels are premultiplied
    print("face mean RGB src", frames[i][fy, fx][solid].mean(0).round(1),
          "decoded mp4", dec[:, :W][fy, fx][solid].mean(0).round(1))
    shutil.rmtree(tmp)


if __name__ == "__main__":
    main()
