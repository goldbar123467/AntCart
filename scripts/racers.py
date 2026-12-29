"""Five karts and four drivers, drawn with the clean forms in inkform.py.

The chase camera looks at the back of a kart from seven metres away and a little
above. Each racer is therefore built from a few large shapes with one job each: a
bright body, dark running gear, one signature piece at the tail and a driver whose
head alone gives the name away. Small parts only stay if they read at that range.

All coordinates are in kart space: +Y forward, Z up, wheels on Z = 0.
"""

from math import cos, pi, radians, sin, sqrt

import inkform as f
import kit as k
import workforms as h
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

CARS = ("Roadster", "Coupe", "Trike", "Rail", "Muscle")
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
    "Body.Razor": "b9f51a",
    "Body.Tape": "ff4b93",
    "Body.Flint": "ff3450",
    "Body.Clip": "ffc021",
    "Body.Jaw": "8257ff",
    "Rim.Razor": "b9f51a",
    "Rim.Tape": "2fe0ea",
    "Rim.Flint": "ffc021",
    "Rim.Clip": "ff6a2b",
    "Rim.Jaw": "ff5bb0",
    "Trim.Tape": "2fe0ea",
    "Trim.Flint": "ffc021",
    "Trim.Clip": "ff6a2b",
    "Trim.Jaw": "ffc021",
    "Skin.Vex": "7f62f5",
    "Skin.Bruiser": "553a86",
    "Skin.Phantom": "eaf2ff",
    "Skin.Rebel": "ff6a24",
    "Suit.Vex": "4a4291",
    "Suit.Bruiser": "f4452c",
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


def razor():
    """Razor GT. An open-wheel wedge that carries a safety razor for a wing."""
    B = "Body.Razor"
    begin("Roadster")
    plan("Frame", mirror([(0.27, 1.02), (0.33, 0.34), (0.50, 0.22), (0.50, -0.40), (0.34, -0.52), (0.30, -1.04)]), 0.12, 0.21)
    side(B, [(1.17, 0.15, 0.17), (1.17, 0.25, 0.17), (0.42, 0.60, 0.31), (0.22, 0.63, 0.33), (0.22, 0.17, 0.33)], bevel=0.035)
    up = (0, -0.906, 0.423)
    slab("Frame", [(x, y, 0.25 + (1.17 - y) * 0.4667) for x, y in [(-0.13, 1.06), (0.13, 1.06), (0.23, 0.50), (-0.23, 0.50)]], (0, 0.423, 0.906), 0.012)
    digits("Paper", "07", (0, 0.77, 0.451), (-1, 0, 0), up, 0.30, 0.008, near=True)
    # Front wing in one piece, swept back to the tips.
    plan(B, mirror([(0.14, 1.36), (0.80, 1.22), (0.93, 1.02), (0.80, 1.0), (0.20, 1.12)]), 0.075, 0.135, bevel=0.018)
    both(lambda s: side(B, [(1.25, 0.05, 0.022), (1.16, 0.24, 0.02), (0.96, 0.24, 0.02), (0.92, 0.05, 0.022)], x=s * 0.915, bevel=0.012, ink=0.9))
    # Side pods with one dark mouth each.
    both(lambda s: box(B, (s * 0.44, -0.05, 0.33), (0.25, 0.66, 0.30), top=(0.72, 0.88), shift=(-s * 0.03, -0.03), bevel=0.035))
    both(lambda s: box("Bore", (s * 0.44, 0.285, 0.33), (0.17, 0.03, 0.17), top=(0.8, 1), bevel=0, ink=0))
    both(lambda s: tube("Frame", [(s * 0.24, 0.62, 0.33), (s * 0.60, 0.609, 0.35)], 0.04, n=6, low=4, ink=0.7))
    both(lambda s: tube("Frame", [(s * 0.24, -0.777, 0.36), (s * 0.56, -0.777, 0.41)], 0.05, n=6, low=4, ink=0.7))
    seat()
    # Engine cover falls from the headrest to a flat tail.
    side(B, [(-0.52, 0.22, 0.29), (-0.52, 0.80, 0.18), (-0.66, 0.80, 0.18), (-1.12, 0.54, 0.29), (-1.17, 0.50, 0.29), (-1.13, 0.20, 0.27)], bevel=0.035)
    box("Frame", (0, -1.165, 0.335), (0.50, 0.05, 0.23), top=(1.06, 1), bevel=0.015)
    box("Stop.Kart", (0, -1.185, 0.475), (0.58, 0.05, 0.06), bevel=0.01, ink=0.7)
    both(lambda s: pipe_end("Steel", (s * 0.14, -1.27, 0.315), 0.098, (0, -1, 0.05), 0.16, "Lamp.Kart"))
    # The blade. Its slot is what makes it a razor and not just a wing.
    both(lambda s: side("Frame", [(-0.86, 0.55, 0.026), (-0.98, 1.04, 0.026), (-1.12, 1.04, 0.026), (-1.02, 0.50, 0.026)], x=s * 0.24, bevel=0.01, ink=0.8))
    # The cutting edge hangs low enough to stay hidden from the chase camera, where
    # it would be a sliver between two ink lines.
    box("Steel", (0, -0.885, 1.0), (1.50, 0.10, 0.05), top=(1, 0.5), rot=(-0.2, 0, 0), bevel=0.01, ink=0.8)
    box(B, (0, -1.07, 1.077), (1.52, 0.28, 0.055), rot=(-0.2, 0, 0), bevel=0.014)
    box(B, (0, -1.23, 1.135), (1.52, 0.05, 0.13), rot=(-0.2, 0, 0), bevel=0.014)
    rise = 0.2027
    top = lambda y: 1.106 - (y + 1.06) * rise
    slot = [(-0.44, 0), (-0.38, 0.045), (0.38, 0.045), (0.44, 0), (0.38, -0.045), (-0.38, -0.045)]
    slab("Bore", [(x, y - 1.06, top(y - 1.06)) for x, y in slot], (0, rise, 1), 0.007)
    both(lambda s: slab("Bore", [(s * 0.60 + x, y - 1.06, top(y - 1.06)) for x, y in [(0, 0.055), (0.055, 0), (0, -0.055), (-0.055, 0)]], (0, rise, 1), 0.007, near=True))
    both(lambda s: side(B, [(-0.80, 0.94, 0.03), (-0.86, 1.18, 0.03), (-1.26, 1.32, 0.03), (-1.33, 1.02, 0.03), (-1.16, 0.88, 0.03)], x=s * 0.775, bevel=0.014))


