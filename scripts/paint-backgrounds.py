"""
Paints the site's backgrounds into public/art/.

Hand-painted animation put inked characters over gouache paintings. The
characters here are cut from the sample story's pictures; this script makes
the paintings. Each one starts as a flat drawing (sky, moon, roofs), which is
then repainted with thousands of brush strokes, big to small, and part of the
drawing is kept under them: gouache, smooth and flat with a visible hand.

    python -m venv .paint && .paint/Scripts/pip install pillow numpy opencv-python-headless
    .paint/Scripts/python scripts/paint-backgrounds.py            # all of them
    .paint/Scripts/python scripts/paint-backgrounds.py night town # just these

Colors are at the top of each function. Same seed, same painting.
"""

import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public" / "art"


def rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) for i in (0, 2, 4)], np.float32)


# ── The brush ────────────────────────────────────────────────────────────


def brushes(length, width, rng, angles=24, kinds=4):
    """Stroke stamps: streaky along the length, ragged where the brush lifts."""
    out = []
    size = int(np.hypot(length, width)) + 6
    c = size / 2
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    for k in range(kinds):
        bristle = cv2.GaussianBlur(rng.random((1, 64)).astype(np.float32), (0, 0), 1.0)[0]
        bristle = (bristle - bristle.min()) / (np.ptp(bristle) + 1e-6)
        ends = cv2.GaussianBlur(rng.random((1, 64)).astype(np.float32), (0, 0), 1.6)[0]
        ends = (ends - ends.min()) / (np.ptp(ends) + 1e-6)
        row = []
        for a in range(angles):
            t = np.pi * a / angles
            u = (xx - c) * np.cos(t) + (yy - c) * np.sin(t)
            v = -(xx - c) * np.sin(t) + (yy - c) * np.cos(t)
            v = v + 0.06 * length * np.sin(u / length * 3 + k)  # a slight bow
            idx = np.clip(((v / width) + 0.5) * 63, 0, 63).astype(int)
            half = length / 2 * (0.68 + 0.32 * ends[idx])
            alpha = np.clip((half - np.abs(u)) / 3, 0, 1) * np.clip((width / 2 - np.abs(v)) / 1.5, 0, 1)
            row.append((alpha * (0.6 + 0.4 * bristle[idx])).astype(np.float32))
        out.append(row)
    return out


