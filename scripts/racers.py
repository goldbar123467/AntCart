"""The four drivers, their steering wheel and the last of the old karts.

The karts live in works_*.py, one file each. Everything is drawn with the clean
forms in inkform.py.

The chase camera looks at the back of a kart from seven metres away and a little
above, so the back of a head has to give the name away. Each driver has one mark,
one big idea and clothes to go with it. Vex wears a V and a sleep mask, Bruiser a
second pair of eyes and an umbrella for guests, Phantom an arrow for fast forward
and a stopwatch, Rebel a washing-up brush and a badge. Small parts only stay if
they read at that range.

All coordinates are in kart space: +Y forward, Z up, wheels on Z = 0.
"""

from math import cos, pi, radians, sin, sqrt

import inkform as f
import kit as k
import workforms as h
from works_bench import around, cut, frame, ring, turn, wavy
from inkform import (
    SIDES,
    Skull,
    ball,
    begin,
    box,
    digits,
    finish,
    lathe,
    mirror,
    plan,
    ribbon,
    side,
    slab,
    torso,
    torus,
    tube,
)
from mathutils import Vector

CARS = ("Rail",)  # The last of the old ones, until works_clip.py is in.
DRIVERS = ("Torso", "Bruiser", "Phantom", "Rebel")

# Dark paints stay well above black. The ink line has to be the darkest thing on
# a racer, or dark parts melt into one hole. Body, Rim, Tip and Scarf carry the
# rival's team colour in karts.ts.
PAINTS = {
    "Frame": "332a5e",
    "Tar": "443d63",
    "Lug": "615988",
    "Block": "544d85",
    "Steel": "ccd6f2",
    "Horn": "ffb02e",
    "Paper": "fff6e2",
    "Stop.Kart": "ff2a55",
    "Lamp.Kart": "35f0ff",
    "Glow": "ffd23c",
    "Bore": "1a1338",
    "Body.Clip": "ffc021",
    "Rim.Clip": "ff6a2b",
    "Trim.Clip": "ff6a2b",
    # The gliders in wings.py still wear these.
    "Body.Razor": "b9f51a",
    "Body.Tape": "ff4b93",
    "Body.Flint": "ff3450",
    "Body.Jaw": "8257ff",
    "Rim.Razor": "b9f51a",
    "Rim.Tape": "2fe0ea",
    "Rim.Flint": "ffc021",
    "Rim.Jaw": "ff5bb0",
    "Trim.Tape": "2fe0ea",
    "Trim.Flint": "ffc021",
    "Trim.Jaw": "ffc021",
    "Skin.Vex": "7f62f5",
    "Fleece.Vex": "fff3d9",
    "Wood": "ffe3b0",
    "Candy.Guest": "ff5d8f",
    "Skin.Bruiser": "553a86",
    "Skin.Phantom": "eaf2ff",
    "Skin.Rebel": "ff6a24",
    "Suit.Vex": "4a4291",
    "Suit.Bruiser": "d62a44",
    "Suit.Phantom": "3350a4",
    "Suit.Rebel": "3f3a78",
    "Glove": "f3ecff",
    "Tip.Vex": "c6ff12",
    "Tip.Bruiser": "ffb52e",
    "Tip.Phantom": "35f0ff",
    "Tip.Rebel": "ffe14a",
    "Stripe.Vex": "c6ff12",
    "Stripe.Bruiser": "ffb52e",
    "Stripe.Phantom": "28c8f2",
    "Stripe.Rebel": "d81f52",
    "Scarf.Vex": "c6ff12",
    "Scarf.Rebel": "d81f52",
    "Iris.Vex": "d3ff35",
    "Iris.Bruiser": "ffc52e",
    "Iris.Phantom": "4df4ff",
    "Iris.Rebel": "fffdf4",
    "Lens": "6b4dff",
}


def both(call):
    for s in SIDES:
        call(s)


def arc(cy, cz, r, start, end, n):
    """Points in the YZ plane. 0 is forward and 90 is up."""
    return [
        (cy + r * cos(radians(start + (end - start) * i / n)), cz + r * sin(radians(start + (end - start) * i / n)))
        for i in range(n + 1)
    ]


def fender(mat, x, half, cy, cz, r, outline, taper=0.03, **kw):
    """A block with a wheel arch cut out of its lower edge, front to back."""
    n = 7 if f.detail else 4
    top = [(y, z, half - taper) for y, z in outline[1:-1]]
    ends = [(outline[0][0], outline[0][1], half)], [(outline[-1][0], outline[-1][1], half)]
    cut = [(y, max(z, cz - 0.02), half) for y, z in arc(cy, cz, r, 180, 0, n)]
    side(mat, ends[0] + top + ends[1] + cut, x=x, **kw)


def hoop(mat, x, half, cy, cz, r, thick, start, end, **kw):
    """A mudguard: a sector of a ring over a wheel."""
    n = 9 if f.detail else 5
    outer = [(y, z, half) for y, z in arc(cy, cz, r + thick, start, end, n)]
    inner = [(y, z, half) for y, z in arc(cy, cz, r, end, start, n)]
    side(mat, outer + inner, x=x, **kw)


def seat(z=0.94, half=0.27, mat="Frame"):
    side(
        mat,
        [(-0.40, 0.30, half), (-0.36, 0.56, half), (-0.47, z, half * 0.78), (-0.60, z, half * 0.74), (-0.56, 0.30, half)],
        bevel=0.03,
    )


def pipe_end(mat, center, r, axis, length=0.12, bore="Bore", **kw):
    """An open tailpipe. The dark bore is a flat disk just inside the lip."""
    a = Vector(axis).normalized()
    c = Vector(center)
    lathe(mat, c, [(-length, r * 0.82), (-0.03, r), (0.02, r), (0.02, r * 0.74), (-0.02, r * 0.7)], a, n=16, low=8, **kw)
    lathe(bore, c, [(-0.03, r * 0.72), (-0.012, r * 0.72)], a, n=14, low=8, ink=0)


# ------------------------------------------------------------------- karts


