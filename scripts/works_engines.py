"""Engines. They stand behind the seat: x to 0.34 either way, y -0.32..0.24,
z -0.15..0.46. Whatever looks backwards is what the player sees all race."""

from math import cos, pi, sin, tau

import inkform as f
import works as w
from inkform import SIDES, begin, box, finish, form, lathe, tube
from mathutils import Vector
from workforms import bolts, cable
from works_bench import X, Y, Z, around, cut, disc, lug, ring, rounded, turn, wavy

PAINTS = {"Candy.Coffee": "7a3b1d", "Candy.Lever": "ff2a3d", "Horn.Copper": "ff7f3f", "Lens.Clear": "d5f1ff", "Lamp.Flame": "ffb02e", "Lamp.Core": "fff6c8", "Gold.Drum": "ffc22e", "Block.Pin": "7a4a1c", "Chrome.Comb": "e6ecff"}


def motor():
    """Buzz Cut. The motor of a hair clipper: cooling plates, fat copper windings
    and a fan in a steel hoop."""
    root = begin("Engine_motor")
    c = (0, 0, 0.15)
    turn("Block", c, [(-0.20, 0.10), (-0.19, 0.155), (0.12, 0.155)], "Y", 14, 8, ink=0, near=True)
    if f.detail:
        for y in (-0.03, 0.03, 0.09):
            turn("Steel", (0, y, 0.15), [(-0.017, 0.213), (0.017, 0.213)], "Y", 26, ink=0.5)
    else:
        turn("Steel", (0, 0.015, 0.15), [(-0.07, 0.205), (0.07, 0.205)], "Y", low=7)
    for a in around(8, pi / 8):
        out = X * cos(a) + Z * sin(a)
        p = Z * 0.15
        tube("Horn.Copper", [p + out * 0.12 + Y * -0.04, p + out * 0.200 + Y * -0.085, p + out * 0.215 + Y * -0.155, p + out * 0.12 + Y * -0.20], [0.04, 0.056, 0.054, 0.03], n=5, curve=2, ink=0.5, near=True)
    # Front bell in the kart's paint.
    turn("Body.Kit", c, [(0.12, 0.217), (0.17, 0.217), (0.21, 0.18), (0.23, 0.10)][:: 1 if f.detail else 3], "Y", 26, 6, ink=0.9 if f.detail else 0, far=False)
    # Hoop round the fan on three legs.
    if f.detail:
        ring("Steel", c, [(-0.315, 0.202), (-0.315, 0.180), (-0.235, 0.180), (-0.235, 0.202), (-0.275, 0.210)], "Y", n=32, low=10, shut=False, ink=0.75)
    for a in (pi / 2, pi * 7 / 6, pi * 11 / 6):
        out = X * cos(a) + Z * sin(a)
        tube("Steel", [Z * 0.15 + out * 0.222 + Y * -0.26, Z * 0.15 + out * 0.222 + Y * 0.15], 0.018, n=5, curve=1, ink=0.5, near=True)
    # Cradle and a wire each way.
    box("Frame", (0, 0.0, -0.095), (0.42, 0.34, 0.10), top=(0.72, 0.9), bevel=0.015)
    bolts("Steel", [(s * 0.185, y, -0.05) for s in SIDES for y in (-0.11, 0.11)], (0, 0, 1), r=0.022)
    box("Trim.Kit", (0, 0.03, 0.375), (0.15, 0.17, 0.07), top=(0.82, 0.86), bevel=0.014, ink=0.8, near=True)
    box("Stop.Kart", (0, 0.045, 0.42), (0.055, 0.075, 0.04), top=(0.8, 0.5), bevel=0.008, ink=0.5, near=True)
    for s, mat in ((-1, "Stop.Kart"), (1, "Horn")):
        cable(mat, near=True, points=[(s * 0.06, 0.10, 0.375), (s * 0.13, 0.20, 0.37), (s * 0.235, 0.16, 0.22), (s * 0.22, 0.10, 0.02), (s * 0.15, 0.12, -0.08)], radius=0.016, n=5, curve=3, ink=0.45)
    finish(root)

    fan = begin("Engine_motorFan", (0, -0.275, 0.15), root)
    w.motion(fan, "spin", axis=[0, 1, 0], idle=5, rev=24)
    if not f.detail:
        turn("Rim.Kit", (0, -0.27, 0.15), [(-0.01, 0.19), (0.01, 0.19)], "Y", low=8, ink=0.6)
    for a in around(6, 0.2) if f.detail else ():
        u, v = X * cos(a) + Z * sin(a), Z * cos(a) - X * sin(a)
        p = Z * 0.15 + Y * -0.275
        # Each blade is a scoop with a twist.
        verts = []
        for lift in (0, 0.008):
            for r, side, y in ((0.04, -0.030, 0.014), (0.04, 0.030, -0.014), (0.105, 0.062, -0.026), (0.170, 0.050, -0.022), (0.172, -0.030, 0.020), (0.10, -0.040, 0.022)):
                verts.append(p + u * r + v * side + Y * (y + lift))
        n = 6
        form("Rim.Kit", verts, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], ink=0.4)
    turn("Horn", (0, -0.275, 0.15), [(0.03, 0.05), (-0.035, 0.05), (-0.055, 0.034), (-0.062, 0.012)][:: 1 if f.detail else 3], "Y", 14, 5, crease=60, ink=0.5 if f.detail else 0)
    finish(fan)


