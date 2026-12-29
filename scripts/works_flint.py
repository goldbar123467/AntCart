"""Flint Trike and the parts it was built with. Owner of this file: the body shop.

A box of matches from a bar that no longer exists. The sleeve points at the sky,
the driver sits in the drawer, and two very long matches, one of them already
used, make the fork of a chopper. Behind the seat there is one fat wheel and very
little else. Banned in four tunnels, which is why it carries its own exit sign.

Everything has to live around that wheel, so the sockets of this kart are special
(kartSockets.json). They keep the room that the bench draws for, only smaller:

  nose     (0, 1.02, 0.26)            under the raised end of the sleeve
  engine   (-0.60, -0.56, 0.425) x0.74  on a tray to the right of the wheel
  exhaust  (0.63, -0.84, 0.42) x0.74   on a bracket to the left of it
  tail     (0, -1.375, 1.00) x0.9      its feet stand on the end of the mudguard
  topper   (0.41, -0.40, 0.60)         on the corner of the drawer
  Rear     two halves back to back: karts.ts mirrors a wheel that stands at x = 0
"""

from math import cos, pi, sin, tau

import inkform as f
import workforms as h
import works as w
from inkform import SIDES, begin, box, finish, slab
from mathutils import Vector
from works_bench import X, Y, Z, around, cut, disc, frame, ring, turn, tyre
from works_bench import rounded as fillet
from works_razor import both, lathe, loft, trap, tube
from works_tape import box2

PAINTS = {
    "Body.Flint": "ff3b2b", "Trim.Flint": "ffd01f", "Rim.Flint": "ffd01f",
    "Card": "e9b873", "Wood": "ffe3b0", "Burnt": "4a3550", "Striker": "6b2f45", "Paper.Dot": "a85a63",
    "Candy.Flame": "ff8a1f", "Candy.Head": "ff3b2b", "Lamp.Exit": "1fe08a", "Badge.White": "ffffff", "Lamp.Spark": "fff2a0", "Lamp.Flame": "ffb02e",
}
B, T, CARD, WOOD = "Body.Flint", "Trim.Flint", "Card", "Wood"


def flow(points, per=4):
    """A closed smooth line through a few points."""
    if not f.detail:
        return points
    n = len(points)
    out = []
    for i in range(n):
        a, b, c, d = (Vector(points[(i + j) % n]) for j in (-1, 0, 1, 2))
        for k in range(per):
            t = k / per
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)))
    return out


FLAME = [(0.0, -0.44), (0.24, -0.36), (0.34, -0.10), (0.27, 0.14), (0.18, 0.02), (0.13, 0.28), (0.02, 0.56), (-0.02, 0.24), (-0.13, 0.10), (-0.20, 0.26), (-0.32, 0.02), (-0.30, -0.26)]


def flame(size, at=(0, 0), per=3):
    return [(at[0] + x * size, at[1] + y * size) for x, y in flow(FLAME, per)]