def clip():
    """Clip Rail. A roll cage, a brass band and one very large paperclip."""
    B = "Body.Clip"
    begin("Rail")
    plan("Frame", mirror([(0.26, 1.06), (0.36, 0.40), (0.40, -0.45), (0.30, -1.08)]), 0.16, 0.25)
    side(B, [(1.20, 0.25, 0.22), (1.20, 0.37, 0.22), (0.56, 0.62, 0.28), (0.30, 0.65, 0.29), (0.30, 0.25, 0.29)], bevel=0.035)
    slab("Trim.Clip", [(-0.09, 1.10, 0.409), (0.09, 1.10, 0.409), (0.13, 0.62, 0.597), (-0.13, 0.62, 0.597)], (0, 0.364, 0.931), 0.012)
    for s in SIDES:
        lathe("Frame", (s * 0.30, 1.13, 0.40), [(-0.08, 0.06), (0.03, 0.095), (0.05, 0.095)], (0, 1, 0.05), n=14, low=7)
        lathe("Lamp.Kart", (s * 0.30, 1.18, 0.4025), [(0, 0.072), (0.012, 0.072)], (0, 1, 0.05), n=12, low=7, ink=0)
        tube(B, [(s * 0.24, 1.0, 0.24), (s * 0.44, 0.48, 0.24), (s * 0.50, 0.0, 0.25), (s * 0.44, -0.5, 0.27)], 0.044, n=8, low=5)
        tube(B, [(s * 0.415, -0.50, 1.02), (s * 0.44, 0.02, 0.70), (s * 0.30, 0.44, 0.60)], 0.04, n=8, low=5)
        tube(B, [(s * 0.39, -0.55, 1.13), (s * 0.35, -0.88, 0.80), (s * 0.31, -1.16, 0.40)], 0.044, n=8, low=5)
        tube("Frame", [(s * 0.26, 0.62, 0.33), (s * 0.62, 0.683, 0.35)], 0.04, n=6, low=4, curve=1, ink=0.7)
        tube("Frame", [(s * 0.26, -0.75, 0.36), (s * 0.60, -0.75, 0.40)], 0.05, n=6, low=4, curve=1, ink=0.7)
    tube(
        B,
        [(-0.43, -0.46, 0.24), (-0.45, -0.49, 0.80), (-0.36, -0.56, 1.20), (0, -0.58, 1.31), (0.36, -0.56, 1.20), (0.45, -0.49, 0.80), (0.43, -0.46, 0.24)],
        0.05,
        n=9,
        low=5,
    )
    seat(0.90, 0.25)
    # Engine: one block and four horns big enough to count at speed.
    box("Block", (0, -0.86, 0.47), (0.44, 0.46, 0.40), top=(0.8, 0.9), bevel=0.03)
    for s in SIDES:
        box("Steel", (s * 0.13, -0.86, 0.70), (0.15, 0.46, 0.13), rot=(0, s * 0.5, 0), bevel=0.02, ink=0.8)
        for y in (-0.72, -0.98):
            c = Vector((s * 0.17, y, 0.72))
            a = Vector((s * 0.42, -0.12, 1)).normalized()
            lathe("Horn", c, [(0, 0.045), (0.16, 0.05), (0.245, 0.10), (0.26, 0.10), (0.26, 0.075)], a, n=12, low=7, ink=0.8)
            lathe("Bore", c + a * 0.25, [(0, 0.072), (0.014, 0.072)], a, n=12, low=7, ink=0)
    box("Stop.Kart", (0, -1.12, 0.60), (0.40, 0.05, 0.075), bevel=0.01, ink=0.8)
    # The paperclip bumper, bent from a single wire.
    wire = [(-0.26, 0.44), (0.34, 0.44), (0.43, 0.385), (0.34, 0.33), (-0.46, 0.33), (-0.565, 0.43), (-0.46, 0.53), (0.52, 0.53), (0.655, 0.385), (0.52, 0.24), (-0.30, 0.24)]
    tube("Steel", [(x, -1.23, z) for x, z in wire], 0.03, n=8, low=4, curve=3, ink=0.85)


# ------------------------------------------------------------------ wheels

# name, pivot, radius, width, spokes, chunky tread
WHEELS = {
    "Rail": ([("FrontL", (0.697, 0.683, 0.353), 0.350, 0.31), ("RearL", (0.668, -0.75, 0.405), 0.395, 0.38)], "Rim.Clip", 5, True),
}


def tyre(pivot, r, w, rim, spokes, lugs, faces, shift):
    """One wheel. `faces` lists the sides that show a rim: 1 for +X, -1 for -X."""
    px, py, pz = pivot
    c = (px + shift, py, pz)
    h = w / 2
    # Dish the open sides, so the bright rim never peeks past the tread.
    deep = {s: 0.05 if s in faces else 0 for s in SIDES}
    lathe(
        "Tar",
        c,
        [
            (deep[-1] - h, r * 0.62),
            (-h, r * 0.70),
            (-h, r * 0.86),
            (-h * 0.68, r),
            (h * 0.68, r),
            (h, r * 0.86),
            (h, r * 0.70),
            (h - deep[1], r * 0.62),
        ],
        n=22,
        low=12,
        crease=50,
    )
    # Raised blocks show the wheel turning.
    count = 10 if lugs else 12
    for i in range(count):
        a = i * 2 * pi / count
        if lugs:
            for s in SIDES:
                b = a + (pi / count if s > 0 else 0)
                at = (c[0] + s * h * 0.46, py + cos(b) * r, pz + sin(b) * r)
                box("Lug", at, (h * 0.86, 0.075, 0.05), rot=(b - pi / 2, 0, 0), top=(0.9, 0.7), bevel=0, ink=0, near=True)
        else:
            at = (c[0], py + cos(a) * r, pz + sin(a) * r)
            box("Lug", at, (w * 0.60, 0.05, 0.016), rot=(a - pi / 2, 0, 0), bevel=0, ink=0, near=True)
    for s in faces:
        o = c[0] + s * (h - 0.012)
        d = (s, 0, 0)
        lathe(rim, (o, py, pz), [(-0.04, r * 0.67), (0, r * 0.67), (0, r * 0.52), (-0.03, r * 0.48)], d, n=20, low=10, crease=30, ink=0)
        lathe("Bore", (o, py, pz), [(-0.034, r * 0.50), (-0.022, r * 0.50)], d, n=14, low=8, ink=0)
        for i in range(spokes):
            a = i * 2 * pi / spokes + 0.3
            at = (o - s * 0.01, py + cos(a) * r * 0.30, pz + sin(a) * r * 0.30)
            box("Steel", at, (0.026, r * 0.13, r * 0.48), rot=(a - pi / 2, 0, 0), top=(1, 1.35), bevel=0, ink=0)
        lathe("Steel", (o, py, pz), [(-0.02, r * 0.17), (0.008, r * 0.17), (0.02, r * 0.11)], d, n=10, low=6, ink=0)


def wheels(name, parent):
    spec, rim, spokes, lugs = WHEELS[name]
    prefix = name
    result = []
    for tag, pivot, r, w in spec:
        if tag == "Rear":
            result.append(begin(prefix + tag, pivot, parent))
            tyre(pivot, r, w, rim, spokes, lugs, SIDES, 0)
            finish(result[-1])
            continue
        for s, end in ((1, "L"), (-1, "R")):
            p = (pivot[0] * s, pivot[1], pivot[2])
            result.append(begin(prefix + tag[:-1] + end, p, parent))
            tyre(p, r, w, rim, spokes, lugs, (s,), s * 0.02)
            finish(result[-1])
    return result


