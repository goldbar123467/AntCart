"""Exhausts: x to 0.6 either way, y -0.45..0.1, z -0.12..0.9. Two moving pieces
at most, one a side."""

from math import cos, pi, sin, tau

import inkform as f
import works as w
from inkform import SIDES, begin, box, finish, form, lathe, tube
from mathutils import Vector
from workforms import bolts
from works_bench import X, Y, Z, around, cut, disc, frame, puffy, ring, rounded, turn

PAINTS = {"Candy.Bag": "ff5d8f", "Candy.Cheek": "e0215c", "Lamp.Shout": "ffd23c", "Paper.Foam": "ffffff", "Candy.Blue": "2f6bff", "Candy.Green": "19c46b", "Candy.Red": "ff2a3d", "Candy.Black": "4a4170", "Candy.Thread": "ff2a55"}


def foam():
    """Foam Party. Two shaving foam cans, and a good handful of foam on each. Much
    more of it in a boost."""
    root = begin("Exhaust_foam")
    lines = []
    for s in SIDES:
        d = Vector((s * 0.05, -1, 0.10)).normalized()
        o = Vector((s * 0.118, 0.06, -0.025))
        lines.append((s, o, d))
        turn("Body.Kit", o, [(0, 0.104), (0.20, 0.104)], d, 20, 6, far=False)
        turn("Trim.Kit", o, [(0.095, 0.1075), (0.145, 0.1075)], d, 22, ends=False, ink=0, near=True)
        turn("Steel", o, [(0.19, 0.112), (0.215, 0.112), (0.262, 0.060)][:: 1 if f.detail else 2], d, 22, 6, ink=0.6 if f.detail else 0)
        turn("Rim.Kit", o, [(0.25, 0.050), (0.30, 0.052), (0.35, 0.088), (0.365, 0.088)], d, 16, 6, ink=0.6, near=True)
    finish(root)
    for s, o, d in lines:
        tip = o + d * 0.345
        blob = begin("Exhaust_foam" + "LR"[s < 0], tip, root)
        w.motion(blob, "puff", axis=[1, 1, 1], rest=0.02)
        a, u, v = frame(d)
        puffy("Paper.Foam", tip + a * 0.13, 0.185, 18, 5, squash=0.86, axis=a)
        if f.detail:
            # A lump each way, like the real thing.
            puffy("Paper.Foam", tip + a * 0.19 + u * s * 0.115 + v * 0.05, 0.112, 13, ink=0.8, axis=a)
            puffy("Paper.Foam", tip + a * 0.235 - u * s * 0.075 + v * 0.085, 0.100, 12, ink=0.8, axis=a)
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
        turn(mat, o, [(-0.02, r), (long * 0.72, r)], d, 16, 5, ink=0.9, far=False)
        turn("Body.Kit", o, [(0.10, r + 0.012), (0.155, r + 0.012)], d, 16, ink=0.5, near=True)
        turn("Paper", o, [(long * 0.46, r + 0.004), (long * 0.52, r + 0.004)], d, 16, ends=False, ink=0, near=True)
        turn("Steel", o, [(long * 0.70, r + 0.008), (long * 0.76, r + 0.008), (long * 0.93, r * 0.68), (long, r * 0.78)][:: 1 if f.detail else 2], d, 16, 5, ink=0.75 if f.detail else 0)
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
        turn("Paper", o, [(0.09, 0.052), (0.335, 0.152)], d, 20, 6, ink=0.8, far=False)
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
        n = 20 if f.detail else 4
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


