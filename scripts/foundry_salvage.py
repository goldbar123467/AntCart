"""Functional salvaged accessories. All coordinates are in metres."""

from itertools import pairwise
from math import cos, pi, sin, tau

import bpy
from foundry_parts import SIDES, X, Y, block, bolt, disk, finish, pipe, plate
from kit import blade, loft, oval, part, ring, tube
from mathutils import Vector


def vex():
    # The cut corner and ejector hole identify a broken SIM-card tray.
    head = bpy.data.objects["Pilot"]
    frame = part("SimTray", head.matrix_world.translation, head)
    bracket = [
        (0.023, 0.369, 1.345),
        (0.273, 0.211, 1.411),
        (0.359, 0.111, 1.378),
        (0.349, 0.137, 1.267),
        (0.161, 0.338, 1.219),
        (0.038, 0.361, 1.223),
    ]
    tube("Brass", bracket, 0.018, 6)
    pipe("Gold", (0.311, 0.168, 1.299), (0.347, 0.066, 1.289), 0.017)
    ring("Brass", (0.362, 0.124, 1.293), 0.034, 0.011, (0, pi / 3, 0.277), 12)
    for j in range(4):
        c = (0.358 + 0.017 * j, 0.111 - 0.024 * j, 1.228 - 0.056 * j)
        ring("Gold", c, 0.034, 0.009, (pi / 2, 0.32, 0.94 if j % 2 else 0), 10)
    ring("Candy", (0.436, 0.008, 0.995), 0.048, 0.015, (pi / 2, 0.27, 0.527), 12)
    finish(frame, 0.005)
    frame = part("Razor", parent=bpy.data.objects["Roadster"])
    # The offset dark plastic cartridge doubles as a GT foil. Three fine silver
    # blades and the cyan wear bar are visible from above and behind.
    block("Ink", (0.127, -1.048, 1.189), (1.481, 0.257, 0.106), (-0.18, 0, 0))
    for j in range(3):
        block(
            "Gold", (0.128, -1.11 + 0.059 * j, 1.265 - 0.011 * j), (1.285, 0.031, 0.018), (0.431, 0, 0)
        )
    block("Patina", (0.107, -1.157, 1.243), (1.388, 0.038, 0.066))
    for side in SIDES:
        block("Candy", (0.127 + side * 0.707, -1.04, 1.231), (0.083, 0.294, 0.107), (-0.186, 0, 0))
    # Jagged torn foil on one exhaust bank, two blister cells still intact.
    plate(
        "Chrome",
        -1.137,
        [
            (0.01, 0.672),
            (0.322, 0.66),
            (0.43, 0.431),
            (0.29, 0.474),
            (0.202, 0.392),
            (0.181, 0.458),
            (0.066, 0.428),
        ],
        -0.057,
    )
    for x in (0.107, 0.255):
        oval("Gold", (x, -1.157, 0.575), (0.064, 0.045, 0.064), n=8)
        ring("Ink", (x, -1.151, 0.575), 0.062, 0.009, Y, 12)
    finish(frame, 0.008)


def pauldron():
    # Single crimped crown cap, three damaged teeth, two large staples.
    c = (0.457, -0.115, 0.991)
    axis = (0, 1.08, 0.31)
    disk("Brass", c, 0.224, 0.083, axis, 24)
    from mathutils import Euler

    m = Euler(axis).to_matrix()
    for i in range(21):
        if i in (2, 3, 4):
            continue
        theta = i * tau / 21
        poly = [
            Vector(c) + m @ Vector((r * cos(a + theta), r * sin(a + theta), h))
            for a, r, h in [
                (-0.15, 0.216, 0.035),
                (0.15, 0.216, 0.035),
                (0.114, 0.261, -0.103),
                (-0.104, 0.261, -0.103),
            ]
        ]
        blade("Gold" if i % 3 == 1 else "Brass", poly, m @ Vector((0, 0, -0.024)))
    disk("Ember", Vector(c) + m @ Vector((0, 0, 0.043)), 0.189, 0.013, axis, 18)
    ring("Band", Vector(c) + m @ Vector((0, 0, 0.056)), 0.178, 0.012, axis, 18)

    def mark(points, mat):
        blade(
            mat, [Vector(c) + m @ Vector((u, v, 0.069)) for u, v in points], m @ Vector((0, 0, -0.015))
        )

    mark([(-0.013, -0.132), (-0.104, -0.043), (-0.021, 0.122), (0.011, 0.039)], "Band")
    mark([(0.011, -0.128), (-0.022, -0.035), (0.105, 0.067), (0.071, -0.05)], "Band")
    for y in [-0.18, -0.047]:
        tube("Gold", [(0.451, y, 0.803), (0.539, y, 0.839), (0.574, y, 0.931)], 0.013, 6)


