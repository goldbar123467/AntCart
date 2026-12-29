"""Rug Pull: a dead graphics card on wheels, and the five parts it was built with.

Worth a flat in 2021, worth a kart now. The card lies across the front axle like
the head of a hammerhead shark, three fans in a row. The one in the middle has
given up and is taped. Cooling towers stand where other karts have side pods,
copper pipes run back to two tall capacitors that hold the tail, the bracket with
its ports is the rear face, and under the seat a small, expensive rug is already
slipping out.

The sockets are those of the Razor GT, see works_razor.py, with the same free room
round each. Things of the hull that a part might meet:
  nose     The card floats above, its front edge at y 1.03, z 0.64. The number plate
           behind the socket starts at y 1.0.
  tail     The tops of the capacitors, x = -0.32 and +0.32, y -0.98, at local z -0.02.
  engine   Between the capacitors, |x| < 0.25.
"""

from math import cos, pi, sin, tau

import inkform as f
import workforms as h
import works as w
from inkform import SIDES, begin, box, finish, form, grid, tube
from mathutils import Vector
from works_bench import X, Y, Z, around, cut, disc, frame, puffy, ring, rounded, turn, tyre
from works_razor import arm, topper_base

PAINTS = {
    "Body.Rugpull": "14cfa8", "Trim.Rugpull": "fff6e2", "Horn.Copper": "ff7f3f", "Circuit": "1d6d62",
    "Cloth.Rug": "d3274f", "Cloth.Cream": "ffe9c4", "Lamp.Pink": "ff4fd0",
    # Already in the palette of works_parts.py.
    "Candy.Red": "ff2a48", "Shell.White": "fffdf6", "Lamp.Flame": "ffc02e", "Candy.Orange": "ff6a1f",
}
B, T = "Body.Rugpull", "Trim.Rugpull"

# The card has a frame of its own: a across, b forward along it, d up from its back.
LEAN = 0.13
DOWN, UP = Vector((0, cos(LEAN), -sin(LEAN))), Vector((0, sin(LEAN), cos(LEAN)))
CARD = Vector((0, 0.675, 0.354)) + UP * 0.430
FANS = (-0.535, 0.0, 0.535)


def on_card(a, b, d):
    return CARD + X * a + DOWN * b + UP * d


def fan(mat, middle, count, r0, r1, axis, twist=0.030, start=0.0, ink=0.4, sweep=0.5, seen=UP):
    """Swept blades round an axis, each one a thin bent plate."""
    n, u, v = frame(axis)
    for i in range(count):
        a = start + i * tau / count
        verts = []
        for lift in (-0.004, 0.004):
            for r, t, high in ((r0, -0.20, twist * 0.6), (r0, 0.42, -twist * 0.6), ((r0 + r1) / 2, 0.36 + sweep * 0.4, -twist),
                               (r1, 0.16 + sweep, -twist * 0.8), (r1, -0.24 + sweep, twist), ((r0 + r1) / 2, -0.20 + sweep * 0.4, twist)):
                verts.append(Vector(middle) + (u * cos(a + t) + v * sin(a + t)) * r + n * (high + lift))
        faces = [(0, 1, 2, 5), (5, 2, 3, 4), (9 + 2, 6 + 2, 6 + 1, 6 + 0), (6 + 4, 6 + 3, 6 + 2, 6 + 5)]
        faces += [(j, (j + 1) % 6, 6 + (j + 1) % 6, 6 + j) for j in range(6)]
        # Only the side towards you is ever seen. The line needs the whole plate.
        form(mat, verts, [faces[2], faces[3]] if n.dot(seen) > 0 else faces[:2], crease=25, ink=ink, far=False, line=(verts, faces))


# ------------------------------------------------------------------ the card