def whoopee():
    """Whoopee. Yes. It does. We are very sorry."""
    root = begin("Exhaust_whoopee")
    box("Body.Kit", (0, 0.045, -0.02), (0.36, 0.09, 0.13), top=(0.9, 0.9), bevel=0.016, ink=0.8)
    finish(root)
    o = Vector((0, 0.0, 0.06))
    d = Vector((0, -0.96, -0.22)).normalized()
    bag = begin("Exhaust_whoopeeBag", o, root)
    w.motion(bag, "puff", axis=[1, 1, 1], rest=0.42)
    u, v = X, X.cross(d)
    if v.z < 0:
        v = -v
    count = 28 if f.detail else 7
    # Along d: how wide, and how thick.
    line = [(0.0, 0.10, 0.06), (0.03, 0.21, 0.12), (0.12, 0.315, 0.185), (0.24, 0.345, 0.205), (0.36, 0.30, 0.175), (0.45, 0.195, 0.115), (0.50, 0.105, 0.066), (0.545, 0.088, 0.055), (0.62, 0.125, 0.058), (0.68, 0.165, 0.050)]
    if not f.detail:
        line = [line[i] for i in (0, 2, 4, 6, 9)]
    form("Candy.Bag", *f.grid([[o + d * t + u * (a * cos(i * tau / count)) + v * (b * sin(i * tau / count)) for i in range(count)] for t, a, b in line]), crease=70, far=False)
    # The dark mouth, wide and flat.
    t, a, b = line[-1]
    form("Bore", *f.grid([[o + d * q + u * (a * 0.80 * cos(i * tau / 16)) + v * (b * 0.62 * sin(i * tau / 16)) for i in range(16)] for q in (t - 0.004, t + 0.005)]), ink=0, near=True)

    def skin(x, q, lift=0.005):
        """On the upper side of the bag, x across and q along it."""
        i = max(j for j in range(len(line) - 1) if line[j][0] <= q)
        k = (q - line[i][0]) / (line[i + 1][0] - line[i][0])
        a, b = (line[i][n] + (line[i + 1][n] - line[i][n]) * k for n in (1, 2))
        return o + d * q + u * x + v * (b * max(0.0, 1 - (x / a) ** 2) ** 0.5 + lift)

    if f.detail:
        # Eyes shut, cheeks full, mouth about to go.
        for s in SIDES:
            tube("Bore", [skin(s * 0.055, 0.165), skin(s * 0.105, 0.135), skin(s * 0.155, 0.165)], 0.014, n=5, curve=3, ink=0)
            c = skin(s * 0.17, 0.26, 0)
            turn("Candy.Cheek", c, [(-0.02, 0.050), (0.006, 0.050)], v + u * s * 0.45, 14, ink=0)
        turn("Bore", skin(0, 0.27, 0), [(-0.02, 0.036), (0.007, 0.036)], v - d * 0.1, 12, ink=0)
    turn("Rim.Kit", o + d * 0.50, [(0.0, 0.112), (0.04, 0.112)], d, 20, 6, ink=0.55, near=True)
    finish(bag)


def megaphone():
    """Hot Take. A megaphone. It has an opinion about your overtaking."""
    root = begin("Exhaust_megaphone")
    d = Vector((0, -1, 0.26)).normalized()
    o = Vector((0, 0.09, 0.0))
    turn("Frame", o, [(-0.02, 0.075), (0.05, 0.085), (0.06, 0.07)], d, 18, 6, ink=0.7, near=True)
    turn("Trim.Kit", o, [(0.05, 0.070), (0.17, 0.100)], d, 24, 6, ink=0.8, far=False)
    # The bell flares like a trumpet. Inside, the little horn it speaks through.
    bell = [(0.15, 0.100), (0.24, 0.120), (0.33, 0.155), (0.40, 0.205), (0.425, 0.235)]
    inner = [(0.43, 0.225), (0.37, 0.165), (0.30, 0.125), (0.26, 0.105)]
    if f.detail:
        ring("Body.Kit", o, bell + inner, d, n=34, crease=50, far=False)
    else:
        turn("Body.Kit", o, [bell[0], bell[-1]], d, low=8)
    ring("Trim.Kit", o, [(0.405, 0.235), (0.415, 0.253), (0.440, 0.253), (0.446, 0.235), (0.430, 0.223)], d, n=34, ink=0.7, near=True)
    turn("Bore", o, [(0.262, 0.113), (0.268, 0.113)] if f.detail else [(0.43, 0.21), (0.436, 0.21)], d, 18, 8, ink=0)
    turn("Horn", o, [(0.26, 0.045), (0.35, 0.050), (0.385, 0.080), (0.392, 0.068)], d, 20, ink=0.5, near=True)
    turn("Bore", o, [(0.386, 0.060), (0.3935, 0.060)], d, 14, ink=0, near=True)
    for s in SIDES:
        turn("Horn", o + d * 0.11 + X * s * 0.075, [(0, 0.040), (0.035, 0.040), (0.045, 0.028)], (s, 0, 0), 6, ink=0.5, near=True)
    finish(root)
    # What it says. Hidden in the bell until there is something to say.
    tip = o + d * 0.30
    shout = begin("Exhaust_megaphoneShout", tip, root)
    w.motion(shout, "puff", axis=[1, 1, 1], rest=-0.50)
    a, u, v = frame(d)
    n = 9 if f.detail else 5
    for mat, r0, r1, t0, t1 in (("Lamp.Shout", 0.28, 0.47, 0.42, 0.44), ("Paper", 0.16, 0.28, 0.43, 0.455)):
        star = [(r * cos(t), r * sin(t)) for i, t in enumerate(around(2 * n, 0.2)) for r in [r1 if i % 2 else r0]]
        cut(mat, star, tip, u, v, t0, t1, ink=0.8 if mat != "Paper" else 0, near=mat == "Paper", far=False)
    finish(shout)


def build():
    foam()
    pens()
    horn()
    whoopee()
    megaphone()
