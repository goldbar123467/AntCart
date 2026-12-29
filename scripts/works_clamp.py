"""Wheel Clamp and the parts it was built with. Owner of this file: the body shop.

A parking clamp that got away, with a good part of the car still in it. One giant
claw grips the kart round its rear tyre on the +X side, the right one as seen from
behind. Nothing balances it on purpose: this is the only lopsided kart there is.
Wheels, sockets and driving are as even as everywhere else.

The free side has the door that came along, and with it the decal. The sockets are
those of the Staple Jaw, but the topper stands on the free side, at (-0.42, -0.60).
The claw is drawn round the hub of the rear wheel: an angle from the front over the
top to the back, x across it, r away from the hub. It stays 7 cm off any tyre, for
the springs. The disc over the hub needs x > 0.92, so that every wheel fits under it.
"""

from math import cos, pi, sin, tau

import inkform as f
import workforms as h
import works as w
from inkform import SIDES, begin, box, finish, form, grid, tube
from mathutils import Vector
from works_bench import X, Y, Z, around, cut, lug, puffy, ring, rounded, turn, tyre, wavy
from works_jaw import note, write
from works_razor import arm, loft

PAINTS = {
    "Body.Clamp": "ffc814", "Trim.Clamp": "f4f1ff", "Rim.Clamp": "ff2a48",
    # Already in the palette of works_parts.py.
    "Candy.Red": "ff2a48", "Candy.Blue": "2f7bff", "Shell.White": "fffdf6", "Gold.Coin": "ffc22e",
    "Lamp.Flame": "ffc02e", "Horn.Wood": "f0b872", "Lens.Clear": "d5f1ff",
}
B, T, BLACK = "Body.Clamp", "Trim.Clamp", "Bore"
HUB = Vector((0, -0.777, 0.434))


def flat(mat, points, n, ink=0):
    """A print of any outline that faces n. Costs only its own triangles."""
    n = Vector(n).normalized()
    form(mat, [Vector(p) for p in points], [tuple(range(len(points)))], ink=ink, normals=[[n] * len(points)])


# ------------------------------------------------------------------- the claw

# Angle, inner x, outer x, inner r, outer r. The root sits on the flank, the hump
# beside the driver's shoulder, and the point comes round behind the tyre.
CLAW = [
    (-0.34, 0.40, 0.80, 0.51, 0.78), (0.05, 0.45, 0.84, 0.505, 0.83), (0.45, 0.50, 0.875, 0.50, 0.89), (0.85, 0.52, 0.890, 0.50, 0.935),
    (1.20, 0.53, 0.895, 0.50, 0.815), (1.52, 0.54, 0.895, 0.50, 0.615), (1.95, 0.53, 0.900, 0.50, 0.615), (2.40, 0.52, 0.905, 0.50, 0.700),
    (2.80, 0.53, 0.900, 0.50, 0.755), (3.14, 0.575, 0.860, 0.50, 0.755), (3.44, 0.655, 0.795, 0.505, 0.690), (3.74, 0.722, 0.738, 0.545, 0.565),
]


def claw_at(u):
    """The measures at station u, on one smooth line through CLAW."""
    last = len(CLAW) - 1
    i = min(int(max(u, 0)), last - 1)
    t = u - i
    a, b, c, d = (CLAW[min(max(i + j, 0), last)] for j in (-1, 0, 1, 2))
    return [0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t**2 + (3 * q - p - 3 * r + s) * t**3) for p, q, r, s in zip(a, b, c, d)]


def claw_point(x, r, t, lift=0.0):
    return HUB + X * x + Vector((0, cos(t), sin(t))) * (r + lift)


def claw():
    F = f.detail
    rows = []
    n = (len(CLAW) - 1) * 2 if F else 6
    for i in range(n + 1):
        t, x0, x1, r0, r1 = claw_at(i * (len(CLAW) - 1) / n)
        k = min(1.4, (r1 - r0) / 0.2)
        sec = [(x0, r0), (x0, r1 - 0.030 * k), (x0 + 0.035, r1), (x1 - 0.050, r1), (x1, r1 - 0.045 * k), (x1, r0)] if F else [(x0, r0), (x0, r1), (x1, r1), (x1, r0)]
        rows.append([claw_point(x, r, t) for x, r in sec])
    form(B, *grid(rows), crease=36, ink=1.0)
    if not F:
        # The distant claw keeps a few stripes, or it would only be a mudguard.
        for p, q in list(zip(rows, rows[1:]))[1:]:
            d = p[1] + q[1] - HUB * 2
            d = Vector((0, d.y, d.z)).normalized()
            for i, j, way in ((1, 2, d), (2, 3, X)):
                quad = [p[i].lerp(q[i], 0.25), p[i].lerp(q[i], 0.62), p[j].lerp(q[j], 0.62), p[j].lerp(q[j], 0.25)]
                flat(BLACK, [v + way * 0.012 for v in quad], way)
    # Warning stripes. They run across the back of the claw and down its outer face.
    fat = 0.40
    for i in range(13 if F else 0):
        u = 1.15 + i * 0.78
        if 6.6 < u < 8.3 or u > 9.4:
            continue  # the plate
        edge = []
        for j, slide in enumerate((0.0, 0.42, 0.47, 0.75)):
            pair = []
            for e in (0, fat):
                t, x0, x1, r0, r1 = claw_at(min(u + slide + e, len(CLAW) - 1.02))
                k = min(1.4, (r1 - r0) / 0.2)
                x, r, lx, lr = ((x0 + 0.030, r1, 0, 0.005), (x1 - 0.050, r1, 0.001, 0.005), (x1, r1 - 0.045 * k, 0.005, 0.002), (x1, r0 + 0.012, 0.005, 0))[j]
                pair.append((claw_point(x + lx, r, t, lr), Vector((0, cos(t), sin(t)))))
            edge.append(pair)
        verts, faces, normals = [], [], []
        for j in range(3):
            q = len(verts)
            (a, m), (b, o) = edge[j]
            (d, _), (c, _) = edge[j + 1]
            verts += [a, b, c, d]
            faces.append((q, q + 1, q + 2, q + 3))
            normals.append([[m, o, o, m], [(X + m).normalized(), (X + o).normalized()] * 2, [X] * 4][j])
        form(BLACK, verts, faces, ink=0, normals=normals)
    if F:
        # The plate. We have read it.
        t, x0, x1, r0, r1 = claw_at(7.7)
        d, v = Vector((0, cos(t), sin(t))), Vector((0, sin(t), -cos(t)))
        a, b = (claw_point(0, claw_at(q)[4], claw_at(q)[0]) for q in (7.2, 8.2))
        v = (a - b).normalized()
        d = X.cross(v)
        c = (a + b) / 2 + X * (x0 + x1) / 2 + d * 0.012
        plate = [(-0.150, -0.125), (0.150, -0.125), (0.150, 0.125), (-0.150, 0.125)]
        cut("Candy.Red", rounded(plate, 0.03, 2), c, X, v, -0.02, 0.010, ink=0.8)
        cut("Shell.White", rounded([(x * 0.90, y * 0.88) for x, y in plate], 0.022, 2), c, X, v, 0.0, 0.013, ink=0)
        write("Bore", "DO NOT", c + v * 0.050, X, v, 0.056, 0.23, 0.0145)
        write("Bore", "MOVE", c - v * 0.050, X, v, 0.066, 0.23, 0.0145)
    # The other half of the pincers, in front.
    thumb = [(-0.03, 0.180), (0.195, 0.180), (0.200, 0.560), (0.245, 0.720), (0.440, 0.985), (0.235, 1.000), (0.090, 0.870), (0.025, 0.640)]
    cut(B, rounded(thumb, [0.02, 0.04, 0.10, 0.10, 0.012, 0.10, 0.10, 0.10], 3) if F else thumb[:1] + thumb[1:2] + thumb[3:6], (0.545, 0, 0), Y, Z, 0, 0.235, bevel=0.022, ink=1.0)
    for a, b in ((0.50, 0.565), (0.64, 0.705), (0.78, 0.845)) if F else ():
        # Across the front edge and the outer face of it.
        m = 0.018
        flat(BLACK, [(0.785, y, z) for y, z in ((0.045 + (a - 0.6) * 0.45, a - m), (0.225 + (a - 0.6) * 0.75, a + 0.045), (0.225 + (b - 0.6) * 0.75, b + 0.045), (0.045 + (b - 0.6) * 0.45, b - m))], X)


