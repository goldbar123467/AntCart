"""Smart Toaster: one round loaf, connected to the internet at all times.

It needs an update before it brakes. The whole body is a toaster from a better
kitchen, cream enamel with a chrome crown, and the driver is the third slice. In
a boost the other two shoot up. One of them is burnt and knows it, the other one
is still loading.

The sockets are those of the Razor GT, see works_razor.py, with the same free room.
"""

from math import cos, pi, sin, tau

import inkform as f
import workforms as h
import works as w
from inkform import SIDES, begin, box, finish, form, grid, tube
from mathutils import Vector
from works_bench import X, Y, Z, around, arc, cut, disc, frame, puffy, ring, rounded, turn, tyre
from works_jaw import write
from works_razor import arm, loft, topper_base

PAINTS = {
    "Body.Toaster": "ffeccb", "Trim.Toaster": "7fd3e6", "Chrome.Loaf": "dfe6fb", "Chrome.Dusk": "7f8fd0", "Lamp.Hot": "ff6a1a", "Paper.Bread": "ffd99a", "Paper.Burnt": "6b3a26",
    "Cloth.Bacon": "cf4a42", "Lamp.Yolk": "ffb21a", "Cloth.Fat": "ffd2b8",
    # Already in the palette of works_parts.py.
    "Cake": "e8953c", "Horn.Soy": "9a4420", "Candy.Yellow": "ffd21f", "Candy.Red": "ff2a48", "Candy.Green": "19c46b", "Shell.White": "fffdf6", "Lamp.Flame": "ffc02e", "Horn.Copper": "ff7f3f",
}
B, T, C = "Body.Toaster", "Trim.Toaster", "Chrome.Loaf"
SLOTS = (0.785, 0.600)


def flat(mat, points, n):
    """A print of any outline that faces n. Costs only its own triangles."""
    n = Vector(n).normalized()
    form(mat, points, [tuple(range(len(points)))], ink=0, normals=[[n] * len(points)])


# -------------------------------------------------------------------- the loaf


def dome(half, z0, z1, r):
    """A slice through the loaf: flat below, round shoulders."""
    return [(-half, z0), (half, z0), (half, z1), (-half, z1)], [0.05, 0.05, r, r]


def crown():
    """The end with the slots. Cream enamel, and a chrome saddle over its back."""
    F = f.detail
    nose = [(0.990, 0.330, 0.330, 0.455, 0.07), (0.965, 0.395, 0.290, 0.545, 0.14), (0.905, 0.438, 0.262, 0.670, 0.18), (0.830, 0.458, 0.250, 0.764, 0.21),
            (0.720, 0.470, 0.245, 0.812, 0.23), (0.540, 0.474, 0.245, 0.838, 0.24), (0.400, 0.468, 0.245, 0.828, 0.24), (0.330, 0.450, 0.245, 0.795, 0.22)]
    if not F:
        nose = [nose[0], nose[2], nose[4], nose[7]]
    loft(B, [(y, *dome(half, z0, z1, r)) for y, half, z0, z1, r in nose], k=4, crease=50, ink=1.0)
    if F:
        # The saddle is a skin of its own, a finger thicker, with a rolled edge.
        # Its reflection is painted: sky on top, a wavy dark horizon at the shoulder.
        rows = []
        for y, half, z1, r in ((0.868, 0.454, 0.732, 0.20), (0.856, 0.468, 0.758, 0.215), (0.720, 0.484, 0.827, 0.235), (0.540, 0.488, 0.853, 0.245), (0.412, 0.482, 0.842, 0.245), (0.400, 0.466, 0.826, 0.24)):
            line = [(half, 0.440), (half, z1 - r)]
            line += arc((half - r, z1 - r), r, 0.0, pi / 2, 5)[1:]
            rows.append([(x, y, z) for x, z in line] + [(-x, y, z) for x, z in reversed(line)])
        shine(rows)
        for y, z, k in ((SLOTS[0], 0.800, 0.24), (SLOTS[1], 0.843, 0.08)):
            lean = Vector((0, k, 1)).normalized()
            slab = rounded([(-0.350, -0.062), (0.350, -0.062), (0.350, 0.062), (-0.350, 0.062)], 0.055, 3)
            cut("Frame", slab, (0, y, z), X, Y - Z * k, 0.0, 0.020, ink=0.6)
            flat("Lamp.Hot", [Vector((x * 0.965, y + q * 0.86, z + 0.0215 - q * 0.86 * k)) for x, q in slab], lean)
    else:
        rows = [[(x, y, z) for x, z in ((0.490, 0.56), (0.486, 0.70), (0.330, top), (-0.330, top), (-0.486, 0.70), (-0.490, 0.56))] for y, top in ((0.400, 0.846), (0.540, 0.852), (0.740, 0.826))]
        form(C, *half_grid(rows), ink=0)
        for y in SLOTS:
            box("Lamp.Hot", (0, y, 0.84 if y < 0.7 else 0.81), (0.62, 0.08, 0.03), bevel=0, ink=0)
    panel()


def shine(rows):
    """Chrome as a cartoon has it. The rows must be closed on themselves."""
    form(C, *grid(rows), crease=50, ink=0.7, far=False)
    count = len(rows[0])
    for s in SIDES:
        a, b = ([Vector(row[j if s > 0 else count - 1 - j]) + Vector((s * 0.003, 0, 0.0015)) for row in rows[1:-1]] for j in (1, 2))
        n = len(a)
        form("Chrome.Dusk", a + b, [((i, i + n, i + 1 + n, i + 1) if s < 0 else (i, i + 1, i + 1 + n, i + n)) for i in range(n - 1)], ink=0)


