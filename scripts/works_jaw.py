"""Staple Jaw: the heavy office stapler, and the five parts it came with.

HR has been informed. A brute on four rubber stamps. The whole upper half of the
stapler is a head that hangs on a steel pin in front of the driver, and it snaps
open in a boost. Whatever nose is bolted on sits between the jaws, as a snack.
Behind, two shoulders hunch over the rear wheels. Somebody's tie is in there.

The sockets are those of the Razor GT, see works_razor.py, except:
  topper   (0.655, -0.55, 0.925), on top of the left shoulder.
  nose     The head hangs over it: nothing may rise above local z 0.36.
The shoulders end at y -0.69, so a tail has all the room it has on other karts.
"""

from math import cos, pi, sin, tau

import inkform as f
import workforms as h
import works as w
from inkform import SIDES, begin, box, finish, form, grid, tube
from mathutils import Vector
from works_bench import X, Y, Z, around, cut, disc, frame, ring, rounded, turn, tyre
from works_razor import arm, loft

PAINTS = {
    "Body.Jaw": "7a4dff", "Trim.Jaw": "ffd02e", "Paper.Note": "ffe65c", "Paper.Blush": "ff9fc4",
    # Already in the palette of works_parts.py.
    "Candy.Red": "ff2a48", "Shell.White": "fffdf6", "Horn.Wood": "f0b872", "Horn.Copper": "ff7f3f",
}
B, T = "Body.Jaw", "Trim.Jaw"
PIN = Vector((0, 0.385, 0.645))

# Letters on a grid four high, one straight stroke after the other.
FONT = {
    "A": (2.6, "0004 0424 2420 0222"), "B": (2.6, "0004 0424 2422 0222 2220 0020"), "C": (2.4, "0004 0424 0020"),
    "D": (2.6, "0004 0414 1423 2321 2110 0010"), "E": (2.3, "0004 0424 0222 0020"), "G": (2.6, "0004 0424 0020 2022 2212"),
    "H": (2.6, "0004 2024 0222"), "I": (0.0, "0004"), "J": (2.4, "2420 2000 0001"), "K": (2.4, "0004 0224 0220"),
    "L": (2.2, "0004 0020"), "M": (3.0, "0004 0412 1224 2420"), "N": (2.6, "0004 0420 2024"),
    "O": (2.6, "0004 0424 2420 2000"), "P": (2.4, "0004 0424 2422 2202"), "R": (2.5, "0004 0424 2422 2202 1220"),
    "S": (2.4, "2404 0402 0222 2220 2000"), "T": (2.4, "0424 1410"), "U": (2.6, "0400 0020 2024"),
    "V": (2.4, "0410 1024"), "W": (3.2, "0400 0012 1220 2024"), "Y": (2.4, "0412 1224 1210"), "X": (2.4, "0024 0420"), "F": (2.2, "0004 0424 0222"), "3": (2.3, "0424 2420 2000 0222"), "%": (2.8, "0024 0403 2120"), "Z": (2.4, "0424 2400 0020"),
    " ": (0.6, ""), ".": (0.0, "0000"), "!": (0.0, "0402 0000"), "?": (2.2, "0424 2422 2212 1010"),
}


def strokes(text, gap=1.25):
    """Lines of a text in units of a quarter letter, the middle of it at 0, 0."""
    x, out = 0.0, []
    for ch in text:
        wide, code = FONT[ch]
        k = wide / 2
        for s in code.split():
            a, b, c, d = (int(q) for q in s)
            out.append((x + a * k, b - 2.0, x + c * k, d - 2.0))
        x += wide + gap
    mid = (x - gap) / 2
    return [(a - mid, b, c - mid, d) for a, b, c, d in out]


def write(mat, text, c, u, v, high, fat=0.2, lift=0.0, gap=1.25):
    """Flat ink on a flat thing, two triangles a stroke. u is right for the reader."""
    if not f.detail:
        return
    c, u, v = Vector(c), Vector(u).normalized(), Vector(v).normalized()
    n = u.cross(v).normalized()
    unit, t = high / 4, high * fat / 2
    verts, faces = [], []
    for a, b, p, q in strokes(text, gap):
        s, e = u * a * unit + v * b * unit, u * p * unit + v * q * unit
        way = (e - s).normalized() * t if (e - s).length > 1e-6 else u * t
        side = n.cross(way)
        i = len(verts)
        verts += [c + n * lift + q for q in (s - way - side, e + way - side, e + way + side, s - way + side)]
        faces.append((i, i + 1, i + 2, i + 3))
    form(mat, verts, faces, ink=0, normals=[[n] * 4 for _ in faces])


def note(mat, c, u, v, wide, high, *lines, curl=0.25, ink=0.5):
    """A sticky note whose lower edge comes away."""
    c, u, v = Vector(c), Vector(u).normalized(), Vector(v).normalized()
    n = u.cross(v).normalized()
    rows = []
    for t, off in ((0.5, 0.003), (-0.1, 0.004), (-0.34, 0.006 + curl * 0.07), (-0.5, 0.006 + curl * 0.22)):
        a, b = c - u * wide / 2 + v * high * t, c + u * wide / 2 + v * high * t
        rows.append([a + n * (off + 0.004), b + n * (off + 0.004), b + n * off, a + n * off])
    form(mat, *grid(rows), crease=40, ink=ink, near=True)
    size = min(high * 0.62 / max(1, len(lines)) * 0.72, 0.09)
    for i, line in enumerate(lines):
        longest = max(max(abs(q) for s in strokes(l) for q in (s[0], s[2])) for l in lines) * 2 + 0.8
        size = min(size, wide * 0.88 / longest * 4)
    for i, line in enumerate(lines):
        write("Bore", line, c + v * (high * 0.18 - (i - (len(lines) - 1) / 2) * size * 1.5), u, v, size, 0.17, 0.0105)


# ------------------------------------------------------------------- the head