def padlock():
    """The largest one they had. The key went in, and only half of it came back."""
    F = f.detail
    c = Vector((0.875, 0.010, 0.300))
    body = [(-0.150, -0.125), (0.150, -0.125), (0.150, 0.110), (-0.150, 0.110)]
    cut("Horn", rounded(body, [0.05, 0.05, 0.03, 0.03], 3) if F else body, c - X * 0.055, Y, Z, 0, 0.125, bevel=0.016, ink=1.0)
    arch = [c + Y * 0.092 * cos(t) + Z * (0.180 + 0.092 * sin(t)) for t in (pi * i / 4 for i in range(5))]
    tube("Steel", [c + Y * 0.092 + Z * 0.09, *arch, c - Y * 0.092 + Z * 0.09] if F else [arch[0] - Z * 0.09, arch[2], arch[-1] - Z * 0.09], 0.030, n=9, low=3, curve=2, ink=0.9 if F else 0)
    # Hinge pin of the pincers, behind the shackle.
    turn("Steel", (0.790, 0.010, 0.480), [(0, 0.062), (0.030, 0.062), (0.040, 0.050)], "X", 20, 5, ink=0.6, near=True)
    if not F:
        return
    face = c + X * 0.070
    cut("Gold.Coin", rounded([(-0.115, -0.092), (0.115, -0.092), (0.115, 0.078), (-0.115, 0.078)], 0.03, 2), face, Y, Z, 0, 0.006, ink=0.3)
    h.bolts("Steel", [face + Y * y + Z * z for y in (-0.120, 0.120) for z in (0.090,)], X, 0.014, 0.012)
    turn("Steel", face - Z * 0.010, [(0, 0.055), (0.014, 0.055)], "X", 20, ink=0.5)
    turn(BLACK, face - Z * 0.010, [(0.01, 0.030), (0.0155, 0.030)], "X", 14, ink=0)
    # The stump, with a jagged edge.
    stump = [(-0.016, 0.0), (0.016, 0.0), (0.016, 0.055), (0.006, 0.040), (-0.002, 0.064), (-0.010, 0.046), (-0.016, 0.052)]
    cut("Trim.Clamp", stump, face - Z * 0.010, Z, X, -0.005, 0.005, ink=0.5)


def wheel_plate():
    """What a clamp is for: nobody can get at the nuts. It turns quite happily below."""
    F = f.detail
    x = 0.925
    a, b = Vector((x, -0.290, 0.720)), Vector((x, HUB.y, HUB.z))
    way = (b - a).normalized()
    across = X.cross(way)
    bar = [a + across * 0.085, a - across * 0.085, b - across * 0.062, b + across * 0.062]
    cut(B, [(p.y, p.z) for p in bar], (x, 0, 0), Y, Z, 0, 0.032, bevel=0.007, ink=0.8)
    box("Frame", (0.880, -0.300, 0.710), (0.10, 0.13, 0.13), rot=(0.65, 0, 0), bevel=0, ink=0.6, near=True)
    turn(B, b, [(0, 0.165), (0.030, 0.165), (0.044, 0.148)] if F else [(0, 0.165), (0.04, 0.165)], "X", 32, 7, ink=0.9)
    if F:
        turn(BLACK, b, [(0.04, 0.132), (0.0465, 0.132)], "X", 28, ink=0)
        turn("Shell.White", b, [(0.04, 0.108), (0.0485, 0.108)], "X", 26, ink=0)
        write("Candy.Red", "NO", b, Y, Z, 0.088, 0.26, 0.050)
        for q in (0.30, 0.68):
            m = a.lerp(b, q * 0.85) + X * 0.0335
            flat(BLACK, [m + way * p + across * s for p, s in ((-0.055, -0.070), (0.005, -0.070), (0.055, 0.070), (-0.005, 0.070))], X)


def chain(root):
    """It was holding on to something. It still drags the end of it about."""
    F = f.detail
    pivot = Vector((0.470, -1.190, 0.300))
    part = begin("ClampChain", pivot, root)
    w.motion(part, "sway", gain=0.30)
    if not F:
        tube("Steel", [pivot, pivot + Vector((0.0, -0.13, -0.17)), pivot + Vector((0.02, -0.46, -0.235))], 0.03, low=3, ink=0)
        return finish(part)
    way = [Vector((0, 0, 0)), Vector((0.005, -0.035, -0.080)), Vector((0.010, -0.090, -0.155)), Vector((0.015, -0.170, -0.205)), Vector((0.010, -0.262, -0.225)), Vector((-0.010, -0.355, -0.232)), Vector((-0.035, -0.445, -0.236))]
    for i, (a, b) in enumerate(zip(way, way[1:])):
        d = (b - a).normalized()
        m = pivot + (a + b) / 2
        side = X if i % 2 else d.cross(X).normalized()
        half, r = (b - a).length / 2 + 0.006, 0.031
        loop = [m + d * half * 0.62 * p + side * r * q for p, q in ((1, 1), (1.65, 0), (1, -1), (-1, -1), (-1.65, 0), (-1, 1), (1, 1))]
        tube("Steel", loop, 0.0125, n=5, curve=1, ink=0.6)
    # A bit of the kerb came with it.
    e = pivot + way[-1] + Vector((-0.02, -0.055, 0.012))
    box("Lug", e, (0.120, 0.100, 0.070), top=(0.72, 0.8), rot=(0.1, 0.12, 0.5), bevel=0.012, ink=0.8)
    finish(part)


