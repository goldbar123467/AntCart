"""Tape Deck 90 and the parts it was built with. Owner of this file: the body shop.

A portable cassette recorder, thrown out after a break-up. It only plays break-up
songs. Broad and square where the Razor GT is a wedge: a slab with soft corners,
two big tape reels turning over the front wheels, VU meters for tail lamps and
the carrying handle for a roll bar.

The sockets follow the same rules as on the Razor GT (see works_razor.py and
kartSockets.json), so every part of the bench fits, and the five parts below fit
every other kart. What the hull keeps clear for them:

  nose     everything ahead of y = 1.06
  engine   |x| < 0.42 from the seat to the back plate, above z = 0.37
  exhaust  behind y = -1.125. The coiled cord hangs at z = 0.17
  tail     above z = 0.87, over the shoulders. Feet stand at (+-0.24, -0.90, 0.54)
"""

from math import cos, pi, sin, tau

import inkform as f
import workforms as h
import works as w
from inkform import SIDES, begin, box, finish, ribbon, slab
from mathutils import Vector
from works_bench import X, Y, Z, around, cut, disc, frame, ring, turn, tyre
from works_bench import rounded as fillet
from works_razor import both, lathe, loft, trap, tube

FOAM = "Cloth.Foam"
TAPE = "Candy.Ferro"
PAINTS = {
    "Body.Tape": "14bcc6", "Trim.Tape": "fff1d8", "Rim.Tape": "ff7a33", FOAM: "ff7a33", TAPE: "8a4526",
    "Lamp.Meter": "ffd069", "Lens.Window": "7fe3ff", "Candy.Rec": "ff2a4d", "Chrome.Dial": "e6ecff",
}
B, T, R = "Body.Tape", "Trim.Tape", "Rim.Tape"


def box2(a, b, r=0.02, k=3):
    """A rounded rectangle as an outline, from corner a to corner b."""
    return fillet([(a[0], a[1]), (b[0], a[1]), (b[0], b[1]), (a[0], b[1])], r, k)


def heart(size, at=(0, 0), half=0):
    """One half of a broken heart. The crack is the same zigzag for both."""
    crack = [(0.0, 0.46), (0.10, 0.22), (-0.10, 0.02), (0.08, -0.20), (0.0, -0.62)]
    side = [(0.30, 0.66), (0.58, 0.60), (0.70, 0.30), (0.56, -0.05)]
    line = crack[::-1] + side if half > 0 else crack + [(-x, y) for x, y in reversed(side)]
    return [(at[0] + x * size + half * 0.05 * size, at[1] + y * size) for x, y in line]


def hub(center, normal, r, ringed="Trim.Kit", teeth=6, n=14):
    """The toothed hole of a cassette, seen from outside."""
    turn("Bore", center, [(0, r), (0.004, r)], normal, n, ink=0, near=True)
    a, u, v = frame(normal)
    for t in around(teeth):
        d = u * cos(t) + v * sin(t)
        slab(ringed, [Vector(center) + d * q + d.cross(a) * p for q, p in ((r * 0.98, -r * 0.17), (r * 0.98, r * 0.17), (r * 0.56, r * 0.13), (r * 0.56, -r * 0.13))], a, 0.009, near=True)


# ---------------------------------------------------------------------- hull


def top(x, y, lift=0.0):
    """A point on the lid of the recorder."""
    n = Vector((0, 0.259, 0.966))
    return Vector((x, y, 0.505 + (0.90 - y) * 0.268)) + n * lift


def lid():
    """The front half: the recorder itself, with the cassette on top."""
    def shell(y, half, z0, z1, r):
        return y, trap(half, z0, z1, 0.985), [0.05, 0.05, r, r]
    loft(B, [shell(1.062, 0.375, 0.275, 0.400, 0.05), shell(1.040, 0.425, 0.240, 0.445, 0.075), shell(0.900, 0.450, 0.215, 0.505, 0.075), shell(0.340, 0.470, 0.215, 0.655, 0.075)], k=3, bevel=0.012)
    n = Vector((0, 0.259, 0.966))
    slab("Frame", [top(x, y, 0.004) for x, y in box2((-0.385, 0.405), (0.385, 0.800), 0.035)], n, 0.012, ink=0.79)
    slab(R, [top(x, y, 0.018) for x, y in box2((-0.350, 0.425), (0.350, 0.782), 0.025)], n, 0.006, ink=0.4)
    slab(T, [top(x, y, 0.0225) for x, y in ((-0.350, 0.752), (0.350, 0.752), (0.350, 0.770), (-0.350, 0.770))], n, 0.004, near=True)
    f.decal("Number", [top(x, y, 0.024) for x, y in ((0.215, 0.755), (-0.215, 0.755), (-0.215, 0.425), (0.215, 0.425))], on=R)
    for s in SIDES:
        hub(top(s * 0.285, 0.590, 0.0245), n, 0.054, T, n=14)
        h.bolts("Steel", [top(s * 0.367, y, 0.016) for y in (0.424, 0.782)], n, 0.012, 0.006)
    # Piano keys. One is pressed, and has been since February.
    slab("Bore", [top(x, y, 0.001) for x, y in box2((-0.345, 0.845), (0.345, 0.985), 0.02, 2)], n, 0.004, ink=0)
    for i in range(6):
        x = -0.285 + i * 0.114
        down = 0.022 if i == 3 else 0.0
        mat = "Candy.Rec" if i == 0 else T
        c = top(x, 0.915, 0.018 - down)
        box(mat, c, (0.100, 0.118, 0.050), top=(0.90, 0.86), shift=(0, -0.004), rot=(-0.262, 0, 0), bevel=0.010, ink=0)
        m = lambda a, b: top(x + a, 0.915 + b, 0.0455 - down)
        signs = {0: [[(0.016 * cos(t), 0.016 * sin(t)) for t in around(8)]], 1: [[(0.02, -0.018), (0.02, 0.018), (-0.014, 0)]],
                 2: [[(-0.018, -0.016), (0.018, -0.016), (0.018, 0.016), (-0.018, 0.016)]], 3: [[(-0.018, -0.02), (0.022, 0), (-0.018, 0.02)]],
                 4: [[(-0.024, -0.016), (0.0, 0), (-0.024, 0.016)], [(0.0, -0.016), (0.024, 0), (0.0, 0.016)]], 5: [[(-0.016, -0.016), (-0.006, -0.016), (-0.006, 0.016), (-0.016, 0.016)], [(0.006, -0.016), (0.016, -0.016), (0.016, 0.016), (0.006, 0.016)]]}
        for poly in signs[i]:
            slab("Paper" if i == 0 else "Bore", [m(-a, b) for a, b in poly], n, 0.003, near=True)
    # Head lamps and the flange for the nose.
    for s in SIDES:
        lathe("Frame", (s * 0.315, 1.030, 0.350), [(0, 0.062), (0.040, 0.062)], "Y", ink=0.6)
        lathe("Lamp.Kart", (s * 0.315, 1.030, 0.350), [(0.03, 0.048), (0.046, 0.044)], "Y", ink=0, near=True)
    lathe("Lug", (0, 0.99, 0.26), [(0, 0.115), (0.085, 0.115)], "Y", ink=0.5)