def helm(parent):
    pivot = (0, 0.19, 0.729)
    begin("Steering", pivot, parent)
    out = Vector((0, -sin(1.02), cos(1.02)))
    c = Vector(pivot)
    right, rise = Vector((1, 0, 0)), Vector((0, cos(1.02), sin(1.02)))
    h.lined(torus, "Frame", c, 0.185, 0.03, tilt=(1.02, 0, 0), n=20, low=16 if f.detail else 7, m=7, ink=0.7 if f.detail else 0)
    # Three spokes, a brass ring and the horn.
    for way in (right, -right, -rise):
        across = way.cross(out)
        slab("Steel", [c + way * a + across * b for a, b in ((0.02, 0.028), (0.02, -0.028), (0.175, -0.016), (0.175, 0.016))], out, 0.008, near=True)
    lathe("Horn", c, [(-0.012, 0.062), (0.018, 0.062), (0.026, 0.050)], out, n=12, ink=0.6, near=True)
    lathe("Stop.Kart", c, [(-0.01, 0.046), (0.034, 0.044), (0.044, 0.026)], out, n=10, ink=0, near=True)
    # Tape marks twelve o'clock.
    lathe("Stripe.Vex", c + rise * 0.185, [(-0.022, 0.0325), (0.022, 0.0325)], right, n=9, ink=0, near=True)
    tube("Frame", [c, c - out * 0.20], 0.03, n=6, low=4, curve=1, ink=0.6, near=True)
    return finish(k.kit[-1])


# ------------------------------------------------------------------ drivers


def arms(root, driver, mat, glove, shoulder, r=0.08, hand=0.072, elbow=(0.36, -0.03, 0.70), cuff="Frame", grip=14):
    """Two arms, each on a hinge in the shoulder, fingers closed round the rim.

    `grip` tells karts.ts which point of the steering wheel the hand holds. It aims
    the arm there every frame. Call this after finish(root).
    """
    c, tilt, size = Vector((0, 0.19, 0.729)), 1.02, hand / 0.072
    out = Vector((0, -sin(tilt), cos(tilt)))  # from the wheel to the driver
    rise = Vector((0, cos(tilt), sin(tilt)))
    for s, tag in ((-1, "ArmL"), (1, "ArmR")):
        top = Vector((s * shoulder[0], shoulder[1], shoulder[2]))
        part = begin(driver + tag, top, root)
        d = Vector((s * cos(radians(grip)), 0, 0)) + rise * sin(radians(grip))
        along = d.cross(out) * s
        rim = c + d * 0.185
        part["grip"] = list(rim)
        wrist = rim + d * 0.046 * size + out * 0.040 * size - along * 0.018
        path = [top, (s * elbow[0], elbow[1], elbow[2]), wrist]
        tube(mat, path, [r, r * 0.95, r * 0.70], n=9, low=4, curve=2, ink=0.79 if f.detail else 0)
        reach = (wrist - Vector(path[1])).normalized()
        lathe(cuff, wrist, [(-0.082, r * 0.80), (-0.046, r * 0.85)], reach, n=9, low=5, ink=0.5, near=True)
        if not f.detail:
            box(glove, rim + d * 0.02, (hand * 1.5,) * 3, rot=(tilt, 0, 0), bevel=0, ink=0.8)
            finish(part)
            continue
        h.thrifty(0.006)
        h.lined(ball, glove, rim + d * 0.036 * size + out * 0.030 * size, (0.052 * size, 0.060 * size, 0.062 * size), n=9, low=6, ink=0.79)
        h.thrifty(COARSE)
        for i in range(3):
            at = rim + along * (0.044 - i * 0.044) * size
            curl = [(0.050, 0.020), (0.046, -0.026), (0.008, -0.050), (-0.032, -0.036), (-0.040, -0.004)]
            tube(glove, [at + (d * a + out * b) * size for a, b in curl], [0.024 * size] * 4 + [0.017 * size], n=5, curve=1, ink=0.6)
        tube(glove, [rim + (d * 0.03 + out * 0.045) * size, rim + (along * 0.045 + out * 0.047) * size, rim + (along * 0.088 + out * 0.036 - d * 0.008) * size], [0.022 * size, 0.021 * size, 0.013 * size], n=5, curve=1, ink=0.6)
        finish(part)


def legs(mat, r=0.085):
    """Hips in the seat, knees up, and the feet far down the footwell."""
    for s in SIDES:
        tube(mat, [(s * 0.10, -0.20, 0.50), (s * 0.205, 0.12, 0.54), (s * 0.15, 0.40, 0.44)], [r, r * 0.95, r * 0.7], n=5, low=4, curve=2, ink=0.6, near=True)


COARSE = 0.003  # Drivers below the neck. See thrifty() in workforms.py.


def shell_of(skull, mat, **kw):
    """The helmet, rounder than the rest, because everybody looks at the head."""
    h.thrifty(0.002)
    h.lined(skull.dome, mat, n=9, low=18 if f.detail else 6, **kw)
    h.thrifty(COARSE)


def coarse(slack, draw, *args, **kw):
    """Draw with fewer sides, for shapes that sit half hidden under the head."""
    h.thrifty(slack)
    h.lined(draw, *args, n=9, **kw)
    h.thrifty(COARSE)


def body(mat, sections):
    coarse(0.006, torso, mat, sections, low=11 if f.detail else 6, ink=0.79 if f.detail else 1)


def pad(mat, center, radii, **kw):
    coarse(0.0045, ball, mat, center, radii, low=9 if f.detail else 4, ink=0.79 if f.detail else 0, **kw)


def loop(mat, center, radius, bore, ink=0.79, **kw):
    coarse(0.007, torus, mat, center, radius, bore, low=11 if f.detail else 6, m=8, ink=ink if f.detail else 0, **kw)


def limb(mat, points, radii, curve=3):
    """Feelers stand against the sky, so their outline is worth ten sides."""
    h.thrifty(0.0045 if max(radii) > 0.05 else 0.0032)
    tube(mat, points, radii, n=10, low=3, curve=curve, ink=0.79 if f.detail else mat.startswith("Tip"))
    h.thrifty(COARSE)


def eyes(skull, mat, inner, outer, low, high, lift=0.024, **kw):
    """A pair of slanted eyes. `low` and `high` give t at the inner and outer end."""

    def slant(pair):
        return lambda a: pair[0] + (pair[1] - pair[0]) * (abs(a) - inner) / (outer - inner)

    for s in SIDES:
        a = (inner, outer) if s > 0 else (-outer, -inner)
        skull.patch(mat, a, slant(low), slant(high), lift=lift, steps=5 if f.detail else 1, rows=2, **kw)


def feeler_socket(s, base, way, ring="Steel"):
    lathe(ring, base, [(-0.045, 0.062), (0.012, 0.060)], way, n=9, low=6, ink=0, near=True)