# ----------------------------------------------------------- what is left of a car


def bonnet():
    F = f.detail
    def skin(y, half, z0, z1, r):
        return y, [(-half, z0), (half, z0), (half * 0.86, z1), (-half * 0.86, z1)], [0.02, 0.02, r, r]
    loft(B, [skin(1.000, 0.185, 0.335, 0.420, 0.03), skin(0.955, 0.215, 0.310, 0.475, 0.05), skin(0.700, 0.255, 0.310, 0.560, 0.06), skin(0.400, 0.290, 0.310, 0.620, 0.06)] if F
         else [skin(1.000, 0.185, 0.32, 0.43, 0.001), skin(0.400, 0.29, 0.31, 0.62, 0.001)], k=3, bevel=0, ink=1.0)
    f.decal("Number", [(0.205, 0.900, 0.495), (-0.205, 0.900, 0.495), (-0.205, 0.520, 0.600), (0.205, 0.520, 0.600)], on=B, steps=(6, 4))
    cut("Frame", f.mirror([(0.185, 1.00), (0.250, 0.40)]), (0, 0, 0), X, Y, 0.175, 0.320, ink=0.7)
    turn("Steel", (0, 0.88, 0.255), [(0, 0.079), (0.19, 0.079)], "Y", 16, 5, ink=0.6, far=False, near=True)
    turn("Horn", (0, 0.985, 0.255), [(0, 0.105), (0.025, 0.105)], "Y", 22, ink=0, near=True)
    for s in SIDES if F else ():
        turn("Steel", (s * 0.300, 0.609, 0.550), [(-0.014, 0.050), (0.018, 0.050)], (-s * 0.120, 0, 0.195), 14, ink=0)
        h.coil("Candy.Red", (s * 0.300, 0.609, 0.550), (s * 0.430, 0.609, 0.350), 0.047, 0.0155, turns=3, per=6, m=3)
        # One lamp works. The other one has been seen to.
        c = Vector((s * 0.290, 0.955, 0.420))
        turn("Frame", c, [(-0.09, 0.045), (0.0, 0.070), (0.020, 0.070)], "Y", 18, ink=0.7)
        turn("Lamp.Kart" if s > 0 else "Lug", c, [(0.01, 0.058), (0.030, 0.052)], "Y", 16, ink=0)
        if s < 0:
            for q in (0.8, -0.8):
                u, v = X * cos(q) + Z * sin(q), -X * sin(q) + Z * cos(q)
                cut("Shell.White", [(-0.068, -0.014), (0.068, -0.014), (0.068, 0.014), (-0.068, 0.014)], c, u, v, *((-0.040, -0.030)), ink=0.4)


def pane(x, t, d=0.0):
    """On the windscreen: t runs up it, d stands out towards the front."""
    n = Vector((0, 0.982, 0.188))
    return Vector((x, 0.455 - 0.075 * t, 0.600 + 0.390 * t)) + n * d


def windscreen(root):
    """A corner of it. The wiper is still very loyal to its tickets."""
    F = f.detail
    n = Vector((0, 0.982, 0.188))
    edge = [(0.330, 0.0), (0.315, 0.93), (0.270, 1.0), (0.120, 0.96), (0.045, 0.70), (-0.055, 0.80), (-0.120, 0.52), (-0.235, 0.56), (-0.300, 0.30), (-0.335, 0.33), (-0.330, 0.0)]
    f.slab("Lens.Clear", [pane(x, t) for x, t in (edge if F else [edge[0], edge[2], edge[4], edge[-1]])], n, 0.009, ink=0.7)
    tube("Frame", [pane(-0.355, 0.33), pane(-0.350, 0.0), pane(0.350, 0.0), pane(0.335, 0.96), pane(0.270, 1.03), pane(0.115, 0.99)] if F else [pane(0.35, 0), pane(0.33, 1.0)], 0.022, n=6, low=3, curve=1, ink=0.8 if F else 0)
    if not F:
        return
    for a, b, c in (((0.045, 0.70), (0.120, 0.40), (0.100, 0.18)), ((0.120, 0.40), (0.225, 0.30), (0.300, 0.42)), ((-0.120, 0.52), (-0.070, 0.30), (-0.120, 0.12))):
        for d in (0.011, -0.011):
            for p, q in ((a, b), (b, c)):
                k = Vector((q[1] - p[1], (p[0] - q[0]) * 2.5)).normalized() * 0.006
                flat("Shell.White", [pane(p[0] + k.x, p[1], d), pane(p[0] - k.x, p[1] - 0.012, d), pane(q[0] - k.x * 0.4, q[1] - 0.006, d), pane(q[0] + k.x * 0.4, q[1], d)], n * d)
    # The wiper, and the wad.
    tube("Tar", [pane(-0.150, -0.03, 0.03), pane(-0.050, 0.28, 0.062), pane(0.135, 0.66, 0.062)], 0.013, n=5, curve=1, ink=0.6)
    turn("Steel", pane(-0.150, -0.02, 0.0), [(0, 0.030), (0.045, 0.026)], n, 10, ink=0.5)


def tickets(root):
    pivot = pane(0.030, 0.40, 0.030)
    part = begin("ClampTickets", pivot, root)
    n = Vector((0, 0.982, 0.188))
    up = Vector((0, -0.188, 0.982))
    w.motion(part, "flap", axis=[1, 0, 0], angle=0.22, beat=17)
    for i, (lean, mat) in enumerate(((0.42, "Shell.White"), (0.10, "Paper"), (-0.26, "Shell.White"))):
        u = (-X * cos(lean) + up * sin(lean)).normalized()
        v = n.cross(u)
        o = pivot + n * (0.004 + i * 0.009)
        rows = []
        for t, off in ((0.040, 0), (-0.09, 0.004), (-0.200, 0.022 + 0.012 * i)):
            a, b = o - u * 0.070 + v * t + n * off, o + u * 0.070 + v * t + n * off
            rows.append([a + n * 0.004, b + n * 0.004, b, a])
        form(mat, *grid(rows), crease=40, ink=0.5)
        if i == 2:
            c = o + v * -0.025 + n * 0.0055
            flat("Candy.Red", [c + u * a + v * b for a, b in ((-0.058, -0.022), (0.058, -0.022), (0.058, 0.030), (-0.058, 0.030))], n)
            write("Shell.White", "PAY", c + v * 0.004, u, v, 0.034, 0.24, 0.0015)
            for q in (-0.045, -0.062):
                flat(BLACK, [c + n * 0.002 + u * a + v * (q + b) for a, b in ((-0.05, 0), (0.05, 0), (0.05, 0.007), (-0.05, 0.007))], n)
    finish(part)