def panel():
    """What was once one lever is now a screen, and the screen has news."""
    F = f.detail
    lo, hi = Vector((0, 0.985, 0.455)), Vector((0, 0.868, 0.705))
    up = (hi - lo).normalized()
    out = up.cross(-X).normalized() * -1
    out = out if out.y > 0 else -out
    at = lambda x, t, d=0.0: lo.lerp(hi, t) + X * x + out * (d + 0.010 + 0.050 * sin(pi * min(1, max(0, t))) * 1.0)
    c = at(-0.175, 0.52)
    d = (lambda a, b: (a, b)) if (-X).cross(up).dot(out) > 0 else (lambda a, b: (-b, -a))
    cut("Frame", rounded([(-0.180, -0.125), (0.180, -0.125), (0.180, 0.125), (-0.180, 0.125)], 0.030, 2) if F else [(-0.18, -0.125), (0.18, -0.125), (0.18, 0.125), (-0.18, 0.125)], c, -X, up, *d(-0.050, 0.014), ink=0.7)
    if not F:
        return
    screen = lambda x, y: c - X * x + up * y + out * 0.0150
    flat("Lamp.Kart", [screen(*p) for p in rounded([(-0.160, -0.105), (0.160, -0.105), (0.160, 0.105), (-0.160, 0.105)], 0.018, 2)], out)
    over = lambda mat, a, b, q, r, k=0.0165: flat(mat, [c - X * x + up * y + out * k for x, y in ((a, b), (q, b), (q, r), (a, r))], out)
    over("Bore", -0.150, -0.095, 0.150, 0.095)
    write("Lamp.Kart", "UPDATING", screen(0, 0.060), -X, up, 0.036, 0.2, 0.003)
    write("Shell.White", "3", screen(-0.045, -0.010), -X, up, 0.060, 0.2, 0.003)
    flat("Shell.White", [screen(x, y) + out * 0.003 for x, y in ((0.010, -0.040), (0.022, -0.040), (0.070, 0.020), (0.058, 0.020))], out)
    for x, y in ((0.018, 0.008), (0.062, -0.028)):
        flat("Shell.White", [screen(x + p, y + q) + out * 0.003 for p, q in ((-0.011, -0.011), (0.011, -0.011), (0.011, 0.011), (-0.011, 0.011))], out)
    over("Lamp.Kart", -0.128, -0.076, 0.128, -0.050, 0.0180)
    over("Bore", -0.120, -0.070, 0.120, -0.056, 0.0190)
    over("Lamp.Hot", -0.120, -0.070, -0.108, -0.056, 0.0200)
    # The number has the other half. It is enamel, so it takes a sticker.
    q = lambda x, y: at(0.235, 0.52, -0.012) - X * x + up * y
    f.decal("Number", [q(-0.150, -0.115), q(0.150, -0.115), q(0.150, 0.115), q(-0.150, 0.115)], on=B, steps=(7, 5))


def bread(half, low, high):
    """The outline of a slice: square below, a mop of crust above."""
    side = [(half * 0.88, low), (half * 0.88, low + (high - low) * 0.56), (half * 1.02, low + (high - low) * 0.66), (half * 1.02, low + (high - low) * 0.88), (half * 0.80, high), (0.0, high + 0.012)]
    pts = side + [(-x, z) for x, z in reversed(side[:-1])]
    return rounded(pts, [0.02, 0.03, 0.05, 0.06, 0.07, 0.10, 0.07, 0.06, 0.05, 0.03, 0.02], 2)


def slices(root):
    """They pop. Toast is included in the premium plan."""
    F = f.detail
    base = 0.500
    part = begin("ToasterSlices", (0, sum(SLOTS) / 2, base), root)
    w.motion(part, "puff", axis=[0, 0, 1], rest=0.62)
    for i, y in enumerate(SLOTS):
        high = 1.230 if i else 1.170
        shape = bread(0.285, base, high)
        cut("Horn.Soy" if not i else "Cake", shape, (0, y, 0), -X, Z, -0.030, 0.030, ink=0.9, far=False)
        if not F:
            continue
        inner = [(x * 0.90, base + (z - base) * 0.955 if z > base + 0.02 else z) for x, z in shape]
        for way in (1, -1):
            n = Y * way
            p = lambda x, z, k=0.0: Vector((x, y + way * (0.0312 + k), z))
            crumb = "Paper.Bread" if i else "Cake"
            flat(crumb, [p(-x, z) for x, z in inner], n)
            mid = high - 0.245
            if i:
                # Still loading. Seven of eight crumbs have been asked for their consent.
                for j, a in enumerate(around(8)):
                    r = 0.034 - 0.0028 * j
                    e = Vector((0.120 * sin(a), 0, 0.120 * cos(a)))
                    flat("Paper.Burnt" if j < 6 else "Cake", [p(e.x + r * cos(t), mid + e.z + r * sin(t), 0.0015) for t in around(8)], n)
            else:
                # Burnt, and it takes it personally.
                for s in SIDES:
                    flat("Paper.Burnt", [p(s * 0.095 + 0.030 * cos(t), mid + 0.045 + 0.038 * sin(t), 0.0015) for t in around(10)], n)
                    brow = [(s * 0.040, 0.092), (s * 0.150, 0.128), (s * 0.155, 0.150), (s * 0.038, 0.114)]
                    flat("Paper.Burnt", [p(x, mid + z, 0.0015) for x, z in brow], n)
                mouth = [(0.085 * cos(t), -0.075 + 0.050 * sin(t)) for t in (0.15, 0.6, 1.1, pi / 2, 2.04, 2.54, 2.99)] + [(0.062 * cos(t), -0.082 + 0.030 * sin(t)) for t in (2.8, 2.2, pi / 2, 0.94, 0.34)]
                flat("Paper.Burnt", [p(x, mid + z, 0.0015) for x, z in mouth], n)
    finish(part)


