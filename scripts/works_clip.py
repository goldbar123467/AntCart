"""Clip Rail: a giant paperclip on the run, and the five parts it came with.

Stolen from work. So was the driver's youth. There is no body at all. One very
long paperclip starts as the nose, runs under the driver and stands up behind as
two nested loops that frame the helmet. A pink one is the bonnet and holds a
calendar with every day crossed out, two blue ones are the flanks. The floor is a
payslip with a coffee ring, the front axle is a pencil, and the rear face is an
eraser with a face, for whom the exhaust is a very surprised mouth.

The sockets are those of the Razor GT, see works_razor.py, except:
  topper   (0.50, -0.37, 0.60), on the outrigger beside the left flank.
"""

from math import cos, pi, sin, tau

import inkform as f
import workforms as h
import works as w
from inkform import SIDES, begin, box, finish, form, grid, tube
from mathutils import Vector
from works_bench import X, Y, Z, around, cut, disc, frame, puffy, ring, rounded, turn, tyre
from works_jaw import write
from works_razor import arm

PAINTS = {
    "Body.Clip": "ff8a1c", "Trim.Clip": "fffaf0", "Rubber.Band": "e8263f", "Rubber.Teal": "21c7b7", "Paper.Slip": "f3ead8", "Lug.Coffee": "b98a5e",
    # Already in the palette of works_parts.py.
    "Candy.Pink": "ff5583", "Candy.Blue": "2f7bff", "Candy.Red": "ff2a48", "Candy.Green": "19c46b", "Candy.Yellow": "ffd21f",
    "Shell.White": "fffdf6", "Horn.Wood": "f0b872", "Lamp.Exit": "0fb865",
}
B, T = "Body.Clip", "Trim.Clip"
WIRE = 0.036


def gem(legs, ends, start, stop, step=5):
    """The path of a paperclip on a flat strip, as (x, s) points.

    `legs` are the places of its four straights across, `ends` where its three
    bends reach along s: the inner top, the bottom, the outer top.
    """
    n = step if f.detail else 2
    a, b, c, d = legs
    inner, low, outer = ends
    path = [(a, start)]

    def bend(x0, x1, reach, up):
        r = abs(x1 - x0) / 2
        m, mid = reach - up * r, (x0 + x1) / 2
        way = 1 if x1 > x0 else -1
        for i in range(n + 1):
            t = pi * i / n
            path.append((mid - way * r * cos(t), m + up * r * sin(t)))

    bend(a, b, inner, 1)
    bend(b, c, low, -1)
    bend(c, d, outer, 1)
    path.append((d, stop))
    return path


def wire(mat, path, place, radius=WIRE, breaks=(), ink=0.9, n=8, low=4, **kw):
    """Bend a flat path through space. `breaks` are places along s that need a point."""
    out = [path[0]]
    for (x0, s0), (x1, s1) in zip(path, path[1:]):
        if f.detail or abs(s1 - s0) > 0.3:
            cuts = sorted((s for s in breaks if min(s0, s1) + 0.02 < s < max(s0, s1) - 0.02), reverse=s1 < s0)
            out += [(x0 + (x1 - x0) * (s - s0) / (s1 - s0), s) for s in cuts]
        out.append((x1, s1))
    points = [Vector(place(x, s)) for x, s in out]
    # The cut ends are rounded off, as on every decent clip.
    a, b = (points[0] - points[1]).normalized(), (points[-1] - points[-2]).normalized()
    if f.detail:
        points = [points[0] + a * radius * 0.7, points[0], *points[1:-1], points[-1], points[-1] + b * radius * 0.7]
        radii = [radius * 0.55] + [radius] * (len(points) - 2) + [radius * 0.55]
    else:
        radii = [radius * 1.1] * len(points)
    tube(mat, points, radii, n=n, low=low, curve=1, ink=ink, far=False, **kw)


# ------------------------------------------------------------ the long clip

# Its strip runs from the nose (s = 0) along the floor, then up behind the driver.
PROFILE = [(0.0, 0.985, 0.330), (0.25, 0.745, 0.262), (0.62, 0.375, 0.240), (1.12, -0.125, 0.236), (1.40, -0.400, 0.256), (1.53, -0.505, 0.330), (1.66, -0.560, 0.445), (2.00, -0.605, 0.782), (2.62, -0.665, 1.400), (2.90, -0.690, 1.680)]
BREAKS = [s for s, _, _ in PROFILE[1:-1]]


def along(x, s):
    for (a, y0, z0), (b, y1, z1) in zip(PROFILE, PROFILE[1:]):
        if s <= b or b == PROFILE[-1][0]:
            k = (s - a) / (b - a)
            return Vector((x, y0 + (y1 - y0) * k, z0 + (z1 - z0) * k))


def frame_clip():
    path = gem((-0.165, 0.215, -0.290, 0.370), (2.32, 0.0, 2.74), 0.92, 0.75, 7 if f.detail else 2)
    wire(B, path, along, 0.039, BREAKS[1:] if f.detail else (1.45,), ink=1.0, low=3)


def cage():
    """The rest of the wire: over the shoulders and down beside the wheel."""
    for s in SIDES:
        line = [(s * 0.290, 0.430, 0.250), (s * 0.350, 0.455, 0.520), (s * 0.420, 0.400, 0.800), (s * 0.455, 0.140, 1.040), (s * 0.445, -0.220, 1.230), (s * 0.375, -0.590, 1.345), (s * 0.340, -0.690, 1.350)]
        tube(B, line, 0.036, n=7, low=3, curve=2, ink=0.9, far=False)


