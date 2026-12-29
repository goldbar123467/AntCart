"""The second wave: two parts a slot that are worth dreaming of.

Same sockets and limits as in the files of the first wave, one per slot. Whatever
is rare or better has a piece that moves.
"""

from math import cos, pi, sin, tau

import inkform as f
import workforms as h
import works as w
from inkform import SIDES, begin, box, finish, form, grid, tube
from mathutils import Vector
from works_bench import X, Y, Z, around, cut, disc, puffy, ring, rounded, turn
from works_tails import handles
from works_toppers import foot


def flat(mat, points, n, near=True):
    """A print of any outline that faces n. Costs only its own triangles."""
    n = Vector(n).normalized()
    form(mat, points, [tuple(range(len(points)))], ink=0, normals=[[n] * len(points)], near=near)


def write(*args, **kw):
    from works_jaw import write as ink

    ink(*args, **kw)


def spots(at, u, v, r, n=10, start=0.0):
    """A round print around a point."""
    return [at + u * r * cos(t) + v * r * sin(t) for t in around(n, start)]


def band(mat, x0, x1, r, spans, steps=3):
    """Blocks of colour painted round the edge of a wheel, r from its hub."""
    verts, faces, normals = [], [], []
    for a, wide in spans:
        i = len(verts)
        for j in range(steps + 1):
            t = a + wide * (j / steps - 0.5)
            out = Y * cos(t) + Z * sin(t)
            verts += [X * x0 + out * r, X * x1 + out * r]
            normals += [out, out]
        faces += [(i + 2 * j, i + 2 * j + 1, i + 2 * j + 3, i + 2 * j + 2) for j in range(steps)]
    form(mat, verts, faces, ink=0, normals=[[normals[i] for i in q] for q in faces], near=True)


def sector(mat, x, r0, r1, a, wide, steps=3):
    """Part of a ring on the outside of a wheel."""
    line = [a + wide * (j / steps - 0.5) for j in range(steps + 1)]
    pts = [X * x + (Y * cos(t) + Z * sin(t)) * r for r, ways in ((r0, line), (r1, line[::-1])) for t in ways]
    n = len(line)
    form(mat, pts, [(j, j + 1, 2 * n - 2 - j, 2 * n - 1 - j) for j in range(n - 1)], ink=0, normals=[[X] * 4] * (n - 1), near=True)


# ------------------------------------------------------------------ wheels


def vinyl():
    """Vinyl Crime. Three records on one hub, with air between them. Scratched."""
    root = begin("Wheels_vinyl")
    c = Vector((0, 0, 0))
    if not f.detail:
        for x in (-0.115, 0.115):
            turn("Tar", (x, 0, 0), [(-0.050, 0.40), (0.050, 0.40)], low=9, ink=0.8)
        turn("Rim.Kit", c, [(-0.07, 0.30), (0.07, 0.30)], low=6, ends=False, ink=0)
        turn("Rim.Kit", c, [(0.160, 0.17), (0.172, 0.17)], low=7, ink=0)
        return finish(root)
    n = 38
    rows = lambda x, line: grid([[Vector((x + d, r * cos(t), r * sin(t))) for t in around(n)] for d, r in line])
    for x in (-0.135, 0.0, 0.135):
        form("Tar", *rows(x, [(-0.040, 0.372), (-0.024, 0.400), (0.024, 0.400), (0.040, 0.372)]), crease=40, line=rows(x, [(-0.034, 0.400), (0.034, 0.400)]))
    for x in (-0.0675, 0.0675):
        turn("Rim.Kit", (x, 0, 0), [(-0.030, 0.315), (0.030, 0.315)], n=26, ends=False, ink=0)
    face = 0.1762
    # The shine every record has, wherever the lamp is, and three wide grooves.
    for a in (0.7, 0.7 + pi):
        sector("Lug", face, 0.165, 0.366, a, 0.62)
        sector("Block", face + 0.0004, 0.165, 0.366, a + 0.52, 0.20, 1)
    for r in (0.215, 0.265, 0.318):
        ring("Bore", c, [(face + 0.0012, r), (face + 0.0012, r + 0.007), (face - 0.002, r + 0.0035)], n=36, shut=False, ink=0)
    turn("Rim.Kit", c, [(0.170, 0.156), (0.186, 0.156)], n=26, ink=0.5)
    turn("Paper", c, [(0.18, 0.134), (0.1868, 0.134)], n=24, ink=0)
    turn("Rim.Kit", c, [(0.18, 0.122), (0.1876, 0.122)], n=24, ink=0)
    # The little plastic star that singles need.
    star = []
    for a in around(3, 0.3):
        star += [(r * cos(a + t), r * sin(a + t)) for r, t in ((0.030, -0.75), (0.082, -0.52), (0.086, 0.0), (0.066, 0.40))]
    cut("Candy.Yellow", rounded(star, 0.012, 2), c, Y, Z, 0.186, 0.206, ink=0.6)
    turn("Bore", c, [(0.2, 0.018), (0.2075, 0.018)], n=8, ink=0)
    # Someone used a key. All the way across, twice.
    for line in ([(-0.31, 0.17), (-0.235, 0.120), (-0.225, 0.190), (-0.135, 0.125)], [(0.10, -0.345), (0.155, -0.255), (0.110, -0.235), (0.185, -0.130)]):
        for p, q in zip(line, line[1:]):
            p, q = Vector(p), Vector(q)
            way = (q - p).normalized() * 0.006
            side = Vector((-way.y, way.x))
            flat("Paper", [X * (face + 0.0025) + Y * k.x + Z * k.y for k in (p - way - side, q + way - side, q + way + side, p - way + side)], X)
    finish(root)