def card():
    """Board, fins and shroud, in that order from below."""
    F = f.detail
    edge = [(-0.84, -0.27), (0.84, -0.27), (0.84, 0.25), (0.60, 0.25), (0.56, 0.285), (-0.56, 0.285), (-0.60, 0.25), (-0.84, 0.25)]
    cut("Circuit", edge if F else [edge[i] for i in (0, 1, 2, 7)], CARD, X, DOWN, -0.022, 0.0, ink=0.8)
    # Gold teeth along the front: what once sat in a computer now smiles at you.
    for i in range(15 if F else 0):
        if i == 10:
            continue
        a = -0.525 + i * 0.075
        cut("Horn", [(a - 0.026, 0.20), (a + 0.026, 0.20), (a + 0.026, 0.335), (a - 0.026, 0.335)], CARD, X, DOWN, -0.029, 0.006, ink=0.35 if i % 2 else 0)
    # A dark block carries the line, the fins stand proud of it.
    box("Frame", on_card(0, -0.01, 0.045), (1.54, 0.50, 0.090), rot=(-LEAN, 0, 0), bevel=0, ink=0.8)
    for i in range(27 if F else 0):
        a = -0.78 + i * 0.06
        cut("Steel", [(-0.272, 0.004), (0.252, 0.004), (0.252, 0.088), (-0.272, 0.088)], CARD + X * (a - 0.009), DOWN, UP, 0, 0.018, ink=0)
    # The shroud. Its outline has the corners of something that wants to look fast.
    half = [(0.30, -0.300), (0.36, -0.275), (0.70, -0.275), (0.79, -0.315), (0.885, -0.22), (0.885, 0.08), (0.80, 0.285), (0.0, 0.285)]
    outline = [(-x, y) for x, y in half[::-1][1:]] + half if F else [(x, y) for x, y in ((-0.885, -0.29), (0.885, -0.29), (0.885, 0.08), (0.80, 0.285), (-0.80, 0.285), (-0.885, 0.08))]
    holes = [disc(0.232, 28, 8, at=(a, -0.015)) for a in FANS]
    # The lines only follow the outside. Each hole has a hoop of light instead.
    plain = [on_card(x, y, d) for d in (0.090, 0.142) for x, y in outline]
    n = len(outline)
    line = plain, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    cut(B, outline, CARD, X, DOWN, 0.090, 0.142, holes=holes if F else (), line=line, far=line, ink=1.0)
    for k, a in enumerate(FANS):
        c = on_card(a, -0.015, 0)
        if not F:
            turn("Frame", c, [(0.13, 0.225), (0.150, 0.225)], UP, low=8, ink=0)
            turn("Rim.Kit", c, [(0.14, 0.10), (0.160, 0.10)], UP, low=6, ink=0)
            continue
        turn("Bore", c, [(0.091, 0.236), (0.096, 0.236)], UP, 20, ink=0)
        # A ring of light in the middle, and it does not even work any more.
        ring("Lamp.Kart" if k != 1 else "Lug", c, [(0.128, 0.231), (0.1525, 0.231), (0.1525, 0.253)], UP, 32, shut=False, ink=0)
        if k == 1:
            blades(c, 0.35, T)
    # Layers on top: a darker spine between the fans, with bolts.
    for s in SIDES:
        a = s * 0.267
        cut("Frame", [(a - 0.016, -0.215), (a + 0.016, -0.215), (a + 0.040, -0.262), (a - 0.040, -0.262)], CARD, X, DOWN, 0.14, 0.150, ink=0, near=True)
        cut("Frame", [(a - 0.040, 0.212), (a + 0.040, 0.212), (a + 0.018, 0.165), (a - 0.018, 0.165)], CARD, X, DOWN, 0.14, 0.150, ink=0, near=True)
        h.bolts("Horn", [on_card(s * 0.815, -0.235, 0.143)], UP, 0.020, 0.016)
    # Two hoops of copper look out at each end.
    for s in SIDES:
        for b in (-0.13, 0.09) if F else ():
            tube("Horn.Copper", [on_card(s * 0.76, b - 0.070, 0.045), on_card(s * 0.90, b - 0.062, 0.045), on_card(s * 0.90, b + 0.062, 0.045), on_card(s * 0.76, b + 0.070, 0.045)], 0.021, n=5, curve=2, ink=0.5)
    # The strip light, in every colour that made it faster.
    for i, mat in enumerate(("Lamp.Pink", "Lamp.Flame", "Lamp.Kart", "Lamp.Pink", "Lamp.Flame", "Lamp.Kart")):
        a0, a1 = -0.78 + i * 0.26 + 0.006, -0.78 + (i + 1) * 0.26 - 0.006
        cut(mat, [(a0, 0.100), (a1, 0.100), (a1, 0.128), (a0, 0.128)], CARD + DOWN * 0.287, X, UP, -0.012, 0.012, ink=0, near=True)
    # Tape over the fan that gave up, and the price that came off.
    if F:
        for t in (0.62, -0.75):
            u = X * cos(t) + DOWN * sin(t)
            v = -X * sin(t) + DOWN * cos(t)
            cut("Cloth.Cream", [(-0.265, -0.032), (-0.25, -0.012), (-0.27, 0.010), (-0.258, 0.032), (0.262, 0.032), (0.248, 0.008), (0.268, -0.014), (0.25, -0.032)], on_card(0, -0.015, 0), u, v, 0.153 if t > 0 else 0.158, 0.160 if t > 0 else 0.165, ink=0.4)
    price()


def blades(c, start, mat):
    fan(mat, c + UP * 0.128, 8, 0.075, 0.222, UP, twist=0.016, start=start, ink=0.3)
    turn("Frame", c, [(0.10, 0.088), (0.146, 0.088), (0.154, 0.078)], UP, 22, ink=0.4)
    # On the hub, the only thing it ever computed: a line going down.
    u, v = -X, -DOWN
    line = [(-0.052, 0.036), (-0.018, 0.004), (-0.002, 0.018), (0.030, -0.018)]
    for p, q in zip(line, line[1:]):
        p, q = Vector(p), Vector(q)
        n = Vector((p.y - q.y, q.x - p.x)).normalized() * 0.007
        cut("Candy.Red", [tuple(p - n), tuple(q - n), tuple(q + n), tuple(p + n)], c, u, v, 0.15, 0.1575, ink=0)
    cut("Candy.Red", [(0.052, -0.040), (0.044, -0.004), (0.016, -0.032)], c, u, v, 0.15, 0.1575, ink=0)


def price():
    """The sticker. One corner has let go."""
    c = on_card(-0.775, 0.215, 0.205)
    u = (-X * 0.95 + DOWN * -0.24 + UP * 0.20).normalized()
    v = (UP * 0.62 - DOWN * 0.78)
    v = (v - u * v.dot(u)).normalized()
    burst = [(r * 1.0 * cos(t), r * sin(t)) for i, t in enumerate(around(24, 0.13)) for r in [0.150 if i % 2 else 0.125]]
    cut("Glow", burst if f.detail else disc(0.14, 8, 6), c, u, v, -0.006, 0.006, ink=0.7, far=False)
    if f.detail:
        scrawl("Candy.Red", "-99%", c, u, v, 0.070, 0.017, 0.005, 0.0095)


STROKES = {
    "-": (1.6, [(0, 2, 1.6, 2)]),
    "9": (2.3, [(2.3, 2, 0, 2), (0, 2, 0, 4), (0, 4, 2.3, 4), (2.3, 4, 2.3, 0), (2.3, 0, 0.2, 0)]),
    "%": (2.6, [(0.1, 0, 2.5, 4), (0.1, 3.9, 0.1, 3.0), (2.5, 1.0, 2.5, 0.1)]),
}


def scrawl(mat, text, c, u, v, high, fat, d0, d1):
    unit = high / 4
    wide = [STROKES[ch][0] for ch in text]
    x = -(sum(wide) + 1.2 * (len(text) - 1)) / 2
    for ch, size in zip(text, wide):
        for a, b, p, q in STROKES[ch][1]:
            s, e = Vector(((x + a) * unit, (b - 2) * unit)), Vector(((x + p) * unit, (q - 2) * unit))
            way = (e - s).normalized() * fat / 2
            n = Vector((-way.y, way.x))
            cut(mat, [tuple(s - way - n), tuple(e + way - n), tuple(e + way + n), tuple(s - way + n)], c, u, v, d0, d1, ink=0)
        x += size + 1.2


# -------------------------------------------------------------- what carries it