def bonnet_place(x, s):
    """The strip of the bonnet, s from its front edge up to the wheel."""
    k = s / 0.72
    return Vector((x, 0.965 - 0.560 * k, 0.405 + 0.385 * k + 0.030 * sin(pi * k)))


def bonnet():
    """A pink clip over the driver's feet, and the page it holds."""
    F = f.detail
    wire("Candy.Pink", near=True, path=gem((-0.130, 0.165, -0.225, 0.275), (0.60, 0.0, 0.74), 0.26, 0.20), place=bonnet_place, radius=0.033, breaks=(0.36,), ink=0.9, n=7, low=3)
    d = Vector((0, -0.560, 0.385)).normalized()
    n = Vector((0, 0.385, 0.560)).normalized()

    def page(x, t, lift=0.0):
        return bonnet_place(x, t) + n * (0.043 + lift)

    def sheet(mat, x0, x1, t0, t1, d0, d1, ink=0.0, cuts=(0.24, 0.36, 0.48)):
        ts = [t0] + [t for t in cuts if t0 + 0.01 < t < t1 - 0.01 and F] + [t1]
        rows = [[page(x0, t, d1), page(x1, t, d1), page(x1, t, d0), page(x0, t, d0)] for t in ts]
        form(mat, *grid(rows), crease=40, ink=ink)

    sheet("Shell.White", -0.245, 0.245, 0.055, 0.385, -0.006, 0.008, ink=0.8)
    # The head of the calendar shows today. Today is a race number.
    sheet(B, -0.252, 0.252, 0.385, 0.640, -0.008, 0.014, ink=0.8)
    f.decal("Number", [page(0.17, 0.390, 0.014), page(-0.17, 0.390, 0.014), page(-0.17, 0.635, 0.014), page(0.17, 0.635, 0.014)], on=B, steps=(1, 4))
    if not F:
        return
    for x in (-0.13, 0.13):
        turn("Steel", page(x, 0.655, 0.0), [(-0.016, 0.026), (0.016, 0.026)], X, 8, ink=0)
    # Every day crossed out. The last one twice.
    lines, normals = [], []
    red, faces = [], []

    def stroke(store, a, b, fat, lift):
        p, q = page(*a, lift), page(*b, lift)
        way = (q - p).normalized()
        side = n.cross(way) * fat
        i = len(store)
        store += [p - side, q - side, q + side, p + side]

    for i in range(4):
        stroke(lines, (-0.225, 0.075 + i * 0.075), (0.225, 0.075 + i * 0.075), 0.0028, 0.0095)
    for i in range(8):
        x = -0.225 + i * 0.450 / 7
        stroke(lines, (x, 0.075), (x, 0.300), 0.0028, 0.0095)
    for i in range(7):
        for j in range(3):
            x, t = -0.225 + (i + 0.5) * 0.450 / 7, 0.075 + (j + 0.5) * 0.075
            a = 0.020 + 0.004 * ((i * 3 + j) % 3)
            stroke(red, (x - a, t - a), (x + a, t + a), 0.0062, 0.0105)
            stroke(red, (x - a, t + a), (x + a, t - a), 0.0062, 0.0110)
    for mat, store in (("Lug", lines), ("Stop.Kart", red)):
        quads = [(i, i + 1, i + 2, i + 3) for i in range(0, len(store), 4)]
        form(mat, store, quads, ink=0, normals=[[n] * 4 for _ in quads])
    write("Bore", "OVERTIME", page(0, 0.342, 0.009), -X, d, 0.042, 0.19, 0.0015)


def flanks():
    """A blue clip on edge each side, with a time card stuck in it."""
    F = f.detail
    for s in SIDES:
        lean = 0.10

        def side(u, t, off=0.0):
            """t runs back along the kart, u up the clip."""
            return Vector((s * (0.560 + off + lean * u), 0.275 - t, 0.385 + u))

        path = [(q, t) for q, t in gem((-0.085, 0.105, -0.145, 0.175), (0.50, 0.0, 0.66), 0.20, 0.16)]
        wire("Candy.Blue", path if F else [path[0], *path[1:]], side, 0.032, (), ink=0.9 if F else 0.8, n=7, low=3)
        card = [side(-0.105, 0.120, 0.044), side(-0.105, 0.540, 0.044), side(0.110, 0.540, 0.044), side(0.110, 0.120, 0.044)]
        out = Vector((s, 0, -lean * s)).normalized()
        lo, hi = [p - out * 0.008 for p in card], [p + out * 0.010 for p in card]
        form(B, lo + hi, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], ink=0.8)
        if not F:
            continue
        a, b, c, d = hi
        corners = [a.lerp(b, 0.03), b.lerp(a, 0.03), c.lerp(d, 0.03), d.lerp(c, 0.03)]
        f.decal("Side", corners if s < 0 else [corners[1], corners[0], corners[3], corners[2]], on=B, steps=(1, 1), fit=False)
        # Struts from the floor, and a pin through each.
        for t in (0.10, 0.52):
            tube("Steel", [(s * 0.300, 0.275 - t, 0.235), side(-0.10, t, -0.02)], 0.020, n=4, curve=1, ink=0.4)
        launcher_ends(s)