def antenna(root):
    """Signal for the toast. The lamp blinks: half of it is dark, and it turns."""
    foot, tip = Vector((-0.300, -0.500, 0.850)), Vector((-0.385, -0.530, 1.290))
    root_part = begin("ToasterBeacon", tip, root)
    w.motion(root_part, "spin", axis=[0, 0, 1], idle=5.0, rev=5.0)
    for mat, a in (("Lamp.Hot", 0.0), ("Frame", pi)):
        rows = [[tip + Vector((r * cos(a + t), r * sin(a + t), z)) for t in (0, pi / 4, pi / 2, pi * 3 / 4, pi)] for r, z in ((0.040, 0.0), (0.046, 0.022), (0.040, 0.052), (0.004, 0.070))]
        form(mat, *half_grid(rows), crease=60, ink=0.7 if mat == "Frame" else 0, far=False)
    finish(root_part)


def half_grid(rows):
    n = len(rows[0])
    return [p for row in rows for p in row], [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(len(rows) - 1) for j in range(n - 1)]


def tub():
    """The middle of the loaf. Its lid is open, because somebody had to get in."""
    F = f.detail

    def around_(half, y0, y1, r, z):
        k = 3 if F else 1
        return [(x, y, z) for x, y in rounded([(-half, y0), (half, y0), (half, y1), (-half, y1)], r, k, 0)]

    rows = [(0.470, -0.330, 0.300, 0.13, 0.165), (0.580, -0.375, 0.300, 0.20, 0.215), (0.632, -0.395, 0.290, 0.24, 0.330), (0.630, -0.395, 0.290, 0.24, 0.440), (0.585, -0.380, 0.300, 0.22, 0.545),
            (0.520, -0.360, 0.310, 0.18, 0.590), (0.455, -0.340, 0.310, 0.15, 0.580), (0.440, -0.330, 0.300, 0.14, 0.440)]
    if not F:
        rows = [rows[0], rows[2], rows[3], rows[5]]
    form(B, *grid([around_(*q) for q in rows]), crease=60, ink=0.9)
    if F:
        # A chrome belt, and what the belt carries.
        belt = [(0.640, -0.399, 0.294, 0.244, 0.246), (0.646, -0.402, 0.297, 0.246, 0.262), (0.640, -0.399, 0.294, 0.244, 0.278)]
        verts, faces = grid([around_(*q) for q in belt])
        form(C, verts, faces[:-2], crease=60, ink=0)
        for s in SIDES:
            f.decal("Side", [(s * 0.640, y, z) for y, z in ((-0.115 - s * 0.170, 0.305), (-0.115 + s * 0.170, 0.305), (-0.115 + s * 0.170, 0.445), (-0.115 - s * 0.170, 0.445))], on=B, steps=(6, 4), fit=False)
        # On the left the lever, on the right the dial, which goes from "bread" to "coal".
        cut("Bore", rounded([(-0.014, 0.300), (0.014, 0.300), (0.014, 0.500), (-0.014, 0.500)], 0.012, 2), (0.612, 0.150, 0), Y, Z, 0.0, 0.016, ink=0.4)
        tube("Steel", [(0.600, 0.150, 0.465), (0.655, 0.150, 0.468)], 0.012, n=6, curve=1, ink=0)
        turn("Candy.Red", (0.645, 0.150, 0.468), [(0, 0.030), (0.030, 0.034), (0.042, 0.024)], "X", 14, crease=60, ink=0.6)
        c = Vector((-0.606, 0.140, 0.385))
        turn(C, c, [(0, 0.084), (-0.024, 0.084), (-0.030, 0.076)], "X", 24, ink=0.6)
        turn("Frame", c, [(-0.028, 0.052), (-0.052, 0.050), (-0.060, 0.040)], "X", 18, ink=0.5)
        for j in range(6):
            a = -2.1 + j * 0.84
            e = c + Vector((-0.0310, 0.067 * sin(a), 0.067 * cos(a)))
            flat(("Paper.Bread", "Cake", "Cake", "Lamp.Hot", "Horn.Soy", "Bore")[j], [e + Vector((0, 0.010 * cos(t), 0.010 * sin(t))) for t in around(6)], -X)
        flat("Shell.White", [c + Vector((-0.0605, y, z)) for y, z in ((0.004, 0.0), (0.028, -0.030), (0.034, -0.024), (0.012, 0.006))], -X)
    # Feet, of the non-slip kind.
    box("Frame", (0, -0.13, 0.285), (0.62, 0.52, 0.24), bevel=0, ink=0)