def head(root):
    """The upper jaw. Everything here turns about the pin."""
    F = f.detail
    part = begin("JawHead", PIN, root)
    w.motion(part, "open", axis=[1, 0, 0], angle=0.40)

    def shell(y, half, z0, z1, r, waist=1.0):
        return y, [(-half, z0), (half, z0), (half * waist, z1), (-half * waist, z1)], [0.03, 0.03, r, r]

    if F:
        loft(B, [shell(0.345, 0.27, 0.625, 0.700, 0.03), shell(0.44, 0.345, 0.625, 0.865, 0.07, 0.92), shell(0.60, 0.415, 0.640, 0.985, 0.12, 0.90),
                 shell(1.02, 0.450, 0.662, 1.030, 0.14, 0.88), shell(1.13, 0.450, 0.672, 0.995, 0.13, 0.88), shell(1.33, 0.425, 0.700, 0.815, 0.05, 0.92), shell(1.352, 0.405, 0.705, 0.785, 0.03, 0.92)], k=4, crease=36, ink=1.0)
    else:
        loft(B, [shell(0.345, 0.27, 0.625, 0.70, 0.01), shell(0.60, 0.415, 0.64, 0.985, 0.08, 0.9), shell(1.06, 0.45, 0.665, 1.03, 0.10, 0.88), shell(1.35, 0.42, 0.70, 0.80, 0.02, 0.92)], k=1)
    # The gum: a steel lip below, all round.
    lip = [(-0.36, 0.42), (-0.465, 0.75), (-0.470, 1.18), (-0.435, 1.372), (0.435, 1.372), (0.470, 1.18), (0.465, 0.75), (0.36, 0.42)]
    slope = lambda p: Vector((p.x, p.y, p.z + (p.y - 0.42) * 0.078))
    cut("Steel", rounded(lip[::-1] if F else [lip[0], lip[2], lip[3], lip[4], lip[5], lip[7]][::-1], 0.05, 1), (0, 0, 0), X, Y, 0.606, 0.640, bend=slope, ink=0.7)
    # Staples for teeth, straight from the magazine.
    if F:
        for i in range(7):
            staple(Vector(((i - 3) * 0.118, 1.352, 0.695)), X, 0.088, 0.110 if i % 6 else 0.135)
        for s in SIDES:
            for i in range(3):
                y = 0.80 + i * 0.165
                staple(Vector((s * 0.450, y, 0.640 + (y - 0.42) * 0.078)), Y, 0.098, 0.082, 0)
    else:
        for x in (-0.33, -0.11, 0.11, 0.33):
            form("Steel", [(x - 0.07, 1.35, 0.70), (x + 0.07, 1.35, 0.70), (x, 1.35, 0.57), (x - 0.07, 1.32, 0.70), (x + 0.07, 1.32, 0.70), (x, 1.32, 0.57)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2)], ink=0.6)
    # A bad mood, made of two drawing pins and a safety stripe.
    face = Vector((0, 0.665, 0.747)).normalized()
    up = Vector((0, -0.747, 0.665)).normalized()
    at = lambda x, t, d=0.0: Vector((x, 1.232, 0.910)) + up * t + face * d
    for s in SIDES:
        c = at(s * 0.262, -0.012)
        turn("Shell.White", c, [(-0.03, 0.086), (0.022, 0.086)], face, 24, 6, ink=0.7 if F else 0)
        turn("Bore", c + X * -s * 0.018 - up * 0.008, [(0, 0.040), (0.0285, 0.040)], face, 14, 4, ink=0)
        brow = [(s * 0.120, -0.018), (s * 0.375, 0.088), (s * 0.385, 0.155), (s * 0.115, 0.060)]
        cut("Frame", brow if s > 0 else brow[::-1], at(0, 0), X, up, *((0.012, 0.060) if X.cross(up).dot(face) > 0 else (-0.060, -0.012)), bevel=0.010, ink=0.8)
        if F:
            turn("Paper", c + X * s * 0.030 + up * 0.030, [(0.02, 0.014), (0.0295, 0.014)], face, 8, ink=0)
    f.decal("Number", [at(0.140, -0.130), at(-0.140, -0.130), at(-0.140, 0.085), at(0.140, 0.085)], on=B, steps=(4, 4))
    # The push plate on top, worn by a thousand angry palms.
    pad = rounded([(-0.27, 0.62), (0.27, 0.62), (0.29, 0.98), (-0.29, 0.98)], 0.06, 2)
    top = lambda q: Vector((q.x, q.y, q.z + 0.985 + (q.y - 0.60) * 0.107))
    cut("Frame", pad, (0, 0, 0), X, Y, -0.02, 0.016, bend=top, ink=0.7)
    if F:
        for i in range(5):
            y = 0.675 + i * 0.064
            cut(T, [(-0.215, y), (0.215, y), (0.215, y + 0.030), (-0.215, y + 0.030)], (0, 0, 0), X, Y, 0.010, 0.023, bend=top, ink=0)
        badge()
        for s in SIDES:
            h.bolts("Steel", [(s * 0.375, 0.500, 0.700)], (s, -0.35, 0.1), 0.030, 0.022)
        # Two notes on the back of its head, where only the driver and the camera look.
        note("Paper.Note", (0.245, 0.535, 0.940), X, Vector((0, 0.78, 0.62)), 0.17, 0.16, "SMILE", curl=0.2)
        note("Paper.Blush", (-0.245, 0.535, 0.940), X, Vector((0, 0.78, 0.62)), 0.17, 0.16, "OR", "ELSE", curl=0.3)
    finish(part)


def staple(c, along, wide, long, ink=0.45):
    """One staple seen from the front: a back and two legs, sharp at the end."""
    along = Vector(along)
    out = along.cross(Z)
    t, k = 0.013, 0.012
    shape = [(-wide / 2, 0.02), (wide / 2, 0.02), (wide / 2, -long + 0.03), (wide / 2 - t, -long), (wide / 2 - 2 * t, -long + 0.03), (wide / 2 - 2 * t, -0.012),
             (-wide / 2 + 2 * t, -0.012), (-wide / 2 + 2 * t, -long + 0.03), (-wide / 2 + t, -long), (-wide / 2, -long + 0.03)]
    cut("Steel", shape[::-1], c, along, Z, -k, k, ink=ink)


def badge():
    """HELLO, it says. It does not say it nicely."""
    out = Vector((-0.994, 0, 0.105)).normalized()
    u, v = -Y, Vector((0.105, 0, 0.994)).normalized()
    c = Vector((-0.443, 0.865, 0.835))
    u = Vector((0, -1, 0.0))
    n = u.cross(v)
    d = (0.0, 0.016) if n.dot(out) > 0 else (-0.016, 0.0)
    cut("Shell.White", rounded([(-0.165, -0.100), (0.165, -0.100), (0.165, 0.100), (-0.165, 0.100)], 0.022, 2), c, u, v, *d, ink=0.6)
    cut("Candy.Red", rounded([(-0.165, 0.030), (0.165, 0.030), (0.165, 0.100), (-0.165, 0.100)], [0.001, 0.001, 0.022, 0.022], 2), c, u, v, d[0] * 1.2, d[1] * 1.2, ink=0)
    write("Shell.White", "HELLO", c + v * 0.065, u, v, 0.034, 0.19, 0.0205)
    write("Bore", "JAW", c - v * 0.034, u, v, 0.080, 0.20, 0.0175)