def launcher_ends(s):
    for y, way in ((0.335, 1), (-0.445, -1)):
        c = Vector((s * 0.455, y, 0.640))
        turn("Candy.Red" if way > 0 else "Candy.Blue", c, sorted([(0, 0.052), (way * 0.030, 0.052)]), "Y", 14, ink=0.6)
        tube("Steel", [(s * 0.340, y - way * 0.02, 0.300), (s * 0.440, y - way * 0.02, 0.440), (s * 0.455, y - way * 0.01, 0.620)], 0.020, n=5, curve=1, ink=0.5)


def launcher(root, s, tag):
    """A rubber band, wound up tight. It has been waiting for five o'clock."""
    c = Vector((s * 0.455, -0.055, 0.640))
    part = begin("ClipBand" + tag, c, root)
    w.motion(part, "spin", axis=[0, 1, 0], idle=0.25 * s, rev=22 * s)
    n = 17 if f.detail else 3
    turns = 2.5
    for k in (0, 1):
        rows = []
        for i in range(n + 1):
            t = i / n
            a = t * turns * tau * s + k * pi
            r = 0.036 * min(1.0, 4 * t + 0.25, 4 * (1 - t) + 0.25)
            d, e = X * cos(a) + Z * sin(a), -X * sin(a) + Z * cos(a)
            p = c + Y * (0.375 - 0.750 * t) + d * r
            rows.append([p + d * 0.018 + e * 0.028, p - d * 0.018 + e * 0.028, p - d * 0.018 - e * 0.028, p + d * 0.018 - e * 0.028])
        form("Rubber.Band", *grid(rows), crease=60, ink=0.7 if f.detail else 0, far=False)
    finish(part)


def floor():
    """The payslip. It does not add up, so it carries the pedals instead."""
    F = f.detail
    page = f.mirror([(0.27, 0.43), (0.30, 0.30), (0.640, 0.275), (0.640, -0.365), (0.33, -0.40), (0.30, -0.46)])
    cut("Paper.Slip", page, (0, 0, 0), X, Y, 0.165, 0.182, ink=0.9)
    if not F:
        return
    for s in SIDES:
        for i in range(3):
            y = 0.20 - i * 0.030
            if s < 0:
                cut("Lug", [(-0.615, y), (-0.40, y), (-0.40, y + 0.012), (-0.615, y + 0.012)], (0, 0, 0), X, Y, 0.18, 0.1835, ink=0)
    # A ring from the eleventh cup.
    ring("Lug.Coffee", (0.500, 0.02, 0.183), [(0.0015, 0.112), (0.0015, 0.090)], "Z", 22, shut=False, ink=0)
    ring("Lug.Coffee", (0.470, -0.215, 0.183), [(0.0012, 0.086), (0.0012, 0.074)], "Z", 24, shut=False, ink=0)
    write("Stop.Kart", "UNPAID", (-0.515, -0.12, 0.183), Vector((0.1, -1, 0)), Vector((1, 0.1, 0)), 0.095, 0.22, 0.0015)