def safety_pin():
    # A real through-loop, hooked clasp and two wire legs.
    ring("Gold", (-0.237, -0.062, 1.263), 0.055, 0.013, Y, 14)
    tube(
        "Gold",
        [
            (-0.29, -0.061, 1.267),
            (-0.399, -0.076, 1.047),
            (-0.378, -0.067, 0.991),
            (-0.31, -0.06, 1.016),
            (-0.213, -0.058, 1.218),
        ],
        0.013,
        6,
    )
    block("Brass", (-0.354, -0.075, 1.032), (0.101, 0.045, 0.076), (0, -0.331, 0))


def barcode(path, s):
    # Asymmetric account ribbons. Alternating bar widths remain crisp on a turn.
    p, q = map(Vector, path[-2:])
    edge = Vector((s * 0.047, 0.015, 0.072))
    blade("Ghost", [p, q, q + edge, p + edge], (0, 0, -0.012))
    for i in [1, 2, 4, 6, 9, 12, 13]:
        a = p.lerp(q, i / 16)
        b = p.lerp(q, (i + (0.58 if i % 2 else 1.27)) / 16)
        up = Vector((0, -0.009, 0.009))
        blade("Ink", [a + up, b + up, b + edge + up, a + edge + up], (0, 0, -0.006))


def shoelace():
    c = (0.148, -0.318, 1.066)
    oval("Lace", c, (0.085, 0.096, 0.087), n=10, power=0.661)
    ring("Ivory", c, 0.074, 0.019, (0.24, 0.53, 0.013), 12)
    tube("Lace", [c, (0.388, -0.442, 1.226), (0.481, -0.524, 1.24), (0.447, -0.543, 1.155), c], 0.027, 6)
    for j in range(2):
        points = [
            (0.118, -0.239, 1.048),
            (0.348, -0.465, 1.152),
            (0.471, -0.713, 1.357),
            (0.642, -0.903, 1.334),
            (0.788, -1.124, 1.539),
        ]
        path = [
            Vector((x + 0.03 * j, b + 0.163 * j, h - 0.043 * j * (i + 1)))
            for i, (x, b, h) in enumerate(points)
        ]
        edge = Vector((0.019, 0.001, 0.114 / (j + 1)))
        for a, b in pairwise(path):
            blade("Lace" if not j else "Ember", [a, b, b - edge, a - edge], (0, -0.018, 0))
            for step in (0.126, 0.563):
                p = a.lerp(b, step)
                q = a.lerp(b, step + 0.171)
                blade("Ivory", [p, q, q - edge * 0.32, p - edge * 0.32], (0, -0.025, 0.007))
        tip = path[-1]
        if j == 0:
            tube("Band", [tip - edge * 0.5, tip + Vector((0.119, -0.068, 0.023))], [0.044, 0.034], 7)
            pipe(
                "Ink", tip + Vector((0.072, -0.046, -0.006)), tip + Vector((0.098, -0.049, 0.016)), 0.043
            )
        else:
            for x in range(4):
                tube(
                    "Ivory" if x == 2 else "Ember",
                    [
                        tip - edge * x * 0.23,
                        tip + Vector((0.073 + x * 0.027, -0.072, 0.021 * x - 0.076)),
                    ],
                    [0.014, 0.002],
                    5,
                )


def zipper():
    tube(
        "Gold",
        [
            (-0.164, 0.139, 1.418),
            (-0.229, 0.168, 1.435),
            (-0.33, 0.157, 1.37),
            (-0.276, 0.157, 1.309),
            (-0.187, 0.145, 1.371),
            (-0.164, 0.139, 1.418),
        ],
        0.014,
        6,
    )
    block("Brass", (-0.197, 0.149, 1.411), (0.056, 0.059, 0.051), (0, 0.443, 0))