# ------------------------------------------------------------- what stays down


def jawbone():
    """The lower jaw: foot, magazine and the pin."""
    F = f.detail
    foot = f.mirror([(0.275, 1.00), (0.275, 0.42), (0.335, 0.30), (0.60, 0.27), (0.60, -0.36), (0.36, -0.44), (0.30, -0.60), (0.30, -1.10)] if F else [(0.275, 1.00), (0.60, 0.27), (0.60, -0.36), (0.30, -1.10)])
    cut("Tar", foot, (0, 0, 0), X, Y, 0.110, 0.150, ink=0.9)
    cut("Steel", foot, (0, 0, 0), X, Y, 0.150, 0.180, ink=0.5, near=True)
    loft(B, [(0.995, [(-0.215, 0.175), (0.215, 0.175), (0.195, 0.375), (-0.195, 0.375)], 0.04), (0.30, [(-0.265, 0.175), (0.265, 0.175), (0.255, 0.44), (-0.255, 0.44)], 0.04 if F else 0.001)], k=2, ink=0.8 if F else 0)
    # The magazine is full. It is always full.
    box("Frame", (0, 0.665, 0.455), (0.40, 0.62, 0.13), bevel=0, ink=0.6)
    for i in range(11 if F else 0):
        y = 0.385 + i * 0.056
        box("Steel", (0, y, 0.480), (0.425, 0.036, 0.150), bevel=0, ink=0)
    turn("Steel", (0, 0.95, 0.255), [(0, 0.079), (0.12, 0.079)], "Y", 16, 5, ink=0.6, far=False, near=True)
    turn("Horn", (0, 0.978, 0.255), [(0, 0.105), (0.03, 0.105)], "Y", 22, ink=0, near=True)
    # Cheeks that hold the pin, in safety yellow.
    for s in SIDES:
        cheek = [(0.255, 0.18), (0.500, 0.18), (0.480, 0.56), (0.445, 0.700), (0.325, 0.700), (0.285, 0.56)]
        cut(T, rounded(cheek, [0.01, 0.01, 0.05, 0.05, 0.05, 0.05], 2) if F else cheek, (s * 0.355 - 0.026, 0, 0), Y, Z, 0, 0.052, bevel=0.010, ink=0.9, near=True)
        turn("Steel", (s * 0.375, PIN.y, PIN.z), sorted([(0, 0.058), (s * 0.025, 0.058), (s * 0.038, 0.045)]), "X", 18, 5, ink=0.5, near=True)
        if F:
            turn("Horn", (s * 0.375, PIN.y, PIN.z), sorted([(s * 0.03, 0.028), (s * 0.055, 0.028)]), "X", 6, ink=0)
            turn("Steel", (s * 0.300, 0.609, 0.550), [(-0.014, 0.050), (0.018, 0.050)], (-s * 0.120, 0, 0.195), 14, ink=0)
            h.coil(T, (s * 0.300, 0.609, 0.550), (s * 0.430, 0.609, 0.355), 0.047, 0.0155, turns=3, per=6, m=3)
    turn("Steel", (0, PIN.y, PIN.z), [(-0.37, 0.040), (0.37, 0.040)], "X", 10, 4, ink=0, near=True)


def files():
    """Lever arch files for side pods. Every ant who ever crossed it has one."""
    F = f.detail
    for s in SIDES:
        x0, x1 = 0.335, 0.640
        # Paper between two covers, and a spine that looks out.
        box("Paper", (s * 0.470, -0.045, 0.330), (0.27, 0.54, 0.245), bevel=0, ink=0.6, near=True)
        for z in (0.198, 0.462):
            cover = [(s * 0.325, -0.345), (s * 0.625, -0.345), (s * 0.625, 0.262), (s * 0.325, 0.262)]
            cut(B, cover if s > 0 else cover[::-1], (0, 0, z - 0.012), X, Y, 0, 0.026, ink=0.8, near=z < 0.3)
        spine = rounded([(-0.345, 0.186), (0.262, 0.186), (0.262, 0.488), (-0.345, 0.488)], 0.03, 2)
        cut(B, spine if F else [(-0.345, 0.186), (0.262, 0.186), (0.262, 0.488), (-0.345, 0.488)], (s * 0.630 - 0.014, 0, 0), Y, Z, 0, 0.028, ink=0.9)
        if not F:
            continue
        # The label is for a sticker of your own, the hole is for a finger.
        f.decal("Side", [(s * 0.645, y, z) for y, z in ((-0.105 - s * 0.220, 0.235), (-0.105 + s * 0.220, 0.235), (-0.105 + s * 0.220, 0.440), (-0.105 - s * 0.220, 0.440))], on=B, fit=False)
        ring("Steel", (s * 0.644, 0.182, 0.336), [(-0.004, 0.050), (0.006, 0.050), (0.006, 0.034), (-0.004, 0.030)], "X", 20, ink=0.3)
        turn("Bore", (s * 0.644, 0.182, 0.336), [(-0.002, 0.032), (0.002, 0.032)], "X", 14, ink=0)
        for i in range(4):
            box(("Candy.Red", T, "Paper.Blush", "Horn.Copper")[i], (s * (0.42 + i * 0.045), 0.275, 0.27 + i * 0.05), (0.075, 0.035, 0.045), bevel=0, ink=0.4)
    if F:
        up = Vector((0, 1, 0))
        # Read from outside, by whoever is about to be overtaken.
        review()
        note("Paper.Blush", (-0.480, -0.02, 0.476), Vector((0.10, -1, 0)), Vector((1, 0.10, 0)), 0.30, 0.235, "KIND", "REGARDS", curl=0.35)