def debt():
    """Rolling Debt. Three casino chips to a wheel. They belong to somebody else."""
    root = begin("Wheels_debt")
    c = Vector((0, 0, 0))
    if not f.detail:
        for x, mat in ((-0.115, "Candy.Red"), (0.115, "Candy.Blue")):
            turn(mat, (x, 0, 0), [(-0.056, 0.395), (0.056, 0.395)], low=9, ink=0.7)
        turn("Paper", c, [(-0.058, 0.395), (0.058, 0.395)], low=8, ends=False, ink=0)
        turn("Paper", c, [(0.172, 0.22), (0.180, 0.22)], low=7, ink=0)
        return finish(root)
    n = 40
    for i, (x, mat) in enumerate(((-0.120, "Candy.Red"), (0.0, "Body.Kit"), (0.120, "Candy.Blue"))):
        rows = lambda line: grid([[Vector((x + d, r * cos(t), r * sin(t))) for t in around(n)] for d, r in line])
        form(mat, *rows([(-0.058, 0.380), (-0.046, 0.400), (0.046, 0.400), (0.058, 0.380)]), crease=40, line=rows([(-0.054, 0.400), (0.054, 0.400)]))
        band("Paper", x - 0.045, x + 0.045, 0.4025, [(a + i * 0.22, 0.40) for a in around(6)])
    for a in around(6, 0.44):
        sector("Paper", 0.1788, 0.300, 0.381, a, 0.40)
        sector("Paper", 0.1788, 0.268, 0.284, a + tau / 12, 0.30, 2)
    turn("Paper", c, [(0.17, 0.240), (0.186, 0.240)], n=30, ink=0.5)
    turn("Rim.Kit", c, [(0.18, 0.212), (0.1875, 0.212)], n=28, ink=0)
    turn("Paper", c, [(0.18, 0.172), (0.1888, 0.172)], n=26, ink=0)
    write("Bore", "IOU", (0.1895, 0, 0.004), Y, Z, 0.128, 0.24)
    finish(root)


# ------------------------------------------------------------------- noses


def mousetrap():
    """Free Cheese. A mousetrap, wide as the road. In a boost it snaps shut."""
    root = begin("Nose_mousetrap")
    F = f.detail
    z = -0.165
    board = f.mirror([(0.34, 0.420), (0.80, 0.330), (0.850, 0.280), (0.850, 0.020), (0.800, -0.035)])
    cut("Horn.Wood", board, (0, 0, z), X, Y, 0.0, 0.045, bevel=0.008, ink=1.0)
    top = z + 0.0465
    if F:
        for x, y, long in ((-0.72, 0.265, 0.18), (-0.66, 0.050, 0.13), (0.62, 0.275, 0.20), (0.70, 0.065, 0.10)):
            flat("Cake", [Vector((x + a * long / 2, y + b, top)) for a, b in ((-1, 0), (0, -0.009), (1, 0), (0, 0.009))], Z)
        for s in SIDES:
            write("Stop.Kart", "FREE" if s > 0 else "MEAL", (s * 0.665, 0.165, top), -X, -Y, 0.075, 0.24)
    for s in SIDES:
        fin = [(-0.045, -0.205), (0.270, -0.205), (0.330, -0.140), (0.255, 0.010), (0.110, 0.070), (-0.045, 0.050)]
        cut("Body.Kit", rounded(fin, 0.045, 2) if F else fin, (s * 0.868 - 0.020, 0, 0), Y, Z, 0, 0.040, bevel=0.010, ink=0.9 if F else 0.8)
        box("Steel", (s * 0.475, 0.200, z + 0.055), (0.040, 0.085, 0.055), bevel=0, ink=0.5, near=True)
        if F:
            h.coil("Steel", (s * 0.130, 0.200, z + 0.088), (s * 0.390, 0.200, z + 0.088), 0.046, 0.0135, turns=5, per=7, m=3)
    tube("Horn.Copper", [(-0.47, 0.200, z + 0.088), (0.47, 0.200, z + 0.088)], 0.015, n=6, low=3, curve=1, ink=0.5 if F else 0)
    # The offer. It has been there for a while.
    g = Vector((0, 0.262, z + 0.044))
    wedge = [(-0.125, -0.030), (0.125, -0.030), (0.0, 0.128)]
    cut("Candy.Yellow", rounded(wedge, 0.022, 2) if F else wedge, g, X, Y, 0.012, 0.125, bevel=0.006, ink=0.8, far=False)
    box("Steel", g + Z * 0.004 + Y * 0.02, (0.30, 0.17, 0.016), bevel=0, ink=0.5, near=True)
    if F:
        for x, q, r in ((-0.050, 0.080, 0.021), (0.035, 0.050, 0.025), (0.085, 0.098, 0.012)):
            flat("Horn", spots(g + Vector((x, -0.0307, q)), X, Z, r), -Y)
        for x, y, r in ((0.045, 0.010, 0.022), (-0.020, 0.060, 0.016), (-0.062, 0.000, 0.013)):
            flat("Horn", spots(g + Vector((x, y, 0.1257)), X, Y, r), Z)
    box("Frame", (0, 0.010, -0.070), (0.20, 0.075, 0.15), top=(0.8, 0.9), bevel=0.010, ink=0.7)
    finish(root)
    pin = Vector((0, 0.200, z + 0.088))
    bar = begin("Nose_mousetrapBar", pin, root)
    w.motion(bar, "open", axis=[1, 0, 0], angle=-2.62)
    way = Vector((0, -cos(0.50), sin(0.50)))
    long = 0.178
    loop = [pin + X * 0.430, pin + X * 0.430 + way * long * 0.82, pin + X * 0.395 + way * long, pin - X * 0.395 + way * long, pin - X * 0.430 + way * long * 0.82, pin - X * 0.430]
    tube("Candy.Red", loop, 0.021, n=7, low=3, curve=1, ink=0.8, far=False)
    finish(bar)