def door():
    """The free side: a car door, with the handle, the dent and room for a sticker."""
    F = f.detail
    def slice_(y, x1, z0, z1, r):
        return y, [(-0.330, z0), (-x1 + 0.025, z0), (-x1, z0 + (z1 - z0) * 0.62), (-x1 + 0.055, z1), (-0.330, z1)], [0.01, 0.05, 0.05, 0.05, 0.01]
    loft(B, [slice_(-0.318, 0.640, 0.185, 0.540, 0), slice_(-0.290, 0.668, 0.165, 0.560, 0), slice_(0.215, 0.668, 0.165, 0.560, 0), slice_(0.243, 0.640, 0.185, 0.540, 0)] if F
         else [slice_(-0.318, 0.66, 0.165, 0.56, 0), slice_(0.243, 0.66, 0.165, 0.56, 0)], k=2, ink=1.0)
    if not F:
        return
    f.decal("Side", [(-0.668, 0.195, 0.205), (-0.668, -0.270, 0.205), (-0.668, -0.270, 0.405), (-0.668, 0.195, 0.405)], on=B, steps=(1, 4), fit=False)
    # Handle and lock, a rubbing strip that has come off at one end.
    tube("Steel", [(-0.645, -0.265, 0.468), (-0.690, -0.240, 0.478), (-0.690, -0.120, 0.478), (-0.645, -0.095, 0.468)], 0.016, n=6, curve=2, ink=0.7)
    turn("Steel", (-0.655, -0.040, 0.468), [(0.0, 0.020), (0.012, 0.020)], -X, 12, ink=0.4)
    cut("Frame", rounded([(-0.330, 0.0), (0.255, 0.0), (0.300, 0.050), (0.285, 0.075), (0.245, 0.034), (-0.330, 0.034)], 0.01, 1), (-0.668, 0, 0.155), Y, Z, -0.014, 0.014, ink=0.6)
    # The mirror came too. It is looking at you.
    tube("Frame", [(-0.560, 0.205, 0.540), (-0.615, 0.225, 0.610), (-0.630, 0.245, 0.665)], 0.022, n=6, curve=2, ink=0.7)
    shell = [(-0.125, -0.050), (0.105, -0.062), (0.120, 0.060), (-0.095, 0.070)]
    cut(B, rounded(shell, 0.035, 2), (-0.660, 0.232, 0.725), X, Z, -0.090, 0.0, bevel=0.018, ink=0.9)
    cut("Frame", rounded([(x * 0.93, z * 0.90) for x, z in shell], 0.03, 2), (-0.660, 0.232, 0.725), X, Z, -0.005, 0.005, ink=0)
    cut("Lens.Clear", rounded([(x * 0.80, z * 0.72) for x, z in shell], 0.024, 2), (-0.660, 0.232, 0.725), X, Z, 0.0, 0.0075, ink=0)
    flat("Shell.White", [(-0.660 + x, 0.2240, 0.725 + z) for x, z in ((-0.045, -0.040), (-0.020, -0.040), (0.030, 0.042), (0.005, 0.042))], -Y)


def cabin():
    """Floor, seat, and the hat of the gentleman who wrote the tickets."""
    F = f.detail
    foot = f.mirror([(0.26, 1.00), (0.27, 0.42), (0.40, 0.29), (0.52, 0.28), (0.52, -0.36), (0.36, -0.44), (0.30, -0.60), (0.30, -1.10)] if F else [(0.26, 1.00), (0.52, 0.27), (0.52, -0.36), (0.30, -1.10)])
    cut("Tar", foot, (0, 0, 0), X, Y, 0.110, 0.160, ink=0.9)
    box("Frame", (0, -0.11, 0.275), (0.62, 0.68, 0.23), top=(0.94, 0.94), bevel=0, ink=0.7)
    # The seat is grey, stained and very comfortable.
    foot, tip = Vector((0, -0.425, 0.40)), Vector((0, -0.565, 0.900))
    up = (tip - foot).normalized()
    out = X.cross(up)
    size = (tip - foot).length
    shell = rounded([(-0.225, 0.0), (0.225, 0.0), (0.250, 0.26), (0.200, size), (-0.200, size), (-0.250, 0.26)], [0.05, 0.05, 0.2, 0.09, 0.09, 0.2], 3)
    cut("Lug", shell, foot, X, up, -0.035, 0.035, bevel=0.012, ink=1.0)
    if F:
        for x in (-0.085, 0.0, 0.085):
            cut("Tar", [(x - 0.007, 0.08), (x + 0.007, 0.08), (x + 0.007, size - 0.05), (x - 0.007, size - 0.05)], foot, X, up, 0.03, 0.040, ink=0)
        for x in (-0.09, 0.09):
            tube("Steel", [tip + X * x - up * 0.03, tip + X * x + up * 0.06], 0.013, n=5, curve=1, ink=0.4)
    # The cap leans back, so that one reads the badge from behind.
    c = tip + up * 0.075
    a = Vector((0, -0.42, 0.91)).normalized()
    side = lambda q, t: c + X * q + a * t
    turn("Frame", c, [(-0.030, 0.128), (0.032, 0.132)], a, 26, 7, ink=0.7 if F else 0)
    turn("Shell.White", c, [(0.030, 0.132), (0.062, 0.182), (0.082, 0.186), (0.108, 0.150), (0.116, 0.05)] if F else [(0.030, 0.13), (0.070, 0.185), (0.112, 0.10)], a, 28, 7, crease=50, ink=0.9 if F else 0.7)
    if F:
        # A chequered band, a badge and a peak that has seen better days.
        e, g = X, a.cross(X)
        for row in range(2):
            for i, t in enumerate(around(22)):
                if (i + row) % 2:
                    continue
                p = [c + (e * cos(q) + g * sin(q)) * 0.1335 + a * z for q, z in ((t, -0.026 + row * 0.027), (t + tau / 22, -0.026 + row * 0.027), (t + tau / 22, 0.001 + row * 0.027), (t, 0.001 + row * 0.027))]
                flat(T, p, e * cos(t + 0.14) + g * sin(t + 0.14))
        back = -g if g.y > 0 else g
        peak = [(cos(q) * 0.135, sin(q)) for q in (pi * i / 8 for i in range(9))]
        lo = [c - a * 0.028 + X * x + back * (0.050 + 0.082 * y) for x, y in peak]
        hi = [c - a * 0.040 + X * x * 0.98 + back * (0.050 + 0.150 * y) - a * 0.020 * y for x, y in peak]
        form(BLACK, *grid([[p + a * 0.005, q + a * 0.005, q - a * 0.005, p - a * 0.005] for p, q in zip(lo, hi)]), crease=60, ink=0.6)
        m = c + back * 0.165 + a * 0.062
        turn("Horn", m, [(0, 0.036), (0.022, 0.036)], (back + a * 0.35).normalized(), 8, ink=0.6)
        write("Candy.Red", "P", m + (back + a * 0.35).normalized() * 0.022, X, (a - back * 0.35).normalized(), 0.040, 0.26, 0.002)