def review():
    """The performance review, off the top of the file and read from outside."""
    c, u, v = Vector((0.485, -0.025, 0.477)), Vector((0.05, 1, 0)).normalized(), Vector((-1, 0.05, 0)).normalized()
    n = u.cross(v)
    cut("Shell.White", [(-0.245, -0.150), (0.245, -0.150), (0.245, 0.130), (-0.245, 0.130)], c, u, v, *((0.0, 0.010) if n.z > 0 else (-0.010, 0.0)), ink=0.7)
    for i, wide in enumerate((0.20, 0.42, 0.36, 0.42, 0.30, 0.40)):
        y = 0.095 - i * 0.040
        verts = [c + u * x + v * q + n * 0.0112 for x, q in ((-0.215, y), (-0.215 + wide, y), (-0.215 + wide, y + 0.014), (-0.215, y + 0.014))]
        form("Lug", verts, [(0, 1, 2, 3)], ink=0, normals=[[n] * 4])
    # Stamped with feeling, and not straight.
    a = 0.16
    p, q = u * cos(a) + v * sin(a), v * cos(a) - u * sin(a)
    write("Candy.Red", "NEEDS", c - u * 0.005 + q * 0.030, p, q, 0.056, 0.24, 0.0125)
    write("Candy.Red", "IMPROVEMENT", c + u * 0.018 - q * 0.045, p, q, 0.041, 0.24, 0.0125, gap=1.0)
    # The clip that keeps it there, with its ears up.
    box(T, (0.590, 0.190, 0.488), (0.085, 0.13, 0.040), top=(0.45, 1), bevel=0.006, ink=0.5)


def tie(root):
    """Somebody leaned over the stapler. We found the tie."""
    pivot = Vector((0.455, 1.03, 0.665))
    part = begin("JawTie", pivot, root)
    w.motion(part, "sway", gain=0.35)
    line = [(0.440, 1.060, 0.655), (0.500, 1.000, 0.690), (0.520, 0.860, 0.765), (0.535, 0.700, 0.830), (0.560, 0.540, 0.835), (0.600, 0.370, 0.880), (0.640, 0.200, 0.935), (0.655, 0.105, 0.940)]
    wide = [0.040, 0.050, 0.062, 0.076, 0.092, 0.108, 0.120, 0.004]
    if not f.detail:
        line, wide = line[1::2], wide[1::2]
    up = Vector((0.45, 0, 0.9)).normalized()
    pts = [Vector(p) for p in line]
    rows, flat = [], []
    for i, p in enumerate(pts):
        way = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        v = (up - way * up.dot(way)).normalized()
        n = way.cross(v)
        flat.append((p, v, n, wide[i]))
        rows.append([p + v * wide[i] + n * 0.007, p - v * wide[i] + n * 0.007, p - v * wide[i] - n * 0.007, p + v * wide[i] - n * 0.007])
    form("Candy.Red", *grid(rows), crease=60, ink=0.8, far=False)
    if f.detail:
        # Diagonal stripes, the tie of a man with a parking space.
        for i in range(1, 6):
            (p, v, n, a), (q, v2, n2, b) = flat[i], flat[i + 1]
            for side in (-1, 1):
                k = 0.0092 * side
                e = lambda t, s: p.lerp(q, t) + v.lerp(v2, t) * (a + (b - a) * t) * s + n.lerp(n2, t) * k
                form("Shell.White", [e(0.05, 0.98), e(0.32, 0.98), e(0.80, -0.98), e(0.53, -0.98)], [(0, 1, 2, 3)], ink=0, normals=[[n * side] * 4])
    finish(part)


def chair():
    """An office chair, on its highest setting."""
    F = f.detail
    foot, tip = Vector((0, -0.425, 0.40)), Vector((0, -0.575, 1.02))
    up = (tip - foot).normalized()
    back = X.cross(up)
    back = back if back.y < 0 else -back
    size = (tip - foot).length
    side = up.cross(back)
    shell = rounded([(-0.21, 0.02), (0.21, 0.02), (0.255, 0.30), (0.215, size), (-0.215, size), (-0.255, 0.30)], [0.05, 0.05, 0.2, 0.09, 0.09, 0.2], 3)
    cut("Frame", shell, foot, side, up, -0.020, 0.022, bevel=0.008, ink=1.0)
    if F:
        cut(T, [(x * 0.90, size / 2 + (y - size / 2) * 0.92) for x, y in shell][::-1], foot, -side, up, 0.012, 0.055, bevel=0.014, ink=0.5)
    # A binder clip on its back, just in case.
    c = foot + up * (size - 0.02) + back * 0.01
    prism = [(-0.052, -0.055), (0.052, -0.055), (0.012, 0.045), (-0.012, 0.045)]
    cut(T, prism, c - side * 0.095, back, up, *((0, 0.19) if back.cross(up).dot(side) > 0 else (-0.19, 0)), bevel=0.006, ink=0.7, near=True)
    if F:
        tube("Steel", [c + side * x + up * y + back * (0.030 + d) for x, y, d in ((-0.045, 0.0, 0.0), (-0.060, 0.075, 0.018), (0.0, 0.115, 0.028), (0.060, 0.075, 0.018), (0.045, 0.0, 0.0))], 0.010, n=6, curve=2, ink=0.4)
    box("Frame", (0, -0.13, 0.285), (0.58, 0.62, 0.23), top=(0.92, 0.94), bevel=0, ink=0.7)
    for s in SIDES:
        # Arm rests.
        box("Frame", (s * 0.315, -0.16, 0.555), (0.075, 0.33, 0.036), bevel=0.012, ink=0.6, near=True)
        box("Steel", (s * 0.315, -0.20, 0.475), (0.030, 0.070, 0.13), bevel=0, ink=0.4, near=True)


