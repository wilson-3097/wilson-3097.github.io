#!/usr/bin/env python3
"""Turn the close-up intro video into the hero clip (plays once) + poster + portrait + OG image.

Usage:  .venv/bin/python scripts/build-hero-assets.py [source.mp4] [--crop W:H:X:Y]

Needs numpy + pillow; ffmpeg is taken from imageio-ffmpeg (static binary) or PATH.
Steps: native-pixel 4:3 crop around head+shoulders (also drops the bottom-right watermark)
-> flat-field the studio backdrop (static polynomial fit of the grey vignette, divided out so
the backdrop becomes ~paper and multiplies cleanly onto the page) -> mild unsharp
-> hero.mp4 / hero.webm with the original audio. No loop cross-fade.
"""
import argparse, os, re, shutil, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SRC = os.path.join(os.path.dirname(ROOT), "video-v3-closeup.mp4")
PAPER = (244, 242, 238)
CROP = "960:720:160:0"  # 4:3, 1:1 native pixels of the 1280x720 source

try:
    import imageio_ffmpeg
    FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
except ImportError:
    FFMPEG = shutil.which("ffmpeg")
if not FFMPEG:
    sys.exit("ffmpeg not found: pip install imageio-ffmpeg")


def run(*args, **kw):
    subprocess.run([FFMPEG, "-v", "error", "-y", *map(str, args)], check=True, **kw)