def zipper():
    """Zipper Lip. Two very large lips, zipped shut. In a boost it all comes out."""
    root = begin("Nose_zipper")
    F = f.detail
    xs = [-0.86, -0.74, -0.52, -0.27, 0.0, 0.27, 0.52, 0.74, 0.86] if F else [-0.86, -0.45, 0.0, 0.45, 0.86]
    reach = lambda x: 0.345 - 0.235 * abs(x / 0.86) ** 1.8
    curl = lambda x: 0.055 * abs(x / 0.86) ** 2.2

    def shell(up):
        """The cheek behind a lip, from the hinge to the front."""
        rows = []
        for x in xs:
            slim = 1 - 0.86 * abs(x / 0.90) ** 2.4
            y, z0 = reach(x), curl(x)
            high = 0.150 * slim * up
            line = [(-0.035, z0 + 0.004 * up), (-0.035, z0 + high * 0.80), (y * 0.45, z0 + high), (y * 0.90, z0 + high * 0.62), (y * 0.92, z0 + 0.012 * up)]
            rows.append([(x, a, b) for a, b in line])
        form("Body.Kit", *grid(rows), crease=48, ink=0.9 if F else 0.7)

    def lip(up):
        path, fat = [], []
        for x in xs:
            bow = -0.020 * max(0.0, 1 - abs(x) / 0.18) if up > 0 else 0.0
            r = 0.062 * (1 - 0.72 * abs(x / 0.86) ** 2.2)
            path.append(Vector((x, reach(x) + 0.012, curl(x) + up * (0.026 + r * 0.72) + bow)))
            fat.append(r * (1.0 if up > 0 else 1.16))
        tube("Candy.Red", path, fat, n=8, low=4, curve=2 if F else 1, ink=0.9 if F else 0, far=False)

    def teeth(up):
        n = 18
        for i in range(n) if F else ():
            if i % 2 == (up > 0):
                continue
            x = -0.68 + 1.36 * i / (n - 1)
            slope = 0.49 * abs(x / 0.86) ** 0.8 * (1 if x > 0 else -1)
            box("Horn", (x, reach(x) + 0.052, curl(x) + up * 0.008), (0.040, 0.050, 0.042), rot=(0, 0, -slope), bevel=0, ink=0)

    shell(-1)
    lip(-1)
    teeth(-1)
    tongue = [(-0.17, 0.02), (0.17, 0.02), (0.185, 0.200), (0.10, 0.285), (0.0, 0.265), (-0.10, 0.285), (-0.185, 0.200)]
    cut("Candy.Pink", rounded(tongue, 0.05, 2) if F else tongue, (0, 0, 0.004), X, Y, -0.004, 0.020, ink=0.4, near=True)
    box("Frame", (0, -0.010, 0.0), (0.30, 0.060, 0.18), bevel=0.010, ink=0.6, near=True)
    # The slider sits at one end. It nearly made it.
    if F:
        c = Vector((-0.765, reach(-0.765) + 0.040, curl(0.765)))
        box("Steel", c, (0.090, 0.075, 0.110), top=(0.8, 0.8), rot=(0, 0, 0.55), bevel=0.012, ink=0.7)
    finish(root)
    if F:
        c = Vector((-0.785, reach(-0.785) + 0.085, curl(0.785) + 0.010))
        tab = begin("Nose_zipperTab", c, root)
        w.motion(tab, "flap", axis=[0, 1, 0], angle=0.45, beat=10)
        pull = [(-0.030, 0.012), (0.030, 0.012), (0.046, -0.150), (0.030, -0.185), (-0.030, -0.185), (-0.046, -0.150)]
        cut("Horn", rounded(pull, 0.018, 2), c, X, Z, -0.009, 0.009, holes=[disc(0.020, 10, at=(0, -0.140))], ink=0.7)
        finish(tab)
    jaw = begin("Nose_zipperLip", (0, -0.030, 0.010), root)
    w.motion(jaw, "open", axis=[1, 0, 0], angle=0.62)
    shell(1)
    lip(1)
    teeth(1)
    for i in range(7) if F else ():
        # A stitched seam over the bonnet.
        x = -0.33 + i * 0.11
        slim = 1 - 0.86 * abs(x / 0.90) ** 2.4
        box("Trim.Kit", (x, reach(x) * 0.45, curl(x) + 0.150 * slim + 0.002), (0.062, 0.016, 0.010), bevel=0, ink=0)
    finish(jaw)


# ----------------------------------------------------------------- engines


