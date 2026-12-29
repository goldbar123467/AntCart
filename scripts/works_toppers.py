"""Toppers: thin at the bottom, up to 1.25 high, beside the seat. Everything above
the foot sways."""

from math import cos, pi, sin, tau

import inkform as f
import works as w
from inkform import SIDES, begin, finish, form, grid, tube
from mathutils import Vector
from works_bench import X, Y, Z, arc, around, cut, disc, ring, rounded, turn



def foot(name):
    """A rubber plug, and the mast's own joint above it."""
    root = begin("Topper_" + name)
    turn("Rim.Kit", (0, 0, -0.02), [(0, 0.062), (0.03, 0.062), (0.05, 0.045)], "Z", 14, 5, ink=0.6 if f.detail else 0)
    if f.detail:
        for z in (0.052, 0.082):
            turn("Steel", (0, 0, z), [(-0.008, 0.034), (0.008, 0.034)], "Z", 8, crease=50, ink=0.35)
    finish(root)
    mast = begin("Topper_" + name + "Mast", (0, 0, 0.05), root)
    w.motion(mast, "sway", gain=0.3)
    return mast


def flag():
    """Lunch Flag. From the top of a mound of rice, with the house ant on it."""
    mast = foot("flag")
    tube("Horn.Wood", [(0, 0, 0.05), (0, 0, 0.98), (0, 0, 1.05)], [0.017, 0.017, 0.005], n=6, low=4, curve=1, ink=0.6)
    # It hangs across the wind a little, so you can read it from behind too.
    u = Vector((0.72, -0.69, 0)).normalized()
    side = Vector((u.y, -u.x, 0))
    n = 8 if f.detail else 3
    long, high, top = 0.40, 0.27, 0.985

    def cloth(a, b, d=0.0):
        """a runs along the flag, b up it, both from 0 to 1."""
        wave = 0.045 * sin(a * 7.0 + 0.3) * a**0.7
        return u * (a * long) + side * (wave + d) + Z * (top - high + b * high - 0.05 * a * a)

    rows = [[cloth(i / n, b, d) for b, d in ((0, -0.006), (1, -0.006), (1, 0.006), (0, 0.006))] for i in range(n + 1)]
    form("Paper", *grid(rows), crease=60, ink=0.9, far=False)

    def printed(mat, shape, lift=0.0085, near=True):
        """Ink on both sides, following the wave."""
        verts = [cloth(a, b, s * lift) for s in (-1, 1) for a, b in shape]
        m = len(shape)
        form(mat, verts, [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], ink=0, near=near)

    if not f.detail:
        # The sun, as far as one can make it out from there.
        printed("Candy.Red", [(0.36, 0.30), (0.50, 0.14), (0.64, 0.30), (0.64, 0.66), (0.50, 0.82), (0.36, 0.66)], 0.016, False)
    k = high / long
    for a0 in (0.0, 0.90):
        printed("Rim.Kit", [(a0 + 0.012, 0.01), (a0 + 0.095, 0.01), (a0 + 0.095, 0.99), (a0 + 0.012, 0.99)])
    printed("Candy.Red", [(0.50 + 0.30 * cos(t) * k, 0.40 + 0.26 * sin(t)) for t in around(12)])
    for q in (-1, 1):
        printed("Candy.Red", [(0.50 + q * x * k, y) for x, y in ((0.10, 0.60), (0.17, 0.60), (0.36, 0.84), (0.33, 0.93), (0.24, 0.90))])
        printed("Paper", [(0.50 + (q * 0.115 + 0.055 * cos(t)) * k, 0.41 + 0.085 * sin(t)) for t in around(6)], 0.0115)
    finish(mast)


