"""Tick, the shop welder. Four independently articulated arms plus a nodding hood."""

from math import cos, sin, tau

from foundry_parts import SIDES, X, Y, block, bolt, disk, finish, pipe, plate, zigzag
from kit import angular, blade, loft, oval, part, ring, tube
from mathutils import Vector


def make_mechanic():
    body = part("Mechanic")
    # Faceted work boots, knee guards, flared apron, twin elytra and a low tool belt.
    for s in SIDES:
        boot = (0.224 * s, 0.088, 0.145)
        oval("Ink", boot, (0.176, 0.269, 0.134), n=12, power=0.52)
        oval("Chrome", (0.224 * s, 0.217, 0.135), (0.144, 0.154, 0.106), n=10, power=0.63)
        block("Patina", (0.224 * s, 0.359, 0.143), (0.206, 0.023, 0.042))
        tube(
            "Ink",
            [(0.235 * s, 0.018, 0.146), (0.322 * s, 0.072, 0.367), (0.189 * s, -0.014, 0.582)],
            [0.129, 0.093, 0.134],
            10,
        )
        block("Wire", (0.308 * s, 0.166, 0.346), (0.138, 0.093, 0.143), (0.146, 0.29 * s, 0.04))
        bolt((0.314 * s, 0.213, 0.338), 0.028, Y)
        oval(
            "Night",
            (0.178 * s, -0.217, 0.755),
            (0.259, 0.296, 0.469),
            (0.231, 0.239 * s, 0.14 * s),
            n=12,
            power=0.8,
        )
        tube(
            "Patina",
            [(0.318 * s, -0.303, 1.079), (0.371 * s, -0.429, 0.855), (0.252 * s, -0.436, 0.589)],
            [0.006, 0.031, 0.014],
        )
        angular(
            "Denim",
            [
                (0.437, 0, s * 0.338, 0.219, -0.221, -0.033),
                (0.796, 0, s * 0.289, 0.29, -0.269, -0.049),
                (1.064, 0, s * 0.372, 0.227, -0.304, -0.069),
                (1.184, 0, s * 0.183, 0.129, -0.201, -0.045),
            ],
        )
        blade(
            "Wire",
            [
                (s * 0.169, 0.269, 0.928),
                (s * 0.246, 0.239, 1.134),
                (s * 0.334, 0.184, 1.11),
                (s * 0.236, 0.265, 0.903),
            ],
        )
        bolt((s * 0.215, 0.274, 0.944), 0.033, Y)
    block("Ink", (0, 0.258, 0.657), (0.657, 0.078, 0.116))
    block("Brass", (0, 0.326, 0.668), (0.199, 0.044, 0.123))
    block("Ink", (0, 0.355, 0.677), (0.134, 0.017, 0.064))
    block("Patina", (-0.134, 0.297, 0.839), (0.226, 0.024, 0.178))
    zigzag("Band", (-0.129, 0.322, 0.833), 0.152, 0.091)
    for i in range(3):
        c = (0.129 + 0.061 * i, 0.337, 0.713 - 0.016 * i)
        pipe("Chrome", c, Vector(c) + Vector((0.024, 0, 0.137)), 0.019)
        disk("Ember" if i == 0 else "Gold", Vector(c) + Vector((0.024, 0, 0.142)), 0.026, 0.033, n=8)
    loft(
        "Ink",
        (0, -0.02, 1.127),
        [(-0.036, 0.242, 0.207), (0.039, 0.256, 0.223), (0.068, 0.195, 0.172)],
        n=12,
        power=0.6,
    )
    finish(body, 0.012)
    head = part("TickHead", (0, -0.033, 1.129), body)
    oval("Shell", (0, -0.013, 1.386), (0.427, 0.331, 0.324), n=16, power=0.74)
    for s in SIDES:
        # Stag mandibles protrude a full palm beyond the hood.
        branch = [
            (0.234 * s, 0.233, 1.29),
            (0.337 * s, 0.402, 1.219),
            (0.309 * s, 0.606, 1.313),
            (0.258 * s, 0.668, 1.451),
        ]
        tube("Ink", branch, [0.083, 0.091, 0.054, 0.003], 8)
        tube(
            "Brass",
            [Vector(b) + Vector((0.021 * s, 0.041, 0.013)) for b in branch],
            [0.033, 0.048, 0.027, 0.003],
            6,
        )
        tube("Ink", [branch[2], (0.184 * s, 0.571, 1.336)], [0.036, 0.003])
        tube(
            "Ink",
            [(s * 0.317, -0.019, 1.54), (s * 0.523, -0.042, 1.801), (s * 0.643, 0.156, 1.915)],
            [0.034, 0.032, 0.004],
            6,
        )
        oval("Wire", (s * 0.633, 0.154, 1.913), (0.078, 0.039, 0.044), (0, -0.46 * s, 0), n=8)
        # Angular welding visor with broad strokes that read from the garage camera.
        plate("Ink", 0.331, [(0, 1.517), (0.366 * s, 1.589), (0.347 * s, 1.335), (0, 1.296)], 0.139)
        plate("Patina", 0.345, [(0, 1.489), (0.314 * s, 1.556), (0.276 * s, 1.373), (0, 1.337)], 0.034)
        plate("Night", 0.362, [(0, 1.465), (0.288 * s, 1.523), (0.246 * s, 1.387), (0, 1.372)], 0.023)
        plate(
            "Spark",
            0.378,
            [(0.046 * s, 1.421), (0.237 * s, 1.485), (0.208 * s, 1.407), (0.081 * s, 1.398)],
        )
        disk("Wire", (0.399 * s, 0.033, 1.474), 0.102, 0.089, X, 12)
        bolt((0.458 * s, 0.033, 1.474), 0.059, X)
    # Inverted sewing thimble. Offset the crown and emboss two rows of dimples.
    loft(
        "Gold",
        (0.023, -0.048, 1.55),
        [
            (0, 0.473, 0.388),
            (0.058, 0.455, 0.377),
            (0.286, 0.347, 0.303),
            (0.323, 0.284, 0.256),
            (0.327, 0.001, 0.001),
        ],
        (0.074, -0.099, 0),
        18,
    )
    loft(
        "Patina",
        (0.02, -0.043, 1.535),
        [(-0.006, 0.475, 0.403), (0.031, 0.489, 0.412), (0.06, 0.461, 0.392)],
        (0.074, -0.099, 0),
        18,
    )
    for row in range(2):
        for j in range(15):
            a = (j + 0.48 * row) * tau / 15
            x = (0.423 - 0.046 * row) * cos(a)
            y = (0.368 - 0.034 * row) * sin(a)
            h = 1.674 + row * 0.086 + x * 0.1 + y * 0.069
            oval("Chrome", (x + 0.006, y - 0.061, h), (0.033, 0.034, 0.029), n=6)
    block("Ink", (-0.154, 0.342, 1.655), (0.176, 0.049, 0.105), (-0.179, -0.143, 0.279))
    zigzag("Spark", (-0.159, 0.371, 1.651), 0.108, 0.079, -0.143)
    finish(head, 0.01)
    # Shoulder pivots correspond to the exported sockets. No animation data
    # is baked into the combined bundle, so the engine can share one timeline.
    for name, shoulder, elbow, grip in [
        ("WeldHand", (0.297, 0.006, 0.771), (0.611, -0.013, 0.507), (0.827, 0.425, 0.687)),
        ("StrikerHand", (0.313, -0.033, 1.014), (0.636, 0.049, 1.182), (0.716, 0.429, 1.193)),
        ("WrenchHand", (-0.324, -0.021, 1.013), (-0.697, 0.015, 0.847), (-0.779, 0.366, 1.096)),
        ("GuardHand", (-0.303, 0.061, 0.746), (-0.476, 0.194, 0.606), (-0.25, 0.545, 0.726)),
    ]:
        arm = part(name, shoulder, body)
        tube("Ink", [shoulder, elbow, grip], [0.102, 0.079, 0.067])
        start, end = Vector(shoulder), Vector(elbow)
        tube("Denim", [start, start.lerp(end, 0.629)], [0.143, 0.117])
        pipe("Wire", start.lerp(end, 0.53), start.lerp(end, 0.701), 0.124)
        oval("Chrome", elbow, (0.091, 0.081, 0.091), n=8, power=0.73)
        fore = Vector(grip)
        tube("Patina", [end.lerp(fore, 0.238), end.lerp(fore, 0.678)], [0.077, 0.101])
        pipe("Gold", end.lerp(fore, 0.674), end.lerp(fore, 0.756), 0.107)
        oval("Ink", grip, (0.099, 0.123, 0.116), n=10, power=0.58)
        for j in range(3):
            block("Brass", (grip[0] + (j - 1) * 0.056, grip[1] + 0.103, grip[2]), (0.051, 0.056, 0.104))
        if name == "WeldHand":
            lighter()
            for finger in range(3):
                y = 0.75
                z = 0.563 + finger * 0.056
                tube(
                    "Ink", [(1.008, 0.481, z), (1.087, 0.592, z), (1.037, y, z), (0.969, y, z)], 0.036, 6
                )
                block("Brass", (1.029, y + 0.026, z), (0.105, 0.036, 0.038))
        if name == "WrenchHand":
            tube("Chrome", [(-0.732, 0.379, 0.813), (-0.865, 0.365, 1.395)], 0.043, 6)
            tube("Gold", [(-0.803, 0.419, 1.172), (-0.878, 0.408, 1.409)], 0.026, 6)
            tube(
                "Gold",
                [
                    (-1.042, 0.379, 1.607),
                    (-1.053, 0.379, 1.464),
                    (-0.968, 0.379, 1.368),
                    (-0.778, 0.379, 1.399),
                    (-0.727, 0.379, 1.542),
                ],
                [0.008, 0.057, 0.071, 0.075, 0.009],
                8,
            )
            bolt((-0.896, 0.426, 1.368), 0.042, Y)
        if name == "GuardHand":
            tube("Gold", [(-0.249, 0.552, 0.682), (-0.359, 0.742, 0.863)], 0.029)
            plate(
                "Ink", 0.774, [(-0.605, 1.173), (-0.145, 1.103), (-0.166, 0.828), (-0.482, 0.781)], 0.066
            )
            plate("Patina", 0.789, [(-0.534, 1.115), (-0.19, 1.061), (-0.209, 0.899), (-0.487, 0.868)])
            plate("Night", 0.798, [(-0.517, 1.093), (-0.214, 1.043), (-0.229, 0.923), (-0.471, 0.887)])
            block("Lamp", (-0.391, 0.813, 0.993), (0.053, 0.022, 0.155), (0, 0.311, 0))
        finish(arm, 0.009)
    return body


