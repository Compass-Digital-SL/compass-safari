"""Renders the still images for SPOORLINE from the same dot data the 3D scene uses.

The sculpted forms (assets/forms/*.bin, made by tools/forms.py) and the terrain below mirror
script.js. The stills are shown when WebGL or motion is off, and one is the social preview.

Run from the repo root:  python3 -I tools/forms.py && python3 -I tools/stills.py   (needs Pillow and numpy)
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forms import read  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "assets", "img")
FONT = os.path.join(ROOT, "assets", "fonts", "zilla-slab-latin-600-normal.woff2")
FONT_BODY = os.path.join(ROOT, "assets", "fonts", "karla-latin-500-normal.woff2")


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
    slope = y - np.array([height(a - 0.2, b + 0.2) for a, b in zip(x, z)])
    sh = 0.42 + 0.3 * rng.random(n) + 0.35 * slope
    y = -1.4 + (y + 1.4) * amp
    return np.stack([x, y, z], 1), sh


def form_pts(name, n, rng, c, k, tilt=0.0, spin=0.0):
    """Mirrors shape() in script.js: the form, then a disc of ground under it."""
    p, sh = read(name)
    p, sh = p[:n] * k, sh[:n].copy()
    m = len(p)
    rest = int(round(m / 0.85)) - m
    r = 2.6 * k * np.sqrt(rng.random(rest))
    a = rng.random(rest) * math.tau
    disc = np.stack([np.cos(a) * r, (rng.random(rest) - 0.5) * 0.04 * k, np.sin(a) * r * 0.75], 1)
    dsh = (0.25 + 0.3 * rng.random(rest)) * (1 - 0.6 * (r / (2.6 * k)) ** 2)
    p = np.concatenate([p, disc])
    sh = np.concatenate([sh, dsh])
    ct, st = math.cos(tilt), math.sin(tilt)
    p = np.stack([p[:, 0], p[:, 1] * ct - p[:, 2] * st, p[:, 1] * st + p[:, 2] * ct], 1)
    cs, ss = math.cos(spin), math.sin(spin)
    p = np.stack([p[:, 0] * cs + p[:, 2] * ss, p[:, 1], -p[:, 0] * ss + p[:, 2] * cs], 1)
    return p + np.asarray(c, float), sh


def dust_pts(n, rng):
    x = (rng.random(n) - 0.5) * 18
    y = -1.25 + rng.random(n) ** 2 * 3.0
    z = (rng.random(n) - 0.5) * 10 - 1
    return np.stack([x, y, z], 1), 0.5 + 0.4 * rng.random(n)


# the mobile layouts of script.js, centred, so the stills work stacked on any width
FORMS = {2: ("elephant", (0.3, -1.45, -0.2), 1.2, 0.0, -0.35),
         3: ("pugmarks", (0, -1.0, 2.0), 1.25, 0.55, -0.1),
         4: ("leopard", (0.4, -1.45, 1.4), 1.6, 0.0, -0.3)}


def state(i, n, rng):
    if i == 0:
        return dust_pts(n, rng)
    if i == 1:
        return terrain_pts(n, rng)
    if i in FORMS:
        name, c, k, tilt, spin = FORMS[i]
        return form_pts(name, int(n * 0.85), rng, c, k, tilt, spin)
    t, tsh = terrain_pts(int(n * 0.75), rng, 0.8)
    m = n - len(t)
    z = 2.5 - rng.random(m) * 8.5
    x = np.array([road_x(a) for a in z]) + (rng.random(m) - 0.5) * 0.08
    y = np.array([height(a, b) for a, b in zip(x, z)]) * 0.8 - 1.4 * 0.2 + 0.06
    return np.concatenate([t, np.stack([x, y, z], 1)]), np.concatenate([tsh, 0.85 + 0.15 * rng.random(m)])


GROUND = np.array([0x15, 0x10, 0x0B], float) / 255
OCHRE = np.array([0xD9, 0x99, 0x3A], float) / 255
BONE = np.array([0xF2, 0xE8, 0xD7], float) / 255


def render(pts, sh, w, h, out, cam=(0, 1.6, 8.5), look=(0, -0.6, 0), fov=40, size=1.0, quality=82):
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
    order = np.argsort(-zc[keep])
    sx = ((xc[keep] / zc[keep] * k * (h / w)) * 0.5 * w + w / 2)[order]
    sy = (-(yc[keep] / zc[keep] * k) * 0.5 * h + h / 2)[order]
    depth = zc[keep][order]
    s = np.clip(sh[keep][order], 0, 1)
    rng = np.random.default_rng(3)
    mix = rng.random(len(sx))
    base = OCHRE[None] * (0.35 + 0.75 * s[:, None])
    t = (s * s * (0.35 + mix * 0.35))[:, None]
    col = np.clip(base * (1 - t) + BONE[None] * t, 0, 1)
    acc = np.zeros((h, w, 3))
    alpha = np.zeros((h, w))
    rad = np.clip(size * h / 380 * (9 / depth), 0.9, 5.5) * 1.35
    a = np.clip(1.5 - depth / 14, 0.32, 1.0) * (0.22 + 0.78 * s)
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
        acc[y0:y1, x0:x1] = acc[y0:y1, x0:x1] * (1 - wgt[..., None]) + wgt[..., None] * c
        alpha[y0:y1, x0:x1] = alpha[y0:y1, x0:x1] * (1 - wgt) + wgt
    img = GROUND[None, None] * (1 - alpha[..., None]) + acc
    im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    if out:
        im.save(out, quality=quality, method=6)
    return im


def main():
    os.makedirs(IMG, exist_ok=True)
    rng = np.random.default_rng(11)
    n = 12000
    # hero still: dust settling onto the ground
    d, dsh = dust_pts(n // 2, rng)
    t, tsh = terrain_pts(n // 2, rng)
    hero, hsh = np.concatenate([d, t]), np.concatenate([dsh, tsh])
    for wdt, hgt in ((1600, 1000), (800, 500)):
        render(hero, hsh, wdt, hgt, os.path.join(IMG, f"scene-poster-{wdt}.webp"))
    for i in range(1, 6):
        pts, sh = state(i, n, rng)
        for wdt, hgt in ((1200, 800), (600, 400)):
            render(pts, sh, wdt, hgt, os.path.join(IMG, f"station-{i}-{wdt}.webp"),
                   look=(0, -0.3, 0) if i in FORMS else (0, -0.6, 0))
    # social preview 1200x630: the elephant on the right, the brand in its own type
    pts, sh = form_pts("elephant", 12000, rng, (2.6, -1.45, -0.4), 1.12, 0.0, -0.3)
    base = render(pts, sh, 1200, 630, None, look=(0, -0.2, 0))
    d = ImageDraw.Draw(base)
    big = ImageFont.truetype(FONT, 96)
    small = ImageFont.truetype(FONT_BODY, 30)
    d.text((72, 210), "SPOORLINE", font=big, fill=(0xF2, 0xE8, 0xD7))
    d.text((76, 330), "Dry-zone game drives that read the dust", font=small, fill=(0xD9, 0x99, 0x3A))
    d.text((76, 520), "A Compass Digital portfolio concept", font=ImageFont.truetype(FONT_BODY, 22), fill=(0xCD, 0xB9, 0x9C))
    base.save(os.path.join(ROOT, "assets", "og.jpg"), quality=84, optimize=True)


if __name__ == "__main__":
    main()
