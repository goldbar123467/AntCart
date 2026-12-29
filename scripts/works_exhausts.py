"""Exhausts: x to 0.6 either way, y -0.45..0.1, z -0.12..0.9. Two moving pieces
at most, one a side."""

from math import cos, pi, sin, tau

import inkform as f
import works as w
from inkform import SIDES, begin, box, finish, form, lathe, tube
from mathutils import Vector
from workforms import bolts
from works_bench import X, Y, Z, around, cut, disc, ring, rounded, swirl, turn

PAINTS = {"Paper.Foam": "ffffff", "Candy.Blue": "2f6bff", "Candy.Green": "19c46b", "Candy.Red": "ff2a3d", "Candy.Black": "4a4170", "Candy.Thread": "ff2a55"}


def foam():
    """Foam Party. Two shaving foam cans blow a swirl of foam, and a much bigger
    one in a boost."""
    root = begin("Exhaust_foam")
    lines = []
    for s in SIDES:
        d = Vector((s * 0.20, -1, 0.26)).normalized()
        o = Vector((s * 0.165, 0.09, -0.01))
        lines.append((s, o, d))
        turn("Body.Kit", o, [(0, 0.128), (0.175, 0.128)], d, 20, 7, far=False)
        turn("Trim.Kit", o, [(0.086, 0.1325), (0.129, 0.1325)], d, 20, ends=False, ink=0, near=True)
        turn("Steel", o, [(0.168, 0.139), (0.194, 0.139), (0.238, 0.072)], d, 20, 7, ink=0.6 if f.detail else 0)
        turn("Rim.Kit", o, [(0.232, 0.060), (0.285, 0.062), (0.34, 0.100)], d, 14, 6, ink=0.6, near=True)
    box("Frame", (0, 0.04, 0.0), (0.16, 0.12, 0.09), bevel=0.012, ink=0.7, near=True)
    finish(root)
    for s, o, d in lines:
        tip = o + d * 0.315
        blob = begin("Exhaust_foam" + "LR"[s < 0], tip, root)
        w.motion(blob, "puff", axis=[1, 1, 1], rest=0.02)
        swirl("Paper.Foam", tip, d, [(0.0, 0.17, 0.185), (0.13, 0.27, 0.142), (0.235, 0.42, 0.095)], n=14)
        finish(blob)


def pens():
    """Four Colours. The four barrels of a four colour pen, each on its own way
    out. They fan out like organ pipes."""
    root = begin("Exhaust_pens")
    way = [((-0.36, -0.02), (-0.20, -0.62, 1.0), 0.60, "Candy.Blue"), ((-0.125, 0.0), (-0.10, -1.0, 0.42), 0.52, "Candy.Green"),
           ((0.125, 0.0), (0.10, -1.0, 0.42), 0.52, "Candy.Red"), ((0.36, -0.02), (0.20, -0.62, 1.0), 0.60, "Candy.Black")]
    for (x, z), d, long, mat in way:
        o, d = Vector((x, 0.0, z)), Vector(d).normalized()
        r = 0.068
        # Barrel, a clear band, the chrome cone, and an open mouth where the ball was.
        turn(mat, o, [(-0.02, r), (long * 0.72, r)], d, 16, 6, ink=0.9, far=False)
        turn("Body.Kit", o, [(0.10, r + 0.012), (0.155, r + 0.012)], d, 16, ink=0.5, near=True)
        turn("Paper", o, [(long * 0.46, r + 0.004), (long * 0.52, r + 0.004)], d, 16, ends=False, ink=0, near=True)
        turn("Steel", o, [(long * 0.70, r + 0.008), (long * 0.76, r + 0.008), (long * 0.93, r * 0.68), (long, r * 0.78)], d, 16, 5, ink=0.75 if f.detail else 0)
        turn("Bore", o, [(long - 0.004, r * 0.62), (long + 0.003, r * 0.62)], d, 12, 5, ink=0, near=True)
        turn("Lamp.Kart", o, [(long - 0.002, r * 0.36), (long + 0.006, r * 0.36)], d, 10, ink=0, near=True)
    # All four come out of one rack.
    box("Frame", (0, 0.03, -0.02), (0.86, 0.10, 0.10), top=(0.96, 0.8), bevel=0.014, ink=0.8)
    bolts("Horn", [(x, -0.022, -0.02) for x in (-0.24, 0, 0.24)], (0, -1, 0), r=0.024)
    finish(root)