def vex():
    """Vex drives the Razor GT and wears its mark: a V of two blades, one longer."""
    P = (0, -0.208, 0.52)
    root = begin("Torso", P)
    body("Suit.Vex", [(-0.20, 0.44, 0.20, 0.16), (-0.22, 0.80, 0.27, 0.18), (-0.20, 0.955, 0.20, 0.145), (-0.19, 1.02, 0.12, 0.10)])
    legs("Suit.Vex")
    for s in SIDES:
        c = Vector((s * 0.285, -0.20, 0.892))
        pad("Skin.Vex", c, (0.122, 0.130, 0.090), rot=(0, s * 0.35, 0))
    # The zip of the suit.
    slab("Steel", [(-0.012, -0.055, 0.62), (0.012, -0.055, 0.62), (0.012, -0.032, 0.93), (-0.012, -0.032, 0.93)], (0, 1, 0), 0.012, near=True)
    box("Horn", (0, -0.035, 0.80), (0.036, 0.022, 0.055), bevel=0, ink=0.5, near=True)
    if f.detail:
        loop("Fleece.Vex", (0, -0.190, 0.950), 0.170, 0.060, tilt=(0.10, 0, 0), ink=0.5)
    loop("Scarf.Vex", (0, -0.185, 1.010), 0.145, 0.062, tilt=(0.12, 0, 0))
    finish(root)
    arms(root, "Torso", "Suit.Vex", "Glove", (0.27, -0.20, 0.87), cuff="Stripe.Vex")

    # A lightning bolt for a scarf end.
    tail = begin("Streamer", (0.169, -0.368, 1.0), root)
    d = Vector((0.62, -0.76, 0)).normalized()
    bolt = [(-0.06, 0.05), (0.29, 0.19), (0.25, 0.07), (0.66, 0.36), (0.36, -0.04), (0.40, 0.08), (-0.04, -0.07)]
    slab("Scarf.Vex", [Vector((0.13, -0.33, 1.0)) + d * u + Vector((0, 0, v)) for u, v in bolt], d.cross(Vector((0, 0, 1))), 0.022, ink=1, bevel=0.010)
    finish(tail)

    head = begin("Pilot", (0, -0.184, 1.024), root)
    skull = Skull((0, -0.155, 1.265), (0.315, 0.325, 0.255), power=0.92, jaw=0.30)
    shell_of(skull, "Skin.Vex")
    # A pale edge under the mark keeps violet off violet.
    for s, brow in ((1, 41), (-1, 69)):
        arm = lambda a: 170 - (abs(a) - 2.5) * 3.5
        skull.patch("Fleece.Vex", (1, 36.5) if s > 0 else (-36.5, -1), lambda a: max(brow, arm(a) - 42), lambda a: max(brow + 6, min(185, arm(a) + 40)), lift=0.009, depth=0.014, steps=6, rows=6, near=True)
    # The mark runs over the whole helmet. From behind it is the first thing you see.
    for s, brow in ((1, 44), (-1, 72)):
        arm = lambda a: 170 - (abs(a) - 2.5) * 3.5
        skull.patch("Stripe.Vex", (2.5, 34) if s > 0 else (-34, -2.5), lambda a: max(brow, arm(a) - 33), lambda a: max(brow + 6, min(181, arm(a) + 31)), lift=0.013, steps=7 if f.detail else 4, rows=8 if f.detail else 4)
    for low, high in ((-22, -15), (33, 40)):
        # The frame of the visor, above and below the glass.
        lean = 0.11 if low < 0 else -0.11
        skull.patch("Steel", (-77, 77), lambda a: low + abs(a) * lean, lambda a: high + abs(a) * lean, lift=0.022, depth=0.022, steps=10, rows=1, near=True)
    skull.patch("Bore", (-74, 74), lambda a: -16 + abs(a) * 0.10, lambda a: 34 - abs(a) * 0.10, lift=0.016, steps=12 if f.detail else 6)
    eyes(skull, "Iris.Vex", 11, 60, (-2, 12), (13, 31))
    # Light on the glass.
    for a0, a1 in ((40, 47),):
        skull.patch("Lens", (a0, a1), lambda a: -9 + (a - 40) * 0.5, lambda a: 6 + (a - 40) * 0.3, lift=0.0175, depth=0.004, steps=1, rows=2, near=True)
    # A sleep mask from the capsule hotel, worn where you can see it.
    skull.patch("Fleece.Vex", (-62, 62), lambda a: 183 + abs(a) * 0.03, 220, lift=0.012, steps=8, rows=2)
    skull.patch("Frame", (-57, 57), lambda a: 187.5 + abs(a) * 0.03, 215, lift=0.018, steps=8 if f.detail else 5, rows=2)
    for s in SIDES:
        # Closed lids: one curve and three lashes each.
        dip = lambda a: 205 - ((abs(a) - 27) / 15) ** 2 * 9
        skull.patch("Fleece.Vex", (s * 12, s * 42), lambda a: dip(a) - 2.7, lambda a: dip(a) + 2.7, lift=0.023, depth=0.010, steps=6 if f.detail else 3, rows=1)
        for a0, way in ((17, -3.5), (27, 0), (37, 3.5)):
            c = [skull.at(s * (a0 + x + way * y), dip(a0) + 1 + y * 7, 0.024) for x, y in ((-1.1, 0), (1.1, 0), (1.1, 1), (-1.1, 1))]
            slab("Fleece.Vex", c, skull.normal(s * a0, 207), 0.003, near=True)
    # Chin guard with three slots.
    skull.patch("Frame", (-30, 30), lambda a: -62, lambda a: -30 + abs(a) * 0.1, lift=0.012, steps=6, rows=3, near=True)
    for a in (-11, 11):
        skull.patch("Steel", (a - 4, a + 4), -52, -38, lift=0.017, depth=0.006, steps=1, rows=1, near=True)
    h.thrifty(0.002)
    for s in SIDES:
        ear = (s * 0.295, -0.17, 1.245)
        lathe("Steel", ear, [(-0.005, 0.107), (0.022, 0.107), (0.036, 0.094)], (s, 0, 0), n=9, low=5, ink=0.79 if f.detail else 0)
        lathe("Frame", ear, [(0.030, 0.074), (0.042, 0.074)], (s, 0, 0), n=9, ink=0, near=True)
        lathe("Stripe.Vex", (s * 0.33, -0.17, 1.245), [(0, 0.052), (0.016, 0.046)], (s, 0, 0), n=9, ink=0, near=True)
        feeler_socket(s, (s * 0.119, -0.021, 1.487), (s * 0.30, -0.05, 1))
    h.thrifty(COARSE)
    finish(head)
    for s, tag in ((-1, "FeelerL"), (1, "FeelerR")):
        o = begin(tag, (s * 0.127, -0.015, 1.507), head)
        limb("Frame", [(s * 0.115, -0.02, 1.46), (s * 0.165, -0.03, 1.62), (s * 0.26, -0.12, 1.76)], [0.042, 0.034, 0.03])
        for t in (0.012,):
            lathe("Stripe.Vex", (s * (0.150 + t * 0.35), -0.0262, 1.572 + t), [(-0.013, 0.040), (0.013, 0.039)], (s * 0.33, -0.06, 1), n=9, ink=0, near=True)
        limb("Tip.Vex", [(s * 0.25, -0.11, 1.745), (s * 0.31, -0.19, 1.84), (s * 0.36, -0.30, 1.95)], [0.036, 0.062, 0.008])
        finish(o)
    return root


def spot(skull, mat, a0, t0, ra, rt, lift, lid=None, steps=9, **kw):
    """An oval on the head. On the back of it a smaller t is higher up. `lid` gives
    the t of an eyelid, for eyes that have seen enough."""

    def reach(a, way):
        return t0 + way * rt * sqrt(max(0.0, 1 - ((a - a0) / ra) ** 2))

    top = lambda a: min(reach(a, 1), max(reach(a, -1), lid(a - a0))) if lid else reach(a, -1)
    skull.patch(mat, (a0 - ra * 0.995, a0 + ra * 0.995), top, lambda a: reach(a, 1), lift=lift, steps=steps if f.detail else 4, rows=2 if f.detail else 1, **kw)


