"""Sculpts the 3D dot forms for SPOORLINE: an Asian elephant, a leopard and a patch of pugmarks.

Each form is a signed distance field built from smooth-joined ellipsoids and tapered capsules.
Points are sampled on its surface and given a baked shade (key light, wrap, rim, occlusion,
skin detail, rosettes). Output: assets/forms/<name>.bin = uint32 count, then per point
int16 x, y, z (units / 4096) and uint8 shade. Points are shuffled so any prefix is an even sample.

Run: python3 tools/forms.py [--preview]
"""
import math
import os
import struct
import sys

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "forms")
COUNT = 12000
SCALE = 4096


# ---------------------------------------------------------------- SDF pieces (vectorised over p: (M, 3))
def ellipsoid(p, c, r):
    q = (p - np.asarray(c, float)) / np.asarray(r, float)
    k0 = np.linalg.norm(q, axis=1)
    k1 = np.linalg.norm(q / np.asarray(r, float), axis=1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)


def capsule(p, a, b, ra, rb):
    a, b = np.asarray(a, float), np.asarray(b, float)
    ba = b - a
    t = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1)
    d = np.linalg.norm(p - (a + t[:, None] * ba), axis=1)
    return d - (ra + (rb - ra) * t)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def bezier(pts, n):
    pts = np.asarray(pts, float)
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2, p3 = pts
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3


def tube(p, pts, r0, r1, k=0.04):
    d = None
    n = len(pts)
    for i in range(n - 1):
        ra = r0 + (r1 - r0) * i / (n - 1)
        rb = r0 + (r1 - r0) * (i + 1) / (n - 1)
        s = capsule(p, pts[i], pts[i + 1], ra, rb)
        d = s if d is None else smin(d, s, k)
    return d


# ---------------------------------------------------------------- the elephant (Sri Lankan: domed head, small ears, no tusks)
TRUNK = bezier([(2.12, 1.72, 0), (2.4, 1.1, 0), (2.18, 0.45, 0.02), (2.46, 0.2, 0.06)], 14)
TAIL = bezier([(-1.55, 1.85, 0), (-1.78, 1.55, 0), (-1.74, 1.15, 0.02), (-1.72, 0.92, 0.03)], 7)


def elephant(p):
    d = ellipsoid(p, (0.0, 1.58, 0), (1.32, 0.82, 0.78))
    d = smin(d, ellipsoid(p, (-0.15, 1.92, 0), (1.0, 0.52, 0.6)), 0.25)       # convex back
    d = smin(d, ellipsoid(p, (-1.0, 1.5, 0), (0.62, 0.76, 0.7)), 0.2)         # rump
    d = smin(d, ellipsoid(p, (0.9, 1.48, 0), (0.62, 0.78, 0.66)), 0.2)        # chest
    d = smin(d, ellipsoid(p, (0.05, 1.05, 0), (0.95, 0.4, 0.62)), 0.25)       # belly
    head = ellipsoid(p, (1.7, 2.0, 0), (0.62, 0.66, 0.52))
    head = smin(head, ellipsoid(p, (1.66, 2.52, 0.19), (0.27, 0.22, 0.22)), 0.12)  # twin dome
    head = smin(head, ellipsoid(p, (1.66, 2.52, -0.19), (0.27, 0.22, 0.22)), 0.12)
    head = smin(head, ellipsoid(p, (1.95, 1.6, 0), (0.4, 0.38, 0.4)), 0.15)     # cheeks
    head = smin(head, ellipsoid(p, (2.12, 1.85, 0), (0.24, 0.42, 0.3)), 0.15)   # brow to trunk
    d = smin(d, head, 0.22)
    d = smin(d, tube(p, TRUNK, 0.21, 0.075), 0.12)
    for s in (1, -1):
        ear = ellipsoid(p, (1.3, 1.86, 0.64 * s), (0.44, 0.6, 0.07))
        d = smin(d, ear, 0.06)
    legs = [((0.85, 1.3, 0.36), (0.98, 0.06, 0.38)), ((0.8, 1.3, -0.36), (0.72, 0.06, -0.38)),
            ((-0.92, 1.3, 0.36), (-1.02, 0.06, 0.37)), ((-0.9, 1.3, -0.36), (-0.78, 0.06, -0.37))]
    for a, b in legs:
        d = smin(d, capsule(p, a, b, 0.29, 0.24), 0.14)
        d = smin(d, ellipsoid(p, (b[0], 0.1, b[2]), (0.28, 0.11, 0.28)), 0.08)
    d = smin(d, tube(p, TAIL, 0.06, 0.04, 0.03), 0.05)
    return d