def cockpit():
    f.plan("Frame", f.mirror([(0.42, 0.95), (0.44, 0.34), (0.70, 0.26), (0.70, -0.30), (0.42, -0.36), (0.42, -1.10)]), 0.115, 0.185, bevel=0.018, ink=0.79)
    for s in SIDES:
        # Broad sills, as calm as a wall. The decal goes here.
        def cut_(y, x0, x1, z0, z1, r):
            quad = [(x0, z0), (x1, z0), (x1 - 0.022, z1), (x0, z1)]
            return y, [(s * a, b) for a, b in (quad if s > 0 else quad[::-1])], r
        loft(B, [cut_(0.300, 0.385, 0.725, 0.235, 0.470, 0.05), cut_(0.262, 0.350, 0.775, 0.200, 0.505, 0.06), cut_(-0.262, 0.350, 0.775, 0.200, 0.525, 0.06), cut_(-0.300, 0.385, 0.735, 0.235, 0.490, 0.05)], k=2, bevel=0.010)
        f.decal("Side", [(s * 0.80, y, z) for y, z in ((-s * 0.245, 0.250), (s * 0.245, 0.250), (s * 0.245, 0.475), (-s * 0.245, 0.475))], on=B, steps=(1, 3), fit=False)
        box(T, (s * 0.768, 0, 0.225), (0.030, 0.46, 0.026), bevel=0.006, ink=0, near=True)
        # Axles under the shoulders.
        tube("Frame", [(s * 0.30, 0.683, 0.30), (s * 0.60, 0.683, 0.30)], 0.045, curve=1, ink=0)
        tube("Frame", [(s * 0.30, -0.750, 0.40), (s * 0.55, -0.750, 0.40)], 0.050, curve=1, ink=0)
        # Sockets for ears and microphone, never used for either again.
        for y in (0.13, 0.215) if s > 0 else ():
            lathe("Steel", (0.70, y, 0.508), [(0, 0.026), (0.016, 0.026)], "Z", ink=0, near=True)
            lathe("Bore", (0.70, y, 0.508), [(0.01, 0.015), (0.018, 0.015)], "Z", ink=0, near=True)
    # Dashboard: a tape counter and two knobs.
    box("Frame", (0, 0.335, 0.655), (0.80, 0.075, 0.125), top=(0.94, 0.8), bevel=0.022, ink=0.79)
    look = Vector((0, -1, 0.18)).normalized()
    slab("Bore", [(x, 0.296, 0.672 + z) for x, z in box2((-0.095, -0.028), (0.095, 0.028), 0.01, 1)], look, 0.006, near=True)
    for i in (-1, 0, 1):
        slab("Paper", [(i * 0.056 + x, 0.292, 0.672 + z) for x, z in ((-0.022, -0.021), (0.022, -0.021), (0.022, 0.021), (-0.022, 0.021))], look, 0.006, near=True)
    for s in SIDES:
        lathe("Horn", (s * 0.225, 0.305, 0.672), [(0, 0.036), (0.034, 0.032)], look, ink=0.5, near=True)
    # The seat is an ear pad of the old headphones.
    box("Tar", (0, -0.12, 0.34), (0.62, 0.66, 0.16), bevel=0.02, ink=0.5)
    back = Vector((0, -1, 0.24)).normalized()
    c = Vector((0, -0.455, 0.715))
    lathe("Tar", c, [(0.030, 0.285), (0.085, 0.285), (0.105, 0.245)], back, ink=0.79)
    lathe(FOAM, c, [(-0.055, 0.17), (-0.040, 0.225), (0.0, 0.262), (0.035, 0.262)], back, crease=80, ink=0.79)
    ringed = c + back * 0.105
    lathe("Steel", ringed, [(-0.01, 0.155), (0.016, 0.155), (0.022, 0.140)], back, ink=0, near=True)
    a, u, v = frame(back)
    for half in SIDES:
        slab("Candy.Rec", [ringed + back * 0.024 + X * x + X.cross(back) * -y for x, y in heart(0.125, half=half)], back, 0.004, near=True)