def heel():
    """The other end of the loaf, behind the driver's back."""
    F = f.detail
    rows = [(-0.395, 0.385, 0.200, 0.860, 0.22), (-0.430, 0.400, 0.200, 0.925, 0.24), (-0.500, 0.400, 0.200, 0.950, 0.25), (-0.570, 0.385, 0.200, 0.930, 0.25), (-0.615, 0.345, 0.230, 0.870, 0.23)]
    if not F:
        rows = [rows[0], rows[2], rows[4]]
    loft(B, [(y, *dome(half, z0, z1, r)) for y, half, z0, z1, r in rows], k=4, crease=50, ink=1.0)
    if F:
        skin = []
        for y, half, z1, r in ((-0.462, 0.401, 0.940, 0.245), (-0.468, 0.412, 0.958, 0.252), (-0.532, 0.411, 0.957, 0.252), (-0.538, 0.398, 0.938, 0.245)):
            line = [(half, 0.42), (half, z1 - r)] + arc((half - r, z1 - r), r, 0.0, pi / 2, 5)[1:]
            skin.append([(x, y, z) for x, z in line] + [(-x, y, z) for x, z in reversed(line)])
        shine(skin)
    if F:
        foot, tip = Vector((-0.300, -0.500, 0.850)), Vector((-0.385, -0.530, 1.290))
        tube("Frame", [foot, foot.lerp(tip, 0.18), tip], [0.036, 0.020, 0.024], n=8, curve=1, ink=0.8, far=False)
        turn("Frame", tip, [(-0.012, 0.050), (0.004, 0.050)], "Z", 14, ink=0.6)
    # The seat is a slice as well. Butter on the far side.
    foot, tip = Vector((0, -0.360, 0.380)), Vector((0, -0.440, 1.020))
    up = (tip - foot).normalized()
    out = X.cross(up)
    shape = bread(0.265, 0.0, (tip - foot).length)
    cut("Cake", shape, foot, X, up, -0.030, 0.030, ink=0.9, far=False)
    if F:
        for way in (1, -1):
            flat("Paper.Bread", [foot + X * x * 0.90 + up * (0.02 + z * 0.945) + out * way * 0.0312 for x, z in shape], out * way)
        box("Frame", (0, -0.10, 0.385), (0.50, 0.46, 0.10), bevel=0.015, ink=0.5)


# --------------------------------------------------------------- what carries it


def front():
    turn("Steel", (0, 0.88, 0.255), [(0, 0.079), (0.19, 0.079)], "Y", 16, 5, ink=0.6, far=False, near=True)
    turn("Horn", (0, 0.978, 0.255), [(0, 0.105), (0.03, 0.105)], "Y", 22, ink=0, near=True)
    box("Frame", (0, 0.62, 0.225), (0.40, 0.70, 0.11), bevel=0, ink=0.6 if f.detail else 0)
    if f.detail:
        for s in SIDES:
            h.coil("Lamp.Hot", (s * 0.345, 0.609, 0.500), (s * 0.440, 0.609, 0.350), 0.042, 0.0145, turns=3, per=6, m=3)


def rear():
    """Heat shields up to the tail, a back with a rating plate, and a butter knife."""
    F = f.detail
    for s in SIDES:
        def wall(y, z0, z1, a, b):
            q = [(a, z0), (b, z0), (b - 0.006, z1), (a + 0.004, z1)]
            return y, [(s * x, z) for x, z in (q if s > 0 else q[::-1])], [0.02, 0.03, 0.045, 0.02] if s > 0 else [0.03, 0.02, 0.02, 0.045]
        loft(B, [wall(-0.590, 0.300, 0.800, 0.268, 0.372), wall(-0.800, 0.360, 0.850, 0.265, 0.368), wall(-0.985, 0.520, 0.866, 0.265, 0.362), wall(-1.085, 0.700, 0.850, 0.268, 0.350)] if F else [wall(-0.59, 0.30, 0.80, 0.268, 0.372), wall(-1.085, 0.62, 0.862, 0.268, 0.350)], k=2, crease=40, ink=0.9)
        box(C, (s * 0.312, -0.980, 0.878), (0.100, 0.145, 0.064), top=(0.84, 0.92), bevel=0.010, ink=0.7, near=True)
        lamp(s)
        if F:
            tube("Steel", [(s * 0.27, -0.72, 0.215), (s * 0.31, -1.10, 0.215), (s * 0.395, -1.165, 0.29), (s * 0.400, -1.140, 0.42)], 0.024, n=6, curve=2, ink=0.6)
            for i in range(4):
                y = -0.700 - i * 0.068
                flat("Bore", [Vector((s * (0.3665 - 0.0007 * i), y + a, b)) for a, b in ((-0.012, 0.560 + i * 0.035), (0.012, 0.560 + i * 0.030), (0.012, 0.745 + i * 0.010), (-0.012, 0.745 + i * 0.010))], X * s)
    box("Frame", (0, -0.80, 0.470), (0.50, 0.44, 0.092), top=(0.96, 0.96), bevel=0, ink=0.7 if F else 0)
    box("Frame", (0, -0.86, 0.32), (0.44, 0.50, 0.24), bevel=0, ink=0)
    back = [(-0.415, 0.200), (0.415, 0.200), (0.415, 0.430), (0.250, 0.518), (-0.250, 0.518), (-0.415, 0.430)]
    cut(C, rounded(back, [0.05, 0.05, 0.07, 0.03, 0.03, 0.07], 2) if F else back, (0, -1.118, 0), X, Z, 0.0, 0.026, ink=0.9)
    if F:
        cut("Lug", rounded([(-0.228, 0.258), (0.228, 0.258), (0.228, 0.496), (-0.228, 0.496)], 0.03, 2), (0, -1.118, 0), X, Z, 0.02, 0.032, ink=0.4)
        for s, words in ((-1, ("BUY", "MORE")), (1, ("BAD", "WIFI"))):
            c = Vector((s * 0.306, -1.1505, 0.325))
            flat("Paper", [c + X * x + Z * z for x, z in rounded([(-0.074, -0.060), (0.074, -0.060), (0.074, 0.060), (-0.074, 0.060)], 0.012, 1)], -Y)
            for i, word in enumerate(words):
                write("Bore", word, c + Z * (0.026 - i * 0.052), X, Z, 0.028, 0.2, 0.0015)
        h.bolts("Lug", [(s * 0.375, -1.142, 0.232) for s in SIDES], (0, -1, 0), 0.016, 0.012)
    # The butter knife is the bumper. It has been used.
    c = Vector((0, -1.232, 0.165))
    knife = [(-0.060, 0.012), (0.400, 0.000), (0.520, 0.016), (0.585, 0.052), (0.560, 0.086), (0.440, 0.092), (-0.060, 0.080)]
    cut(C, rounded(knife, 0.03, 1) if F else knife, c, X, Z, 0.0, 0.024, ink=0.8)
    tube(T, [c + Vector((-0.590, -0.012, 0.046)), c + Vector((-0.555, -0.012, 0.046)), c + Vector((-0.300, -0.012, 0.046)), c + Vector((-0.050, -0.012, 0.046))], [0.026, 0.044, 0.038, 0.034], n=10, low=4, curve=2, ink=0.8, far=False)
    if F:
        turn("Candy.Yellow", c + Vector((0.470, -0.022, 0.056)), [(0, 0.050), (0.022, 0.050), (0.034, 0.036)], (0.0, -1, 0.0), 12, crease=60, ink=0.6)
        tube("Candy.Yellow", [c + Vector((0.455, -0.034, 0.030)), c + Vector((0.455, -0.036, -0.020)), c + Vector((0.455, -0.036, -0.048))], [0.014, 0.010, 0.015], n=6, curve=2, ink=0.45)
        for s in SIDES:
            box("Steel", (s * 0.24, -1.185, 0.205), (0.060, 0.120, 0.044), bevel=0, ink=0.5)