def shoulders():
    """The hunch. Two heavy pads over the rear tyres, and what holds the tail."""
    F = f.detail
    hub = Vector((0, -0.777, 0.444))
    for s in SIDES:
        n = 7 if F else 3
        ways = [0.02 + i * (1.36 - 0.02) / n for i in range(n + 1)]
        rows = []
        for t in ways:
            d = Vector((0, cos(t), sin(t)))
            fat = 0.050 + 0.030 * sin(t * 1.9)
            r0, r1 = 0.492, 0.492 + fat
            if not F:
                rows.append([hub + X * s * x + d * r for x, r in ((0.482, r0), (0.482, r1 + 0.02), (0.868, r1), (0.868, r0 - 0.03))])
                continue
            x0, x1 = 0.482, 0.868
            rows.append([hub + X * s * x + d * r for x, r in ((x0, r0), (x0, r1 + 0.010), (x0 + 0.045, r1 + 0.028), (x1 - 0.07, r1 + 0.012), (x1, r1 - 0.038), (x1, r0 - 0.035), (x1 - 0.02, r0 - 0.035), (x1 - 0.03, r0))])
        form(B, *grid(rows), crease=32, ink=1.0)
        if F:
            if s < 0:
                d = Vector((0, cos(0.76), sin(0.76)))
                note("Paper.Note", hub + X * -0.690 + d * 0.590, X * -1, Vector((0, -sin(0.76), cos(0.76))), 0.27, 0.245, "PER MY", "LAST", "EMAIL", curl=0.12)
            # Hazard stripes along the outer edge.
            for i in range(5):
                t = 0.22 + i * 0.235
                if s < 0 and 1 <= i <= 3:
                    continue  # there is a note there
                d = lambda q: Vector((0, cos(q), sin(q)))
                rr = lambda q, k: 0.492 + 0.050 + 0.030 * sin(q * 1.9) + (0.019 if k else 0.0145)
                a, b = t, t + 0.10
                quad = [hub + X * s * x + d(q) * rr(q, k) for x, q, k in ((0.575, a, 1), (0.575, b, 1), (0.780, b + 0.10, 0), (0.780, a + 0.10, 0))]
                m = d(t + 0.1)
                form(T, [p + m * 0.013 for p in quad], [(0, 1, 2, 3)], ink=0, normals=[[m] * 4])
        # Struts from the body, under the pad.
        tube("Steel", [(s * 0.30, -0.44, 0.50), (s * 0.44, -0.42, 0.66), (s * 0.60, -0.46, 0.80)], 0.028, n=6, curve=2, ink=0.6, near=True)
        # Side walls: one heavy sweep up to the tail.
        def wall(y, z0, z1):
            q = [(0.268, z0), (0.370, z0), (0.362, z1), (0.272, z1)]
            return y, [(s * a, b) for a, b in (q if s > 0 else q[::-1])], 0.022
        loft(B, [wall(-0.470, 0.30, 0.66), wall(-0.60, 0.28, 0.80), wall(-0.86, 0.42, 0.862), wall(-1.085, 0.66, 0.862)] if F else [wall(-0.47, 0.30, 0.66), wall(-1.085, 0.60, 0.862)], k=1, bevel=0.010, ink=0.9)
        box(T, (s * 0.312, -0.98, 0.880), (0.110, 0.150, 0.066), top=(0.86, 0.9), bevel=0.010, ink=0.7, near=True)
        if F:
            h.bolts("Steel", [(s * 0.366, y, 0.875) for y in (-0.94, -1.02)], (s, 0, 0), 0.016, 0.012)
            # Lamps are two red drawing pins.
            c, way = Vector((s * 0.330, -1.110, 0.555)), Vector((0, -1, 0.06))
            turn("Steel", c, [(-0.10, 0.030), (0.0, 0.030), (0.01, 0.090), (0.030, 0.090)], way, 22, ink=0.7)
            turn("Stop.Kart", c, [(0.02, 0.078), (0.044, 0.074), (0.062, 0.045)], way, 22, ink=0)
            cut("Paper", [(-0.038, 0.018), (-0.016, 0.042), (-0.004, 0.034), (-0.026, 0.008)], c, X, Z, 0.058, 0.066, ink=0)
        else:
            turn("Stop.Kart", (s * 0.33, -1.11, 0.555), [(0, 0.09), (0.04, 0.09)], (0, -1, 0), low=6, ink=0.7)
    box("Frame", (0, -0.80, 0.470), (0.50, 0.44, 0.092), top=(0.96, 0.96), bevel=0, ink=0.7 if F else 0)
    box("Frame", (0, -0.86, 0.32), (0.44, 0.50, 0.24), bevel=0, ink=0)
    if F:
        turn("Tar", (0.655, -0.55, 0.895), [(0, 0.056), (0.034, 0.056)], "Z", 14, ink=0.5)


def drawer():
    """The rear face is a filing drawer. It is locked, for your protection."""
    F = f.detail
    y = -1.118
    face = [(-0.405, 0.185), (0.405, 0.185), (0.405, 0.455), (0.250, 0.520), (-0.250, 0.520), (-0.405, 0.455)]
    cut("Steel", face, (0, y, 0), X, Z, 0.0, 0.026, ink=0.9)
    if F:
        cut("Lug", rounded([(-0.230, 0.262), (0.230, 0.262), (0.230, 0.498), (-0.230, 0.498)], 0.03, 2), (0, y, 0), X, Z, 0.02, 0.032, ink=0.4)
        for s, text in ((-1, "HR"), (1, "RIP")):
            c = Vector((s * 0.320, y, 0.345))
            cut("Horn", [(-0.072, -0.052), (0.072, -0.052), (0.072, 0.052), (-0.072, 0.052)], c, X, Z, 0.02, 0.034, ink=0.4)
            cut("Paper", [(-0.058, -0.038), (0.058, -0.038), (0.058, 0.038), (-0.058, 0.038)], c, X, Z, 0.03, 0.037, ink=0)
            write("Bore", text, c, X, Z, 0.046, 0.2, 0.0385)
            h.bolts("Lug", [(s * 0.345, y - 0.024, 0.235)], (0, -1, 0), 0.018, 0.014)
    # The bumper is a ruler, and it measures how close you are.
    c = Vector((0, -1.225, 0.160))
    cut("Horn.Wood", [(-0.60, 0), (0.60, 0), (0.60, 0.088), (-0.60, 0.088)], c, X, Z, 0.0, 0.034, ink=0.8)
    if F:
        for i in range(19):
            x = -0.576 + i * 0.064
            tall = 0.046 if i % 6 == 0 else 0.032 if i % 3 == 0 else 0.020
            form("Bore", [c + X * (x + a) + Z * (0.088 - b) - Y * 0.0355 for a, b in ((-0.0045, 0), (0.0045, 0), (0.0045, tall), (-0.0045, tall))], [(0, 1, 2, 3)], ink=0, normals=[[-Y] * 4])
        for s in SIDES:
            box("Tar", (s * 0.30, -1.18, 0.20), (0.075, 0.12, 0.05), bevel=0, ink=0.5)


def chassis():
    h.thrifty()
    root = begin("Jaw")
    for piece in (jawbone, files, chair, shoulders, drawer):
        piece()
    finish(root)
    head(root)
    tie(root)
    if f.detail:
        for s, t in ((1, "L"), (-1, "R")):
            arm(root, "Front" + t, s * 0.205, 0.609, 0.265, 0.369, 0.488)
            arm(root, "Rear" + t, s * 0.255, -0.777, 0.345, 0.444, 0.430)
    h.sides_back()


# ------------------------------------------------------------- its own parts