def bruiser():
    """Bruiser, soldier ant and doorman of a club that let nobody in. Terribly
    sorry about it, too. The eyes on the back of the head never leave a rival."""
    root = begin("Bruiser", (0, -0.208, 0.52))
    body("Suit.Bruiser", [(-0.20, 0.46, 0.27, 0.19), (-0.22, 0.78, 0.38, 0.215), (-0.20, 0.97, 0.32, 0.18), (-0.19, 1.03, 0.16, 0.12)])
    legs("Suit.Bruiser", 0.10)
    # A starched collar and the best bow tie in the business.
    lathe("Paper", (0, -0.185, 0.985), [(0, 0.200), (0.075, 0.215)], "Z", n=9, ink=0.79, near=True)
    for s in SIDES:
        slab("Stripe.Bruiser", [(s * 0.012, 0.055, 0.965), (s * 0.135, 0.050, 1.025), (s * 0.135, 0.050, 0.885), (s * 0.012, 0.055, 0.935)], (0, 1, 0.1), 0.022, ink=0.7, near=True)
        slab("Paper", [(s * 0.02, 0.018, 0.93), (s * 0.13, 0.010, 0.93), (s * 0.035, 0.028, 0.66)], (0, 1, 0), 0.010, near=True)
        lathe("Stripe.Bruiser", (s * 0.105, 0.010, 0.73), [(-0.02, 0.022), (0.012, 0.018)], "Y", n=8, ink=0, near=True)
        # Shoulders like a wardrobe, under golden epaulettes.
        pad("Suit.Bruiser", (s * 0.385, -0.20, 0.915), (0.165, 0.175, 0.120))
        c, up = Vector((s * 0.412, -0.20, 1.008)), Vector((s * 0.42, 0, 1)).normalized()
        turn("Stripe.Bruiser", c, [(-0.020, 0.150), (0.026, 0.142), (0.056, 0.080)] if f.detail else [(-0.02, 0.165), (0.045, 0.11)], up, 20, 5, crease=60, ink=0.79 if f.detail else 0)
        if f.detail:
            wavy("Stripe.Bruiser", c, [(-0.075, 0.192), (-0.004, 0.146)], lambda r, a, d: r * (1 if round(a * 22 / (2 * pi)) % 2 else 0.88), up, n=22, crease=25, ink=0)
    box("Stripe.Bruiser", (0, 0.058, 0.95), (0.036, 0.040, 0.046), bevel=0, ink=0.5, near=True)
    finish(root)
    arms(root, "Bruiser", "Suit.Bruiser", "Glove", (0.385, -0.20, 0.86), 0.108, 0.092, (0.46, -0.02, 0.71), cuff="Paper")

    # The umbrella is for guests. There have been no guests.
    foot, top = Vector((-0.475, -0.215, 0.985)), Vector((-0.565, -0.235, 1.500))
    tail = begin("BruiserTail", foot, root)
    way = (top - foot).normalized()
    tube("Wood", [foot, top + way * 0.035], 0.012, n=6, low=3, curve=1, ink=0.5 if f.detail else 0)
    _, u, v = frame(way)
    n = 10 if f.detail else 4
    for i in range(n):
        rim = lambda t, r, d: top + (u * cos(t) + v * sin(t)) * r - way * d
        t0, t1 = i * 2 * pi / n, (i + 1) * 2 * pi / n
        verts = [top, rim(t0, 0.120, 0.042), rim(t1, 0.120, 0.042), rim(t0, 0.215, 0.118), rim((t0 + t1) / 2, 0.198, 0.112), rim(t1, 0.215, 0.118), top - way * 0.075]
        f.form("Candy.Guest" if i % 2 else "Paper", verts, [(0, 1, 2), (1, 3, 4), (1, 4, 2), (2, 4, 5), (6, 4, 3), (6, 5, 4), (6, 3, 1, 0), (6, 0, 2, 5)], crease=20, ink=0.7)
    ball("Stripe.Bruiser", top + way * 0.035, (0.022, 0.022, 0.022), n=8, ink=0, near=True)
    finish(tail)

    head = begin("BruiserHead", (0, -0.046, 1.067), root)
    skull = Skull((0, -0.03, 1.265), (0.345, 0.335, 0.262), power=0.80, jaw=0.05)
    shell_of(skull, "Skin.Bruiser")
    skull.patch("Stripe.Bruiser", (-64, 64), 74, 100, lift=0.013, steps=10 if f.detail else 6, rows=3 if f.detail else 1)
    # The second pair of eyes. One brow is raised, very politely.
    for s in SIDES:
        a0 = s * 27
        lid = (lambda d: 147 - s * d * 0.35) if s < 0 else (lambda d: 143 - s * d * 0.15)
        spot(skull, "Paper", a0, 157, 20, 19, 0.014, lid)
        spot(skull, "Iris.Bruiser", s * 23, 160, 10.5, 12, 0.020, lid, steps=6, near=True)
        spot(skull, "Bore", s * 22, 161, 5.5 if f.detail else 8, 7.5 if f.detail else 10, 0.026, lid, steps=5)
        low = lambda a, s=s: lid(a - s * 27) - (7 if s < 0 else 13)
        skull.patch("Bore", (s * 7, s * 46), low, lambda a: low(a) + 5.5, lift=0.030, depth=0.028, steps=5 if f.detail else 1, rows=1)
        # Light in the eye.
        spot(skull, "Paper", s * 19, 157, 1.9, 2.6, 0.030, steps=4, near=True)
    # A monocle, for the eye that checks the guest list.
    c, out = skull.at(25, 157, 0.020), skull.normal(25, 157)
    if f.detail:
        ring("Horn", c, [(-0.02, 0.124), (0.012, 0.124), (0.012, 0.102)], out, n=24, shut=False, ink=0)
    tube("Horn", [c + Vector((0.085, 0.0, -0.075)), Vector((0.255, -0.29, 1.09)), Vector((0.205, -0.36, 1.035))], 0.008, n=5, curve=3, ink=0, near=True)
    skull.patch("Bore", (-66, 66), -8, 34, lift=0.014, steps=10 if f.detail else 4)
    eyes(skull, "Iris.Bruiser", 9, 52, (0, 14), (12, 32))
    for s in SIDES:
        # Heavy lids in front as well.
        skull.patch("Skin.Bruiser", (s * 8, s * 54), lambda a: 7 + abs(a) * 0.30, lambda a: 16 + abs(a) * 0.36, lift=0.030, depth=0.018, steps=5, rows=1, near=True)
        # Pincers, waxed like a moustache.
        tube("Paper", [(s * 0.13, 0.25, 1.13), (s * 0.24, 0.36, 1.085), (s * 0.13, 0.455, 1.07), (s * 0.055, 0.45, 1.125)], [0.058, 0.055, 0.034, 0.010], n=7, low=3, curve=2, ink=0.79 if f.detail else 0)
        lathe("Stripe.Bruiser", (s * 0.325, -0.04, 1.25), [(-0.02, 0.10), (0.036, 0.088)], (s, 0, 0), n=9, ink=0.5, near=True)
        lathe("Frame", (s * 0.325, -0.04, 1.25), [(0.03, 0.060), (0.044, 0.056)], (s, 0, 0), n=9, ink=0, near=True)
    # An earpiece. Nobody is on the other end.
    h.cable("Paper", [(-0.345, -0.09, 1.19), (-0.350, -0.20, 1.13), (-0.300, -0.27, 1.10), (-0.265, -0.31, 1.03)], 0.012, n=5, curve=3, ink=0)
    finish(head)
    for s, tag in ((-1, "BruiserL"), (1, "BruiserR")):
        o = begin(tag, (s * 0.114, -0.059, 1.542), head)
        limb("Skin.Bruiser", [(s * 0.13, -0.06, 1.47), (s * 0.24, -0.08, 1.62), (s * 0.30, -0.14, 1.76)], [0.07, 0.062, 0.05])
        lathe("Paper", (s * 0.272, -0.103, 1.69), [(-0.012, 0.062), (0.012, 0.0605)], (s * 0.35, -0.30, 1), n=9, ink=0, near=True)
        limb("Tip.Bruiser", [(s * 0.295, -0.135, 1.745), (s * 0.31, -0.20, 1.86), (s * 0.26, -0.30, 1.96)], [0.058, 0.046, 0.008])
        finish(o)
    return root