def tape():
    """Tape Deck 90. A boxy coupe with a cassette for a tail."""
    B = "Body.Tape"
    begin("Coupe")
    plan("Frame", mirror([(0.50, 1.10), (0.52, 0.2), (0.52, -1.1)]), 0.10, 0.20)
    side(B, [(1.26, 0.17, 0.50), (1.27, 0.31, 0.50), (0.98, 0.43, 0.50), (0.34, 0.63, 0.45), (0.22, 0.64, 0.44), (0.22, 0.17, 0.46)], bevel=0.035)
    box("Trim.Tape", (0, 1.27, 0.155), (1.66, 0.14, 0.10), top=(0.94, 0.8), bevel=0.02)
    both(lambda s: box("Lamp.Kart", (s * 0.33, 1.262, 0.33), (0.30, 0.06, 0.075), bevel=0.008, ink=0.7))
    both(
        lambda s: slab(
            "Paper",
            [(s * x, y, 0.43 + (0.98 - y) * 0.3125) for x, y in [(0.30, 0.94), (0.40, 0.94), (0.24, 0.40), (0.13, 0.40)]],
            (0, 0.3, 0.95),
            0.01,
        )
    )
    both(lambda s: fender(B, s * 0.72, 0.185, 0.683, 0.295, 0.335, [(1.12, 0.27), (1.10, 0.50), (0.90, 0.67), (0.46, 0.67), (0.26, 0.27)], bevel=0.03))
    both(lambda s: box(B, (s * 0.60, -0.02, 0.33), (0.26, 0.62, 0.26), top=(0.8, 1), shift=(-s * 0.025, 0), bevel=0.03))
    both(lambda s: box("Trim.Tape", (s * 0.735, -0.02, 0.30), (0.03, 0.56, 0.06), bevel=0, ink=0))
    both(lambda s: fender(B, s * 0.68, 0.235, -0.75, 0.375, 0.41, [(-0.24, 0.27), (-0.30, 0.70), (-0.56, 0.88), (-1.02, 0.86), (-1.25, 0.70), (-1.25, 0.27)], bevel=0.035))
    seat()
    side(B, [(-0.54, 0.20, 0.45), (-0.54, 0.78, 0.45), (-1.17, 0.76, 0.45), (-1.19, 0.22, 0.45)], bevel=0.03)
    side(B, [(-0.98, 0.82, 0.88), (-1.30, 0.985, 0.90), (-1.36, 0.94, 0.90), (-1.20, 0.76, 0.88)], bevel=0.018)
    # The cassette fills the whole rear face.
    box("Paper", (0, -1.262, 0.545), (1.20, 0.07, 0.385), bevel=0.025)
    box("Trim.Tape", (0, -1.297, 0.685), (1.10, 0.02, 0.06), bevel=0, ink=0)
    box("Bore", (0, -1.297, 0.555), (0.78, 0.024, 0.165), bevel=0, ink=0)
    for s in SIDES:
        lathe("Paper", (s * 0.23, -1.30, 0.555), [(0, 0.072), (0.022, 0.072)], (0, -1, 0), n=14, low=8, ink=0)
        lathe("Bore", (s * 0.23, -1.32, 0.555), [(0, 0.033), (0.01, 0.033)], (0, -1, 0), n=6, low=6, ink=0)
    box("Frame", (0, -1.29, 0.40), (0.62, 0.05, 0.075), top=(0.86, 1), bevel=0.008, ink=0.6)
    both(lambda s: box("Stop.Kart", (s * 0.755, -1.255, 0.60), (0.24, 0.06, 0.15), bevel=0.012, ink=0.8))
    box("Frame", (0, -1.25, 0.255), (1.70, 0.12, 0.13), bevel=0.02)
    # Two stacks frame the driver from behind.
    for s in SIDES:
        tube("Steel", [(s * 0.52, -0.72, 0.78), (s * 0.60, -0.80, 1.02), (s * 0.66, -0.90, 1.27)], 0.075, n=10, low=6)
        pipe_end("Trim.Tape", (s * 0.675, -0.922, 1.325), 0.095, (s * 0.22, -0.42, 1), 0.10)