def shoulders():
    """Square and broad, over the rear wheels. Their backs carry the VU meters."""
    cy, cz, r = -0.75, 0.40, 0.445
    n = 8 if f.detail else 4
    for s in SIDES:
        arch = [(cy + r * cos(t), cz + r * sin(t)) for t in (pi * (0.915 - 0.80 * i / n) for i in range(n + 1))]
        crown = fillet([(-0.345, 0.60), (-0.345, 0.868), (-1.215, 0.868), (-1.215, 0.52)], [0.01, 0.09, 0.10, 0.01], 3)[1:]
        f.side(B, [(y, z, 0.228) for y, z in crown + arch], x=s * 0.672, bevel=0.034, steps=2)
        # Light strip and meter.
        tilt = Vector((0, -1, 0.0))
        c = Vector((s * 0.672, -1.222, 0.715))
        slab("Frame", [c + X * x + Z * z for x, z in box2((-0.185, -0.100), (0.185, 0.100), 0.030, 3)], tilt, 0.020, ink=0.79)
        slab("Lamp.Meter", [c + X * x + Z * z + Y * -0.021 for x, z in box2((-0.160, -0.052), (0.160, 0.082), 0.018, 2)], tilt, 0.003)
        slab("Stop.Kart", [c + X * x + Z * z + Y * -0.021 for x, z in box2((-0.160, -0.086), (0.160, -0.062), 0.008, 1)], tilt, 0.006)
        o = c + Z * -0.052 + Y * -0.025
        for i in range(7):
            t = pi * (0.76 - 0.52 * i / 6)
            d = X * cos(t) + Z * sin(t)
            p = d.cross(tilt)
            hot = i > 4
            slab("Stop.Kart" if hot else "Bore", [o + d * q + p * k for q, k in ((0.092, -0.005), (0.092, 0.005), (0.120, 0.005), (0.120, -0.005))], tilt, 0.002, near=True)
        d = Vector((0.42 if s > 0 else -0.30, 0, 0.90)).normalized()
        p = d.cross(tilt)
        slab("Bore", [o + d * q + p * k for q, k in ((0.0, -0.008), (0.0, 0.008), (0.112, 0.003), (0.112, -0.003))], tilt, 0.004, near=True)
        turn("Bore", o, [(0, 0.020), (0.006, 0.020)], tilt, 10, ink=0, near=True)
        # The carrying handle turns in these.
        lathe("Horn", (s * 0.445, -0.505, 0.800), [(-0.050, 0.058), (0.0, 0.058), (0.012, 0.046)], (-s, 0, 0), ink=0, near=True)
        # Rubber foot on each shoulder, for standing it upright.
        for y in (-0.47, -1.06):
            box("Tar", (s * 0.80, y, 0.872), (0.10, 0.085, 0.030), top=(0.80, 0.80), bevel=0, ink=0.5, near=True)


def handle():
    """The carrying handle keeps the driver's neck company."""
    path = [(0.418, -0.505, 0.800), (0.430, -0.560, 1.020), (0.425, -0.590, 1.150), (0.375, -0.605, 1.208), (0.27, -0.608, 1.220)]
    whole = path + [(-x, y, z) for x, y, z in reversed(path)]
    ribbon("Steel", whole, [0.085] * len(whole), 0.026, up=(0, 1, 0), curve=2 if f.detail else 1, ink=0.79)
    if f.detail:
        f.form(T, *f.grid([[(x, -0.608 + 0.062 * fat * cos(t), 1.220 + 0.036 * fat * sin(t)) for t in around(12)] for x, fat in ((-0.29, 0.75), (-0.27, 1), (0.27, 1), (0.29, 0.75))]), crease=50, ink=0.79)
        for i in range(3):
            f.form("Tar", *f.grid([[(x, -0.608 + 0.066 * cos(t), 1.220 + 0.040 * sin(t)) for t in around(12)] for x in (-0.175 + i * 0.16, -0.145 + i * 0.16)]), crease=50, ink=0)


def backside():
    """The battery side: deck, back plate, and the cord of the headphones."""
    box("Frame", (0, -0.80, 0.33), (0.86, 0.70, 0.085), bevel=0.014, ink=0.5)
    for s in SIDES:
        # Posts with a pad each, for the feet of whatever stands on the back.
        box("Lug", (s * 0.24, -0.90, 0.45), (0.10, 0.10, 0.17), top=(0.85, 0.85), bevel=0.010, ink=0.6)
        # Two batteries, installed the wrong way round.
        lathe("Horn", (s * 0.385, -0.45, 0.435), [(0, 0.046), (0.13, 0.046)], (0, -1, 0), n=8, ink=0, near=True)
        lathe("Block", (s * 0.385, -0.58, 0.435), [(0, 0.046), (0.34, 0.046)], (0, -1, 0), n=8, ink=0, near=True)
    slab(B, [(x, -1.108, z) for x, z in box2((-0.425, 0.185), (0.425, 0.530), 0.060, 4)], (0, -1, 0), 0.020, ink=0.79, bevel=0.010)
    slab("Lug", [(x, -1.130, z) for x, z in box2((-0.255, 0.245), (0.255, 0.480), 0.040, 2)], (0, -1, 0), 0.008, ink=0.6)
    y, z = -1.215, 0.170
    coiled(FOAM, (-0.50, y, z), (0.44, y, z), 0.055, 15)
    # One end goes in, the other has not been plugged into anybody for a while.
    h.cable(FOAM, [(0.43, y, z), (0.52, y + 0.01, z + 0.02), (0.55, y + 0.06, z + 0.09), (0.50, -1.10, 0.27)], 0.017, n=6, curve=2, near=False)
    h.cable(FOAM, [(-0.49, y, z), (-0.57, y - 0.01, z), (-0.62, y - 0.03, z - 0.02)], 0.017, n=6, curve=2)
    d = Vector((-0.92, -0.35, -0.12)).normalized()
    p = Vector((-0.61, y - 0.028, z - 0.018))
    lathe("Tar", p, [(0, 0.026), (0.075, 0.032), (0.085, 0.022)], d, ink=0.6, near=True)
    lathe("Horn", p, [(0.08, 0.016), (0.125, 0.016), (0.130, 0.011), (0.150, 0.015), (0.165, 0.003)], d, ink=0.5, near=True)
    for s in SIDES:
        box("Tar", (s * 0.30, y + 0.055, z + 0.01), (0.045, 0.16, 0.06), bevel=0.010, ink=0.5, near=True)


