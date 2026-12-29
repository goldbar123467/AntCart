"""Draws the sheet of start numbers and side decals for the karts.

    ~/.cache/antcarts/bpy/bin/python scripts/kart-prints.py [preview.png]

Writes public/assets/karts/prints.png. Any Python with numpy will do. The sheet
holds no picture but distances: a byte says how far a pixel is from the edge of a
shape, 128 on the edge itself. The shader finds the edge again at any size, so one
small sheet stays crisp from the grid to a close-up and serves all racers.

Red is the fill, green the second colour on top of it, blue the dark details on top
of both. src/render/kartPrint.ts knows where things lie and picks the paints. All
shapes are our own. The front of the kart is on the right.
"""

import struct
import sys
import zlib
from math import cos, pi, radians, sin
from pathlib import Path

import numpy as np

SIZE = 1024
CELL = 160  # pixels for one unit of height
SPREAD = 0.12  # a byte runs from -SPREAD to +SPREAD units

# ------------------------------------------------------- shapes as distances
# A shape is a function of two arrays x, y that is positive inside.


def poly(*rings):
    """Rings of points. Holes are rings too."""

    def at(x, y):
        best = np.full(x.shape, 1e9)
        inside = np.zeros(x.shape, bool)
        for ring in rings:
            for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
                dx, dy = bx - ax, by - ay
                size = dx * dx + dy * dy
                if size < 1e-12:
                    continue
                t = np.clip(((x - ax) * dx + (y - ay) * dy) / size, 0, 1)
                best = np.minimum(best, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2)
                if ay != by:
                    cross = (ay > y) != (by > y)
                    inside ^= cross & (x < dx * (y - ay) / dy + ax)
        return np.where(inside, 1, -1) * np.sqrt(best)

    return at


def disc(cx, cy, r):
    return lambda x, y: r - np.hypot(x - cx, y - cy)


def add(*shapes):
    return lambda x, y: np.maximum.reduce([s(x, y) for s in shapes])


def cut(shape, *holes):
    return lambda x, y: np.minimum.reduce([shape(x, y), *(-h(x, y) for h in holes)])


def both(a, b):
    return lambda x, y: np.minimum(a(x, y), b(x, y))


def grow(shape, d):
    return lambda x, y: shape(x, y) + d


def nothing(x, y):
    return np.full(x.shape, -1.0)


def curve(points, per=12, closed=True):
    """Catmull-Rom through the points. Doubled points make a sharp corner."""
    out, n = [], len(points)
    pick = (lambda i: points[i % n]) if closed else (lambda i: points[max(0, min(n - 1, i))])
    for i in range(n if closed else n - 1):
        a, b, c, d = (np.array(pick(i + j), float) for j in (-1, 0, 1, 2))
        if np.allclose(b, c):
            continue
        for j in range(per):
            t = j / per
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)))
    if not closed:
        out.append(tuple(points[-1]))
    return out


def stroke(points, width, end=None, bend=False):
    """A line with flat ends, tapering from width to end."""
    pts = [np.array(p, float) for p in (curve(points, closed=False) if bend else points)]
    end = width if end is None else end
    left, right = [], []
    for i, p in enumerate(pts):
        d0 = pts[i] - pts[i - 1] if i else pts[1] - pts[0]
        d1 = pts[i + 1] - pts[i] if i < len(pts) - 1 else d0
        d0, d1 = d0 / np.hypot(*d0), d1 / np.hypot(*d1)
        n = np.array((-(d0 + d1)[1], (d0 + d1)[0]))
        n /= max(np.hypot(*n), 1e-6)
        n /= max(0.45, n @ np.array((-d1[1], d1[0])))
        w = (width + (end - width) * i / (len(pts) - 1)) / 2
        left.append(tuple(p + n * w))
        right.append(tuple(p - n * w))
    return poly(left + right[::-1])


def move(ring, dx=0, dy=0, scale=1.0, lean=0.0):
    return [(dx + scale * (x + lean * y), dy + scale * y) for x, y in ring]


# ----------------------------------------------------------------- numbers