def phantom():
    """Phantom, a scout who sells speed and has not slept since spring. Everything
    is shaped by the wind, above all the opinion of themselves."""
    root = begin("Phantom", (0, -0.208, 0.52))
    body("Suit.Phantom", [(-0.20, 0.46, 0.17, 0.14), (-0.18, 0.80, 0.22, 0.155), (-0.10, 0.94, 0.19, 0.14), (-0.04, 1.03, 0.10, 0.09)])
    legs("Suit.Phantom", 0.075)
    for s in SIDES:
        pad("Skin.Phantom", (s * 0.235, -0.13, 0.885), (0.10, 0.115, 0.075))
        # Winglets on the shoulders. They do nothing. They cost extra.
        slab("Stripe.Phantom", [(s * 0.245, -0.06, 0.945), (s * 0.355, -0.24, 0.985), (s * 0.385, -0.42, 1.040), (s * 0.250, -0.26, 0.935)], (-s * 0.4, 0, 1), 0.012, ink=0.8, near=True)
    # High collar, against the draught.
    lathe("Glove", (0, -0.060, 0.965), [(0, 0.150), (0.085, 0.168)], (0, 0.15, 1), n=9, low=5, ink=0.79 if f.detail else 0)
    slab("Stripe.Phantom", [(-0.022, 0.030, 0.60), (0.022, 0.030, 0.60), (0.075, 0.055, 0.90), (-0.075, 0.055, 0.90)], (0, 1, 0), 0.020, near=True)
    finish(root)
    arms(root, "Phantom", "Suit.Phantom", "Glove", (0.22, -0.13, 0.86), 0.066, 0.064, (0.31, 0.0, 0.70), cuff="Stripe.Phantom")

    # The stopwatch. It is running. It is always running.
    start = Vector((0.115, -0.230, 0.990))
    tail = begin("PhantomTail", start, root)
    line = [start, Vector((0.205, -0.380, 1.050)), Vector((0.300, -0.520, 1.080)), Vector((0.385, -0.640, 1.150))]
    links, _ = f.smooth(line, [1] * 4, 3)
    for i, (a, b) in enumerate(zip(links, links[1:])) if f.detail else ():
        d = b - a
        box("Horn", (a + b) / 2, (0.016 if i % 2 else 0.036, d.length * 1.12, 0.036 if i % 2 else 0.016), rot=d.to_track_quat("Y", "Z").to_euler(), bevel=0, ink=0.4)
    if not f.detail:
        tube("Horn", [line[0], line[-1]], 0.018, low=3, ink=0)
    c, out = Vector((0.445, -0.720, 1.215)), Vector((0.05, -1, 0.42)).normalized()
    _, u, v = frame(out)
    up = Vector((0, 0.42, 1)).normalized()
    side_ = up.cross(out)
    turn("Horn", c, [(-0.035, 0.120), (0.0, 0.138), (0.034, 0.128)], out, 28, 6, crease=60, ink=1 if f.detail else 0.8, far=False)
    turn("Paper", c, [(0.030, 0.108), (0.040, 0.108)], out, 24, 6, ink=0)
    lathe("Horn", c + up * 0.130, [(0, 0.020), (0.040, 0.020), (0.044, 0.036), (0.070, 0.036)], up, n=8, low=4, ink=0.6, near=True)
    for i in range(12) if f.detail else ():
        t = i * pi / 6
        d = up * cos(t) + side_ * sin(t)
        p = d.cross(out)
        slab("Bore", [c + out * 0.041 + d * q + p * w for q, w in ((0.078, -0.005), (0.078, 0.005), (0.098, 0.005), (0.098, -0.005))], out, 0.002)
    d = (up * 0.45 + side_ * 0.9).normalized()
    p = d.cross(out)
    slab("Stop.Kart", [c + out * 0.044 + d * q + p * w for q, w in ((-0.025, -0.013), (-0.025, 0.013), (0.090, 0.004), (0.090, -0.004))], out, 0.004)
    finish(tail)

    head = begin("PhantomHead", (0, 0.075, 1.045), root)
    skull = Skull((0, 0.02, 1.19), (0.275, 0.32, 0.205), power=1.0, jaw=0.25, tail=1.75)
    shell_of(skull, "Skin.Phantom")
    # The mark: fast forward. Three arrows chase each other over the helmet.
    for i, t in enumerate((158, 131, 104)):
        wide = 40 - i * 4
        for s in SIDES:
            bend = lambda a, t=t: t + abs(a) * 0.62
            skull.patch("Stripe.Phantom", (0, s * wide), lambda a: bend(a) - 15, lambda a: min(190, bend(a)), lift=0.012, steps=5 if f.detail else 2, rows=2 if f.detail else 1)
    skull.patch("Bore", (-80, 80), lambda a: -14 + abs(a) * 0.16, lambda a: 26 - abs(a) * 0.02, lift=0.013, steps=12 if f.detail else 6)
    eyes(skull, "Iris.Phantom", 6, 66, (-1, 12), (9, 22))
    for s in SIDES:
        # Wide awake, technically. The bags below the eyes have bags.
        skull.patch("Skin.Phantom", (s * 5, s * 60), lambda a: 5 + abs(a) * 0.17, lambda a: 14 + abs(a) * 0.20, lift=0.029, depth=0.016, steps=6, rows=1, near=True)
        for low in (-24, -32):
            skull.patch("Suit.Phantom", (s * 12, s * 44), lambda a: low + (abs(a) - 28) ** 2 * 0.020, lambda a: low + 3.6 + (abs(a) - 28) ** 2 * 0.013, lift=0.012, depth=0.010, steps=5, rows=1, near=True)
        # A tail like a swallow.
        fin = [(s * 0.215, -0.045, 1.290), (s * 0.360, -0.340, 1.470), (s * 0.470, -0.640, 1.600), (s * 0.405, -0.560, 1.455), (s * 0.235, -0.400, 1.270), (s * 0.170, -0.340, 1.235)]
        slab("Stripe.Phantom", fin, (-s * 0.75, 0.25, 0.62), 0.016, ink=1, bevel=0.007)
        slab("Skin.Phantom", [Vector(q).lerp(Vector((s * 0.33, -0.34, 1.40)), 0.36) for q in fin[:4]], (-s * 0.75, 0.25, 0.62), 0.0205, near=True)
        lathe("Steel", (s * 0.262, 0.03, 1.185), [(-0.03, 0.085), (0.022, 0.070)], (s, 0.15, 0), n=9, ink=0.79, near=True)
        lathe("Iris.Phantom", (s * 0.262, 0.03, 1.185), [(0.015, 0.045), (0.030, 0.042)], (s, 0.15, 0), n=9, ink=0, near=True)
    # On offer, today only, since April.
    o = Vector((-0.425, -0.590, 1.500))
    tube("Paper", [o + Vector((0, 0, 0.02)), o + Vector((-0.01, -0.02, -0.035))], 0.005, n=4, curve=1, ink=0, near=True)
    label = [(-0.055, -0.185), (0.055, -0.185), (0.055, -0.060), (0.022, -0.028), (-0.022, -0.028), (-0.055, -0.060)]
    slab("Horn", [o + Vector((x - 0.01, -0.025 + z * 0.15, z)) for x, z in label], (0, -1, 0.15), 0.007, ink=0.7, near=True)
    for poly in ([(-0.036, -0.158), (-0.024, -0.158), (0.036, -0.078), (0.024, -0.078)], [(-0.036, -0.082), (-0.016, -0.082), (-0.016, -0.102), (-0.036, -0.102)], [(0.016, -0.134), (0.036, -0.134), (0.036, -0.154), (0.016, -0.154)]):
        slab("Stop.Kart", [o + Vector((x - 0.01, -0.034 + z * 0.15, z)) for x, z in poly], (0, -1, 0.15), 0.003, near=True)
    finish(head)
    for s, tag in ((-1, "PhantomL"), (1, "PhantomR")):
        o = begin(tag, (s * 0.114, 0.062, 1.412), head)
        limb("Suit.Phantom", [(s * 0.10, 0.05, 1.36), (s * 0.17, -0.12, 1.53), (s * 0.24, -0.46, 1.63)], [0.036, 0.03, 0.026])
        limb("Tip.Phantom", [(s * 0.235, -0.44, 1.625), (s * 0.29, -0.70, 1.64), (s * 0.36, -0.98, 1.57)], [0.032, 0.056, 0.008])
        finish(o)
    return root