def lighter():
    """Hot Wheel. A see-through lighter, half full. The flint wheel throws the
    sparks, and the flame has been burning since the car park."""
    root = begin("Engine_lighter")
    y0 = -0.03
    # The tank: fuel below, air above, both in clear plastic.
    outline = rounded([(-0.285, -0.125), (0.285, -0.125), (0.285, 0.125), (-0.285, 0.125)], 0.10, 4, 1)
    cut("Lens.Clear", outline, (0, y0, 0), X, Y, -0.115, 0.215, ink=1.0, bevel=0.012, crease=40)
    fuel = rounded([(-0.2885, -0.1285), (0.2885, -0.1285), (0.2885, 0.1285), (-0.2885, 0.1285)], 0.102, 4, 1)
    cut("Body.Kit", fuel, (0, y0, 0), X, Y, -0.112, 0.115, ink=0, crease=40)
    cut("Trim.Kit", fuel, (0, y0, 0), X, Y, 0.115, 0.128, ink=0, crease=40, near=True)
    # Dip tube and three bubbles, right behind the plastic.
    back = y0 - 0.128
    cut("Chrome.Comb", [(-0.215, -0.085), (-0.195, -0.085), (-0.195, 0.20), (-0.215, 0.20)], (0, back, 0), X, Z, -0.004, 0.006, ink=0, near=True)
    for x, z, r in ((0.215, 0.085, 0.022), (0.175, 0.04, 0.015), (0.222, 0.01, 0.011)):
        turn("Lens.Clear", (x, back, z), [(0, r), (0.006, r)], (0, -1, 0), 10, ink=0, near=True)
    # A sticker with a flame on it. It is a warning. Nobody read it.
    cut("Paper", rounded([(-0.105, -0.09), (0.105, -0.09), (0.105, 0.125), (-0.105, 0.125)], 0.03, 2), (0, back, 0.065), X, Z, -0.004, 0.009, ink=0.35)
    drop = [(0, 0.115), (-0.030, 0.065), (-0.055, 0.075), (-0.075, 0.01), (-0.055, -0.045), (0, -0.068), (0.055, -0.045), (0.075, 0.01), (0.045, 0.05), (0.035, 0.085)]
    cut("Stop.Kart", drop, (0, back, 0.062), X, Z, 0, 0.0125, ink=0, near=True)
    cut("Lamp.Flame", [(0.005, 0.045), (-0.035, -0.005), (-0.025, -0.045), (0, -0.055), (0.03, -0.04), (0.035, 0.0)], (0, back, 0.062), X, Z, 0, 0.0155, ink=0, near=True)
    # Metal collar and hood.
    cut("Steel", rounded([(-0.275, -0.115), (0.275, -0.115), (0.275, 0.115), (-0.275, 0.115)], 0.09, 4, 1), (0, y0, 0), X, Y, 0.213, 0.262, ink=0.7, crease=40, near=True)
    for x in (-0.205, 0.125):
        hood = [(0.10, 0.25), (0.10, 0.41), (0.02, 0.43), (-0.06, 0.36), (-0.10, 0.25)]
        cut("Steel", rounded(hood, 0.03, 2), (x, y0, 0), Y, Z, 0, 0.022, bevel=0.005, ink=0.7, near=True)
    cut("Steel", [(-0.205, 0.25), (0.147, 0.25), (0.147, 0.40), (-0.205, 0.40)], (0, y0 + 0.10, 0), X, Z, -0.02, 0.0, holes=[disc(0.022, 8, at=(x, 0.33)) for x in (-0.12, -0.03, 0.06)] if f.detail else (), ink=0.7)
    # The lever that keeps the gas coming.
    lever = [(-0.095, 0.262), (-0.02, 0.262), (-0.02, 0.29), (-0.07, 0.305), (-0.145, 0.315), (-0.165, 0.285)]
    cut("Candy.Lever", rounded(lever, 0.014, 2), (-0.085, y0, 0), Y, Z, 0, 0.115, bevel=0.006, ink=0.7, near=True)
    turn("Horn", (0.0, y0 + 0.055, 0), [(0.25, 0.030), (0.32, 0.030), (0.335, 0.02)], "Z", 10, 5, ink=0.5, near=True)
    # The flame, leaning back as if it were already late.
    flame = [(0, 0.028), (0.045, 0.072), (0.10, 0.082), (0.17, 0.058), (0.24, 0.026), (0.30, 0.003)]
    lean = Vector((0, -0.10, 1)).normalized()
    turn("Lamp.Flame", (0, y0 + 0.055, 0.345), flame if f.detail else flame[1::2], lean, 14, 5, crease=70, ink=0.7)
    turn("Lamp.Core", (0, y0 + 0.018, 0.36), [(0, 0.02), (0.04, 0.05), (0.09, 0.048), (0.15, 0.003)], lean, 10, 4, crease=70, ink=0, near=True)
    for s in SIDES:
        box("Frame", (s * 0.20, y0, -0.115), (0.11, 0.30, 0.07), top=(0.9, 0.9), bevel=0.01, ink=0.6, near=True)
    finish(root)
    at = Vector((-0.03, y0 - 0.055, 0.365))
    wheel = begin("Engine_lighterWheel", at, root)
    w.motion(wheel, "spin", axis=[1, 0, 0], idle=3, rev=30)
    turn("Chrome.Dark", at, [(-0.095, 0.060), (0.095, 0.060)], "X", 12, 6, ink=0, near=True)
    for x in (-0.062, 0.062) if f.detail else (0,):
        wavy("Steel", at + X * x, [(-0.030, 0.086), (0.030, 0.086)], lambda r, a, d: r * (1 if round(a * 28 / tau) % 2 else 0.86), "X", n=28, low=7, crease=20, ink=0.5)
    finish(wheel)


