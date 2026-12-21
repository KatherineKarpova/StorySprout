"""
Paints the topic icons on the new-story page into public/art/topics/.

Same hand as paint-backgrounds.py: a flat drawing is repainted in strokes,
lit from the upper right, then inked with a line that swells and thins, like
the characters. Drawings are on a 100 x 100 sheet, back to front.

    .paint/Scripts/python scripts/paint-topics.py            # all of them
    .paint/Scripts/python scripts/paint-topics.py space bugs # just these

File names are the topic ids in src/story/catalog.ts, plus "idea" for the
topics children type themselves.
"""

import importlib
import re
import sys
import zlib
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
paint = importlib.import_module("paint-backgrounds")
rgb = paint.rgb

OUT = paint.OUT / "topics"
SHEET, SIZE = 480, 160  # painted at, saved at
K = SHEET / 100

INK = "#16205a"
YELLOW, GOLD, ROSE, RED, WHITE = "#ffd84d", "#f0a92e", "#f58aa0", "#d8434f", "#ffffff"
SKY, BLUE, NAVY, TEAL, GREEN = "#7cc4f0", "#2f6fdc", "#26408f", "#2f9a94", "#58b368"
CREAM, BROWN, GRAY, PURPLE = "#ffeccb", "#9a5f3a", "#a9b6cf", "#8f7bd6"


# ── Drawing ──────────────────────────────────────────────────────────────


def path(d):
    """The points along an SVG-style path: M, L, Q, C and Z, absolute."""
    pts, cur = [], None
    for cmd, args in re.findall(r"([MLQCZ])([^MLQCZ]*)", d):
        n = [float(v) for v in re.findall(r"-?\d+\.?\d*", args)]
        p = [np.array(n[i : i + 2]) for i in range(0, len(n), 2)]
        t = np.linspace(0, 1, 24)[1:, None]
        if cmd == "M":
            pts.append(p[0])
        elif cmd == "L":
            for q in p:
                pts.extend(pts[-1] + (q - pts[-1]) * t)
        elif cmd == "Q":
            for a, b in zip(p[::2], p[1::2]):
                s = pts[-1]
                pts.extend((1 - t) ** 2 * s + 2 * t * (1 - t) * a + t * t * b)
        elif cmd == "C":
            for a, b, c in zip(p[::3], p[1::3], p[2::3]):
                s = pts[-1]
                pts.extend((1 - t) ** 3 * s + 3 * t * (1 - t) ** 2 * a + 3 * t * t * (1 - t) * b + t**3 * c)
        else:
            pts.extend(pts[-1] + (pts[0] - pts[-1]) * t)
    return np.array(pts)


def oval(cx, cy, rx, ry=None, turn=0):
    a, r = np.linspace(0, 2 * np.pi, 72), np.radians(turn)
    x, y = rx * np.cos(a), (ry or rx) * np.sin(a)
    return np.c_[cx + x * np.cos(r) - y * np.sin(r), cy + x * np.sin(r) + y * np.cos(r)]


def star(cx, cy, r, turn=0):
    a = np.radians(turn - 90) + np.arange(11) * np.pi / 5
    rr = np.where(np.arange(11) % 2 == 0, r, r * 0.5)
    return path("M" + " L".join(f"{cx + q * np.cos(t):.2f} {cy + q * np.sin(t):.2f}" for q, t in zip(rr, a)))


def flip(pts):
    return np.c_[100 - pts[:, 0], pts[:, 1]]


def both(fill, pts, line=2.6):
    """A shape and its mirror image."""
    return [(fill, pts, line), (fill, flip(pts), line)]


def dot(x, y, r=2.6):
    return (INK, oval(x, y, r, r * 1.15), 0)


def smile(x, y, w=6, drop=5):
    return (None, path(f"M{x - w} {y} Q{x} {y + drop * 1.6} {x + w} {y}"), 2.4)


# ── The topics: (fill, points, ink width) ────────────────────────────────