def bell():
    """Cat Alarm. Off a cat's collar, on the kart of an ant. A brave thing to do."""
    mast = foot("bell")
    tube("Steel", [(0, 0, 0.05), (0, 0.01, 0.55), (0, 0.0, 0.92), (0.05, -0.06, 1.06), (0.12, -0.13, 1.02), (0.135, -0.15, 0.96)], [0.022, 0.018, 0.016, 0.016, 0.016, 0.014], n=6, low=3, curve=2, ink=0.65)
    o = Vector((0.135, -0.15, 0.80))
    # A bow of red collar over the bell.
    ring("Candy.Red", o + Z * 0.165, [(-0.022, 0.030), (-0.022, 0.046), (0.022, 0.046), (0.022, 0.030)], "Y", n=14, low=6, ink=0.5, near=True)
    r = 0.155
    ways = [-1.40, -1.0, -0.62, -0.25, 0.25, 0.62, 1.0, 1.40] if f.detail else [-1.2, -0.45, 0.45, 1.2]
    turn("Gold.Coin", o, [(r * sin(a), r * cos(a)) for a in ways], "Z", 24, 7, crease=60, far=False)
    ring("Horn", o, [(-0.022, r - 0.01), (-0.018, r + 0.012), (0.018, r + 0.012), (0.022, r - 0.01)], "Z", n=20, low=8, ink=0.5, near=True)
    if f.detail:
        # The smile it rings through: a slit with a round hole at each end.
        for turn_, long in ((0.6, 1.0),):
            u = Vector((cos(turn_), sin(turn_), 0))
            v = Vector((-u.y, u.x, 0))
            pts = [(-1.25, 0), (-0.95, 0), (-0.6, 0), (-0.3, 0), (0, 0), (0.3, 0), (0.6, 0), (0.95, 0), (1.25, 0)]
            verts = []
            for lift in (0.0, 0.006):
                for a, _ in pts:
                    for s in (-1, 1):
                        half = 0.016
                        d = u * sin(a) - Z * cos(a)
                        verts.append(o + d * (r + lift + 0.002) + v * s * half)
            m = len(pts)
            faces = []
            for i in range(m - 1):
                for b in (0, 2 * m):
                    faces.append((b + 2 * i, b + 2 * i + 1, b + 2 * i + 3, b + 2 * i + 2))
                faces += [(2 * i, 2 * i + 2, 2 * m + 2 * i + 2, 2 * m + 2 * i), (2 * i + 1, 2 * i + 3, 2 * m + 2 * i + 3, 2 * m + 2 * i + 1)]
            form("Bore", verts, faces, ink=0)
            for a in (-1.2, 1.2):
                d = u * sin(a) - Z * cos(a)
                turn("Bore", o + d * r, [(-0.01, 0.034), (0.009, 0.034)], d, 12, ink=0)
    finish(mast)


def onigiri():
    """Spare Lunch. A rice ball on a cocktail stick. Somebody could not wait."""
    mast = foot("onigiri")
    tube("Horn.Wood", [(0, 0, 0.05), (0, 0, 1.10), (0, 0, 1.17)], [0.017, 0.017, 0.004], n=6, low=4, curve=1, ink=0.6)
    turn("Candy.Red", (0, 0, 1.075), [(-0.045, 0.02), (-0.03, 0.046), (0.03, 0.046), (0.045, 0.02)], "Z", 12, 5, crease=70, ink=0.6)
    u = Vector((0.92, -0.40, 0)).normalized()
    c = Vector((0, 0, 0.78))
    tri = rounded([(-0.245, -0.19), (0.245, -0.19), (0, 0.25)], 0.13, 5, 1)
    if f.detail:
        # The bite, out of the upper right flank.
        bite = [(0.245, 0.035), (0.165, 0.005), (0.145, 0.055), (0.095, 0.050), (0.092, 0.105), (0.045, 0.115), (0.060, 0.175)]
        tri = [p for p in tri if not (p[0] > 0.055 and -0.03 < p[1] < 0.20)]
        at = next(i for i, p in enumerate(tri) if p[0] > 0.10 and (tri[(i + 1) % len(tri)][1] > 0.1))
        tri = tri[: at + 1] + [(0.196, 0.0), (0.150, -0.018), (0.128, 0.035), (0.078, 0.030), (0.074, 0.090), (0.035, 0.105), (0.052, 0.165)] + tri[at + 1 :]
    cut("Shell.White", tri, c, u, Z, -0.085, 0.085, bevel=0.028, crease=45, far=False)
    nori = [(-0.105, -0.196), (0.105, -0.196), (0.105, -0.02), (-0.105, -0.02)]
    cut("Frame", nori, c, u, Z, -0.0925, 0.0925, bevel=0.012, ink=0.6)
    # A few grains that stand proud, and the plum inside, now that we can see it.
    for x, z, a in ((-0.03, 0.12, 0.6), (0.01, 0.055, 2.0), (-0.145, -0.115, 0.2), (0.165, -0.125, 1.1), (-0.055, 0.04, 2.8)):
        for s in (-1, 1):
            p = [(x + 0.020 * cos(t) * cos(a) - 0.010 * sin(t) * sin(a), z + 0.020 * cos(t) * sin(a) + 0.010 * sin(t) * cos(a)) for t in around(6)]
            d0, d1 = sorted((s * 0.08, s * 0.0885))
            cut("Trim.Kit", p, c, u, Z, d0, d1, ink=0, near=True)
    turn("Candy.Red", c + u * 0.095 + Z * 0.06, [(-0.052, 0.045), (0.052, 0.045)], u.cross(Z), 10, ink=0.4, near=True)
    finish(mast)