def spine():
    """A second board is the floor. Its gold contacts are the side skirts."""
    floor = f.mirror([(0.16, 1.00), (0.17, 0.42), (0.40, 0.30), (0.62, 0.26), (0.62, -0.34), (0.40, -0.40), (0.27, -0.58), (0.27, -1.10)])
    cut("Circuit", floor, (0, 0, 0), X, Y, 0.125, 0.170, ink=0.9)
    for s in SIDES:
        for i in range(8 if f.detail else 0):
            y = -0.295 + i * 0.074
            if s > 0 and -0.26 < y < 0.08:
                continue  # under the rug
            box("Horn", (s * 0.622, y, 0.128), (0.022, 0.050, 0.100), bevel=0, ink=0)
    # The slot it was torn out of holds the card up.
    box("Frame", (0, 0.72, 0.30), (0.36, 0.46, 0.27), top=(0.85, 0.9), bevel=0, ink=0.6)
    if f.detail:
        for s in SIDES:
            tube("Steel", [(s * 0.13, 0.52, 0.40), on_card(s * 0.13, -0.10, -0.03)], 0.030, n=6, curve=1, ink=0.6)
            turn("Steel", (s * 0.300, 0.609, 0.550), [(-0.014, 0.050), (0.018, 0.050)], (-s * 0.120, 0, 0.195), 14, ink=0)
            h.coil("Horn.Copper", (s * 0.300, 0.609, 0.550), (s * 0.430, 0.609, 0.345), 0.045, 0.0145, turns=3.5, per=6, m=3)
    turn("Steel", (0, 0.95, 0.255), [(0, 0.079), (0.12, 0.079)], "Y", 16, 5, ink=0.6, far=False)
    turn("Horn", (0, 0.978, 0.255), [(0, 0.105), (0.03, 0.105)], "Y", 22, ink=0, near=True)
    # Number plate under the brow.
    lo, hi = Vector((0, 1.000, 0.375)), Vector((0, 0.905, 0.590))
    up = (hi - lo).normalized()
    plate = rounded([(-0.225, 0.0), (0.225, 0.0), (0.255, 0.09), (0.225, 0.225), (-0.225, 0.225), (-0.255, 0.09)], 0.03, 2)
    cut(B, plate, lo, -X, up, -0.05, 0.012, ink=0.8)
    q = lambda x, t: lo + X * x + up * t
    f.decal("Number", [q(0.15, 0.012), q(-0.15, 0.012), q(-0.15, 0.213), q(0.15, 0.213)], on=B)


def towers():
    """Cooling towers for side pods: a stack of fins on three copper pipes."""
    F = f.detail
    for s in SIDES:
        box("Frame", (s * 0.475, -0.045, 0.320), (0.24, 0.48, 0.27), bevel=0, ink=0.8)
        for i in range(12 if F else 0):
            y = -0.285 + i * 0.0436
            cut("Steel", [(0.342, 0.185), (0.605, 0.185), (0.620, 0.215), (0.600, 0.470), (0.342, 0.470)], (0, y - 0.0085, 0), X * s, Z, 0 if s < 0 else -0.017, 0.017 if s < 0 else 0, ink=0)
        # Its lid in the kart's paint, with a dark gap below.
        lid = [(0.325, -0.345), (0.560, -0.345), (0.632, -0.27), (0.632, 0.20), (0.56, 0.262), (0.325, 0.262)]
        lid = [(s * x, y) for x, y in lid]
        cut(B, rounded(lid if s > 0 else lid[::-1], 0.04, 1), (0, 0, 0.483), X, Y, 0, 0.040, bevel=0.012, ink=0.9, far=False)
        for k in range(3 if F else 0):
            x, z = s * (0.390 + k * 0.080), 0.245 + k * 0.075
            # Round the front of the tower, then up to the card.
            tube("Horn.Copper", [(x, 0.225, z), (x, 0.300, z + 0.02), (x - s * 0.02, 0.335, 0.60), on_card(x - s * 0.03, -0.20, 0.0)], 0.024, n=5, curve=2, ink=0.5)
    # Where a flank has nothing hanging over it, it may be decorated.
    p = [(-0.640, 0.205, 0.222), (-0.640, -0.285, 0.222), (-0.640, -0.285, 0.418), (-0.640, 0.205, 0.418)]
    cut(B, rounded([(-0.29, 0.215), (0.20, 0.215), (0.225, 0.32), (0.18, 0.425), (-0.27, 0.425), (-0.305, 0.32)], 0.025, 1), (-0.645, 0, 0), Y, Z, -0.012, 0.016, ink=0.8, near=True)
    f.decal("Side", p, on=B, fit=False)


def cloth(x, t):
    """The rug: x across it, t in metres from under the seat out over the tower."""
    path = [(0.18, 0.405), (0.32, 0.535), (0.42, 0.552), (0.56, 0.556), (0.655, 0.535), (0.700, 0.44), (0.715, 0.30), (0.745, 0.185), (0.80, 0.125), (0.89, 0.118)]
    pts = [Vector(p) for p in path]
    at = 0.0
    for a, b in zip(pts, pts[1:]):
        size = (b - a).length
        if at + size >= t or b is pts[-1]:
            k = (t - at) / size
            way = (b - a).normalized()
            p = a.lerp(b, k)
            break
        at += size
    # It does not lie straight, because it is leaving.
    slide = 0.10 * t - 0.03
    ripple = 0.010 * sin(t * 19) if t > 0.45 else 0.0
    n = Vector((way.y, 0, way.x * -1))
    out = Vector((-way.y, 0, way.x))
    return Vector((p.x, -0.055 + x - slide, p.y)) + out * ripple, out