def dinosaurs():
    body = path("M5 74 C14 73 21 66 28 57 C36 45 52 43 61 48 C67 44 67 32 68 23 C69 11 80 7 89 12 C97 17 95 27 86 28 C81 28 81 33 81 41 C81 55 79 62 75 68 L75 87 L63 87 L62 75 L45 76 L44 88 L32 88 L31 73 C22 78 12 79 5 74 Z")
    return [(TEAL, body, 2.8)] + [("#1f7a78", oval(x, y, r), 0) for x, y, r in ((40, 54, 3.6), (51, 52, 4.2), (47, 63, 3), (60, 58, 3.4))] + [dot(85, 18), smile(89, 23, 3.4, 2)]


def space():
    flame = path("M41 74 C38 84 44 88 50 97 C56 88 62 84 59 74 Z")
    hull = path("M50 4 C66 17 70 42 64 75 L36 75 C30 42 34 17 50 4 Z")
    nose = path("M50 4 C58 10 63 19 65.5 29 L34.5 29 C37 19 42 10 50 4 Z")
    return [(YELLOW, flame, 2.6), *both(BLUE, path("M35 50 C22 57 17 69 19 84 L38 74 Z")), (WHITE, hull, 2.8), (RED, nose, 2.6), (SKY, oval(50, 46, 9.5), 3), (BLUE, path("M46 66 L54 66 L53 86 L47 86 Z"), 2.4)]


def animals():
    head = path("M50 15 C72 15 81 32 80 52 C79 74 66 87 50 87 C34 87 21 74 20 52 C19 32 28 15 50 15 Z")
    ear = path("M29 20 C15 15 5 28 6 46 C7 60 16 68 23 60 C29 52 27 36 34 25 Z")
    return [("#e0a35c", head, 2.8), (CREAM, path("M50 24 C56 36 56 46 66 56 C74 66 66 84 50 84 C34 84 26 66 34 56 C44 46 44 36 50 24 Z"), 0), *both(BROWN, ear), dot(37, 47, 3.8), dot(63, 47, 3.8), (INK, path("M42 58 C46 55 54 55 58 58 C58 64 52 67 50 67 C48 67 42 64 42 58 Z"), 0), (ROSE, path("M44 73 C44 86 56 86 56 73 Z"), 2.2), (None, path("M50 66 L50 72 M50 72"), 2.4), (None, path("M37 70 Q43 77 50 72 Q57 77 63 70"), 2.4)]


def dragons():
    head = path("M50 14 C67 14 75 26 73 40 C81 50 78 70 50 72 C22 70 19 50 27 40 C25 26 33 14 50 14 Z")
    wing = path("M27 38 C20 26 11 19 2 17 C5 25 4 31 1 37 C7 38 8 43 6 50 C13 48 18 51 22 56 Z")
    flame = path("M41 68 C30 78 38 84 35 96 C43 94 44 90 49 98 C54 90 58 93 65 95 C61 84 70 78 59 68 Z")
    return [*both(PURPLE, wing), *both(CREAM, path("M36 20 C29 16 26 9 27 1 C36 4 42 9 45 17 Z")), (RED, flame, 2.6), (GOLD, path("M45 69 C39 78 45 82 44 88 C49 84 54 88 56 86 C55 80 60 76 55 69 Z"), 0), (GREEN, head, 2.8), *[(PURPLE, path(f"M{50 - q} {y + 7} L50 {y - 6} L{50 + q} {y + 7} Z"), 2.2) for y, q in ((14, 6), (26, 5))], ("#a8dd9a", path("M50 47 C64 47 72 52 70 59 C68 67 60 70 50 70 C40 70 32 67 30 59 C28 52 36 47 50 47 Z"), 0), *both(YELLOW, oval(38, 36, 6.6, 7.4), 2.2), (INK, oval(39, 37, 1.9, 5), 0), (INK, oval(61, 37, 1.9, 5), 0), dot(44, 53, 1.9), dot(56, 53, 1.9), smile(50, 60, 12, 4), *both(WHITE, path("M40 62 L42.5 68 L45 63 Z"), 1.4)]