def rebel():
    """Rebel, a fire ant with opinions. The mohawk is a washing-up brush, which is
    a statement. Nobody has dared to ask about what."""
    root = begin("Rebel", (0, -0.208, 0.52))
    body("Suit.Rebel", [(-0.20, 0.46, 0.20, 0.16), (-0.22, 0.80, 0.265, 0.175), (-0.20, 0.94, 0.22, 0.15), (-0.18, 1.02, 0.12, 0.10)])
    legs("Suit.Rebel")
    for s in SIDES:
        c = Vector((s * 0.285, -0.20, 0.895))
        pad("Suit.Rebel", c, (0.120, 0.130, 0.088))
        # Studs, straight through the denim.
        for a, b in ((-0.42, 0.25), (0.42, 0.25), (0.0, 0.62)) if f.detail else ():
            d = Vector((s * (0.95 - abs(b) * 0.5), a * 1.1, 0.45 + b)).normalized()
            q = c + Vector((d.x * 0.112, d.y * 0.122, d.z * 0.080))
            lathe("Steel", q, [(0, 0.026), (0.062, 0.003)], d, n=6, ink=0.4)
        # The collar stands up by itself.
        wing = [(s * 0.020, -0.345, 0.965), (s * 0.150, -0.300, 0.965), (s * 0.225, -0.150, 0.965), (s * 0.300, -0.185, 1.105), (s * 0.215, -0.350, 1.130), (s * 0.030, -0.390, 1.085)]
        slab("Suit.Rebel", wing[:2] + wing[4:], (s * 0.25, -1, 0.1), 0.016, ink=0.9 if f.detail else 0)
        slab("Suit.Rebel", [wing[1], wing[2], wing[3], wing[4]], (s * 1, -0.7, 0.1), 0.016, ink=0.9, near=True)
        # Patches, sewn on by somebody angry.
        slab("Stripe.Rebel" if s > 0 else "Horn", [(s * 0.075, 0.000, 0.80), (s * 0.180, -0.030, 0.79), (s * 0.170, -0.030, 0.69), (s * 0.070, 0.004, 0.70)], (s * 0.25, 1, 0), 0.012, ink=0.5, near=True)
    loop("Scarf.Rebel", (0, -0.18, 1.0), 0.138, 0.052, tilt=(0.12, 0, 0), ink=0)
    finish(root)
    arms(root, "Rebel", "Skin.Rebel", "Frame", (0.27, -0.20, 0.87), cuff="Stripe.Rebel")
    tail = begin("RebelTail", (0.139, -0.277, 1.029), root)
    for path, wide in (([(0.12, -0.31, 1.02), (0.28, -0.55, 1.13), (0.44, -0.78, 1.07), (0.60, -1.02, 1.20)], [0.10, 0.13, 0.13, 0.04]), ([(0.10, -0.31, 0.98), (0.20, -0.58, 1.0), (0.38, -0.80, 0.90), (0.46, -1.02, 0.98)], [0.09, 0.11, 0.10, 0.035])):
        ribbon("Scarf.Rebel", path, wide, 0.030, curve=2, ink=0.79 if f.detail else 0)
    finish(tail)

    head = begin("RebelHead", (0, -0.048, 1.086), root)
    skull = Skull((0, -0.03, 1.262), (0.305, 0.315, 0.23), power=0.92, jaw=0.12)
    shell_of(skull, "Skin.Rebel")
    skull.patch("Frame", (-86, 86), 172, 188, lift=0.016, steps=12 if f.detail else 4, rows=2 if f.detail else 1)
    # The brush: wood, two rows of bristles, and the handle nobody sawed off.
    skull.patch("Wood", (-14, 14), 62, 168, lift=0.046, depth=0.060, steps=2, rows=6, near=True)
    if f.detail:
        for i, long in enumerate((0.130, 0.205, 0.175, 0.240, 0.200, 0.225, 0.150)):
            # Each tuft is a ragged fan, broad to whoever drives behind.
            t = 70 + i * 13.0
            q, d = skull.at(0, t, 0.030), skull.normal(0, t)
            e = (skull.at(0, t + 4) - skull.at(0, t - 4)).normalized()
            e = (e - d * e.dot(d)).normalized()
            w = d.cross(e)
            lean = 0.018 * (-1) ** i
            at = lambda x, z: q + d * long * z + w * (x + lean * z)
            red = [(-0.050, 0.0), (0.050, 0.0), (0.112, 0.70), (0.070, 0.62), (0.036, 0.76), (0.0, 0.64), (-0.036, 0.76), (-0.070, 0.62), (-0.112, 0.70)]
            tip = red[2:] + [(-0.136, 0.98), (-0.088, 0.88), (-0.050, 1.10), (-0.008, 0.90), (0.040, 1.12), (0.082, 0.89), (0.138, 1.0)]
            slab("Stripe.Rebel", [at(x, z) for x, z in red], e, 0.024, ink=0.79)
            slab("Tip.Rebel", [at(x, z) for x, z in tip], e, 0.020, ink=0.79)
    else:
        crest = [(0.14, 1.46, 0.07), (0.10, 1.66, 0.10), (-0.18, 1.73, 0.11), (-0.42, 1.58, 0.10), (-0.52, 1.36, 0.08), (-0.30, 1.38, 0.07)]
        side("Stripe.Rebel", crest)
    # The handle lies down the back of the head.
    a, b = skull.at(0, 160, 0.055), skull.at(0, 207, 0.075)
    along = (b - a).normalized()
    stick = [(0.0, -0.062), (0.10, -0.034), (0.20, -0.052), (0.255, -0.044), (0.280, 0.0), (0.255, 0.044), (0.20, 0.052), (0.10, 0.034), (0.0, 0.062)]
    cut("Wood", stick, a, along, (1, 0, 0), -0.018, 0.018, holes=[[(0.220 + 0.020 * cos(t), 0.020 * sin(t)) for t in around(8)]] if f.detail else (), ink=0.79 if f.detail else 0)
    # Badges on the back of the head. This is what an argument looks like.
    c, out = skull.at(38, 150, 0.0), skull.normal(38, 150)
    turn("Horn", c, [(-0.01, 0.082), (0.016, 0.078)], out, 20, 4, ink=0.79 if f.detail else 0)
    _, u, v = frame(out)
    up = (Vector((0, 0, 1)) - out * out.z).normalized()
    side_ = up.cross(out)
    for poly in ([(-0.018, 0.058), (0.018, 0.058), (0.010, -0.014), (-0.010, -0.014)], [(-0.013, -0.028), (0.013, -0.028), (0.013, -0.054), (-0.013, -0.054)]):
        slab("Bore", [c + out * 0.018 + side_ * x + up * z for x, z in poly], out, 0.004, near=True)
    c, out = skull.at(-37, 152, 0.010), skull.normal(-37, 152)
    up = (Vector((0, 0, 1)) - out * out.z).normalized()
    side_ = up.cross(out)
    for t in (0.75, -0.75) if f.detail else (0.75,):
        # A plaster on each opinion that met another one.
        d, e = side_ * cos(t) + up * sin(t), up * cos(t) - side_ * sin(t)
        slab("Paper", [c + d * x + e * z for x, z in ((-0.095, -0.028), (0.095, -0.028), (0.095, 0.028), (-0.095, 0.028))], out, 0.013 + 0.003 * t, ink=0.6, near=True)
    # Goggles, a scowl, and a grin with a gap.
    skull.patch("Bore", (-60, 60), -6, 27, lift=0.013, steps=10 if f.detail else 4)
    eyes(skull, "Iris.Rebel", 7, 50, (0, 14), (8, 25))
    for s in SIDES:
        skull.patch("Bore", (s * 12, s * 21), lambda a: 2, lambda a: 9.5, lift=0.030, depth=0.012, steps=2, rows=1, near=True)
    skull.patch("Bore", (-38, 38), lambda a: -40 + abs(a) * 0.34, lambda a: -21 + abs(a) * 0.36, lift=0.010, steps=8, rows=1, near=True)
    for a0, a1 in ((-34, -24), (-22, -12), (-10, -1), (13, 23), (25, 34)):
        skull.patch("Paper", (a0, a1), lambda a: -37 + abs(a) * 0.34, lambda a: -24 + abs(a) * 0.36, lift=0.016, depth=0.008, steps=1, rows=1, near=True)
    if not f.detail:
        skull.patch("Paper", (-34, 34), lambda a: -36 + abs(a) * 0.3, lambda a: -24 + abs(a) * 0.35, lift=0.012, steps=4, rows=1)
    for s in SIDES:
        c = skull.at(s * 24, 47, 0.03)
        a = (s * 0.30, 0.62, 0.72)
        lathe("Frame", c, [(-0.05, 0.115), (0.03, 0.12), (0.045, 0.10)] if f.detail else [(-0.05, 0.115), (0.04, 0.12)], a, n=9, low=5, ink=0.79 if f.detail else 0)
        lathe("Lens", c, [(0.03, 0.088), (0.055, 0.08)], a, n=9, ink=0, near=True)
    finish(head)
    for s, tag in ((-1, "RebelL"), (1, "RebelR")):
        o = begin(tag, (s * 0.114, -0.061, 1.50), head)
        limb("Frame", [(s * 0.13, -0.05, 1.42), (s * 0.24, -0.06, 1.58), (s * 0.33, -0.13, 1.72)], [0.042, 0.034, 0.03])
        if s < 0:
            limb("Tip.Rebel", [(s * 0.32, -0.12, 1.705), (s * 0.40, -0.18, 1.80), (s * 0.40, -0.28, 1.90)], [0.036, 0.055, 0.008])
        else:
            # This one lost a discussion. The plaster is holding up well.
            limb("Tip.Rebel", [(s * 0.32, -0.12, 1.705), (s * 0.405, -0.165, 1.725), (s * 0.470, -0.225, 1.655)], [0.034, 0.052, 0.010])
            lathe("Paper", (s * 0.322, -0.122, 1.705), [(-0.034, 0.045), (0.034, 0.047)], (s * 0.60, -0.35, 0.72), n=9, low=5, ink=0.6 if f.detail else 0)
            slab("Paper", [Vector((s * 0.322, -0.166, 1.705)) + Vector((x, 0, z)) for x, z in ((-0.020, -0.050), (0.028, -0.036), (0.020, 0.050), (-0.028, 0.036))], (0, -1, 0.3), 0.008, ink=0.4, near=True)
        finish(o)
    return root