def rug():
    """An actual rug. Hand-knotted. It has other plans."""
    F = f.detail
    half, long = 0.185, 0.96
    stops = [0.0, 0.10, 0.19, 0.29, 0.38, 0.43, 0.49, 0.56, 0.63, 0.70, 0.76, 0.82, 0.89, long] if F else [0.0, 0.20, 0.40, 0.55, 0.75, long]

    def strip(mat, x0, x1, t0, t1, lift, ink=0.0, near=False):
        ts = [t0] + [t for t in stops if t0 + 0.004 < t < t1 - 0.004] + [t1]
        rows = []
        for t in ts:
            (p, n), (q, m) = cloth(x0, t), cloth(x1, t)
            rows.append([p + n * lift, q + m * lift, q - m * 0.006, p - n * 0.006])
        form(mat, *grid(rows), crease=60, ink=ink, near=near)

    strip("Cloth.Rug", -half, half, 0, long, 0.008, ink=0.9)
    for x0, x1 in ((-0.160, -0.143), (0.143, 0.160)):
        strip("Cloth.Cream", x0, x1, 0.12, long - 0.035, 0.012, near=True)
    strip("Cloth.Cream", -0.16, 0.16, long - 0.052, long - 0.035, 0.012, near=True)
    if not F:
        return
    # Medallions, as they should be.
    for t, r in ((0.345, 0.080), (0.705, 0.078), (0.835, 0.050)):
        for mat, k, lift in (("Cloth.Cream", 1.0, 0.012), (B, 0.66, 0.0155), ("Cloth.Rug", 0.30, 0.019)):
            corners = [(-r * k * 1.15, t), (0, t - r * k), (r * k * 1.15, t), (0, t + r * k)]
            lo = [cloth(x, q)[0] - cloth(x, q)[1] * 0.004 for x, q in corners]
            hi = [cloth(x, q)[0] + cloth(x, q)[1] * lift for x, q in corners]
            form("Lamp.Kart" if mat is B else mat, lo + hi, [(0, 1, 3), (1, 2, 3), (4, 5, 7), (5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], crease=60, ink=0)
    for i in range(10):
        x = -half + 0.018 + i * (2 * half - 0.036) / 9
        p, n = cloth(x, long)
        q = cloth(x, long - 0.03)[0]
        way = (p - q).normalized()
        end = p + way * (0.075 + 0.012 * sin(i * 2.3)) + Y * 0.012 * sin(i * 1.7)
        side = Y * 0.0085
        form("Cloth.Cream", [p - side + n * 0.007, p + side + n * 0.007, end + side * 1.3, end - side * 1.3, p - side - n * 0.007, p + side - n * 0.007], [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2), (0, 4, 5, 1)], ink=0.4)


def seat():
    """The driver sits on the chip itself, against its steel lid."""
    F = f.detail
    foot, tip = Vector((0, -0.42, 0.40)), Vector((0, -0.575, 0.985))
    up = (tip - foot).normalized()
    back = X.cross(up)
    back = back if back.y < 0 else -back
    size = (tip - foot).length
    side = up.cross(back)
    # The green carrier, clipped at one corner as chips are.
    square = [(-0.255, 0.03), (0.255, 0.03), (0.255, size - 0.075), (0.18, size), (-0.255, size)]
    cut("Circuit", square, foot, side, up, -0.012, 0.018, ink=0.9)
    lid = rounded([(-0.195, 0.085), (0.195, 0.085), (0.195, size - 0.06), (-0.195, size - 0.06)], 0.035, 2)
    cut("Steel", lid, foot, side, up, 0.016, 0.052, bevel=0.012, ink=0.6)
    if F:
        # Gold legs on its edge.
        for i in range(7):
            t = 0.09 + i * 0.067
            for s in SIDES:
                cut("Horn", [(s * 0.248, t), (s * 0.292, t), (s * 0.292, t + 0.024), (s * 0.248, t + 0.024)][:: s], foot, side, up, -0.006, 0.012, ink=0)
        # Lettering burnt into the lid.
        for t, x0, x1 in ((0.46, -0.13, 0.08), (0.42, -0.13, 0.13), (0.38, -0.13, -0.02)):
            cut("Block", [(x0, t), (x1, t), (x1, t + 0.018), (x0, t + 0.018)], foot, side, up, 0.05, 0.0555, ink=0)
        front = -back
        cut("Frame", rounded([(-0.21, 0.02), (0.21, 0.02), (0.21, size - 0.05), (-0.21, size - 0.05)], 0.05, 2), foot, -side, up, 0.010, 0.050, ink=0.5)
    # The pan it stands on.
    box("Frame", (0, -0.13, 0.285), (0.58, 0.62, 0.25), top=(0.92, 0.94), bevel=0, ink=0.7)
    for s in SIDES:
        box(B, (s * 0.292, -0.135, 0.405), (0.055, 0.60, 0.11), top=(0.7, 0.9), bevel=0.014, ink=0.8, near=True)


def capacitors():
    """Two tall cans. They hold the tail, and a grudge."""
    for s in SIDES:
        c = Vector((s * 0.325, -0.98, 0.17))
        turn(B, c, [(0.0, 0.066), (0.025, 0.074), (0.625, 0.074), (0.65, 0.066)], "Z", 18, 6, ink=0.9, far=False)
        turn("Steel", c, [(0.64, 0.066), (0.700, 0.066), (0.712, 0.056)], "Z", 18, 6, ink=0.6)
        if not f.detail:
            continue
        turn("Frame", c, [(0.075, 0.0755), (0.105, 0.0755)], "Z", 20, ends=False, ink=0)
        # The pale stripe with its minus signs faces whoever is behind.
        for z in (0.27, 0.37, 0.47):
            box(T, c + Vector((0, -0.070, z)), (0.050, 0.014, 0.016), bevel=0, ink=0)
        lamp(s)
        tube("Steel", [(s * 0.30, -1.02, 0.205), (s * 0.39, -1.165, 0.25), (s * 0.405, -1.150, 0.37), (s * 0.375, -1.02, 0.47)], 0.024, n=6, curve=2, ink=0.6)
        box("Steel", (s * 0.335, -0.885, 0.700), (0.07, 0.12, 0.06), bevel=0.010, ink=0.5)
    box("Frame", (0, -0.80, 0.470), (0.50, 0.44, 0.092), top=(0.96, 0.96), bevel=0, ink=0.7)
    box("Frame", (0, -0.86, 0.32), (0.44, 0.50, 0.24), bevel=0, ink=0)


