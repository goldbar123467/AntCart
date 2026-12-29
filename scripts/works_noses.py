"""Front spoilers. The socket is the middle of the front of the hull: x to 0.93
either way, y -0.05..0.42, z -0.22..0.36."""

from math import asin, cos, pi, radians, sin, tau

import inkform as f
import works as w
from inkform import SIDES, begin, box, finish, form, grid, lathe, tube
from mathutils import Matrix, Vector
from workforms import bolts
from works_bench import X, Y, Z, around, cut, disc, rounded, turn, turned

PAINTS = {"Candy.Gum": "ff4f7b", "Shell.Tooth": "fffaf0", "Candy.Tongue": "d9274f", "Lens.Fish": "d5f1ff", "Horn.Soy": "a8431f", "Candy.Cap": "ff2a3d", "Horn.Wood": "f0b872", "Denim": "4e7dff"}


def loft(mat, stations, section, place, **kw):
    """Sweep a closed section along stations: place(station, a, b) gives the point."""
    form(mat, *grid([[place(s, a, b) for a, b in section] for s in stations]), **kw)


def guard():
    """Close Shave. The whole head of a safety razor: a combed bar, the edge of a
    blade looking out, and a curved cap screwed down on top."""
    root = begin("Nose_guard")

    def sweep(x):
        return -0.15 * abs(x / 0.86) ** 1.7

    # The comb. One plate, teeth and all.
    half, n = 0.86, 15 if f.detail else 0
    front = []
    pitch = 2 * half / n if n else 1
    for i in range(n):
        x = half - pitch * (i + 0.5)
        y = 0.285 + sweep(x)
        long = 0.105 - 0.03 * abs(x)
        front += [(x + pitch * 0.30, y), (x + pitch * 0.24, y + long * 0.8), (x, y + long), (x - pitch * 0.24, y + long * 0.8), (x - pitch * 0.30, y)]
    if not f.detail:
        front = [(half, 0.33 + sweep(half)), (0, 0.38), (-half, 0.33 + sweep(half))]
    back = [(-half, 0.05 + sweep(half)), (-0.3, 0.06), (0.3, 0.06), (half, 0.05 + sweep(half))]
    cut("Steel", back + front, (0, 0, -0.165), X, Y, 0, 0.036, ink=0.75)
    # The blade, sharp and thin.
    edge = [(-0.87, 0.10 + sweep(0.87)), (0, 0.12), (0.87, 0.10 + sweep(0.87)), (0.87, 0.292 + sweep(0.87)), (0.45, 0.292 + sweep(0.45)), (0, 0.292), (-0.45, 0.292 + sweep(0.45)), (-0.87, 0.292 + sweep(0.87))]
    if f.detail:
        cut("Chrome.Blade", edge, (0, 0, -0.112), X, Y, 0, 0.012, ink=0.35)
    # The cap: a long shallow arch, thinner towards its ends.
    xs = [-0.845, -0.80, -0.55, -0.28, 0, 0.28, 0.55, 0.80, 0.845] if f.detail else [-0.84, 0, 0.84]
    arch = [(0.02, 0), (0.0, 0.02), (0.05, 0.072), (0.13, 0.094), (0.20, 0.068), (0.245, 0.018), (0.24, 0)] if f.detail else [(0.0, 0), (0.12, 0.09), (0.24, 0)]

    def cap(x, a, b):
        slim = 1 - 0.30 * abs(x / 0.845) ** 2 - (0.30 if abs(x) > 0.84 else 0)
        return (x, 0.145 + (a - 0.12) * slim + 0.02 + sweep(x), -0.094 + b * slim)

    loft("Body.Kit", xs, arch, cap, crease=35)
    # Side plates, cut like the shoulder of a razor.
    for s in SIDES:
        shape = [(-0.06, -0.20), (0.20, -0.20), (0.275, -0.13), (0.235, -0.02), (0.06, 0.10), (-0.06, 0.12)]
        cut("Body.Kit", rounded(shape, 0.035, 2), (s * 0.885 - 0.016, 0, 0), Y, Z, 0, 0.032, ink=0.9)
        if f.detail:
            cut("Trim.Kit", rounded([(-0.03, -0.165), (0.185, -0.165), (0.232, -0.12), (0.225, -0.09), (-0.03, -0.09)], 0.015, 1), (s * 0.885 - 0.0205, 0, 0), Y, Z, 0, 0.041, ink=0)
        bolts("Steel", [(s * 0.902, 0.015, 0.045)], (s, 0, 0), r=0.026, h=0.016)
    # Bolted to the hull, with the screw that holds the head together.
    box("Frame", (0, 0.02, -0.075), (0.30, 0.20, 0.09), top=(0.8, 0.9), bevel=0.012, ink=0.8)
    lathe("Steel", (0, 0.165, -0.02), [(0, 0.085), (0.022, 0.085), (0.034, 0.072)], "Z", n=24, low=8, ink=0.6)
    lathe("Horn", (0, 0.165, 0.01), [(0, 0.052), (0.045, 0.052), (0.058, 0.040)], "Z", n=10, low=6, ink=0.6, near=True)
    if f.detail:
        cut("Bore", [(-0.034, -0.007), (0.034, -0.007), (0.034, 0.007), (-0.034, 0.007)], (0, 0.165, 0.066), X + Y * 0.6, Y - X * 0.6, 0, 0.004, ink=0)
    finish(root)