def rear():
    F = f.detail
    box("Frame", (0, -0.80, 0.470), (0.50, 0.44, 0.092), top=(0.96, 0.96), bevel=0, ink=0.7 if F else 0)
    box("Frame", (0, -0.84, 0.310), (0.44, 0.54, 0.26), bevel=0, ink=0)
    for s in SIDES:
        def wall(y, z0, z1):
            q = [(0.262, z0), (0.352, z0), (0.346, z1), (0.268, z1)]
            return y, [(s * a, b) for a, b in (q if s > 0 else q[::-1])], 0.018
        mat = B if s < 0 else "Lug"
        loft(mat, [wall(-0.470, 0.30, 0.60), wall(-0.62, 0.28, 0.72), wall(-0.88, 0.42, 0.852), wall(-1.085, 0.66, 0.852)] if F else [wall(-0.47, 0.30, 0.60), wall(-1.085, 0.60, 0.852)], k=1, ink=0.9)
        box("Horn", (s * 0.302, -0.98, 0.880), (0.105, 0.150, 0.078), top=(0.86, 0.9), bevel=0.010, ink=0.7, near=True)
        c, way = Vector((s * 0.336, -1.105, 0.555)), Vector((0, -1, 0.06))
        if F:
            h.bolts("Steel", [(s * 0.350, y, 0.875) for y in (-0.94, -1.02)], (s, 0, 0), 0.016, 0.012)
            # Two lamps from two cars.
            if s > 0:
                turn("Steel", c, [(-0.08, 0.035), (0.0, 0.084), (0.022, 0.084)], way, 22, ink=0.7)
                turn("Stop.Kart", c, [(0.015, 0.072), (0.036, 0.068), (0.054, 0.040)], way, 20, ink=0)
            else:
                box("Steel", c, (0.165, 0.060, 0.135), bevel=0.010, ink=0.7)
                box("Stop.Kart", c + Y * -0.030 + Z * 0.022, (0.140, 0.030, 0.068), bevel=0.006, ink=0)
                box("Lamp.Flame", c + Y * -0.030 - Z * 0.040, (0.140, 0.030, 0.036), bevel=0.004, ink=0)
        else:
            turn("Stop.Kart", c, [(0, 0.09), (0.04, 0.09)], (0, -1, 0), low=6, ink=0.7)
    # The bumper is a kerb stone, painted by somebody in a hurry.
    c = Vector((-0.045, -1.205, 0.195))
    tilt = 0.045
    u, v = X * cos(tilt) + Z * sin(tilt), Z * cos(tilt) - X * sin(tilt)
    kerb = [(-0.440, -0.070), (0.440, -0.070), (0.440, 0.070), (-0.440, 0.070)]
    cut("Shell.White", rounded(kerb, 0.02, 2) if F else kerb, c, u, v, -0.030, 0.030, bevel=0.008, ink=0.9)
    if F:
        for i in range(4):
            x = -0.400 + i * 0.235
            flat("Candy.Red", [c + u * a + v * b + u.cross(v) * 0.0315 for a, b in ((x, -0.061), (x + 0.100, -0.061), (x + 0.100, 0.061), (x, 0.061))], u.cross(v))
        for x in (-0.30, 0.30):
            box("Frame", (x, -1.155, 0.195), (0.060, 0.120, 0.045), bevel=0, ink=0.5)
        # Where parts stand: the topper, on the side with room.
        tube("Steel", [(-0.33, -0.60, 0.50), (-0.40, -0.60, 0.52), (-0.42, -0.60, 0.575)], 0.020, n=5, curve=1, ink=0)
        turn("Tar", (-0.42, -0.60, 0.57), [(0, 0.044), (0.044, 0.046)], "Z", 14, ink=0.5)


def chassis():
    h.thrifty()
    root = begin("Clamp")
    for piece in (bonnet, cabin, door, rear, claw, padlock, wheel_plate):
        piece()
    windscreen(root)
    finish(root)
    if f.detail:
        tickets(root)
        for s, t in ((1, "L"), (-1, "R")):
            arm(root, "Front" + t, s * 0.205, 0.609, 0.265, 0.364, 0.488)
            arm(root, "Rear" + t, s * 0.255, -0.777, 0.345, 0.434, 0.440)
    chain(root)
    h.sides_back()


# --------------------------------------------------------------- its own parts