def lamp(s):
    """A display port each side. They are full of red."""
    c = Vector((s * 0.325, -1.075, 0.565))
    shape = [(-0.066, -0.038), (0.066, -0.038), (0.066, 0.012), (0.040, 0.038), (-0.066, 0.038)]
    shape = shape if s > 0 else [(-x, y) for x, y in reversed(shape)]
    cut("Steel", [(x * 1.30, y * 1.45) for x, y in shape], c, X, Z, 0.0, 0.050, ink=0.7)
    cut("Stop.Kart", shape, c, X, Z, 0.040, 0.057, ink=0)
    cut("Paper", [(-0.046, 0.010), (-0.012, 0.010), (-0.012, 0.022), (-0.046, 0.022)], c, X, Z, 0.05, 0.061, ink=0)


def bracket():
    """The metal bracket with its ports is the rear face, slots, screws and all."""
    F = f.detail
    y = -1.118
    face = [(-0.435, 0.185), (0.435, 0.185), (0.435, 0.44), (0.405, 0.475), (0.250, 0.475), (0.235, 0.515), (-0.235, 0.515), (-0.250, 0.475), (-0.405, 0.475), (-0.435, 0.44)]
    cut("Steel", face if F else [face[i] for i in (0, 1, 2, 7 + 2)], (0, y, 0), X, Z, 0.0, 0.026, ink=0.9)
    if not F:
        for s in SIDES:
            box("Stop.Kart", (s * 0.325, -1.12, 0.565), (0.15, 0.04, 0.09), bevel=0, ink=0.7)
        return
    # A dark field where the exhausts bolt on.
    cut("Lug", rounded([(-0.225, 0.262), (0.225, 0.262), (0.225, 0.492), (-0.225, 0.492)], 0.03, 2), (0, y, 0), X, Z, 0.02, 0.032, ink=0.4)
    for s in SIDES:
        # Two ports a side, and the air slots above.
        for z, wide in ((0.225, 0.062), (0.300, 0.062)):
            port = [(-wide, -0.022), (wide, -0.022), (wide, 0.006), (wide * 0.72, 0.024), (-wide * 0.72, 0.024), (-wide, 0.006)]
            cut("Bore", port, (s * 0.332, y, z), X, Z, 0.02, 0.029, ink=0)
            cut("Horn", [(-wide * 0.62, -0.006), (wide * 0.62, -0.006), (wide * 0.62, 0.005), (-wide * 0.62, 0.005)], (s * 0.332, y, z), X, Z, 0.02, 0.033, ink=0)
        for i in range(4):
            x = s * 0.332 + (i - 1.5) * 0.036
            cut("Bore", [(x - 0.010, 0.355), (x + 0.010, 0.355), (x + 0.010, 0.435), (x - 0.010, 0.435)], (0, y, 0), X, Z, 0.02, 0.029, ink=0)
        h.bolts("Horn", [(s * 0.415, y - 0.024, 0.205)], (0, -1, 0), 0.018, 0.014)
    # The tongue it was screwed down by, bent. It is the bumper now.
    bar = [(-0.58, 0.0), (0.58, 0.0), (0.58, 0.075), (-0.58, 0.075)]
    cut(T, rounded(bar, 0.03, 2), (0, -1.225, 0.165), X, Z, 0.0, 0.042, ink=0.8)
    for s in SIDES:
        box("Steel", (s * 0.30, -1.18, 0.20), (0.075, 0.12, 0.05), bevel=0, ink=0.5)
        cut("Bore", rounded([(-0.05, -0.012), (0.05, -0.012), (0.05, 0.012), (-0.05, 0.012)], 0.012, 2), (s * 0.47, -1.225, 0.2025), X, Z, 0.035, 0.045, ink=0)
        for k in range(2):
            x = s * (0.10 + k * 0.095)
            cut("Candy.Red", [(x - 0.036, 0.004), (x - 0.006, 0.004), (x + 0.026, 0.071), (x - 0.004, 0.071)], (0, -1.225, 0.165), X, Z, 0.035, 0.0455, ink=0)


def dash():
    """A little display on the back of the card. It has bad news."""
    c = on_card(0, -0.285, 0.075)
    look = Vector((0, -0.92, 0.39)).normalized()
    up = Z - look * look.z
    cut("Tar", rounded([(-0.15, -0.055), (0.15, -0.055), (0.15, 0.055), (-0.15, 0.055)], 0.02, 2), c, X, up, -0.03, 0.022, ink=0.6)
    cut("Bore", [(-0.128, -0.038), (0.128, -0.038), (0.128, 0.038), (-0.128, 0.038)], c, X, up, 0.015, 0.024, ink=0)
    for i, z in enumerate((0.028, 0.010, 0.016, -0.004, -0.008, -0.022)):
        x = -0.105 + i * 0.042
        cut("Lamp.Pink" if i % 2 else "Lamp.Kart", [(x - 0.014, -0.032), (x + 0.014, -0.032), (x + 0.014, z), (x - 0.014, z)], c, X, up, 0.02, 0.027, ink=0)


# ------------------------------------------------------------- its own parts