def noodle():
    """Noodle Reactor. Ready in three minutes. Critical in four."""
    root = begin("Engine_noodle")
    F = f.detail
    c = Vector((0, -0.045, 0.0))
    r = lambda z: 0.168 + 0.20 * (z + 0.13)
    n = 30
    turn("Paper", c, [(-0.13, r(-0.13)), (0.250, r(0.250))], "Z", n, 8, ink=1.0)
    ring("Shell.White", c, [(0.235, r(0.235) - 0.012), (0.235, r(0.24) + 0.012), (0.262, r(0.25) + 0.014), (0.270, r(0.25)), (0.262, r(0.25) - 0.016)], "Z", n=n, low=8, ink=0.6 if F else 0, near=True)
    for z0, z1, mat in ((-0.128, -0.055, "Body.Kit"), (0.150, 0.205, "Body.Kit"), (0.212, 0.224, "Rim.Kit")):
        turn(mat, c, [(z0, r(z0) + 0.003), (z1, r(z1) + 0.003)], "Z", n, 8, ends=False, ink=0, near=z0 > 0.2)
    # Soup that lights the lid from below.
    turn("Lamp.Flame", c, [(0.232, 0.225), (0.254, 0.225)], "Z", 24, 6, ink=0)
    if F:
        slant = 0.20
        back = Vector((0, -1, -slant)).normalized()
        up = Vector((0, -slant, 1)).normalized()

        def skin(a, z, k=0.0):
            return c + Vector((sin(a) * (r(z) + k), -cos(a) * (r(z) + k), z))

        # The sign that came with it. Yellow, round, three blades.
        m = c + Vector((0, -r(0.045) - 0.006, 0.045))
        turn("Frame", m, [(-0.03, 0.098), (0.006, 0.098)], back, 22, ink=0.6)
        flat("Candy.Yellow", spots(m + back * 0.0075, X, up, 0.086, 20), back)
        for a in around(3, pi / 2 + pi / 3):
            way = [a - 0.50, a, a + 0.50]
            flat("Bore", [m + back * 0.009 + (X * cos(t) + up * sin(t)) * q for q, ts in ((0.026, way), (0.072, way[::-1])) for t in ts], back)
        flat("Bore", spots(m + back * 0.009, X, up, 0.015, 8), back)
        for s, words in ((1, "MIN"), (-1, "3")):
            a = s * 0.86
            write("Stop.Kart", words, skin(a, 0.048, 0.008), Vector((cos(a), sin(a), 0)), Vector((sin(a) * slant, -cos(a) * slant, 1)), 0.060 if s > 0 else 0.10, 0.24)
    # What could not wait. Loops hang over the edge.
    for i, (a, drop, wide) in enumerate(((-1.10, 0.13, 0.055), (-0.42, 0.055, 0.05), (0.52, 0.075, 0.06), (1.22, 0.17, 0.05), (2.2, 0.08, 0.05))):
        if not F and i not in (0, 3):
            continue
        out = Vector((sin(a), -cos(a), 0))
        side = Vector((cos(a), sin(a), 0))
        o = c + out * (r(0.25) + 0.020)
        path = [o - out * 0.10 - side * wide + Z * 0.262, o - side * wide * 0.9 + Z * 0.288, o - side * wide * 0.7 + out * 0.014 + Z * (0.24 - drop), o + side * wide * 0.7 + out * 0.014 + Z * (0.235 - drop), o + side * wide * 0.9 + Z * 0.288, o - out * 0.10 + side * wide + Z * 0.262]
        tube("Candy.Yellow", path if F else path[1:5], 0.017, n=6, low=3, curve=2 if F else 1, ink=0.6 if F else 0)
    # Chopsticks for control rods.
    for x, lean in ((0.120, 0.10), (0.165, 0.16)):
        tube("Horn.Wood", [c + Vector((x, 0.06, 0.20)), c + Vector((x + lean, 0.13, 0.55))], [0.012, 0.017], n=6, low=3, curve=1, ink=0.6 if F else 0)
    for s in SIDES:
        box("Frame", (s * 0.165, -0.03, -0.125), (0.10, 0.30, 0.060), bevel=0, ink=0.6, near=True)
    finish(root)
    # The lid is only held at the front. It would like a word.
    pin = c + Vector((0, r(0.25), 0.272))
    lid = begin("Engine_noodleLid", pin, root)
    w.motion(lid, "flap", axis=[1, 0, 0], angle=0.24, beat=9)
    v = Vector((0, -cos(0.50), sin(0.50)))
    up = v.cross(X)
    up = up if up.z > 0 else -up
    long = r(0.25)
    skin = lambda x, t, d: pin + X * x + v * t + up * d + Z * (0.40 * max(0.0, t / (2 * long) - 0.35) ** 2)
    count = 10 if F else 4
    rows = []
    for i in range(count + 1):
        t = -cos(pi * i / count) * 0.985
        half = long * max(0.10, (1 - t * t) ** 0.5)
        rows.append([skin(x * half, long * (1 + t), d) for x, d in ((-1, -0.007), (1, -0.007), (1, 0.007), (-1, 0.007))])
    form("Chrome.Blade", *grid(rows), crease=40, ink=0.9, far=False)
    if F:
        for d in (-0.0095, 0.0095):
            pts = []
            for i in range(1, count):
                t = -cos(pi * i / count) * 0.985
                half = long * (1 - t * t) ** 0.5 * 0.84
                pts += [skin(x * half, long * (1 + t), d) for x in (-1, 1)]
            m = len(pts) // 2 - 1
            form("Body.Kit", pts, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(m)], ink=0, normals=[[up * d] * 4] * m)
        # The tab one is supposed to pull.
        cut("Candy.Red", rounded([(-0.040, -0.02), (0.040, -0.02), (0.034, 0.055), (-0.034, 0.055)], 0.02, 2), skin(0, 2 * long, 0), X, v, -0.007, 0.007, ink=0.6)
    finish(lid)
    steam = begin("Engine_noodleSteam", c + Z * 0.27, root)
    w.motion(steam, "puff", axis=[1, 1, 1], rest=-0.66)
    for x, y, z, q in ((0.0, -0.13, 0.10, 0.100), (-0.12, -0.17, 0.20, 0.085), (0.06, -0.24, 0.27, 0.105)) if F else ((0, -0.16, 0.16, 0.13),):
        puffy("Shell.White", c + Vector((x, y, 0.27 + z)), q, 12, 5, ink=0.8 if F else 0)
    finish(steam)


def panic():
    """Panic Button. It has its own finger now, so nobody else has to."""
    root = begin("Engine_panic")
    F = f.detail
    k = Vector((0, -0.065, 0.0))
    box("Candy.Yellow", (0, -0.03, 0.005), (0.47, 0.44, 0.235), top=(0.90, 0.88), bevel=0.018, ink=1.0)
    if F:
        slope = Vector((0, -1, 0.112)).normalized()
        up = Vector((0, 0.112, 1)).normalized()
        at = lambda x, z: Vector((x, -0.2500 + (z + 0.1125) * 0.112 - 0.0025, z))
        for i in range(5):
            x = -0.215 + i * 0.085
            flat("Bore", [at(x + a, z) for a, z in ((0.0, -0.100), (0.042, -0.100), (0.082, -0.050), (0.040, -0.050))], slope)
        cut("Paper", rounded([(-0.150, -0.036), (0.150, -0.036), (0.150, 0.042), (-0.150, 0.042)], 0.016, 2), at(0, 0.030), X, up, 0.0, 0.010, ink=0.4)
        write("Stop.Kart", "OH NO!", at(0, 0.033) + slope * 0.0125, X, up, 0.052, 0.26)
        h.bolts("Steel", [(s * 0.185, y, 0.122) for s in SIDES for y in (-0.175, 0.115)], (0, 0, 1), r=0.018)
    turn("Steel", k, [(0.110, 0.186), (0.140, 0.186), (0.152, 0.170)][:: 1 if F else 2], "Z", 28, 7, ink=0.7 if F else 0)
    turn("Bore", k, [(0.150, 0.158), (0.1535, 0.158)], "Z", 22, ink=0, near=True)
    for s in SIDES:
        box("Body.Kit", (s * 0.248, -0.02, 0.020), (0.040, 0.28, 0.15), bevel=0.010, ink=0.7, near=True)
    # The post at the back of it.
    box("Frame", (0, 0.195, 0.180), (0.090, 0.070, 0.36), top=(0.75, 0.8), bevel=0.010, ink=0.8)
    box("Frame", (0, -0.02, -0.135), (0.40, 0.36, 0.05), bevel=0, ink=0, near=True)
    finish(root)
    # Standing up while all is well, hammered flat in a boost.
    base = k + Z * 0.150
    knob = begin("Engine_panicButton", base, root)
    w.motion(knob, "puff", axis=[0, 0, 1], rest=1.95)
    turn("Candy.Red", base, [(0.0, 0.146), (0.032, 0.146), (0.050, 0.128), (0.060, 0.080)][:: 1 if F else 2], "Z", 26, 8, crease=60, ink=0.9, far=False)
    finish(knob)
    pin = Vector((0, 0.195, 0.395))
    hand = begin("Engine_panicFinger", pin, root)
    w.motion(hand, "flap", axis=[1, 0, 0], angle=0.23, beat=8.5)
    turn("Horn", pin - X * 0.062, [(0, 0.040), (0.124, 0.040)], "X", 14, ink=0.6, near=True)
    tube("Body.Kit", [pin, pin + Vector((0, -0.085, 0.055)), pin + Vector((0, -0.150, 0.060))], [0.030, 0.034, 0.036], n=9, low=4, curve=2 if F else 1, ink=0.8, far=False)
    # A white glove, as worn by butlers and by very old cartoons.
    q = pin + Vector((0, -0.150, 0.060))
    turn("Trim.Kit", q, [(-0.018, 0.052), (0.014, 0.052)], "Y", 14, 5, ink=0.6, near=True)
    puffy("Shell.White", q + Vector((0, -0.070, -0.004)), 0.074, 14, 5, ink=0.9 if F else 0)
    tube("Shell.White", [q + Vector((0, -0.112, 0.006)), q + Vector((0, -0.142, -0.036)), q + Vector((0, -0.138, -0.110))], [0.034, 0.034, 0.027], n=10, low=4, curve=2 if F else 1, ink=0.8 if F else 0, far=False)
    if F:
        for s in (-1, 0, 1):
            tube("Shell.White", [q + Vector((s * 0.040, -0.085, 0.045)), q + Vector((s * 0.046, -0.136, 0.022)), q + Vector((s * 0.042, -0.118, -0.028))][: 3 if s else 2], 0.022, n=7, curve=2, ink=0.6)
    finish(hand)