def coiled(mat, a, b, radius, turns, n=10):
    """A tight telephone cord: slanting bulges, wound close, over a dark core that
    draws the line in each groove."""
    a, b = Vector(a), Vector(b)
    axis, u, v = frame(b - a)
    pitch = (b - a).length / turns
    lathe("Frame", a - axis * 0.01, [(0, radius * 0.76), ((b - a).length + 0.01, radius * 0.76)], axis, n=9, ink=1.1)
    rows = []
    for i in range(2 * turns + 1):
        r = radius * (1.0 if i % 2 else 0.70)
        rows.append([a + axis * (pitch * (i / 2 + 0.42 * cos(t))) + (u * cos(t) + v * sin(t)) * r for t in around(n)])
    f.form(mat, *f.grid(rows), crease=85, ink=0)


def reel(root, s):
    """A whole reel of tape for a mudguard. It turns, slowly at first."""
    a = Vector((s * 0.12, -0.20, 1)).normalized()
    c = Vector((s * 0.705, 0.683, 0.688))
    part = begin("TapeReel" + ("L" if s > 0 else "R"), c, root)
    w.motion(part, "spin", axis=[-s * v for v in a], idle=0.9, rev=9)
    if not f.detail:
        turn(TAPE, c, [(0, 0.27), (0.075, 0.27)], a, low=9)
        turn(R, c, [(0.075, 0.235), (0.086, 0.235)], a, low=9, ink=0)
        return finish(part)
    _, u, v = frame(a)
    turn(T, c, [(0, 0.288), (0.012, 0.288)], a, 33, ink=0.79)
    turn(TAPE, c, [(0.012, 0.236), (0.078, 0.236)], a, 26, ink=0)
    # Three windows, as on every reel in every film about spies.
    holes = []
    for t in around(3, 0.4):
        arc = [(r * cos(t + k), r * sin(t + k)) for r, ks in ((0.232, (-0.42, -0.21, 0, 0.21, 0.42)), (0.112, (0.34, 0, -0.34))) for k in ks]
        holes.append(fillet(arc, 0.030, 2))
    cut(R, disc(0.280, 28), c, u, v, 0.078, 0.092, holes=holes, ink=0)
    ring(T, c, [(0.074, 0.270), (0.074, 0.292), (0.0985, 0.292), (0.0985, 0.274), (0.090, 0.272)], a, n=33, shut=False, ink=0.79)
    turn("Steel", c, [(0.09, 0.070), (0.112, 0.070), (0.120, 0.060)], a, 16, ink=0)
    for t in around(3, 0.4 + pi / 3):
        d = u * cos(t) + v * sin(t)
        slab("Bore", [c + a * 0.121 + d * q + d.cross(a) * p for q, p in ((0.030, -0.009), (0.030, 0.009), (0.064, 0.009), (0.064, -0.009))], a, 0.002, near=True)
    turn("Horn", c, [(0.11, 0.024), (0.140, 0.020)], a, 8, ink=0.5)
    finish(part)


def reel_arms():
    for s in SIDES:
        box("Steel", (s * 0.425, 0.683, 0.605), (0.085, 0.13, 0.075), bevel=0.014, ink=0.6)
        tube("Steel", [(s * 0.42, 0.683, 0.625), (s * 0.56, 0.683, 0.660), (s * 0.705, 0.683, 0.672)], 0.022, n=7, curve=1, ink=0.6)
        lathe("Lug", (s * 0.705, 0.683, 0.655), [(0, 0.055), (0.03, 0.055)], (s * 0.12, -0.20, 1), ink=0, near=True)