def lamp(s):
    """The lamps are the sign for off and on. Nobody knows which this is."""
    c, way = Vector((s * 0.335, -1.110, 0.575)), Vector((0, -1, 0.05)).normalized()
    if not f.detail:
        turn("Stop.Kart", c, [(0, 0.085), (0.04, 0.085)], way, low=6, ink=0.7)
        return
    turn("Frame", c, [(-0.07, 0.050), (0.0, 0.084), (0.022, 0.084)], way, 22, ink=0.7, far=False)
    ring("Stop.Kart", c, [(0.020, 0.074), (0.034, 0.072), (0.034, 0.048), (0.020, 0.046)], way, 22, shut=False, ink=0)
    box("Frame", c + way * 0.030 + Z * 0.060, (0.044, 0.020, 0.046), bevel=0, ink=0)
    box("Stop.Kart", c + way * 0.030 + Z * 0.040, (0.022, 0.022, 0.070), bevel=0, ink=0)


def chassis():
    h.thrifty()
    root = begin("Toaster")
    for piece in (crown, tub, heel, front, rear):
        piece()
    if f.detail:
        topper_base()
    finish(root)
    slices(root)
    if f.detail:
        antenna(root)
        for s, t in ((1, "L"), (-1, "R")):
            arm(root, "Front" + t, s * 0.205, 0.609, 0.265, 0.354, 0.488)
            arm(root, "Rear" + t, s * 0.255, -0.777, 0.345, 0.432, 0.430)
    h.sides_back()


# ------------------------------------------------------------- its own parts


def egg():
    """Wheels: Full English. Bacon for tyres, an egg on either side of everything."""
    root = begin("Wheels_egg")
    c = Vector((0, 0, 0))
    F = f.detail
    if not F:
        tyre("Cloth.Bacon", [(-0.17, 0.31), (-0.12, 0.4), (0.12, 0.4), (0.172, 0.31)], ())
        turn("Frame", c, [(-0.165, 0.32), (-0.16, 0.32)], low=6, ink=0)
        turn("Shell.White", c, [(0.168, 0.31), (0.184, 0.28)], low=9, ink=0)
        turn("Lamp.Yolk", c, [(0.17, 0.14), (0.235, 0.08)], low=6, ink=0)
        return finish(root)
    hull = [(-0.176, 0.340), (-0.140, 0.390), (0.140, 0.390), (0.176, 0.340)]
    tyre("Cloth.Bacon", [(-0.165, 0.275), (-0.178, 0.330), (-0.140, 0.394), (0.140, 0.394), (0.178, 0.330), (0.168, 0.275)], hull, n=36, crease=50)
    turn("Frame", c, [(-0.152, 0.300), (-0.146, 0.300)], n=20, ink=0)
    # Two ribbons of fat run round in waves, never quite the same width.
    n = 40
    for x0, wide, k, phase in ((-0.078, 0.028, 7, 0.0), (0.062, 0.036, 6, 1.4)):
        rows = []
        for i in range(n):
            a = i * tau / n
            x = x0 + 0.026 * sin(k * a + phase)
            half = wide * (0.75 + 0.35 * sin(5 * a + phase * 2))
            d = Vector((0, cos(a), sin(a)))
            rows += [X * (x - half) + d * 0.388, X * (x - half * 0.8) + d * 0.402, X * (x + half * 0.8) + d * 0.402, X * (x + half) + d * 0.388]
        form("Cloth.Fat", rows, [(i * 4 + j, ((i + 1) % n) * 4 + j, ((i + 1) % n) * 4 + j + 1, i * 4 + j + 1) for i in range(n) for j in range(3)], crease=50, ink=0)
    ring("Rim.Kit", c, [(0.150, 0.352), (0.184, 0.348), (0.184, 0.300)], n=32, shut=False, ink=0)
    # The white went where it wanted.
    m = 34
    edge = lambda a: 0.292 + 0.026 * sin(3 * a + 0.4) + 0.016 * sin(5 * a + 2.0)
    rows = [[X * x + (Y * cos(i * tau / m) + Z * sin(i * tau / m)) * (edge(i * tau / m) * k) for i in range(m)] for x, k in ((0.176, 0.97), (0.190, 1.0), (0.203, 0.95), (0.210, 0.70), (0.214, 0.42))]
    form("Shell.White", *grid(rows), crease=60, ink=0.7, far=False, line=grid([r[::2] for r in rows[:3]]))
    yolk = Y * 0.012 + Z * 0.016
    turn("Lamp.Yolk", yolk, [(0.200, 0.142), (0.232, 0.128), (0.258, 0.092), (0.270, 0.040)], n=20, crease=70, ink=0.6, far=False)
    flat("Shell.White", [yolk + X * 0.2640 + Y * y + Z * z for y, z in ((-0.060, 0.030), (-0.030, 0.066), (-0.012, 0.058), (-0.042, 0.024))], X)
    # Pepper.
    for i in range(9):
        a, r = i * 2.4 + 0.5, 0.180 + 0.012 * (i * 5 % 7)
        p = (Y * cos(a) + Z * sin(a)) * r + X * 0.2115
        flat("Bore", [p + Y * 0.0085 * cos(t) + Z * 0.0085 * sin(t) for t in around(5, i)], X)
    # A bean, off centre. You see it turn.
    turn("Horn.Copper", (0, 0.215, -0.150), [(0.195, 0.034), (0.216, 0.030), (0.224, 0.016)], n=10, crease=70, ink=0)
    finish(root)