def repaint(ref, alpha=None, passes=((150, 44, 1.5), (74, 22, 1.7), (30, 9, 1.4)), flow=0.0, jitter=5, keep_drawing=0.5, seed=1):
    """
    Repaint `ref` (float RGB) in strokes. `passes` are (length, width,
    coverage). Later passes go mostly where the drawing has detail. With
    `alpha`, only that shape is painted and the result is RGBA.
    """
    rng = np.random.default_rng(seed)
    h, w = ref.shape[:2]
    gray = cv2.GaussianBlur(cv2.cvtColor(ref.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32), (0, 0), 4)
    shape = alpha if alpha is not None else np.ones((h, w), np.float32)
    guide = gray + cv2.GaussianBlur(shape, (0, 0), 4) * 120
    gx, gy = cv2.Sobel(guide, cv2.CV_32F, 1, 0), cv2.Sobel(guide, cv2.CV_32F, 0, 1)
    edge = np.hypot(gx, gy)
    # Strokes follow edges; open areas follow a slow swirl.
    swirl = cv2.resize(rng.normal(0, 0.5, (4, 6)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) + flow
    along = np.arctan2(gy, gx) + np.pi / 2
    angle = np.where(edge > 6, along, swirl)

    pad = 160
    color = cv2.copyMakeBorder(ref.astype(np.float32), pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    under = cv2.GaussianBlur(color, (0, 0), 6)
    canvas = under.copy() if alpha is None else color.copy()
    cover = np.zeros(canvas.shape[:2], np.float32)

    for i, (length, width, density) in enumerate(passes):
        stamps = brushes(length, width, rng)
        r = stamps[0][0].shape[0] // 2
        n = int(density * w * h / (length * width * 0.62))
        xs, ys = rng.integers(0, w, n), rng.integers(0, h, n)
        if i > 0:
            keep = rng.random(n) < np.clip(edge[ys, xs] / 26, 0.12 if i == 1 else 0.02, 1)
            # Detail passes put back the strokes they lost, on the edges.
            ey, ex = np.where(edge > 14)
            if len(ey):
                pick = rng.integers(0, len(ey), int(min(n, len(ey) / (width * width * 0.5))))
                xs, ys = np.r_[xs[keep], ex[pick]], np.r_[ys[keep], ey[pick]]
            else:
                xs, ys = xs[keep], ys[keep]
        inside = shape[ys, xs] > 0.5
        for x, y in zip(xs[inside], ys[inside]):
            a = int(round((angle[y, x] + rng.normal(0, 0.14)) / np.pi * 24)) % 24
            stamp = stamps[rng.integers(0, 4)][a]
            s = stamp.shape[0]
            y0, x0 = y + pad - r, x + pad - r
            tone = ref[y, x] + rng.normal(0, jitter) + rng.normal(0, jitter * 0.45, 3)
            region = canvas[y0 : y0 + s, x0 : x0 + s]
            region += stamp[..., None] * (tone - region)
            if alpha is not None:
                c = cover[y0 : y0 + s, x0 : x0 + s]
                np.maximum(c, np.minimum(1, stamp * 1.7), out=c)

    drawing = cv2.GaussianBlur(ref.astype(np.float32), (0, 0), 1.1)
    painted = canvas[pad:-pad, pad:-pad] * (1 - keep_drawing) + drawing * keep_drawing
    rgb8 = np.clip(painted, 0, 255).astype(np.uint8)
    if alpha is None:
        return Image.fromarray(rgb8)
    cov = np.maximum(cover[pad:-pad, pad:-pad] * cv2.dilate(alpha, np.ones((7, 7), np.uint8)), cv2.erode(alpha, np.ones((9, 9), np.uint8)))
    return Image.fromarray(np.dstack([rgb8, (np.clip(cov, 0, 1) * 255).astype(np.uint8)]))


# ── Drawing helpers ──────────────────────────────────────────────────────


def ramp(h, w, stops, tilt=None):
    """Vertical color ramp; `tilt` (h,w) shifts where on the ramp a pixel is."""
    t = np.repeat(np.linspace(0, 1, h, dtype=np.float32)[:, None], w, 1)
    if tilt is not None:
        t = np.clip(t + tilt, 0, 1)
    pos = [p for p, _ in stops]
    cols = np.array([rgb(c) for _, c in stops])
    return np.dstack([np.interp(t, pos, cols[:, k]) for k in range(3)]).astype(np.float32)


def blob(mask_shape, puffs):
    m = np.zeros(mask_shape, np.uint8)
    for x, y, r in puffs:
        cv2.circle(m, (int(x), int(y)), int(r), 1, -1)
    return m


def lump(mask_shape, x, y, wd, ht, rng, n=7):
    """One mound with a scalloped top, the way a cloud or a tree is blocked in."""
    puffs = [(x, y - ht * 0.42, ht * 0.56)]
    for i in range(n):
        u = (i + rng.uniform(0.2, 0.8)) / n * 2 - 1
        r = ht * (0.42 - 0.2 * abs(u)) * rng.uniform(0.85, 1.2)
        puffs.append((x + u * wd / 2, y - ht * 0.62 * (1 - abs(u) ** 1.8) - r * 0.35, r))
    m = blob(mask_shape, puffs)
    cv2.ellipse(m, (int(x), int(y - ht * 0.16)), (int(wd * 0.55), int(ht * 0.3)), 0, 0, 360, 1, -1)
    return m


def shade(img, m, s, light, mid, dark):
    """Light from the upper right: the shape slides over itself in lighter paint."""
    h, w = m.shape
    img[m > 0] = rgb(dark)
    for k, c in ((0.1, mid), (0.24, light)):
        slid = cv2.warpAffine(m, np.float32([[1, 0, s * k * 0.5], [0, 1, -s * k]]), (w, h))
        slid = cv2.GaussianBlur(slid.astype(np.float32), (0, 0), max(1.0, s * 0.035)) > 0.5
        img[slid & (m > 0)] = rgb(c)


def cloud(img, alpha, x, y, s, rng, light, mid, dark):
    """A flat-bottomed cumulus."""
    m = lump(img.shape[:2], x, y, s * 2.3, s * 0.95, rng)
    m[min(m.shape[0], max(0, int(y))) :, :] = 0
    shade(img, m, s, light, mid, dark)
    if alpha is not None:
        alpha[m > 0] = 1


def star(sky, x, y, r, c, rng):
    """Touched on last, over dry paint. No two points the same length."""
    big = 4
    n = int(r * 2.6) * 2 + 1
    tile = np.zeros((n * big, n * big), np.uint8)
    a = np.arange(10) * np.pi / 5 - np.pi / 2 + rng.uniform(-0.25, 0.25)
    rr = np.where(np.arange(10) % 2 == 0, r, r * 0.45) * rng.uniform(0.86, 1.14, 10)
    c0 = n * big / 2
    cv2.fillPoly(tile, [np.c_[c0 + big * rr * np.cos(a), c0 + big * rr * np.sin(a)].astype(np.int32)], 255)
    m = cv2.GaussianBlur(cv2.resize(tile, (n, n), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, (0, 0), 0.6)
    y0, x0 = int(y) - n // 2, int(x) - n // 2
    h, w = sky.shape[:2]
    if y0 < 0 or x0 < 0 or y0 + n > h or x0 + n > w:
        return
    part = sky[y0 : y0 + n, x0 : x0 + n].astype(np.float32)
    sky[y0 : y0 + n, x0 : x0 + n] = part + m[..., None] * (rgb(c) - part)


def stars(img, n, box, rng, colors=("#fff2b0",), avoid=None, quiet=None, sizes=(3, 5, 8, 13)):
    """Scatter with room around the big ones, so it is a sky and not a pattern.
    `quiet` is a box left empty because the page sets words there."""
    sky, placed = np.array(img), []
    x0, y0, x1, y1 = box
    for _ in range(n * 6):
        if len(placed) == n:
            break
        x, y = rng.integers(x0, x1), rng.integers(y0, y1)
        r = rng.choice(sizes, p=[0.42, 0.32, 0.18, 0.08])
        if avoid and np.hypot(x - avoid[0], y - avoid[1]) < avoid[2]:
            continue
        if quiet and quiet[0] < x < quiet[2] and quiet[1] < y < quiet[3]:
            continue
        if any(np.hypot(x - a, y - b) < 26 + 4 * (r + q) for a, b, q in placed):
            continue
        placed.append((x, y, r))
        star(sky, x, y, r, rng.choice(colors), rng)
    return Image.fromarray(sky)


# ── The paintings ────────────────────────────────────────────────────────


def night():
    """Front page sky: ultramarine on the headline side, bright around the moon."""
    h, w = 1300, 2200
    rng = np.random.default_rng(5)
    mx, my, mr = int(w * 0.72), int(h * 0.4), 285
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.hypot(xx - mx, (yy - my) * 1.05) / w
    words = np.clip((w * 0.62 - xx) / (w * 0.3), 0, 1)  # stay dark behind the white text
    img = ramp(h, w, [(0, "#16298a"), (0.3, "#1f43b4"), (0.55, "#2f6fdc"), (0.78, "#5fb0f2"), (1, "#a9dff6")], 0.3 - d * 0.95 - words * 0.42)
    for x, y, s in ((0.95, 0.66, 210), (0.6, 0.76, 170)):
        cloud(img, None, w * x, h * y, s, rng, "#dff1ff", "#a8cdf7", "#7f9fe8")
    return stars(repaint(img, flow=0.05, seed=5), 80, (0, 0, w, int(h * 0.66)), rng, avoid=(mx, my, mr * 1.3), quiet=(-1, h * 0.07, w * 0.5, h))


def moon():
    """Its own layer, so the riders always cross it whatever the window's shape."""
    n = 760
    img = np.zeros((n, n, 3), np.float32) + rgb("#ffe169")
    a = np.zeros((n, n), np.float32)
    cv2.circle(a, (n // 2, n // 2), 350, 1, -1)
    cv2.circle(img, (n // 2 + 32, n // 2 - 28), 292, rgb("#ffef9f").tolist(), -1, cv2.LINE_AA)
    for ox, oy, r in ((-150, 110, 56), (70, 190, 42), (-190, -70, 32), (140, -150, 36)):
        cv2.circle(img, (n // 2 + ox, n // 2 + oy), r, rgb("#ffd850").tolist(), -1, cv2.LINE_AA)
    return repaint(img, a, seed=8)


def clouds():
    """Nearer clouds, on their own layer so they can drift past the sky."""
    h, w = 620, 2200
    rng = np.random.default_rng(12)
    img = np.zeros((h, w, 3), np.float32) + rgb("#a8cdf7")
    a = np.zeros((h, w), np.float32)
    for x, y, s in ((0.62, 0.88, 230), (0.9, 0.62, 260)):
        cloud(img, a, w * x, h * y, s, rng, "#fffaf0", "#ffd9d6", "#b7b4f0")
    return repaint(img, a, seed=12)


def town():
    """Lila's street, seen from above the back fences. Someone is up reading."""
    h, w = 520, 2200
    rng = np.random.default_rng(21)
    img = np.zeros((h, w, 3), np.float32) + rgb("#17256e")
    a = np.zeros((h, w), np.float32)

    def poly(pts, c):
        p = [np.array(pts, np.int32)]
        cv2.fillPoly(img, p, rgb(c).tolist())
        cv2.fillPoly(a, p, 1)

    def tree(x, y, r, c, c2):
        m = lump((h, w), x, y + r * 0.8, r * 2.1, r * 1.9, rng, n=6)
        shade(img, m, r * 1.6, c2, c, c)
        a[m > 0] = 1

    def house(x, base, wd, ht, wall, roof, lit):
        peak = ht * rng.uniform(0.62, 0.8)
        poly([(x, base), (x, base - ht), (x + wd, base - ht), (x + wd, base)], wall)
        poly([(x + wd * 0.74, base - ht - peak * 0.2), (x + wd * 0.74, base - ht - peak * 1.05), (x + wd * 0.84, base - ht - peak * 1.05), (x + wd * 0.84, base - ht)], roof)
        poly([(x - wd * 0.1, base - ht + 5), (x + wd * 0.48, base - ht - peak), (x + wd * 1.1, base - ht + 5)], roof)
        for k, on in enumerate(lit):
            wx, wy = x + wd * (0.16 + 0.42 * k), base - ht * 0.74
            c = "#ffd84d" if on else "#2c479f"
            poly([(wx, wy), (wx + wd * 0.25, wy), (wx + wd * 0.25, wy + ht * 0.36), (wx, wy + ht * 0.36)], c)
            if on:  # panes
                cv2.line(img, (int(wx + wd * 0.125), int(wy)), (int(wx + wd * 0.125), int(wy + ht * 0.36)), rgb("#a8702a").tolist(), 4)

    poly([(0, 330), (w, 330), (w, h), (0, h)], "#28479f")  # gardens, so no sky shows between houses
    for x in range(-60, w + 100, 118):
        tree(x + rng.integers(-20, 20), 285 + rng.integers(-24, 24), 72, "#2f56b8", "#4377d6")
    x = -30
    while x < w:
        wd = int(rng.integers(120, 170))
        house(x, 430, wd, int(rng.integers(92, 128)), "#3a5fc0", rng.choice(["#22398f", "#6a4fae", "#2b6f9e"]), rng.random(2) < 0.36)
        x += wd + int(rng.integers(44, 100))
    for x in range(-20, w + 120, 205):
        tree(x + rng.integers(-40, 40), 402 + rng.integers(-10, 20), 60, "#1c3288", "#28479f")
    x = 90
    for wd, gap in ((230, 330), (250, 420), (225, 300), (255, 360)):
        house(x, 520, wd, 142, "#24398f", "#111d5c", rng.random(2) < 0.8)
        x += wd + gap
    # The back fence, one picket at a time.
    x = -10
    while x < w:
        pw, t = rng.integers(25, 33), 440 + rng.integers(-7, 7)
        poly([(x, h), (x, t + 14), (x + pw / 2, t), (x + pw, t + 14), (x + pw, h)], rng.choice(["#17256e", "#1a2a79", "#152267"]))
        x += pw + 4
    img[-34:], a[-34:] = rgb("#17256e"), 1
    return repaint(img, a, passes=((60, 20, 1.5), (30, 10, 1.6), (15, 5, 1.6)), jitter=5, seed=21)


def paw_prints(img, path, lit, shade, rng, skip=None):
    """
    Muddy cat prints pressed into the ground along `path` (x, y, size).

    Each is drawn flat, turned the way the cat walks, then squashed because
    the ground is seen from the side. Mud takes the color of its light:
    `lit` in the lamplight, `shade` outside it. Dry-brushed, never solid.
    """
    out = np.array(img).astype(np.float32)
    big, n = 4, 120
    for i, (x, y, size) in enumerate(path):
        bx, by, _ = path[min(i + 1, len(path) - 1)]
        ax, ay, _ = path[max(i - 1, 0)]
        turn = np.arctan2((by - ay) / 0.42, bx - ax) + rng.normal(0, 0.09)
        side = (-1 if i % 2 else 1) * 24 * size
        flat = np.zeros((n * big, n * big), np.uint8)

        def pad(cx, cy, rx, ry, tilt=0):
            j = rng.uniform(0.88, 1.12, 2)
            cx, cy = cx * np.cos(turn) - cy * np.sin(turn), cx * np.sin(turn) + cy * np.cos(turn)
            c = (int((n / 2 + cx * size) * big), int((n / 2 + cy * size) * big))
            cv2.ellipse(flat, c, (int(rx * size * j[0] * big), int(ry * size * j[1] * big)), np.degrees(turn) + tilt, 0, 360, 255, -1)

        for cx, cy, rx, ry in ((-3, 0, 11, 13), (-9, -9, 8, 8), (-9, 9, 8, 8)):  # the heel's three lobes
            pad(cx, cy, rx, ry)
        for cx, cy, tilt in ((14, -17, -18), (22, -6, -5), (22, 7, 5), (14, 18, 18)):
            pad(cx, cy, 8, 5.6, tilt)
        flat = cv2.resize(flat, (n, int(n * 0.42)), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        h, w = flat.shape
        grain = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (0, 0), sigmaX=5, sigmaY=0.8)
        grain = (grain - grain.min()) / np.ptp(grain)
        a = cv2.GaussianBlur(flat, (0, 0), 0.9)[..., None] * (0.5 + 0.45 * grain[..., None])
        y0, x0 = int(y + side * 0.42 - h / 2), int(x - w / 2)
        if skip and abs(x - skip) < 40:
            continue
        part = out[y0 : y0 + h, x0 : x0 + w]
        in_light = np.clip((part[..., :1] - 90) / 110, 0, 1)
        part += a * (rgb(lit) * in_light + rgb(shade) * (1 - in_light) - part)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def two_ways():
    """One lane, day on the left (adventure) and night on the right (mystery)."""
    h, w = 1000, 2200
    rng = np.random.default_rng(33)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    split = w * 0.5 + (h * 0.5 - yy) * 0.16 + 26 * np.sin(yy / 90)
    day = ramp(h, w, [(0, "#8fd6f7"), (0.6, "#d3f0fb"), (1, "#fff3bd")])
    dark = ramp(h, w, [(0, "#14226b"), (0.6, "#1f3a9c"), (1, "#2d56bd")])

    def hill(img, base, amp, wave, phase, c):
        img[yy > base + amp * np.sin(xx / wave + phase)] = rgb(c)

    cloud(day, None, w * 0.42, h * 0.16, 130, rng, "#ffffff", "#ffe9e2", "#bcd8f5")
    cloud(day, None, w * 0.06, h * 0.13, 110, rng, "#ffffff", "#ffe9e2", "#bcd8f5")
    hill(day, h * 0.68, 40, 300, 0.4, "#8ecb7c")
    hill(day, h * 0.78, 46, 230, 2.0, "#5db067")
    hill(day, h * 0.9, 26, 260, 0.2, "#3f9159")
    for _ in range(90):
        x, y = rng.integers(0, w // 2 + 60), rng.integers(int(h * 0.86), h)
        cv2.circle(day, (int(x), int(y)), int(rng.integers(5, 10)), rgb(rng.choice(["#ffd84d", "#ff9db0", "#ffffff"])).tolist(), -1)
    hill(dark, h * 0.64, 34, 330, 1.0, "#1b3187")
    hill(dark, h * 0.72, 22, 420, 2.4, "#152569")
    # A street lamp, and the lane it lights.
    lx, ly = int(w * 0.81), int(h * 0.55)
    m = np.zeros((h, w), np.uint8)
    cv2.fillPoly(m, [np.array([(lx - 18, ly + 26), (lx + 18, ly + 26), (lx + 150, int(h * 0.82)), (lx - 560, int(h * 0.82))], np.int32)], 1)
    dark[m > 0] = dark[m > 0] * 0.6 + rgb("#6f93f0") * 0.4
    m[:] = 0
    cv2.ellipse(m, (lx - 205, int(h * 0.82)), (400, 80), 0, 0, 360, 1, -1)
    dark[m > 0] = rgb("#ffdf73")
    cv2.line(dark, (lx, ly), (lx, int(h * 0.85)), rgb("#0d1748").tolist(), 15)
    cv2.fillPoly(dark, [np.array([(lx - 40, ly + 24), (lx - 20, ly - 26), (lx + 20, ly - 26), (lx + 40, ly + 24)], np.int32)], rgb("#0d1748").tolist())
    cv2.ellipse(dark, (lx, ly + 28), (28, 15), 0, 0, 360, rgb("#fff6c8").tolist(), -1)
    out = repaint(np.where((xx < split)[..., None], day, dark), seed=33)
    # The clue: out of the dark, through the light, away behind the lamp.
    t = np.linspace(0, 1, 11) ** 0.93
    walk = [(w * (0.575 + 0.345 * k), h * (0.873 - 0.128 * k + 0.018 * np.sin(k * 5)), 1.55 - 0.7 * k) for k in t]
    out = paw_prints(out, walk, "#a8692c", "#0b1445", rng, skip=lx)
    return stars(out, 34, (int(w * 0.57), 20, w, int(h * 0.52)), rng, avoid=(lx, ly, 90), quiet=(w * 0.5, h * 0.06, w * 0.84, h * 0.5))


def hill_night():
    """The last page: a hill, late. The top is the dusk blue of the section above
    (--color-primary), so the page darkens into night with no seam."""
    h, w = 1000, 2200
    rng = np.random.default_rng(44)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    img = ramp(h, w, [(0, "#2450c0"), (0.06, "#2450c0"), (0.3, "#14226b"), (0.55, "#1f3fa8"), (0.85, "#3c78db"), (1, "#7fbdf2")])
    img[yy > h * 0.8 + 46 * np.sin(xx / 420 + 0.6)] = rgb("#2b7a6e")
    img[yy > h * 0.88 + 40 * np.sin(xx / 330 + 2.4)] = rgb("#1c5a63")
    return stars(repaint(img, seed=44), 150, (0, 0, w, int(h * 0.7)), rng, colors=("#ffe169", "#fff6c8"), quiet=(w * 0.27, h * 0.06, w * 0.73, h * 0.5), sizes=(3, 6, 10, 17))


def morning():
    """Pale sky behind the bookshelf, the picker and the reader. Quiet on purpose."""
    h, w = 1100, 2000
    rng = np.random.default_rng(55)
    img = ramp(h, w, [(0, "#b5def8"), (0.5, "#cfeafb"), (1, "#e6f5fd")])
    for x, y, s in ((0.05, 0.3, 200), (0.95, 0.24, 230), (0.88, 0.8, 250), (0.12, 0.88, 240)):
        cloud(img, None, w * x, h * y, s, rng, "#f8fdff", "#ecf7fe", "#d6ebfa")
    return repaint(img, jitter=2, seed=55)


def edge():
    """A brushed top edge, used as a mask so any color can have it."""
    h, w = 90, 2000
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    line = 44 + 11 * np.sin(xx / 170) + 7 * np.sin(xx / 61 + 1)
    a = (yy > line).astype(np.float32)
    return repaint(np.full((h, w, 3), 255, np.float32), a, passes=((120, 20, 2.2), (60, 10, 1.6)), flow=0.0, jitter=0, seed=66)


def cloudbank():
    """The tops of a bank of clouds, used as a mask: night ends, morning is above it."""
    h, w = 260, 2200
    rng = np.random.default_rng(71)
    m = np.zeros((h, w), np.uint8)
    x = -60
    while x < w + 160:
        ht = rng.uniform(80, 150)
        m |= lump((h, w), x, h - 22, ht * 2.3, ht, rng, n=6)
        x += ht * rng.uniform(1.0, 1.5)
    m[-30:] = 1
    return repaint(np.full((h, w, 3), 255, np.float32), m.astype(np.float32), passes=((60, 20, 1.6), (26, 9, 1.4)), jitter=0, seed=71)


def frame():
    """A picture painted to its own rough edge, used as a mask."""
    h, w = 900, 900
    a = np.zeros((h, w), np.float32)
    a[34:-34, 34:-34] = 1
    return repaint(np.full((h, w, 3), 255, np.float32), a, passes=((190, 46, 2.4), (110, 24, 1.4)), jitter=0, seed=77)


PAINTINGS = {
    "night": night,
    "moon": moon,
    "clouds": clouds,
    "town": town,
    "two-ways": two_ways,
    "hill": hill_night,
    "morning": morning,
    "edge": edge,
    "cloudbank": cloudbank,
    "frame": frame,
}

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or PAINTINGS:
        path = OUT / f"{name}.webp"
        PAINTINGS[name]().save(path, quality=74, method=6)
        print(f"{name}: {path.stat().st_size // 1024} KB")