def ocean():
    arms = [path(d) for d in ("M31 58 C22 63 17 72 7 70 C4 78 14 84 24 80 C33 76 38 70 42 64 Z", "M38 64 C35 74 32 82 23 87 C25 95 37 95 42 87 C47 79 48 73 49 66 Z")]
    head = path("M50 7 C73 7 82 25 78 43 C76 54 70 58 72 68 C60 74 40 74 28 68 C30 58 24 54 22 43 C18 25 27 7 50 7 Z")
    return [*both("#e8687f", arms[0]), *both("#e8687f", arms[1]), (ROSE, head, 2.8), *[("#ffc0cb", oval(x, y, r), 0) for x, y, r in ((38, 20, 3.6), (47, 15, 2.6), (32, 30, 2.4))], *both(WHITE, oval(39, 43, 7, 8), 2.2), dot(41, 44, 3.4), dot(59, 44, 3.4), smile(50, 56, 6, 4)]


def magic():
    upper = path("M46 46 C36 22 18 8 8 14 C2 24 14 46 45 55 Z")
    lower = path("M45 55 C28 54 14 62 16 74 C24 82 40 72 48 60 Z")
    return [*both("#cfeaff", upper), *both("#cfeaff", lower), (None, path("M45 92 L43 80"), 3), (None, path("M55 92 L57 80"), 3), ("#7fd6b4", path("M43 47 L57 47 C61 60 70 72 73 82 C62 88 38 88 27 82 C30 72 39 60 43 47 Z"), 2.6), ("#d99a70", oval(50, 33, 12.5, 13.5), 2.6), ("#e8ecf7", path("M37 34 C34 14 66 14 63 34 C58 30 56 26 51 24 C48 29 43 31 37 34 Z"), 2.4), dot(45, 37, 1.9), dot(55, 37, 1.9), smile(50, 40, 3.6, 2.6), (None, path("M62 57 L80 43"), 2.6), (YELLOW, star(84, 38, 11, 12), 2.2)]


def superheroes():
    cape = path("M36 38 C44 44 56 44 64 38 C70 56 82 74 95 85 C80 84 74 94 62 88 C54 96 44 94 38 88 C28 95 20 86 6 90 C18 74 30 58 36 38 Z")
    return [("#2f6fdc", path("M41 74 L59 74 L58 97 L42 97 Z"), 2.4), (RED, cape, 2.8), (None, path("M42 60 C40 70 35 78 30 84"), 1.8), (None, path("M59 60 C61 70 66 78 72 84"), 1.8), (YELLOW, star(50, 63, 14, 0), 2.4), ("#8a5a3c", oval(50, 25, 15, 16), 2.6), ("#3b2a2a", path("M34 27 C31 4 69 4 66 27 C61 19 56 17 50 17 C44 17 39 19 34 27 Z"), 2.4), (BLUE, path("M35 24 C42 21 47 24 50 24 C53 24 58 21 65 24 C66 32 58 34 53 29 L47 29 C42 34 34 32 35 24 Z"), 2.2), (WHITE, oval(43, 27, 2.6), 0), (WHITE, oval(57, 27, 2.6), 0), smile(50, 34, 4, 2.4)]


def pirates():
    hull = path("M6 62 L22 64 L74 64 L95 54 C94 74 84 88 70 89 L30 89 C16 88 8 76 6 62 Z")
    sail = path("M26 20 C42 25 60 25 76 20 C71 32 71 44 77 56 C60 61 42 61 25 56 C31 44 31 32 26 20 Z")
    stripe = path("M29 31 C44 35 58 35 73 31 C72 36 72 40 73 45 C58 49 44 49 29 45 C30 40 30 36 29 31 Z")
    return [(BROWN, path("M48 8 L53 8 L53 66 L48 66 Z"), 2.2), (INK, path("M52 4 C60 1 66 8 76 4 L76 17 C66 20 60 13 52 17 Z"), 1.6), (WHITE, oval(63.5, 10, 3.4), 0), (WHITE, sail, 2.8), (RED, stripe, 0), (None, sail, 2.8), (BROWN, hull, 2.8), (GOLD, path("M8 66 L22 69 L75 69 L93 61 L92 67 L76 75 L21 75 L10 72 Z"), 0), *[(YELLOW, oval(x, 81, 3.6), 1.8) for x in (36, 50, 64)]]