def case():
    """Wheels: Hot Air. Case fans that never cooled a thing, held on by cable ties."""
    root = begin("Wheels_case")
    c = Vector((0, 0, 0))
    line = [(-0.176, 0.315), (-0.170, 0.360), (-0.135, 0.396), (0.135, 0.396), (0.170, 0.360), (0.178, 0.335)]
    if not f.detail:
        tyre("Tar", [(-0.17, 0.31), (-0.13, 0.4), (0.13, 0.4), (0.172, 0.31)], ())
        turn("Lamp.Kart", c, [(0.150, 0.325), (0.176, 0.325)], low=10, ink=0)
        turn("Rim.Kit", c, [(0.160, 0.255), (0.182, 0.255)], low=8, ink=0)
        turn("Frame", c, [(-0.165, 0.32), (-0.16, 0.32)], low=6, ink=0)
        return finish(root)
    tyre("Tar", [(-0.165, 0.27), *line], line[1:-1], n=38, crease=60)
    turn("Frame", c, [(-0.150, 0.300), (-0.144, 0.300)], n=20, ink=0)
    # The square housing went. Its ring of light stayed, under a rolled lip.
    ring("Lamp.Kart", c, [(0.160, 0.340), (0.187, 0.334), (0.187, 0.306)], n=38, shut=False, ink=0)
    ring("Body.Kit", c, [(0.150, 0.308), (0.196, 0.308), (0.200, 0.292), (0.180, 0.280)], n=36, shut=False, ink=0)
    ring("Frame", c, [(0.182, 0.281), (0.03, 0.272), (0.03, 0.290), (0.182, 0.290)], n=28, ink=0)
    ring("Tar", c, [(0.150, 0.3095), (0.198, 0.3095), (0.198, 0.304)], n=30, shut=False, ink=0)
    turn("Bore", c, [(0.03, 0.276), (0.036, 0.276)], n=18, ink=0)
    fan("Rim.Kit", (0.120, 0, 0), 7, 0.080, 0.266, X, twist=0.040, start=0.2, ink=0.5, sweep=0.75, seen=X)
    turn("Frame", c, [(0.05, 0.100), (0.168, 0.100), (0.182, 0.084)], n=20, ink=0.5)
    turn("Trim.Kit", c, [(0.176, 0.078), (0.186, 0.078)], n=20, ink=0)
    # The line goes down, whichever way it turns.
    zig = [(-0.058, 0.040), (-0.020, 0.000), (0.002, 0.016), (0.034, -0.024)]
    for p, q in zip(zig, zig[1:]):
        p, q = Vector(p), Vector(q)
        n = Vector((p.y - q.y, q.x - p.x)).normalized() * 0.008
        cut("Candy.Red", [tuple(p - n), tuple(q - n), tuple(q + n), tuple(p + n)], c, Y, Z, 0.18, 0.192, ink=0)
    cut("Candy.Red", [(0.056, -0.050), (0.050, -0.008), (0.014, -0.038)], c, Y, Z, 0.18, 0.192, ink=0)
    # Cable ties for tread. Their ends were never cut off.
    for i, t in enumerate(around(8)):
        u, v = Y * cos(t) + Z * sin(t), -Y * sin(t) + Z * cos(t)
        path = [(-0.180, 0.345), (-0.140, 0.403), (0.140, 0.403), (0.182, 0.340)]
        rows = [[X * (x + (0.004 if x > 0 else -0.004)) + u * r + v * d for r, d in ((r0, -0.017), (r0, 0.017), (r0 - 0.012, 0.017), (r0 - 0.012, -0.017))] for x, r0 in path]
        form("Shell.White", *grid(rows), crease=30, ink=0.5, far=False)
        box("Shell.White", X * 0.06 + u * 0.402, (0.055, 0.05, 0.05), rot=(t, 0, 0), bevel=0, ink=0)
    finish(root)


def bull():
    """Nose: Bull Run. A pair of chrome horns and a brass ring. It stopped running
    when the money did."""
    root = begin("Nose_bull")
    F = f.detail
    # The brow: a heavy bar, thick in the middle.
    brow = [(-0.36, 0.060), (-0.24, 0.095), (0.0, 0.110), (0.24, 0.095), (0.36, 0.060)] if F else [(-0.36, 0.07), (0, 0.11), (0.36, 0.07)]
    n = 14 if F else 6
    form("Body.Kit", *grid([[Vector((x, 0.130 - 0.25 * x * x + 0.105 * cos(i * tau / n), -0.030 + r * sin(i * tau / n))) for i in range(n)] for x, r in brow]), crease=60, far=False)
    for s in SIDES:
        horn = [(s * 0.34, 0.105, -0.03), (s * 0.56, 0.120, -0.075), (s * 0.77, 0.175, -0.040), (s * 0.885, 0.255, 0.110), (s * 0.880, 0.330, 0.300)]
        tube("Steel", horn, [0.088, 0.082, 0.066, 0.044, 0.006], n=8, low=5, curve=3, ink=0.9, crease=75, far=False)
        # Cuffs where the horns come off, and brass at the tips.
        if F:
            turn("Horn", horn[0], [(-0.03, 0.098), (0.0, 0.108), (0.035, 0.108), (0.05, 0.096)][1:3], (s, 0.05, -0.15), 20, ink=0.6)
            tube("Horn", [Vector(horn[3]).lerp(Vector(horn[4]), 0.52) + Vector((s * 0.006, 0, 0)), Vector(horn[4]).lerp(Vector(horn[3]), 0.2), horn[4]], [0.031, 0.020, 0.008], n=8, curve=1, ink=0.5, far=False)
    # The muzzle below, with nostrils, and a frown on top.
    muzzle = [(0.05, 0.150, 0.085), (0.20, 0.165, 0.092), (0.285, 0.150, 0.080), (0.315, 0.115, 0.058)]
    if F:
        form("Trim.Kit", *grid([[Vector((a * cos(i * tau / 14), y, -0.115 + b * sin(i * tau / 14))) for i in range(14)] for y, a, b in muzzle]), crease=60, ink=0.9, far=False)
        for s in SIDES:
            turn("Bore", (s * 0.070, 0.309, -0.100), [(-0.02, 0.026), (0.006, 0.026)], (s * 0.25, 1, 0.1), 12, ink=0)
            # Eyes that have seen the chart.
            c, look = Vector((s * 0.120, 0.222, 0.015)), Vector((s * 0.12, 0.92, 0.36)).normalized()
            turn("Paper", c, [(-0.03, 0.046), (0.010, 0.046)], look, 16, ink=0.5)
            turn("Bore", c + Vector((-s * 0.010, 0, -0.012)), [(0, 0.022), (0.024, 0.022)], look, 10, ink=0)
            up = (Z - look * look.z).normalized()
            lid = [(-0.058, 0.000), (0.058, 0.030), (0.052, 0.062), (-0.046, 0.058)]
            cut("Body.Kit", lid if s > 0 else [(-x, y) for x, y in reversed(lid)], c, look.cross(up) * -1, up, -0.02, 0.022, ink=0.6)
        box("Frame", (0, 0.03, -0.03), (0.30, 0.12, 0.15), bevel=0.012, ink=0.6)
    else:
        box("Trim.Kit", (0, 0.20, -0.12), (0.30, 0.22, 0.15), bevel=0)
    finish(root)
    pivot = Vector((0, 0.318, -0.125))
    hoop = begin("Nose_bullRing", pivot, root)
    w.motion(hoop, "sway", gain=0.9)
    if F:
        ring("Horn", pivot - Z * 0.062 + Y * 0.012, [(-0.012, 0.058), (0.0, 0.046), (0.012, 0.058), (0.0, 0.074)], "Y", 18, ink=0.6)
    else:
        turn("Horn", pivot - Z * 0.062 + Y * 0.012, [(-0.01, 0.07), (0.01, 0.07)], "Y", low=5, ink=0)
    finish(hoop)