SIX = [
    [(0.13, 1), (0.45, 1), (0.58, 0.87), (0.58, 0.69), (0.37, 0.69), (0.37, 0.8), (0.21, 0.8), (0.21, 0.62), (0.45, 0.62), (0.58, 0.49), (0.58, 0.13), (0.45, 0), (0.13, 0), (0, 0.13), (0, 0.87)],
    [(0.21, 0.2), (0.37, 0.2), (0.37, 0.43), (0.21, 0.43)],
]
DIGITS = [
    [[(0.13, 0), (0.45, 0), (0.58, 0.13), (0.58, 0.87), (0.45, 1), (0.13, 1), (0, 0.87), (0, 0.13)], [(0.21, 0.23), (0.21, 0.77), (0.24, 0.8), (0.34, 0.8), (0.37, 0.77), (0.37, 0.23), (0.34, 0.2), (0.24, 0.2)]],
    [[(0.06, 0.62), (0.06, 0.8), (0.27, 1), (0.44, 1), (0.44, 0.2), (0.55, 0.2), (0.55, 0), (0.09, 0), (0.09, 0.2), (0.22, 0.2), (0.22, 0.7)]],
    [[(0, 0.66), (0, 0.87), (0.13, 1), (0.45, 1), (0.58, 0.87), (0.58, 0.55), (0.28, 0.21), (0.58, 0.21), (0.58, 0), (0, 0), (0, 0.22), (0.37, 0.63), (0.37, 0.8), (0.21, 0.8), (0.21, 0.66)]],
    [[(0, 0.68), (0, 0.87), (0.13, 1), (0.45, 1), (0.58, 0.87), (0.58, 0.61), (0.49, 0.51), (0.58, 0.41), (0.58, 0.13), (0.45, 0), (0.13, 0), (0, 0.13), (0, 0.32), (0.21, 0.32), (0.21, 0.2), (0.37, 0.2), (0.37, 0.42), (0.16, 0.42), (0.16, 0.6), (0.37, 0.6), (0.37, 0.8), (0.21, 0.8), (0.21, 0.68)]],
    [[(0.24, 1), (0.54, 1), (0.54, 0.41), (0.62, 0.41), (0.62, 0.21), (0.54, 0.21), (0.54, 0), (0.33, 0), (0.33, 0.21), (-0.02, 0.21), (-0.02, 0.41)], [(0.2, 0.41), (0.33, 0.41), (0.33, 0.75)]],
    [[(0, 1), (0.56, 1), (0.56, 0.8), (0.21, 0.8), (0.21, 0.64), (0.45, 0.64), (0.58, 0.51), (0.58, 0.13), (0.45, 0), (0.13, 0), (0, 0.13), (0, 0.31), (0.21, 0.31), (0.21, 0.2), (0.37, 0.2), (0.37, 0.45), (0, 0.45)]],
    SIX,
    [[(0, 1), (0.58, 1), (0.58, 0.8), (0.32, 0), (0.09, 0), (0.34, 0.79), (0, 0.79)]],
    [[(0.13, 1), (0.45, 1), (0.58, 0.87), (0.58, 0.61), (0.51, 0.52), (0.58, 0.43), (0.58, 0.13), (0.45, 0), (0.13, 0), (0, 0.13), (0, 0.43), (0.07, 0.52), (0, 0.61), (0, 0.87)], [(0.21, 0.61), (0.37, 0.61), (0.37, 0.81), (0.21, 0.81)], [(0.21, 0.19), (0.37, 0.19), (0.37, 0.42), (0.21, 0.42)]],
    [[(0.58 - x, 1 - y) for x, y in ring] for ring in SIX],
]


def digit(i):
    """Heavy block figures that lean into the corner, 0.72 high in the middle of
    a cell 0.64 wide."""
    return poly(*[move(r, 0.32 - 0.72 * 0.38, 0.14, 0.72, 0.18) for r in DIGITS[i]]), nothing, nothing


# ------------------------------------------------------------------ decals


def box(x0, y0, x1, y1, lean=0.0):
    return [(x0 + lean * y0, y0), (x1 + lean * y0, y0), (x1 + lean * y1, y1), (x0 + lean * y1, y1)]


def star(cx, cy, r, points=4, inner=0.32, turn=90):
    ring = []
    for i in range(points * 2):
        a = radians(turn + 180 * i / points)
        q = r * (inner if i % 2 else 1)
        ring.append((cx + q * cos(a), cy + q * sin(a)))
    return poly(ring)