def simple():
    """The distant model out of plain blocks."""
    f.side(B, [(1.06, 0.26, 0.41), (1.06, 0.42, 0.41), (0.90, 0.505, 0.45), (0.34, 0.655, 0.46), (0.34, 0.21, 0.46)])
    slab(T, [top(x, y, 0.02) for x, y in ((-0.35, 0.42), (0.35, 0.42), (0.35, 0.98), (-0.35, 0.98))], (0, 0.259, 0.966), 0.008)
    box("Frame", (0, -0.35, 0.24), (1.36, 1.24, 0.24), bevel=0, ink=0)
    lathe(FOAM, (0, -0.47, 0.72), [(0, 0.27), (0.08, 0.27)], (0, -1, 0.24), low=7, ink=0.8)
    handle()
    for s in SIDES:
        box(B, (s * 0.565, 0, 0.36), (0.42, 0.60, 0.32), bevel=0)
        f.side(B, [(-0.345, 0.58, 0.228), (-0.345, 0.868, 0.228), (-1.215, 0.868, 0.228), (-1.215, 0.52, 0.228), (-1.05, 0.70, 0.228), (-0.45, 0.70, 0.228)], x=s * 0.672)
        slab("Lamp.Meter", [(s * 0.672 + x, -1.235, 0.715 + z) for x, z in ((-0.16, -0.04), (0.16, -0.04), (0.16, 0.08), (-0.16, 0.08))], (0, -1, 0), 0.012)
        slab("Stop.Kart", [(s * 0.672 + x, -1.235, 0.715 + z) for x, z in ((-0.16, -0.10), (0.16, -0.10), (0.16, -0.05), (-0.16, -0.05))], (0, -1, 0), 0.012)
    box(B, (0, -1.108, 0.355), (0.85, 0.04, 0.345), bevel=0)
    box(FOAM, (0, -1.215, 0.17), (1.0, 0.08, 0.08), bevel=0)


def hull():
    h.thrifty()
    root = begin("Tape")
    if f.detail:
        for piece in (lid, cockpit, shoulders, handle, backside, reel_arms):
            piece()
    else:
        simple()
    finish(root)
    both(lambda s: reel(root, s))
    h.sides_back()


# --------------------------------------------------------------- its own parts


def dial():
    """Mixed Signals. The tuning dial of a radio, glowing from end to end, with a
    fat knob for a wing tip on either side. It is between two stations."""
    root = begin("Nose_dial")
    def sweep(x):
        return 0.27 - 0.13 * abs(x / 0.80) ** 2
    xs = [-0.78 + 1.56 * i / 7 for i in range(8)] if f.detail else [-0.78, 0, 0.78]
    section = fillet([(0.0, -0.165), (0.150, -0.165), (0.150, -0.030), (0.085, 0.010), (0.0, 0.010)], 0.022, 1) if f.detail else [(0.0, -0.165), (0.15, -0.165), (0.12, 0.01), (0, 0.01)]
    rows = lambda pts: f.grid([[(x, sweep(x) + y - 0.11, z) for y, z in pts] for x in xs])
    f.form("Body.Kit", *rows(section), crease=40)
    face = lambda x, z, out=0.0: Vector((x, sweep(x) + 0.0415 + out, z))
    edge = [-0.72 + 1.44 * i / 8 for i in range(9)] if f.detail else [-0.72, 0, 0.72]
    def strip(mat, z0, z1, out, **kw):
        f.form(mat, *f.grid([[face(x, z0, 0), face(x, z1, 0), face(x, z1, out), face(x, z0, out)] for x in edge]), crease=30, **kw)
    strip("Frame", -0.152, -0.036, 0.010, ink=0.5 if f.detail else 0)
    strip("Lamp.Meter", -0.140, -0.048, 0.014, ink=0)
    for i in range(23) if f.detail else ():
        x = -0.68 + 1.36 * i / 22
        tall = 0.040 if i % 4 == 0 else 0.020
        slab("Bore", [face(x + a, z, 0.0155) for a, z in ((-0.005, -0.052), (0.005, -0.052), (0.005, -0.052 - tall), (-0.005, -0.052 - tall))], (0, 1, 0), 0.0025)
    x = -0.24
    slab("Stop.Kart", [face(x + a, z, 0.016) for a, z in ((-0.011, -0.158), (0.011, -0.158), (0.011, -0.030), (-0.011, -0.030))], (0, 1, 0), 0.008, near=True)
    for s in SIDES:
        c = Vector((s * 0.775, sweep(0.775) - 0.045, -0.078))
        if f.detail:
            # A ribbed knob: every second point of the ring stands back.
            pts = [((0.128 if i % 2 else 0.116) * cos(t), (0.128 if i % 2 else 0.116) * sin(t)) for i, t in enumerate(around(26))]
            cut("Trim.Kit", pts, c, Y, Z, 0.0 if s > 0 else -0.085, 0.085 if s > 0 else 0.0, ink=0.79, crease=25)
        else:
            turn("Trim.Kit", c, [(0, 0.125), (0.085, 0.125)], (s, 0, 0), low=7)
        turn("Rim.Kit", c, [(0.08, 0.094), (0.096, 0.094), (0.102, 0.084)], (s, 0, 0), 30, 7, ink=0, near=True)
        slab("Bore", [c + X * s * 0.103 + Y * a + Z * b for a, b in ((-0.008, 0.02), (0.008, 0.02), (0.008, 0.082), (-0.008, 0.082))], X, 0.002, near=True)
        # The stalks reach back to the bulkhead.
        f.tube("Steel", [(s * 0.075, -0.02, -0.01), (s * 0.16, 0.10, -0.04), (s * 0.24, 0.17, -0.07)], 0.028, n=7, low=3, curve=2, ink=0.6 if f.detail else 0)
    if f.detail:
        turn("Lug", (0, 0, 0), [(-0.02, 0.10), (0.02, 0.10)], "Y", 20, ink=0.6)
    finish(root)