def elephant_detail(p, n):
    eye = np.zeros(len(p))
    for s in (1, -1):
        eye += np.exp(-np.sum((p - (2.02, 2.06, 0.4 * s)) ** 2, 1) / 0.003)
    rings = 0.5 + 0.5 * np.sin(p[:, 1] * 70 + np.sin(p[:, 0] * 9) * 2)      # skin creases
    on_trunk = np.exp(-np.min(np.linalg.norm(p[:, None, :2] - TRUNK[None, :, :2], axis=2), axis=1) ** 2 / 0.06)
    legs = np.clip((1.1 - p[:, 1]) / 0.6, 0, 1)
    crease = 1 - 0.22 * rings * np.clip(on_trunk + legs * 0.7, 0, 1)
    tail_tuft = np.exp(-np.sum((p - (-1.72, 0.88, 0.03)) ** 2, 1) / 0.004)
    ear = np.clip((np.abs(p[:, 2]) - 0.6) / 0.06, 0, 1) * (1 - np.clip((np.abs(p[:, 0] - 1.3) - 0.3) / 0.1, 0, 1)) * np.exp(-((p[:, 0] - 1.32) ** 2) / 0.3)
    crease *= 1 - 0.25 * ear
    return np.clip(crease * (1 - 0.8 * np.clip(eye, 0, 1)) * (1 - 0.5 * np.clip(tail_tuft, 0, 1)), 0, 1)


# ---------------------------------------------------------------- the leopard (walking, low, long tail)
LTAIL = bezier([(-0.98, 0.86, 0), (-1.5, 0.62, 0.05), (-1.82, 0.12, 0.1), (-2.1, 0.32, 0.12)], 10)


def leopard(p):
    d = capsule(p, (-0.72, 0.76, 0), (0.5, 0.82, 0), 0.27, 0.31)
    d = smin(d, ellipsoid(p, (0.42, 0.98, 0), (0.28, 0.16, 0.2)), 0.12)     # shoulder blades
    d = smin(d, ellipsoid(p, (-0.72, 0.84, 0), (0.3, 0.22, 0.25)), 0.12)    # haunch
    d = smin(d, capsule(p, (0.52, 0.86, 0), (0.92, 0.98, 0), 0.2, 0.16), 0.1)  # neck
    head = ellipsoid(p, (1.02, 1.0, 0), (0.22, 0.19, 0.19))
    head = smin(head, ellipsoid(p, (1.2, 0.93, 0), (0.12, 0.09, 0.11)), 0.07)  # muzzle
    for s in (1, -1):
        head = smin(head, ellipsoid(p, (0.95, 1.18, 0.12 * s), (0.05, 0.07, 0.04)), 0.03)
    d = smin(d, head, 0.08)
    # front legs, the near one stepping forward
    d = smin(d, capsule(p, (0.5, 0.72, 0.15), (0.66, 0.1, 0.16), 0.12, 0.075), 0.08)
    d = smin(d, capsule(p, (0.46, 0.72, -0.15), (0.38, 0.06, -0.16), 0.12, 0.075), 0.08)
    d = smin(d, ellipsoid(p, (0.7, 0.07, 0.16), (0.1, 0.05, 0.08)), 0.04)
    d = smin(d, ellipsoid(p, (0.42, 0.04, -0.16), (0.1, 0.045, 0.08)), 0.04)
    # hind legs, bent at the hock
    for s, back in ((1, -0.1), (-1, 0.08)):
        knee = (-0.5 + back, 0.36, 0.15 * s)
        d = smin(d, capsule(p, (-0.7, 0.72, 0.14 * s), knee, 0.17, 0.1), 0.1)
        foot = (-0.66 + back, 0.05, 0.16 * s)
        d = smin(d, capsule(p, knee, foot, 0.085, 0.07), 0.05)
        d = smin(d, ellipsoid(p, (foot[0] + 0.05, 0.04, foot[2]), (0.1, 0.045, 0.08)), 0.04)
    d = smin(d, tube(p, LTAIL, 0.07, 0.05, 0.03), 0.05)
    return d