def musicbox():
    """Lullaby. The works of a music box: a brass drum full of pins plucks a steel
    comb. It is always the same tune, only faster."""
    root = begin("Engine_musicbox")
    c = Vector((0, 0.0, 0.17))
    cut("Body.Kit", rounded([(-0.335, -0.29), (0.335, -0.29), (0.335, 0.20), (-0.335, 0.20)], 0.05, 3), (0, 0, 0), X, Y, -0.14, -0.075, bevel=0.012, ink=0.9)
    bolts("Horn", [(x, -0.25, -0.075) for x in (-0.29, 0.29)], (0, 0, 1), r=0.024)
    for s in SIDES:
        cheek = [(-0.12, -0.08), (0.13, -0.08), (0.105, 0.16), (0.055, 0.225), (-0.055, 0.225), (-0.10, 0.16)]
        cut("Steel", rounded(cheek, 0.03, 2), (s * 0.262 - 0.014, 0, 0), Y, Z, 0, 0.028, bevel=0.006, ink=0.8, near=True)
    # Gear on the right, flywheel vanes on the left.
    teeth = [(r * cos(a + d), r * sin(a + d)) for a in around(14) for d, r in ((-0.13, 0.115), (-0.07, 0.142), (0.07, 0.142), (0.13, 0.115))]
    cut("Horn.Copper", teeth if f.detail else disc(0.13, 8, 7), (0.285, c.y, c.z), Y, Z, 0, 0.028, holes=[disc(0.022, 8, at=(0.072 * cos(a), 0.072 * sin(a))) for a in around(4)] if f.detail else (), ink=0.6, near=True)
    turn("Steel", (0.285, c.y, c.z), [(0, 0.028), (0.05, 0.028)], "X", 8, 5, ink=0.4, near=True)
    # The comb stands behind the drum. Long teeth sing low, short ones high.
    up, o = Vector((0, 0.34, 0.94)).normalized(), Vector((0, -0.262, -0.07))
    n = 13
    outline = [(-0.235, 0.0), (0.235, 0.0)]
    if f.detail:
        pitch = 0.47 / n
        for i in range(n):
            x = 0.235 - pitch * (i + 0.5)
            foot = 0.075 + 0.055 * i / n
            tip = 0.215
            outline += [(x + pitch * 0.34, foot), (x + pitch * 0.30, tip), (x - pitch * 0.30, tip), (x - pitch * 0.34, foot)]
    else:
        outline += [(0.235, 0.21), (-0.235, 0.21)]
    cut("Chrome.Comb", outline, o, X, up, -0.010, 0.010, ink=0.6)
    cut("Rim.Kit", rounded([(-0.245, -0.01), (0.245, -0.01), (0.245, 0.055), (-0.245, 0.055)], 0.016, 1), o, X, up, -0.028, 0.028, bevel=0.006, ink=0.7, near=True)
    turn_at = o + up * 0.024 + X.cross(up) * 0.030
    bolts("Horn", [turn_at + X * x for x in (-0.18, 0, 0.18)], X.cross(up), r=0.022)
    # The key that winds it, a butterfly on a post.
    k = Vector((-0.19, 0.12, 0.17))
    turn("Horn", Vector((k.x, k.y, 0)), [(-0.08, 0.075), (0.09, 0.075), (0.11, 0.055)], "Z", 18, 6, ink=0.6, near=True)
    turn("Steel", Vector((k.x, k.y, 0)), [(0.10, 0.022), (0.32, 0.022)], "Z", 8, 4, ink=0.5, near=True)
    key = lambda q: cut("Horn", rounded([(q * 0.008, -0.045), (q * 0.05, -0.075), (q * 0.13, -0.06), (q * 0.145, 0.03), (q * 0.08, 0.075), (q * 0.008, 0.03)], 0.035, 2, 0), Vector((k.x, k.y, 0.36)), Vector((0.94, -0.34, 0)), Z, -0.016, 0.016, holes=[disc(0.026, 8, at=(q * 0.085, 0.0))] if f.detail else (), ink=0.7)
    key(1)
    key(-1)
    finish(root)
    drum = begin("Engine_musicboxDrum", c, root)
    w.motion(drum, "spin", axis=[1, 0, 0], idle=1.4, rev=13)
    turn("Gold.Drum", c, [(-0.243, 0.150), (-0.235, 0.163), (0.235, 0.163), (0.243, 0.150)], "X", 28, 9, ink=0.8, far=False)
    if f.detail:
        # Pins in the order of a tune that never existed.
        for i in range(32):
            a, x = i * tau * 0.618 * 0.31, -0.205 + (i * 7 % 13) * 0.0342
            lug("Block.Pin", x - 0.015, x + 0.015, a, 0.17, 0.160, 0.192, taper=0.7, bent=False, ink=0)
        for x in (-0.222, 0.222):
            turn("Horn.Copper", c, [(x - 0.008, 0.1665), (x + 0.008, 0.1665)], "X", 28, ends=False, ink=0)
    finish(drum)