def reels():
    """Side B. Reels of tape for tyres: a brown pack between two flanges."""
    root = begin("Wheels_reel")
    if not f.detail:
        tyre(TAPE, [(-0.17, 0.31), (-0.15, 0.40), (0.15, 0.40), (0.172, 0.31)], ())
        turn("Trim.Kit", (0, 0, 0), [(0.165, 0.34), (0.178, 0.34)], low=12, ink=0)
        turn("Frame", (0, 0, 0), [(-0.165, 0.32), (-0.16, 0.32)], low=6, ink=0)
        turn("Rim.Kit", (0, 0, 0), [(0.178, 0.13), (0.186, 0.13)], low=7, ink=0)
        return finish(root)
    # The pack, wound in a hurry: one half stands a little higher.
    tyre(TAPE, [(-0.142, 0.30), (-0.142, 0.379), (-0.012, 0.379), (-0.004, 0.388), (0.142, 0.388), (0.142, 0.30)], [(-0.178, 0.335), (-0.178, 0.40), (0.178, 0.40), (0.178, 0.335)], n=42, ink=0.79)
    # Splices, where somebody cut out the good memories.
    for t, mat, wide in ((0.5, "Paper", 0.20), (2.75, "Rim.Kit", 0.13), (4.6, "Paper", 0.13)):
        slab(mat, [(x, 0.3895 * cos(a), 0.3895 * sin(a)) for x, a in ((-0.138, t - wide), (0.138, t - wide + 0.10), (0.138, t + wide + 0.10), (-0.138, t + wide))], (0, cos(t + 0.05), sin(t + 0.05)), 0.007 + wide * 0.03, near=True)
    # Rubber on both flanges, so that it holds the road at all.
    for s in SIDES:
        ring("Tar", (0, 0, 0), [(s * 0.140, 0.375), (s * 0.140, 0.402), (s * 0.172, 0.402), (s * 0.180, 0.390), (s * 0.180, 0.345)], n=40, shut=False, ink=0)
        for t in around(9, 0.17 * s):
            a0, a1 = t - 0.10, t + 0.10
            slab("Lug", [(s * 0.176 if k else s * 0.142, 0.4015 * cos(a), 0.4015 * sin(a)) for k, a in ((0, a0), (1, a0), (1, a1), (0, a1))], (0, cos(t), sin(t)), 0.006, near=True)
    # Outer flange with three windows.
    holes = []
    for t in around(3, 0.5):
        arc = [(r * cos(t + k), r * sin(t + k)) for r, ks in ((0.285, (-0.44, -0.22, 0, 0.22, 0.44)), (0.150, (0.33, 0, -0.33))) for k in ks]
        holes.append(fillet(arc, 0.036, 2))
    cut("Trim.Kit", disc(0.346, 40), (0, 0, 0), Y, Z, 0.158, 0.174, holes=holes, ink=0)
    turn(TAPE, (0, 0, 0), [(0.10, 0.30), (0.112, 0.30)], n=28, ink=0)
    turn("Bore", (0, 0, 0), [(0.112, 0.17), (0.116, 0.17)], n=18, ink=0)
    ring("Rim.Kit", (0, 0, 0), [(0.172, 0.349), (0.186, 0.343), (0.186, 0.318), (0.172, 0.312)], n=40, shut=False, ink=0)
    turn("Rim.Kit", (0, 0, 0), [(0.13, 0.118), (0.186, 0.118), (0.196, 0.106)], n=30, ink=0)
    hub((0.196, 0, 0), (1, 0, 0), 0.072, "Paper", 6, 18)
    # Inside: a plain cream plate, bright enough to see it turn from behind.
    ring("Trim.Kit", (0, 0, 0), [(-0.176, 0.345), (-0.176, 0.12)], n=32, shut=False, ink=0)
    for t in around(3, 0.2):
        arc = [(r * cos(t + k), r * sin(t + k)) for r, ks in ((0.300, (-0.36, 0, 0.36)), (0.170, (0.30, -0.30))) for k in ks]
        cut("Frame", arc, (0, 0, 0), Y, Z, -0.180, -0.174, ink=0)
    turn("Rim.Kit", (0, 0, 0), [(-0.19, 0.12), (-0.17, 0.125)], n=18, ink=0)
    finish(root)