def flint():
    """Flint Trike. Matches for exhausts, a flame for a tail, one fat tyre."""
    B, T = "Body.Flint", "Trim.Flint"
    begin("Trike")
    side(
        B,
        [(1.27, 0.40, 0.09), (1.16, 0.56, 0.12), (0.62, 0.80, 0.21), (0.34, 0.82, 0.23), (0.18, 0.60, 0.26), (0.18, 0.24, 0.22), (1.02, 0.27, 0.12)],
        bevel=0.035,
    )
    slab(T, [(-0.05, 1.10, 0.587), (0.05, 1.10, 0.587), (0.15, 0.64, 0.791), (-0.15, 0.64, 0.791)], (0, 0.405, 0.914), 0.012)
    box("Lamp.Kart", (0, 1.245, 0.475), (0.15, 0.06, 0.09), rot=(0.6, 0, 0), bevel=0.01, ink=0.8)
    plan("Frame", mirror([(0.24, 0.30), (0.42, 0.05), (0.42, -0.40), (0.30, -0.50)]), 0.20, 0.32)
    both(lambda s: side(B, [(0.62, 0.36, 0.05), (0.42, 0.62, 0.05), (-0.26, 0.66, 0.05), (-0.52, 0.52, 0.05), (-0.36, 0.26, 0.05), (0.36, 0.22, 0.05)], x=s * 0.40, bevel=0.025))
    for s in SIDES:
        tube("Steel", [(s * 0.08, 0.86, 0.46), (s * 0.58, 0.683, 0.35)], 0.045, n=8, low=5, curve=1)
        tube("Frame", [(s * 0.10, 0.60, 0.32), (s * 0.58, 0.683, 0.28)], 0.036, n=6, low=4, curve=1, ink=0.7)
        hoop(B, s * 0.675, 0.17, 0.683, 0.316, 0.345, 0.045, 48, 165, bevel=0.014)
        tube("Steel", [(s * 0.40, -0.30, 0.34), (s * 0.41, -0.821, 0.472)], 0.05, n=8, low=5, curve=1)
    seat(0.90, 0.24)
    # Mudguard, tail lamp and a pair of flame fins.
    hoop(B, 0, 0.37, -0.821, 0.472, 0.52, 0.05, 28, 168, bevel=0.02)
    hoop(T, 0, 0.08, -0.821, 0.472, 0.565, 0.014, 34, 150, ink=0, bevel=0)
    box("Stop.Kart", (0, -1.40, 0.70), (0.52, 0.05, 0.075), rot=(-0.35, 0, 0), bevel=0.01, ink=0.8)
    for s in SIDES:
        out = Vector((s * 0.62, 0, 0.78)).normalized()
        base = Vector((s * 0.20, 0, 0.98))
        blade = [(-0.48, -0.02), (-0.66, 0.36), (-1.02, 0.66), (-0.98, 0.42), (-1.30, 0.50), (-1.16, 0.22), (-1.24, -0.02)]
        flat = Vector((0, 1, 0)).cross(out)
        slab(B, [base + Vector((0, y, 0)) + out * h for y, h in blade], flat, 0.028, ink=1, bevel=0.012)
        core = [(-0.72, 0.02), (-0.78, 0.26), (-0.94, 0.40), (-0.93, 0.22), (-1.08, 0.24), (-1.04, 0.02)]
        slab(T, [base + Vector((0, y, 0)) + out * h for y, h in core], flat, 0.036, near=True)
        # A match on each side, struck end last.
        tube("Paper", [(s * 0.49, 0.18, 0.34), (s * 0.49, -1.02, 0.62)], 0.042, n=6, low=4, curve=1, ink=0.8)
        ball(T, (s * 0.49, -1.10, 0.638), (0.075, 0.13, 0.075), rot=(-0.23, 0, 0), n=12, low=6)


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


