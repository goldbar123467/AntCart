"""Build AntCart's modular roster in a dedicated Blender 5.3 process.

Run in order, inspecting the preview sheets before exporting:

    blender --factory-startup -b -P scripts/foundry.py -- build/karts --blend build/Foundry.blend
    blender --factory-startup -b -P scripts/foundry.py -- build/karts --export
    npx gltf-transform meshopt build/karts/foundry.glb public/assets/karts/foundry.glb --level high

+Y forward, Z up. Vehicle roots sit at the contact plane. Keep the seat and
steering pivots common across all chassis. Each driver's neck, waist, antenna
and scarf hinges are independent of the car. No rig constraints are required.
"""

import sys
from math import cos, pi, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import foundry_salvage as salvage
import kit as k
from foundry_armory import armory
from foundry_mechanic import make_mechanic
from foundry_parts import SIDES, X, Y, block, finish, paints, plate
from kit import angular, blade, loft, oval, part, ring, tube

CARS = ("Roadster", "Coupe", "Trike", "Rail", "Muscle")
DRIVERS = ("Torso", "Bruiser", "Phantom", "Rebel")
scene = k.scene


def character(index):
    """Three separate tailoring blocks, face silhouettes, visors and gestures."""
    name = DRIVERS[index]
    tank = index == 1
    aero = index == 2
    punk = index == 3
    fabric = ("", "Ember", "Night", "Carbon")[index]
    face = ("", "Shell", "Ghost", "Flame")[index]
    trim = ("", "Solar", "Lamp", "Gold")[index]
    z = (0, 1.304, 1.225, 1.291)[index]
    y = (0, -0.046, 0.075, -0.048)[index]
    width = (0, 0.353, 0.236, 0.282)[index]
    height = (0, 0.27, 0.213, 0.238)[index]
    torso = part(name, (0, -0.208, 0.52))
    # A taper to a tight belt, prominent shoulder volume and cut-off hems.
    w = (0, 0.333, 0.197, 0.237)[index]
    lean = 0.30 if aero else 0.16 if tank else -0.045
    pivot = (0, -0.17, 0.813)
    loft(
        fabric,
        pivot,
        [
            (-0.268, 0.149, 0.117),
            (-0.17, 0.193, 0.157),
            (-0.148, w * 0.82, 0.167),
            (0.065, w, 0.192),
            (0.15, w * 0.87, 0.156),
            (0.204, 0.125, 0.108),
        ],
        (-lean, 0, 0.09 if punk else 0),
        12,
        0.64,
    )
    loft("Ink", (0, -0.189, 0.675), [(-0.034, 0.181, 0.162), (0.022, 0.201, 0.17)], n=12, power=0.65)
    block("Gold", (0.008, -0.004, 0.664), (0.087, 0.032, 0.054))
    if punk:
        for i in range(7):
            block(
                "Tapes", (0, 0.01, 0.733 + 0.039 * i), (0.204, 0.034, 0.029), (-0.1, 0.23 * (-1) ** i, 0)
            )
    else:
        tube("Ink", [(-0.08, 0.007, 0.685), (0.055, 0.045, 0.896), (0.091, 0.044, 0.984)], 0.019)
        tube("Gold", [(-0.08, 0.022, 0.69), (0.055, 0.063, 0.902), (0.091, 0.06, 0.988)], 0.006)
    for s in SIDES:
        shoulder = (s * w * 0.945, -0.139, 0.919 if not aero else 0.895)
        elbow = (s * (w + 0.069), -0.009, 0.702 if not punk or s == 1 else 0.631)
        grip = (s * 0.19, 0.193, 0.743) if not punk or s == 1 else (-0.359, 0.038, 0.632)
        sleeve = 0.143 if tank else 0.084 if aero else 0.064
        upper = face if punk else fabric
        tube(upper, [shoulder, elbow], [sleeve * 0.92, sleeve * 0.72])
        oval(upper, shoulder, (sleeve * 1.12, sleeve, sleeve * 1.07), n=10, power=0.69)
        oval(upper, elbow, (sleeve * 0.8, sleeve * 0.84, sleeve * 0.85), n=10, power=0.72)
        tube("Tapes" if punk else fabric, [elbow, grip], [sleeve * 0.77, 0.062])
        for i in range(2 if not punk else 5):
            mid = 0.13 + 0.152 * i
            tube(
                "Ink" if punk else trim,
                [Vector(elbow).lerp(Vector(grip), f) for f in (mid, mid + 0.058)],
                sleeve * 0.8 * (1 - mid) + 0.067 * mid,
            )
        hand = 0.092 if tank else 0.064
        oval("Ink", grip, (hand, hand * 0.91, hand * 1.1), n=10, power=0.54)
        if tank:
            for n in range(3):
                block(
                    "Gold",
                    (grip[0] + s * (n - 1) * 0.044, grip[1] + 0.078, grip[2] + 0.02),
                    (0.039, 0.045, 0.069),
                )
            block("Ink", (s * 0.408, -0.124, 0.945), (0.077, 0.215, 0.156), (0, 0.23 * s, 0))
            for i in range(3):
                block(
                    "Solar",
                    (s * 0.455, -0.179 + 0.049 * i, 0.946),
                    (0.015, 0.024, 0.105),
                    (0.34, 0.22 * s, 0),
                )
        else:
            block(trim, (grip[0], grip[1] + 0.049, grip[2]), (0.088, 0.036, 0.034))
        # Independent lapels, flared high collar on the scout, back graphics.
        plate(
            "Ink" if not aero else "Chrome",
            0.042,
            [(s * 0.055, 0.74), (s * (w - 0.035), 0.955), (s * 0.132, 1.07), (s * 0.063, 0.951)],
            0.059,
        )
        if aero:
            blade(
                "Ghost",
                [
                    (s * 0.062, 0.078, 0.938),
                    (s * 0.201, 0.041, 1.05),
                    (s * 0.222, -0.327, 1.208),
                    (s * 0.143, -0.264, 0.894),
                ],
                (-s * 0.039, 0, 0),
            )
            tube(trim, [(s * 0.199, 0.033, 1.047), (s * 0.222, -0.333, 1.209)], 0.011)
            blade(
                "Lamp",
                [(s * 0.224, -0.106, 0.93), (s * 0.297, -0.374, 0.832), (s * 0.286, -0.133, 0.886)],
            )
        if punk:
            plate(
                "Ember",
                0.063,
                [(s * 0.129, 0.903), (s * 0.2, 0.946), (s * 0.159, 0.873), (s * 0.137, 0.861)],
            )
        plate(
            trim,
            -0.377,
            [
                (s * 0.022, 0.765),
                (s * 0.179, 0.909),
                (s * 0.108, 0.893),
                (s * 0.153, 0.954),
                (s * 0.018, 0.881),
            ],
            -0.014,
        )
    if tank:
        salvage.pauldron()
        loft(
            "Tapes",
            (0, -0.143, 1.005),
            [(-0.058, 0.194, 0.191), (0.027, 0.237, 0.206), (0.085, 0.211, 0.189)],
            n=12,
            power=0.63,
        )
    if punk:
        loft(
            "Lace",
            (0, -0.126, 0.997),
            [(-0.062, 0.193, 0.19), (0.032, 0.207, 0.218), (0.079, 0.19, 0.202)],
            n=12,
            power=0.65,
        )
    finish(torso, 0.011)
    if punk:
        tail = part("RebelTail", (0.139, -0.277, 1.029), torso)
        salvage.shoelace()
        finish(tail, 0.006)
    head = part(name + "Head", (0, y, z - height + 0.033), torso)
    # Planar, forward-raked ant head. Side planes keep the face in shadow.
    front = y + 0.243
    for s in SIDES:
        angular(
            face,
            [
                (z - height, 0, s * width * 0.41, front - 0.046, y - 0.089, -0.019),
                (z - 0.111, 0, s * width * 0.94, front, y - 0.224, -0.086),
                (z + 0.089, 0, s * width, front - 0.012, y - 0.245, -0.083),
                (z + height * 0.82, 0, s * width * 0.741, front - 0.083, y - 0.211, -0.049),
                (z + height, 0, s * width * 0.41, front - 0.139, y - 0.133, -0.026),
            ],
        )
        # Insect temple plates and tracking lights remain visible in chase view.
        if aero:
            tube(
                "Lamp",
                [
                    (s * width * 0.89, y - 0.15, z - 0.048),
                    (s * width * 0.712, y - 0.253, z + 0.01),
                    (0, y - 0.253, z + 0.095),
                ],
                0.015,
            )
        elif punk:
            tube(
                "Ink",
                [
                    (s * width * 0.95, y - 0.088, z + 0.074),
                    (s * width * 0.76, y - 0.241, z + 0.039),
                    (0, y - 0.255, z + 0.009),
                ],
                0.031,
            )
            tube(
                "Heat",
                [
                    (s * width * 0.93, y - 0.094, z + 0.074),
                    (s * width * 0.73, y - 0.259, z + 0.039),
                    (0, y - 0.278, z + 0.009),
                ],
                0.014,
            )
        else:
            tube(
                "Solar",
                [
                    (s * 0.039, y - 0.257, z - 0.033),
                    (s * 0.039, y - 0.256, z + 0.086),
                    (s * 0.039, y - 0.192, z + 0.222),
                    (s * 0.039, y - 0.108, z + 0.268),
                ],
                0.014,
            )
            plate(
                "Ink",
                y - 0.259,
                [
                    (s * 0.108, z - 0.016),
                    (s * 0.243, z + 0.02),
                    (s * 0.243, z - 0.052),
                    (s * 0.102, z - 0.109),
                ],
                -0.034,
            )
        if aero:
            blade(
                "Night",
                [
                    (s * 0.161, y - 0.079, z + 0.18),
                    (s * 0.248, y - 0.001, z + 0.114),
                    (s * 0.312, y - 0.51, z + 0.198),
                    (s * 0.206, y - 0.241, z + 0.068),
                ],
                (-s * 0.027, 0, 0),
            )
            tube(
                "Lamp",
                [(s * 0.248, y - 0.005, z + 0.118), (s * 0.312, y - 0.51, z + 0.198)],
                [0.012, 0.004],
            )

        # Visor wraps around the cheek so the eyes read in side view too.
        def mark(material, poly, offset, s=s):
            blade(
                material,
                [(s * width * u, front + 0.021 - 0.082 * u + offset, z + v) for u, v in poly],
                (0, -0.016, 0),
            )

        mark("Ink", [(0, 0.062), (0.925, 0.116), (0.911, -0.066), (0.304, -0.109), (0, -0.063)], 0.005)
        if aero:
            mark(
                "Lamp", [(0, -0.006), (0.959, 0.067), (0.863, 0.022), (0.237, -0.035), (0, -0.03)], 0.026
            )
        else:
            mark(
                "Iris.Soldier" if tank else "Iris.Fire",
                [(0.101, -0.014), (0.85, 0.079), (0.636, -0.049), (0.337, -0.068)],
                0.028,
            )
            mark("Ink", [(0.307, -0.007), (0.421, 0.017), (0.38, -0.051), (0.29, -0.05)], 0.039)
            mark("Ivory", [(0.259, -0.003), (0.326, 0.009), (0.298, -0.016)], 0.05)
            mark("Ink", [(0.022, 0.046), (0.826, 0.138), (0.941, 0.105), (0.126, -0.018)], 0.042)
        fang = 0.091 if tank else 0.049 if punk else 0.035
        jaw = [
            (s * width * 0.718, front - 0.052, z - 0.118),
            (s * width * 0.64, front + 0.027, z - 0.203),
            (s * width * 0.371, front + 0.091, z - 0.198),
            (s * width * 0.153, front + 0.101, z - 0.122),
        ]
        tube("Ink", jaw, [fang, fang, fang * 0.64, 0.003], 7)
        tube(
            "Gold" if tank else face,
            [Vector(q) + Vector((0, 0.6 * fang, 0.5 * fang)) for q in jaw],
            [fang * 0.41, fang * 0.57, fang * 0.39, 0.001],
            6,
        )
    if tank:
        for x, h in [(-0.211, 0.135), (-0.134, 0.022), (-0.071, -0.076)]:
            block(
                "Ivory",
                (x, front + 0.083 - 0.42 * abs(x), z + h),
                (0.044, 0.015, 0.114),
                (0, -0.64, -0.28),
            )
        block("Solar", (0.209, front - 0.05, z + 0.149), (0.099, 0.031, 0.036), (0, -0.29, -0.44))
    elif punk:
        tube(
            "Ivory",
            [
                (-0.085, front + 0.031, z - 0.116),
                (0.003, front + 0.031, z - 0.141),
                (0.079, front + 0.022, z - 0.125),
            ],
            [0.015, 0.01, 0.003],
            5,
        )
        for s in SIDES:
            c = (s * 0.112, front - 0.042, z + 0.169 + s * 0.032)
            oval("Ink", c, (0.112, 0.055, 0.083), (0, -0.29, 0.15 * s), n=12, power=0.68)
            oval(
                "Heat",
                (c[0], c[1] + 0.036, c[2]),
                (0.096, 0.034, 0.063),
                (0, -0.29, 0.15 * s),
                n=12,
                power=0.73,
            )
            block(
                "Lamp",
                (c[0] + 0.012, c[1] + 0.068, c[2] + 0.006),
                (0.019, 0.011, 0.068),
                (0, 0.315, 0.12 * s),
            )
        block("Gold", (0, front - 0.018, z + 0.173), (0.063, 0.031, 0.028), (0, -0.28, 0))
    if punk:
        salvage.zipper()
    if aero:
        salvage.safety_pin()
    if tank:
        for i in range(2):
            x = 0.163 + i * 0.043
            tube(
                "Gold",
                [
                    (x, 0.293 - i * 0.027, 1.166),
                    (x, 0.337 - i * 0.028, 1.106),
                    (x, 0.303 - i * 0.032, 1.06),
                ],
                0.012,
                6,
            )
    finish(head, 0.007)
    for s in SIDES:
        start = (s * 0.114, y - 0.013, z + height * 0.88)
        feeler = part(name + ("L" if s < 0 else "R"), start, head)
        if tank:
            path = [
                start,
                (s * 0.205, y - 0.081, 1.748),
                (s * 0.348, y - 0.292, 1.87),
                (s * 0.41, y - 0.437, 1.904),
            ]
            tube("Ink", path, [0.048, 0.044, 0.059, 0.004])
            for q in path[1:3]:
                tube("Solar", [q, Vector(q) + Vector((s * 0.055, -0.056, 0.112))], [0.042, 0.001], 6)
            tube("Tip", [Vector(path[-2]).lerp(Vector(path[-1]), 0.31), path[-1]], [0.05, 0.003])
        elif aero:
            path = [
                start,
                (s * 0.202, y - 0.196, 1.615),
                (s * 0.305, y - 0.484, 1.699),
                (s * 0.234, y - 0.763, 1.637),
                (s * 0.403, y - 1.214, 1.682),
            ]
            tube("Ink", path, [0.029, 0.035, 0.035, 0.021, 0.002])
            salvage.barcode(path, s)
            for i in range(1, 4):
                p, q = map(Vector, path[i : i + 2])
                edge = Vector((s * 0.031, 0, 0.029))
                blade(
                    "Lamp" if i != 3 else "Tip",
                    [p, q, q + edge * (0.11 if i == 3 else 1), p + edge],
                    (0.006, -0.014, 0.006),
                )
        else:
            path = [
                start,
                (s * 0.159, y - 0.067, 1.716),
                (s * 0.267, y - 0.207, 1.835),
                (s * 0.257, y - 0.296, 1.967 if s > 0 else 1.903),
            ]
            tube("Ink", path, [0.034, 0.025, 0.041, 0.012])
            tube("Tip", path[-2:], [0.036, 0.004])
            ring("Solar", path[1], 0.049, 0.012, Y, 12)
            if s < 0:
                ring("Gold", path[2], 0.057, 0.012, Y, 12)
        finish(feeler, 0.006)
    return torso