def worley(p, cell):
    q = p / cell
    base = np.floor(q)
    best = np.full(len(p), 9.0)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                c = base + (dx, dy, dz)
                h = np.sin(c @ np.array([127.1, 311.7, 74.7])) * 43758.5453
                jit = np.stack([h % 1, (h * 1.37) % 1, (h * 1.71) % 1], 1)
                best = np.minimum(best, np.linalg.norm(q - (c + jit), axis=1))
    return best


def leopard_detail(p, n):
    f = worley(p, 0.1)
    ring = np.exp(-((f - 0.4) ** 2) / 0.02)                                    # rosette rims
    small = np.exp(-(f ** 2) / 0.02)                                           # solid spots
    head_or_leg = np.clip((np.linalg.norm(p - (1.05, 0.98, 0), axis=1) < 0.3) + (p[:, 1] < 0.45), 0, 1)
    spot = np.where(head_or_leg > 0, small, ring * 0.95)
    belly = np.clip(-n[:, 1], 0, 1) ** 1.5
    albedo = 1 - 0.9 * np.clip(spot * 1.3, 0, 1) * (1 - 0.6 * belly)
    eye = np.zeros(len(p))
    for s in (1, -1):
        eye += np.exp(-np.sum((p - (1.17, 1.04, 0.1 * s)) ** 2, 1) / 0.0012)
    tail_tip = np.exp(-np.sum((p - LTAIL[-1]) ** 2, 1) / 0.006)
    return np.clip(albedo * (1 - 0.85 * np.clip(eye + tail_tip, 0, 1)) + belly * 0.15, 0, 1)


# ---------------------------------------------------------------- pugmarks pressed into dust
def paw_field(x, z):
    """Depth of the prints at (x, z), a leopard trail of four prints."""
    d = np.zeros_like(x)
    prints = [(-1.3, -0.25, 0.2), (-0.35, 0.3, 0.1), (0.6, -0.22, 0.25), (1.55, 0.32, 0.12)]
    for cx, cz, ang in prints:
        ca, sa = math.cos(ang), math.sin(ang)
        u = (x - cx) * ca - (z - cz) * sa
        v = (x - cx) * sa + (z - cz) * ca
        u, v = u / 1.35, v / 1.35
        pad = np.exp(-((u / 0.2) ** 2 + ((v + 0.06) / 0.16) ** 2) ** 2)
        d = np.maximum(d, pad)
        for tx, tz in ((-0.16, 0.2), (-0.06, 0.28), (0.06, 0.28), (0.16, 0.2)):
            d = np.maximum(d, np.exp(-(((u - tx) / 0.065) ** 2 + ((v - tz) / 0.075) ** 2) ** 2))
    return d


def pugmarks(rng, n):
    x = (rng.random(n * 2) - 0.5) * 4.4
    z = (rng.random(n * 2) - 0.5) * 2.2
    keep = (x / 2.2) ** 2 + (z / 1.1) ** 2 < 1
    x, z = x[keep][:n], z[keep][:n]
    depth = paw_field(x, z)
    grain = 0.012 * np.sin(x * 31) * np.sin(z * 27)
    y = -0.16 * depth + grain
    e = 0.01
    dx = (-0.16 * (paw_field(x + e, z) - paw_field(x - e, z))) / (2 * e)
    dz = (-0.16 * (paw_field(x, z + e) - paw_field(x, z - e))) / (2 * e)
    nrm = np.stack([-dx, np.ones_like(x), -dz], 1)
    nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
    L = np.array([-0.7, 0.45, 0.25])
    L /= np.linalg.norm(L)
    lit = np.clip(nrm @ L, 0, 1)
    edge = np.clip((np.sqrt((x / 2.2) ** 2 + (z / 1.1) ** 2) - 0.7) / 0.3, 0, 1)
    shade = (0.2 + 0.9 * lit ** 1.4) * (1 - 0.45 * depth) * (1 - 0.6 * edge)
    pts = np.stack([x, y, z], 1)
    return pts, np.clip(shade, 0, 1)