def duck():
    """Rubber Duck. It has seen things. It squeaks about them."""
    mast = foot("duck")
    tube("Steel", [(0, 0, 0.05), (0, 0, 0.62)], 0.018, n=6, low=3, curve=1, ink=0.6)
    yaw = 0.55
    ahead, side = Vector((sin(yaw), cos(yaw), 0)), Vector((cos(yaw), -sin(yaw), 0))
    c = Vector((0, 0, 0.72))

    def at(a, b, h):
        return c + ahead * a + side * b + Z * h

    count = 16 if f.detail else 6
    body = [(-0.245, 0.095, 0.012, 0.016), (-0.20, 0.055, 0.075, 0.062), (-0.10, 0.01, 0.135, 0.105), (0.02, 0.0, 0.150, 0.115), (0.12, 0.005, 0.115, 0.100), (0.18, 0.015, 0.045, 0.045)]
    form("Candy.Yellow", *grid([[at(a, wide * cos(t), h + tall * sin(t)) for t in around(count)] for a, h, wide, tall in (body if f.detail else (body[0], body[3], body[5]))]), crease=75, far=False)
    head = at(0.075, 0, 0.195)
    ways = [-1.45, -0.9, -0.4, 0.1, 0.6] if f.detail else [-1.0, 0.2]
    turn("Candy.Yellow", head, [(0.118 * sin(a), 0.118 * cos(a)) for a in ways], "Z", 18, 6, crease=75, far=False)
    bill = [(0.095, 0.045, 0.030), (0.155, 0.058, 0.020), (0.195, 0.045, 0.010)]
    form("Candy.Orange", *grid([[head + ahead * a + side * (b * cos(t)) + Z * (h * sin(t) - 0.022 + (a - 0.095) * 0.25) for t in around(10 if f.detail else 4)] for a, b, h in bill]), crease=70, ink=0.6 if f.detail else 0)
    for s in SIDES:
        out = (ahead * 0.72 + side * s * 0.62 + Z * 0.22).normalized()
        turn("Paper", head + out * 0.106, [(0, 0.030), (0.014, 0.030)], out, 12, ink=0.35, near=True)
        turn("Bore", head + out * 0.106 + ahead * 0.005, [(0, 0.018), (0.018, 0.018)], out, 10, ink=0, near=True)
        wing = [(0.075, 0.03), (0.0, 0.065), (-0.10, 0.055), (-0.185, 0.095), (-0.135, 0.0), (-0.06, -0.045), (0.04, -0.03)]
        cut("Candy.Yellow", rounded(wing, 0.03, 2), at(0, s * 0.135, 0.015), ahead, Z, -0.018, 0.018, ink=0.6, near=True)
    # A crash helmet in the kart's colour. Safety matters.
    dome = [(0.025, 0.133), (0.060, 0.118), (0.095, 0.085), (0.118, 0.045), (0.124, 0.010)]
    turn("Body.Kit", head, dome if f.detail else dome[::2], "Z", 18, 6, crease=70, ink=0.6)
    finish(mast)


GLYPHS = {
    "M": [(0, 0, 0, 4), (0, 4, 1.5, 2), (1.5, 2, 3, 4), (3, 4, 3, 0)],
    "O": [(0, 0, 0, 4), (0, 4, 2.6, 4), (2.6, 4, 2.6, 0), (2.6, 0, 0, 0)],
    "R": [(0, 0, 0, 4), (0, 4, 2.4, 4), (2.4, 4, 2.4, 2), (2.4, 2, 0, 2), (1.0, 2, 2.6, 0)],
    "E": [(0, 0, 0, 4), (0, 4, 2.3, 4), (0, 2, 1.9, 2), (0, 0, 2.3, 0)],
    "C": [(0, 0, 0, 4), (0, 4, 2.4, 4), (0, 0, 2.4, 0)],
    "U": [(0, 4, 0, 0), (0, 0, 2.6, 0), (2.6, 0, 2.6, 4)],
    "B": [(0, 0, 0, 4), (0, 4, 2.1, 4), (2.1, 4, 2.1, 2), (0, 2, 2.6, 2), (2.6, 2, 2.6, 0), (2.6, 0, 0, 0)],
    "S": [(2.5, 4, 0, 4), (0, 4, 0, 2), (0, 2, 2.5, 2), (2.5, 2, 2.5, 0), (2.5, 0, 0, 0)],
}


