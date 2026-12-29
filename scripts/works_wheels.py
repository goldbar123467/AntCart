"""Wheels, drawn as the one on +X: its outside looks along +X, radius 0.4, width 0.36.

Four tyres as well as four rims, so that they differ from behind too, where the
player sees them all race long.
"""

from math import cos, pi, sin, tau

import inkform as f
from inkform import begin, finish, tube
from works_bench import X, Y, Z, around, blade, cut, disc, lug, ring, rounded, slot, turn, wavy

PAINTS = {
    "Chrome.Blade": "e6ecff",
    "Chrome.Dark": "9aa6d6",
    "Candy.Thread": "ff2a55",
    "Gold.Coin": "ffc22e",
    "Relief.Deep": "e0861a", "Relief.Gold": "ffcf4a",
    "Paper.Wall": "fff6e2",
}


def spin(angle):
    """Two directions on the face of the wheel, turned about its hub."""
    return cos(angle) * Y + sin(angle) * Z, -sin(angle) * Y + cos(angle) * Z


def far(tyre, face, r=0.27, bar=None, shape=0.13):
    """The whole wheel in 200 triangles, for the distant model."""
    turn(tyre, (0, 0, 0), [(-0.17, 0.34), (-shape, 0.4), (shape, 0.4), (0.172, 0.34)], low=12)
    turn(face, (0, 0, 0), [(0.16, r), (0.176, r)], low=12, ink=0)
    if bar:
        cut(bar, [(-r * 0.9, -0.07), (r * 0.9, -0.07), (r * 0.9, 0.07), (-r * 0.9, 0.07)], (0, 0, 0), Y, Z, 0.176, 0.182, ink=0)


def marks(mat, r0, r1, x, spans, steps=3):
    """Raised bars on a sidewall, like the lettering on a real tyre."""
    for a, width in spans:
        arcs = [(r * cos(a + width * (i / steps - 0.5)), r * sin(a + width * (i / steps - 0.5)))
                for r, order in ((r0, range(steps + 1)), (r1, range(steps, -1, -1))) for i in order]
        cut(mat, arcs, (0, 0, 0), Y, Z, x - 0.012, x + 0.004, ink=0, near=True)


def blades():
    """Double Edge. Two razor blades crossed in a deep dish, on chunky rubber. A
    hair tie with its metal clip holds the two rows of tread together."""
    root = begin("Wheels_blade")
    if not f.detail:
        far("Tar", "Rim.Kit", 0.28, "Chrome.Blade")
        return finish(root)
    turn("Tar", (0, 0, 0), [(-0.165, 0.28), (-0.178, 0.335), (-0.138, 0.38), (0.138, 0.38), (0.178, 0.335), (0.17, 0.285), (0.03, 0.24)], n=26)
    for a in around(12):
        for s in (-1, 1):
            lug("Lug", s * 0.034, s * 0.160, a + (s > 0) * tau / 24, 0.36, 0.37, 0.402, skew=-0.12, taper=0.84, drop=0.014, ink=0.5)
    ring("Rim.Kit", (0, 0, 0), [(-0.022, 0.375), (-0.013, 0.393), (0.013, 0.393), (0.022, 0.375)], n=32, ink=0)
    lug("Steel", -0.03, 0.03, 0.4, 0.2, 0.37, 0.404, ink=0.4)
    marks("Paper.Wall", 0.312, 0.332, 0.176, [(0.55 + i * 0.17, 0.11) for i in range(5)] + [(pi + 0.55 + i * 0.17, 0.11) for i in range(5)], 1)
    ring("Rim.Kit", (0, 0, 0), [(0.15, 0.292), (0.190, 0.286), (0.190, 0.258), (0.04, 0.236)], n=32, ink=0)
    turn("Bore", (0, 0, 0), [(0.03, 0.24), (0.042, 0.24)], n=16, ink=0)
    for way, d in ((pi / 2, 0.062), (0, 0.112)):
        u, v = spin(way + 0.5)
        top = not way
        cut("Chrome.Blade" if top else "Chrome.Dark", blade(0.236), (0, 0, 0), u, v, d, d + 0.014, holes=[slot(0.236, 1.5)] if top else (), ink=0.5 if top else 0.4)
    turn("Horn", (0, 0, 0), [(0.05, 0.036), (0.14, 0.036), (0.15, 0.024)], n=6, ink=0.5)
    finish(root)