def walkman():
    """Personal Space. A pocket player that hugs itself with its own headphones."""
    root = begin("Engine_walkman")
    back = -0.115
    cut("Body.Kit", box2((-0.215, -0.135), (0.215, 0.335), 0.045, 4), (0, 0.055, 0), X, Z, 0.0, 0.17, bevel=0.016 if f.detail else 0, ink=1, crease=40)
    cut("Chrome.Dial", box2((-0.2175, 0.205), (0.2175, 0.300), 0.03, 2), (0, 0.0545, 0), X, Z, 0.01, 0.1735, ink=0, near=True)
    # Window with the tape in it. The wheel behind the glass is the piece that turns.
    p = lambda x, z, d: Vector((x, back - d, z))
    slab("Frame", [p(x, z, 0.000) for x, z in box2((-0.165, -0.085), (0.165, 0.165), 0.028, 3)], (0, -1, 0), 0.010, ink=0.5 if f.detail else 0)
    slab(TAPE, [p(x, z, 0.010) for x, z in box2((-0.145, -0.065), (0.145, 0.145), 0.018, 2)], (0, -1, 0), 0.002, near=True)
    slab("Paper", [p(x, z, 0.012) for x, z in box2((-0.125, 0.092), (0.125, 0.134), 0.008, 1)], (0, -1, 0), 0.002, near=True)
    turn("Rim.Kit", p(-0.072, 0.012, 0.010), [(0, 0.052), (0.010, 0.052)], (0, -1, 0), 16, ink=0, near=True)
    hub(p(-0.072, 0.012, 0.020), (0, -1, 0), 0.032, "Paper", 6, 12)
    for i, mat in enumerate(("Paper", "Paper", "Candy.Rec")):
        box(mat, (-0.075 + i * 0.075, -0.03, 0.345), (0.058, 0.070, 0.036), bevel=0.008, ink=0.5, near=True)
    # Orange foam on both ears, and the band over the top.
    for s in SIDES:
        ear = Vector((s * 0.212, -0.03, 0.09))
        turn(FOAM, ear, [(0, 0.115), (0.035, 0.132), (0.070, 0.122), (0.095, 0.075)][:: 1 if f.detail else 2], (s, 0, 0), 20, 6, crease=80, ink=0.79 if f.detail else 1)
        turn("Frame", ear, [(0.085, 0.062), (0.112, 0.062), (0.118, 0.052)], (s, 0, 0), 14, ink=0, near=True)
        turn("Steel", ear, [(0.115, 0.030), (0.124, 0.030)], (s, 0, 0), 12, ink=0, near=True)
    band = [(-0.318, -0.03, 0.10), (-0.312, -0.03, 0.25), (-0.215, -0.03, 0.395), (0, -0.03, 0.445), (0.215, -0.03, 0.395), (0.312, -0.03, 0.25), (0.318, -0.03, 0.10)]
    ribbon("Steel", band, [0.050] * 7, 0.014, up=(0, 1, 0), curve=3 if f.detail else 1, ink=0.7 if f.detail else 0)
    if f.detail:
        ribbon(FOAM, [(-0.13, -0.03, 0.436), (0, -0.03, 0.4615), (0.13, -0.03, 0.436)], [0.066] * 3, 0.020, up=(0, 1, 0), curve=4, ink=0.5)
        h.cable("Tar", [(0.235, -0.09, -0.02), (0.255, -0.15, -0.09), (0.16, -0.17, -0.10), (0.08, -0.12, -0.12)], 0.013, n=5, curve=3)
    box("Frame", (0, 0, -0.14), (0.36, 0.26, 0.05), bevel=0.010, ink=0.6, near=True)
    finish(root)
    c = p(0.068, 0.012, 0.010)
    wheel = begin("Engine_walkmanReel", c, root)
    w.motion(wheel, "spin", axis=[0, 1, 0], idle=2.2, rev=16)
    turn("Rim.Kit", c, [(0, 0.064), (0.012, 0.064)], (0, -1, 0), 18, 7, ink=0)
    hub(c + Y * -0.012, (0, -1, 0), 0.036, "Paper", 6, 12)
    finish(wheel)


def speakers():
    """Neighbourhood Watch. Two loudspeakers. Their cones jump out in a boost."""
    root = begin("Exhaust_speaker")
    for s in SIDES:
        c = Vector((s * 0.225, 0.05, 0.02))
        d = Vector((s * 0.10, -1, 0.10)).normalized()
        turn("Body.Kit", c, [(-0.05, 0.120), (0.06, 0.182), (0.150, 0.186)][:: 1 if f.detail else 2], d, 34, 8, ink=0.6 if f.detail else 1)
        if f.detail:
            ring("Trim.Kit", c, [(0.118, 0.174), (0.118, 0.190), (0.152, 0.190), (0.158, 0.180), (0.158, 0.150), (0.122, 0.146)], d, n=38, shut=False, ink=0)
            turn("Bore", c, [(0.118, 0.152), (0.124, 0.152)], d, 24, ink=0)
            _, u, v = frame(d)
            h.bolts("Steel", [c + d * 0.156 + (u * cos(t) + v * sin(t)) * 0.169 for t in around(5, 0.6)], d, 0.011, 0.007)
    box("Frame", (0, 0.045, 0.0), (0.34, 0.09, 0.10), bevel=0.012, ink=0.6, near=True)
    finish(root)
    for s in SIDES:
        c = Vector((s * 0.225, 0.05, 0.02))
        d = Vector((s * 0.10, -1, 0.10)).normalized()
        o = c + d * 0.115
        cone = begin("Exhaust_speaker" + "LR"[s < 0], o, root)
        w.motion(cone, "puff", axis=[0, 1, 0], rest=0.30)
        # Drawn as far out as it ever jumps.
        turn(FOAM, o, [(0.0, 0.150), (0.075, 0.138), (0.095, 0.120)][:: 1 if f.detail else 2], d, 28, 7, crease=70, ink=0)
        turn("Frame", o, [(0.092, 0.118), (0.165, 0.066)], d, 22, 6, ink=0, near=True)
        turn("Chrome.Dial", o, [(0.150, 0.066), (0.215, 0.050), (0.238, 0.018)], d, 22, 5, crease=80, ink=0)
        finish(cone)