# ------------------------------------------------------------------- roster

BUILD_CARS = (clip,)
BUILD_DRIVERS = (vex, bruiser, phantom, rebel)


def roster():
    """Return drivers, cars and their distant twins. Nothing is decimated.

    The twins keep their hinges, so heads still turn on the far side of the grid.
    """
    f.paints(PAINTS)
    existing = list(k.kit)
    result = {}
    for level in (0, 1):
        f.detail = level
        drivers, cars, distant = [], [], []
        for name, build in zip(DRIVERS, BUILD_DRIVERS):
            k.kit[:] = []
            h.thrifty(COARSE)
            drivers.append(build())
            h.sides_back()
            if not level:
                distant += k.kit
            else:
                existing += k.kit
        # The game hangs this wheel into every kart. It needs a parent for its hinge.
        k.kit[:] = []
        helm(finish(begin("Cockpit")))
        if not level:
            distant += k.kit
        else:
            existing += k.kit
        for name, build in zip(CARS, BUILD_CARS):
            k.kit[:] = []
            build()
            car = finish(k.kit[-1])
            wheels(name, car)
            cars.append(car)
            if not level:
                distant += k.kit
            else:
                existing += k.kit
        result[level] = distant if not level else (drivers, cars)
    f.detail = 1
    k.kit[:] = existing
    return (*result[1], result[0])
