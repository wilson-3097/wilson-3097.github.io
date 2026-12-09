#!/usr/bin/env python3
"""Cut the user-approved avatar PNG out of its white backdrop and write the ID-card portrait (480x600 webp, alpha).
Usage: scripts/.venv-cv/bin/python scripts/avatar-portrait.py AVATAR.png public/portrait-bust.webp"""
import sys, cv2, numpy as np
src, out = sys.argv[1:3]
im = cv2.imread(src)
h, w = im.shape[:2]
k = w / 2576  # crop box was measured on a 2576px wide view
x0, x1, y1 = int(870 * k), int(1770 * k), int(1125 * k)
im = im[0:y1, x0:x1]
mask = (im.min(axis=2) > 238).astype(np.uint8) * 255  # near-white
ff = mask.copy()
fm = np.zeros((ff.shape[0] + 2, ff.shape[1] + 2), np.uint8)
for p in [(0, 0), (ff.shape[1] - 1, 0)]:  # flood from the top corners only: stays outside the figure
    if ff[p[1], p[0]]: cv2.floodFill(ff, fm, p, 128)
bg = (ff == 128).astype(np.uint8) * 255
bg = cv2.morphologyEx(bg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
alpha = 255 - cv2.GaussianBlur(bg, (0, 0), 1.2)
alpha = np.where(bg == 255, 0, alpha).astype(np.uint8)
rgba = cv2.cvtColor(im, cv2.COLOR_BGR2BGRA); rgba[..., 3] = alpha
rgba = cv2.resize(rgba, (480, 600), interpolation=cv2.INTER_AREA)
cv2.imwrite(out, rgba, [cv2.IMWRITE_WEBP_QUALITY, 92])
