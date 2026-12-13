"""Draws the silhouette masks and renders the still images for SPOORLINE.

The masks (assets/masks/*.png) are the single source for the particle shapes:
script.js samples them in the browser, and this script samples the same files to
render the stills used when WebGL or motion is off, and the social preview.

Run from the repo root:  python3 -I tools/stills.py   (needs Pillow and numpy)
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MASKS = os.path.join(ROOT, "assets", "masks")
IMG = os.path.join(ROOT, "assets", "img")
FONT = os.path.join(ROOT, "assets", "fonts", "zilla-slab-latin-600-normal.woff2")
FONT_BODY = os.path.join(ROOT, "assets", "fonts", "karla-latin-500-normal.woff2")

MW, MH = 320, 200  # mask size; script.js reads the same files
S = 4  # supersample when drawing


# ---------------------------------------------------------------- masks
def _canvas():
    im = Image.new("L", (MW * S, MH * S), 0)
    return im, ImageDraw.Draw(im)


def _e(d, cx, cy, rx, ry, fill=255):
    d.ellipse([(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S], fill=fill)


def _line(d, pts, w, fill=255):
    d.line([(x * S, y * S) for x, y in pts], fill=fill, width=int(w * S), joint="curve")
    for x, y in (pts[0], pts[-1]):
        r = w / 2
        d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=fill)


def _bez(p0, p1, p2, p3, n=24):
    out = []
    for i in range(n + 1):
        t = i / n
        a = (1 - t) ** 3
        b = 3 * (1 - t) ** 2 * t
        c = 3 * (1 - t) * t * t
        e = t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1]))
    return out


def _poly(d, pts, fill=255):
    d.polygon([(x * S, y * S) for x, y in pts], fill=fill)


def _save(im, name):
    im = im.resize((MW, MH), Image.LANCZOS).point(lambda v: 255 if v > 110 else 0)
    im.save(os.path.join(MASKS, name), optimize=True)


def mask_elephant():
    im, d = _canvas()
    _e(d, 182, 92, 80, 50)  # body
    _e(d, 140, 78, 50, 46)  # shoulder mass
    _e(d, 98, 74, 36, 36)  # head
    _e(d, 82, 56, 18, 14)  # brow dome
    _line(d, _bez((76, 86), (58, 116), (64, 150), (54, 176)), 15)  # trunk
    _line(d, [(54, 176), (46, 172)], 9)
    for x, top, w in ((120, 120, 26), (150, 124, 25), (212, 120, 25), (240, 112, 26)):
        d.rectangle([(x - w / 2) * S, top * S, (x + w / 2) * S, 180 * S], fill=255)
        _e(d, x, 180, w / 2 + 2, 5)
    _line(d, _bez((258, 80), (268, 96), (268, 116), (264, 136)), 4)  # tail
    _e(d, 264, 138, 4, 6)
    # carve the ear and the tusk so the silhouette reads up close
    _line(d, _bez((118, 46), (150, 52), (156, 110), (124, 118)), 3, fill=0)
    _line(d, _bez((84, 104), (78, 118), (66, 124), (56, 120)), 5, fill=0)
    _e(d, 92, 64, 3.5, 3.5, fill=0)  # eye
    _save(im, "elephant.png")


def mask_leopard():
    im, d = _canvas()
    _e(d, 170, 96, 78, 20)  # long low body
    _e(d, 106, 100, 25, 22)  # chest and shoulder
    _e(d, 232, 94, 25, 22)  # haunch
    _poly(d, [(92, 84), (68, 82), (70, 106), (100, 114)])  # neck, carried low
    _e(d, 58, 92, 20, 15)  # head
    _e(d, 41, 98, 10, 8)  # muzzle
    _e(d, 60, 77, 5, 6)  # rounded ears
    _e(d, 71, 78, 5, 6)
    # legs, mid-stride
    _line(d, [(98, 114), (93, 144), (88, 170)], 12)
    _line(d, [(124, 116), (131, 146), (137, 170)], 11)
    _line(d, [(222, 110), (214, 142), (209, 170)], 13)
    _line(d, [(246, 106), (256, 140), (263, 170)], 11)
    for x in (85, 140, 206, 266):
        _e(d, x, 171, 8, 4)
    _line(d, _bez((250, 86), (292, 82), (308, 122), (296, 152)), 7)  # tail
    _line(d, [(296, 152), (306, 158)], 7)
    # rosettes: small rings carved out of the coat
    rng = np.random.default_rng(7)
    for _ in range(60):
        x = rng.uniform(96, 250)
        y = rng.uniform(80, 116)
        inside = ((x - 170) / 78) ** 2 + ((y - 96) / 20) ** 2 < 0.75 or ((x - 232) / 25) ** 2 + ((y - 94) / 22) ** 2 < 0.6
        if inside:
            r = rng.uniform(2.6, 4.0)
            d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], outline=0, width=int(1.5 * S))
    _e(d, 52, 88, 2.4, 2.0, fill=0)  # eye
    _save(im, "leopard.png")


def mask_pugmarks():
    im, d = _canvas()

    def paw(cx, cy, k, ang):
        ca, sa = math.cos(ang), math.sin(ang)

        def p(x, y):
            return cx + (x * ca - y * sa) * k, cy + (x * sa + y * ca) * k

        # main pad: a rounded, three-lobed base
        pts = []
        for i in range(60):
            t = i / 60 * 2 * math.pi
            r = 1 + 0.08 * math.cos(3 * t + math.pi)
            pts.append(p(30 * r * math.cos(t), 24 * r * math.sin(t) + (6 if math.sin(t) > 0 else 0)))
        _poly(d, pts)
        for tx, ty, rx, ry in ((-34, -30, 10, 13), (-12, -46, 10, 13), (13, -46, 10, 13), (35, -30, 10, 13)):
            x, y = p(tx, ty)
            _e(d, x, y, rx * k, ry * k)

    paw(92, 132, 1.25, -0.2)
    paw(224, 70, 1.05, -0.2)
    _save(im, "pugmarks.png")


# ---------------------------------------------------------------- scene, mirrors script.js
def road_x(z):
    return 1.2 * math.sin(z * 0.45)


def height(x, z):
    h = 0.35 * math.sin(x * 0.6 + 1.3) * math.cos(z * 0.5) + 0.18 * math.sin(x * 1.7 + z * 1.1)
    h -= 0.25 * math.exp(-((x - road_x(z)) ** 2) / 0.18)
    return h - 1.4


def terrain_pts(n, rng, amp=1.0):
    u, v = rng.random(n), rng.random(n)
    x = (u - 0.5) * 16
    z = (v - 0.5) * 10 - 1
    y = np.array([height(a, b) for a, b in zip(x, z)])
    y = -1.4 + (y + 1.4) * amp
    return np.stack([x, y, z], 1)


def mask_pts(name, n, rng, width, cx, cy):
    m = np.array(Image.open(os.path.join(MASKS, name)).convert("L"))
    ys, xs = np.nonzero(m > 128)
    idx = rng.integers(0, len(xs), n)
    h = width * MH / MW
    px = cx + ((xs[idx] + rng.random(n)) / MW - 0.5) * width
    py = cy - ((ys[idx] + rng.random(n)) / MH - 0.5) * h
    pz = (rng.random(n) - 0.5) * 0.55
    return np.stack([px, py, pz], 1)


def dust_pts(n, rng):
    x = (rng.random(n) - 0.5) * 18
    y = -1.25 + rng.random(n) ** 2 * 3.0
    z = (rng.random(n) - 0.5) * 10 - 1
    return np.stack([x, y, z], 1)


def state(i, n, rng, cx=1.6):
    shape = int(n * 0.85)
    if i == 0:
        return dust_pts(n, rng)
    if i == 1:
        return terrain_pts(n, rng)
    if i in (2, 3, 4):
        name, w, cy = {2: ("elephant.png", 6.2, 0.25), 3: ("pugmarks.png", 6.0, -0.1), 4: ("leopard.png", 6.6, 0.1)}[i]
        g = terrain_pts(n - shape, rng, 0.4)
        return np.concatenate([mask_pts(name, shape, rng, w, cx, cy), g])
    # route
    t = terrain_pts(int(n * 0.75), rng, 0.8)
    m = n - len(t)
    z = 2.5 - rng.random(m) * 8.5
    x = np.array([road_x(a) for a in z]) + (rng.random(m) - 0.5) * 0.08
    y = np.array([height(a, b) for a, b in zip(x, z)]) * 0.8 - 1.4 * 0.2 + 0.06
    return np.concatenate([t, np.stack([x, y, z], 1)])


GROUND = np.array([0x15, 0x10, 0x0B], float) / 255
OCHRE = np.array([0xD9, 0x99, 0x3A], float) / 255
BONE = np.array([0xF2, 0xE8, 0xD7], float) / 255


def render(pts, w, h, out, cam=(0, 1.6, 8.5), look=(0, -0.6, 0), fov=40, size=1.0, bright=None, quality=82):
    cam = np.array(cam, float)
    look = np.array(look, float)
    f = look - cam
    f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    rel = pts - cam
    xc, yc, zc = rel @ r, rel @ u, rel @ f
    keep = zc > 0.3
    k = 1 / math.tan(math.radians(fov) / 2)
    sx = (xc[keep] / zc[keep] * k * (h / w)) * 0.5 * w + w / 2
    sy = -(yc[keep] / zc[keep] * k) * 0.5 * h + h / 2
    depth = zc[keep]
    rng = np.random.default_rng(3)
    mix = rng.random(len(sx))
    col = OCHRE[None] * (1 - mix[:, None] * 0.55) + BONE[None] * (mix[:, None] * 0.55)
    if bright is not None:
        b = bright[keep]
        col[b] = BONE
    acc = np.zeros((h, w, 3))
    alpha = np.zeros((h, w))
    rad = np.clip(size * h / 380 * (9 / depth), 0.9, 5.5)
    a = np.clip(1.5 - depth / 14, 0.35, 1.0)
    for x, y, rr, c, aa in zip(sx, sy, rad, col, a):
        x0, x1 = int(x - rr - 1), int(x + rr + 2)
        y0, y1 = int(y - rr - 1), int(y + rr + 2)
        if x1 < 0 or y1 < 0 or x0 >= w or y0 >= h:
            continue
        x0, y0 = max(x0, 0), max(y0, 0)
        x1, y1 = min(x1, w), min(y1, h)
        gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
        dd = np.sqrt((gx - x) ** 2 + (gy - y) ** 2) / rr
        wgt = np.clip(1 - dd, 0, 1) ** 1.5 * aa
        acc[y0:y1, x0:x1] += wgt[..., None] * c
        alpha[y0:y1, x0:x1] += wgt
    colr = np.clip(acc / np.maximum(alpha[..., None], 1e-6), 0, 1)
    alpha = np.clip(alpha, 0, 1)
    img = GROUND[None, None] * (1 - alpha[..., None]) + colr * alpha[..., None]
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    if out:
        im.save(out, quality=quality, method=6)
    return im


def main():
    os.makedirs(MASKS, exist_ok=True)
    os.makedirs(IMG, exist_ok=True)
    mask_elephant()
    mask_leopard()
    mask_pugmarks()
    if "--masks" in sys.argv:
        return
    rng = np.random.default_rng(11)
    n = 9000
    # hero still: dust settling onto the ground
    hero = np.concatenate([dust_pts(n // 2, rng), terrain_pts(n // 2, rng)])
    for wdt, hgt in ((1600, 1000), (800, 500)):
        render(hero, wdt, hgt, os.path.join(IMG, f"scene-poster-{wdt}.webp"))
    # one still per station, centred so they work stacked on any width
    for i in range(1, 6):
        pts = state(i, n, rng, cx=0)
        bright = None
        if i == 5:
            bright = np.zeros(n, bool)
            bright[int(n * 0.75):] = True
        for wdt, hgt in ((1200, 800), (600, 400)):
            render(pts, wdt, hgt, os.path.join(IMG, f"station-{i}-{wdt}.webp"), bright=bright,
                   look=(0, -0.3, 0) if i in (2, 3, 4) else (0, -0.6, 0))
    # social preview 1200x630 with the brand set in its own type
    base = render(state(2, 12000, rng, cx=2.6), 1200, 630, None, look=(0, -0.2, 0))
    d = ImageDraw.Draw(base)
    big = ImageFont.truetype(FONT, 96)
    small = ImageFont.truetype(FONT_BODY, 30)
    d.text((72, 210), "SPOORLINE", font=big, fill=(0xF2, 0xE8, 0xD7))
    d.text((76, 330), "Dry-zone game drives that read the dust", font=small, fill=(0xD9, 0x99, 0x3A))
    d.text((76, 520), "A Compass Digital portfolio concept", font=ImageFont.truetype(FONT_BODY, 22), fill=(0xCD, 0xB9, 0x9C))
    base.save(os.path.join(ROOT, "assets", "og.jpg"), quality=84, optimize=True)


if __name__ == "__main__":
    main()