# ---------------------------------------------------------------- surface sampling and shading
def grad(fn, p, e=1e-3):
    g = np.zeros_like(p)
    for i in range(3):
        o = np.zeros(3)
        o[i] = e
        g[:, i] = fn(p + o) - fn(p - o)
    return g / (2 * e)


def sample_surface(fn, lo, hi, n, rng):
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    got = []
    total = 0
    while total < n * 1.6:
        p = lo + rng.random((400000, 3)) * (hi - lo)
        d = fn(p)
        p = p[np.abs(d) < 0.05]
        for _ in range(3):
            g = grad(fn, p)
            gl = np.linalg.norm(g, axis=1, keepdims=True)
            p = p - fn(p)[:, None] * g / np.maximum(gl, 1e-6) ** 2
        p = p[np.abs(fn(p)) < 0.004]
        got.append(p)
        total += len(p)
    p = np.concatenate(got)
    # thin to an even density with a jittered voxel grid
    vox = 0.018
    key = np.floor((p + rng.random(3) * vox) / vox).astype(np.int64)
    _, first = np.unique(key[:, 0] * 73856093 ^ key[:, 1] * 19349663 ^ key[:, 2] * 83492791, return_index=True)
    p = p[first]
    rng.shuffle(p)
    return p[:n] if len(p) >= n else p[rng.integers(0, len(p), n)]


def shade(fn, p, detail):
    n = grad(fn, p)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6)
    L = np.array([0.5, 0.7, 0.5])
    L /= np.linalg.norm(L)
    wrap = np.clip((n @ L + 0.25) / 1.25, 0, 1)
    rim = np.clip(1 - np.abs(n[:, 2]), 0, 1) ** 3 * np.clip(n[:, 1] + 0.6, 0, 1)
    ao = np.clip(fn(p + n * 0.12) / 0.12, 0, 1) ** 0.8
    ao *= np.clip(fn(p + n * 0.3) / 0.3, 0, 1) ** 0.4
    ground = np.clip(p[:, 1] / 0.5, 0.55, 1)                                   # darker where it meets the ground
    s = (0.14 + 0.9 * wrap ** 1.15 + 0.4 * rim) * ao ** 0.8 * ground
    return np.clip(s * detail(p, n), 0, 1)


def write(name, pts, sh, centre):
    sh = np.clip(sh / np.percentile(sh, 92), 0, 1) ** 0.8  # expose: the lit side reaches full brightness
    pts = pts - np.asarray(centre, float)
    q = np.clip(np.round(pts * SCALE), -32767, 32767).astype("<i2")
    s = np.clip(np.round(sh * 255), 0, 255).astype("u1")
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name + ".bin"), "wb") as f:
        f.write(struct.pack("<I", len(pts)))
        f.write(q.tobytes())
        f.write(s.tobytes())
    print(name, len(pts), "points", os.path.getsize(os.path.join(OUT, name + ".bin")), "bytes")


def build():
    rng = np.random.default_rng(20261213)
    p = sample_surface(elephant, (-2.0, -0.05, -1.0), (2.8, 2.9, 1.0), COUNT, rng)
    write("elephant", p, shade(elephant, p, elephant_detail), (0.2, 0.0, 0))
    p = sample_surface(leopard, (-2.3, -0.05, -0.5), (1.45, 1.35, 0.5), COUNT, rng)
    write("leopard", p, shade(leopard, p, leopard_detail), (-0.3, 0.0, 0))
    p, s = pugmarks(rng, COUNT)
    write("pugmarks", p, s, (0, 0, 0))


def read(name):
    with open(os.path.join(OUT, name + ".bin"), "rb") as f:
        n = struct.unpack("<I", f.read(4))[0]
        pts = np.frombuffer(f.read(n * 6), "<i2").reshape(n, 3).astype(float) / SCALE
        sh = np.frombuffer(f.read(n), "u1").astype(float) / 255
    return pts, sh


if __name__ == "__main__":
    build()
