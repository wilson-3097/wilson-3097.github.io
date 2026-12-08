#!/usr/bin/env python3
"""Paint the gold lapel badge out of every frame (needs opencv-python; run with a Python that has cv2).

Usage: python3 scripts/clean-badge.py FRAMES_DIR OUT_DIR
Finds the badge per frame by colour (saturated gold/red, not green) inside a window around where it
sits on the 1280x720 source, grows the mask a few pixels and fills it with cv2.inpaint (Telea).
"""
import glob, os, sys
from multiprocessing import Pool
import cv2, numpy as np

X0, X1, Y0, Y1 = 690, 810, 470, 600  # search window: the badge breathes a few px

def clean(args):
    src, dst = args
    img = cv2.imread(src)
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    h, s = hsv[..., 0], hsv[..., 1]
    m = np.zeros(h.shape, np.uint8)
    win = (s > 60) & ((h < 35) | (h > 150))  # gold / orange / red; blazer, shirt and skin-free window
    m[Y0:Y1, X0:X1] = win[Y0:Y1, X0:X1]
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    cnt, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    big = np.zeros_like(m)
    if cnt:
        c = max(cnt, key=cv2.contourArea)
        if cv2.contourArea(c) > 300:
            cv2.drawContours(big, [c], -1, 255, -1)
    big = cv2.dilate(big, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    out = cv2.inpaint(img, big, 6, cv2.INPAINT_TELEA).astype(np.float32)
    # inpainting is smooth: put a little luma grain back (fixed seed, soft-edged) so it reads as fabric
    noise = cv2.GaussianBlur(np.random.default_rng(1).normal(0, 1, big.shape).astype(np.float32), (0, 0), 0.8)[..., None]
    noise *= 1.6 / noise.std()
    soft = cv2.GaussianBlur(big.astype(np.float32) / 255, (0, 0), 2.5)[..., None]
    cv2.imwrite(dst, np.clip(out + noise * soft, 0, 255).astype(np.uint8))

if __name__ == "__main__":
    fr, out = sys.argv[1:3]
    os.makedirs(out, exist_ok=True)
    jobs = [(f, os.path.join(out, os.path.basename(f))) for f in sorted(glob.glob(fr + "/*.png"))]
    with Pool(4) as p:
        p.map(clean, jobs)
    print(len(jobs), "frames cleaned")