def buttons():
    """Loose Button. A four-hole coat button on a fat whitewall, sewn on with red
    thread. The same thread runs round the tyre."""
    root = begin("Wheels_button")
    if not f.detail:
        far("Tar", "Paper.Wall", 0.33, shape=0.09)
        turn("Rim.Kit", (0, 0, 0), [(0.176, 0.25), (0.19, 0.25)], low=10, ink=0)
        return finish(root)
    turn("Tar", (0, 0, 0), [(-0.16, 0.29), (-0.182, 0.33), (-0.15, 0.372), (-0.08, 0.396), (0.08, 0.396), (0.15, 0.372), (0.178, 0.34)], n=30, crease=60)
    ring("Paper.Wall", (0, 0, 0), [(0.15, 0.366), (0.180, 0.346), (0.189, 0.31), (0.172, 0.265)], n=32, ink=0, crease=60)
    for a in around(10):
        u, v = spin(a)
        tube("Candy.Thread", [u * 0.385 - v * 0.060 - X * 0.035, u * 0.411, u * 0.385 + v * 0.060 + X * 0.035], [0.012, 0.021, 0.012], n=5, curve=1, ink=0.45)
    turn("Rim.Kit", (0, 0, 0), [(0.14, 0.262), (0.19, 0.27), (0.216, 0.252), (0.216, 0.222), (0.180, 0.192)], n=32, ink=0.7)
    holes = [(0.104 * cos(a), 0.104 * sin(a)) for a in around(4, pi / 4 + 0.3)]
    for y, z in holes:
        turn("Bore", (0.180, y, z), [(-0.004, 0.043), (0.003, 0.043)], n=12, ink=0)
    for i, lift in ((0, 0.206), (1, 0.226)):
        (y0, z0), (y1, z1) = holes[i], holes[i + 2]
        side_y, side_z = -(z1 - z0) * 0.07, (y1 - y0) * 0.07
        for s in (-1, 1):
            ends = [(y0 + s * side_y, z0 + s * side_z), (y1 + s * side_y, z1 + s * side_z)]
            path = [(0.178 if t in (0, 1) else lift, ends[0][0] + (ends[1][0] - ends[0][0]) * t, ends[0][1] + (ends[1][1] - ends[0][1]) * t) for t in (0, 0.2, 0.8, 1)]
            tube("Candy.Thread", path, 0.0135, n=5, curve=1, ink=0.4)
    finish(root)


def caps():
    """Last Orders. A crimped bottle cap, teeth and all, pushed on a paddle tyre."""
    root = begin("Wheels_cap")
    teeth = 18
    if not f.detail:
        far("Tar", "Horn", 0.36)
        turn("Rim.Kit", (0, 0, 0), [(0.176, 0.24), (0.215, 0.22)], low=10, ink=0)
        return finish(root)
    turn("Tar", (0, 0, 0), [(-0.15, 0.28), (-0.17, 0.33), (-0.15, 0.37), (0.10, 0.37)], n=26)
    for a in around(teeth):
        lug("Lug", 0.068, -0.155, a, 0.25, 0.35, 0.402, taper=0.62, drop=0.02, ink=0.5)
    crimp = (1, 0.55, -1, 0.55)

    def flute(r, a, d):
        return r + (0.205 - min(d, 0.205)) * 0.16 * crimp[round(a / tau * teeth * 4) % 4]

    wavy("Horn", (0, 0, 0), [(0.070, 0.380), (0.10, 0.386), (0.165, 0.335), (0.208, 0.285), (0.222, 0.262)], flute, n=teeth * 4, crease=16, ink=0.6)
    turn("Rim.Kit", (0, 0, 0), [(0.215, 0.255), (0.227, 0.25)], n=32, ink=0)
    ring("Paper.Wall", (0, 0, 0), [(0.224, 0.222), (0.231, 0.222), (0.231, 0.198), (0.224, 0.198)], n=32, ink=0)
    star = [(r * cos(a), r * sin(a)) for i, a in enumerate(around(10, pi / 2)) for r in [0.17 if i % 2 == 0 else 0.078]]
    cut("Paper.Wall", star, (0, 0, 0), Y, Z, 0.224, 0.234, ink=0)
    turn("Candy.Thread", (0, 0, 0), [(0.226, 0.044), (0.25, 0.044), (0.262, 0.028)], n=12, ink=0.4)
    finish(root)