def checker():
    light, dark = [], []
    for i in range(10):
        x = 2.62 - i * 0.25
        size = 0.25 * min(1, 1.12 - i * 0.085)
        for j in range(3):
            cy = 0.5 + (j - 1) * 0.25
            q = box(x, cy - size / 2, x + size, cy + size / 2, 0.3)
            (light if (i + j) % 2 else dark).append(poly(q))
    # Whole checks only need an outline where they fly loose.
    return add(*light, *dark), nothing, add(*dark)


def flames():
    def tongue(points):
        return poly(curve(points))

    outer = tongue([
        (3.06, 0.5), (2.95, 0.8), (2.6, 0.9), (2.1, 0.86), (1.62, 0.92), (1.25, 0.86), (1.25, 0.86), (1.7, 0.76), (1.78, 0.68),
        (1.3, 0.7), (0.75, 0.74), (0.2, 0.6), (0.2, 0.6), (0.8, 0.58), (1.2, 0.5), (0.95, 0.44), (0.5, 0.4), (0.5, 0.4), (1.05, 0.3), (1.6, 0.36),
        (1.72, 0.28), (1.5, 0.18), (1.1, 0.12), (1.1, 0.12), (1.7, 0.08), (2.3, 0.12), (2.75, 0.14), (3.0, 0.26),
    ])
    inner = tongue([
        (2.9, 0.5), (2.78, 0.7), (2.45, 0.77), (2.0, 0.75), (2.0, 0.75), (2.15, 0.64), (1.75, 0.58), (1.05, 0.6), (1.05, 0.6),
        (1.6, 0.5), (1.72, 0.44), (1.5, 0.42), (1.5, 0.42), (1.95, 0.38), (2.1, 0.28), (1.95, 0.21), (1.95, 0.21), (2.4, 0.22), (2.75, 0.3),
    ])
    return outer, inner, nothing


def swirl(cx, cy, r):
    """A slice of fish cake: a scalloped disc with a curl in it."""
    ring = [(cx + r * (1 + 0.075 * cos(9 * a)) * cos(a), cy + r * (1 + 0.075 * cos(9 * a)) * sin(a)) for a in np.linspace(0, 2 * pi, 109)[:-1]]
    curl = [(cx + r * 0.62 * (1 - t) ** 0.8 * cos(8.6 * t + 0.5), cy + r * 0.62 * (1 - t) ** 0.8 * sin(8.6 * t + 0.5)) for t in np.linspace(0, 0.9, 50)]
    return poly(ring), stroke(curl, r * 0.24, r * 0.16)


def noodles():
    strands = []
    for j, (y, x0, x1) in enumerate([(0.29, 0.22, 2.3), (0.5, 0.1, 2.35), (0.71, 0.34, 2.3)]):
        line = [(x, y + 0.075 * sin(x * 6.8 + j * 0.5)) for x in np.linspace(x0, x1, 60)]
        strands += [stroke(line, 0.115), disc(*line[0], 0.0575)]
    cake, curl = swirl(2.62, 0.5, 0.34)
    sticks = add(stroke([(0.95, 0.93), (1.72, 0.1)], 0.085, 0.05), stroke([(1.2, 0.93), (1.86, 0.12)], 0.085, 0.05))
    gap = grow(cake, 0.05)
    return add(cut(add(*strands), gap), cake), add(curl, cut(sticks, gap)), nothing


def bolt():
    zig = [(3.08, 0.56), (2.2, 0.9), (2.28, 0.64), (1.3, 0.84), (1.4, 0.58), (0.14, 0.62), (1.62, 0.3), (1.54, 0.5), (2.44, 0.2), (2.4, 0.46)]
    return poly(zig), grow(poly(zig), -0.055), nothing


def stripes():
    bars = [(0.66, 0.9, 0.95), (0.4, 0.2, 0.0), (0.14, 1.35, 0.0)]
    main, second = [], []
    for y, x0, _ in bars:
        for x, w in ((x0, 0.1), (x0 + 0.2, 0.2)):
            main.append(poly(box(x, y, x + w, y + 0.2, 0.5)))
        (second if y == 0.4 else main).append(poly(box(x0 + 0.5, y, 2.62, y + 0.2, 0.5)))
    return add(*main, *second), add(*second), nothing