def fish():
    """Soy Racer. The little soy sauce fish out of a lunch box, half full, flying
    across the front. Its tail beats the harder you go."""
    root = begin("Nose_fish")
    tip = Matrix.Rotation(radians(-9), 3, "Y")
    mid = Vector((0.0, 0.17, 0.0))

    def put(x, y, z):
        return mid + tip @ Vector((x, y, z))

    # From lip to tail: place, height above and below the spine.
    line = [(0.60, 0.070), (0.57, 0.105), (0.48, 0.160), (0.33, 0.205), (0.14, 0.222), (-0.06, 0.205), (-0.26, 0.155), (-0.42, 0.090), (-0.50, 0.062)]
    if not f.detail:
        line = [(0.60, 0.08), (0.30, 0.21), (-0.06, 0.205), (-0.50, 0.062)]
    count = 20 if f.detail else 8
    fat = 0.80

    def skin(x, r, a, lift=0.0):
        return put(x, (r + lift) * fat * cos(a), (r + lift) * sin(a))

    form("Lens.Fish", *grid([[skin(x, r, i * tau / count) for i in range(count)] for x, r in line]), crease=70)
    # Sauce up to a level line that stays level, as sauce does.
    m = 12 if f.detail else 5
    verts = []
    for x, r in line:
        level = max(-0.9, min(0.75, (0.03 + x * 0.09) / r))
        top = asin(level)
        for i in range(m + 1):
            verts.append(skin(x, r, pi - top + (pi + 2 * top) * i / m, 0.006 if f.detail else 0.022))
    faces = [(j * (m + 1) + i, j * (m + 1) + i + 1, (j + 1) * (m + 1) + i + 1, (j + 1) * (m + 1) + i) for j in range(len(line) - 1) for i in range(m)]
    form("Horn.Soy", verts, faces, crease=70, ink=0)
    # The red screw cap is its mouth.
    way = tip @ X
    turn("Candy.Cap", put(0.585, 0, 0), [(0, 0.098), (0.012, 0.108), (0.125, 0.104), (0.15, 0.082)][:: 1 if f.detail else 2], way, 20, 6, ink=0.9, far=False)
    if f.detail:
        for a in around(10):
            u = tip @ Vector((0, cos(a), sin(a)))
            p = put(0.60, 0, 0)
            tube("Candy.Cap", [p + u * 0.107, p + u * 0.107 + way * 0.105], 0.012, n=4, curve=1, ink=0)
    for s in SIDES:
        # Eye, gill and three scales, on both sides.
        look = Vector((0.18, s, 0.18)).normalized()
        p = put(0.395, s * 0.125, 0.085)
        turn("Paper", p, [(-0.02, 0.058), (0.028, 0.058)], look, 16, 5, ink=0.5 if f.detail else 0)
        turn("Bore", p + X * 0.012, [(0, 0.034), (0.034, 0.034)], look, 12, 5, ink=0, near=True)
        tube("Body.Kit", [put(0.27, s * 0.105, 0.155), put(0.225, s * 0.168, 0.06), put(0.225, s * 0.168, -0.07), put(0.27, s * 0.10, -0.165)], 0.017, n=5, curve=3, ink=0.5, near=True)
        # Side fins sweep back like little wings.
        fin = [(0.10, 0.02), (-0.03, 0.05), (-0.20, 0.20), (-0.235, 0.17), (-0.18, 0.02), (-0.08, -0.05)]
        out = Vector((0, s * 0.80, 0.60)).normalized()
        cut("Body.Kit", fin, put(0.09, s * 0.155, -0.03), tip @ X, out, -0.012, 0.012, ink=0.7, near=True)
    dorsal = [(0.20, 0.0), (0.12, 0.10), (-0.02, 0.155), (-0.16, 0.165), (-0.12, 0.10), (-0.18, 0.045), (-0.16, -0.03)]
    cut("Body.Kit", dorsal, put(0.03, 0, 0.185), tip @ X, tip @ Z, -0.016, 0.016, ink=0.8, near=True)
    belly = [(0.10, 0), (0.0, -0.09), (-0.10, -0.10), (-0.08, 0.02)]
    cut("Body.Kit", belly, put(-0.05, 0, -0.17), tip @ X, tip @ Z, -0.014, 0.014, ink=0.7, near=True)
    # The clamp that holds it.
    box("Frame", (0, 0.03, -0.02), (0.30, 0.16, 0.16), top=(0.85, 1), bevel=0.012, ink=0.7)
    finish(root)

    hinge = put(-0.47, 0, 0)
    tail = begin("Nose_fishTail", hinge, root)
    w.motion(tail, "flap", axis=[0, 0, 1], angle=0.55, beat=13)
    shape = [(0.03, -0.045), (0.03, 0.045), (-0.10, 0.10), (-0.22, 0.235), (-0.34, 0.27), (-0.30, 0.13), (-0.255, 0.02), (-0.29, -0.09), (-0.32, -0.205), (-0.20, -0.18), (-0.09, -0.08)]
    cut("Body.Kit", rounded(shape, 0.03, 1) if f.detail else shape[1::2], hinge, tip @ X, tip @ Z, -0.024, 0.024, bevel=0.010, ink=0.9)
    for a, b in (((-0.12, 0.05), (-0.27, 0.19)), ((-0.12, 0.0), (-0.225, 0.015)), ((-0.12, -0.045), (-0.25, -0.145))):
        p, q = Vector(a), Vector(b)
        n = Vector((p.y - q.y, q.x - p.x)).normalized() * 0.010
        cut("Trim.Kit", [tuple(p - n), tuple(q - n), tuple(q + n), tuple(p + n)], hinge, tip @ X, tip @ Z, -0.0275, 0.0275, ink=0, near=True)
    finish(tail)