def cassette_reel(side, x, axle, height, r):
    # Dished tape reels turn with the wheel. Six take-up teeth form a socket.
    center = Vector((x + side * 0.034, axle, height))
    disk("Band", center, r * 0.536, 0.024, X, 16)
    disk("Ink", center + Vector((side * 0.017, 0, 0)), r * 0.365, 0.014, X, 16)
    for j in range(6):
        a = j * pi / 3
        block(
            "Ivory",
            center + Vector((side * 0.027, -0.335 * r * sin(a), 0.335 * r * cos(a))),
            (0.031, r * 0.123, r * 0.213),
            (a, 0, 0),
        )


def cassette():
    # A cracked cassette body exposes a loop of magnetic tape on the right side.
    for s in SIDES:
        x = 0.793 * s
        block("Ink", (x, -0.017, 0.423), (0.06, 0.689, 0.284))
        block("Band", (x + 0.032 * s, -0.013, 0.494), (0.028, 0.557, 0.077))
        for v in (-0.221, 0.216):
            c = (x + 0.056 * s, v, 0.398)
            disk("Chrome", c, 0.093, 0.026, X, 12)
            ring("Ivory", c, 0.072, 0.027, X, 12)
            bolt((x + 0.076 * s, v, 0.398), 0.031, X)
        block("Tape", (x + 0.057 * s, 0.017, 0.328), (0.014, 0.237, 0.041))
    tube(
        "Ink.Tar",
        [
            (0.81, 0.111, 0.398),
            (0.92, 0.072, 0.623),
            (0.907, -0.071, 0.701),
            (0.832, -0.276, 0.597),
            (0.834, -0.482, 0.861),
            (0.778, -0.774, 0.926),
            (0.838, -0.871, 0.852),
            (0.832, -0.669, 0.661),
            (0.866, -0.244, 0.413),
        ],
        0.026,
        5,
    )
    # Torn label with a big solid A and a recording indicator.
    plate(
        "Band",
        -1.166,
        [
            (-0.543, 0.414),
            (0.416, 0.404),
            (0.469, 0.499),
            (0.397, 0.554),
            (0.449, 0.611),
            (-0.54, 0.618),
        ],
        -0.041,
    )
    plate("Ink", -1.177, [(-0.479, 0.443), (-0.429, 0.443), (-0.368, 0.579), (-0.416, 0.579)], -0.019)
    plate("Ink", -1.177, [(-0.342, 0.443), (-0.286, 0.443), (-0.369, 0.579), (-0.411, 0.579)], -0.019)
    block("Ink", (-0.389, -1.183, 0.496), (0.099, 0.014, 0.027))
    for j in range(3):
        block("Sakura" if j == 1 else "Ink", (0.013, -1.175, 0.471 + 0.049 * j), (0.465, 0.021, 0.023))
    disk("Stop", (0.318, -1.184, 0.51), 0.061, 0.021, Y, 14)
    block("Tape", (-0.437, -1.176, 1.091), (0.439, 0.069, 0.113), (0, -0.127, 0))
    for j in range(4):
        block(
            "Ink", (-0.586 + j * 0.079, -1.216, 1.078 + j * 0.009), (0.041, 0.019, 0.084), (0, 0.451, 0)
        )


def flint_wheel(c, r):
    for s in SIDES:
        x = 0.151 * s
        # Two knurled steel bands with a visibly rubber centerline.
        for j in range(18):
            a = j * tau / 18
            block(
                "Chrome" if j % 3 else "Gold",
                (x, c[1] - r * sin(a), c[2] + r * cos(a)),
                (0.083, 0.079, 0.026),
                (a, 0, 0.293 * s),
            )
        loft(
            "Lamp",
            (0.087 * s, c[1], c[2]),
            [(-0.011, r + 0.003, r + 0.003), (0.011, r + 0.003, r + 0.003)],
            X,
            28,
        )


def match_fork():
    for s in SIDES:
        pipe("Band", (0.277 * s, 0.463, 0.456), (0.527 * s, 0.721, 0.315), 0.042, 6)
        oval("Ember", (0.537 * s, 0.741, 0.307), (0.078, 0.069, 0.056), n=8)
    # Single crooked runner feeding a brightly burning flint over the exposed tire.
    tube(
        "Band",
        [(0.379, -0.288, 0.424), (0.422, -0.578, 0.916), (0.306, -1.04, 1.025), (0.043, -1.11, 0.993)],
        0.042,
        6,
    )
    oval("Ink", (0.043, -1.11, 0.993), (0.089, 0.078, 0.066), n=8)
    blade(
        "Spark",
        [
            (0.033, -1.163, 0.979),
            (-0.031, -1.174, 1.071),
            (0.064, -1.136, 1.258),
            (0.101, -1.141, 1.106),
            (0.136, -1.153, 0.985),
        ],
    )
    blade(
        "Stop",
        [(0.045, -1.188, 0.975), (0.004, -1.191, 1.003), (0.046, -1.188, 1.141), (0.091, -1.189, 1.006)],
    )
    for i in range(3):
        a = i * 0.074
        tube(
            "Spark",
            [(0.067 + a, -1.117, 1.098), (0.177 + 0.949 * a, -1.204, 1.167 + a * 0.94)],
            [0.016, 0.002],
            5,
        )