# The character for ant: an insect on the left, justice on the right. Drawn here
# stroke by stroke on a square of 100, y up. (x0, y0, x1, y1, width)
ANT = [
    # insect
    (6, 80, 38, 80, 7), (6, 52, 38, 52, 7), (8, 83, 8, 49, 7), (36, 83, 36, 49, 7), (22, 97, 22, 18, 8), (3, 17, 38, 23, 8), (32, 36, 42, 10, 7.5),
    # sheep on top
    (57, 98, 62, 87, 6.5), (84, 98, 79, 87, 6.5), (49, 84, 93, 84, 6), (53, 73, 89, 73, 5.5), (47, 61.5, 96, 61.5, 6), (71, 86, 71, 60, 6.5),
    # hand and halberd below
    (64, 53, 48, 48, 6), (44, 36, 98, 36, 6), (58, 52, 58, 3, 6.5), (59, 4, 49, 9, 6), (45, 17, 68, 25, 6),
    (73, 56, 80, 22, 7), (80, 23, 93, 3, 7), (93, 2, 97, 16, 6), (92, 30, 68, 5, 6), (84, 55, 91, 46, 6),
]


def ant(cx, cy, size):
    q = size / 100
    return add(*[stroke([(cx + (x0 - 50) * q, cy + (y0 - 50) * q), (cx + (x1 - 50) * q, cy + (y1 - 50) * q)], w * q) for x0, y0, x1, y1, w in ANT])


def kanji():
    plate = poly([(1.06, 0.5), (1.17, 0.94), (2.03, 0.94), (2.14, 0.5), (2.03, 0.06), (1.17, 0.06)])
    wings = []
    for s in (-1, 1):
        for y, reach in ((0.7, 1.05), (0.5, 1.42), (0.3, 1.05)):
            wings.append(poly([(1.6 + s * 0.62, y - 0.06), (1.6 + s * 0.62, y + 0.06), (1.6 + s * reach, y)]))
    return add(plate, *wings), add(*wings), ant(1.6, 0.5, 0.8)


def crescent(cx, cy, r):
    return cut(disc(cx, cy, r), disc(cx + r * 0.5, cy + r * 0.26, r * 0.82))


def moon():
    bars = add(*[stroke([(x0, y), (x1, y)], 0.075) for x0, x1, y in ((0.2, 1.5, 0.24), (0.62, 1.95, 0.42), (0.36, 1.2, 0.6))],
               *[disc(x, y, 0.0375) for x0, x1, y in ((0.2, 1.5, 0.24), (0.62, 1.95, 0.42), (0.36, 1.2, 0.6)) for x in (x0, x1)])
    face = crescent(2.45, 0.5, 0.42)
    stars = add(star(2.64, 0.62, 0.17), star(1.72, 0.74, 0.17), star(1.32, 0.84, 0.09), star(3.02, 0.24, 0.1))
    return add(cut(bars, grow(disc(2.45, 0.5, 0.42), 0.05)), face, stars), stars, nothing


def strip(x0, y0, x1, y1, w, teeth=4):
    """Tape with torn ends, and the slanted bars printed on it."""
    a, b = np.array((x0, y0)), np.array((x1, y1))
    d = b - a
    size = np.hypot(*d)
    d = d / size
    n = np.array((-d[1], d[0]))
    ring = []
    for i in range(teeth * 2 + 1):
        ring.append(tuple(b + n * w * (i / (teeth * 2) - 0.5) + d * (0.05 if i % 2 else 0)))
    for i in range(teeth * 2 + 1):
        ring.append(tuple(a - n * w * (i / (teeth * 2) - 0.5) - d * (0.05 if i % 2 else 0)))
    tape = poly(ring)
    bars = []
    s = 0.1
    while s < size:
        p = a + d * s
        bars.append(poly([tuple(p - n * w), tuple(p + d * 0.13 - n * w), tuple(p + d * (0.13 + w) + n * w), tuple(p + d * w + n * w)]))
        s += 0.3
    return tape, both(add(*bars), grow(tape, -0.022))


def tape():
    under, bars1 = strip(0.3, 0.72, 2.95, 0.46, 0.24)
    upper, bars2 = strip(1.62, 0.2, 2.42, 0.82, 0.21)
    gap = grow(upper, 0.035)
    return add(cut(under, gap), upper), upper, add(cut(bars1, gap), bars2)