def coins():
    """Lucky Five. A stack of holed coins, strung on red cord like a charm. No
    rubber at all: from behind you see golden edges, and that from far away."""
    root = begin("Wheels_coin")
    if not f.detail:
        for x in (-0.13, 0, 0.13):
            turn("Gold.Coin", (x, 0, 0), [(-0.038, 0.40), (0.038, 0.40)], low=12, ink=0.8 if x else 0)
        turn("Bore", (0, 0, 0), [(0.165, 0.10), (0.172, 0.10)], low=8, ink=0)
        return finish(root)
    turn("Candy.Thread", (0, 0, 0), [(-0.13, 0.368), (0.11, 0.368)], n=24, ink=0)
    for x in (-0.126, 0.008):
        turn("Gold.Coin", (x, 0, 0), [(-0.048, 0.386), (-0.036, 0.40), (0.036, 0.40), (0.048, 0.386)], n=30, ink=0.6)
    # The one you look at has a real hole.
    ring("Gold.Coin", (0.142, 0, 0), [(-0.028, 0.40), (0.026, 0.40), (0.040, 0.388), (0.040, 0.352), (0.022, 0.342), (0.022, 0.142), (0.040, 0.134), (0.040, 0.100), (-0.028, 0.100)], n=32, ink=0.7)
    turn("Bore", (0, 0, 0), [(0.105, 0.115), (0.1125, 0.115)], n=12, ink=0)
    ring("Relief.Deep", (0.152, 0, 0), [(0.0, 0.341), (0.0135, 0.341), (0.0135, 0.143), (0, 0.143)], n=32, ink=0)
    gear = [(r * cos(a + d), r * sin(a + d)) for a in around(12) for d, r in ((-0.15, 0.158), (-0.10, 0.186), (0.10, 0.186), (0.15, 0.158))]
    cut("Relief.Gold", gear, (0, 0, 0), Y, Z, 0.158, 0.178, holes=[disc(0.139, 12)], ink=0)
    # An ear of rice bends over the top, water stands in the lower half.
    stalk = [(r * cos(a), r * sin(a)) for r, turns in ((0.232, (0.1, 0.8, 1.5, 2.2, 2.9)), (0.246, (2.9, 2.2, 1.5, 0.8, 0.1))) for a in turns]
    cut("Relief.Gold", stalk, (0, 0, 0), Y, Z, 0.158, 0.175, ink=0)
    grain = [(-0.040, -0.004), (-0.004, 0.023), (0.046, 0), (-0.004, -0.023)]
    for i in range(9):
        a = 0.62 + i * 0.27
        u, v = spin(a)
        out = 1 if i % 2 else -1
        at = u * (0.239 + out * 0.036)
        way = v + u * out * 0.35
        cut("Relief.Gold", grain, at, way, X.cross(way), 0.158, 0.178, ink=0)
    for z in (-0.215, -0.262):
        w = (0.325**2 - z * z) ** 0.5
        cut("Relief.Gold", [(-w, z - 0.013), (w, z - 0.013), (w, z + 0.013), (-w, z + 0.013)], (0, 0, 0), Y, Z, 0.158, 0.176, ink=0)
    # The cord goes through the hole and once round the edge.
    u, v = spin(2.2)
    tube("Candy.Thread", [u * 0.07 + X * 0.12, u * 0.10 + X * 0.200, u * 0.25 + X * 0.196, u * 0.385 + X * 0.200, u * 0.418 + X * 0.15, u * 0.418 - X * 0.14, u * 0.39 - X * 0.19], 0.019, n=6, curve=2, ink=0.45)
    finish(root)


def build():
    blades()
    buttons()
    caps()
    coins()