def heater():
    """Engine: Space Heater. The one thing it was ever good at."""
    root = begin("Engine_heater")
    F = f.detail
    # A bent mirror behind three glowing bars, open towards whoever follows.
    n = 8 if F else 3
    turns = [(i / n - 0.5) * 2.5 for i in range(n + 1)]
    arc = [(0.120 - 0.23 * (1 - cos(t)) / (1 - cos(1.25)), 0.182 + 0.165 * sin(t) / sin(1.25)) for t in turns]
    rows = [[Vector((x, y + d, z)) for x, d in ((-0.225, 0), (0.225, 0), (0.225, 0.014), (-0.225, 0.014))] for y, z in arc]
    form("Steel", *grid(rows), crease=60, ink=0.6)
    for k, z in enumerate((0.085, 0.175, 0.265)):
        turn("Lamp.Flame" if k != 1 or not F else "Candy.Orange", (0, -0.085, z), [(-0.205, 0.022), (0.205, 0.022)], "X", 10, 4, ink=0.7 if F else 0)
        for i in range(6 if F else 0):
            turn("Shell.White", (-0.17 + i * 0.068, -0.085, z), [(-0.010, 0.029), (0.010, 0.029)], "X", 8, ink=0)
    # Housing in the kart's paint.
    for s in SIDES:
        cheek = [(-0.185, 0.0), (0.125, 0.0), (0.165, 0.10), (0.165, 0.26), (0.120, 0.36), (-0.185, 0.36), (-0.205, 0.33), (-0.205, 0.03)]
        cut("Body.Kit", rounded(cheek, 0.035, 2) if F else cheek[::2], (s * 0.228 - 0.014, 0, 0), Y, Z, 0, 0.028, bevel=0.006, ink=0.8 if F else 0)
    box("Body.Kit", (0, -0.020, 0.372), (0.485, 0.345, 0.044), top=(0.95, 0.88), bevel=0.012, ink=0.8, near=True)
    box("Frame", (0, -0.03, 0.012), (0.44, 0.33, 0.03), bevel=0, ink=0.6, near=True)
    if F:
        # The guard, as if anybody ever cared.
        for i in range(7):
            x = -0.186 + i * 0.062
            tube("Steel", [(x, -0.185, 0.015), (x, -0.225, 0.09), (x, -0.225, 0.27), (x, -0.185, 0.350)], 0.0085, n=5, curve=1, ink=0.35)
        tube("Steel", [(-0.21, -0.222, 0.182), (0.21, -0.222, 0.182)], 0.010, n=5, curve=1, ink=0.35)
        # Vents, a dial turned to the end, and a plug that goes to nowhere.
        for i in range(5):
            cut("Bore", [(-0.15 + i * 0.05, -0.11), (-0.125 + i * 0.05, -0.11), (-0.125 + i * 0.05, 0.06), (-0.15 + i * 0.05, 0.06)], (0, 0, 0.39), X, Y, 0, 0.0065, ink=0)
        turn("Horn", (0.165, -0.02, 0.390), [(0, 0.040), (0.026, 0.040), (0.034, 0.030)], "Z", 14, ink=0.5)
        box("Candy.Red", (0.165, -0.040, 0.426), (0.010, 0.034, 0.008), bevel=0, ink=0)
        h.cable("Shell.White", [(-0.23, 0.08, 0.05), (-0.27, 0.14, 0.14), (-0.25, 0.17, 0.30), (-0.19, 0.10, 0.42)], 0.014, n=6, curve=3)
        box("Shell.White", (-0.165, 0.05, 0.425), (0.075, 0.085, 0.06), rot=(0, 0, 0.6), bevel=0.012, ink=0.6)
        for k in (-1, 1):
            tube("Horn", [(-0.150 + k * 0.016, 0.012 + k * 0.010, 0.425), (-0.122 + k * 0.016, -0.030 + k * 0.010, 0.425)], 0.007, n=5, curve=1, ink=0.3)
    finish(root)


