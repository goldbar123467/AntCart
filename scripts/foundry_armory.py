"""Race effects made from stolen household objects."""

from math import cos, pi, sin, tau

from foundry_parts import SIDES, Y, block, disk, finish, pipe, plate
from kit import blade, loft, oval, part, ring, seal, tube
from mathutils import Vector


def capacitor():
    # Snap traces and gold contact pads extend into two broken corners.
    for s in SIDES:
        for i in range(3):
            z = 0.411 - 0.088 * i
            path = [(-0.411, s * 0.425, z), (-0.259, s * 0.431, z), (-0.196, s * 0.429, z - 0.053)]
            tube("Gold", path, 0.014, 5)
            disk("Spark", path[-1], 0.028, 0.023, Y, 8)
        c = (0.323, 0.43 * s, -0.347)
        block("Ink", c, (0.233, 0.064, 0.198))
        for j in range(2):
            block("Candy", (0.249 + j * 0.092, 0.468 * s, -0.345), (0.048, 0.019, 0.149), (0, -0.387, 0))
        tube(
            "Heat",
            [(0.414, 0.296 * s, 0.403), (0.484, 0.116 * s, 0.471), (0.486, 0.093 * s, 0.497)],
            0.029,
            5,
        )
    block("Ink", (-0.39, -0.432, -0.354), (0.2, 0.068, 0.197))
    block("Gold", (-0.39, -0.471, -0.363), (0.133, 0.033, 0.116))


def rocket():
    # Striped handle, broken candle tip, and two irregular ignited wicks.
    pipe("Ivory", (0, 0, 0), (0, -0.336, 0), 0.112, 10)
    for i in range(3):
        y = -i * 0.096 - 0.052
        pipe("Lace", (0, y, 0.001), (0, y - 0.044, 0.001), 0.117, 10)
    for s in SIDES:
        tube(
            "Wire",
            [(0.036 * s, -0.226, 0.031), (0.106 * s, -0.347, 0.04), (0.111 * s, -0.408, 0.029)],
            0.024,
            5,
        )
        tube(
            "Spark",
            [(0.085 * s, -0.363, 0.039), (0.139 * s, -0.453, 0.08), (0.184 * s, -0.695, 0.027)],
            [0.031, 0.054, 0.003],
            6,
        )


def battery():
    disk("Ink", (0, 0, 0), 0.28, 0.286, Y, 18)
    for s in SIDES:
        disk("Chrome", (0, s * 0.157, 0), 0.276, 0.104, Y, 18)
        ring("Gold", (0, s * 0.213, 0), 0.222, 0.019, Y, 16)
        disk("Ink", (0, s * 0.215, 0), 0.183, 0.029, Y, 16)
        block("Lamp", (0, 0.242 * s, 0), (0.272, 0.024, 0.059))
        if s > 0:
            block("Lamp", (0, 0.246 * s, 0), (0.059, 0.025, 0.272))
    # Misaligned copper windings indicate which way the projectile is spinning.
    for i in range(2):
        ring("Wire", (0, 0, 0), 0.328, 0.017, (0.176 + i * 0.723, -0.642, 0), 18)
    tube("Wire", [(0.295, 0.002, 0.165), (0.343, 0.129, 0.156), (0.256, 0.241, 0.262)], 0.023, 6)
    tube(
        "Spark",
        [(0.256, 0.241, 0.262), (0.187, 0.29, 0.222), (0.28, 0.299, 0.141), (0.228, 0.27, 0.056)],
        [0.022, 0.019, 0.013, 0.002],
        5,
    )


def cartridge():
    # The exposed fluorescent nib is the source of the pool.
    a = Vector((-0.821, -0.487, 0.106))
    b = Vector((-0.253, 0.114, 0.095))
    pipe("Ink", a, b, 0.103, 10)
    for j in range(3):
        p = 0.117 + j * 0.094
        pipe("Gold", a.lerp(b, p), a.lerp(b, p + 0.039), 0.112, 10)
    pipe("Candy", a.lerp(b, 0.487), a.lerp(b, 0.754), 0.127, 10)
    pipe("Heat", b, b + Vector((0.079, 0.084, 0.006)), 0.129, 10)
    tube("Candy", [b + Vector((0.08, 0.084, 0.006)), b + Vector((0.19, 0.18, -0.079))], [0.07, 0.023], 8)
    for i in range(4):
        p = (0.131 + 0.137 * i, 0.502 + 0.069 * sin(i * 4), 0.043)
        oval("Lamp" if i % 2 else "Sakura", p, (0.049, 0.067, 0.037), n=8)