def wheels(index, frame):
    """Front steering pairs. The trike has a single, symmetric, wide rear hub."""
    for front in (True, False):
        for s in SIDES if front or index != 2 else (0,):
            if front:
                radius = (0, 0.281, 0.302, 0.327, 0.303)[index]
                off = (0, 0.706, 0.651, 0.697, 0.686)[index]
                width = 0.146 if index != 3 else 0.164
                axle = 0.683
            else:
                radius = (0, 0.352, 0.456, 0.371, 0.365)[index]
                off = (0, 0.646, 0, 0.668, 0.649)[index]
                width = (0, 0.209, 0.274, 0.187, 0.2)[index]
                axle = -0.821 if index == 2 else -0.75
            cleat = index == 3
            name = (
                CARS[index] + ("Front" if front else "Rear") + ("L" if s > 0 else "R" if s < 0 else "")
            )
            h = (
                radius
                + (0.014 if front else 0.023)
                + (0.012 if front and cleat else 0.011 if cleat else 0)
            )
            if not s:
                h = radius + 0.016
            c = (s * off, axle, h)
            tire = part(name, c, frame)
            loft(
                "Rubber",
                c,
                [
                    (i * width, r * radius, r * radius)
                    for i, r in [
                        (-1, 0.59),
                        (-1, 0.865),
                        (-0.87, 0.966),
                        (-0.74, 1),
                        (0.74, 1),
                        (0.87, 0.966),
                        (1, 0.865),
                        (1, 0.59),
                    ]
                ],
                X,
                28,
            )
            loft(
                "Ink",
                c,
                [
                    (-width * 0.944, radius * 0.647, radius * 0.647),
                    (width * 0.944, radius * 0.647, radius * 0.647),
                ],
                X,
                18,
            )
            if not s:
                salvage.flint_wheel(c, radius)
            if cleat:
                for j in range(16):
                    a = j * tau / 16
                    block(
                        "Tread",
                        (c[0], axle - radius * sin(a), h + radius * cos(a)),
                        (1.63 * width, 0.087, 0.035),
                        (a, 0, (-1) ** j * 0.171),
                    )
            for side in (s,) if s else SIDES:
                x = c[0] + side * (width + 0.005)
                ring("Rim", (x, axle, h), 0.651 * radius, 0.018, X, 18)
                dish = 0.057 if index == 1 else 0.019
                loft(
                    "Chrome",
                    (x, axle, h),
                    [
                        (0, 0.595 * radius, 0.595 * radius),
                        (-side * dish, 0.522 * radius, 0.522 * radius),
                    ],
                    X,
                    18,
                )
                disc = (x - side * dish, axle, h)
                oval("Ink", disc, (0.024, 0.564 * radius, 0.564 * radius), n=12, power=0.6)
                if index == 1:
                    salvage.cassette_reel(side, x, axle, h, radius)
                    continue
                for j in range(5):
                    angle = j * tau / 5
                    block(
                        "Gold",
                        (
                            disc[0] + 0.024 * side,
                            axle - radius * 0.284 * sin(angle),
                            h + radius * 0.284 * cos(angle),
                        ),
                        (0.019, 0.046, 0.575 * radius),
                        (angle + 0.202, 0, 0),
                    )
                oval("Rim", (x + 0.007 * side, axle, h), (0.039, 0.052, 0.052), n=8)
            finish(tire, 0.009)