def tray():
    """Nose: Crumb Policy. The tray below the toaster. Nobody ever empties it."""
    root = begin("Nose_tray")
    F = f.detail
    z = -0.185
    floor = f.mirror([(0.30, 0.345), (0.66, 0.255), (0.720, 0.180), (0.700, -0.030), (0.22, -0.045)])
    cut("Chrome.Loaf", floor, (0, 0, z), X, Y, 0.0, 0.022, ink=0.9)
    # Rolled lip in front, higher towards the ends.
    lip = [(-0.735, 0.120), (-0.700, 0.250), (-0.560, 0.315), (-0.300, 0.368), (0.0, 0.385), (0.300, 0.368), (0.560, 0.315), (0.700, 0.250), (0.735, 0.120)]
    if not F:
        lip = lip[::2]
    rows = []
    for x, y in lip:
        rise = 0.050 + 0.060 * abs(x / 0.735) ** 2
        n = Vector((x * 0.55, 1, 0)).normalized()
        p = Vector((x, y, z))
        rows.append([p - n * 0.030, p + n * 0.012 - Z * 0.012, p + n * 0.034 + Z * rise * 0.6, p + n * 0.030 + Z * rise, p + n * 0.006 + Z * (rise + 0.012), p - n * 0.006 + Z * rise * 0.8])
    form("Body.Kit", *grid(rows), crease=35, ink=1.0)
    # Ends like the handles of a baking tin.
    for s in SIDES:
        fin = [(-0.050, -0.205), (0.170, -0.205), (0.235, -0.130), (0.200, 0.030), (0.080, 0.095), (-0.050, 0.075)]
        cut("Body.Kit", rounded(fin, 0.045, 2) if F else fin, (s * 0.815 - 0.022, 0, 0), Y, Z, 0, 0.044, bevel=0.012, ink=0.9 if F else 0.8)
        box("Chrome.Loaf", (s * 0.760, 0.080, -0.165), (0.12, 0.16, 0.026), bevel=0, ink=0.6)
        if F:
            cut("Trim.Kit", rounded([(-0.015, -0.110), (0.150, -0.110), (0.165, -0.070), (0.130, 0.020), (-0.015, 0.020)], 0.02, 2), (s * 0.815, 0, 0), Y, Z, *((0.018, 0.0265) if s > 0 else (-0.0265, -0.018)), ink=0)
    # The handle.
    tube("Horn", [(-0.150, 0.395, -0.148), (-0.130, 0.440, -0.135), (0.0, 0.452, -0.132), (0.130, 0.440, -0.135), (0.150, 0.395, -0.148)], 0.020, n=8, low=4, curve=2, ink=0.6, near=True)
    if F:
        # Eleven years of breakfast.
        for i in range(17):
            x, y = -0.58 + i * 0.0725, 0.115 + 0.105 * sin(i * 2.3)
            if abs(x) < 0.16 and y < 0.12:
                y += 0.13
            size = 0.030 + 0.016 * (i * 3 % 4) / 3
            box(("Cake", "Horn.Soy", "Paper.Bread", "Cake", "Paper.Burnt")[i % 5], (x, y, z + 0.022 + size * 0.4), (size * 1.4, size, size), top=(0.7, 0.8), rot=(0.2 * sin(i), 0.3 * cos(i), i * 1.3), bevel=0, ink=0.45)
        # And one crust, whole, which is evidence.
        tube("Horn.Soy", [(0.30, 0.055, z + 0.050), (0.38, 0.110, z + 0.066), (0.50, 0.110, z + 0.060), (0.57, 0.050, z + 0.046)], [0.020, 0.032, 0.032, 0.020], n=8, curve=2, ink=0.6)
    box("Frame", (0, 0.030, -0.080), (0.30, 0.12, 0.19), top=(0.8, 0.9), bevel=0.012, ink=0.7)
    turn("Horn", (0, 0.045, 0.015), [(0, 0.045), (0.022, 0.045), (0.030, 0.030)], "Z", 6, 5, ink=0.5, near=True)
    finish(root)