# ---------------------------------------------------------------- exhausts


def dryer():
    """Split Ends. A hair dryer that used to be screwed to a hotel."""
    root = begin("Exhaust_dryer")
    F = f.detail
    d = Vector((0, -1, 0.10)).normalized()
    o = Vector((0, -0.005, 0.060))
    body = [(-0.060, 0.075), (-0.040, 0.130), (0.030, 0.158), (0.120, 0.150), (0.210, 0.112), (0.290, 0.094), (0.330, 0.094)]
    turn("Candy.Pink", o, body if F else [body[1], body[3], body[5]], d, 26, 8, crease=60, ink=1.0)
    turn("Trim.Kit", o, [(0.205, 0.1165), (0.232, 0.111)], d, 26, ends=False, ink=0, near=True)
    # The flat mouth every one of them loses in the first week.
    u = X
    v = X.cross(d)
    v = v if v.z > 0 else -v
    count = 20 if F else 6
    oval = lambda t, p, q: [o + d * t + u * p * cos(i) + v * q * sin(i) for i in around(count)]
    mouth = [oval(0.310, 0.102, 0.102), oval(0.345, 0.112, 0.096), oval(0.470, 0.205, 0.058)] if F else [oval(0.310, 0.102, 0.102), oval(0.470, 0.205, 0.058)]
    if F:
        mouth += [oval(0.470, 0.186, 0.040), oval(0.400, 0.120, 0.034)]
    form("Frame", *grid(mouth), crease=50, ink=0.8, far=False)
    glow = 0.462 if F else 0.471
    form("Lamp.Flame", *grid([oval(glow, 0.176, 0.037), oval(glow + 0.004, 0.176, 0.037)]), ink=0)
    if F:
        for i in range(5):
            x = -0.120 + i * 0.060
            flat("Bore", [o + d * (glow + 0.0055) + u * (x + p) + v * q for p, q in ((-0.007, -0.030), (0.007, -0.030), (0.007, 0.030), (-0.007, 0.030))], d)
    # The handle sticks out to one side, as if somebody were still holding it.
    way = Vector((0.80, -0.05, 0.60)).normalized()
    b = o + d * 0.075 + way * 0.10
    tube("Candy.Pink", [b, b + way * 0.16, b + way * 0.36] if F else [b, b + way * 0.36], [0.066, 0.056, 0.062] if F else 0.06, n=12, low=5, curve=2 if F else 1, ink=0.9)
    turn("Body.Kit", b, [(0.33, 0.070), (0.385, 0.070), (0.40, 0.055)][:: 1 if F else 2], way, 16, 5, ink=0.7 if F else 0)
    if F:
        back = (d - way * d.dot(way)).normalized()
        for t, mat in ((0.13, "Stop.Kart"), (0.205, "Horn")):
            box(mat, b + way * t + back * 0.056, (0.040, 0.026, 0.040), bevel=0.006, ink=0.5)
        # The coiled cord leads to a piece of the wall.
        e = b + way * 0.40
        h.coil("Frame", e, e + Vector((0.040, -0.030, -0.205)), 0.030, 0.0125, turns=5, per=7, m=3)
        p = e + Vector((0.040, -0.030, -0.265))
        cut("Paper", rounded([(-0.070, -0.055), (0.020, -0.066), (0.062, -0.030), (0.074, 0.046), (0.010, 0.062), (-0.055, 0.050)], 0.010, 1), p, X, Z, -0.016, 0.016, ink=0.7)
        for s in SIDES:
            turn("Steel", p + Vector((s * 0.034, -0.014, 0.012)), [(0, 0.013), (0.010, 0.013)], -Y, 8, ink=0.4)
        write("Bore", "HOTEL", o + d * 0.075 + v * 0.1575, X, -d, 0.044, 0.2)
    box("Frame", (0, 0.045, -0.040), (0.24, 0.10, 0.11), bevel=0.012, ink=0.7, near=True)
    finish(root)