def lighter():
    c = (0.865, 0.586, 0.783)
    # A used rectangular lighter washed in citrus lacquer, fitted with an
    # improvised angled welding nozzle. The brass end matches TorchTip in TS.
    oval("Ember", c, (0.193, 0.124, 0.399), n=14, power=0.333)
    block("Wire", (0.852, 0.708, 0.781), (0.277, 0.037, 0.573))
    plate("Band", 0.737, [(0.704, 0.51), (0.984, 0.579), (0.996, 0.849), (0.724, 0.801)], 0.032)
    zigzag("Ember", (0.854, 0.753, 0.692), 0.201, 0.189, -0.286)
    block("Ink", (0.864, 0.589, 1.088), (0.384, 0.243, 0.087))
    block("Chrome", (0.942, 0.586, 1.156), (0.231, 0.243, 0.149))
    for i in range(4):
        block("Ink", (0.862 + 0.047 * i, 0.724, 1.168), (0.023, 0.021, 0.064))
    disk("Ink", (0.763, 0.596, 1.171), 0.084, 0.178, Y, 12)
    disk("Gold", (0.763, 0.596, 1.171), 0.072, 0.191, Y, 12)
    bolt((0.763, 0.704, 1.171), 0.039, Y)
    block("Ink", (0.858, 0.59, 0.409), (0.327, 0.193, 0.052))
    tube("Brass", [(0.943, 0.578, 1.223), (0.95, 0.774, 1.297), (0.9, 0.9, 1.22)], [0.049, 0.052, 0.042])
    ring("Lamp", (0.899, 0.894, 1.226), 0.043, 0.013, (1.066, 0, 0), 12)