def robots():
    head = path("M26 28 L74 28 C81 28 84 32 84 38 L84 74 C84 81 80 85 74 85 L26 85 C20 85 16 81 16 74 L16 38 C16 32 19 28 26 28 Z")
    return [(None, path("M50 28 L50 14"), 3.4), (RED, oval(50, 11, 6.5), 2.4), *both(NAVY, path("M16 46 L8 46 C5 46 4 49 4 52 L4 62 C4 65 5 68 8 68 L16 68 Z"), 2.4), (SKY, head, 2.8), *both(YELLOW, oval(36, 49, 9.5), 2.6), dot(37, 50, 3.6), dot(63, 50, 3.6), (WHITE, path("M31 66 L69 66 L69 77 L31 77 Z"), 2.4), *[(None, path(f"M{x} 66 L{x} 77"), 2) for x in (40.5, 50, 59.5)]]


def knights():
    tower = path("M8 40 L8 30 L14 30 L14 35 L20 35 L20 30 L27 30 L27 35 L32 35 L32 30 L36 30 L36 90 L8 90 Z")
    keep = path("M34 34 L34 22 L41 22 L41 28 L47 28 L47 22 L54 22 L54 28 L60 28 L60 22 L66 22 L66 90 L34 90 Z")
    return [*both("#b9c6e4", tower), (None, path("M50 22 L50 5"), 2.6), (ROSE, path("M50 4 L70 10 L50 16 Z"), 2.2), ("#d5def2", keep, 2.8), (BROWN, path("M41 90 L41 71 C41 58 59 58 59 71 L59 90 Z"), 2.6), (None, path("M50 62 L50 90"), 1.8), *[(YELLOW, path(f"M{x - 4} {y + 12} L{x - 4} {y + 4} C{x - 4} {y - 3} {x + 4} {y - 3} {x + 4} {y + 4} L{x + 4} {y + 12} Z"), 2.2) for x, y in ((21, 48), (79, 48), (50, 39))]]


def trucks():
    wheels = [(NAVY, oval(27, 78, 14), 2.8), (YELLOW, oval(27, 78, 6), 2.2), (NAVY, oval(56, 82, 10), 2.8), (YELLOW, oval(56, 82, 4), 2), (NAVY, oval(79, 82, 10), 2.8), (YELLOW, oval(79, 82, 4), 2)]
    puff = path("M70 16 C64 6 78 2 82 8 C90 2 98 10 92 17 C86 22 76 22 70 16 Z")
    return [(WHITE, puff, 2.2), (BLUE, path("M9 28 L43 28 L43 72 L9 72 Z"), 2.8), (SKY, path("M16 36 L35 36 L35 52 L16 52 Z"), 2.4), (RED, path("M5 21 L47 21 L47 30 L5 30 Z"), 2.6), (RED, path("M43 45 L83 45 C90 45 92 50 92 57 C92 66 90 72 83 72 L43 72 Z"), 2.8), (YELLOW, path("M58 45 L64 45 L64 72 L58 72 Z"), 0), (NAVY, path("M70 45 L71 32 L67 24 L85 24 L81 32 L82 45 Z"), 2.6), (GOLD, path("M85 72 L98 84 L82 80 Z"), 2.2), *wheels]