def trombone():
    """Sad Trombone. Wah, wah, waaah. It plays for the one you overtook."""
    root = begin("Exhaust_trombone")
    F = f.detail
    G = "Gold.Coin"
    bx, bz = -0.175, 0.150
    d = -Y
    o = Vector((bx, 0.05, bz))
    bell = [(-0.02, 0.030), (0.130, 0.036), (0.250, 0.058), (0.330, 0.098), (0.382, 0.160), (0.405, 0.215)]
    inner = [(0.412, 0.208), (0.385, 0.148), (0.330, 0.085), (0.270, 0.052)]
    if F:
        ring(G, o, bell + inner, d, n=26, crease=60, far=False)
        ring("Rim.Kit", o, [(0.396, 0.212), (0.402, 0.226), (0.416, 0.226), (0.420, 0.208)], d, n=26, ink=0.6, shut=False)
    else:
        turn(G, o, [bell[0], bell[2], bell[-1]], d, low=9)
    turn("Bore", o, [(0.290, 0.060), (0.296, 0.060)] if F else [(0.405, 0.13), (0.410, 0.13)], d, 16, 7, ink=0)
    # Round the front and back again.
    sx, sz = 0.115, 0.030
    tube(G, [o + Y * 0.02, o + Y * 0.075, Vector((bx * 0.4, 0.140, 0.090)), Vector((sx, 0.115, sz)), Vector((sx, 0.03, sz)), Vector((sx, -0.17, sz))], 0.027, n=7, low=3, curve=2 if F else 1, ink=0.8 if F else 0)
    tube(G, [Vector((sx + 0.150, 0.06, sz)), Vector((sx + 0.150, -0.17, sz))], 0.027, n=7, low=4, curve=1, ink=0.8, near=True)
    for y in (0.045, -0.100):
        tube("Steel", [(sx, y, sz), (sx + 0.150, y, sz)], 0.013, n=6, curve=1, ink=0.5, near=True)
    if F:
        tube("Steel", [(bx + 0.045, -0.06, bz - 0.01), (sx, -0.06, sz)], 0.013, n=6, curve=1, ink=0.5)
        # The mouthpiece, on the far tube. Kindly do not.
        turn("Steel", (sx + 0.150, 0.06, sz), [(-0.01, 0.018), (0.035, 0.022), (0.060, 0.040), (0.070, 0.040)], Y, 12, ink=0.5)
    for x in (bx, sx):
        turn("Trim.Kit", (x, -0.02, bz if x < 0 else sz), [(-0.022, 0.040), (0.022, 0.040)], Y, 14, ink=0.6, near=True)
    box("Frame", (0, 0.045, -0.030), (0.38, 0.09, 0.09), bevel=0.012, ink=0.7, near=True)
    finish(root)
    slide = begin("Exhaust_tromboneSlide", (0, -0.105, 0), root)
    w.motion(slide, "puff", axis=[0, 1, 0], rest=0.36)
    end = -0.86
    n = 6 if F else 2
    path = [Vector((sx, -0.105, sz)), Vector((sx, end + 0.16, sz))]
    path += [Vector((sx + 0.075 - 0.075 * cos(pi * i / n), end + 0.16 - 0.20 * sin(pi * i / n), sz)) for i in range(1, n)]
    path += [Vector((sx + 0.150, end + 0.16, sz)), Vector((sx + 0.150, -0.105, sz))]
    tube("Horn", path, 0.037, n=8, low=4, curve=1, ink=0.9)
    if F:
        for y in (-0.17, end + 0.22):
            for x in (sx, sx + 0.15):
                turn("Rim.Kit", (x, y, sz), [(-0.030, 0.044), (0.030, 0.044)], Y, 12, ink=0.5)
        box("Steel", (sx + 0.075, -0.20, sz), (0.12, 0.05, 0.024), bevel=0, ink=0.5)
    finish(slide)


# ------------------------------------------------------------------- tails


def unpaid():
    """Unpaid. Bills on a spike. Nobody has the heart to open them."""
    root = begin("Tail_unpaid")
    F = f.detail
    handles((0.30, 0.02, 0.0))
    lean = 0.42
    v, n = Vector((0, cos(lean), sin(lean))), Vector((0, -sin(lean), cos(lean)))
    o = Vector((0, -0.05, 0.035))
    plate = [(-0.60, -0.200), (0.60, -0.200), (0.66, -0.140), (0.66, 0.140), (0.60, 0.200), (-0.60, 0.200), (-0.66, 0.140), (-0.66, -0.140)]
    cut("Body.Kit", plate if F else plate[::2], o, X, v, -0.020, 0.016, bevel=0.008, ink=1.0)
    tube("Steel", [o, o + n * 0.36, o + n * 0.50] if F else [o + n * 0.2, o + n * 0.5], [0.016, 0.016, 0.003] if F else [0.02, 0.004], n=8, low=3, curve=1, ink=0.7 if F else 0)
    turn("Horn", o, [(0.012, 0.060), (0.034, 0.045)], n, 16, 5, ink=0.6, near=True)

    def bill(mat, h0, way, half, deep, off=(0.0, 0.0), lift=0.10, curl=0.0, ink=0.8):
        """A sheet on the spike. Its ends bend up, its near edge curls."""
        c, s = cos(way), sin(way)
        rows = []
        for t in [-1, -0.80, -0.55, 0.55, 0.80, 1] if F else [-1, 1]:
            bend = lift * max(0.0, abs(t) - 0.50) ** 2 * 4
            row = []
            for q, e in ((-1, 0.006), (1, 0.006), (1, -0.006), (-1, -0.006)):
                x, y = t * half + off[0], q * deep + off[1]
                row.append(o + X * (x * c - y * s) + v * (x * s + y * c) + n * (h0 + bend + e + (curl if q < 0 else 0)))
            rows.append(row)
        form(mat, *grid(rows), crease=40, ink=ink if F else 0.6, far=None if ink > 0.85 else False)

        def spot(x, y, k=0.0075):
            x, y = x + off[0], y + off[1]
            return o + X * (x * c - y * s) + v * (x * s + y * c) + n * (h0 + k + curl * (1 - (y - off[1]) / deep) / 2)

        return spot, X * c + v * s, v * c - X * s

    if F:
        bill("Shell.White", 0.050, 0.10, 0.62, 0.190, lift=0.05)
        bill("Candy.Pink", 0.085, -0.13, 0.56, 0.185, lift=0.07)
        bill("Paper", 0.120, 0.22, 0.57, 0.180, (0.02, 0.0), lift=0.09, ink=0.9)
        bill("Lamp.Flame", 0.155, -0.24, 0.52, 0.175, (-0.03, 0.01), lift=0.08)
    bill("Paper", 0.190 if F else 0.10, 0.05 if F else 0.2, 0.60, 0.185, (0.02, -0.01), lift=0.12, ink=0.9)
    finish(root)
    top = begin("Tail_unpaidTop", o + n * 0.235 + v * 0.10, root)
    w.motion(top, "flap", axis=[1, 0, 0], angle=0.17, beat=12)
    bill("Candy.Red", 0.232, -0.15, 0.55, 0.180, lift=0.14, curl=0.012)
    if F:
        bill("Paper", 0.272, 0.14, 0.53, 0.180, (0.01, 0.0), lift=0.15, curl=0.030)
    spot, u, q = bill("Shell.White", 0.312, -0.05, 0.56, 0.190, lift=0.17, ink=0.95)
    if F:
        write("Stop.Kart", "UNPAID", spot(0.0, -0.075, 0.0085), u, q, 0.125, 0.24)
        for x0, x1, y in ((-0.28, 0.02, 0.040), (-0.28, -0.08, 0.080), (-0.28, 0.10, 0.120)):
            flat("Lug", [spot(a, b) for a, b in ((x0, y), (x1, y), (x1, y + 0.016), (x0, y + 0.016))], n)
        flat("Candy.Red", spots(spot(0.215, 0.090), u, q, 0.050, 12), n)
        flat("Shell.White", [spot(0.215 + a, 0.090 + b, 0.0090) for a, b in ((-0.030, -0.008), (0.030, -0.008), (0.030, 0.008), (-0.030, 0.008))], n)
    else:
        flat("Stop.Kart", [spot(a, b, 0.012 + 0.17) for a, b in ((-0.27, -0.125), (0.27, -0.125), (0.27, -0.025), (-0.27, -0.025))], n, near=False)
    finish(top)