def horn():
    """Birthday Boy. Two paper blowers. Under boost they shoot out with a squeak,
    and everybody behind learns that it is your birthday."""
    root = begin("Exhaust_horn")
    for s in SIDES:
        o = Vector((s * 0.21, 0.08, 0.03))
        d = Vector((0, -1, 0))
        turn("Trim.Kit", o, [(-0.03, 0.045), (0.06, 0.045), (0.075, 0.062), (0.095, 0.062)], d, 16, 6, ink=0.6, near=True)
        # The paper cone, striped along its length.
        turn("Paper", o, [(0.09, 0.052), (0.335, 0.152)], d, 20, 7, ink=0.8, far=False)
        for q0, q1 in ((0.10, 0.155), (0.215, 0.27)):
            turn("Rim.Kit", o, [(q, 0.0555 + 0.10 * (q - 0.09) / 0.245) for q in (q0, q1)], d, 20, ends=False, ink=0, near=True)
        turn("Horn", o, [(0.325, 0.168), (0.352, 0.172), (0.36, 0.156)], d, 20, 7, ink=0.6, near=True)
        turn("Bore", o, [(0.355, 0.13), (0.3625, 0.13)], d, 16, 6, ink=0)
    box("Frame", (0, 0.05, 0.0), (0.42, 0.09, 0.09), bevel=0.012, ink=0.7, near=True)
    finish(root)
    rest = 0.30
    for s in SIDES:
        tip = Vector((s * 0.21, -0.28, 0.03))
        roll = begin("Exhaust_horn" + "LR"[s < 0], tip, root)
        w.motion(roll, "puff", axis=[0, 1, 0], rest=rest)
        # Drawn unrolled three times too long, so that the curl is round at rest.
        path = [(0.0, -0.045), (0.10, -0.050)]
        n = 20 if f.detail else 5
        for i in range(n + 1):
            t = i / n
            a = -pi / 2 + t * tau * (1.45 if f.detail else 0.8)
            r = 0.125 * (1 - 0.70 * t)
            path.append((0.155 + r * cos(a), 0.075 + r * sin(a)))
        wide = 0.062
        colours = ("Candy.Thread", "Paper", "Horn", "Paper")
        step = 3 if f.detail else len(path) - 1
        for k, i in enumerate(range(0, len(path) - 1, step)):
            part = path[i : i + step + 1]
            verts, faces = [], []
            for j, (y, z) in enumerate(part):
                q = path[max(0, i + j - 1)], path[min(len(path) - 1, i + j + 1)]
                t = Vector((q[1][0] - q[0][0], q[1][1] - q[0][1])).normalized()
                for x, off in ((-wide, 0.0065), (wide, 0.0065), (wide, -0.0065), (-wide, -0.0065)):
                    verts.append(tip + Vector((x, -(y - t.y * off) / rest, z + t.x * off)))
            m = len(part)
            faces = [(4 * j + a, 4 * j + (a + 1) % 4, 4 * j + 4 + (a + 1) % 4, 4 * j + 4 + a) for j in range(m - 1) for a in range(4)]
            faces += [(0, 1, 2, 3), (4 * m - 4, 4 * m - 3, 4 * m - 2, 4 * m - 1)]
            form(colours[k % 4], verts, faces, crease=60, ink=0.6, far=False)
        finish(roll)


def build():
    foam()
    pens()
    horn()