def vehicle(i):
    frame = part(CARS[i])
    # Separate steering is transferred from the original rig in the engine.
    block("Ink", (0, -0.016, 0.224), (0.681, 1.679, 0.197))
    block("Jacket", (0, -0.47, 0.531), (0.503, 0.136, 0.621), (0.18, 0, 0))
    tube("Chrome", [(0, 0.596, 0.343), (0, 0.191, 0.721)], 0.042)
    for s in SIDES:
        x = s * 0.687
        for y in [-0.75, 0.68]:
            tube(
                "Chrome", [(s * 0.181, y, 0.253), (x if i != 2 or y > 0 else 0.167 * s, y, 0.343)], 0.048
            )
        if i == 1:
            # Drift coupe. Cut arches, reverse wedge and twin upswept takeyari pipes.
            angular(
                "Sakura",
                [
                    (0.158, 0, 0.849 * s, 1.261, -1.141, -0.092),
                    (0.309, 0, 0.813 * s, 1.232, -1.155, -0.086),
                    (0.423, 0, 0.725 * s, 1.07, -1.112, -0.079),
                ],
            )
            angular(
                "Carbon",
                [(0.394, 0, 0.503 * s, 1.09, 0.239, -0.07), (0.598, 0, 0.34 * s, 0.496, 0.235, -0.077)],
            )
            angular(
                "Ink",
                [
                    (0.344, 0.319 * s, 0.821 * s, 0.322, -0.365, -0.059),
                    (0.541, 0.321 * s, 0.663 * s, 0.38, -0.431, -0.056),
                ],
            )
            angular(
                "Sakura",
                [
                    (0.402, 0, 0.679 * s, -0.419, -1.16, -0.012),
                    (0.668, 0, 0.655 * s, -0.531, -1.112, -0.016),
                ],
            )
            block("Ink", (s * 0.392, 1.227, 0.271), (0.706, 0.078, 0.102), (0, 0, -0.09 * s))
            block("Lamp", (s * 0.542, 1.261, 0.291), (0.372, 0.021, 0.039), (0, 0.078 * s, -0.09 * s))
            block("Stop", (s * 0.426, -1.156, 0.364), (0.572, 0.054, 0.077))
            blade(
                "Candy",
                [
                    (s * 0.045, 1.095, 0.418),
                    (s * 0.161, 1.064, 0.428),
                    (s * 0.293, 0.485, 0.616),
                    (s * 0.206, 0.487, 0.619),
                ],
                (0, 0, -0.013),
            )
            block("Candy", (s * 0.433, 1.251, 0.141), (0.865, 0.113, 0.036), (0, 0, -0.084 * s))
            for a in range(3):
                block(
                    "Gold", (s * 0.802, 0.172 - 0.148 * a, 0.354), (0.031, 0.056, 0.203), (-0.457, 0, 0)
                )
            path = [(s * 0.436, -0.826, 0.233), (s * 0.54, -1.186, 0.334), (s * 0.706, -1.236, 1.363)]
            tube("Chrome", path, [0.072, 0.077, 0.058], 10)
            tube("Heat", [Vector(path[1]).lerp(Vector(path[2]), 0.75), path[2]], [0.069, 0.071], 10)
            ring("Gold", path[2], 0.067, 0.009, (0.056, 0.151 * s, 0), 12)
            tube("Ink", [Vector(path[2]) - Vector((0, 0, 0.045)), path[2]], [0.003, 0.055], 10)
            blade(
                "Ink",
                [
                    (s * 0.336, -0.761, 0.613),
                    (s * 0.336, -1.031, 1.019),
                    (s * 0.336, -0.853, 1.076),
                    (s * 0.336, -0.668, 0.576),
                ],
                (-s * 0.056, 0, 0),
            )
            blade(
                "Sakura",
                [
                    (s * 0.887, -1.193, 0.891),
                    (s * 0.887, -1.165, 1.182),
                    (s * 0.887, -0.756, 1.096),
                    (s * 0.887, -0.923, 0.936),
                ],
                (-s * 0.027, 0, 0),
            )
        elif i == 2:
            # Split crimson bike cowl, paired illuminated coilovers, single rear tire.
            angular(
                "Scarlet",
                [
                    (0.16, 0, s * 0.347, 1.099, -0.465, -0.147),
                    (0.366, 0, s * 0.476, 1.30, -0.43, -0.275),
                    (0.54, 0, s * 0.361, 0.935, -0.378, -0.222),
                ],
            )
            angular(
                "Scarlet",
                [
                    (0.492, 0, s * 0.304, 1.103, 0.258, -0.238),
                    (0.688, 0, s * 0.274, 0.663, 0.287, -0.213),
                    (0.811, 0, s * 0.101, 0.406, 0.275, -0.086),
                ],
            )
            blade(
                "Ink",
                [
                    (s * 0.037, 1.296, 0.383),
                    (s * 0.463, 0.949, 0.382),
                    (s * 0.312, 0.734, 0.58),
                    (s * 0.052, 1.123, 0.532),
                ],
            )
            tube(
                "Lamp",
                [(s * 0.039, 1.313, 0.38), (s * 0.322, 1.12, 0.422), (s * 0.439, 0.937, 0.408)],
                [0.015, 0.029, 0.003],
            )
            blade(
                "Scarlet",
                [
                    (s * 0.311, 0.063, 0.198),
                    (s * 0.569, -0.186, 0.321),
                    (s * 0.423, -1.105, 0.813),
                    (s * 0.324, -0.448, 0.644),
                ],
                (-0.043 * s, 0, 0),
            )
            tube("Ink", [(s * 0.366, 0.142, 0.295), (s * 0.35, -0.816, 0.468)], 0.064)
            spring = Vector((s * 0.42, -0.219, 0.316))
            end = Vector((s * 0.42, -0.711, 0.774))
            tube("Chrome", [spring, end], 0.047)
            axis = (end - spring).normalized()
            step = axis.cross(Vector((1, 0, 0)))
            tube(
                "Lamp",
                [
                    spring.lerp(end, t / 56)
                    + 0.072 * (step * sin(t * tau / 8) + Vector((cos(t * tau / 8), 0, 0)))
                    for t in range(57)
                ],
                0.015,
                5,
            )
            tube(
                "Scarlet",
                [(s * 0.172, -0.439, 0.752), (s * 0.352, -0.682, 0.912), (s * 0.368, -1.065, 0.976)],
                [0.11, 0.074, 0.013],
            )
            tube("Stop", [(s * 0.347, -0.726, 0.921), (s * 0.368, -1.065, 0.976)], 0.027)
            block("Candy", (s * 0.425, -0.182, 0.484), (0.043, 0.251, 0.051), (-0.367, 0, 0))
        elif i == 3:
            # Welded rail, triangulated open cage and high-contrast exhaust headers.
            tube(
                "Solar",
                [
                    (s * 0.54, 1.055, 0.289),
                    (s * 0.491, 0.102, 0.198),
                    (s * 0.461, -0.955, 0.254),
                    (s * 0.272, -1.159, 0.335),
                ],
                0.048,
            )
            tube(
                "Solar",
                [
                    (s * 0.427, 0.774, 0.298),
                    (s * 0.312, 0.258, 0.577),
                    (s * 0.441, -0.544, 0.615),
                    (s * 0.453, -0.934, 0.278),
                ],
                0.043,
            )
            tube(
                "Chrome",
                [
                    (s * 0.478, 0.267, 0.185),
                    (s * 0.424, -0.522, 0.614),
                    (s * 0.453, -0.48, 0.302),
                    (s * 0.314, 0.255, 0.594),
                ],
                0.027,
            )
            tube(
                "Solar",
                [
                    (s * 0.414, -0.443, 0.309),
                    (s * 0.439, -0.517, 1.009),
                    (s * 0.326, -0.571, 1.172),
                    (0, -0.571, 1.172),
                ],
                0.039,
            )
            tube("Chrome", [(s * 0.399, -0.921, 0.293), (s * 0.434, -0.576, 0.991)], 0.032)
            angular(
                "Carbon",
                [
                    (0.271, 0, 0.36 * s, 1.214, 0.297, -0.143),
                    (0.407, 0, 0.335 * s, 0.93, 0.293, -0.091),
                    (0.562, 0, 0.241 * s, 0.513, 0.285, -0.053),
                ],
            )
            block("Solar", (s * 0.255, 0.883, 0.431), (0.095, 0.741, 0.031), (0.417, 0, 0.062 * s))
            for j in range(3):
                y = -0.706 - 0.153 * j
                block("Chrome", (s * 0.175, y, 0.678), (0.204, 0.133, 0.294), (0, 0.566 * s, 0))
                block("Ink", (s * 0.253, y, 0.814), (0.213, 0.14, 0.065), (0, 0.566 * s, 0))
                tube("Gold", [(s * 0.21, y, 0.84), (s * 0.298, y, 0.948)], [0.042, 0.061], 10)
                tube("Ink", [(s * 0.251, y, 0.903), (s * 0.299, y, 0.949)], [0.019, 0.046], 10)
                tube(
                    "Heat",
                    [
                        (s * 0.271, y, 0.632),
                        (s * 0.361, y, 0.537),
                        (s * 0.361, -1.207, 0.523 + 0.033 * j),
                    ],
                    0.033,
                )
            for j in range(2):
                oval(
                    "Ink",
                    (s * (0.274 + 0.155 * j), 1.125, 0.361),
                    (0.081, 0.069, 0.082),
                    n=10,
                    power=0.654,
                )
                oval(
                    "Lamp",
                    (s * (0.274 + 0.155 * j), 1.165, 0.374),
                    (0.068, 0.031, 0.061),
                    n=10,
                    power=0.754,
                )
            block("Stop", (s * 0.201, -1.183, 0.328), (0.136, 0.081, 0.069))
        else:
            # Muscle. Braced bulldozer wedge with chamfered fenders and side pipes.
            angular(
                "Carbon",
                [
                    (0.121, 0, s * 0.62, 1.224, -1.166, -0.084),
                    (0.424, 0, s * 0.644, 1.144, -1.18, -0.05),
                    (0.536, 0, s * 0.501, 1.026, -1.141, -0.088),
                ],
            )
            angular(
                "Heat",
                [
                    (0.521, 0, s * 0.476, 1.042, 0.313, -0.043),
                    (0.674, 0, s * 0.394, 0.877, 0.248, -0.061),
                ],
            )
            angular(
                "Heat",
                [
                    (0.516, 0, s * 0.584, -0.426, -1.119, -0.018),
                    (0.723, 0, s * 0.541, -0.513, -1.077, -0.01),
                ],
            )
            for y in [0.702, -0.756]:
                angular(
                    "Ink",
                    [
                        (0.543, 0.39 * s, 0.824 * s, y + 0.379, y - 0.394, -0.024),
                        (0.687, 0.374 * s, 0.863 * s, y + 0.282, y - 0.29, -0.021),
                        (0.76, 0.371 * s, 0.786 * s, y + 0.201, y - 0.244, -0.018),
                    ],
                )
                block("Candy", (s * 0.691, y, 0.767), (0.075, 0.459, 0.026))
            angular(
                "Tread",
                [
                    (0.106, 0, 0.892 * s, 1.338, 1.02, -0.117),
                    (0.414, 0, 0.887 * s, 1.251, 1.006, -0.094),
                ],
            )
            blade(
                "Gold",
                [
                    (s * 0.033, 1.359, 0.128),
                    (s * 0.223, 1.311, 0.137),
                    (s * 0.141, 1.239, 0.424),
                    (s * 0.019, 1.282, 0.424),
                ],
            )
            for j in range(4):
                block(
                    "Candy",
                    (s * (0.365 + 0.119 * j), 1.245 - 0.015 * j, 0.243),
                    (0.066, 0.039, 0.216),
                    (0.262, s * 0.448, -s * 0.109),
                )
            block("Lamp", (s * 0.541, 1.105, 0.512), (0.406, 0.098, 0.054))
            block("Stop", (s * 0.381, -1.165, 0.569), (0.379, 0.067, 0.061))
            for j in range(2):
                path = [
                    (s * 0.46, 0.366, 0.286 + 0.115 * j),
                    (s * 0.761, 0.203, 0.31 + 0.115 * j),
                    (s * 0.855, -0.291, 0.329 + 0.115 * j),
                ]
                tube("Chrome", path, 0.061, 12)
                tube("Heat", [Vector(path[1]).lerp(Vector(path[2]), 0.705), path[2]], 0.069, 12)
                ring("Gold", path[2], 0.065, 0.008, (pi / 2, 0, 0.16 * s), 12)
    if i in (1, 4):
        end = -1.195 if i == 4 else -1.166
        block("Ink", (0, end, 0.285), (0.601, 0.046, 0.217))
        for j in range(-3, 4):
            block("Chrome", (j * 0.11, end - 0.025, 0.173), (0.021, 0.112, 0.128), (0.377, 0, 0))
        for side in SIDES:
            for j in range(3):
                block(
                    "Ivory" if i == 1 else "Gold",
                    (side * (0.385 + j * 0.079), end - 0.032, 0.395 if i == 1 else 0.552),
                    (0.039, 0.043, 0.089),
                    (0, side * 0.377, 0),
                )
            ring("Gold", (side * 0.467, end - 0.039, 0.233), 0.075, 0.019, Y, 12)
            oval("Ink", (side * 0.467, end - 0.022, 0.233), (0.068, 0.012, 0.069), n=10)
    if i == 1:
        block("Ink", (0, -0.997, 1.064), (1.761, 0.327, 0.086), (-0.159, 0, 0))
        block("Candy", (0, -1.15, 1.071), (1.763, 0.042, 0.046))
        plate(
            "Badge", -1.187, [(-0.197, 1.031), (0.197, 1.031), (0.197, 1.158), (-0.197, 1.158)], -0.039
        )
    elif i == 2:
        block("Ink", (0, 0.597, 0.724), (0.247, 0.389, 0.068), (-0.496, 0, 0))
        block("Lamp", (0, 0.719, 0.698), (0.044, 0.196, 0.028), (-0.496, 0, 0))
    elif i == 3:
        tube(
            "Solar",
            [
                (-0.511, 1.054, 0.314),
                (-0.357, 1.251, 0.269),
                (0.357, 1.251, 0.269),
                (0.511, 1.054, 0.314),
            ],
            0.053,
        )
        block("Ink", (0, -0.861, 0.561), (0.311, 0.621, 0.371))
    else:
        block("Ink", (0, 0.718, 0.733), (0.449, 0.442, 0.13))
        block("Stop", (0, 0.948, 0.736), (0.365, 0.033, 0.061))
        for j in range(4):
            block("Chrome", (0, 1.146, 0.417 + 0.034 * j), (0.673, 0.042, 0.016))
    (salvage.cassette, salvage.match_fork, salvage.brass_bank, salvage.jaws)[i - 1]()
    finish(frame, 0.013)
    wheels(i, frame)
    return frame