def umbrella():
    """Umbrella Policy. One rib is broken and one panel is the excess."""
    root = begin("Tail_umbrella")
    F = f.detail
    handles((0.30, 0.03, 0.060))
    tube("Body.Kit", [(-0.40, 0.03, 0.060), (0.40, 0.03, 0.060)], 0.034, n=8, low=4, curve=1, ink=0.8)
    c = Vector((0, 0.03, 0.115))
    tube("Steel", [c - Y * 0.485, c + Y * 0.120], 0.017, n=8, low=3, curve=1, ink=0.6 if F else 0)
    crook = [c + Y * 0.080, c + Y * 0.190, c + Vector((0, 0.250, -0.040)), c + Vector((0, 0.215, -0.120)), c + Vector((0, 0.155, -0.110))]
    tube("Horn.Wood", crook if F else crook[:4], 0.029, n=7, low=3, curve=3 if F else 1, ink=0.8 if F else 0, far=False)
    turn("Horn", c - Y * 0.440, [(0, 0.030), (0.025, 0.030), (0.085, 0.008)], -Y, 12, 5, ink=0.6, near=True)
    box("Frame", c - Vector((0, 0, 0.040)), (0.10, 0.10, 0.07), bevel=0.008, ink=0.6, near=True)
    if F:
        # The small print, on a string.
        p = Vector((-0.365, -0.012, 0.005))
        tube("Paper", [p + Vector((0, 0.01, 0.055)), p], 0.006, n=4, curve=1, ink=0.3)
        cut("Paper", rounded([(-0.090, -0.100), (0.090, -0.100), (0.090, -0.012), (0.055, 0.012), (-0.055, 0.012), (-0.090, -0.012)], 0.012, 1), p, X, Z, 0.0, 0.010, ink=0.6)
        write("Stop.Kart", "VOID", p + Vector((0, -0.0115, -0.050)), X, Z, 0.050, 0.24)
    finish(root)
    top = begin("Tail_umbrellaTop", c, root)
    w.motion(top, "puff", axis=[1, 0, 1], rest=0.42)
    panels = 8
    R = 0.47

    def skin(a, t, k=1.0, d=0.0):
        """On the cloth: a round the stick, t from the tip to the rim."""
        s = sin(1.22 * t) / sin(1.22) * R * k + d
        return c + Vector((s * cos(a), -0.430 + 0.335 * (1 - cos(1.22 * t)) / (1 - cos(1.22)) - d * 0.4, s * sin(a)))

    ts = [0.03, 0.40, 0.72, 1.0] if F else [0.03, 1.0]
    m = len(ts)
    at = lambda k, r, j: (k * m + r) * 3 + j
    for i in range(panels):
        a0 = i * tau / panels + tau / 16
        torn = 0.62 if i == 1 else 1.0
        verts = []
        for d in (0.004, -0.004):
            for t in ts:
                last = t > 0.9
                ragged = torn < 1 and last
                verts += [skin(a0, t * torn, 1, d), skin(a0 + tau / panels / 2, t * torn * (0.80 if ragged else 0.93 if last else 1), 0.955 if t > 0.5 else 0.985, d), skin(a0 + tau / panels, t * torn * (0.88 if ragged else 1), 1, d)]
        faces = []
        for k in (0, 1):
            faces += [(at(k, r, j), at(k, r, j + 1), at(k, r + 1, j + 1), at(k, r + 1, j)) for r in range(m - 1) for j in (0, 1)]
        faces += [(at(0, r, j), at(1, r, j), at(1, r + 1, j), at(0, r + 1, j)) for r in range(m - 1) for j in (0, 2)]
        faces += [(at(0, r, j), at(1, r, j), at(1, r, j + 1), at(0, r, j + 1)) for r in (0, m - 1) for j in (0, 1)]
        form("Trim.Kit" if i % 2 else "Body.Kit", verts, faces, crease=62, ink=0.9 if F else 0)
    if not F:
        turn("Body.Kit", c, [(-0.420, 0.03), (-0.080, 0.445)], "Y", low=8, ink=0.9)
    if F:
        for i in range(panels):
            a = i * tau / panels + tau / 16
            if i == 2:
                # This one gave up. It points at whoever is responsible.
                e = skin(a, 0.98) + Vector((-0.05, -0.06, 0.12))
                tube("Steel", [skin(a, 0.52, 1, -0.012), skin(a, 0.80, 1, 0.006), e], 0.0095, n=5, curve=1, ink=0.5)
                turn("Horn", e, [(-0.018, 0.016), (0.018, 0.016)], Z, 7, ink=0.4)
                continue
            turn("Horn", skin(a, 1.0), [(-0.016, 0.017), (0.024, 0.015)], Vector((cos(a), 0.45, sin(a))), 7, ink=0.4)
        # First aid.
        a = tau / 16 + tau / 8 * 4.5
        p = skin(a, 0.66, 0.97, 0.010)
        out = (skin(a, 0.66, 1, 0.1) - skin(a, 0.66)).normalized()
        u = out.cross(Y).normalized()
        q = out.cross(u).normalized()
        for t in (0.6, 0.6 + pi / 2):
            cut("Horn.Wood", [(-0.075, -0.021), (0.075, -0.021), (0.075, 0.021), (-0.075, 0.021)], p, u * cos(t) + q * sin(t), q * cos(t) - u * sin(t), -0.004, 0.006, ink=0.3)
    finish(top)


# ----------------------------------------------------------------- toppers