def sign():
    """Wheels: No Stopping. The sign, on double yellow lines."""
    root = begin("Wheels_sign")
    o = Vector()
    if not f.detail:
        tyre("Tar", [(-0.17, 0.31), (-0.15, 0.40), (0.15, 0.40), (0.172, 0.31)], ())
        turn("Rim.Kit", o, [(0.160, 0.29), (0.178, 0.29)], low=10, ink=0)
        turn("Candy.Blue", o, [(0.170, 0.18), (0.186, 0.18)], low=8, ink=0)
        turn("Frame", o, [(-0.165, 0.32), (-0.16, 0.32)], low=6, ink=0)
        return finish(root)
    line = [(-0.180, 0.330), (-0.150, 0.393), (0.150, 0.393), (0.180, 0.330)]
    tyre("Tar", [(-0.165, 0.28), *line, (0.170, 0.290)], line, n=38)
    for x in (-0.058, 0.022):
        turn("Lamp.Flame", o, [(x, 0.401), (x + 0.036, 0.401)], n=30, ends=False, ink=0)
    # Worn through in two places, so that you see them turn.
    for a in (0.3, 0.3 + pi):
        lug("Tar", -0.066, 0.066, a, 0.10, 0.392, 0.4035, skew=0.10, taper=1.0, ink=0)
    for i, a in enumerate(around(15)):
        for s in SIDES:
            lug("Lug", s * 0.092, s * 0.168, a + (0.21 if s > 0 else 0), 0.22, 0.374, 0.403, drop=0.016, taper=0.82, bent=False, ink=0)
    ring("Rim.Kit", o, [(0.150, 0.300), (0.186, 0.298), (0.194, 0.284), (0.186, 0.252), (0.160, 0.250)], n=36, shut=False, ink=0)
    turn("Candy.Blue", o, [(0.150, 0.256), (0.178, 0.256)], n=34, ink=0)
    ring("Candy.Red", o, [(0.170, 0.254), (0.1815, 0.254), (0.1815, 0.206), (0.170, 0.206)], n=30, shut=False, ink=0)
    # The cross, and a small dent where somebody disagreed.
    for i, a in enumerate((pi / 4, -pi / 4)):
        u, v = Y * cos(a) + Z * sin(a), -Y * sin(a) + Z * cos(a)
        cut("Candy.Red", [(-0.212, -0.026), (0.212, -0.026), (0.212, 0.026), (-0.212, 0.026)], o, u, v, 0.17, 0.1815 + i * 0.0012, ink=0)
    h.bolts("Steel", [(0.180, r * cos(a), r * sin(a)) for a, r in ((0, 0.115), (pi, 0.115), (pi / 2, 0.115), (-pi / 2, 0.115))], X, 0.026, 0.018, n=6, ink=0)
    turn("Trim.Kit", o, [(0.175, 0.050), (0.198, 0.046), (0.206, 0.030)], n=14, ink=0.5)
    turn("Frame", o, [(-0.150, 0.300), (-0.144, 0.300)], n=20, ink=0)
    ring("Rim.Kit", o, [(-0.150, 0.215), (-0.162, 0.200), (-0.162, 0.13)], n=14, shut=False, ink=0)
    finish(root)


def barrier():
    """Nose: Raise the Bar. The arm of a car park, closed at the time."""
    root = begin("Nose_barrier")
    F = f.detail
    half, bow = 0.80, 0.10
    at = lambda x, y, z: Vector((x, y - bow * (x / 0.84) ** 2, z))
    n = 8 if F else 2
    xs = [-half + 2 * half * i / n for i in range(n + 1)]
    sec = [(0.150, -0.155), (0.262, -0.155), (0.275, -0.140), (0.275, 0.020), (0.262, 0.035), (0.150, 0.035)] if F else [(0.15, -0.155), (0.275, -0.155), (0.275, 0.035), (0.15, 0.035)]
    form("Shell.White", *grid([[at(x, y, z) for y, z in sec] for x in xs]), crease=36, ink=1.0)
    for i in range(8 if F else 4):
        x = -0.755 + i * 0.185 * (1 if F else 2.2)
        # Red over the top and down the front, all in one lean.
        a, b, lean = x, x + 0.095, 0.075
        verts, faces, normals = [], [], []
        for (y0, z0, s0), (y1, z1, s1), m in (((0.2765, -0.139, 0.0), (0.2765, 0.019, 1.0), Y), ((0.2635, 0.0365, 1.05), (0.150, 0.0365, 1.6), Z)):
            q = len(verts)
            verts += [at(a + lean * s0, y0, z0), at(b + lean * s0, y0, z0), at(b + lean * s1, y1, z1), at(a + lean * s1, y1, z1)]
            faces.append((q, q + 1, q + 2, q + 3))
            normals.append([m] * 4)
        form("Candy.Red", verts, faces, ink=0, normals=normals)
    # Ends: one is the tip of the arm, the other its counterweight.
    for s in SIDES:
        fin = [(-0.05, -0.200), (0.235, -0.200), (0.260, -0.13), (0.215, 0.090), (0.02, 0.110), (-0.05, 0.05)]
        cut("Body.Kit", [(y - bow, z) for y, z in (rounded(fin, 0.035, 2) if F else fin[::2])], (s * 0.830 - 0.035, 0, 0), Y, Z, 0, 0.070, bevel=0.012, ink=0.9)
        if F:
            turn("Lamp.Flame", (s * 0.52, 0.170, 0.034), [(0, 0.052), (0.040, 0.052), (0.066, 0.030)], "Z", 18, crease=50, ink=0.6)
            turn("Frame", (s * 0.52, 0.170, 0.030), [(0, 0.062), (0.016, 0.062)], "Z", 16, ink=0)
            h.bolts("Steel", [(s * 0.866, y - bow, z) for y, z in ((0.03, -0.13), (0.17, -0.13), (0.10, 0.02))], (s, 0, 0), 0.020, 0.014)
    box("Body.Kit", (0, 0.105, -0.055), (0.34, 0.17, 0.235), top=(0.86, 0.9), bevel=0.014, ink=0.9)
    turn("Steel", (0, -0.01, 0), [(0, 0.115), (0.045, 0.115)], "Y", 22, ink=0.5, near=True)
    # A stop sign that did what it could.
    c = Vector((0, 0.290, -0.045))
    turn("Shell.White", c, [(-0.03, 0.180), (0.012, 0.180)], "Y", 8, 8, crease=30, ink=1.0)
    turn("Candy.Red", c, [(0.0, 0.156), (0.019, 0.156)], "Y", 8, 8, crease=30, ink=0)
    write("Shell.White", "STOP", c, -X, Z, 0.078, 0.22, 0.021)
    finish(root)