def jaw():
    """Staple Jaw. A strongbox with teeth in front and binder clips behind."""
    B, T = "Body.Jaw", "Trim.Jaw"
    begin("Muscle")
    plan("Frame", mirror([(0.52, 1.08), (0.54, 0.2), (0.54, -1.12)]), 0.10, 0.20)
    side(B, [(1.08, 0.20, 0.47), (1.10, 0.50, 0.47), (0.92, 0.60, 0.47), (0.24, 0.69, 0.47), (0.22, 0.20, 0.47)], bevel=0.035)
    box("Frame", (0, 0.66, 0.665), (0.40, 0.46, 0.13), rot=(-0.13, 0, 0), top=(0.8, 0.86), bevel=0.02)
    box(T, (0, 0.905, 0.665), (0.30, 0.03, 0.055), bevel=0, ink=0)
    # Upper and lower jaw with four teeth.
    box("Bore", (0, 1.10, 0.35), (0.86, 0.06, 0.22), bevel=0, ink=0)
    side("Steel", [(1.06, 0.52, 0.50), (1.30, 0.45, 0.46), (1.33, 0.37, 0.46), (1.06, 0.40, 0.50)], bevel=0.018)
    side("Steel", [(1.06, 0.24, 0.52), (1.32, 0.19, 0.48), (1.32, 0.11, 0.48), (1.06, 0.12, 0.52)], bevel=0.018)
    for x in (-0.34, -0.115, 0.115, 0.34):
        slab("Steel", [(x - 0.08, 1.325, 0.41), (x + 0.08, 1.325, 0.41), (x, 1.32, 0.235)], (0, 1, 0), 0.02, ink=0.8)
    both(lambda s: box("Lamp.Kart", (s * 0.34, 1.095, 0.525), (0.20, 0.06, 0.07), bevel=0.008, ink=0.7))
    both(lambda s: fender(B, s * 0.72, 0.18, 0.683, 0.317, 0.36, [(1.16, 0.26), (1.16, 0.60), (1.02, 0.74), (0.40, 0.74), (0.26, 0.60), (0.24, 0.26)], bevel=0.03))
    both(lambda s: fender(B, s * 0.70, 0.215, -0.75, 0.388, 0.425, [(-0.26, 0.26), (-0.28, 0.72), (-0.42, 0.88), (-1.12, 0.88), (-1.25, 0.74), (-1.25, 0.26)], bevel=0.03))
    both(lambda s: box(T, (s * 0.72, 0.70, 0.745), (0.13, 0.56, 0.02), bevel=0, ink=0))
    both(lambda s: box(T, (s * 0.70, -0.77, 0.885), (0.13, 0.66, 0.02), bevel=0, ink=0))
    # Side pipes run in the gap between the arches.
    for s in SIDES:
        box(B, (s * 0.52, -0.02, 0.38), (0.16, 0.60, 0.34), bevel=0.025)
        tube("Steel", [(s * 0.66, 0.24, 0.27), (s * 0.68, -0.26, 0.27)], 0.075, n=10, low=6, curve=1)
    seat()
    side(B, [(-0.54, 0.20, 0.49), (-0.54, 0.80, 0.49), (-1.17, 0.80, 0.49), (-1.19, 0.22, 0.49)], bevel=0.03)
    box("Frame", (0, -1.255, 0.53), (1.58, 0.05, 0.28), bevel=0.02)
    box("Stop.Kart", (0, -1.285, 0.60), (1.40, 0.04, 0.075), bevel=0.008, ink=0.6)
    box("Steel", (0, -1.29, 0.27), (1.62, 0.12, 0.13), bevel=0.025)
    for s in SIDES:
        pipe_end("Steel", (s * 0.30, -1.31, 0.455), 0.062, (0, -1, 0), 0.08)
        # Binder clips.
        x = s * 0.40
        side(T, [(-0.82, 0.80, 0.25), (-1.21, 0.80, 0.25), (-1.06, 1.04, 0.21), (-0.98, 1.04, 0.21)], x=x, bevel=0.02)
        loop = [(-0.09, 1.02), (-0.16, 1.17), (-0.135, 1.32), (0, 1.38), (0.135, 1.32), (0.16, 1.17), (0.09, 1.02)]
        tube("Steel", [(x + a, -1.03 - (z - 1.03) * 0.42, z) for a, z in loop], 0.03, n=7, low=4, ink=0.85)