def emblem(i):
    round_ = disc(0.5, 0.5, 0.4)
    if i == 0:
        q = [poly(box(0.1 + 0.2 * a, 0.1 + 0.2 * b, 0.3 + 0.2 * a, 0.3 + 0.2 * b)) for a in range(4) for b in range(4) if (a + b) % 2]
        return round_, nothing, both(add(*q), grow(round_, -0.02))
    if i == 1:
        drop = poly(curve([(0.5, 0.1), (0.24, 0.2), (0.2, 0.44), (0.36, 0.62), (0.4, 0.92), (0.4, 0.92), (0.62, 0.74), (0.66, 0.56), (0.76, 0.66), (0.76, 0.66), (0.82, 0.36), (0.72, 0.17)]))
        core = poly(curve([(0.5, 0.17), (0.36, 0.27), (0.38, 0.42), (0.5, 0.6), (0.5, 0.6), (0.6, 0.42), (0.64, 0.28)]))
        return drop, core, nothing
    if i == 2:
        cake, curl = swirl(0.5, 0.5, 0.38)
        return cake, curl, nothing
    if i == 3:
        return round_, nothing, poly([(0.6, 0.86), (0.28, 0.46), (0.48, 0.46), (0.4, 0.14), (0.72, 0.56), (0.52, 0.56)])
    if i == 4:
        a = [(0.14, 0.12), (0.34, 0.12), (0.6, 0.5), (0.34, 0.88), (0.14, 0.88), (0.4, 0.5)]
        return add(poly(a), poly(move(a, 0.28))), poly(move(a, 0.28)), nothing
    if i == 5:
        return poly([(0.06, 0.5), (0.15, 0.92), (0.85, 0.92), (0.94, 0.5), (0.85, 0.08), (0.15, 0.08)]), nothing, ant(0.5, 0.5, 0.72)
    if i == 6:
        s = star(0.66, 0.6, 0.2)
        return add(crescent(0.47, 0.5, 0.4), s), s, nothing
    a, b1 = strip(0.2, 0.22, 0.8, 0.78, 0.22)
    b, b2 = strip(0.2, 0.78, 0.8, 0.22, 0.22)
    gap = grow(b, 0.035)
    return add(cut(a, gap), b), b, add(cut(b1, gap), b2)


# ------------------------------------------------------------------- sheet

SIDES = (checker, flames, noodles, bolt, stripes, kanji, moon, tape)


def draw(sheet, left, top, w, h, shapes, high=CELL):
    x, y = np.meshgrid((np.arange(w) + 0.5) / high, (h - np.arange(h) - 0.5) / high)
    for i, shape in enumerate(shapes):
        sheet[top : top + h, left : left + w, i] = np.clip(np.round(128 + 127 * shape(x, y) / SPREAD), 0, 255)


def png(path, pixels):
    h, w, _ = pixels.shape
    # Distances run in even ramps, so the step to the pixel before says it all.
    ramp = pixels.copy()
    ramp[:, 1:] -= pixels[:, :-1]
    raw = b"".join(b"\1" + row.tobytes() for row in ramp)
    chunk = lambda tag, data: struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))
    head = struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)
    Path(path).write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", head) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def main():
    sheet = np.zeros((SIZE, SIZE, 3), np.uint8)
    for i in range(10):
        draw(sheet, i * 102, 0, 102, 160, digit(i))
    for i, side in enumerate(SIDES):
        draw(sheet, (i % 2) * 512, 160 + (i // 2) * 160, 512, 160, side())
    for i in range(8):
        draw(sheet, i * 128, 800, 128, 128, emblem(i), 128)
    out = Path(__file__).resolve().parent.parent / "public/assets/karts/prints.png"
    png(out, sheet)
    print(out, out.stat().st_size // 1024, "KB")
    if len(sys.argv) > 1:
        d = (sheet.astype(float) - 128) / 127 * SPREAD
        k = lambda v: np.clip(v * CELL + 0.5, 0, 1)[..., None]
        image = np.full(sheet.shape, (185, 245, 26), float)
        for value, color in ((d.max(axis=2) + 0.04, (22, 16, 48)), (d[..., 0], (255, 250, 235)), (d[..., 1], (127, 98, 245)), (d[..., 2], (22, 16, 48))):
            image = image * (1 - k(value)) + np.array(color) * k(value)
        png(sys.argv[1], image.astype(np.uint8))


main()
