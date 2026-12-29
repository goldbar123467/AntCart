"""Rear spoilers: x to 0.88 either way, y -0.45..0.25, z up to 0.5. They stand on
their own feet at (+-0.24, 0.08, -0.38). The player looks at their backs."""

from math import cos, pi, radians, sin, tau

import inkform as f
import works as w
from inkform import SIDES, begin, box, finish, form, lathe, tube
from mathutils import Vector
from workforms import bolts, knurl
from works_bench import X, Y, Z, arc, around, cut, disc, ring, rounded, turn, turned

PAINTS = {"Skin.Hair": "7b3ff2", "Horn.Wood": "f0b872"}
FOOT = (0.24, 0.08, -0.38)


def arch(radius, crest, pitch):
    """Bend a flat plate (drawn at z = 0) over a barrel. `pitch` tips it back."""

    def bend(p):
        t = p.y / radius + pitch
        return Vector((p.x, crest[0] + (radius + p.z) * sin(t), crest[1] + (radius + p.z) * cos(t) - radius))

    return bend


def handles(top, mat="Steel"):
    """Two struts out of razor handles, grips and all."""
    for s in SIDES:
        a, b = Vector((s * FOOT[0], FOOT[1], FOOT[2])), Vector((s * top[0], top[1], top[2]))
        d = (b - a).normalized()
        long = (b - a).length
        if not f.detail:
            tube(mat, [a, b], 0.03, low=4, ink=0.6)
            continue
        lathe("Frame", a, [(0, 0.052), (0.035, 0.052), (0.045, 0.040)], d, n=8, low=5, ink=0.6)
        lathe(mat, a, [(0.03, 0.026), (long, 0.026)], d, n=8, low=5, crease=50, ink=0.75)
        knurl(mat, a + d * long * 0.28, a + d * long * 0.62, 0.040, n=10, ink=0.6)
        for t in (0.25, 0.65):
            lathe("Horn", a + d * long * t, [(-0.012, 0.045), (0.012, 0.045)], d, n=8, crease=50, ink=0.45)


def sharp():
    """Sharp End. One giant razor blade, bowed as if the razor still held it. The
    edges are taped. Safety first."""
    root = begin("Tail_blade")
    long, deep = 0.87, 0.315
    bend = arch(0.70, (0.06, 0.20), -0.24)
    t, n = deep * 0.56, long * 0.85
    notch = [(n, -deep), (n, -t), (long, -t), (long, t), (n, t), (n, deep)]
    outline = notch + [(-x, -y) for x, y in notch]
    outline = rounded(outline, [0.02, 0.02, 0.05, 0.05, 0.02, 0.02] * 2, 2)
    folds = [-0.18, -0.09, 0.0, 0.09, 0.18] if f.detail else [0.0]
    k = 0.030
    half = [(0.11, -k), (0.35, -k), (0.40, -0.085), (0.52, -0.085), (0.60, 0), (0.52, 0.085), (0.40, 0.085), (0.35, k), (0.11, k), (0.05, 0.105), (-0.05, 0.105)]
    hole = half + [(-x, -y) for x, y in half]
    cut("Chrome.Blade", outline, bend=bend, d0=-0.010, d1=0.010, holes=[hole] if f.detail else (), folds=folds, crease=30, far=False)
    for s in SIDES:
        a, b = sorted((s * 0.186, s * 0.20))
        cut("Frame", [(-0.775, a), (0.775, a), (0.775, b), (-0.775, b)], bend=bend, d0=-0.0125, d1=0.0125, ink=0, near=True)
    # Tape over both edges, torn at the ends.
    for s in SIDES:
        inner, outer = s * 0.195, s * (deep + 0.022)
        e = 0.775
        torn = [(e, outer), (e - 0.03, outer - s * 0.045), (e + 0.004, outer - s * 0.09), (e - 0.025, inner)]
        strip = torn + [(-x, y) for x, y in reversed(torn)]
        cut("Body.Kit", strip, bend=bend, d0=-0.024, d1=0.024, folds=[s * 0.265] if f.detail else (), ink=0.8, crease=30)
        if s < 0 and f.detail:
            for side in SIDES:
                for i in range(3):
                    x = side * (0.69 - i * 0.095)
                    y0, y1 = outer + 0.006, inner - 0.004
                    cut("Trim.Kit", [(x, y0), (x + side * 0.048, y0), (x + side * 0.002, y1), (x - side * 0.046, y1)], bend=bend, d0=0.020, d1=0.0275, folds=[-0.265], ink=0)
    handles((0.29, 0.02, 0.165))
    # A brake lamp hangs in the shade below.
    tube("Frame", [(-0.28, 0.02, 0.04), (0.28, 0.02, 0.04)], 0.024, n=6, curve=1, ink=0.6, near=True)
    box("Frame", (0, -0.03, 0.04), (0.40, 0.09, 0.085), bevel=0.014, ink=0.7)
    box("Stop.Kart", (0, -0.077, 0.04), (0.33, 0.012, 0.046), bevel=0, ink=0)
    finish(root)