def speaker():
    # Only the cone rim remains. It opens outward as the EMP expands.
    loft("Ink", (0, 0, 0), [(-0.056, 0.734, 0.734), (0.014, 0.889, 0.889), (0.061, 0.957, 0.957)], n=32)
    for j in range(4):
        a = j * pi / 2 + 0.16
        c = (cos(a), sin(a), 0.029)
        disk("Chrome", c, 0.088, 0.038, n=8)
        disk("Ink", (c[0], c[1], 0.061), 0.04, 0.023, n=6)
    tube(
        "Wire",
        [
            (0.732, -0.436, 0.069),
            (0.924, -0.629, 0.143),
            (0.881, -0.719, 0.094),
            (0.807, -0.742, 0.016),
            (0.654, -0.658, 0.138),
        ],
        0.021,
        6,
    )


def capsule():
    ring("Heat", (0, 0, 0), 1.41, 0.048, n=32)
    for i in (0, 0.43 * pi, 1.33 * pi):
        block("Tape", (1.428 * cos(i), 1.428 * sin(i), 0), (0.026, 0.245, 0.322), (0.21, 0, i))
        for j in range(3):
            block(
                "Ink",
                (1.453 * cos(i), 1.453 * sin(i), -0.066 + j * 0.058),
                (0.019, 0.113, 0.021),
                (0.21, 0, i),
            )
    for s in SIDES:
        tube(
            "Lamp",
            [
                (0.169 * s, 1.403 * s, 0.051),
                (0.076 * s, 1.367 * s, 0.347),
                (0.237 * s, 1.261 * s, 0.519),
                (0.117 * s, 1.17 * s, 0.772),
            ],
            [0.018, 0.018, 0.016, 0.003],
            5,
        )
        tube(
            "Lamp",
            [
                (0.076 * s, 1.367 * s, 0.347),
                (-0.118 * s, 1.34 * s, 0.397),
                (-0.197 * s, 1.289 * s, 0.535),
            ],
            [0.016, 0.012, 0.003],
            5,
        )


def clips():
    for i in range(2):
        x = 0.284 + i * 0.133
        z = 0.302 - i * 0.086
        c = Vector((x, 0.023, z))
        tube(
            "Gold" if i else "Wire",
            [
                c + Vector(pt)
                for pt in [
                    (0, 0, 0),
                    (0.082, 0.017, 0.03),
                    (0.133, -0.005, -0.043),
                    (0.096, 0, -0.134),
                    (-0.045, 0, -0.269),
                    (-0.103, 0, -0.222),
                    (0.014, 0, -0.064),
                    (0.068, 0, -0.061),
                    (0.049, 0, -0.115),
                    (-0.014, 0, -0.173),
                ]
            ],
            0.015,
            6,
        )