def peg():
    """Peg Leg. Two clothes pegs with their jaws out, tips dipped in paint. One of
    them has not let go of the trousers."""
    root = begin("Nose_peg")
    for s in SIDES:
        way = radians(24)
        u = Vector((s * cos(way), sin(way), 0.02)).normalized()
        flat = Vector((-s * sin(way), cos(way), 0))
        # Turned on edge, so that the open grip shows from the front and from above.
        v = (flat * -0.62 + Z * 0.78).normalized()
        o = Vector((s * 0.50, 0.15, 0.0))
        w_ = u.cross(v).normalized() * s
        for t in (-1, 1):
            # One lever, seen from above: grip on the left, jaw on the right.
            lever = [(-0.40, 0.088), (-0.40, 0.138), (-0.05, 0.102), (-0.03, 0.082), (0.03, 0.082), (0.05, 0.102), (0.34, 0.076), (0.405, 0.036), (0.405, 0.004)]
            inner = [(0.27, 0.004), (0.235, 0.026), (0.175, 0.026), (0.14, 0.004), (0.03, 0.006), (0.0, 0.020), (-0.03, 0.010)]
            lever = [(a, t * b) for a, b in (lever + inner if f.detail else [(-0.40, 0.09), (-0.40, 0.138), (0.0, 0.09), (0.405, 0.05), (0.405, 0.004)])]
            cut("Horn.Wood", lever, o, u, v, -0.062, 0.062, bevel=0.010, ink=0.85, far=False)
            dip = [(0.29, t * 0.0015), (0.29, t * 0.0845), (0.34, t * 0.0795), (0.4085, t * 0.038), (0.4085, t * 0.0015)]
            cut("Body.Kit", dip, o, u, v, -0.0655, 0.0655, bevel=0.010, ink=0, near=False)
        # The spring: a coil through the middle and a bow over each lever.
        for i in range(3 if f.detail else 0):
            turn("Steel", o + w_ * (0.075 + i * 0.022), [(-0.0095, 0.043), (0.0095, 0.043)], w_, 12, ink=0.35)
        turn("Steel", o, [(-0.10, 0.034), (0.075, 0.034)], w_, 10, 5, ink=0.6, near=True)
        for z, t in ((0.09, 1), (0.09, -1)):
            up = w_ * z
            tube("Steel", [o + up, o + up + u * 0.03 + v * t * 0.05, o + up + u * 0.04 * t + v * t * 0.104, o + v * t * 0.104 + u * 0.04 * t], 0.0125, n=5, curve=2, ink=0.45, near=True)
        tube("Frame", near=True, points=[(s * 0.10, -0.02, -0.05), o + u * -0.20 - w_ * 0.04], radius=0.045, n=8, low=4, curve=1, ink=0.7)
        if s > 0:
            # A rag of blue jeans, with its button.
            q = o + u * 0.34
            rag = [(-0.10, 0.05), (0.085, 0.06), (0.11, -0.05), (0.075, -0.17), (0.04, -0.135), (0.005, -0.215), (-0.04, -0.15), (-0.085, -0.19), (-0.12, -0.06)]
            cut("Denim", rag if f.detail else rag[::3], q, u, Z, -0.011, 0.011, ink=0.7, far=False)
            turn("Horn", q + Z * -0.095, [(-0.022, 0.026), (0.022, 0.026)], flat, 10, ink=0.3, near=True)
    box("Frame", (0, 0.03, -0.05), (0.32, 0.14, 0.13), top=(0.85, 1), bevel=0.014, ink=0.8)
    turn("Horn", (0, 0.03, 0.01), [(0, 0.045), (0.022, 0.045), (0.03, 0.03)], "Z", 6, 5, ink=0.5, near=True)
    finish(root)