def comb():
    """Bad Hair Day. A barber's comb on its back: wide teeth left, fine teeth
    right, one gone, and somebody's hair still in it."""
    root = begin("Tail_comb")
    up = (0, 0.36, 0.93)
    o = (0, -0.02, 0.0)
    spine, tip = 0.10, 0.41
    top = [(0.80, spine), (0.80, tip - 0.05), (0.835, tip), (0.875, tip - 0.06), (0.875, 0.05)]
    if f.detail:
        teeth = []
        for n, x0, x1, gone in ((6, 0.785, 0.045, None), (10, 0.03, -0.785, 6)):
            pitch = (x0 - x1) / n
            for i in range(n):
                x = x0 - pitch * (i + 0.5)
                w0, h = pitch * 0.27, tip - 0.03 + 0.03 * cos(x * 1.6)
                if i == gone:
                    teeth += [(x + w0, spine), (x + w0 * 0.8, spine + 0.055), (x + w0 * 0.1, spine + 0.030), (x - w0 * 0.7, spine + 0.075), (x - w0, spine)]
                else:
                    teeth += [(x + w0, spine), (x + w0 * 0.72, h - w0), (x, h), (x - w0 * 0.72, h - w0), (x - w0, spine)]
    else:
        teeth = [(x + d, z) for x in (0.6, 0.36, 0.12, -0.2, -0.65) for d, z in ((0.08, spine), (0.06, tip), (-0.06, tip), (-0.08, spine))]
    left = [(-x, y) for x, y in reversed(top)]
    foot = [(-0.83, -0.02), (-0.70, -0.05), (0.70, -0.05), (0.83, -0.02)]
    cut("Body.Kit", foot + list(reversed(top)) + teeth + left[::-1], o, X, up, -0.022, 0.022, folds=[spine], far=([Vector(o) + Vector(up).normalized() * b + X * a + Y * d for d in (-0.02, 0.02) for a, b in ((-0.87, -0.04), (0.87, -0.04), (0.87, 0.42), (-0.87, 0.42))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]))
    # A thicker back to hold it by, with a line of gold along it.
    cut("Trim.Kit", rounded([(-0.79, -0.028), (0.79, -0.028), (0.79, 0.072), (-0.79, 0.072)], 0.04, 2), o, X, up, -0.036, 0.036, ink=0.7)
    cut("Body.Kit", rounded([(-0.74, 0.002), (0.74, 0.002), (0.74, 0.044), (-0.74, 0.044)], 0.02, 2), o, X, up, -0.0395, 0.0395, ink=0, near=True)
    for x, tall, way in ((-0.30, 0.34, 1), (0.28, 0.26, -1)):
        p = Vector(o) + X * x
        tube("Skin.Hair", [p + Z * 0.13 + Y * -0.03, p + Z * tall + Y * -0.10 + X * way * 0.04, p + Z * (tall + 0.13) + Y * -0.16 + X * way * 0.14, p + Z * (tall + 0.07) + Y * -0.24 + X * way * 0.24, p + Z * (tall - 0.03) + Y * -0.22 + X * way * 0.20], [0.010, 0.011, 0.011, 0.010, 0.004], n=4, curve=3, ink=0.5, near=True)
    handles((0.30, 0.0, 0.0))
    finish(root)