def modules(path):
    k.driver(path)
    k.center_and_fit()
    paints()
    salvage.vex()
    make_mechanic()
    torso = bpy.data.objects["Torso"]
    torso.parent = None
    drivers = [torso] + [character(i) for i in range(1, 4)]
    cars = [bpy.data.objects["Roadster"]] + [vehicle(i) for i in range(1, 5)]
    items = armory()
    for ob in k.kit:
        if ob.parent:
            ob["socket"] = [ob.location.x, ob.location.z, -ob.location.y]
    bpy.context.view_layer.update()
    return drivers, cars, items


def preview(path, drivers, cars, items, blend):
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.eevee.taa_render_samples = 8
    scene.view_settings.view_transform = "Standard"
    scene.world.color = (0.225, 0.315, 0.509)
    if scene.world.node_tree:
        scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.225, 0.315, 0.509, 1)
    bpy.ops.object.light_add(type="SUN", location=(2, 3, 5))
    sun = bpy.context.object
    sun.rotation_euler = Vector((-2, -3, -4)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 3.6
    sun.data.use_shadow = False
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    scene.camera = cam
    cam.data.type = "ORTHO"
    k.cel_preview()
    # Emit the hologram in front of the transparent body, so the driver remains
    # visible in the editable scene as well as in the runtime shader.
    mat = k.materials["Glass"]
    nodes = mat.node_tree.nodes
    out = next(n for n in nodes if n.type == "OUTPUT_MATERIAL")
    mix = nodes.new("ShaderNodeMixShader")
    mix.inputs[0].default_value = 0.18
    transparent = nodes.new("ShaderNodeBsdfTransparent")
    mat.node_tree.links.new(transparent.outputs[0], mix.inputs[1])
    mat.node_tree.links.new(out.inputs[0].links[0].from_socket, mix.inputs[2])
    mat.node_tree.links.new(mix.outputs[0], out.inputs[0])
    mat.surface_render_method = "BLENDED"

    def render(tag, position, focus, scale, w, h):
        cam.location = position
        cam.rotation_euler = (Vector(focus) - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = scale
        scene.render.resolution_x = w
        scene.render.resolution_y = h
        scene.render.filepath = str(path / (tag + ".png"))
        bpy.ops.render.render(write_still=True)

    shop = bpy.data.objects["Mechanic"]
    shop.location.x = 12.5
    render("welder", (13.449, 4.043, 1.636), (12.5, 0.196, 0.992), 2.627, 1050, 960)
    layout = [0, 3, 2, 1, 1]
    extra = drivers[1].copy()
    scene.collection.objects.link(extra)

    def duplicate(parent, new):
        for c in parent.children:
            d = c.copy()
            scene.collection.objects.link(d)
            d.parent = new
            duplicate(c, d)

    duplicate(drivers[1], extra)
    # Linked preview duplicate for the fifth chassis. Export uses four rigs.
    extra.name = "BruiserPreview"
    for j, car in enumerate(cars):
        actor = drivers[layout[j]] if j != 4 else extra
        actor.parent = car
        car.location.x = (j - 2) * 2.86
        car.rotation_euler.z = -0.517
        if j:
            helm = bpy.data.objects["Steering"].copy()
            scene.collection.objects.link(helm)
            helm.parent = car
    for j, item in enumerate(items):
        item.location = (2.86 * (j - 3), 5.2, 1)
        item.rotation_euler.z = -0.39
    render("armory", (0, 14, 8.5), (0, 5.2, 1), 20.4, 1890, 308)
    for obj in items:
        for child in [obj, *obj.children_recursive]:
            child.hide_render = True
    render("fronts", (0, 12, 3.128), (0, 0, 0.979), 14.74, 2400, 474)
    render("rears", (0, -12, 4.442), (0, 0, 0.934), 14.74, 2400, 500)
    for obj in items:
        for child in [obj, *obj.children_recursive]:
            child.hide_render = False
    shop.location = (8.9, 0, 0)
    if blend:
        k.materials["Glass"].diffuse_color = (0.06, 0.72, 1, 0.19)
        # Each complete sample assembly has one collection and a named root.
        # Background runners leave no non-asset instances in the exported GLB.
        for assembly in cars + items + [shop]:
            collection = bpy.data.collections.new(assembly.name)
            scene.collection.children.link(collection)
            for obj in [assembly, *assembly.children_recursive]:
                scene.collection.objects.unlink(obj)
                collection.objects.link(obj)
        # Render the saved camera as an overview with the gear on a second row.
        render("lineup", (0.79, 16.2, 11.4), (0.79, 2.43, 0.986), 20.59, 2580, 823)
        scene["units"] = "1 unit = 1 metre. Roster faces +Y. Runtime faces -Z."
        scene["rack"] = "Collections contain interchangeable components. BruiserPreview is linked."
        for name in (
            "kit.py",
            "foundry.py",
            "foundry_parts.py",
            "foundry_salvage.py",
            "foundry_armory.py",
            "foundry_mechanic.py",
        ):
            bpy.data.texts.load(str(Path(__file__).parent / name), internal=True)
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type == "VIEW_3D":
                    area.spaces.active.clip_start = 0.014
                    area.spaces.active.region_3d.view_distance = 14.1
                    area.spaces.active.region_3d.view_rotation = cam.rotation_euler.to_quaternion()
                    area.spaces.active.region_3d.view_location = (0, 1.9, 0.9)
                    area.spaces.active.shading.color_type = "MATERIAL"
        bpy.ops.object.select_all(action="DESELECT")
        bpy.ops.file.pack_all()
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True)


def export(path, drivers, cars):
    # Two independent distance meshes instead of twenty duplicated combinations.
    roster = list(k.kit)
    for root in drivers + cars:
        k.kit[:] = [root, *root.children_recursive]
        k.pack_lod()
        lod = k.kit[-1]
        lod.name = root.name + "Far"
        lod.data.name = lod.name
        roster.append(lod)
    k.kit[:] = roster
    bpy.ops.object.select_all(action="DESELECT")
    for ob in k.kit:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(path / "foundry.glb"),
        use_selection=True,
        export_apply=True,
        export_extras=True,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=True,
        export_format="GLB",
    )


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    path = Path(args[0]).resolve()
    path.mkdir(exist_ok=True, parents=True)
    if (
        not bpy.app.background
        or bpy.data.filepath
        or set(scene.objects.keys()) != {"Camera", "Cube", "Light"}
    ):
        raise RuntimeError("Requires a factory-default background session")
    for obj in list(scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    drivers, cars, items = modules(path)
    if "--export" in args:
        export(path, drivers, cars)
    else:
        preview(
            path,
            drivers,
            cars,
            items,
            Path(args[args.index("--blend") + 1]).resolve() if "--blend" in args else None,
        )