def disco():
    """Disco Ball. The club closed. The ball did not agree."""
    mast = foot("disco")
    F = f.detail
    path = [(0, 0, 0.05), (0, 0.02, 0.50), (0, 0.03, 1.05), (0, 0.0, 1.17), (0, -0.075, 1.21), (0, -0.140, 1.17), (0, -0.150, 1.09)]
    tube("Steel", path if F else [path[0], path[3], path[6]], 0.018, n=6, low=3, curve=2 if F else 1, ink=0.6 if F else 0)
    finish(mast)
    c = Vector((0, -0.150, 0.875))
    ball = begin("Topper_discoBall", c, mast)
    w.motion(ball, "spin", axis=[0, 0, 1], idle=1.6, rev=3.2)
    r, n, m = 0.205, 14 if F else 6, 7 if F else 3
    at = lambda i, j: c + Vector((r * sin(pi * j / m) * cos(tau * i / n), r * sin(pi * j / m) * sin(tau * i / n), r * cos(pi * j / m)))
    tiles = {}
    party = ("Lamp.Kart", "Candy.Pink", "Lamp.Flame", "Paper", "Candy.Yellow")
    for j in range(m):
        for i in range(n):
            mat = party[(i + 2 * j) % 5] if (i * 5 + j * 3) % 7 in (0, 3) else ("Steel", "Chrome.Blade", "Block")[(i * 2 + j) % 3]
            if not F:
                mat = "Lamp.Kart" if (i + j) % 3 == 0 else "Chrome.Blade"
            tiles.setdefault(mat, []).append((i, j))
    for mat, places in tiles.items():
        verts, faces, normals = [], [], []
        for i, j in places:
            q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
            q = [p for k, p in enumerate(q) if all((p - o).length > 1e-4 for o in q[:k])]
            faces.append(tuple(range(len(verts), len(verts) + len(q))))
            verts += q
            normals.append([(sum(q, Vector()) / len(q) - c).normalized()] * len(q))
        form(mat, verts, faces, ink=0, normals=normals)
    # One line round all of them. The mirrors above hide this ball.
    if F:
        puffy("Frame", c, r * 0.93, 14, ink=1.0)
    turn("Body.Kit", c, [(r - 0.022, 0.066), (r + 0.016, 0.060), (r + 0.030, 0.026)][:: 1 if F else 2], "Z", 14, 5, ink=0.6 if F else 0)
    finish(ball)


def wetfloor():
    """Wet Floor. The ant on it is Kevin. Kevin is fine."""
    mast = foot("wetfloor")
    F = f.detail
    tube("Steel", [(0, 0, 0.05), (0, 0, 0.56)], 0.020, n=6, low=3, curve=1, ink=0.6 if F else 0)
    box("Frame", (0, 0, 0.560), (0.20, 0.30, 0.030), bevel=0, ink=0.6, near=True)
    for s in SIDES:
        # Two boards that lean on each other. The one with the print looks back.
        base, tip = Vector((0, s * 0.155, 0.570)), Vector((0, s * 0.020, 1.130))
        v = (tip - base).normalized()
        u = X * -s
        out = u.cross(v)
        high = (tip - base).length
        board = [(-0.215, 0.0), (0.215, 0.0), (0.140, high), (-0.140, high)]
        if F:
            board = rounded([(-0.215, 0.0), (-0.110, 0.0), (-0.085, 0.050), (0.085, 0.050), (0.110, 0.0), (0.215, 0.0), (0.140, high), (-0.140, high)], [0.02, 0.01, 0.02, 0.02, 0.01, 0.02, 0.055, 0.055], 2)
        cut("Candy.Yellow", board, base, u, v, -0.010, 0.012, ink=0.95, far=None if s < 0 else False)
        at = lambda x, y, k=0.0135: base + u * x + v * y + out * k
        if not F:
            if s < 0:
                flat("Bore", [at(x, y, 0.016) for x, y in ((-0.13, 0.08), (0.13, 0.08), (0.13, 0.155), (-0.13, 0.155))], out, near=False)
                flat("Bore", [at(x, y, 0.016) for x, y in ((-0.12, 0.40), (0.10, 0.22), (0.10, 0.42))], out, near=False)
            continue
        grip = rounded([(-0.070, high - 0.075), (0.070, high - 0.075), (0.070, high - 0.040), (-0.070, high - 0.040)], 0.016, 2)
        flat("Bore", [at(*p) for p in grip], out)
        write("Bore", "WET" if s < 0 else "OOPS", at(0, 0.112), u, v, 0.074, 0.24)
        if s > 0:
            continue
        # Kevin, in mid-air: head, chest, a round behind, six legs and no plan.
        for x, y, a, b in ((-0.082, 0.372, 0.040, 0.036), (-0.018, 0.318, 0.030, 0.026), (0.062, 0.270, 0.055, 0.040)):
            flat("Bore", [at(x + a * cos(t) + 0.30 * b * sin(t), y + b * sin(t) - 0.35 * a * cos(t)) for t in around(12)], out)
        for line in (
            ((-0.098, 0.392), (-0.125, 0.432), (-0.100, 0.455)), ((-0.068, 0.396), (-0.066, 0.440), (-0.036, 0.450)),
            ((-0.022, 0.330), (0.030, 0.392), (0.022, 0.430)), ((0.000, 0.322), (0.068, 0.360), (0.100, 0.402)),
            ((-0.030, 0.305), (-0.092, 0.292), (-0.128, 0.318)), ((-0.015, 0.300), (-0.055, 0.240), (-0.096, 0.236)),
        ):
            for p, q in zip(line, line[1:]):
                p, q = Vector(p), Vector(q)
                way = (q - p).normalized() * 0.0075
                side = Vector((-way.y, way.x))
                flat("Bore", [at(*k) for k in (p - way - side, q + way - side, q + way + side, p - way + side)], out)
        # The puddle that did it.
        flat("Candy.Blue", [at(0.018 + 0.115 * cos(t), 0.198 + 0.017 * sin(t)) for t in around(12)], out)
    # Somebody tied it on. With the colours of the kart, at least.
    turn("Body.Kit", (0, 0, 1.128), [(-0.075, 0.030), (0.075, 0.030)], "X", 10, 4, ink=0.6 if F else 0)
    finish(mast)


def build():
    for part in (mousetrap, zipper, vinyl, debt, noodle, panic, dryer, trombone, unpaid, umbrella, disco, wetfloor):
        part()