def meter():
    """Engine: Time Expired. A parking meter. It has run out and it runs."""
    root = begin("Engine_meter")
    F = f.detail
    def dome(r, z0, z1, k=9):
        k = k if F else 4
        return [(-r, z0), (r, z0)] + [(r * cos(pi * i / k), z1 + r * sin(pi * i / k)) for i in range(k + 1)]
    box("Frame", (0, -0.01, 0.018), (0.40, 0.32, 0.036), bevel=0.006, ink=0.7)
    # Coin box, then the head with its hood.
    box("Body.Kit", (0, -0.015, 0.085), (0.42, 0.27, 0.110), top=(0.9, 0.9), bevel=0.012, ink=0.8)
    cut("Body.Kit", dome(0.205, 0.125, 0.235), (0, 0.120, 0), X, Z, 0, 0.265, bevel=0.018, ink=1.0)
    if not F:
        cut("Shell.White", dome(0.155, 0.17, 0.235), (0, -0.145, 0), X, Z, 0, 0.012, ink=0)
        return finish(root)
    cut("Trim.Kit", dome(0.178, 0.150, 0.235), (0, -0.140, 0), X, Z, 0, 0.014, ink=0.5)
    cut("Bore", dome(0.158, 0.222, 0.235), (0, -0.150, 0), X, Z, 0, 0.006, ink=0)
    # The dial under the glass, with the red part that counts.
    c = Vector((0, -0.157, 0.238))
    cut("Shell.White", [(0.145 * cos(pi * i / 12), 0.145 * sin(pi * i / 12)) for i in range(13)], c, X, Z, 0, 0.003, ink=0)
    red = [(0.145 * cos(pi * i / 12), 0.145 * sin(pi * i / 12)) for i in range(6)]
    cut("Candy.Red", red + [(0.085 * cos(pi * i / 12), 0.085 * sin(pi * i / 12)) for i in range(5, -1, -1)], c, X, Z, 0.002, 0.0045, ink=0)
    for i in range(6, 12):
        t = pi * i / 12 + 0.13
        u = X * cos(t) + Z * sin(t)
        cut("Bore", [(0.112, -0.006), (0.140, -0.006), (0.140, 0.006), (0.112, 0.006)], c, u, Z * cos(t) - X * sin(t), -0.005, 0.0045, ink=0)
    cut("Candy.Red", rounded([(-0.165, 0.158), (0.165, 0.158), (0.165, 0.216), (-0.165, 0.216)], 0.012, 1), (0, -0.152, 0), X, Z, 0, 0.010, ink=0.5)
    write("Shell.White", "EXPIRED", (0, -0.162, 0.187), X, Z, 0.036, 0.22, 0.0015)
    # Slot, and the coin that was too late.
    box("Steel", (0.105, -0.150, 0.092), (0.105, 0.040, 0.070), bevel=0.006, ink=0.5)
    box("Bore", (0.105, -0.171, 0.092), (0.014, 0.004, 0.050), bevel=0, ink=0)
    turn("Gold.Coin", (0.105, -0.195, 0.094), [(-0.008, 0.050), (0.008, 0.050)], "X", 20, ink=0.7)
    turn("Steel", (-0.085, -0.150, 0.092), [(0, 0.048), (0.022, 0.048), (0.030, 0.036)], -Y, 20, ink=0.6)
    cut("Rim.Kit", [(-0.012, -0.044), (0.012, -0.044), (0.012, 0.044), (-0.012, 0.044)], (-0.085, -0.170, 0.092), X * 0.8 + Z * 0.6, Z * 0.8 - X * 0.6, 0, 0.026, ink=0.5)
    # Two years of small change, on either side.
    for s in SIDES:
        for i in range(5):
            turn("Gold.Coin", (s * (0.262 + 0.006 * sin(i * 2.4)), 0.02 + 0.008 * cos(i * 3.1), 0.036 + i * 0.027), [(0, 0.058), (0.022, 0.058)], "Z", 14, ink=0.5)
        h.cable("Tar", [(s * 0.17, 0.13, 0.06), (s * 0.225, 0.19, 0.14), (s * 0.195, 0.13, 0.27)], 0.015, n=6, curve=2)
        h.bolts("Steel", [(s * 0.206, y, z) for y in (-0.10, 0.07) for z in (0.17,)], (s, 0, 0), 0.016, 0.010)
    finish(root)
    pin = Vector((0, -0.163, 0.246))
    hand = begin("Engine_meterHand", pin, root)
    w.motion(hand, "flap", axis=[0, 1, 0], angle=0.55, beat=23)
    way = X * cos(0.42) + Z * sin(0.42)
    side = Z * cos(0.42) - X * sin(0.42)
    cut("Bore", [(-0.03, -0.011), (0.132, -0.003), (0.132, 0.003), (-0.03, 0.011)], pin, way, side, 0.0, 0.006, ink=0)
    turn("Horn", pin, [(0, 0.020), (0.012, 0.020)], -Y, 12, ink=0.4)
    finish(hand)


def potato():
    """Exhaust: Small Potatoes. Somebody put one up the pipe. It is not happy either."""
    root = begin("Exhaust_potato")
    F = f.detail
    # The silencer, with a rusty seam, a patch and a hanger.
    turn("Steel", (0, -0.045, 0.030), [(-0.275, 0.050), (-0.262, 0.098), (0.262, 0.098), (0.275, 0.050)], "X", 20, 6, ink=0.79 if F else 0.7)
    if F:
        for x in (-0.200, 0.180):
            turn("Horn.Wood" if x < 0 else "Rim.Kit", (x, -0.045, 0.030), [(-0.018, 0.103), (0.018, 0.103)], "X", 20, ends=False, ink=0)
        cut("Trim.Kit", rounded([(-0.055, -0.040), (0.055, -0.040), (0.055, 0.040), (-0.055, 0.040)], 0.012, 1), (-0.02, -0.045, 0.030), X * 0.98 + Z * 0.17, Z * 0.98 - X * 0.17, 0.09, 0.106, ink=0.4)
        box("Frame", (0, 0.05, 0.030), (0.36, 0.09, 0.11), bevel=0, ink=0.6)
    ends = []
    for s in SIDES:
        o = Vector((s * 0.165, -0.105, 0.005))
        d = Vector((s * 0.10, -1, 0.06)).normalized()
        tip = o + d * 0.270
        ends.append((tip, d))
        turn("Steel", o, [(0, 0.058), (0.20, 0.058)], d, 14, 5, ink=0.5, near=True)
        turn("Body.Kit", o, [(0.155, 0.070), (0.175, 0.086), (0.262, 0.096), (0.272, 0.084)] if F else [(0, 0.07), (0.268, 0.095)], d, 18, 6, ink=0.7 if F else 0.6)
        turn("Bore", o, [(0.262, 0.080), (0.2735, 0.080)], d, 18, 6, ink=0)
        if F:
            # Soot.
            turn("Frame", o, [(0.225, 0.0955), (0.255, 0.0985)], d, 20, ends=False, ink=0)
    finish(root)
    tip, d = ends[1]
    spud = begin("Exhaust_potatoSpud", tip, root)
    w.motion(spud, "puff", axis=[1, 1, 1], rest=0.80)
    side = d.cross(Z).normalized()
    up = side.cross(d)
    c = tip + d * 0.040
    line = [(-0.085, 0.050), (-0.060, 0.082), (-0.010, 0.106), (0.045, 0.104), (0.092, 0.076), (0.116, 0.034)]
    k = lambda r, t, q: r * (1 + 0.07 * sin(2 * t + 0.5) + 0.05 * sin(3 * t + q * 20))
    wavy("Horn.Wood", c, line if F else line[::2] + line[-1:], k, d, 16, 6, crease=80, ink=0.79 if F else 0.7)
    if F:
        for a, b, t in ((0.066, 0.062, 0.6), (-0.070, 0.052, 2.0), (0.030, -0.070, 3.0), (-0.050, -0.062, 1.0)):
            p = c + side * a * 0.94 + up * b * 0.94 + d * 0.064
            out = (side * a + up * b + d * 0.09).normalized()
            u = out.cross(up).normalized()
            v = out.cross(u)
            cut("Horn", [(-0.013, -0.004), (0.0, -0.008), (0.013, -0.003), (0.0, 0.005)], p, u * cos(t) + v * sin(t), v * cos(t) - u * sin(t), -0.012, 0.012, ink=0)
        right = side if side.x > 0 else -side
        for e in SIDES:
            p = c + right * e * 0.034 + up * 0.014 + d * 0.100
            turn("Shell.White", p, [(0, 0.027), (0.016, 0.024)], d, 12, ink=0)
            turn("Bore", p + up * 0.007 - right * e * 0.003, [(0.01, 0.012), (0.0185, 0.012)], d, 10, ink=0)
            brow = [(-0.028, 0.034 + e * 0.009), (0.028, 0.034 - e * 0.009), (0.028, 0.043 - e * 0.009), (-0.028, 0.043 + e * 0.009)]
            cut("Bore", brow, p, right, up, 0.0, 0.017, ink=0)
        cut("Bore", [(-0.020, -0.038), (0.0, -0.028), (0.020, -0.038), (0.016, -0.045), (0.0, -0.037), (-0.016, -0.045)], c + d * 0.098, right, up, 0.0, 0.020, ink=0)
    finish(spud)