def fan():
    """Matsuri. A folding fan, wide open like a peacock. It flutters as you go."""
    root = begin("Tail_fan")
    hub = Vector((0, -0.02, -0.20))
    for s in SIDES:
        tube("Steel", [(s * FOOT[0], FOOT[1], FOOT[2]), (s * 0.20, 0.03, -0.24), (s * 0.05, 0.02, -0.20)], 0.030, n=7, low=4, curve=3, ink=0.7)
        turn("Frame", (s * FOOT[0], FOOT[1], FOOT[2]), [(0, 0.05), (0.035, 0.05)], "Z", 8, 5, ink=0.6, near=True)
    turn("Horn", hub, [(-0.075, 0.03), (-0.07, 0.055), (0.05, 0.055)], "Y", 14, 6, ink=0.6)
    finish(root)

    leaf = begin("Tail_fanLeaf", hub, root)
    w.motion(leaf, "flap", axis=[1, 0, 0], angle=0.13, beat=11)
    folds = 16 if f.detail else 6
    lo, hi = radians(9), radians(171)
    lean = 0.16

    def at(r, i, d=0.0):
        """Point on rib i. Every second rib stands back, which makes the pleats."""
        a = lo + (hi - lo) * i / folds
        deep = (0.030 if i % 2 else -0.030) * r / 0.5 if f.detail else 0
        x, z = r * cos(a) * 1.27, r * sin(a)
        return hub + Vector((x, z * lean + deep + d, z))

    def band(mat, r0, r1, first, last, thick, ink=0.0):
        n = last - first + 1
        verts = [at(r, i, d) for d in (-thick, thick) for r in (r0, r1) for i in range(first, last + 1)]
        faces = []
        for i in range(n - 1):
            q = (i, i + 1, n + i + 1, n + i)
            faces += [q, tuple(2 * n + v for v in reversed(q)), (i, i + 1, 2 * n + i + 1, 2 * n + i), (n + i, n + i + 1, 3 * n + i + 1, 3 * n + i)]
        faces += [(0, n, 3 * n, 2 * n), (n - 1, 2 * n - 1, 4 * n - 1, 3 * n - 1)]
        form(mat, verts, faces, crease=15, ink=ink)

    band("Paper", 0.27, 0.665, 0, folds, 0.007, ink=1.0)
    band("Body.Kit", 0.56, 0.668, 0, folds, 0.0105)
    band("Trim.Kit", 0.268, 0.31, 0, folds, 0.0105)
    if f.detail:
        for r0, r1, wide in ((0.31, 0.39, 4), (0.39, 0.455, 3), (0.455, 0.50, 2)):
            band("Candy.Thread", r0, r1, 8 - wide, 8 + wide, 0.0105)
    for i in range(0, folds + 1, 2) if f.detail else ():
        end = i in (0, folds)
        r = 0.67 if end else 0.30
        a, b = at(0.0, i), at(r, i, -0.004)
        tube("Horn.Wood", [a, b], [0.013, 0.020 if end else 0.015], n=4, low=4, curve=1, ink=0.6)
    # A tassel on the rivet.
    p = hub + Y * -0.085
    tube("Candy.Thread", [p, p + Vector((0.03, -0.03, -0.09)), p + Vector((0.01, -0.02, -0.15))], [0.012, 0.012, 0.022], n=5, curve=2, ink=0.5, near=True)
    tube("Candy.Thread", [p + Vector((0.01, -0.02, -0.15)), p + Vector((0.01, -0.025, -0.27))], [0.022, 0.042], n=7, curve=1, ink=0.5, near=True)
    finish(leaf)


def build():
    sharp()
    comb()
    fan()