def plug():
    """Exhaust: Unplugged. Two bundles of power cable. The plugs were rated for it."""
    root = begin("Exhaust_plug")
    F = f.detail
    tips = []
    for s in SIDES:
        colours = ("Body.Kit", "Frame", "Trim.Kit") if s > 0 else ("Trim.Kit", "Frame", "Body.Kit")
        end, d = Vector((s * 0.135, -0.235, 0.035)), Vector((s * 0.12, -1, 0.16)).normalized()
        u = (X - d * X.dot(d)).normalized()
        v = u.cross(d)
        v = v if v.z > 0 else -v
        tips.append((s, end, d, u, v))
        for k in range(3 if F else 0):
            for row in (-1, 1):
                a = end + u * (k - 1) * 0.050 + v * row * 0.026 - d * 0.02
                b = Vector((s * (0.10 + k * 0.03), 0.04, -0.03 + row * 0.028))
                m = a.lerp(b, 0.5) + Z * (0.045 + row * 0.022) + X * s * 0.030
                tube(colours[k], [b, m, a], 0.0235, n=5, curve=2, ink=0.5)
        if F:
            cut("Horn", [(-0.092, -0.066), (0.092, -0.066), (0.092, 0.066), (-0.092, 0.066)], end - d * 0.075, u, v, -0.010, 0.010, ink=0.5)
        # The plug itself, soft at one corner.
        mouth = [(-0.092, -0.062), (0.070, -0.062), (0.100, -0.082), (0.094, 0.062), (-0.092, 0.062)]
        cut("Tar", rounded(mouth, 0.018, 2) if F else mouth, end, u, v, *((0, 0.13) if u.cross(v).dot(d) > 0 else (-0.13, 0)), bevel=0.008, ink=0.8)
        face = end + d * 0.130
        for k in range(3 if F else 0):
            for row in (-1, 1):
                hot = k == 2 and row < 0
                p = face + u * (k - 1) * 0.056 + v * row * 0.028
                turn("Lamp.Flame" if hot else "Bore", p, [(-0.01, 0.0200), (0.004, 0.0200)], d, 6, ink=0)
                if not hot:
                    turn("Horn", p, [(-0.01, 0.0095), (0.007, 0.0095)], d, 5, ink=0)
        if F:
            # What dripped, dripped.
            q = end + u * 0.085 - v * 0.066 + d * 0.07
            tube("Tar", [q, q - Z * 0.035, q - Z * 0.066, q - Z * 0.080], [0.020, 0.012, 0.016, 0.005], n=6, curve=2, ink=0.5)
            box("Trim.Kit", end + v * 0.066 + d * 0.055, (0.060, 0.080, 0.020), bevel=0.006, ink=0.5)
    box("Frame", (0, 0.045, -0.015), (0.40, 0.09, 0.12), bevel=0.012, ink=0.7, near=True)
    finish(root)
    # Sparks, when it all becomes too much.
    for s, end, d, u, v in tips:
        tip = end + d * 0.145
        bolt = begin("Exhaust_plug" + "LR"[s < 0], tip, root)
        w.motion(bolt, "puff", axis=[1, 1, 1], rest=-0.45)
        for turn_, long in ((0.0, 0.42), (0.75, 0.32), (-0.8, 0.34)) if F else ((0.0, 0.4),):
            way = (d * cos(turn_) + u * sin(turn_)).normalized()
            side = way.cross(v).normalized()
            zig = [(0.0, -0.022), (0.45, -0.060), (0.42, -0.010), (1.0, -0.010), (0.50, 0.062), (0.54, 0.012), (0.0, 0.030)]
            cut("Lamp.Flame", [(a * long, b * 1.3) for a, b in zig], tip, way, (side + v * 0.35).normalized(), -0.008, 0.008, ink=0.6, far=False)
        finish(bolt)


def crash():
    """Tail: Line Go Down. The whole story in one arrow."""
    from works_tails import handles

    root = begin("Tail_crash")
    F = f.detail
    handles((0.30, 0.03, 0.02))
    v = Vector((0, 0.20, 0.98)).normalized()
    o = Vector((0, 0.0, 0.0))
    # A frame of steel with a floor in the kart's paint: the chart it hangs in.
    cut("Body.Kit", rounded([(-0.86, -0.045), (0.86, -0.045), (0.86, 0.045), (-0.86, 0.045)], 0.035, 2), o, X, v, -0.034, 0.030, bevel=0.008, ink=0.9)
    cut("Trim.Kit", [(-0.80, -0.012), (0.80, -0.012), (0.80, 0.012), (-0.80, 0.012)], o, X, v, 0.0, 0.0345, ink=0, near=True)
    for x, top in ((-0.60, 0.40), (-0.20, 0.31), (0.20, 0.33), (0.60, 0.17)) if F else ():
        tube("Steel", [o + X * x + v * 0.03 + Y * 0.02, o + X * x + v * top + Y * 0.02], 0.016, n=6, curve=1, ink=0.5)
    # Up a little, so that everybody gets in. Then down.
    line = [(-0.84, 0.20), (-0.56, 0.42), (-0.30, 0.235), (0.02, 0.44), (0.42, 0.195)]
    fat = 0.058
    left, right = [], []
    pts = [Vector(p) for p in line]
    for i, p in enumerate(pts):
        a = (p - pts[i - 1]).normalized() if i else (pts[1] - p).normalized()
        b = (pts[i + 1] - p).normalized() if i < len(pts) - 1 else a
        n = Vector((-(a + b).y, (a + b).x)).normalized()
        k = fat / max(0.5, n.dot(Vector((-a.y, a.x))))
        left.append(tuple(p + n * k))
        right.append(tuple(p - n * k))
    way = (pts[-1] - pts[-2]).normalized()
    n = Vector((-way.y, way.x))
    head = [tuple(pts[-1] + n * 0.155), tuple(pts[-1] + way * 0.335), tuple(pts[-1] - n * 0.155)]
    cut("Candy.Red", right + head[::-1] + left[::-1], o, X, v, -0.030, 0.030, bevel=0.012, ink=1.0, folds=())
    if F:
        # A highlight along the top of the line, as on a sticker.
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            d = (b - a).normalized()
            m = Vector((-d.y, d.x)) * 0.022
            a, b = a + d * 0.05 + m, b - d * 0.07 + m
            q = Vector((-d.y, d.x)) * 0.0075
            for d0, d1 in ((0.025, 0.0335), (-0.0335, -0.025)):
                cut("Shell.White", [tuple(a - q), tuple(b - q), tuple(b + q), tuple(a + q)], o, X, v, d0, d1, ink=0)
        # The support level. It did not support anything.
        for i in range(9):
            x = -0.78 + i * 0.185
            cut("Lamp.Kart", [(x, 0.090), (x + 0.10, 0.090), (x + 0.10, 0.104), (x, 0.104)], o + Y * 0.018, X, v, -0.007, 0.007, ink=0)
    finish(root)


def build():
    chassis()
    case()
    bull()
    heater()
    plug()
    crash()


def chassis():
    h.thrifty()
    root = begin("Rugpull")
    pieces = [card, spine, towers, rug, seat, capacitors, bracket]
    if f.detail:
        pieces += [dash, topper_base]
    for piece in pieces:
        piece()
    finish(root)
    if f.detail:
        for s, t in ((1, "L"), (-1, "R")):
            arm(root, "Front" + t, s * 0.205, 0.609, 0.265, 0.354, 0.488)
            arm(root, "Rear" + t, s * 0.255, -0.777, 0.345, 0.432, 0.430)
            c = on_card(s * 0.535, -0.015, 0)
            part = begin("RugpullFan" + t, c + UP * 0.128, root)
            w.motion(part, "spin", axis=[0, UP.y, UP.z], idle=1.5 * s, rev=16 * s)
            blades(c, 0.1, "Rim.Kit")
            finish(part)
    h.sides_back()