def stamp():
    """Wheels: Denied. Rubber stamps. The tread is the answer, before you ask."""
    root = begin("Wheels_stamp")
    c = Vector((0, 0, 0))
    if not f.detail:
        tyre("Tar", [(-0.17, 0.31), (-0.15, 0.4), (0.15, 0.4), (0.172, 0.31)], ())
        turn("Horn.Wood", c, [(0.160, 0.29), (0.178, 0.29)], low=10, ink=0)
        turn("Rim.Kit", c, [(0.170, 0.15), (0.22, 0.12)], low=6, ink=0)
        turn("Frame", c, [(-0.165, 0.32), (-0.16, 0.32)], low=6, ink=0)
        return finish(root)
    line = [(-0.176, 0.325), (-0.166, 0.378), (0.166, 0.378), (0.176, 0.325)]
    tyre("Tar", [(-0.165, 0.27), *line, (0.170, 0.295)], line, n=42)
    turn("Frame", c, [(-0.150, 0.300), (-0.144, 0.300)], n=20, ink=0)
    # The word goes round twice. Each letter lies across the tyre and reads from behind.
    slots = 14
    word = "DENIED "
    for i in range(slots):
        ch = word[i % 7]
        if ch == " ":
            continue
        a = i * tau / slots
        for x0, y0, x1, y1 in strokes(ch):
            k = 0.026 if ch == "I" else 0.0
            wide = 0.150 if ch != "I" else 1.0
            p, q = Vector((x0 * 0.096, y0 * 0.0305)), Vector((x1 * 0.096, y1 * 0.0305))
            way = (q - p).normalized()
            side = Vector((-way.y, way.x)) * (0.0185 if abs(way.x) < 0.5 else 0.0135)
            way = way * 0.0135
            quad = [p - way - side, q + way - side, q + way + side, p - way + side]
            low, high = [], []
            for g in quad:
                t = a - g.y / 0.39 + pi
                d = Vector((0, cos(t), sin(t)))
                low.append(X * -g.x + d * 0.372)
                high.append(X * -g.x + d * 0.4015)
            form("Candy.Red", low + high, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], ink=0)
    # The rest is the stamp itself: brass ferrule, turned wood, a knob to lean on.
    ring("Rim.Kit", c, [(0.150, 0.306), (0.184, 0.306), (0.190, 0.292), (0.180, 0.272)], n=38, shut=False, ink=0)
    ring("Frame", c, [(0.184, 0.300), (0.03, 0.290), (0.03, 0.312), (0.184, 0.312)], n=28, ink=0)
    turn("Horn.Wood", c, [(0.04, 0.285), (0.120, 0.280), (0.135, 0.255), (0.110, 0.205), (0.120, 0.170)], n=30, crease=35, ink=0.5, far=False)
    ring("Horn", c, [(0.100, 0.186), (0.146, 0.186), (0.146, 0.150)], n=24, shut=False, ink=0)
    turn("Body.Kit", c, [(0.11, 0.120), (0.160, 0.152), (0.195, 0.150), (0.216, 0.128), (0.218, 0.116)], n=26, crease=50, ink=0.6, far=False)
    turn("Trim.Kit", c, [(0.21, 0.100), (0.222, 0.100)], n=22, ink=0)
    # A red cross on the knob. It reads the same from both sides.
    for a in (pi / 4, 3 * pi / 4):
        d, e = Y * cos(a) + Z * sin(a), -Y * sin(a) + Z * cos(a)
        form("Candy.Red", [X * 0.2235 + d * x + e * y for x, y in ((-0.074, -0.017), (0.074, -0.017), (0.074, 0.017), (-0.074, 0.017))], [(0, 1, 2, 3)], ink=0, normals=[[X] * 4])
    # Four slots in the wood, so that you see it turn.
    for a in around(4, 0.4):
        u, v = Y * cos(a) + Z * sin(a), -Y * sin(a) + Z * cos(a)
        cut("Bore", [(0.205, -0.016), (0.252, -0.024), (0.252, 0.024), (0.205, 0.016)], c, u, v, 0.11, 0.1385, ink=0)
    finish(root)


def fangs():
    """Nose: Exit Interview. A staple remover. It gets everything out of you."""
    root = begin("Nose_fangs")
    F = f.detail

    def blade(up, spots):
        """One steel jaw, up = 1 or -1: a bent plate, and fangs that curl past the others."""
        z0 = -0.030
        plate = [(0.02, 0.135), (0.13, 0.195), (0.25, 0.200), (0.335, 0.150)] if F else [(0.02, 0.14), (0.20, 0.20), (0.335, 0.15)]
        half = 0.56
        rows = [[Vector((x, y, z0 + up * (z + d))) for x, d in ((-half, 0.013), (half, 0.013), (half, -0.013), (-half, -0.013))] for y, z in plate]
        form("Steel", *grid(rows), crease=50, ink=0.9)
        for x, wide, long in spots:
            if not F:
                a, b = Vector((x - wide / 2, 0.36, z0 + up * 0.15)), Vector((x + wide / 2, 0.36, z0 + up * 0.15))
                form("Steel", [a, b, Vector((x, 0.38, z0 + up * (0.095 - long))), Vector((x, 0.32, z0 + up * 0.15))], [(0, 1, 2), (0, 2, 3), (1, 3, 2), (0, 3, 1)], ink=0.6)
                continue
            # Three rings that turn down and back, then the point.
            path = [(0.330, 0.152, 1.0, 0.016), (0.385, 0.095, 0.82, 0.022), (0.395, 0.095 - long * 0.45, 0.52, 0.020)]
            rows = [[Vector((x + a * wide / 2 * k, y + b * t, z0 + up * z)) for a, b in ((-1, -1), (1, -1), (1, 0.2), (0.35, 1), (-0.35, 1), (-1, 0.2))] for y, z, k, t in path]
            tip = Vector((x, 0.360, z0 + up * (0.095 - long)))
            rows.append([tip + (q - rows[-1][0]) * 0.02 for q in rows[-1]])
            form("Steel", *grid(rows), crease=35, ink=0.7 if F else 0)

    blade(1, ((-0.44, 0.17, 0.25), (-0.15, 0.15, 0.20), (0.15, 0.15, 0.20), (0.44, 0.17, 0.25)))
    # The dark behind the teeth, and what is still stuck there.
    box("Bore", (0, 0.155, -0.030), (1.08, 0.20, 0.25), bevel=0, ink=0)
    # The grips on either side, where thumb and finger go.
    for s in SIDES:
        grip = [(-0.04, -0.150), (0.10, -0.205), (0.24, -0.165), (0.285, -0.035), (0.24, 0.100), (0.10, 0.140), (-0.04, 0.085)]
        cut("Body.Kit", rounded(grip, 0.06, 2) if F else grip[::2], (s * 0.605 - 0.040, 0, 0), Y, Z, 0, 0.080, bevel=0.014, ink=0.9)
        if F:
            for y in (0.055, 0.105, 0.155, 0.205):
                cut("Trim.Kit", [(y - 0.012, -0.120), (y + 0.012, -0.120), (y + 0.012, 0.055), (y - 0.012, 0.055)], (s * 0.605, 0, 0), Y, Z, *((0.03, 0.0475) if s > 0 else (-0.0475, -0.03)), ink=0)
        turn("Horn", (s * 0.64, 0.020, -0.035), sorted([(0, 0.042), (s * 0.030, 0.042), (s * 0.042, 0.030)]), "X", 8, 5, ink=0.5, near=True)
        # Wings of sheet steel, folded, because it wanted to look important.
        fin = [(0.03, -0.17), (0.20, -0.13), (0.15, 0.02), (0.02, 0.03)]
        cut("Steel", [(0.635, -0.02), (0.900, -0.03), (0.900, 0.09), (0.635, 0.21)][:: s] if s > 0 else [(-0.635, 0.21), (-0.900, 0.09), (-0.900, -0.03), (-0.635, -0.02)], (0, 0, -0.165), X, Y, 0, 0.024, ink=0.7)
        cut("Body.Kit", [(-0.05, -0.20), (0.12, -0.20), (0.16, -0.10), (0.06, 0.06), (-0.05, 0.06)], (s * 0.905 - 0.013, 0, 0), Y, Z, 0, 0.026, ink=0.8, near=True)
    box("Frame", (0, 0.045, -0.035), (0.34, 0.12, 0.22), bevel=0, ink=0.6)
    finish(root)
    pivot = Vector((0, 0.02, -0.035))
    low = begin("Nose_fangsJaw", pivot, root)
    w.motion(low, "flap", axis=[1, 0, 0], angle=0.13, beat=19)
    blade(-1, ((-0.295, 0.13, 0.19), (0.0, 0.13, 0.19), (0.295, 0.13, 0.19)))
    finish(low)