def read_frames(src, vf):
    probe = subprocess.run([FFMPEG, "-i", src], capture_output=True, text=True).stderr
    fps = float(re.search(r"([\d.]+) fps", probe).group(1))
    w, h = map(int, vf.split(",")[0].split("=")[1].split(":")[:2])
    raw = subprocess.run([FFMPEG, "-v", "error", "-i", src, "-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3), fps


def backdrop(frames):
    """Smooth luma field from the median frame: polynomial fit to the pixels outside the person."""
    H, W = frames.shape[1:3]
    med = np.median(frames[::4], axis=0).mean(2)
    yy, xx = np.mgrid[0:H, 0:W]
    X, Y = (xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2)
    A = np.stack([np.ones_like(X), X, Y, X * X, Y * Y, X * Y, (X * X + Y * Y) ** 2], -1)
    m = (xx < W * 0.09) | (xx > W * 0.91) | (yy < 14)
    co, *_ = np.linalg.lstsq(A[m], med[m], rcond=None)
    return A @ co


def key_backdrop(frames):
    """Replace only the backdrop with PAPER; person pixels stay exactly as shot.
    Per frame, pixels whose luma is close to a polynomial fit of the backdrop and that are neutral
    become paper (natural shadows farther from the fit survive). The light jacket (luma ~ backdrop)
    is protected by a static torso hull: rows span-filled between the first
    and last pixel clearly different from a polynomial fit of the backdrop, inside a shoulder-shaped
    x window (the backdrop vignette would otherwise count as person)."""
    from scipy import ndimage as ndi
    n, H, W, _ = frames.shape
    med = np.median(frames[::4], axis=0)
    ratio = np.abs(med.mean(2) / backdrop(frames) - 1)
    ys = np.arange(H)
    t = np.clip((ys - H * 0.69) / (H * 0.31), 0, 1)[:, None]
    xs = np.arange(W)[None, :]
    inwin = (xs > W * (0.19 - 0.07 * t)) & (xs < W * (0.82 + 0.07 * t))
    thr = np.where(ys < H * 0.7, 0.12, 0.04)[:, None]
    hull = ndi.binary_closing(((ratio > thr) | ((med.max(2) - med.min(2)) > 14)) & inwin, np.ones((15, 15)))
    for y in range(int(H * 0.55), H):
        x = np.flatnonzero(hull[y])
        if len(x):
            hull[y, x[0]:x[-1] + 1] = True
    hull_soft = ndi.gaussian_filter(hull.astype(float), 2.0)
    # outer margins are always backdrop: force them to paper so the clip edge disappears into the page
    ramp = lambda v, lo, hi: np.clip((v - lo) / (hi - lo), 0, 1)
    xx = np.arange(W)[None, :]
    edge = 1 - np.minimum(ramp(xx, W * 0.03, W * 0.10), ramp(W - 1 - xx, W * 0.03, W * 0.10))
    edge = np.maximum(edge, 1 - ramp(ys, 8, 20)[:, None])
    bgfit = backdrop(frames)
    paper = np.array(PAPER, float)
    out = np.empty_like(frames)
    sm = lambda x, lo, hi: (lambda u: u * u * (3 - 2 * u))(np.clip((x - lo) / (hi - lo), 0, 1))
    for i in range(n):
        f = frames[i].astype(float)
        person = np.maximum(sm(np.abs(f.mean(2) / bgfit - 1), 0.06, 0.14), sm(f.max(2) - f.min(2), 10, 24))
        m = np.maximum((1 - person) * (1 - hull_soft), edge * (1 - hull_soft))
        m = ndi.gaussian_filter(m, 0.8)[..., None]
        out[i] = (f * (1 - m) + paper * m).round().astype(np.uint8)
    return out


def feather(h, w):
    """Alpha for stills: fades left/right/top edge to paper (the page does the same with a CSS mask)."""
    x = np.minimum(np.arange(w), np.arange(w)[::-1]) / (w * 0.08)
    y = np.minimum(np.arange(h) / (h * 0.02), 1)
    return np.clip(np.minimum(x[None, :], y[:, None]), 0, 1)[..., None]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src", nargs="?", default=DEFAULT_SRC)
    ap.add_argument("--crop", default=CROP, help="W:H:X:Y")
    ap.add_argument("--poster", type=float, default=0.8, help="poster time in seconds")
    ap.add_argument("--portrait", type=float, default=6.0, help="portrait-bust time in seconds")
    a = ap.parse_args()
    out = os.path.join(ROOT, "public")
    os.makedirs(os.path.join(out, "hero"), exist_ok=True)
    tmp = tempfile.mkdtemp()

    frames, fps = read_frames(a.src, f"crop={a.crop}")
    n, H, W, _ = frames.shape
    print(f"crop={a.crop} frames={n} fps={fps}")
    proc = key_backdrop(frames)

    # ---- encode: processed frames piped in, original audio copied through (no loop blend)
    rawv = os.path.join(tmp, "v.rgb")
    proc.tofile(rawv)
    vin = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", fps, "-i", rawv, "-i", a.src]
    vf = "unsharp=5:5:0.4:5:5:0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"
    maps = ["-map", "0:v", "-map", "1:a", "-vf", vf, "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-shortest"]
    run(*vin, *maps, "-c:v", "libx264", "-crf", 16, "-preset", "slow", "-c:a", "aac", "-b:a", "96k",
        "-movflags", "+faststart", os.path.join(out, "hero/hero.mp4"))
    run(*vin, *maps, "-c:v", "libvpx-vp9", "-crf", 22, "-b:v", 0, "-c:a", "libopus", "-b:a", "80k",
        os.path.join(out, "hero/hero.webm"))

    # ---- stills
    Image.fromarray(proc[int(a.poster * fps)]).save(
        os.path.join(out, "hero/poster.webp"), quality=90)

    pw, ph = 496, 620  # 4:5 head-to-shirt crop, ~1:1 native pixels
    px, py = (W - pw) // 2, 0
    p = Image.fromarray(proc[int(a.portrait * fps)][py:py + ph, px:px + pw]).resize((480, 600), Image.LANCZOS)
    p.save(os.path.join(out, "portrait-bust.webp"), quality=88)

    person = Image.fromarray(proc[int(a.portrait * fps)]).resize((840, 630), Image.LANCZOS)
    al = feather(630, 840)
    pa = np.asarray(person, float) * al + np.array(PAPER) * (1 - al)
    og = Image.new("RGB", (1200, 630), PAPER)
    og.paste(Image.fromarray(pa.astype("uint8")), (1200 - 840 + 20, 0))
    d = ImageDraw.Draw(og)
    def font(size):
        for f in ("/System/Library/Fonts/Helvetica.ttc", "/Library/Fonts/Arial.ttf"):
            if os.path.exists(f):
                return ImageFont.truetype(f, size)
        return ImageFont.load_default()
    d.text((80, 230), "Wilson Patro", font=font(84), fill=(13, 13, 13))
    d.text((84, 340), "Lead Software Engineer", font=font(36), fill=(119, 117, 111))
    d.text((84, 392), "Backend and AI products, Bengaluru", font=font(26), fill=(119, 117, 111))
    og.save(os.path.join(out, "og.jpg"), quality=88)

    fy, fx = slice(int(H * .15), int(H * .42)), slice(int(W * .40), int(W * .60))  # face
    face = lambda x: x[:, fy, fx].reshape(-1, 3).mean(0)
    print("face mean RGB src", face(frames).round(1), "out", face(proc).round(1))
    e = np.concatenate([proc[:, 0].reshape(-1, 3), proc[:, :, 0].reshape(-1, 3), proc[:, :, -1].reshape(-1, 3)])
    print("edge mean (target paper):", e.mean(0).round(1), "min", e.min(0))
    shutil.rmtree(tmp)


if __name__ == "__main__":
    main()