def brass_bank():
    # Bent copper clip forms the roll-over halo, with the inner return left open.
    tube(
        "Wire",
        [
            (-0.429, -0.522, 0.889),
            (-0.525, -0.53, 1.238),
            (-0.419, -0.514, 1.357),
            (-0.221, -0.518, 1.331),
            (-0.143, -0.523, 1.217),
            (-0.189, -0.492, 0.816),
            (-0.331, -0.512, 0.793),
            (-0.371, -0.521, 1.211),
            (-0.26, -0.526, 1.211),
            (-0.242, -0.541, 0.982),
        ],
        0.027,
        7,
    )
    for s in SIDES:
        for i in range(3):
            y = -0.705 - 0.153 * i
            a = Vector((0.211 * s, y, 0.787))
            b = Vector((0.324 * s, y, 0.978))
            tube("Brass", [a, b], [0.055, 0.069], 10)
            for t in (0.33, 0.74):
                pipe("Band", a.lerp(b, t), a.lerp(b, t + 0.099), 0.069)
            tube("Ink", [a.lerp(b, 0.879), b], [0.02, 0.049])
    for j in range(4):
        block("Brass" if j != 2 else "Lamp", (0, -1.189, 0.46 + 0.048 * j), (0.269, 0.044, 0.023))
    block("Chrome", (0.111, -1.168, 0.467), (0.072, 0.057, 0.057))


def jaws():
    # One open binder-clip ear and one folded. Two opposing polished jaws
    # curve upward out of the armor instead of a flat front splitter.
    for s in SIDES:
        block("Ink", (s * 0.622, -0.083, 0.591), (0.315, 0.576, 0.196), (0.018, 0.178 * s, 0))
        pipe("Chrome", (0.742 * s, 0.206, 0.681), (0.742 * s, -0.332, 0.681), 0.054, 10)
        if s > 0:
            path = [
                (0.739, 0.201, 0.683),
                (0.764, 0.183, 0.797),
                (0.802, 0.239, 1.147),
                (0.799, 0.155, 1.223),
                (0.802, -0.234, 1.187),
                (0.792, -0.298, 1.079),
                (0.761, -0.229, 0.682),
            ]
        else:
            path = [
                (-0.739, 0.201, 0.683),
                (-0.853, 0.232, 0.61),
                (-0.877, 0.212, 0.424),
                (-0.874, 0.123, 0.389),
                (-0.881, -0.191, 0.392),
                (-0.748, -0.253, 0.687),
            ]
        tube("Gold", path, 0.024, 7)
        bolt((s * 0.766, 0.263, 0.684), 0.042, Y)
        x = 0.628 * s
        blade(
            "Gold",
            [
                (x, 1.11, 0.299),
                (x, 1.232, 0.147),
                (x, 1.354, 0.148),
                (x, 1.375, 0.529),
                (x, 1.292, 0.301),
            ],
            (-s * 0.137, 0, 0),
        )
        blade(
            "Chrome",
            [
                (x, 1.093, 0.46),
                (x, 1.172, 0.695),
                (x, 1.31, 0.785),
                (x, 1.273, 0.531),
                (x, 1.244, 0.452),
            ],
            (-s * 0.149, 0, 0),
        )
        tube("Gold", [(x, 1.134, 0.627), (x, 1.227, 0.746), (x, 1.321, 0.792)], [0.041, 0.046, 0.003], 6)
        bolt((x + s * 0.021, 1.246, 0.283), 0.046, X)
        tube(
            "Lamp",
            [(s * 0.301, -1.199, 0.619), (s * 0.485, -1.202, 0.639), (s * 0.527, -1.153, 0.622)],
            0.019,
            6,
        )
    for j in range(3):
        block("Ink", (0.024, -0.696 - 0.104 * j, 0.728), (0.506, 0.059, 0.028))