def router():
    """Engine: Buffering. It would go faster, but it is thinking about it."""
    root = begin("Engine_router")
    F = f.detail
    loft("Body.Kit", [(0.190, [(-0.215, 0.030), (0.215, 0.030), (0.200, 0.120), (-0.200, 0.120)], 0.03), (-0.140, [(-0.238, 0.030), (0.238, 0.030), (0.222, 0.165), (-0.222, 0.165)], 0.035), (-0.200, [(-0.228, 0.040), (0.228, 0.040), (0.212, 0.140), (-0.212, 0.140)], 0.03)], k=2 if F else 1, crease=36, ink=0.9)
    box("Frame", (0, -0.01, 0.014), (0.40, 0.34, 0.036), bevel=0, ink=0.5)
    # Four ears. All of them listen, none of them hear.
    for i, (x, lean, y) in enumerate(((-0.200, -0.10, -0.02), (-0.105, -0.06, 0.10), (0.105, 0.06, 0.10), (0.200, 0.10, -0.02))):
        if not F and i in (1, 2):
            continue
        a, b = Vector((x, y, 0.120)), Vector((x + lean * 0.55, y - 0.010, 0.430))
        tube("Frame", [a, a.lerp(b, 0.16), b], [0.024, 0.017, 0.021], n=8, low=4, curve=1, ink=0.7)
        if F:
            turn("Trim.Kit", a.lerp(b, 0.62), [(0, 0.0235), (0.030, 0.0235)], b - a, 8, ink=0)
            turn("Candy.Red" if i % 2 else "Candy.Green", b, [(-0.004, 0.022), (0.022, 0.022), (0.034, 0.012)], b - a, 10, ink=0.5)
    if F:
        for i in range(7):
            x = -0.150 + i * 0.050
            flat("Lamp.Hot" if i in (1, 5) else "Candy.Green" if i < 5 else "Bore", [Vector((x + 0.014 * cos(t), -0.2015, 0.066 + 0.014 * sin(t))) for t in around(8)], -Y)
        for i in range(5):
            y = 0.110 - i * 0.045
            z = 0.1235 + (0.190 - y) * 0.1364
            flat("Bore", [Vector((a, y + b, z - b * 0.1364)) for a, b in ((-0.12, -0.010), (0.12, -0.010), (0.12, 0.010), (-0.12, 0.010))], Z)
    # The disc on which it thinks.
    c = Vector((0, -0.175, 0.265))
    way = Vector((0, -1, 0.10)).normalized()
    turn("Frame", c, [(-0.020, 0.120), (0.012, 0.128), (0.020, 0.120)], way, 28, 7, ink=0.8, far=False)
    box("Frame", (0, -0.150, 0.160), (0.09, 0.05, 0.10), bevel=0, ink=0.5)
    finish(root)
    part = begin("Engine_routerRing", c, root)
    w.motion(part, "spin", axis=[way.x, way.y, way.z], idle=2.6, rev=15)
    n, u, v = frame(way)
    for j in range(8 if F else 3):
        a = j * tau / (8 if F else 3)
        r = 0.027 - (0.0024 if F else 0.004) * j
        turn("Shell.White" if j < 4 else "Trim.Kit", c + (u * cos(a) + v * sin(a)) * 0.082, [(0.016, r), (0.030, r)], way, 10, 4, ink=0.4 if F else 0)
    turn("Lamp.Kart", c, [(0.016, 0.022), (0.026, 0.022)], way, 10, ink=0, near=True)
    finish(part)


def kettle():
    """Exhaust: Terms of Steam. By whistling you agree to everything."""
    root = begin("Exhaust_kettle")
    F = f.detail
    c = Vector((0, -0.085, -0.050))
    body = [(-0.020, 0.115), (0.010, 0.142), (0.060, 0.146), (0.110, 0.122), (0.145, 0.074), (0.150, 0.052)]
    turn("Chrome.Loaf", c, body if F else body[1::2], "Z", 24, 7, crease=50, ink=0.9, far=False)
    turn("Body.Kit", c, [(0.028, 0.1475), (0.056, 0.1495)], "Z", 24, 7, ends=False, ink=0)
    turn("Lamp.Hot", c, [(-0.044, 0.130), (-0.020, 0.130)], "Z", 24, 6, ink=0.6, near=True)
    # A fat spout looks back, with its whistle flipped open.
    d = Vector((0, -0.90, 0.42)).normalized()
    o = c + Vector((0, -0.085, 0.040))
    turn("Chrome.Loaf", o, [(0.0, 0.066), (0.110, 0.050), (0.190, 0.056)], d, 20, 6, ink=0.8, far=False)
    turn("Rim.Kit", o, [(0.180, 0.066), (0.196, 0.072), (0.226, 0.072), (0.232, 0.062)][:: 1 if F else 2], d, 20, 6, ink=0.7 if F else 0)
    turn("Bore", o, [(0.226, 0.052), (0.2345, 0.052)], d, 16, 4, ink=0)
    if F:
        turn("Candy.Red", o + d * 0.225 + Vector((0, 0.030, 0.090)), [(-0.012, 0.050), (0.010, 0.052), (0.020, 0.040)], Vector((0, 0.30, 1)), 16, crease=60, ink=0.6)
        tube("Steel", [o + d * 0.205 + Z * 0.062, o + d * 0.215 + Vector((0, 0.030, 0.082))], 0.012, n=5, curve=1, ink=0.4)
        turn("Frame", c, [(0.150, 0.022), (0.170, 0.032), (0.186, 0.026)], "Z", 12, crease=60, ink=0.5)
        # Handle to one side of the camera, scale on the other: one litre of regret.
        tube("Frame", [c + Vector(q) for q in ((0.118, 0.045, 0.100), (0.185, 0.050, 0.120), (0.200, 0.050, 0.060), (0.150, 0.045, 0.010))], 0.019, n=8, curve=3, ink=0.6)
        for i in range(4):
            a = pi + 0.72 + 0.0 * i
            flat("Bore", [c + Vector((cos(a) * 0.1490, sin(a) * 0.1490, 0.064 + i * 0.011)) + Vector((-sin(a), cos(a), 0)) * q + Z * k for q, k in ((-0.014, 0.0), (0.014, 0.0), (0.014, 0.004), (-0.014, 0.004))], (cos(a), sin(a), 0.15))
    for s in SIDES:
        tube("Steel", [(s * 0.120, 0.060, -0.060), (s * 0.090, -0.040, -0.082)], 0.022, n=6, low=3, curve=1, ink=0.5, near=True)
    box("Frame", (0, 0.055, -0.040), (0.30, 0.070, 0.10), bevel=0, ink=0.6, near=True)
    finish(root)
    tip = o + d * 0.225
    steam = begin("Exhaust_kettleSteam", tip, root)
    w.motion(steam, "puff", axis=[1, 1, 1], rest=-0.62)
    a, u, v = frame(d)
    for t, x, z, r in ((0.10, 0.0, 0.0, 0.085), (0.23, 0.045, 0.03, 0.115), (0.37, -0.050, 0.02, 0.135), (0.53, 0.030, 0.06, 0.150), (0.68, -0.02, 0.13, 0.105)) if F else ((0.40, 0, 0, 0.16),):
        puffy("Shell.White", tip + a * t + X * x + Z * z, r * 0.88, 12, 5, ink=0.9, axis=a)
    finish(steam)