def match(a, b, r=0.03, head="Candy.Head", stick=WOOD, size=1.6, n=14, ink=0.79, tip=True, low=True):
    """A match from its foot a to its head b."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    f.tube(stick, [a, b], r * 1.25, n=4, low=4 if low else 3, curve=1, ink=ink)
    if tip:
        s = r * size
        line = [(-s * 1.5, r * 0.9), (-s * 0.8, s * 0.88), (0, s), (s * 0.75, s * 0.74), (s * 1.2, s * 0.2)]
        turn(head, b, (line if n > 11 else [line[0], line[2], line[3], line[4]]) if f.detail else line[::2], d, n, 5, crease=80, ink=ink, far=False)


# ---------------------------------------------------------------------- hull


def side_at(y, up):
    """A point on the flank of the sleeve: y along it, `up` from 0 to 1."""
    t = (y - 0.36) / 0.68
    low, high = 0.300 + 0.215 * t, 0.660 + 0.185 * t
    return Vector((0.365 + 0.020 * t, y, low + (high - low) * up))


def sleeve():
    """The outer box, pointing at the sky. Its striking strips are well used."""
    def shell(y):
        p, q = side_at(y, 0), side_at(y, 1)
        return y, trap(p.x, p.z, q.z), 0.030
    loft(B, [shell(0.360), shell(1.040)], k=3, bevel=0.012)
    # The drawer looks out in front. The number goes here.
    z0, z1 = side_at(1.04, 0).z, side_at(1.04, 1).z
    front = lambda x, z, d=0.0: Vector((x, 1.040 + d, z))
    slab("Bore", [front(x, z, 0.001) for x, z in box2((-0.352, z0 + 0.026), (0.352, z1 - 0.026), 0.012, 1)], Y, 0.003)
    slab(CARD, [front(x, z, 0.010) for x, z in box2((-0.338, z0 + 0.036), (0.338, z1 - 0.040), 0.012, 2)], Y, 0.012, ink=0.6)
    f.decal("Number", [front(x, z, 0.022) for x, z in ((0.178, z0 + 0.045), (-0.178, z0 + 0.045), (-0.178, z1 - 0.050), (0.178, z1 - 0.050))], on=CARD)
    # The thumb pulled it so often that the lid has worn through.
    notch = [(0.075 * cos(t), z1 - 0.002 + 0.030 * sin(t)) for t in (pi + pi * i / 7 for i in range(8))]
    slab("Bore", [front(x, z, 0.0125) for x, z in notch], Y, 0.003, near=True)
    # Label of the bar: a flame under a moon.
    n = Vector((0, -0.262, 0.965))
    top = lambda x, y, d=0.0: Vector((x, y, side_at(y, 1).z)) + n * d
    slab("Paper", [top(x, y) for x, y in box2((-0.300, 0.42), (0.300, 0.985), 0.03, 2)], n, 0.004, ink=0.3)
    slab(T, [top(x, y, 0.001) for x, y in box2((-0.268, 0.45), (0.268, 0.955), 0.02, 2)], n, 0.005, near=True)
    slab(B, [top(x, y, 0.002) for x, y in flame(0.34, (0, 0.655), 2)], n, 0.006, near=True)
    slab(T, [top(x, y, 0.003) for x, y in flame(0.16, (0.0, 0.590), 2)], n, 0.007, near=True)
    turn("Paper", top(0.175, 0.875), [(0, 0.045), (0.007, 0.045)], n, 18, ink=0, near=True)
    turn(T, top(0.195, 0.888), [(0, 0.038), (0.0085, 0.038)], n, 16, ink=0, near=True)
    for s in SIDES:
        at = lambda y, u, d=0.0: Vector((s * (side_at(y, u).x + d), y, side_at(y, u).z))
        slab("Striker", [at(y, u) for y, u in ((0.40, 0.10), (1.00, 0.10), (1.00, 0.40), (0.40, 0.40))], (s, 0, 0), 0.006, ink=0.3)
        for i in range(9) if f.detail else ():
            for j in range(3):
                y = 0.430 + i * 0.062 + (j % 2) * 0.030
                u = 0.16 + j * 0.088
                slab("Paper.Dot", [at(y + a, u + b) for a, b in ((-0.014, 0), (0, -0.036), (0.014, 0), (0, 0.036))], (s, 0, 0), 0.0085)
        # Where somebody struck one, and missed.
        slab("Wood", [at(y, u) for y, u in ((0.62, 0.17), (0.65, 0.13), (0.84, 0.33), (0.80, 0.35))], (s, 0, 0), 0.0095, near=True)
        f.decal("Side", [at(y, u, 0.01) for y, u in ((0.82 - s * 0.195, 0.45), (0.82 + s * 0.195, 0.45), (0.82 + s * 0.195, 0.97), (0.82 - s * 0.195, 0.97))], on=B, steps=(1, 1), fit=False)


def fork():
    """Two very long matches. The left one is fresh, the right one has been used."""
    for s in SIDES:
        foot, head = Vector((s * 0.425, 0.735, 0.250)), Vector((s * 0.475, 0.345, 1.120))
        if s > 0:
            match(foot, head, 0.036, "Candy.Head", size=2.0, n=24)
        else:
            d = head - foot
            f.tube(WOOD, [foot, foot + d * 0.62], 0.045, n=4, low=4, curve=1, ink=0.79)
            # It burnt down to here, then somebody blew it out.
            f.tube("Burnt", [foot + d * 0.60, foot + d * 0.78, foot + d * 0.90 + Vector((-0.012, 0.02, 0)), foot + d * 1.0 + Vector((-0.02, 0.075, -0.01)), foot + d * 1.02 + Vector((-0.02, 0.150, -0.03))], [0.045, 0.041, 0.037, 0.034, 0.030], n=7, low=4, curve=3 if f.detail else 1, ink=0.79)
            turn("Burnt", foot + d * 1.02 + Vector((-0.02, 0.165, -0.035)), [(-0.05, 0.03), (-0.02, 0.056), (0.02, 0.052), (0.05, 0.018)], (0, 1, -0.2), 12, 5, crease=80, ink=0.79)
        # Clamps hold them to the box, a spring and an axle to the wheel.
        for t in (0.42, 0.62):
            c = foot + (head - foot) * t
            box("Steel", c, (0.115, 0.115, 0.055), rot=(0.42, 0, 0), bevel=0.010, ink=0.6)
            f.tube("Steel", [c, Vector((s * 0.345, c.y + 0.02, c.z - 0.01))], 0.024, n=6, low=3, curve=1, ink=0.5, near=True)
        lathe("Steel", (s * 0.10, 0.690, 0.310), [(0, 0.030), (0.46, 0.030)], (s, 0, 0), n=8, low=4, ink=0.6)
        lathe("Horn", (s * 0.425, 0.690, 0.310), [(-0.05, 0.062), (0.05, 0.062)], (s, 0, 0), ink=0.6, near=True)
        h.coil(T, (s * 0.255, 0.745, 0.500), (s * 0.300, 0.700, 0.320), 0.046, 0.017, turns=4, per=6, m=3)


def bones():
    """The few pieces of metal that somebody added."""
    f.plan("Frame", f.mirror([(0.18, 1.00), (0.26, 0.62), (0.38, 0.34), (0.38, -0.36), (0.30, -0.44)]), 0.150, 0.215, bevel=0.016, ink=0.79)
    box("Frame", (0, 0.915, 0.365), (0.30, 0.16, 0.34), top=(1.25, 1.0), bevel=0.018, ink=0.6)
    lathe("Horn", (0, 1.000, 0.260), [(0, 0.105), (0.014, 0.105)], "Y", ink=0.4)
    for s in SIDES:
        # The swing arm, from the drawer round the hub to the mudguard.
        arm = [(s * 0.360, -0.300, 0.300), (s * 0.385, -0.520, 0.355), (s * 0.392, -0.821, 0.472), (s * 0.385, -1.120, 0.585), (s * 0.320, -1.285, 0.690)]
        tube("Steel", arm, 0.034, n=8, curve=2)
        lathe("Steel", (s * 0.330, -0.821, 0.472), [(0, 0.085), (0.070, 0.085), (0.095, 0.062)], (s, 0, 0), ink=0)
        lathe("Horn", (s * 0.415, -0.821, 0.472), [(0, 0.046), (0.034, 0.040)], (s, 0, 0), n=6, ink=0.5)
    # A tray for the engine on one side, a bracket for the exhaust on the other.
    box("Frame", (-0.600, -0.560, 0.300), (0.40, 0.36, 0.045), bevel=0.012, ink=0.79)
    tube("Frame", [(-0.39, -0.62, 0.38), (-0.48, -0.60, 0.30), (-0.60, -0.58, 0.295)], 0.030, n=6, curve=2, ink=0.5)
    box("Frame", (0.630, -0.780, 0.420), (0.28, 0.045, 0.13), bevel=0.010, ink=0.79)
    tube("Frame", [(0.39, -0.70, 0.43), (0.50, -0.735, 0.43), (0.60, -0.775, 0.42)], 0.030, n=6, curve=2, ink=0.5)
    h.bolts("Steel", [(x, -0.808, z) for x in (0.510, 0.750) for z in (0.420,)], (0, -1, 0), 0.014, 0.010)


def drawer():
    """Card walls, a driver, and a handful of matches for a backrest."""
    def loop(half, y0, y1, z, r=0.045):
        return [(x, y, z) for x, y in fillet([(-half, y0), (half, y0), (half, y1), (-half, y1)], r, 3)]
    rows = [loop(0.352, -0.415, 0.350, 0.205), loop(0.372, -0.435, 0.355, 0.555), loop(0.340, -0.400, 0.350, 0.560), loop(0.335, -0.395, 0.350, 0.400)]
    f.form(CARD, *f.grid(rows), crease=40, ink=1)
    for s in SIDES:
        # Paper edge, folded over and glued. Mostly.
        slab("Paper", [(s * 0.362, y, z) for y, z in ((-0.40, 0.50), (0.33, 0.50), (0.33, 0.535), (-0.40, 0.535))], (s, 0, 0.05), 0.010, near=True)
    box("Tar", (0, -0.05, 0.400), (0.64, 0.66, 0.06), bevel=0, ink=0)
    spread = [(-0.255, 0.90, 0), (-0.170, 0.985, 0), (-0.085, 0.955, 1), (0.0, 1.035, 0), (0.085, 0.975, 0), (0.170, 1.010, 0), (0.255, 0.915, 0)]
    for x, z, used in spread if f.detail else spread[1::2]:
        match((x * 0.92, -0.425, 0.40), (x * 1.08, -0.560, z), 0.033, "Burnt" if used else "Candy.Head", size=1.55, n=11)
    slab(T, [(x, -0.485 - (z - 0.64) * 0.29, z) for x, z in ((-0.268, 0.62), (0.268, 0.62), (0.276, 0.675), (-0.276, 0.675))], (0, -1, -0.25), 0.048, ink=0.6, near=True)
    # A dashboard torn from the lid.
    box("Frame", (0, 0.345, 0.675), (0.62, 0.050, 0.085), bevel=0.012, ink=0.6)
    look = Vector((0, -1, 0.3)).normalized()
    lathe("Steel", (0, 0.315, 0.690), [(0, 0.060), (0.020, 0.060)], look, ink=0.6, near=True)
    lathe("Paper", (0, 0.315, 0.690), [(0.01, 0.048), (0.022, 0.048)], look, ink=0, near=True)
    slab("Stop.Kart", [Vector((x, 0.291, 0.697 + z)) for x, z in ((-0.006, -0.012), (0.006, -0.012), (-0.030, 0.032))], look, 0.004, near=True)


def luggage():
    """An extinguisher, empty of course, and the spare matches."""
    y0, c = -0.285, Vector((0.515, 0, 0.385))
    red = "Candy.Head"
    lathe(red, c + Y * y0, [(0, 0.085), (0.025, 0.116), (0.405, 0.116), (0.455, 0.090), (0.485, 0.045)], "Y", crease=50, ink=0.79)
    lathe("Paper", c + Y * (y0 + 0.13), [(0, 0.1185), (0.17, 0.1185)], "Y", ink=0)
    lathe("Steel", c + Y * (y0 + 0.48), [(0, 0.040), (0.05, 0.040), (0.055, 0.028), (0.085, 0.028)], "Y", ink=0.6)
    # A sad face on the label: nothing left to give.
    out = Vector((1, 0, 0.25)).normalized()
    up = out.cross(Y)
    up = up if up.z > 0 else -up
    p = lambda a, b: c + Y * (y0 + 0.215 + a) + up * b + out * 0.114
    for a in (-0.032, 0.032):
        slab("Bore", [p(a + 0.010 * cos(t), 0.020 + 0.014 * sin(t)) for t in around(6)], out, 0.007, near=True)
    slab("Bore", [p(a, b) for a, b in ((-0.036, -0.040), (-0.026, -0.044), (0, -0.026), (0.026, -0.044), (0.036, -0.040), (0, -0.014))], out, 0.007, near=True)
    for y in (0.055, 0.350):
        lathe("Tar", c + Y * (y0 + y), [(0, 0.122), (0.042, 0.122)], "Y", ink=0)
        box("Horn", c + Y * (y0 + y + 0.021) + Vector((0.075, 0, 0.098)), (0.052, 0.054, 0.024), rot=(0, 0.65, 0), bevel=0.005, ink=0.5, near=True)
        box("Frame", (0.400, y0 + y + 0.021, 0.350), (0.09, 0.050, 0.09), bevel=0.008, ink=0.5)
    # Lever, hose and horn.
    v = c + Y * (y0 + 0.535)
    box("Tar", v + Vector((0, 0.030, 0.058)), (0.036, 0.135, 0.020), rot=(0.30, 0, 0), bevel=0.005, ink=0.6, near=True)
    f.torus("Horn", v + Vector((0.0, 0.0, 0.085)), 0.024, 0.005, tilt=(0, 1.57, 0), n=8, low=4, m=4, ink=0, near=True)
    h.cable("Tar", [v + Vector((0.03, 0, 0)), v + Vector((0.115, 0.01, 0.0)), v + Vector((0.150, -0.10, -0.035)), c + Vector((0.135, 0.04, -0.075))], 0.018, n=6, curve=2)
    lathe("Tar", c + Vector((0.135, 0.05, -0.075)), [(0, 0.020), (0.03, 0.026), (0.20, 0.052), (0.20, 0.040)], (0, -1, -0.04), ink=0.6, near=True)
    # A book of matches on the other side.
    o = Vector((-0.460, 0.010, 0.0))
    for i in range(6) if f.detail else ():
        y = -0.205 + i * 0.082
        match(o + Vector((-0.01, y, 0.40)), o + Vector((-0.015, y, 0.565 - 0.03 * (i % 2))), 0.021, "Trim.Flint" if i != 2 else "Burnt", size=1.6, n=8, ink=0.5)
    book = [(-0.030, 0.235), (-0.085, 0.250), (-0.090, 0.500), (-0.078, 0.500), (-0.060, 0.300), (0.035, 0.300), (0.045, 0.620), (0.062, 0.640), (0.075, 0.625), (0.070, 0.235)]
    f.form(T, *f.grid([[(o.x + x, y, z) for x, z in book] for y in (-0.265, 0.265)]), crease=30, ink=0.79)
    slab("Striker", [(o.x - 0.091, y, z) for y, z in ((-0.24, 0.275), (0.24, 0.275), (0.24, 0.335), (-0.24, 0.335))], (-1, 0, 0), 0.004, near=True)
    slab(B, [(o.x - 0.092, 0.10 * y, 0.420 + z * 0.13) for y, z in ((-0.9, -0.3), (0.9, -0.3), (0.9, 0.3), (-0.9, 0.3))], (-1, 0, 0), 0.004, near=True)


def guard():
    """Mudguard, exit sign, and two embers for stop lamps."""
    cy, cz = -0.821, 0.472
    n = 14 if f.detail else 5
    def band(mat, half, r0, r1, a0, a1, **kw):
        way = [a0 + (a1 - a0) * i / n for i in range(n + 1)]
        line = [(r1, t) for t in way] + [(r0, t) for t in reversed(way)]
        f.side(mat, [(cy + r * cos(t), cz + r * sin(t), half) for r, t in line], **kw)
    band(B, 0.335, 0.500, 0.532, 1.16, 2.76, bevel=0.012)
    band(T, 0.095, 0.520, 0.538, 1.20, 2.60, bevel=0, ink=0, near=True)
    # Pads for the feet of the tail.
    for s in SIDES:
        box("Frame", (s * 0.216, -1.296, 0.652), (0.12, 0.10, 0.05), bevel=0.010, ink=0.6)
        # Ember lamps in little tin cups.
        c, d = Vector((s * 0.400, -1.245, 0.610)), Vector((0, -1, 0.04))
        lathe("Steel", c, [(-0.03, 0.045), (0.040, 0.072)], d, ink=0.79)
        lathe("Horn", c, [(0.036, 0.074), (0.050, 0.074), (0.050, 0.060)], d, ink=0, near=True)
        lathe("Stop.Kart", c, [(0.030, 0.062), (0.048, 0.060), (0.066, 0.030)], d, ink=0)
    # The sign from tunnel number four.
    o = Vector((0, -1.350, 0.560))
    at = lambda x, z, d=0.0: o + X * x + Z * z - Y * d
    box("Frame", o + Y * 0.025, (0.350, 0.055, 0.175), bevel=0.012, ink=0.79)
    slab("Lamp.Exit", [at(x, z, 0.004) for x, z in box2((-0.160, -0.073), (0.160, 0.073), 0.012, 2)], Y, 0.004)
    man = [[(0.012 * cos(t) - 0.062, 0.042 + 0.012 * sin(t)) for t in around(8)], [(-0.080, 0.024), (-0.052, 0.026), (-0.062, -0.012), (-0.086, -0.010)],
           [(-0.086, -0.008), (-0.070, -0.012), (-0.092, -0.052), (-0.112, -0.048)], [(-0.076, -0.008), (-0.060, -0.014), (-0.030, -0.030), (-0.036, -0.046)], [(-0.036, -0.030), (-0.026, -0.036), (-0.036, -0.062), (-0.048, -0.058)],
           [(-0.056, 0.024), (-0.050, 0.012), (-0.022, 0.000), (-0.020, 0.010)], [(-0.080, 0.024), (-0.078, 0.010), (-0.112, 0.004), (-0.112, 0.014)],
           [(-0.060, 0.050), (-0.055, 0.050), (-0.034, 0.066), (-0.038, 0.070)], [(-0.068, 0.052), (-0.063, 0.054), (-0.066, 0.071), (-0.072, 0.070)],
           [(0.030, -0.012), (0.085, -0.012), (0.085, 0.012), (0.030, 0.012)], [(0.085, -0.040), (0.128, 0.0), (0.085, 0.040)]]
    for poly in man:
        slab("Badge.White", [at(x, z, 0.009) for x, z in poly], Y, 0.002, near=True)
    both(lambda s: box("Frame", (s * 0.13, -1.315, 0.655), (0.030, 0.050, 0.07), bevel=0, ink=0, near=True))


def tag(root):
    """Inspected once."""
    x, y, z = pivot = (0.535, 0.285, 0.330)
    part = begin("FlintTag", pivot, root)
    w.motion(part, "sway", gain=-0.5)
    plate = fillet([(-0.040, -0.150), (0.040, -0.150), (0.040, -0.040), (0.016, -0.012), (-0.016, -0.012), (-0.040, -0.040)], 0.010, 2)
    slab("Paper", [(x, y + a, z + b) for a, b in plate], X, 0.006, ink=0.6)
    for side in SIDES:
        slab("Stop.Kart", [(x + side * 0.007, y + a, z + b) for a, b in ((-0.030, -0.075), (0.030, -0.055), (0.030, -0.040), (-0.030, -0.060))], X, 0.002, near=True)
        for b in (-0.100, -0.122):
            slab("Bore", [(x + side * 0.007, y + a, z + b + e) for a, e in ((-0.028, 0), (0.028, 0), (0.028, 0.007), (-0.028, 0.007))], X, 0.002, near=True)
    f.tube("Horn", [(x, y, z - 0.03), (x, y - 0.02, z + 0.03)], 0.005, n=4, curve=1, ink=0, near=True)
    finish(part)


def simple():
    """The distant model."""
    f.side(B, [(1.04, 0.515, 0.385), (1.04, 0.845, 0.385), (0.36, 0.660, 0.365), (0.36, 0.300, 0.365)])
    slab(CARD, [(x, 1.045, z) for x, z in ((-0.33, 0.56), (0.33, 0.56), (0.33, 0.79), (-0.33, 0.79))], Y, 0.01)
    box(CARD, (0, -0.04, 0.38), (0.74, 0.78, 0.35), bevel=0)
    slab("Candy.Head", [(x, -0.50, z) for x, z in ((-0.29, 0.56), (0.29, 0.56), (0.30, 0.92), (0, 1.05), (-0.30, 0.92))], (0, -1, -0.2), 0.03, ink=0.8)
    fork()
    lathe("Candy.Head", (0.515, -0.285, 0.385), [(0, 0.116), (0.48, 0.10)], "Y", low=6, ink=0.8)
    box(T, (-0.47, 0.01, 0.42), (0.16, 0.53, 0.38), bevel=0)
    guard_simple()
    box("Frame", (-0.60, -0.56, 0.30), (0.40, 0.36, 0.05), bevel=0, ink=0)


def guard_simple():
    cy, cz = -0.821, 0.472
    way = [1.16, 1.65, 2.15, 2.76]
    line = [(0.532, t) for t in way] + [(0.500, t) for t in reversed(way)]
    f.side(B, [(cy + r * cos(t), cz + r * sin(t), 0.335) for r, t in line])
    slab("Lamp.Exit", [(x, -1.36, z) for x, z in ((-0.17, 0.48), (0.17, 0.48), (0.17, 0.64), (-0.17, 0.64))], Y, 0.02, ink=0.6)
    for s in SIDES:
        slab("Stop.Kart", [(s * 0.40 + 0.07 * cos(t), -1.29, 0.61 + 0.07 * sin(t)) for t in around(6)], Y, 0.02, ink=0.6)
        f.tube("Steel", [(s * 0.37, -0.30, 0.31), (s * 0.39, -0.821, 0.472), (s * 0.33, -1.28, 0.68)], 0.035, low=3, ink=0)


def hull():
    h.thrifty(0.0009)
    root = begin("Flint")
    if f.detail:
        for piece in (sleeve, fork, bones, drawer, luggage, guard):
            piece()
    else:
        simple()
    finish(root)
    if f.detail:
        tag(root)
    h.sides_back()


# --------------------------------------------------------------- its own parts


def sweep(mat, section, half, bow, n=7, crease=40, **kw):
    """A bar across the kart, bent back towards its ends."""
    xs = [-half + 2 * half * i / n for i in range(n + 1)] if f.detail else [-half, 0, half]
    f.form(mat, *f.grid([[(x, y - bow * (x / half) ** 2, z) for y, z in section] for x in xs]), crease=crease, **kw)


def book():
    """Strike Team. An open book of matches with its teeth out. One is missing.
    One has been to a wedding."""
    root = begin("Nose_book")
    bow = 0.15
    back = [(0.012, -0.175), (0.205, -0.175), (0.215, -0.150), (0.055, -0.140), (0.030, -0.100), (0.030, 0.040), (0.012, 0.062), (0.004, 0.050), (0.004, -0.140)]
    sweep("Body.Kit", back if f.detail else back[::2], 0.84, bow, crease=30, ink=0.79 if f.detail else 1)
    sweep("Trim.Kit", [(0.045, -0.135), (0.200, -0.150), (0.206, -0.142), (0.204, -0.092), (0.190, -0.080), (0.055, -0.056)] if f.detail else [(0.045, -0.135), (0.200, -0.146), (0.197, -0.090), (0.055, -0.060)], 0.80, bow, ink=0.6 if f.detail else 0)
    if f.detail:
        sweep("Striker", [(0.165, -0.174), (0.2175, -0.174), (0.2175, -0.152), (0.165, -0.152)], 0.78, bow, ink=0)
    n = 11
    for i in range(n) if f.detail else ():
        x = -0.744 + 1.488 * i / (n - 1)
        y = 0.13 - bow * (x / 0.84) ** 2
        if i == 7:
            f.tube(WOOD, [(x, y, -0.118), (x * 1.01, y + 0.100, -0.116)], 0.028, n=4, curve=1, ink=0.6)
            continue
        used = i == 2
        end = (x * 1.03, y + (0.205 if not used else 0.170), -0.116 + (0.0 if not used else 0.050))
        match((x * 1.012, y + 0.035, -0.117), end, 0.023, "Burnt" if used else "Candy.Head", "Burnt" if used else WOOD, size=1.9, n=9, ink=0.6)
    if not f.detail:
        sweep("Candy.Head", [(0.27, -0.10), (0.36, -0.10), (0.36, -0.03), (0.27, -0.03)], 0.76, bow, ink=0.6)
    for s in SIDES:
        # The staple.
        box("Steel", (s * 0.10, 0.128, -0.052), (0.13, 0.022, 0.022), bevel=0.005, ink=0.6, near=True)
        end = fillet([(-0.045, -0.20), (0.225, -0.20), (0.255, -0.13), (0.09, 0.045), (0.02, 0.115), (-0.045, 0.085)], 0.03, 3)
        cut("Trim.Kit", [(y - bow, z) for y, z in end], (s * 0.845 - 0.014, 0, 0), Y, Z, 0, 0.028, ink=0.79)
    finish(root)


def striker():
    """Striking Distance. The tyre is a striking strip, the rim is cut in flames."""
    root = begin("Wheels_striker")
    if not f.detail:
        tyre("Striker", [(-0.17, 0.31), (-0.14, 0.40), (0.14, 0.40), (0.172, 0.31)], ())
        turn("Rim.Kit", (0, 0, 0), [(0.160, 0.29), (0.176, 0.29)], low=11, ink=0)
        turn("Frame", (0, 0, 0), [(-0.165, 0.32), (-0.16, 0.32)], low=6, ink=0)
        turn("Body.Kit", (0, 0, 0), [(0.176, 0.12), (0.19, 0.12)], low=7, ink=0)
        return finish(root)
    tyre("Striker", [(-0.165, 0.28), (-0.178, 0.335), (-0.140, 0.393), (0.140, 0.393), (0.178, 0.335), (0.170, 0.285)], [(-0.178, 0.335), (-0.140, 0.393), (0.140, 0.393), (0.178, 0.335)], n=42, ink=0.79)
    # Grains, in the pattern that every striking strip has.
    for i, t in enumerate(around(22)):
        for x in (-0.095, 0.0, 0.095) if i % 2 else (-0.047, 0.047):
            c = Vector((x, 0.392 * cos(t), 0.392 * sin(t)))
            o, along = Vector((0, cos(t), sin(t))), Vector((0, -sin(t), cos(t)))
            k = [c + X * a + along * b for a, b in ((0.034, 0), (0, 0.034), (-0.034, 0), (0, -0.034))]
            tip = [p + o * 0.009 + (c - p) * 0.25 for p in k]
            f.form("Paper.Dot", k + tip, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], ink=0)
    # A long pale scratch where one was lit.
    slab(WOOD, [(x, 0.4015 * cos(a), 0.4015 * sin(a)) for x, a in ((-0.12, 0.9), (-0.085, 0.86), (0.10, 1.30), (0.06, 1.34))], (0, cos(1.1), sin(1.1)), 0.010)
    # Dish and flames.
    ring("Rim.Kit", (0, 0, 0), [(0.160, 0.296), (0.188, 0.290), (0.188, 0.262), (0.05, 0.245)], n=42, shut=False, ink=0)
    turn("Bore", (0, 0, 0), [(0.045, 0.25), (0.055, 0.25)], n=24, ink=0)
    n, tongues = 0, []
    for t in around(6, 0.2):
        for r, k in ((0.085, -0.30), (0.150, -0.20), (0.205, 0.02), (0.256, 0.36), (0.195, 0.34), (0.150, 0.36), (0.105, 0.42)):
            tongues.append((r * cos(t + k), r * sin(t + k)))
    cut("Rim.Kit", flow(tongues, 2), (0, 0, 0), Y, Z, 0.125, 0.148, ink=0)
    turn("Horn", (0, 0, 0), [(0.13, 0.100), (0.165, 0.100)], n=28, ink=0.5)
    turn("Candy.Head", (0, 0, 0), [(0.160, 0.066), (0.195, 0.062), (0.222, 0.034)], n=22, crease=80, ink=0.4)
    turn("Frame", (0, 0, 0), [(-0.150, 0.300), (-0.144, 0.300)], n=24, ink=0)
    ring("Rim.Kit", (0, 0, 0), [(-0.150, 0.215), (-0.162, 0.200), (-0.162, 0.13)], n=22, shut=False, ink=0)
    finish(root)


def cracker():
    """Short Fuse. Seven firecrackers left over from New Year, and a fuse that is
    taking its time."""
    root = begin("Engine_cracker")
    c = Z * 0.135
    r = 0.092
    spots = [(0, 0)] + [(0.188 * cos(t), 0.188 * sin(t)) for t in around(6, 0.52)]
    for i, (x, z) in enumerate(spots):
        o = c + X * x + Z * z
        y0 = -0.235 - 0.022 * (i % 3)
        if not f.detail:
            if i % 2 or not i:
                turn("Body.Kit" if i else "Rim.Kit", o, [(y0, r * 1.25), (0.17, r * 1.25)], "Y", low=5, ink=0.8)
            continue
        turn("Body.Kit" if i % 2 else "Rim.Kit", o, [(y0, r), (0.18, r)], "Y", 22, ink=0.7 if i else 0)
        ring("Paper", o, [(y0 - 0.004, r * 0.99), (y0 - 0.004, r * 0.66)], "Y", n=22, shut=False, ink=0)
        turn("Card", o, [(y0 - 0.001, r * 0.68), (y0 + 0.004, r * 0.68)], "Y", 14, ink=0)
        if i:
            f.tube("Tar", [o + Y * y0, o + Y * (y0 - 0.055) - (X * x + Z * z) * 0.35, c + Y * -0.345 + (X * x + Z * z) * 0.12], 0.013, n=4, curve=2, ink=0)
    if f.detail:
        # A paper band with a price that has been crossed out.
        way = around(6, 0.52)
        for y0, y1, mat in ((-0.13, 0.03, "Paper"), (-0.105, 0.005, "Trim.Kit")):
            grow = 0.004 if mat == "Trim.Kit" else 0
            pts = []
            for t in way:
                for k in (-0.5, 0, 0.5):
                    d = X * cos(t) + Z * sin(t)
                    e = X * cos(t + k) + Z * sin(t + k)
                    pts.append(c + d * 0.188 + e * (r + 0.008 + grow))
            f.form(mat, *f.grid([[p + Y * y for p in pts] for y in (y0, y1)]), crease=50, ink=0.5 if not grow else 0)
    # The long fuse climbs over the top.
    line = [c + Y * -0.345, Vector((0.02, -0.385, 0.235)), Vector((-0.03, -0.355, 0.385)), Vector((0.02, -0.270, 0.460))]
    f.tube("Tar", line, 0.019, n=6, low=3, curve=3 if f.detail else 1, ink=0.6)
    box("Frame", (0, -0.02, -0.105), (0.40, 0.30, 0.085), top=(0.9, 0.9), bevel=0.012, ink=0.7)
    finish(root)
    tip = Vector((0.02, -0.262, 0.468))
    spark = begin("Engine_crackerSpark", tip, root)
    w.motion(spark, "spin", axis=[0, 1, 0], idle=7, rev=22)
    star = lambda a, b, k=6: [((a if i % 2 else b) * cos(t) * (1 if i % 4 else 0.8), (a if i % 2 else b) * sin(t)) for i, t in enumerate(around(2 * k, 0.2))]
    cut("Lamp.Flame", star(0.050, 0.120, 7 if f.detail else 4), tip, X, Z, -0.006, 0.006, ink=0.7)
    cut("Lamp.Spark", star(0.028, 0.066), tip, X, Z, -0.012, 0.012, ink=0, near=True)
    finish(spark)


def sparklers():
    """Party Trick. Two sparklers. They light up when you do."""
    root = begin("Exhaust_sparkler")
    ways = []
    for s in SIDES:
        o = Vector((s * 0.165, 0.055, 0.01))
        d = Vector((s * 0.10, -1, 0.30)).normalized()
        ways.append((s, o, d))
        turn("Body.Kit", o, [(-0.02, 0.070), (0.060, 0.098), (0.105, 0.098)][:: 1 if f.detail else 2], d, 28, 7, ink=0.79 if f.detail else 1)
        turn("Trim.Kit", o, [(0.095, 0.106), (0.125, 0.106)], d, 28, ink=0, near=True)
        turn("Bore", o, [(0.120, 0.080), (0.127, 0.080)], d, 20, ink=0, near=True)
        f.tube("Steel", [o, o + d * 0.42], 0.013, n=6, low=3, curve=1, ink=0.5 if f.detail else 0)
        f.tube("Lug", [o + d * 0.17, o + d * 0.21, o + d * 0.36, o + d * 0.39], [0.018, 0.034, 0.032, 0.014], n=7 if f.detail else 4, low=4, curve=1, ink=0.6)
    box("Frame", (0, 0.055, 0.0), (0.34, 0.085, 0.095), bevel=0.012, ink=0.6)
    finish(root)
    for s, o, d in ways:
        tip = o + d * 0.385
        burst = begin("Exhaust_sparkler" + "LR"[s < 0], tip, root)
        w.motion(burst, "puff", axis=[1, 1, 1], rest=0.42)
        a, u, v = frame(d)
        for k, (p, q) in enumerate(((u, v), (u, a), (v, a)) if f.detail else ((u, v),)):
            m = 8 if f.detail else 4
            line = [((0.085 if i % 2 else (0.215 if i % 4 else 0.165)) * cos(t), (0.085 if i % 2 else (0.215 if i % 4 else 0.165)) * sin(t)) for i, t in enumerate(around(2 * m, 0.3 * k))]
            cut("Lamp.Flame", line, tip, p, q, -0.005, 0.005, ink=0.7)
        turn("Lamp.Spark", tip, [(-0.055, 0.02), (-0.03, 0.055), (0.03, 0.055), (0.055, 0.02)], d, 12, crease=80, ink=0, near=True)
        finish(burst)


def paper_flame():
    """Fake It. A flame, cut out of paper with the good scissors."""
    root = begin("Tail_flame")
    lean = Vector((0, -0.30, 0.95)).normalized()
    out = Vector((0, -0.95, -0.30)).normalized()
    o = Vector((0, 0.02, -0.02))
    for s in SIDES:
        # Two matches carry it. Head down, for safety.
        a, b = Vector((s * 0.24, 0.08, -0.38)), Vector((s * 0.30, 0.0, 0.10))
        f.tube(WOOD, [a + (b - a) * 0.12, b], 0.042, n=4, low=3, curve=1, ink=0.79 if f.detail else 0)
        d = (a - b).normalized()
        turn("Candy.Head", a + d * -0.035, [(-0.075, 0.034), (-0.04, 0.058), (0.0, 0.060), (0.035, 0.050)], d, 16, 5, crease=80, ink=0.7, near=True)
    f.tube("Steel", [(-0.36, 0.085, 0.045), (0.36, 0.085, 0.045)], 0.026, n=7, low=3, curve=1, ink=0.6 if f.detail else 0)
    half = [(0.0, -0.06), (0.36, -0.075), (0.66, -0.02), (0.80, 0.13), (0.82, 0.36), (0.68, 0.20), (0.58, 0.19), (0.545, 0.44), (0.42, 0.24), (0.31, 0.23), (0.235, 0.39), (0.13, 0.33), (0.0, 0.535)]
    shape = half + [(-x * (1.0 if i % 3 else 0.97), z * (0.94 if i % 2 else 1.04)) for i, (x, z) in reversed(list(enumerate(half[1:-1], 1)))]
    # From afar it keeps every tongue and every gap, and only loses the curves.
    k = len(shape)
    line = flow(shape, 3) if f.detail else [shape[i] for i in (0, 2, 4, 6, 7, 9, 10, 11, 12, k - 11, k - 10, k - 9, k - 7, k - 6, k - 4, k - 2)]
    folds = [-0.62, -0.42, -0.21, 0.0, 0.21, 0.42, 0.62] if f.detail else [0.0]
    def curl(p):
        """Paper never stays flat: the ends come round."""
        return Vector(p) + Y * 0.20 * (p[0] / 0.8) ** 2
    def sheet(mat, line, d, size=1.0, **kw):
        """Drawn sideways, so that the folds run up the paper."""
        cut(mat, [(z, x) for x, z in line], o + out * d, lean, X, -0.009, 0.009, bend=curl, folds=[q * size for q in folds], crease=40, **kw)
    sheet("Body.Kit", line, 0.0, ink=1, far=False)
    finish(root)
    for i, (mat, size, dz, d, angle, beat) in enumerate((("Candy.Flame", 0.74, 0.0, 0.062, 0.05, 12), ("Trim.Kit", 0.47, 0.0, 0.122, 0.08, 15))):
        hinge = o + lean * -0.03 + out * d
        leaf = begin("Tail_flame" + "Mid Core".split()[i], hinge, root)
        w.motion(leaf, "flap", axis=[1, 0, 0], angle=angle, beat=beat)
        inner = [(x * size, z * size * (1.0 if i else 1.02) + dz) for x, z in line]
        sheet(mat, inner, d, size, ink=0.7 if f.detail else 0)
        if i and f.detail:
            # The fold down the middle, and where the scissors slipped.
            slab("Candy.Flame", [o + out * (d + 0.010) + X * x + lean * z for x, z in ((-0.004, -0.02), (0.004, -0.02), (0.003, 0.17), (-0.003, 0.17))], out, 0.002)
            slab("Paper", [o + out * (d + 0.010) + X * x + lean * z for x, z in ((-0.20, 0.00), (-0.09, 0.03), (-0.10, 0.075), (-0.21, 0.045))], out, 0.003)
        finish(leaf)


def build():
    hull()
    book()
    striker()
    cracker()
    sparklers()
    paper_flame()