def write(mat, text, middle, u, v, high, fat, d0, d1):
    """Letters from a broad brush, a little bar for each stroke."""
    unit = high / 4
    widths = [max(max(a, c) for a, _, c, _ in GLYPHS[ch]) for ch in text]
    x = -(sum(widths) + 1.35 * (len(text) - 1)) / 2
    for ch, wide in zip(text, widths):
        for a, b, c, d in GLYPHS[ch]:
            p, q = Vector(((x + a) * unit, (b - 2) * unit)), Vector(((x + c) * unit, (d - 2) * unit))
            way = (q - p).normalized() * fat / 2
            n = Vector((-way.y, way.x))
            cut(mat, [tuple(p - way - n), tuple(q + way - n), tuple(q + way + n), tuple(p - way + n)], middle, u, v, d0, d1, ink=0, near=True)
        x += wide + 1.35


def protest():
    """Tiny Protest. The movement has one member, one demand and one marker pen."""
    mast = foot("protest")
    tube("Horn.Wood", [(0, 0, 0.05), (0, 0, 1.12)], 0.020, n=4, low=3, curve=1, ink=0.6)
    u = Vector((0.97, 0.24, 0)).normalized()
    v = (Z + X * 0.10).normalized()
    v = (v - u * v.dot(u)).normalized()
    c = Vector((0, -0.032, 0.92))
    # Cardboard, cut with something blunt.
    card = [(-0.275, -0.150), (-0.02, -0.162), (0.270, -0.148), (0.282, 0.02), (0.268, 0.158), (0.05, 0.150), (-0.262, 0.165), (-0.280, 0.03)]
    cut("Horn.Wood", card, c, u, v, -0.011, 0.011, ink=0.9, far=False)
    cut("Paper", [(x * 0.925, y * 0.88) for x, y in card], c, u, v, 0.0, 0.0135, ink=0)
    if not f.detail:
        for mat, half, z in (("Candy.Red", 0.17, 0.066), ("Bore", 0.22, -0.068)):
            cut(mat, [(-half, z - 0.036), (half, z - 0.036), (half, z + 0.036), (-half, z + 0.036)], c, u, v, -0.018, 0.018, ink=0)
    write("Candy.Red", "MORE", c + v * 0.066, u, v, 0.088, 0.024, 0.0, 0.0165)
    write("Bore", "CRUMBS", c - v * 0.068, u, v, 0.088, 0.022, 0.0, 0.0165)
    # The same demand for those in front, with the pole down the middle.
    for q, words in ((1, ("MO", "CRU")), (-1, ("RE", "MBS"))):
        write("Candy.Red", words[0], c + u * q * 0.130 + v * 0.066, -u, v, 0.080, 0.022, 0.009, 0.0145)
        write("Bore", words[1], c + u * q * 0.138 - v * 0.066, -u, v, 0.078, 0.019, 0.009, 0.0145)
    # Tape, because of the wind.
    for s in SIDES:
        cut("Body.Kit", [(-0.05, -0.02), (0.05, -0.02), (0.05, 0.02), (-0.05, 0.02)], c + u * s * 0.245 + v * 0.14, u + v * s * -0.9, v + u * s * 0.9, 0.0, 0.0175, ink=0, near=True)
    finish(mast)


def cone():
    """Traffic Cone. Nobody knows how it got there. It was a good night."""
    mast = foot("cone")
    tube("Steel", [(0, 0, 0.05), (0, 0, 0.60)], 0.020, n=6, low=3, curve=1, ink=0.6)
    tilt = Vector((0.16, 0.05, 1)).normalized()
    c = Vector((0, 0, 0.60))
    a = (X - tilt * X.dot(tilt)).normalized()
    b = tilt.cross(a)
    cut("Candy.Orange", rounded([(-0.185, -0.185), (0.185, -0.185), (0.185, 0.185), (-0.185, 0.185)], 0.05, 2), c, a, b, 0, 0.042, bevel=0.008, ink=0.9, far=False)

    def r(h):
        return 0.142 - (h - 0.04) * 0.262

    turn("Candy.Orange", c, [(0.04, r(0.04)), (0.46, r(0.46)), (0.475, r(0.475) * 0.6)], tilt, 24, 7, ink=0.9, far=False)
    for h0, h1 in ((0.115, 0.205), (0.275, 0.345)):
        turn("Paper", c, [(h0, r(h0) + 0.004), (h1, r(h1) + 0.004)], tilt, 24, 7, ends=False, ink=0)
    turn("Bore", c, [(0.474, 0.017), (0.478, 0.017)], tilt, 10, ink=0, near=True)
    # A sticker in the kart's paint says who it belongs to now.
    out = Vector((0.1, -1, 0))
    out = (out - tilt * out.dot(tilt)).normalized()
    turn("Body.Kit", c + tilt * 0.238 + out * (r(0.238) - 0.012), [(0, 0.045), (0.020, 0.045)], out + tilt * 0.26, 16, ink=0.4, near=True)
    finish(mast)


def build():
    flag()
    onigiri()
    bell()
    duck()
    protest()
    cone()