def teeth():
    """Bite Me. Wind-up joke-shop teeth. They chatter, and they mean it."""
    root = begin("Nose_teeth")

    def bow(a, r=0.0, z=0.0):
        """A point on the dental arch, a from -1 to 1, r outward from the gum line."""
        t = a * 1.28
        return Vector(((0.60 + r) * sin(t), -0.02 + (0.33 + r) * cos(t), z))

    def gum(z, up):
        n = 17 if f.detail else 5
        line = [(-0.055, -0.045), (0.028, -0.052), (0.052, 0.0), (0.030, 0.062), (-0.04, 0.072)] if f.detail else [(-0.05, -0.05), (0.05, -0.02), (0.0, 0.07)]
        form("Candy.Gum", *grid([[bow(-1 + 2 * i / (n - 1), r, z + up * d) for r, d in line] for i in range(n)]), crease=65, far=False)

    def tooth(a, wide, z, up, high, mat="Shell.Tooth"):
        """A rounded block that stands out of the gum at a. `up` is where it grows."""
        c = bow(a, 0.012, z)
        out = (bow(a, 0.1, z) - c).normalized()
        side = Vector((out.y, -out.x, 0))
        lines = [(1.0, 0.92, 0.0), (1.04, 1.0, 0.45), (0.94, 0.90, 0.9), (0.72, 0.60, 1.0)] if f.detail else [(1, 1, 0), (0.9, 0.8, 1)]
        rows = []
        for sx, sy, h in lines:
            x, y = wide * sx, 0.050 * sy
            shape = [(-x, -y), (x, -y), (x, y * 0.45), (x * 0.62, y), (-x * 0.62, y), (-x, y * 0.45)] if f.detail else [(-x, -y), (x, -y), (x, y), (-x, y)]
            rows.append([c + side * p + out * q + Z * up * h * high for p, q in shape])
        form(mat, *grid(rows), crease=48, ink=0.55 if f.detail else 0)

    spots = [(-0.80, 0.055), (-0.52, 0.066), (-0.18, 0.082), (0.18, 0.082), (0.52, 0.066), (0.80, 0.055)]
    if not f.detail:
        spots = [(-0.6, 0.10), (0.0, 0.19), (0.6, 0.10)]
    gum(0.195, 1)
    for i, (a, wide) in enumerate(spots):
        # Dentists have stories about the gold one.
        tooth(a, wide, 0.165, -1, 0.150 if abs(a) < 0.3 else 0.125, "Horn" if i == 4 else "Shell.Tooth")
    # Hinges in the kart's paint, the plate behind, and the key.
    for s in SIDES:
        p = bow(s, 0, 0.03)
        turn("Body.Kit", p, sorted([(s * -0.03, 0.115), (s * 0.05, 0.115), (s * 0.07, 0.09)]), "X", 24, 6, ink=0.9 if f.detail else 0, far=False)
        turn("Horn", p, sorted([(s * 0.06, 0.045), (s * 0.095, 0.045), (s * 0.107, 0.03)]), "X", 6, 5, ink=0.5, near=True)
    p = bow(1, 0, 0.03) + X * 0.10
    for q in (-1, 1):
        cut("Steel", rounded([(q * 0.005, -0.03), (q * 0.05, -0.065), (q * 0.12, -0.05), (q * 0.12, 0.05), (q * 0.05, 0.065), (q * 0.005, 0.03)], 0.035, 2), p + X * 0.055, Y * 0.6 + Z * 0.8, X, -0.012, 0.012, ink=0.6, near=True)
    cut("Body.Kit", [(-0.56, 0.0), (0.56, 0.0), (0.40, 0.10), (-0.40, 0.10)], (0, -0.02, 0), X, Y, 0.0, 0.05, bevel=0.01, ink=0.8, near=True)
    box("Frame", (0, 0.02, -0.02), (0.34, 0.14, 0.12), top=(0.9, 1), bevel=0.012, ink=0.7, near=True)
    finish(root)
    hinge = Vector((0, 0.06, 0.03))
    jaw = begin("Nose_teethJaw", hinge, root)
    w.motion(jaw, "flap", axis=[1, 0, 0], angle=0.22, beat=34)
    gum(-0.150, -1)
    for a, wide in spots:
        tooth(a, wide * 0.94, -0.125, 1, 0.105)
    tongue = [(0.0, -0.10, 0.10, 0.02), (0.14, -0.075, 0.17, 0.035), (0.27, -0.065, 0.16, 0.035), (0.345, -0.085, 0.09, 0.022)]
    if f.detail:
        form("Candy.Tongue", *grid([[Vector((wx * cos(t), y, z + h * sin(t))) for t in around(10)] for y, z, wx, h in tongue]), crease=70, ink=0.5)
    finish(jaw)


def build():
    guard()
    peg()
    fish()
    teeth()