def shredder():
    """Engine: Paper Trail. It runs on evidence."""
    root = begin("Engine_shredder")
    F = f.detail
    case = [(-0.24, 0.0), (0.24, 0.0), (0.24, 0.06), (-0.24, 0.06)]
    box("Frame", (0, -0.02, 0.055), (0.42, 0.33, 0.11), bevel=0, ink=0.7, near=True)
    # Head of the shredder, over a dark gap where the strips come out.
    loft("Body.Kit", [(0.170, [(-0.225, 0.20), (0.225, 0.20), (0.205, 0.350), (-0.205, 0.350)], 0.04), (-0.175, [(-0.230, 0.20), (0.230, 0.20), (0.205, 0.365), (-0.205, 0.365)], 0.04), (-0.215, [(-0.215, 0.215), (0.215, 0.215), (0.195, 0.335), (-0.195, 0.335)], 0.03)], k=2 if F else 1, crease=36, ink=0.9)
    box("Frame", (0, -0.02, 0.155), (0.40, 0.30, 0.11), bevel=0, ink=0.4)
    if F:
        # Two rollers full of blades.
        for y in (-0.150, -0.105):
            for i in range(11):
                turn("Steel", (-0.170 + i * 0.034, y, 0.160 + (y + 0.15) * 0.4), [(-0.008, 0.046), (0.008, 0.046)], "X", 8, ink=0)
        # Warning triangle, a red lamp and the button that nobody finds in time.
        face = Vector((0, -1, 0))
        c = Vector((-0.120, -0.217, 0.275))
        cut("Trim.Kit", [(-0.046, -0.036), (0.046, -0.036), (0.0, 0.044)], c, X, Z, 0.0, 0.010, ink=0.4)
        write("Bore", "!", c - Z * 0.004, X, Z, 0.036, 0.26, 0.012)
        turn("Candy.Red", (0.120, -0.205, 0.275), [(0, 0.042), (0.030, 0.042), (0.040, 0.030)], face, 16, ink=0.5)
        turn("Lamp.Kart", (0.035, -0.212, 0.300), [(0, 0.012), (0.010, 0.012)], face, 8, ink=0)
        turn("Bore", (0.035, -0.212, 0.255), [(0, 0.012), (0.008, 0.012)], face, 8, ink=0)
    # The slot, and the contract that is on its way down.
    cut("Bore", [(-0.165, -0.035), (0.165, -0.035), (0.165, 0.0), (-0.165, 0.0)], (0, 0, 0.352), X, Y, 0, 0.010, ink=0, near=True)
    page = [Vector((x, -0.018 - 0.020 * k * k, 0.335 + 0.075 * k)) for k in range(4 if F else 2) for x in (-0.135, 0.135)]
    rows = [[page[2 * i] - Y * 0.005, page[2 * i + 1] - Y * 0.005, page[2 * i + 1] + Y * 0.005, page[2 * i] + Y * 0.005] for i in range(len(page) // 2)]
    form("Shell.White", *grid(rows), crease=50, ink=0.7)
    if F:
        write("Lug", "TRUTH", (0, -0.045, 0.435), X, Vector((0, -0.28, 0.96)), 0.052, 0.2, 0.012)
        h.cable("Tar", [(0.20, 0.12, 0.05), (0.265, 0.16, 0.12), (0.255, 0.14, 0.28), (0.19, 0.10, 0.33)], 0.014, n=6, curve=2)
    finish(root)
    pivot = Vector((0, -0.17, 0.150))
    strips = begin("Engine_shredderStrips", pivot, root)
    w.motion(strips, "flap", axis=[1, 0, 0], angle=0.30, beat=21)
    count = 9 if F else 3
    for i in range(count):
        x = -0.165 + i * 0.330 / (count - 1)
        long = 0.80 + 0.28 * sin(i * 2.7)
        a = 0.013 if F else 0.045
        pts = [(-0.17, 0.150), (-0.225, 0.125), (-0.262, 0.045), (-0.258 - 0.03 * sin(i * 1.9), 0.045 - 0.13 * long)]
        rows = [[Vector((x + e, y + d, z)) for e, d in ((-a, -0.004), (a, -0.004), (a, 0.004), (-a, 0.004))] for y, z in pts]
        form(("Shell.White", "Paper.Note", "Shell.White", "Paper.Blush")[i % 4] if F else "Shell.White", *grid(rows), crease=60, ink=0.45 if F else 0)
    finish(strips)


def punch():
    """Exhaust: Team Building. A hole punch. In a boost it is suddenly a party."""
    root = begin("Exhaust_punch")
    F = f.detail
    box("Steel", (0, -0.03, -0.055), (0.42, 0.26, 0.030), bevel=0.006, ink=0.7)
    # The lever, bent like a bridge over two barrels.
    lever = [(0.075, 0.030), (0.075, 0.075), (-0.06, 0.120), (-0.215, 0.105), (-0.235, 0.075), (-0.205, 0.070), (-0.06, 0.082), (0.04, 0.045)]
    cut("Body.Kit", rounded(lever, 0.015, 1) if F else [lever[0], lever[1], lever[2], lever[3], lever[5]], (-0.190, 0, 0), Y, Z, 0, 0.380, bevel=0.008, ink=0.9)
    if F:
        for x in (-0.13, 0.0, 0.13):
            cut("Trim.Kit", [(x - 0.030, -0.185), (x + 0.030, -0.185), (x + 0.030, -0.080), (x - 0.030, -0.080)], (0, 0, 0.1175), X, Y, -0.01, 0.006, bend=lambda p: Vector((p.x, p.y, p.z + (p.y + 0.08) * 0.085)), ink=0)
    ends = []
    for s in SIDES:
        o, d = Vector((s * 0.115, 0.04, -0.005)), Vector((s * 0.06, -1, 0.02)).normalized()
        ends.append((s, o + d * 0.325, d))
        turn("Steel", o, [(0.0, 0.056), (0.26, 0.056)], d, 20, 5, ink=0.7, near=True)
        turn("Rim.Kit", o, [(0.235, 0.066), (0.250, 0.080), (0.330, 0.092), (0.338, 0.080)][:: 1 if F else 3], d, 22, 6, ink=0.7 if F else 0)
        turn("Bore", o, [(0.330, 0.074), (0.3415, 0.074)], d, 18, 6, ink=0)
        turn("Lamp.Kart", o, [(0.335, 0.030), (0.345, 0.030)], d, 10, ink=0, near=True)
    box("Frame", (0, 0.05, -0.01), (0.40, 0.08, 0.13), bevel=0, ink=0.6, near=True)
    finish(root)
    # What a hole punch collects all its life.
    colours = ("Paper.Note", "Candy.Red", "Shell.White", "Rim.Kit", "Paper.Blush", "Lamp.Kart")
    for s, tip, d in ends:
        cloud = begin("Exhaust_punch" + "LR"[s < 0], tip, root)
        w.motion(cloud, "puff", axis=[1, 1, 1], rest=-0.70)
        a, u, v = frame(d)
        for i in range(12 if F else 2):
            t = i * 2.4
            long = 0.12 + 0.036 * i
            r = 0.035 + 0.014 * i
            p = tip + a * long + (u * cos(t) + v * sin(t)) * r
            tilt = (a * -0.9 + u * sin(i * 1.7) * 0.9 + v * cos(i * 2.9) * 0.9).normalized()
            turn(colours[i % 6], p, [(-0.004, 0.030), (0.004, 0.030)], tilt, 7, 5, crease=55, ink=0.5 if F else 0)
        finish(cloud)


def binder():
    """Tail: Attachment Issues. One enormous binder clip. It will not let go."""
    from works_tails import handles

    root = begin("Tail_binder")
    F = f.detail
    handles((0.30, 0.02, 0.03))
    # A folded steel sheet: broad back at the rear, both lips meeting in front.
    skin = [(-0.250, -0.020), (-0.262, 0.020), (-0.262, 0.150), (-0.240, 0.185), (0.150, 0.122), (0.150, 0.102), (-0.205, 0.140), (-0.205, 0.022), (0.150, 0.068), (0.150, 0.048), (-0.215, -0.024)]
    simple = [(-0.255, -0.02), (-0.255, 0.18), (0.15, 0.12), (0.15, 0.05)]
    cut("Body.Kit", skin if F else simple, (-0.62, 0, 0), Y, Z, 0, 1.24, bevel=0.007, ink=1.0)
    # What it was holding: a stack of paper with coloured tabs, out on either side.
    cut("Shell.White", [(-0.80, -0.16), (0.80, -0.16), (0.82, 0.20), (-0.78, 0.22)], (0, 0, 0), X, Y, 0.064, 0.106, ink=0.8)
    if F:
        cut("Paper", [(-0.86, -0.10), (0.74, -0.12), (0.76, 0.17), (-0.84, 0.19)], (0, 0, 0), X, Y, 0.076, 0.092, ink=0.5)
        for i, mat in enumerate(("Candy.Red", "Paper.Note", "Lamp.Kart", "Paper.Blush")):
            x = 0.80 if i % 2 else -0.82
            y = -0.07 + (i // 2) * 0.13
            box(mat, (x, y, 0.085 + 0.01 * (i % 3 - 1)), (0.13, 0.075, 0.012), bevel=0, ink=0.4)
        # The back is the face that everybody sees: a warning, politely.
        cut("Trim.Kit", rounded([(-0.50, 0.026), (0.50, 0.026), (0.50, 0.140), (-0.50, 0.140)], 0.03, 2), (0, -0.262, 0), X, Z, 0, 0.007, ink=0.35)
        write("Bore", "AS DISCUSSED", (0, -0.262, 0.083), X, Z, 0.072, 0.2, 0.0085)
    else:
        for mat, half, z0, z1, d in (("Trim.Kit", 0.50, 0.026, 0.140, 0.010), ("Bore", 0.38, 0.062, 0.104, 0.018)):
            cut(mat, [(-half, z0), (half, z0), (half, z1), (-half, z1)], (0, -0.255, 0), X, Z, 0, d, ink=0)
    # Two wire handles, folded up like ears.
    for s in SIDES:
        x = s * 0.33
        loop = [(-0.115, -0.225, 0.170), (-0.150, -0.230, 0.250), (-0.165, -0.215, 0.360), (-0.090, -0.195, 0.465), (0.0, -0.190, 0.490), (0.090, -0.195, 0.465), (0.165, -0.215, 0.360), (0.150, -0.230, 0.250), (0.115, -0.225, 0.170)]
        tube("Steel", [(x + a, y, z) for a, y, z in (loop if F else [loop[i] for i in (0, 2, 3, 5, 6, 8)])], 0.026, n=8, low=4, curve=2, ink=0.9, far=False)
        for a in (-0.115, 0.115):
            turn("Body.Kit", (x + a, -0.232, 0.176), [(-0.032, 0.040), (0.032, 0.040)], "X", 12, ink=0.6, near=True)
    finish(root)


def build():
    chassis()
    stamp()
    fangs()
    shredder()
    punch()
    binder()