# ------------------------------------------------------------------ wheels

# name, pivot, radius, width, spokes, chunky tread
WHEELS = {
    "Roadster": ([("FrontL", (0.669, 0.609, 0.354), 0.345, 0.30), ("RearL", (0.637, -0.777, 0.416), 0.402, 0.40)], "Rim.Razor", 5, False),
    "Coupe": ([("FrontL", (0.706, 0.683, 0.295), 0.287, 0.28), ("RearL", (0.646, -0.75, 0.375), 0.362, 0.38)], "Rim.Tape", 4, False),
    "Trike": ([("FrontL", (0.651, 0.683, 0.316), 0.308, 0.27), ("Rear", (0, -0.821, 0.472), 0.47, 0.60)], "Rim.Flint", 3, False),
    "Rail": ([("FrontL", (0.697, 0.683, 0.353), 0.350, 0.31), ("RearL", (0.668, -0.75, 0.405), 0.395, 0.38)], "Rim.Clip", 5, True),
    "Muscle": ([("FrontL", (0.686, 0.683, 0.317), 0.309, 0.30), ("RearL", (0.649, -0.75, 0.388), 0.374, 0.40)], "Rim.Jaw", 5, False),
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
    prefix = "" if name == "Roadster" else name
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
        tube(mat, path, [r, r * 0.95, r * 0.70], n=9, low=4, curve=3, ink=0.79 if f.detail else 1)
        reach = (wrist - Vector(path[1])).normalized()
        lathe(cuff, wrist, [(-0.082, r * 0.80), (-0.046, r * 0.85)], reach, n=9, low=5, ink=0.79, near=True)
        if not f.detail:
            box(glove, rim + d * 0.02, (hand * 1.5,) * 3, rot=(tilt, 0, 0), bevel=0, ink=0.8)
            finish(part)
            continue
        h.lined(ball, glove, rim + d * 0.036 * size + out * 0.030 * size, (0.052 * size, 0.060 * size, 0.062 * size), n=9, low=6, ink=0.79)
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
    h.lined(skull.dome, mat, n=9, low=20 if f.detail else 8, **kw)
    h.thrifty(COARSE)


def body(mat, sections):
    h.lined(torso, mat, sections, n=9, low=12 if f.detail else 7, ink=0.79 if f.detail else 1)


def pad(mat, center, radii, **kw):
    h.lined(ball, mat, center, radii, n=9, low=9 if f.detail else 6, ink=0.79 if f.detail else 0, **kw)


def loop(mat, center, radius, bore, **kw):
    h.lined(torus, mat, center, radius, bore, n=9, low=12 if f.detail else 7, m=8, ink=0.79 if f.detail else 0, **kw)


def limb(mat, points, radii, curve=4):
    """Feelers stand against the sky, so their outline is worth ten sides."""
    h.thrifty(0.0045 if max(radii) > 0.05 else 0.0032)
    tube(mat, points, radii, n=10, low=3, curve=curve, ink=0.79 if f.detail else 1)
    h.thrifty(COARSE)


def eyes(skull, mat, inner, outer, low, high, lift=0.024, **kw):
    """A pair of slanted eyes. `low` and `high` give t at the inner and outer end."""

    def slant(pair):
        return lambda a: pair[0] + (pair[1] - pair[0]) * (abs(a) - inner) / (outer - inner)

    for s in SIDES:
        a = (inner, outer) if s > 0 else (-outer, -inner)
        skull.patch(mat, a, slant(low), slant(high), lift=lift, steps=5, rows=2, **kw)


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
    h.thrifty(0.006)
    loop("Scarf.Vex", (0, -0.185, 1.0), 0.145, 0.065, tilt=(0.12, 0, 0))
    h.thrifty(COARSE)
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
    # The mark runs over the whole helmet. From behind it is the first thing you see.
    for s, brow in ((1, 44), (-1, 72)):
        arm = lambda a: 170 - (abs(a) - 2.5) * 3.5
        skull.patch("Stripe.Vex", (2.5, 34) if s > 0 else (-34, -2.5), lambda a: max(brow, arm(a) - 33), lambda a: max(brow + 6, min(181, arm(a) + 31)), lift=0.013, steps=7 if f.detail else 6, rows=8 if f.detail else 6)
    for low, high in ((-22, -15), (33, 40)):
        # The frame of the visor, above and below the glass.
        lean = 0.11 if low < 0 else -0.11
        skull.patch("Steel", (-77, 77), lambda a: low + abs(a) * lean, lambda a: high + abs(a) * lean, lift=0.022, depth=0.022, steps=10, rows=1, near=True)
    skull.patch("Bore", (-74, 74), lambda a: -16 + abs(a) * 0.10, lambda a: 34 - abs(a) * 0.10, lift=0.016, steps=12 if f.detail else 8)
    eyes(skull, "Iris.Vex", 11, 60, (-2, 12), (13, 31))
    # Light on the glass.
    for a0, a1 in ((40, 47), (50, 53)):
        skull.patch("Lens", (a0, a1), lambda a: -9 + (a - 40) * 0.5, lambda a: 6 + (a - 40) * 0.3, lift=0.0175, depth=0.004, steps=1, rows=2, near=True)
    skull.patch("Frame", (-58, 58), 186, 222, lift=0.014, steps=8, rows=2)
    # Chin guard with three slots.
    skull.patch("Frame", (-30, 30), lambda a: -62, lambda a: -30 + abs(a) * 0.1, lift=0.012, steps=6, rows=3, near=True)
    for a in (-15, 0, 15):
        skull.patch("Steel", (a - 4, a + 4), -52, -38, lift=0.017, depth=0.006, steps=1, rows=1, near=True)
    h.thrifty(0.002)
    for s in SIDES:
        ear = (s * 0.295, -0.17, 1.245)
        lathe("Steel", ear, [(-0.005, 0.107), (0.022, 0.107), (0.036, 0.094)], (s, 0, 0), n=9, low=6, ink=0.79 if f.detail else 0)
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


def bruiser():
    root = begin("Bruiser", (0, -0.208, 0.52))
    body("Suit.Bruiser", [(-0.20, 0.46, 0.27, 0.19), (-0.21, 0.66, 0.33, 0.21), (-0.23, 0.84, 0.38, 0.215), (-0.20, 0.97, 0.30, 0.18), (-0.19, 1.03, 0.16, 0.12)])
    legs("Suit.Bruiser", 0.10)
    for s in SIDES:
        pad("Suit.Bruiser", (s * 0.37, -0.20, 0.93), (0.16, 0.17, 0.12))
    # A bottle cap for a back plate.
    c = Vector((0, -0.425, 0.80))
    n = 12 if f.detail else 8
    crimp = [(0.150 if i % 2 else 0.132) for i in range(2 * n)]
    slab("Horn", [c + Vector((r * cos(i * pi / n), 0, r * sin(i * pi / n))) for i, r in enumerate(crimp)], (0, -1, 0), 0.03, ink=0.8)
    lathe("Bore", c + Vector((0, -0.03, 0)), [(0, 0.10), (0.008, 0.10)], (0, -1, 0), n=14, low=8, ink=0)
    slab("Horn", [c + Vector((x, -0.042, z)) for x, z in [(0.015, 0.085), (-0.05, -0.01), (-0.005, -0.01), (-0.02, -0.085), (0.05, 0.02), (0.005, 0.02)]], (0, -1, 0), 0.006, near=True)
    finish(root)
    arms(root, "Bruiser", "Skin.Bruiser", "Glove", (0.37, -0.20, 0.86), 0.105, 0.09, (0.45, -0.02, 0.71))
    head = begin("BruiserHead", (0, -0.046, 1.067), root)
    skull = Skull((0, -0.03, 1.265), (0.345, 0.335, 0.262), power=0.80, jaw=0.05)
    shell_of(skull, "Skin.Bruiser")
    skull.patch("Stripe.Bruiser", (-64, 64), 76, 108, lift=0.013, steps=10, rows=3)
    # False eyes on the back of the shell, as a beetle wears them.
    for s in SIDES:
        spot = lambda a, d: sqrt(max(0.0, 1 - ((abs(a) - 30) / 16.5) ** 2)) * d
        skull.patch("Stripe.Bruiser", (s * 14, s * 46), lambda a: 158 - spot(a, 15), lambda a: 158 + spot(a, 15), lift=0.014, steps=10, rows=2)
        skull.patch("Bore", (s * 24, s * 36), lambda a: 151, lambda a: 165, lift=0.022, steps=2, rows=1)
    skull.patch("Bore", (-66, 66), -8, 34, lift=0.014, steps=10)
    eyes(skull, "Iris.Bruiser", 9, 52, (0, 14), (12, 32))
    # Pincers
    for s in SIDES:
        limb("Paper", [(s * 0.17, 0.22, 1.13), (s * 0.22, 0.38, 1.10), (s * 0.07, 0.46, 1.055)], [0.06, 0.055, 0.012])
        lathe("Stripe.Bruiser", (s * 0.325, -0.04, 1.25), [(-0.02, 0.10), (0.04, 0.085)], (s, 0, 0), n=8, low=6)
    finish(head)
    for s, tag in ((-1, "BruiserL"), (1, "BruiserR")):
        o = begin(tag, (s * 0.114, -0.059, 1.542), head)
        limb("Skin.Bruiser", [(s * 0.13, -0.06, 1.47), (s * 0.24, -0.08, 1.62), (s * 0.30, -0.14, 1.76)], [0.07, 0.062, 0.05])
        limb("Tip.Bruiser", [(s * 0.295, -0.135, 1.745), (s * 0.31, -0.20, 1.86), (s * 0.26, -0.30, 1.96)], [0.058, 0.046, 0.008])
        finish(o)
    return root


def phantom():
    root = begin("Phantom", (0, -0.208, 0.52))
    body("Suit.Phantom", [(-0.20, 0.46, 0.17, 0.14), (-0.20, 0.64, 0.18, 0.15), (-0.17, 0.82, 0.22, 0.155), (-0.10, 0.94, 0.19, 0.14), (-0.04, 1.03, 0.10, 0.09)])
    legs("Suit.Phantom", 0.075)
    for s in SIDES:
        pad("Skin.Phantom", (s * 0.235, -0.13, 0.885), (0.10, 0.115, 0.075))
    slab("Stripe.Phantom", [(-0.035, -0.375, 0.56), (0.035, -0.375, 0.56), (0.07, -0.335, 0.90), (-0.07, -0.335, 0.90)], (0, -1, 0.1), 0.02)
    finish(root)
    arms(root, "Phantom", "Suit.Phantom", "Glove", (0.22, -0.13, 0.86), 0.066, 0.064, (0.31, 0.0, 0.70))
    head = begin("PhantomHead", (0, 0.075, 1.045), root)
    skull = Skull((0, 0.02, 1.19), (0.275, 0.32, 0.205), power=1.0, jaw=0.25, tail=1.75)
    shell_of(skull, "Skin.Phantom")
    skull.patch("Stripe.Phantom", (-11, 11), lambda a: 60 + abs(a), 184, lift=0.012, steps=4, rows=10)
    skull.patch("Bore", (-80, 80), lambda a: -14 + abs(a) * 0.16, lambda a: 26 - abs(a) * 0.02, lift=0.013, steps=12)
    eyes(skull, "Iris.Phantom", 6, 66, (-1, 12), (9, 22))
    for s in SIDES:
        # Side fins sweep past the tail of the helmet.
        slab("Stripe.Phantom", [(s * 0.262, 0.06, 1.15), (s * 0.262, 0.04, 1.26), (s * 0.27, -0.50, 1.36), (s * 0.28, -0.26, 1.18)], (s, 0, 0.1), 0.02, ink=0.9)
    finish(head)
    for s, tag in ((-1, "PhantomL"), (1, "PhantomR")):
        o = begin(tag, (s * 0.114, 0.062, 1.412), head)
        limb("Suit.Phantom", [(s * 0.10, 0.05, 1.36), (s * 0.17, -0.12, 1.53), (s * 0.24, -0.46, 1.63)], [0.036, 0.03, 0.026])
        limb("Tip.Phantom", [(s * 0.235, -0.44, 1.625), (s * 0.29, -0.70, 1.64), (s * 0.36, -0.98, 1.57)], [0.032, 0.056, 0.008])
        finish(o)
    return root


def rebel():
    root = begin("Rebel", (0, -0.208, 0.52))
    body("Suit.Rebel", [(-0.20, 0.46, 0.20, 0.16), (-0.21, 0.64, 0.22, 0.17), (-0.22, 0.82, 0.27, 0.175), (-0.20, 0.94, 0.22, 0.15), (-0.18, 1.02, 0.12, 0.10)])
    legs("Suit.Rebel")
    for s in SIDES:
        pad("Suit.Rebel", (s * 0.28, -0.20, 0.90), (0.115, 0.125, 0.085))
        # Taped cross on the jacket.
        slab("Paper", [(-s * 0.15, -0.40, 0.68), (-s * 0.09, -0.402, 0.64), (s * 0.15, -0.395, 0.88), (s * 0.09, -0.392, 0.92)], (0, -1, 0), 0.02 + 0.003 * s)
    loop("Scarf.Rebel", (0, -0.18, 1.0), 0.14, 0.06, tilt=(0.12, 0, 0))
    finish(root)
    arms(root, "Rebel", "Skin.Rebel", "Frame", (0.27, -0.20, 0.87))
    tail = begin("RebelTail", (0.139, -0.277, 1.029), root)
    ribbon("Scarf.Rebel", [(0.12, -0.31, 1.02), (0.28, -0.55, 1.13), (0.44, -0.78, 1.07), (0.60, -1.02, 1.20)], [0.10, 0.13, 0.13, 0.04], 0.035, bevel=0.01, curve=4, ink=0.79 if f.detail else 1)
    ribbon("Scarf.Rebel", [(0.10, -0.31, 0.98), (0.20, -0.58, 1.0), (0.38, -0.80, 0.90), (0.46, -1.02, 0.98)], [0.09, 0.11, 0.10, 0.035], 0.035, bevel=0.01, curve=4, ink=0.79 if f.detail else 1)
    finish(tail)
    head = begin("RebelHead", (0, -0.048, 1.086), root)
    skull = Skull((0, -0.03, 1.262), (0.305, 0.315, 0.23), power=0.92, jaw=0.12)
    shell_of(skull, "Skin.Rebel")
    # Goggle strap, then a mohawk that runs from brow to nape.
    skull.patch("Frame", (-86, 86), 168, 186, lift=0.016, steps=12, rows=2)
    crest = [(0.20, 1.40, 0.05), (0.17, 1.60, 0.03), (0.03, 1.53, 0.055), (-0.06, 1.72, 0.03), (-0.18, 1.56, 0.06), (-0.34, 1.69, 0.03), (-0.34, 1.44, 0.065), (-0.50, 1.49, 0.03), (-0.40, 1.20, 0.06), (-0.24, 1.33, 0.07), (0, 1.44, 0.06)]
    side("Stripe.Rebel", crest, bevel=0.014)
    skull.patch("Bore", (-60, 60), -6, 27, lift=0.013, steps=10)
    eyes(skull, "Iris.Rebel", 7, 50, (0, 12), (10, 25))
    skull.patch("Paper", (-34, 34), lambda a: -36 + abs(a) * 0.3, lambda a: -24 + abs(a) * 0.35, lift=0.012, steps=8, rows=1)
    skull.patch("Bore", (-32, 32), lambda a: -31 + abs(a) * 0.3, lambda a: -29 + abs(a) * 0.35, lift=0.018, steps=8, rows=1, near=True)
    for s in SIDES:
        c = skull.at(s * 24, 47, 0.03)
        a = (s * 0.30, 0.62, 0.72)
        lathe("Frame", c, [(-0.05, 0.115), (0.03, 0.12), (0.045, 0.10)], a, n=14, low=8)
        lathe("Lens", c, [(0.03, 0.088), (0.055, 0.08)], a, n=12, low=8, ink=0)
        lathe("Frame", (s * 0.29, -0.05, 1.27), [(-0.02, 0.07), (0.03, 0.06)], (s, 0, 0), n=10, low=6, ink=0.8)
    finish(head)
    for s, tag in ((-1, "RebelL"), (1, "RebelR")):
        o = begin(tag, (s * 0.114, -0.061, 1.50), head)
        limb("Frame", [(s * 0.13, -0.05, 1.42), (s * 0.24, -0.06, 1.58), (s * 0.33, -0.13, 1.72)], [0.042, 0.034, 0.03])
        if s < 0:
            limb("Tip.Rebel", [(s * 0.32, -0.12, 1.705), (s * 0.40, -0.18, 1.80), (s * 0.40, -0.28, 1.90)], [0.036, 0.055, 0.008])
        else:
            # One feeler was snapped off and mended with a bolt.
            lathe("Tip.Rebel", (s * 0.34, -0.14, 1.735), [(-0.05, 0.065), (0.05, 0.065)], (s * 0.5, -0.4, 0.8), n=6, low=6)
        finish(o)
    return root


# ------------------------------------------------------------------- roster

BUILD_CARS = (razor, tape, flint, clip, jaw)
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
        for i, (name, build) in enumerate(zip(CARS, BUILD_CARS)):
            k.kit[:] = []
            build()
            car = finish(k.kit[-1])
            wheels(name, car)
            if not i:
                helm(car)
            cars.append(car)
            if not level:
                distant += k.kit
            else:
                existing += k.kit
        result[level] = distant if not level else (drivers, cars)
    f.detail = 1
    k.kit[:] = existing
    return (*result[1], result[0])