def espresso():
    """Third Coffee. A stovetop pot at a rolling boil. It shakes, and so do you."""
    root = begin("Engine_espresso")
    c = Vector((0, -0.03, 0))
    # Water below, in eight flat sides, as every kitchen has it.
    turn("Steel", c, [(-0.13, 0.225), (-0.10, 0.235), (0.085, 0.175), (0.10, 0.175)], "Z", 8, 6, crease=20, ink=0.9)
    turn("Body.Kit", c, [(0.095, 0.185), (0.105, 0.196), (0.135, 0.196), (0.145, 0.185)], "Z", 26, 6, ink=0.7 if f.detail else 0)
    turn("Horn", c - Z * 0.02, [(0.19, 0.030), (0.235, 0.030), (0.25, 0.018)], (0.9, -0.45, 0), 6, ink=0.5, near=True)
    # A dial that has been in the red since Tuesday.
    d = Vector((0, -0.96, 0.28)).normalized()
    p = c + Vector((0, -0.165, 0.01))
    turn("Horn", p, [(0, 0.092), (0.042, 0.092), (0.050, 0.080)], d, 24, 7, ink=0.6, near=True)
    turn("Paper", p, [(0.045, 0.078), (0.053, 0.078)], d, 24, ink=0, near=True)
    side = X
    up = d.cross(side).normalized()
    wedge = [(r * cos(a), r * sin(a)) for r, ways in ((0.068, (-0.6, -0.2, 0.2, 0.6)), (0.040, (0.6, 0.2, -0.2, -0.6))) for a in ways]
    cut("Stop.Kart", wedge, p, side, up, 0.05, 0.0565, ink=0, near=True)
    cut("Bore", [(-0.018, -0.012), (0.060, 0.008), (0.058, 0.018), (-0.024, 0.008)], p, side, up, 0.05, 0.0595, ink=0, near=True)
    box("Frame", (0, -0.03, -0.135), (0.50, 0.46, 0.05), bevel=0.012, ink=0.6, near=True)
    finish(root)

    pot = begin("Engine_espressoPot", c + Z * 0.14, root)
    w.motion(pot, "flap", axis=[0.3, 1, 0], angle=0.10, beat=43)
    turn("Steel", c, [(0.14, 0.150), (0.17, 0.160), (0.375, 0.225), (0.39, 0.225)], "Z", 8, 6, crease=20, ink=0.9)
    turn("Body.Kit", c, [(0.385, 0.232), (0.402, 0.232), (0.455, 0.075), (0.46, 0.05)], "Z", 8, 6, crease=20, ink=0.8 if f.detail else 0)
    turn("Horn", c, [(0.45, 0.028), (0.475, 0.030), (0.49, 0.050), (0.52, 0.050), (0.535, 0.030)], "Z", 16, 5, crease=60, ink=0.55, near=True)
    # Spout to the left, handle to the right.
    form("Steel", [c + Vector(q) for q in ((-0.185, 0.075, 0.385), (-0.185, -0.075, 0.385), (-0.315, 0, 0.405), (-0.17, 0, 0.255))], [(0, 1, 2), (0, 2, 3), (1, 3, 2), (0, 3, 1)], crease=20, ink=0.7, near=True)
    tube("Frame", [c + Vector(q) for q in ((0.19, 0, 0.365), (0.29, 0, 0.375), (0.345, 0, 0.33), (0.325, 0, 0.215))], [0.024, 0.030, 0.030, 0.022], n=8, low=3, curve=3, ink=0.7 if f.detail else 0)
    # It boils over. That is the smell.
    for y, end, r in ((-0.10, 0.30, 0.020), (0.0, 0.25, 0.024), (0.085, 0.335, 0.018)):
        a = -pi / 2 + y * 5

        def wall(z, more=0.0):
            size = 0.160 + (z - 0.17) * 0.317 if z < 0.385 else 0.236
            return c + Vector((cos(a), sin(a), 0)) * (size * 0.985 + more) + Z * z

        tube("Candy.Coffee", [wall(0.413), wall(0.385, 0.012), wall(end + 0.05, 0.004), wall(end, 0.004)], [r * 0.8, r, r * 0.8, r * 1.25], n=7, curve=2, ink=0.45, near=True)
    finish(pot)


def build():
    motor()
    lighter()
    musicbox()
    espresso()