def pencil(a, b, radius, ink=0.8):
    """A yellow pencil from a to b: wood, lead, and a rubber at the other end."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    long = (b - a).length
    turn("Candy.Yellow", a, [(0.0, radius), (long - radius * 2.6, radius)], d, 6, 4, crease=25, ink=ink)
    if not f.detail:
        return
    turn("Horn.Wood", a, [(long - radius * 2.6, radius * 0.98), (long - radius * 0.6, radius * 0.34)], d, 12, crease=40, ink=0.5)
    turn("Bore", a, [(long - radius * 0.62, radius * 0.34), (long + radius * 0.2, 0.003)], d, 10, ink=0)
    turn("Steel", a, [(-radius * 1.5, radius * 1.04), (0.0, radius * 1.04)], d, 12, ink=0)
    turn("Candy.Pink", a, [(-radius * 2.8, radius * 0.72), (-radius * 2.6, radius * 0.96), (-radius * 1.4, radius * 0.96)], d, 12, ink=0.4)


def front():
    """A pencil for an axle, springs, and the flange that takes the nose."""
    if f.detail:
        pencil((-0.420, 0.609, 0.470), (0.440, 0.609, 0.470), 0.044)
    turn("Steel", (0, 0.94, 0.255), [(0, 0.079), (0.13, 0.079)], "Y", 16, 5, ink=0.6, far=False, near=True)
    turn("Horn", (0, 0.978, 0.255), [(0, 0.105), (0.03, 0.105)], "Y", 22, ink=0, near=True)
    box("Frame", (0, 0.800, 0.255), (0.36, 0.30, 0.095), top=(0.9, 0.9), bevel=0, ink=0.7)
    if f.detail:
        for s in SIDES:
            # Two staples would have done. We took a clip.
            tube(B, [(s * 0.190, 0.700, 0.27), (s * 0.215, 0.640, 0.42), (s * 0.215, 0.580, 0.42), (s * 0.190, 0.520, 0.27)], 0.022, n=6, curve=1, ink=0.6)
            h.coil("Candy.Red", (s * 0.310, 0.609, 0.520), (s * 0.430, 0.609, 0.355), 0.045, 0.0150, turns=3, per=5, m=3)
    # What the driver looks at: one drawing pin, one gauge that says no.
    if f.detail:
        look = Vector((0, -0.80, 0.60)).normalized()
        c = Vector((0, 0.350, 0.760))
        turn("Tar", c, [(-0.05, 0.045), (0.012, 0.066)], look, 14, ink=0.6)
        turn("Shell.White", c, [(0.0, 0.056), (0.0145, 0.056)], look, 14, ink=0)


def pillow():
    """The seat. It has been slept on since Tuesday."""
    F = f.detail
    foot, tip = Vector((0, -0.415, 0.42)), Vector((0, -0.560, 1.00))
    up = (tip - foot).normalized()
    back = X.cross(up)
    back = back if back.y < 0 else -back
    size = (tip - foot).length
    n, m = (16, 3) if F else (4, 1)
    # Two thin cushions in one: corners out, sides drawn in.
    rows = []
    for j in range(-m, m + 1):
        k = j / m
        grow = (1 - abs(k) ** 2.4) * 0.17 + 0.83
        ring_ = []
        for i in range(n):
            t = i * tau / n
            c, q = cos(t), sin(t)
            r = (abs(c) ** 5 + abs(q) ** 5) ** (-1 / 5)
            pinch = 1 - 0.055 * (cos(4 * t) * 0.5 + 0.5)
            x, y = c * r * 0.245 * pinch * grow, q * r * size * 0.50 * pinch * grow
            ring_.append(foot + X * x + up * (size * 0.5 + y) + back * (0.072 * (abs(k) ** 0.75) * (1 if k > 0 else -1)))
        rows.append(ring_)
    form("Shell.White", *grid(rows), crease=70, ink=0.9)
    if F:
        side = up.cross(back)
        write("Candy.Blue", "Z", foot + up * 0.40 - side * 0.02, side, up, 0.17, 0.2, 0.0745)
        write("Candy.Blue", "Z", foot + up * 0.27 + side * 0.095, side, up, 0.10, 0.2, 0.0745)
        write("Candy.Blue", "Z", foot + up * 0.19 + side * 0.155, side, up, 0.06, 0.2, 0.0745)
    # And a blanket over the lap board.
    box("Candy.Blue", (0, -0.130, 0.330), (0.52, 0.56, 0.16), top=(0.94, 0.95), bevel=0, ink=0.8 if F else 0)
    if F:
        for i in range(3):
            y = 0.020 - i * 0.15
            box("Shell.White", (0, y, 0.3315), (0.524, 0.045, 0.162), top=(0.94, 1), bevel=0, ink=0)


def rear():
    """Wire loops up to the tail, and an eraser that has seen what is behind."""
    F = f.detail
    for s in SIDES:
        loop = [(s * 0.290, -0.440, 0.240), (s * 0.290, -0.960, 0.240), (s * 0.335, -1.060, 0.300), (s * 0.345, -1.075, 0.42), (s * 0.325, -1.060, 0.70), (s * 0.302, -0.990, 0.822), (s * 0.300, -0.860, 0.790), (s * 0.345, -0.640, 0.720)]
        tube(B, loop if F else loop[2::2], WIRE, n=7, low=3, curve=2, ink=0.9, far=False)
        box(T, (s * 0.302, -0.980, 0.872), (0.100, 0.140, 0.070), top=(0.86, 0.94), bevel=0, ink=0.7, near=True)
        if F:
            h.bolts("Candy.Red", [(s * 0.350, -0.98, 0.872)], (s, 0, 0), 0.022, 0.012, n=10)
        # Drawing pins for lamps, on their own stalks.
        c, way = Vector((s * 0.345, -1.135, 0.575)), Vector((0, -1, 0.06))
        turn("Stop.Kart", c, [(0.0, 0.072), (0.036, 0.072), (0.056, 0.044)] if F else [(0, 0.08), (0.05, 0.08)], way, 18, 5, ink=0.7 if F else 0, far=False)
        if F:
            turn("Candy.Red", c, [(-0.060, 0.034), (0.0, 0.046)], way, 10, ink=0)
            cut("Paper", [(-0.034, 0.016), (-0.014, 0.038), (-0.002, 0.031), (-0.022, 0.007)], c, X, Z, 0.050, 0.062, ink=0)
    # A small loop of wire is the bumper.
    path = gem((-0.032, 0.040, -0.060, 0.072), (0.86, 0.0, 1.10), 0.16, 0.50, 4)
    wire("Candy.Pink", path, lambda u, t: Vector((0.55 - t, -1.245, 0.205 + u)), 0.024, (), ink=0.8 if F else 0, n=6, low=3)
    if F:
        for s in SIDES:
            box("Steel", (s * 0.20, -1.185, 0.205), (0.050, 0.120, 0.040), bevel=0, ink=0.5)
    # Cradle of the engine.
    box("Frame", (0, -0.800, 0.490), (0.50, 0.42, 0.052), top=(0.96, 0.96), bevel=0, ink=0.7)
    if F:
        for s in SIDES:
            for y in (-0.66, -0.94):
                box("Steel", (s * 0.24, y, 0.365), (0.040, 0.040, 0.22), rot=(0, s * -0.36, 0), bevel=0, ink=0.4)
    # The eraser. Body of rubber, paper sleeve, and nerves.
    y = -1.075
    slab = rounded([(-0.420, 0.268), (0.420, 0.268), (0.420, 0.505), (-0.420, 0.505)], 0.055, 2)
    cut("Candy.Pink", slab if F else [(-0.42, 0.268), (0.42, 0.268), (0.42, 0.505), (-0.42, 0.505)], (0, y, 0), X, Z, -0.065, 0.050, bevel=0.016, ink=0.9, far=False)
    cut("Shell.White", [(-0.235, 0.258), (0.235, 0.258), (0.235, 0.515), (-0.235, 0.515)], (0, y, 0), X, Z, -0.070, 0.057, ink=0.7, near=True)
    if F:
        for s in SIDES:
            cut("Candy.Blue", [(s * 0.205, 0.2575), (s * 0.236, 0.2575), (s * 0.236, 0.5155), (s * 0.205, 0.5155)][:: s], (0, y, 0), X, Z, 0.05, 0.0595, ink=0)
            c = Vector((s * 0.322, y - 0.050, 0.400))
            turn("Paper", c, [(-0.01, 0.062), (0.014, 0.062)], (0, -1, 0), 16, ink=0.5)
            turn("Bore", c + Vector((-s * 0.012, 0, 0.012)), [(0.0, 0.026), (0.019, 0.026)], (0, -1, 0), 12, ink=0)
            # Eyebrows of somebody who has just read the time.
            brow = [(-0.052, 0.012), (0.052, -0.014), (0.054, 0.004), (-0.050, 0.032)]
            brow = [(x * s, z) for x, z in brow]
            cut("Bore", brow if s > 0 else brow[::-1], c + Z * 0.076, X, Z, 0.0, 0.006, ink=0)
            # One drop of sweat.
        cut("Lamp.Kart", [(-0.400, 0.300), (-0.386, 0.290), (-0.372, 0.300), (-0.386, 0.340)], (0, y, 0), X, Z, 0.045, 0.054, ink=0.3)


def topper_post():
    tube("Steel", [(0.34, -0.36, 0.250), (0.50, -0.370, 0.400), (0.50, -0.370, 0.565)], 0.022, n=6, curve=2, ink=0.5)
    turn("Tar", (0.50, -0.37, 0.555), [(0, 0.046), (0.044, 0.048)], "Z", 14, ink=0.5)


def chassis():
    h.thrifty()
    root = begin("Clip")
    for piece in (frame_clip, cage, bonnet, flanks, floor, front, pillow, rear):
        piece()
    if f.detail:
        topper_post()
    finish(root)
    for s, t in ((1, "L"), (-1, "R")):
        if f.detail:
            arm(root, "Front" + t, s * 0.205, 0.609, 0.265, 0.354, 0.488)
            arm(root, "Rear" + t, s * 0.255, -0.777, 0.345, 0.424, 0.440)
        launcher(root, s, t)
    h.sides_back()


# ------------------------------------------------------------- its own parts


def clock():
    """Wheels: Five to Five. Office clocks. Wound in rubber bands from the stationery room."""
    root = begin("Wheels_clock")
    c = Vector((0, 0, 0))
    bands = ("Rubber.Band", "Candy.Yellow", "Candy.Blue", "Rubber.Teal", "Candy.Pink")
    if not f.detail:
        for i, mat in enumerate(("Rubber.Band", "Candy.Yellow", "Candy.Blue")):
            x = -0.115 + i * 0.115
            turn(mat, c, [(x - 0.0575, 0.40), (x + 0.0575, 0.40)], low=12, ink=0.8 if i != 1 else 0, ends=i != 1)
        for mat, x, r, n in (("Rim.Kit", 0.1755, 0.34, 12), ("Shell.White", 0.181, 0.285, 11)):
            form(mat, [Vector((x, r * cos(t), r * sin(t))) for t in around(n)], [tuple(range(n))], ink=0, normals=[[X] * n])
        # Five to five, and four of the hours.
        marks = [(0.24, 0.0), (-0.24, 0.0), (0.0, 0.24), (0.0, -0.24)]
        quads = [[X * 0.187 + Y * (y + a) + Z * (z + b) for a, b in ((-0.022, -0.022), (0.022, -0.022), (0.022, 0.022), (-0.022, 0.022))] for y, z in marks]
        quads += [[X * 0.188 + (Y * q * -sin(t) + Z * q * cos(t)) + (Y * r * cos(t) + Z * r * sin(t)) for q, r in ((-0.018, -0.02), (0.018, -0.02), (0.018, long), (-0.018, long))] for t, long in ((pi / 2 + 0.5, 0.20), (-0.98, 0.14))]
        form("Bore", [p for q in quads for p in q], [tuple(range(4 * i, 4 * i + 4)) for i in range(6)], ink=0, normals=[[X] * 4] * 6)
        return finish(root)
    # Five fat bands over a dark core, which also carries the line.
    tyre("Frame", [(-0.168, 0.330), (-0.160, 0.378), (0.160, 0.378), (0.168, 0.330)], [(-0.172, 0.355), (-0.150, 0.394), (0.150, 0.394), (0.172, 0.355)], n=38)
    for i, mat in enumerate(bands):
        x = -0.138 + i * 0.069
        r = 0.399 if i % 2 else 0.393
        turn(mat, c, [(x - 0.031, r - 0.024), (x - 0.017, r), (x + 0.017, r), (x + 0.031, r - 0.024)], n=36, crease=60, ends=False, ink=0)
    # And one across, where somebody lost patience.
    for a in (0.5, 0.5 + tau / 3, 0.5 + 2 * tau / 3):
        rows = []
        for i in range(7):
            t = a + (i / 6 - 0.5) * 0.75
            x = -0.165 + 0.33 * i / 6
            d, e = Vector((0, cos(t), sin(t))), Vector((0, -sin(t), cos(t)))
            r = 0.416 - 0.020 * (abs(i - 3) / 3) ** 3
            rows.append([X * x + d * r - e * 0.017, X * x + d * r + e * 0.017, X * x + d * (r - 0.02) + e * 0.017, X * x + d * (r - 0.02) - e * 0.017])
        form("Shell.White", *grid(rows), crease=60, ink=0.55, far=False)
    turn("Frame", c, [(-0.165, 0.330), (-0.158, 0.330)], n=20, ink=0)
    ring("Rim.Kit", c, [(0.150, 0.366), (0.186, 0.360), (0.196, 0.342), (0.196, 0.318), (0.172, 0.302)], n=40, shut=False, ink=0)
    turn("Shell.White", c, [(0.160, 0.306), (0.172, 0.306)], n=32, ink=0)
    # The dial: twelve marks, four of them fat. The hands stopped just before five.
    marks = []
    for i in range(12):
        a = i * tau / 12
        d, e = Z * cos(a) + Y * sin(a), Y * cos(a) - Z * sin(a)
        r0, half = (0.225, 0.013) if i % 3 == 0 else (0.250, 0.007)
        marks += [X * 0.1735 + d * r + e * q for r, q in ((r0, -half), (0.288, -half), (0.288, half), (r0, half))]
    quads = [(i, i + 1, i + 2, i + 3) for i in range(0, len(marks), 4)]
    form("Bore", marks, quads, ink=0, normals=[[X] * 4 for _ in quads])

    def hand(mat, hours, long, half, x):
        a = hours * tau / 12
        d, e = Z * cos(a) + Y * sin(a), Y * cos(a) - Z * sin(a)
        cut(mat, [(-half * 1.3, -0.055), (half * 1.3, -0.055), (half, long * 0.82), (0, long), (-half, long * 0.82)], c, -e, d, *((x, x + 0.012) if (-e).cross(d).x > 0 else (-x - 0.012, -x)), ink=0.5)

    hand("Bore", 4.92, 0.150, 0.017, 0.176)
    hand("Bore", 11.0, 0.232, 0.013, 0.190)
    hand("Candy.Red", 2.3, 0.250, 0.0055, 0.204)
    turn("Candy.Red", c, [(0.17, 0.032), (0.222, 0.032), (0.230, 0.022)], n=14, ink=0.5)
    finish(root)


def plane():
    """Nose: Two Weeks' Notice. A letter of resignation, folded with great care."""
    root = begin("Nose_plane")
    F = f.detail
    tip, z = 0.435, 0.030

    def fold(mat, points, thick=0.007, ink=0.9):
        """A flat sheet between corners, with a little thickness."""
        p = [Vector(q) for q in points]
        n = (p[1] - p[0]).cross(p[2] - p[0]).normalized()
        m = len(p)
        verts = [q - n * thick for q in p] + [q + n * thick for q in p]
        form(mat, verts, [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], ink=ink, crease=20)

    for s in SIDES:
        # Wing, its folded edge, the keel, and the tip that is bent from last time.
        fold("Shell.White", [(s * 0.035, tip, z), (s * 0.900, -0.010, z + 0.115), (s * 0.880, -0.075 + 0.05, z + 0.110), (s * 0.055, -0.03, z + 0.005)])
        fold("Paper.Slip", [(s * 0.045, tip - 0.03, z + 0.012), (s * 0.520, 0.155, z + 0.084), (s * 0.140, -0.02, z + 0.030), (s * 0.055, -0.02, z + 0.018)], 0.005, ink=0.6 if F else 0)
        fold("Shell.White", [(s * 0.034, tip, z), (s * 0.055, -0.03, z + 0.003), (0, -0.03, z - 0.190), (0, tip - 0.075, z - 0.085)], ink=0.9 if F else 0)
        # Winglets in the kart's colour, as if it had to land somewhere.
        fold("Body.Kit", [(s * 0.900, -0.012, z + 0.112), (s * 0.760, 0.062, z + 0.098), (s * 0.800, 0.020, z + 0.285), (s * 0.910, -0.040, z + 0.265)], 0.009, ink=0.8)
    turn("Horn", (0, 0.030, z + 0.018), [(0, 0.045), (0.018, 0.045), (0.028, 0.030)], "Z", 12, 5, ink=0.5, near=True)
    # A paperclip holds it on, what else.
    path = gem((-0.045, 0.055, -0.080, 0.100), (0.27, 0.0, 0.36), 0.09, 0.08, 6)
    wire("Rim.Kit", path, lambda x, t: Vector((x, -0.040 + t, z + 0.036)), 0.0165, (), ink=0.6, n=6, near=True)
    if F:
        # Signed.
        write("Stop.Kart", "BYE", Vector((0.420, 0.075, z + 0.0775)), Vector((-0.99, 0.12, -0.127)), Vector((-0.12, -0.99, 0.0)), 0.075, 0.24, 0.020)
    box("Frame", (0, 0.010, -0.050), (0.20, 0.10, 0.17), bevel=0.010, ink=0.6)
    finish(root)