def deck():
    """Unfinished Business. The whole cassette compartment. In a boost the door
    flies open, and some of what was inside has been hanging out ever since."""
    root = begin("Tail_deck")
    lean = Vector((0, -0.34, 0.94)).normalized()  # up along the box
    out = Vector((0, -0.94, -0.34)).normalized()  # towards the chaser
    o = Vector((0, 0.02, 0.055))
    p = lambda x, z, d=0.0: o + X * x + lean * z + out * d
    half, low, high = 0.665, -0.095, 0.300
    cut("Body.Kit", box2((-half, low), (half, high), 0.055, 4), o, X, lean, -0.055, 0.075, bevel=0.018 if f.detail else 0, ink=1, crease=40)
    if f.detail:
        slab("Bore", [p(x, z, 0.0755) for x, z in box2((-0.395, -0.078), (0.395, 0.258), 0.035, 3)], out, 0.003)
        # Behind the door: two spindles, and a photograph torn in half.
        for s in SIDES:
            turn("Steel", p(s * 0.160, 0.055, 0.076), [(0, 0.030), (0.014, 0.024)], out, 6, ink=0)
        for x, w0 in ((-0.045, 0.085), (0.055, 0.075)):
            slab("Paper", [p(x - 0.045, 0.02, 0.0795), p(x + w0 - 0.05, 0.025, 0.0795), p(x + w0 - 0.035, 0.09, 0.0795), p(x + w0 - 0.05, 0.16, 0.0795), p(x - 0.04, 0.165, 0.0795)], out, 0.002)
        # Speaker slots on either side.
        for s in SIDES:
            for i in range(5):
                slab("Frame", [p(s * 0.535 + x, -0.030 + i * 0.053 + z, 0.0755) for x, z in box2((-0.088, -0.011), (0.088, 0.011), 0.010, 1)], out, 0.004)
        turn("Candy.Rec", p(0.535, 0.262, 0.074), [(0, 0.016), (0.010, 0.012)], out, 10, ink=0)
    if f.detail:
        for half, x in ((-1, -0.030), (1, 0.055)):
            slab("Candy.Rec", [p(a, b, 0.083) for a, b in heart(0.052, (x, 0.090), half)], out, 0.002)
    for s in SIDES:
        f.tube("Steel", [(s * 0.24, 0.08, -0.38), (s * 0.25, 0.075, -0.18), (s * 0.27, 0.045, -0.02)], 0.032, n=8, low=3, curve=2, ink=0.7 if f.detail else 0)
        turn("Frame", (s * 0.24, 0.08, -0.38), [(0, 0.052), (0.04, 0.052)], "Z", 10, ink=0.6, near=True)
    finish(root)

    hinge = p(0, -0.070, 0.085)
    door = begin("Tail_deckDoor", hinge, root)
    w.motion(door, "open", axis=[1, 0, 0], angle=0.62)
    slab("Trim.Kit", [p(x, z, 0.094) for x, z in box2((-0.385, -0.070), (0.385, 0.250), 0.030, 3)], out, 0.014, ink=0.8, bevel=0.005)
    slab("Rim.Kit", [p(x, z, 0.1095) for x, z in box2((-0.350, 0.165), (0.350, 0.222), 0.012, 1)], out, 0.0025, near=True)
    slab("Frame", [p(x, z, 0.1095) for x, z in box2((-0.270, -0.030), (0.270, 0.140), 0.070, 4)], out, 0.0035, ink=0)
    if f.detail:
        for s in SIDES:
            c = p(s * 0.160, 0.055, 0.112)
            turn("Paper", c, [(0, 0.066), (0.010, 0.066)], out, 20, ink=0)
            hub(c + out * 0.010, out, 0.046, "Paper", 6, 14)
        for half in SIDES:
            slab("Candy.Rec", [p(x, z, 0.1130) for x, z in heart(0.062, (0, 0.055), half)], out, 0.004)
        for i, x in enumerate((-0.27, -0.09, 0.09, 0.27)):
            slab("Bore", [p(x + a, 0.194 + b, 0.112) for a, b in ((-0.07, -0.004), (0.07, -0.004), (0.07 - 0.02 * (i % 3), 0.004), (-0.07, 0.004))], out, 0.0015)
    else:
        # Two reels and the heart are what makes it a cassette, at any distance.
        def printed(mat, points, d):
            f.form(mat, [p(x, z, d) for x, z in points], [tuple(range(len(points)))], ink=0, normals=[[out] * len(points)])
        for s in SIDES:
            printed("Paper", [(s * 0.168 + 0.074 * cos(t), 0.055 + 0.074 * sin(t)) for t in around(8)], 0.115)
            printed("Bore", [(s * 0.168 + 0.030 * cos(t), 0.055 + 0.030 * sin(t)) for t in around(5)], 0.118)
        printed("Candy.Rec", [(0.0, 0.004), (0.054, 0.062), (0.044, 0.104), (0.018, 0.108), (0.0, 0.086)], 0.118)
        printed("Candy.Rec", [(0.0, 0.004), (0.0, 0.086), (-0.018, 0.108), (-0.044, 0.104), (-0.054, 0.062)], 0.118)
        printed("Rim.Kit", [(-0.350, 0.168), (0.350, 0.168), (0.350, 0.225), (-0.350, 0.225)], 0.112)
    finish(door)

    # The tape itself.
    at = p(0.30, -0.080, 0.03)
    loose = begin("Tail_deckTape", at, root)
    w.motion(loose, "flap", axis=[0.5, 0, 1], angle=0.26, beat=10)
    line = [at, at + Vector((0.05, -0.10, -0.10)), at + Vector((-0.02, -0.22, -0.04)), at + Vector((0.09, -0.33, -0.12)), at + Vector((0.03, -0.45, -0.03)), at + Vector((0.14, -0.57, -0.09)), at + Vector((0.11, -0.70, 0.0))]
    ribbon(TAPE, line, [0.052] * 7, 0.008, up=(0.3, 0, 1), curve=4 if f.detail else 1, ink=0.7)
    line = [at + Vector((-0.55, 0, 0)), at + Vector((-0.60, -0.12, -0.11)), at + Vector((-0.52, -0.24, -0.07)), at + Vector((-0.62, -0.36, -0.13)), at + Vector((-0.57, -0.50, -0.05))]
    ribbon(TAPE, line, [0.052] * 5, 0.008, up=(-0.3, 0, 1), curve=4, ink=0.7, near=True)
    finish(loose)


def build():
    hull()
    dial()
    reels()
    walkman()
    speakers()
    deck()