def armory():
    """Each mesh is centered at the effect, except the ground-hugging oil decal."""
    prism = part("Prism")
    for s in SIDES:
        for u in SIDES:
            for a in range(3):

                def point(t, a=a, s=s, u=u):
                    return [
                        (t, s * 0.411, u * 0.411),
                        (u * 0.411, t, s * 0.411),
                        (s * 0.411, u * 0.411, t),
                    ][a]

                tube("Heat", [point(-0.412), point(0.412)], 0.042, 6)
                tube("Lamp", [point(-0.232), point(0.232)], 0.053, 6)
                for t in SIDES:
                    tube("Ink", [point(0.265 * t), point(0.412 * t)], 0.073, 6)
                    tube("Candy", [point(0.298 * t), point(0.339 * t)], 0.082, 6)
    capacitor()
    finish(prism, 0.009)
    core = part("Core", parent=prism)
    # Extruded sign remains legible even edge-on as it counter-rotates.
    for y, poly in [
        (
            0.061,
            [
                (-0.213, 0.112),
                (-0.13, 0.263),
                (0.128, 0.263),
                (0.208, 0.182),
                (0.181, 0.031),
                (0.036, -0.07),
                (-0.046, -0.07),
                (-0.046, 0.008),
                (0.078, 0.094),
                (0.074, 0.148),
                (-0.069, 0.148),
                (-0.106, 0.08),
            ],
        )
    ]:
        # Use convex quadrilateral strokes rather than a fan on a concave glyph.
        for i in range(5):
            plate(
                "Lamp",
                y,
                [(-x, z) for x, z in (poly[i], poly[i + 1], poly[-i - 2], poly[-i - 1])],
                0.122,
            )
    block("Candy", (0, 0, -0.191), (0.119, 0.119, 0.11), (0, 0.173, 0))
    finish(core, 0.012)
    jet = part("Nitro")
    for s in SIDES:
        x = s * 0.045
        tube(
            "Heat",
            [(x, -0.312, 0), (x, -0.479, 0.06), (x * 1.5, -0.679, 0.036), (x * 1.53, -1.36, 0.234)],
            [0.091, 0.135, 0.087, 0.001],
        )
        tube(
            "Lamp",
            [(x, -0.337, 0.039), (x, -0.516, 0.137), (x * 1.9, -0.766, 0.132)],
            [0.075, 0.108, 0.002],
        )
        tube(
            "Ivory",
            [(x, -0.366, 0.076), (x, -0.449, 0.164), (x * 1.23, -0.618, 0.173)],
            [0.036, 0.053, 0.003],
        )
    rocket()
    finish(jet, 0.005)
    orb = part("Shock")
    battery()
    for i in range(6):
        a = i * tau / 6
        tip = Vector((cos(a), sin(a), 0.332 * (-1) ** i))
        tube("Candy", [tip * 0.252, tip * 0.319, tip * 0.431], [0.056, 0.042, 0.003], 6)
    finish(orb, 0.008)
    oil = part("Slick")

    def blob(z, r):
        return [
            (r * cos(a) * factor, r * sin(a) * factor, z)
            for a, factor in [
                (j * tau / 36, 1 + 0.089 * cos(5 * j * tau / 36) + 0.073 * sin(8 * j * tau / 36))
                for j in range(36)
            ]
        ]

    for mat, z, r in [
        ("Candy", 0.002, 1.22),
        ("Ink", 0.014, 1.155),
        ("Heat", 0.023, 0.864),
        ("Ink", 0.035, 0.807),
    ]:
        blade(mat, blob(z, r), (0, 0, -0.006))
    for x, y, r in [
        (-0.39, 0.34, 0.107),
        (0.29, -0.06, 0.16),
        (0.763, 0.899, 0.107),
        (-1.057, -0.818, 0.128),
        (-0.819, -1.02, 0.058),
        (0.448, -0.393, 0.066),
    ]:
        oval("Candy", (x, y, 0.041), (r, r, 0.042), n=10)
    cartridge()
    finish(oil, 0.004)
    emp = part("Pulse")
    ring("Lamp", (0, 0, 0), 1.003, 0.029, n=36)
    ring("Heat", (0, 0, -0.019), 0.874, 0.043, n=36)
    for i in range(12):
        a = i * tau / 12
        blade(
            "Ivory",
            [
                (r * cos(a + t), r * sin(a + t), z)
                for r, t, z in [
                    (0.856, 0, 0.028),
                    (0.883, 0.137, 0.041),
                    (1.176, 0.177, 0.104),
                    (1.021, 0.071, 0.077),
                ]
            ],
            (0, 0, -0.012),
        )
    speaker()
    finish(emp, 0.004)
    shield = part("Aegis")
    oval("Glass", (0, 0, 0), (1.42, 1.42, 1.42), n=12)
    for j in range(8):
        a = j * pi / 4
        points = [
            (1.431 * sin(t) * cos(a), 1.431 * sin(t) * sin(a), 1.431 * cos(t))
            for t in [i * pi / 6 for i in range(1, 6)]
        ]
        tube("Lamp", points, [0.003, 0.014, 0.019, 0.014, 0.003], 5)
    ring("Lamp", (0, 0, 0), 1.42, 0.019, n=24)
    capsule()
    seal(shield)
    shield.modifiers.clear()
    magnet = part("Magnet")
    tube("Ember", [(0.244 * cos(j * pi / 12), 0, -0.242 * sin(j * pi / 12)) for j in range(13)], 0.104)
    for s in SIDES:
        block("Ember", (s * 0.242, 0, 0.082), (0.202, 0.173, 0.189))
        block("Gold", (s * 0.242, 0, 0.234), (0.202, 0.173, 0.115))
        block("Lamp", (s * 0.242, 0, 0.316), (0.226, 0.189, 0.045))
        plate(
            "Ivory",
            0.102,
            [(s * 0.303, -0.019), (s * 0.18, -0.014), (s * 0.181, 0.043), (s * 0.303, 0.043)],
        )
    clips()
    finish(magnet, 0.009)
    return [prism, jet, orb, oil, emp, shield, magnet]