def ball():
    """Engine: Stress Ball. Every rubber band from eleven years. It is under pressure."""
    root = begin("Engine_ball")
    F = f.detail
    c = Vector((0, -0.01, 0.225))
    # A bracket of bent wire, a pin through the middle.
    for s in SIDES:
        tube("Body.Kit", near=True, points=[(s * 0.185, 0.130, 0.012), (s * 0.236, 0.045, 0.130), (s * 0.240, -0.010, 0.245), (s * 0.236, -0.065, 0.130), (s * 0.185, -0.150, 0.012)], radius=0.024, n=8, curve=2, ink=0.8)
        turn("Horn", c + X * s * 0.236, sorted([(0, 0.044), (s * 0.026, 0.044), (s * 0.036, 0.030)]), "X", 8, 5, ink=0.5, near=True)
    box("Frame", (0, -0.01, 0.010), (0.40, 0.34, 0.030), bevel=0, ink=0.7)
    if F:
        # A crank at the side to make it worse.
        tube("Steel", [c + X * 0.250, c + X * 0.290, c + Vector((0.292, 0.0, 0.10))], 0.014, n=6, curve=2, ink=0.45)
        turn("Candy.Red", c + Vector((0.286, 0.0, 0.105)), [(0, 0.024), (0.045, 0.024)], "X", 10, ink=0.5)
    finish(root)
    part = begin("Engine_ballCore", c, root)
    w.motion(part, "spin", axis=[1, 0, 0], idle=1.6, rev=20)
    r = 0.196
    puffy("Rubber.Band", c, r - 0.012, 20, 6, ink=1.0, axis="X")
    colours = ("Candy.Yellow", "Candy.Blue", "Candy.Pink", "Rubber.Teal", "Shell.White", "Candy.Yellow", "Rubber.Teal", "Candy.Blue", "Candy.Pink")
    axes = [(1, 0.1, 0), (0.3, 1, 0.2), (0.1, 0.3, 1), (1, 1, 0.3), (-1, 1, 0.5), (0.6, -0.3, 1), (-0.7, 0.4, 1), (1, 0.5, -0.8), (0.2, 1, -0.9)]
    for i in range(8 if F else 2):
        a = Vector(axes[i]).normalized()
        off = (0.0, 0.05, -0.06, 0.03, -0.04, 0.07, -0.02, 0.05, -0.07)[i]
        q = (r * r - off * off) ** 0.5
        lift = 0.004 + 0.0035 * (i % 3)
        ring(colours[i], c + a * off, [(-0.021, q - 0.014), (-0.017, q + lift), (0.017, q + lift), (0.021, q - 0.014)], a, 18, 7, shut=False, ink=0.5 if F else 0)
    finish(part)