def tow():
    """Tail: Towing the Line. The light bar of the lorry that came to collect it."""
    from works_tails import handles

    root = begin("Tail_tow")
    F = f.detail
    handles((0.30, 0.02, 0.03))
    wing = [(0.150, 0.045), (0.130, 0.085), (-0.180, 0.110), (-0.235, 0.175), (-0.260, 0.170), (-0.215, 0.080), (0.120, 0.030)] if F else [(0.15, 0.045), (-0.18, 0.11), (-0.26, 0.17), (-0.20, 0.06)]
    cut("Body.Kit", wing, (-0.780, 0, 0), Y, Z, 0, 1.560, bevel=0.006, ink=1.0)
    for s in SIDES:
        end = [(-0.290, -0.050), (0.150, -0.030), (0.180, 0.060), (0.060, 0.200), (-0.200, 0.280), (-0.300, 0.250)]
        cut("Trim.Kit", rounded(end, 0.04, 2) if F else end[::2], (s * 0.800 - 0.020, 0, 0), Y, Z, 0, 0.040, bevel=0.008, ink=0.9)
        if F:
            for i in range(3):
                y = -0.215 + i * 0.115
                x = s * 0.8215
                flat("Bore", [(x, y + a, b) for a, b in ((-0.030, -0.020), (0.026, -0.020), (0.086 - i * 0.012, 0.190 - i * 0.030), (0.030 - i * 0.012, 0.205 - i * 0.030))], X * s)
    # Chevrons along the lip, for whoever follows.
    for i in range(12 if F else 0):
        x = -0.715 + i * 0.118 + (0.0 if i < 6 else 0.0)
        lean = 0.050 if i < 6 else -0.050
        rows = ((-0.2170, 0.0815), (-0.2615, 0.1690))
        n = Vector((0, -0.89, -0.45))
        flat("Bore", [Vector((q + k * lean, y, z)) + n * 0.003 for (y, z), k, q in ((rows[0], -0.5, x), (rows[0], -0.5, x + 0.060), (rows[1], 0.5, x + 0.060), (rows[1], 0.5, x))], n)
    # The bar itself.
    cut("Frame", rounded([(-0.600, 0.0), (0.600, 0.0), (0.580, 0.050), (-0.580, 0.050)], 0.01, 1) if F else [(-0.6, 0), (0.6, 0), (0.58, 0.05), (-0.58, 0.05)], (0, 0.070, 0.090), X, Z, 0, 0.190, bevel=0.006, ink=0.9)
    cut("Shell.White", rounded([(-0.190, 0.140), (0.190, 0.140), (0.175, 0.300), (-0.175, 0.300)], 0.025, 2) if F else [(-0.19, 0.14), (0.19, 0.14), (0.175, 0.30), (-0.175, 0.30)], (0, 0.050, 0), X, Z, 0, 0.150, bevel=0.010, ink=0.9)
    write("Candy.Red", "TOW", (0, -0.100, 0.222), X, Z, 0.105, 0.24, 0.003)
    if F:
        # The hook. It used to be on a rope.
        tube("Steel", [(q - 0.46, y, z) for q, y, z in ((0, -0.05, 0.090), (0, -0.09, 0.020), (0.010, -0.10, -0.045), (0.055, -0.105, -0.100), (0.030, -0.110, -0.160), (-0.035, -0.110, -0.150), (-0.052, -0.110, -0.100))], [0.016, 0.018, 0.022, 0.027, 0.027, 0.022, 0.009], n=6, curve=2, ink=0.6)
        turn("Rim.Kit", (-0.46, -0.085, 0.030), [(-0.030, 0.036), (0.030, 0.036)], (0, -0.45, -0.9), 14, ink=0.6)
    for s in SIDES:
        turn("Rim.Kit", (s * 0.400, -0.025, 0.135), [(0, 0.115), (0.030, 0.115)], "Z", 18, 6, ink=0.5, near=True)
    finish(root)
    for s in SIDES:
        # The dome turns with the light in it: three amber sides and a bright one.
        c = Vector((s * 0.400, -0.025, 0.160))
        lamp = begin("Tail_tow" + "LR"[s < 0], c, root)
        w.motion(lamp, "spin", axis=[0, 0, 1], idle=s * 3.4, rev=s * 6)
        turn("Lamp.Flame", c, [(0, 0.098), (0.120, 0.092), (0.150, 0.070), (0.160, 0.030)] if F else [(0, 0.10), (0.155, 0.07)], "Z", 18, 6, crease=50, ink=0.79)
        for a in (0.0, pi) if F else ():
            u = lambda q, r, z: c + Vector((r * cos(q), r * sin(q), z))
            n = 4
            for i in range(n):
                p, q = a - 0.5 + i / n, a - 0.5 + (i + 1) / n
                flat("Shell.White" if not a else "Candy.Red", [u(p, 0.1005, 0.018), u(q, 0.1005, 0.018), u(q, 0.0960, 0.106), u(p, 0.0960, 0.106)], (cos((p + q) / 2), sin((p + q) / 2), 0))
        finish(lamp)


def build():
    chassis()
    sign()
    barrier()
    meter()
    potato()
    tow()