def sports():
    r = 41
    ring = [np.radians(a) for a in range(-90, 270, 72)]
    middle = [(50 + 15 * np.cos(a), 50 + 15 * np.sin(a)) for a in ring]
    out = [(WHITE, oval(50, 50, r), 3), (NAVY, path("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in middle) + " Z"), 2.2)]
    for a, (x, y) in zip(ring, middle):
        out.append((None, path(f"M{x:.1f} {y:.1f} L{50 + 29 * np.cos(a):.1f} {50 + 29 * np.sin(a):.1f}"), 2.4))
        e = [(50 + q * np.cos(a + d), 50 + q * np.sin(a + d)) for q, d in ((29, 0), (34, 0.33), (r - 0.6, 0.24), (r + 0.2, 0), (r - 0.6, -0.24), (34, -0.33))]
        out.append((NAVY, path("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in e) + " Z"), 1.6))
    return out


def bugs():
    shell = path("M50 25 C76 25 88 44 87 61 C86 80 70 92 50 92 C30 92 14 80 13 61 C12 44 24 25 50 25 Z")
    feelers = [(None, path("M43 14 C40 6 34 4 29 5"), 2.6), (None, path("M57 14 C60 6 66 4 71 5"), 2.6)]
    return [*feelers, (NAVY, path("M28 33 C28 4 72 4 72 33 Z"), 2.8), *both(WHITE, oval(40, 21, 4.6), 0), dot(41, 22, 2.2), dot(59, 22, 2.2), (RED, shell, 2.8), (None, path("M50 26 C51 50 49 72 50 91"), 2.8), *[(INK, oval(x, y, q), 0) for x, y, q in ((32, 46, 6), (68, 46, 6), (28, 66, 6.6), (72, 66, 6.6), (41, 79, 4.8), (59, 79, 4.8))]]


def princesses():
    skin, hair = "#c98a5b", "#2b2440"
    locks = path("M50 24 C74 24 82 40 80 56 C79 68 86 74 82 86 C74 93 66 88 65 78 L35 78 C34 88 26 93 18 86 C14 74 21 68 20 56 C18 40 26 24 50 24 Z")
    gown = path("M16 98 C17 84 26 78 38 77 C44 84 56 84 62 77 C74 78 83 84 84 98 Z")
    neck = path("M43 66 L57 66 L59 77 C56 84 44 84 41 77 Z")
    parting = path("M27 54 C26 34 38 29 50 29 C62 29 74 34 73 54 C66 50 58 44 52 36 C46 45 36 51 27 54 Z")
    crown = path("M30 32 L25 9 L38 19 L50 3 L62 19 L75 9 L70 32 C58 27 42 27 30 32 Z")
    return [(hair, locks, 2.8), (ROSE, gown, 2.8), (skin, neck, 2.2), (skin, oval(50, 52, 22, 22.5), 2.6), (hair, parting, 2.2), (YELLOW, crown, 2.8), *[(RED, oval(x, y, 2.8), 1.4) for x, y in ((38, 24), (62, 24))], (SKY, oval(50, 20, 3.8, 4.4), 1.6), *both(ROSE, oval(36, 61, 3.8, 2.6), 0), dot(41, 54, 2.8), dot(59, 54, 2.8), smile(50, 63, 6.5, 5), (YELLOW, oval(50, 88, 3.6), 1.8)]


def friendship():
    def child(x, skin, hair, shirt, locks):
        body = path(f"M{x - 20} 97 C{x - 20} 74 {x - 12} 66 {x} 66 C{x + 12} 66 {x + 20} 74 {x + 20} 97 Z")
        neck = path(f"M{x - 6} 58 L{x + 6} 58 L{x + 6} 70 Q{x} 75 {x - 6} 70 Z")
        return [(shirt, body, 2.6), (skin, neck, 2.2), *[(hair, q, 2.4) for q in locks], (skin, oval(x, 47, 17, 18.5), 2.6), dot(x - 6, 48, 2.3), dot(x + 6, 48, 2.3), smile(x, 54, 5, 4)]

    puffs = [oval(14, 27, 11), oval(42, 25, 11)]
    fringe = ("#4a2f25", path("M10 46 C9 24 47 24 46 46 C41 38 36 35 28 35 C20 35 15 38 10 46 Z"), 2.4)
    bob = [path("M51 62 C47 22 97 22 93 62 C88 66 84 62 84 56 L60 56 C60 62 56 66 51 62 Z")]
    bangs = ("#f0a92e", path("M54 46 C54 24 90 24 90 46 C82 42 78 38 76 33 C70 41 62 44 54 46 Z"), 2.4)
    return child(72, "#ffd9b8", "#f0a92e", BLUE, bob) + [bangs] + child(28, "#a5683f", "#4a2f25", YELLOW, puffs) + [fringe]


def jungle():
    a = np.linspace(0, 2 * np.pi, 121)
    wave = 38 + 5.5 * np.abs(np.sin(a * 6.5))
    mane = np.c_[50 + wave * np.cos(a), 50 + wave * np.sin(a)]
    return [("#d9762f", mane, 2.8), *both(YELLOW, oval(27, 26, 8.5), 2.4), (YELLOW, oval(50, 53, 28, 27), 2.6), (CREAM, oval(50, 65, 15, 12), 0), dot(39, 47, 3.2), dot(61, 47, 3.2), (BROWN, path("M43 55 C47 53 53 53 57 55 C56 60 52 63 50 63 C48 63 44 60 43 55 Z"), 1.8), (None, path("M40 67 Q45 73 50 67 Q55 73 60 67"), 2.4)]


def idea():
    return [(YELLOW, star(50, 53, 44, 7), 3), ("#fff3b8", star(53, 50, 22, 7), 0)]


# ── Paint and ink ────────────────────────────────────────────────────────


def ink(sheet, pts, width, rng):
    """A pen line: it drifts a little, and swells and thins along the way."""
    n = len(pts)
    wobble = cv2.GaussianBlur(rng.normal(0, 1, (n, 2)).astype(np.float32), (1, 0), sigmaX=1e-3, sigmaY=7)
    swell = cv2.GaussianBlur(rng.normal(0, 1, (n, 1)).astype(np.float32), (1, 0), sigmaX=1e-3, sigmaY=9)[:, 0]
    p = pts + wobble * 0.9
    if np.allclose(pts[0], pts[-1]):
        p[-1] = p[0]
    w = width * np.clip(1 + swell * 1.1, 0.7, 1.35)
    for a, b, q in zip(p[:-1], p[1:], w):
        cv2.line(sheet, tuple(int(v) for v in a * K * 16), tuple(int(v) for v in b * K * 16), 1.0, max(1, round(q * K * 0.92)), cv2.LINE_AA, 4)


def make(name, shapes):
    seed = zlib.crc32(name.encode())
    rng = np.random.default_rng(seed)
    color = np.zeros((SHEET, SHEET, 3), np.float32) + 255
    cover, lines = np.zeros((SHEET, SHEET), np.float32), np.zeros((SHEET, SHEET), np.float32)
    for fill, pts, width in shapes:
        if fill:
            m = np.zeros((SHEET, SHEET), np.uint8)
            cv2.fillPoly(m, [np.round(pts * K).astype(np.int32)], 1)
            lines[m > 0] = 0  # what is in front hides the ink behind it
            lit = cv2.warpAffine(m, np.float32([[1, 0, 4.5 * K * 0.6], [0, 1, -4.5 * K]]), (SHEET, SHEET))
            color[m > 0] = rgb(fill)
            if width:  # the side away from the light
                color[(m > 0) & (lit == 0)] = rgb(fill) * 0.8 + rgb("#3a4ab0") * 0.2
            cover[m > 0] = 1
        if width:
            ink(lines, pts, width, rng)
    # Paint under the ink bleeds out to it, so no paper shows between them.
    _, near = cv2.distanceTransformWithLabels((cover == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    index = np.zeros(near.max() + 1, np.int64)
    index[near[cover > 0]] = np.flatnonzero(cover > 0)
    color = color.reshape(-1, 3)[index[near]].reshape(SHEET, SHEET, 3)
    painted = np.array(paint.repaint(color, passes=((70, 24, 1.6), (34, 11, 1.6), (16, 5, 1.2)), jitter=6, keep_drawing=0.55, seed=seed % 9999)).astype(np.float32)
    lines = np.clip(lines, 0, 1)
    out = painted * (1 - lines[..., None]) + rgb(INK) * lines[..., None]
    a = np.maximum(cover, lines)
    img = Image.fromarray(np.dstack([out, a * 255]).clip(0, 255).astype(np.uint8))
    return img.resize((SIZE, SIZE), Image.LANCZOS)


TOPICS = {f.__name__: f for f in (dinosaurs, space, animals, dragons, ocean, magic, superheroes, pirates, robots, knights, trucks, sports, bugs, princesses, friendship, jungle, idea)}

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or TOPICS:
        make(name, TOPICS[name]()).save(OUT / f"{name}.webp", quality=86, method=6)