def extinguisher():
    """Exhaust: In Case of Overtime. Pull the pin, point at the past."""
    root = begin("Exhaust_extinguisher")
    F = f.detail
    # The bottle lies across, its horn looks back.
    c = Vector((-0.215, 0.005, 0.030))
    line = [(0.0, 0.060), (0.018, 0.088), (0.300, 0.088), (0.345, 0.070), (0.372, 0.036)]
    turn("Candy.Red", c, line if F else line[1::2], "X", 24, 7, ink=1.0, far=False)
    if F:
        turn("Shell.White", c, [(0.070, 0.0895), (0.230, 0.0895)], "X", 24, ends=False, ink=0)
        turn("Rim.Kit", c, [(0.050, 0.0905), (0.070, 0.0905)], "X", 24, ends=False, ink=0)
        turn("Rim.Kit", c, [(0.230, 0.0905), (0.250, 0.0905)], "X", 24, ends=False, ink=0)
        way = Vector((0, -0.90, 0.43)).normalized()
        write("Stop.Kart", "RUN", c + X * 0.150 + way * 0.0905, X, X.cross(way) * -1, 0.046, 0.22, 0.0015)
        # Valve, lever and the pin with its ring. The pin is out.
        turn("Steel", c, [(0.360, 0.032), (0.405, 0.032)], "X", 12, ink=0.6)
        box("Bore", c + Vector((0.405, 0, 0.050)), (0.035, 0.040, 0.070), bevel=0, ink=0.5)
        box("Body.Kit", c + Vector((0.355, 0, 0.098)), (0.150, 0.036, 0.018), rot=(0, 0.16, 0), bevel=0.005, ink=0.6)
        ring("Horn", c + Vector((0.420, -0.045, 0.020)), [(-0.006, 0.030), (0.006, 0.030), (0.006, 0.020), (-0.006, 0.020)], "Y", 14, ink=0.4)
    # Hose round to the horn.
    d = Vector((0.05, -1, 0.03)).normalized()
    o = Vector((0.075, -0.110, -0.010))
    tube("Tar", [c + Vector((0.405, 0.0, 0.010)), Vector((0.232, -0.090, -0.020)), Vector((0.190, -0.165, -0.035)), Vector((0.120, -0.120, -0.030)), o], 0.020, n=8, low=4, curve=3, ink=0.6, near=True)
    turn("Tar", o, [(0.0, 0.034), (0.050, 0.040), (0.225, 0.098), (0.240, 0.098)] if F else [(0.0, 0.034), (0.24, 0.10)], d, 22, 7, ink=0.8, far=False)
    ring("Trim.Kit", o, [(0.222, 0.099), (0.246, 0.104), (0.246, 0.082)], d, 22, 7, shut=False, ink=0)
    turn("Bore", o, [(0.236, 0.086), (0.2455, 0.086)], d, 16, 6, ink=0)
    for s in SIDES:
        ring("Steel", c + X * (0.150 + s * 0.112), [(-0.012, 0.092), (-0.012, 0.099), (0.012, 0.099), (0.012, 0.092)], "X", 20, ink=0, near=True)
    box("Frame", (-0.055, 0.075, 0.000), (0.30, 0.060, 0.10), bevel=0, ink=0.6)
    finish(root)
    tip = o + d * 0.235
    cloud = begin("Exhaust_extinguisherCloud", tip, root)
    w.motion(cloud, "puff", axis=[1, 1, 1], rest=-0.66)
    a, u, v = frame(d)
    spots = [(0.25, 0.06, 0.05, 0.150), (0.27, -0.10, -0.03, 0.135), (0.42, 0.02, -0.02, 0.200), (0.46, 0.18, 0.06, 0.130), (0.48, -0.17, 0.06, 0.140)]
    for t, x, y, r in spots if F else spots[3:4]:
        puffy("Shell.White", tip + a * t + X * x + Z * y, r, 12, 5, ink=0.9, axis=a)
    finish(cloud)