def signal():
    """Tail: One Bar. The sign of a good connection. It is only the sign."""
    from works_tails import handles

    root = begin("Tail_signal")
    F = f.detail
    handles((0.30, 0.01, 0.055))
    o = Vector((0, -0.010, 0.045))
    tube("Body.Kit", [o + X * -0.46, o + X * 0.46], 0.036, n=8, low=4, curve=1, ink=0.8)
    a0, a1 = 0.42, pi - 0.42
    for r, mat, fat in ((0.840, "Body.Kit", 0.046), (0.585, "Body.Kit", 0.043), (0.325, "Lamp.Kart", 0.040)):
        n = 12 if F else 5
        pts = []
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n
            pts.append(o + Vector((r * cos(a), -0.02 - 0.10 * (r / 0.84) * sin(a) ** 2 * 0.4, r * 0.545 * sin(a) - 0.02)))
        # Flat bands with round edges read as the sign, thin pipes would not.
        rows = []
        for i, p in enumerate(pts):
            way = (pts[min(i + 1, n)] - pts[max(i - 1, 0)]).normalized()
            side = way.cross(Y).normalized()
            rows.append([p + side * fat * c + Y * 0.030 * s for c, s in (((1, -0.5), (0.8, -1), (-0.8, -1), (-1, -0.5), (-1, 0.5), (-0.8, 1), (0.8, 1), (1, 0.5)) if F else ((1, -1), (-1, -1), (-1, 1), (1, 1)))])
        form(mat, *grid(rows), crease=40, ink=0.95)
    if F:
        for s in SIDES:
            tube("Steel", [o + Vector((s * 0.10, 0.010, 0.02)), o + Vector((s * 0.41, 0.000, 0.375))], 0.015, n=6, curve=1, ink=0.5)
        turn("Candy.Red", o + Vector((0, -0.030, 0.010)), [(-0.03, 0.080), (0.022, 0.080), (0.034, 0.068)], (0, -1, 0), 22, crease=60, ink=0.7)
        for t in (pi / 4, -pi / 4):
            u, v = X * cos(t) + Z * sin(t), -X * sin(t) + Z * cos(t)
            flat("Shell.White", [o + Vector((0, -0.0655, 0.010)) + u * p + v * q for p, q in ((-0.046, -0.011), (0.046, -0.011), (0.046, 0.011), (-0.046, 0.011))], -Y)
    else:
        turn("Candy.Red", o - Y * 0.03, [(-0.03, 0.08), (0.03, 0.08)], (0, -1, 0), low=6, ink=0)
    finish(root)
    # The cord it was torn out by still follows.
    pivot = Vector((-0.60, -0.030, 0.155))
    cord = begin("Tail_signalCord", pivot, root)
    w.motion(cord, "sway", gain=0.8)
    path = [pivot, pivot + Vector((-0.09, -0.04, -0.060)), pivot + Vector((-0.17, -0.10, -0.160)), pivot + Vector((-0.10, -0.17, -0.240)), pivot + Vector((-0.02, -0.19, -0.170)), pivot + Vector((-0.06, -0.24, -0.090)), pivot + Vector((-0.15, -0.31, -0.110))]
    tube("Trim.Kit", path if F else path[::3], 0.018, n=6, low=3, curve=2, ink=0.7)
    e = path[-1]
    d = Vector((-0.60, -0.76, -0.10)).normalized()
    turn("Shell.White", e, [(-0.010, 0.024), (0.020, 0.044), (0.075, 0.050), (0.085, 0.042)] if F else [(0, 0.04), (0.085, 0.045)], d, 12, 5, crease=40, ink=0.7)
    if F:
        side = d.cross(Z).normalized()
        for s in SIDES:
            tube("Horn", [e + d * 0.080 + side * s * 0.021, e + d * 0.150 + side * s * 0.021], 0.0095, n=6, curve=1, ink=0.4)
    finish(cord)


def build():
    chassis()
    egg()
    tray()
    router()
    kettle()
    signal()