def way_out():
    """Tail: Fire Exit. It has been lit since the ants moved in. They took the hint."""
    from works_tails import handles

    root = begin("Tail_exit")
    F = f.detail
    handles((0.30, 0.02, 0.02))
    v = Vector((0, 0.12, 0.99)).normalized()
    o = Vector((0, -0.010, 0.045))
    # The box of the lamp, and its glowing face, the same on the other side.
    outer = [(-0.70, 0.022), (0.70, 0.022), (0.70, 0.363), (-0.70, 0.363)]
    cut("Body.Kit", rounded(outer, 0.045, 3) if F else outer, o, X, v, -0.052, 0.052, bevel=0.010, ink=1.0)
    face = [(-0.655, 0.042), (0.655, 0.042), (0.655, 0.343), (-0.655, 0.343)]
    cut("Lamp.Exit", rounded(face, 0.022, 2) if F else face, o, X, v, -0.057, 0.057, ink=0)
    n = X.cross(v)
    n = n if n.y < 0 else -n
    for flip in (1, -1) if F else (1,):
        # Seen from behind for flip 1, from in front for -1. The runner heads for the door.
        lift = 0.0585

        def ink(mat, shape, more=0.0):
            q = [(x, y) for x, y in shape]
            c = o + n * flip * (lift + more)
            verts = [c + X * x + v * y for x, y in q]
            m = n * flip
            area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1]))
            form(mat, verts, [tuple(range(len(q)))], ink=0, normals=[[m] * len(q)])

        def limb(points, fat):
            for a, b in zip(points, points[1:]):
                a, b = Vector(a), Vector(b)
                d = (b - a).normalized() * fat
                e = Vector((-d.y, d.x))
                ink("Shell.White", [a - d * 0.7 - e, b + d * 0.7 - e, b + d * 0.7 + e, a - d * 0.7 + e])

        # A door with light behind it.
        ink("Shell.White", [(0.330, 0.062), (0.610, 0.062), (0.610, 0.325), (0.330, 0.325)])
        ink("Lamp.Exit", [(0.362, 0.062), (0.480, 0.085), (0.480, 0.300), (0.362, 0.295)], 0.0015)
        # The ant, late, happy.
        head = [(0.085 + 0.048 * cos(t), 0.268 + 0.042 * sin(t)) for t in around(12)]
        ink("Shell.White", head)
        limb([(0.110, 0.300), (0.150, 0.330), (0.185, 0.322)], 0.0075)
        limb([(0.075, 0.305), (0.085, 0.336), (0.120, 0.345)], 0.0075)
        limb([(0.048, 0.225), (-0.010, 0.170)], 0.030)
        limb([(-0.045, 0.150), (-0.105, 0.135)], 0.040)
        limb([(0.050, 0.215), (0.125, 0.190), (0.170, 0.225)], 0.013)
        limb([(0.030, 0.215), (-0.050, 0.240), (-0.085, 0.205)], 0.013)
        limb([(0.000, 0.165), (0.085, 0.130), (0.075, 0.070)], 0.015)
        limb([(-0.020, 0.150), (-0.060, 0.085), (-0.150, 0.080)], 0.015)
        # And an arrow, for the slow ones.
        ink("Shell.White", [(0.215, 0.165), (0.262, 0.165), (0.262, 0.135), (0.305, 0.190), (0.262, 0.245), (0.262, 0.215), (0.215, 0.215)])
        c = o + n * flip * lift + v * 0.192 + X * (-0.420)
        write("Shell.White", "EXIT", c, X * flip, v, 0.150, 0.21, 0.0) if flip > 0 else write("Shell.White", "EXIT", c, -X, v, 0.150, 0.21, 0.0)
    if F:
        for s in SIDES:
            turn("Horn", o + X * s * 0.70 + v * 0.19, sorted([(0, 0.034), (s * 0.022, 0.034), (s * 0.032, 0.022)]), "X", 8, ink=0.5)
        # It hangs from two chains that belong to nothing.
        for s in SIDES:
            tube("Steel", [o + X * s * 0.47 + v * 0.363, o + X * s * 0.47 + v * 0.405, o + X * s * 0.43 + v * 0.430, o + X * s * 0.39 + v * 0.405, o + X * s * 0.39 + v * 0.363], 0.014, n=6, curve=2, ink=0.5)
    finish(root)


def build():
    chassis()
    clock()
    plane()
    ball()
    extinguisher()
    way_out()
