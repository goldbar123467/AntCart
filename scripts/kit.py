"""Generate the ant and its street racer using Blender 5.3.

Run from the repo root. Inspect the three previews before adding --export.

    blender --factory-startup --background --python scripts/kit.py -- build/karts
    blender --factory-startup --background --python scripts/kit.py -- build/karts --export
    npx gltf-transform meshopt build/karts/kit.glb public/assets/karts/roadster.glb --level high

Source units are metres. Blender +Y maps to Three.js -Z. The GLB stores
flat albedo and the inverted hull. src/render/toon.ts shades it at runtime.
"""

import sys
from math import copysign, cos, pi, sin, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Vector

scene = bpy.context.scene
materials = {}
kit = []


def paint(name, rgb, rough=1.0, metal=0.0, glow=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    color = [((int(rgb[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (0, 2, 4)] + [1]
    for slot, value in [
        ("Base Color", color),
        ("Roughness", rough),
        ("Metallic", metal),
        ("Emission Color", color),
        ("Emission Strength", glow),
    ]:
        p.inputs[slot].default_value = value
    m.diffuse_color = color
    materials[name] = m


def part(name, pivot=(0, 0, 0), parent=None):
    global verts, faces, colors, coords, origin
    verts, faces, colors, coords = [], [], [], []
    origin = Vector(pivot)
    obj = bpy.data.objects.new(name, bpy.data.meshes.new(name))
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = origin - (parent.matrix_world.translation if parent else Vector())
    kit.append(obj)
    return obj


def seal(o):
    mesh = o.data
    mesh.from_pydata(verts, [], faces)
    names = list(dict.fromkeys(colors))
    for n in names:
        mesh.materials.append(materials[n])
    uv = mesh.uv_layers.new()
    for face, mat, quad in zip(mesh.polygons, colors, coords):
        face.material_index = names.index(mat)
        face.use_smooth = mat not in ("Fairing", "Vents", "Wing", "Carbon", "Iris", "Jacket", "Shell")
        for j, pair in zip(face.loop_indices, quad):
            uv.data[j].uv = pair
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.0002)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    map_ink(o)
    outline(o)
    bpy.context.view_layer.update()


def surface(mat, rows):
    n = len(rows[0])
    start = len(verts)
    for row in rows:
        verts.extend([Vector(v) - origin for v in row])
    for j in range(len(rows) - 1):
        for i in range(n):
            a = start + j * n + i
            b = start + j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
            colors.append(mat)
            coords.append(
                [
                    (x / n, y / (len(rows) - 1))
                    for x, y in [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                ]
            )


def loft(mat, center, profile, rot=(0, 0, 0), n=24, power=1):
    matrix = Euler(rot).to_matrix()

    def exp(v):
        return copysign(abs(v) ** power, v)

    surface(
        mat,
        [
            [
                Vector(center)
                + matrix @ Vector((rx * exp(cos(i * tau / n)), ry * exp(sin(i * tau / n)), z))
                for i in range(n)
            ]
            for z, rx, ry in profile
        ],
    )


def oval(mat, center, radii, rot=(0, 0, 0), n=16, power=1):
    x, y, z = radii
    steps = n // 2
    arcs = [(i / steps - 0.5) * (pi - 0.003) for i in range(steps + 1)]
    loft(
        mat,
        center,
        [
            (z * copysign(abs(sin(a)) ** power, sin(a)), x * cos(a) ** power, y * cos(a) ** power)
            for a in arcs
        ],
        rot,
        n,
        power,
    )


def tube(mat, points, radius, n=8):
    path = list(map(Vector, points))
    rows = []
    v = None
    for i, p in enumerate(path):
        axis = (path[min(i + 1, len(path) - 1)] - path[max(0, i - 1)]).normalized()
        u = axis.orthogonal().normalized() if v is None else axis.cross(v).normalized()
        v = u.cross(axis).normalized()
        r = radius[i] if isinstance(radius, list) else radius
        rows.append([p + r * (cos(j * tau / n) * u + sin(j * tau / n) * v) for j in range(n)])
    surface(mat, rows)


def ring(mat, center, r, bore, rot=(0, 0, 0), n=24):
    loft(
        mat,
        center,
        [
            (bore * sin(i * pi / 4), r + bore * cos(i * pi / 4), r + bore * cos(i * pi / 4))
            for i in range(9)
        ],
        rot,
        n,
    )


def blade(mat, vertices, offset=(0, -0.014, 0)):
    """Stamped hard-edged panel. The back follows a uniform thickness vector."""
    poly = list(map(Vector, vertices))
    inner = [v + Vector(offset) for v in poly]
    surface(mat, [poly, inner])
    for row in [poly, inner]:
        center = sum(row, Vector()) / len(row)
        surface(mat, [row, [center for _ in row]])


def stock():
    """Paints shared by the shop, the props and the first roadster."""
    for key, color in {
        "Ink": "171632",
        "Rubber": "ffffff",
        "Tread": "484663",
        "Shell": "403963",
        "Tip": "bcff00",
        "Rim": "c1ff00",
        "Gold": "bed5ea",
        "Chrome": "626b95",
        "Lamp": "1bffff",
        "Stop": "ff1946",
        "Scarf": "813bff",
        "Candy": "c1ff00",
        "Stripe": "00efff",
        "Ivory": "fffcf0",
        "Carbon": "333448",
        "Jacket": "575573",
        "Tapes": "e6eefa",
        "Hose": "4375ae",
        "Heat": "6145ea",
    }.items():
        paint(key, color)


def driver(path):
    dark = "Ink"
    lime = "Candy"
    ice = "Stripe"
    metal = "Chrome"
    white = "Ivory"
    stock()
    setup_ink(path)
    frame = part("Roadster")
    # Skeletal frame, multi-plane splitter and asymmetrical intake decals.
    for s in (-1, 1):
        angular(
            dark,
            [
                (0.115, 0, 0.523 * s, 1.204, -0.898, -0.206),
                (0.31, 0, 0.566 * s, 1.12, -0.946, -0.19),
                (0.417, 0, 0.453 * s, 0.672, -0.819, -0.111),
            ],
        )
        angular(
            "Wing",
            [
                (0.072, 0, 0.947 * s, 1.431, 1.08, -0.178),
                (0.15, 0, 0.909 * s, 1.421, 1.074, -0.151),
                (0.247, 0, 0.866 * s, 1.303, 1.074, -0.124),
            ],
        )
        angular(
            lime, [(0.052, 0, 0.978 * s, 1.448, 1.05, -0.189), (0.074, 0, 0.957 * s, 1.447, 1.06, -0.19)]
        )
        angular(
            dark, [(0.038, 0, 0.99 * s, 1.452, 1.046, -0.183), (0.052, 0, 0.981 * s, 1.451, 1.04, -0.19)]
        )
        angular(
            "Carbon",
            [
                (0.205, 0, 0.601 * s, 1.316, 0.306, -0.17),
                (0.317, 0, 0.574 * s, 1.215, 0.298, -0.144),
                (0.531, 0, 0.411 * s, 0.664, 0.245, -0.195),
                (0.568, 0, 0.336 * s, 0.471, 0.222, -0.164),
            ],
        )
        blade(
            "Fairing",
            [
                (s * 0.031, 1.318, 0.221),
                (s * 0.276, 1.245, 0.255),
                (s * 0.347, 0.505, 0.551),
                (s * 0.067, 0.448, 0.574),
            ],
            (0, 0, -0.026),
        )
        blade(
            dark,
            [(s * 0.111, 1.186, 0.285), (s * 0.211, 1.148, 0.31), (s * 0.252, 0.619, 0.512)],
            (0, 0, -0.014),
        )
        blade(
            dark,
            [
                (s * 0.275, 1.264, 0.22),
                (s * 0.591, 1.14, 0.26),
                (s * 0.517, 0.987, 0.398),
                (s * 0.286, 1.225, 0.31),
            ],
        )
        blade(
            "Lamp",
            [
                (s * 0.3, 1.26, 0.271),
                (s * 0.548, 1.154, 0.298),
                (s * 0.522, 1.111, 0.352),
                (s * 0.357, 1.223, 0.307),
            ],
        )
        blade(
            ice,
            [
                (s * 0.601, 1.14, 0.252),
                (s * 0.925, 1.163, 0.359),
                (s * 0.929, 1.04, 0.14),
                (s * 0.757, 1.11, 0.129),
            ],
            (0, -0.024, 0),
        )
        # Kickouts, swept pod, NACA vents and welded tubular safety bars.
        angular(
            "Vents",
            [
                (0.14, s * 0.371, s * 0.809, 0.333, -0.355, -0.042),
                (0.286, s * 0.31, s * 0.89, 0.29, -0.334, -0.094),
                (0.546, s * 0.307, s * 0.714, 0.18, -0.402, -0.122),
                (0.596, s * 0.356, s * 0.616, 0.051, -0.443, -0.093),
            ],
        )
        tube(
            lime,
            [
                (s * 0.436, -0.616, 0.154),
                (s * 0.79, -0.37, 0.139),
                (s * 0.884, -0.31, 0.138),
                (s * 0.894, 0.24, 0.14),
                (s * 0.512, 0.548, 0.189),
            ],
            0.029,
        )
        tube(
            metal,
            [
                (s * 0.338, -0.587, 0.497),
                (s * 0.474, -0.348, 0.666),
                (s * 0.458, -0.225, 0.682),
                (s * 0.43, 0.272, 0.429),
                (s * 0.374, 0.33, 0.228),
            ],
            0.031,
        )
        tube(
            dark,
            [
                (s * 0.244, -0.604, 0.331),
                (s * 0.355, -0.601, 0.842),
                (s * 0.338, -0.456, 0.877),
                (0, -0.5, 0.908),
            ],
            0.044,
        )
        for k in range(3):
            y = -0.253 + 0.089 * k
            blade(
                dark,
                [
                    (s * 0.518, y, 0.592),
                    (s * 0.716, y + 0.017, 0.562),
                    (s * 0.719, y + 0.085, 0.555),
                    (s * 0.517, y + 0.038, 0.598),
                ],
                (0, 0, -0.032),
            )
        # Exposed rear drive unit, welded manifolds, braided charge hoses and blued outlets.
        angular(
            "Carbon",
            [
                (0.227, 0, s * 0.484, -0.575, -1.114, 0.032),
                (0.525, 0, s * 0.434, -0.554, -1.116, 0.042),
                (0.703, 0, s * 0.326, -0.561, -0.99, 0.052),
            ],
        )
        for j in range(5):
            y = -0.638 - 0.075 * j
            tube(
                metal,
                [
                    (s * 0.154, y, 0.698),
                    (s * 0.323, y, 0.74),
                    (s * 0.411, y, 0.628),
                    (s * 0.449, y, 0.445),
                ],
                0.025,
            )
        for j in range(3):
            h = 0.367 + 0.059 * j
            tube(metal, [(s * 0.109, -1.124, h), (s * 0.363, -1.124, h)], 0.016)
        tube("Stop", [(s * 0.122, -1.124, 0.554), (s * 0.394, -1.105, 0.547)], 0.026)
        tube(
            "Hose",
            [
                (s * 0.343, -0.442, 0.528),
                (s * 0.444, -0.639, 0.78),
                (s * 0.417, -0.916, 0.76),
                (s * 0.346, -1.034, 0.643),
            ],
            0.041,
        )
        for j in range(8):
            ring(
                "Tread",
                (s * (0.444 - 0.0034 * j), -0.655 - 0.034 * j, 0.78 - 0.00255 * j),
                0.042,
                0.007,
                (1.51, 0, 0),
                10,
            )
        exhaust = (s * 0.256, -1.271, 0.292)
        tube(
            metal,
            [(s * 0.428, -0.74, 0.42), (s * 0.256, -1.003, 0.264), exhaust],
            [0.073, 0.096, 0.126],
            16,
        )
        tube("Heat", [(s * 0.256, -1.169, 0.28), exhaust], [0.119, 0.131], 16)
        ring(ice, exhaust, 0.122, 0.01, (pi / 2, 0, 0), 18)
        oval(dark, exhaust, (0.115, 0.013, 0.115), n=16)
        ring("Heat", (s * 0.256, -1.283, 0.292), 0.075, 0.009, (pi / 2, 0, 0), 16)
        # Tall GT foil with open truss mounts.
        tube(
            dark,
            [(s * 0.39, -0.614, 0.617), (s * 0.54, -1.008, 1.047), (s * 0.428, -1.06, 0.433)],
            0.023,
        )
        tube(metal, [(s * 0.443, -0.875, 0.799), (s * 0.506, -1.007, 0.923)], 0.023)
        angular(
            "Carbon",
            [
                (1.057, 0, s * 0.89, -0.888, -1.153, -0.042),
                (1.155, 0, s * 0.912, -0.944, -1.257, -0.056),
            ],
        )
        angular(
            lime,
            [
                (1.157, 0, s * 0.917, -1.193, -1.272, -0.023),
                (1.179, 0, s * 0.917, -1.205, -1.289, -0.023),
            ],
        )
        blade(
            "Carbon",
            [
                (s * 0.905, -0.793, 0.999),
                (s * 0.928, -0.859, 1.117),
                (s * 0.965, -1.324, 1.268),
                (s * 0.922, -1.262, 0.949),
                (s * 0.88, -1.073, 0.912),
            ],
            (s * 0.032, 0, 0),
        )
        blade(
            lime,
            [(s * 0.947, -0.895, 1.078), (s * 0.997, -1.287, 1.246), (s * 0.984, -1.195, 1.165)],
            (s * 0.007, 0, 0),
        )
        for k in range(3):
            x = 0.447 + k * 0.111
            blade(
                ice,
                [
                    (s * x, -1.161, 1.052),
                    (s * (x + 0.044), -1.161, 1.052),
                    (s * (x + 0.116), -1.274, 1.162),
                    (s * (x + 0.073), -1.274, 1.162),
                ],
            )
    blade(
        "Badge",
        [(-0.226, 1.216, 0.321), (0.226, 1.216, 0.321), (0.199, 0.762, 0.507), (-0.199, 0.762, 0.507)],
        (0, 0, -0.014),
    )
    blade(
        "Badge",
        [(-0.22, -1.172, 1.038), (0.22, -1.172, 1.038), (0.22, -1.274, 1.162), (-0.22, -1.274, 1.162)],
    )
    tube(metal, [(0, 0.378, 0.329), (0, 0.268, 0.729)], 0.033)
    seal(frame)
    helm = part("Steering", (0, 0.268, 0.729), frame)
    ring(dark, (0, 0.268, 0.729), 0.22, 0.027, (1.02, 0, 0))
    tube(metal, [(-0.205, 0.268, 0.729), (0.205, 0.268, 0.729)], 0.024)
    tube(lime, [(0, 0.268, 0.729), (0, 0.37, 0.899)], 0.02)
    seal(helm)
    for s in [-1, 1]:
        for j in [-1, 1]:
            r = 0.332 if j > 0 else 0.385
            c = (
                s * (0.727 if j > 0 else 0.692),
                j * (0.718 if j > 0 else 0.772),
                r + (0.031 if j < 0 else 0.022),
            )
            wheel = part(("Front" if j > 0 else "Rear") + ("L" if s > 0 else "R"), c, frame)
            rot = (0, pi / 2, 0)
            w = 0.174 if j > 0 else 0.22
            profile = [
                (-1, 0.57),
                (-1, 0.833),
                (-0.905, 0.964),
                (-0.76, 1),
                (-0.39, 1),
                (-0.37, 0.99),
                (-0.34, 1),
                (0.34, 1),
                (0.37, 0.99),
                (0.39, 1),
                (0.76, 1),
                (0.905, 0.964),
                (1, 0.833),
                (1, 0.57),
            ]
            loft("Rubber", c, [(z * w, rr * r, rr * r) for z, rr in profile], rot, 32)
            oval(dark, c, (w * 0.99, r * 0.761, r * 0.761), power=0.55)

            def cap(offset, c=c, s=s, w=w):
                return (c[0] + s * (w + offset), c[1], c[2])

            ring("Tread", cap(-0.004), 0.798 * r, 0.008, rot)
            ring("Rim", cap(0.005), 0.607 * r, 0.017, rot)
            oval("Axle", cap(0.002), (0.019, 0.607 * r, 0.607 * r), n=24)
            oval(metal, cap(0.023), (0.023, 0.044, 0.044), n=10)
            seal(wheel)
    pilot(frame)


def pilot(frame):
    dark = "Ink"
    lime = "Candy"
    ice = "Stripe"
    shell = "Shell"
    jacket = "Jacket"
    torso = part("Torso", (0, -0.16, 0.52), frame)
    # Cropped jacket slouched at the waist.
    loft(
        jacket,
        (0, -0.126, 0),
        [
            (0.4, 0.18, 0.18),
            (0.585, 0.249, 0.17),
            (0.612, 0.251, 0.19),
            (0.692, 0.213, 0.203),
            (0.759, 0.321, 0.229),
            (0.943, 0.385, 0.235),
            (0.974, 0.277, 0.208),
        ],
        (0.08, -0.156, 0.04),
        14,
        0.73,
    )
    tube("Gold", [(-0.138, 0.09, 0.591), (0.064, 0.124, 0.847), (0.159, 0.079, 0.941)], 0.014)
    for i in range(11):
        u = i * 0.1
        ring(
            "Ivory",
            (-0.224 + u * 0.476, 0.137 - 0.03 * u, 0.875 - 0.124 * sin(pi * u)),
            0.027,
            0.007,
            (pi / 2, 0.42, 0.81 if i % 2 else 0),
            10,
        )
    for s in [-1, 1]:
        blade(
            dark,
            [
                (s * 0.186, 0.063, 0.837),
                (s * 0.432, -0.175, 1.127),
                (s * 0.325, -0.442, 1.158),
                (s * 0.151, -0.371, 0.827),
            ],
            (s * 0.027, 0, -0.016),
        )
        tube(
            lime,
            [(s * 0.186, 0.067, 0.837), (s * 0.446, -0.165, 1.134), (s * 0.335, -0.436, 1.172)],
            0.014,
        )
        # Two slim secondary legs and bent boots.
        tube(
            shell,
            [(s * 0.134, -0.091, 0.668), (s * 0.354, -0.094, 0.716), (s * 0.334, 0.197, 0.552)],
            0.043,
        )
        tube(
            dark,
            [(s * 0.086, -0.115, 0.509), (s * 0.201, 0.176, 0.661), (s * 0.144, 0.447, 0.422)],
            0.075,
        )
        tube("Chrome", [(s * 0.342, -0.137, 0.728), (s * 0.372, -0.124, 0.652)], 0.026)
        tube(lime, [(s * 0.33, 0.13, 0.639), (s * 0.329, 0.156, 0.606)], 0.039)
    # Reinforced zipper, stitched shoulder tape and angular neckline.
    blade(
        dark, [(-0.13, 0.077, 0.624), (-0.08, 0.089, 0.617), (0.198, 0.131, 0.92), (0.151, 0.115, 0.944)]
    )
    tube("Gold", [(-0.099, 0.103, 0.621), (0.172, 0.138, 0.93)], 0.009)
    tube(ice, [(-0.313, 0.045, 0.954), (-0.22, 0.104, 0.82), (-0.22, 0.084, 0.772)], 0.009)
    # Hanging sleeve webbing with metal snap loops.
    for side in (-1, 1):
        blade(
            "Tapes",
            [
                (side * 0.338, -0.196, 0.847),
                (side * 0.379, -0.139, 0.839),
                (side * 0.419, -0.157, 0.562),
                (side * 0.378, -0.196, 0.542),
            ],
            (0.017 * side, 0, 0),
        )
        ring("Gold", (side * 0.416, -0.168, 0.514), 0.045, 0.012, (0, pi / 2, 0), 12)
    # One gloved forearm on wheel, opposite elbow hanging low on the nerf bar.
    for s in [-1, 1]:
        grip = s > 0
        shoulder = (s * 0.241, -0.14, 0.912 if grip else 0.864)
        elbow = (s * 0.496, -0.076, 0.749 if grip else 0.647)
        hand = (s * (0.209 if grip else 0.456), 0.285 if grip else 0.031, 0.778 if grip else 0.527)
        tube(jacket, [shoulder, elbow, hand], [0.129, 0.119, 0.075], 10)
        oval(jacket, shoulder, (0.149, 0.149, 0.143), n=10, power=0.73)
        tube(
            lime,
            [(s * 0.326, -0.232, 0.991), (s * 0.374, -0.116, 0.994), (s * 0.354, -0.031, 0.924)],
            0.021,
        )
        for j in range(3):
            point = Vector(hand).lerp(Vector(elbow), 0.2 + j * 0.1)
            tube("Tapes" if j != 1 else dark, [point, point.lerp(Vector(elbow), 0.06)], 0.102, 10)
        oval(dark, hand, (0.092, 0.09, 0.079), n=10, power=0.75)
        for k in range(3):
            finger = Vector(hand) + Vector((s * (k - 1) * 0.042, 0.046, 0.008))
            tube(
                shell,
                [finger, finger + Vector((0, 0.053, -0.022)), finger + Vector((0, 0.036, -0.063))],
                0.021,
            )
    for h in [0.976, 1.033]:
        oval(lime, (0, -0.154, h), (0.249, 0.222, 0.074), n=14, power=0.76)
    seal(torso)
    scarf = part("Streamer", (0.184, -0.332, 1), torso)
    for n in range(2):
        blade(
            lime if not n else ice,
            [
                (0.118, -0.316, 1.05),
                (0.309, -0.559, 1.134),
                (0.432, -0.729, 1.046),
                (0.733, -1.024, 1.475 - 0.31 * n),
                (0.59, -0.817, 1.356 - 0.168 * n),
                (0.438, -0.693, 1.245),
                (0.327, -0.509, 1.304),
                (0.158, -0.308, 1.096),
            ],
            (0.012, 0.004, -0.021),
        )
    seal(scarf)
    head = part("Pilot", (0, -0.134, 1.024), torso)
    # Exposed chitin with tapered jaw, cranial plates and two hooked mandibles.
    loft(
        shell,
        (0, -0.084, 0),
        [
            (1.017, 0.097, 0.162),
            (1.074, 0.205, 0.263),
            (1.179, 0.289, 0.314),
            (1.292, 0.32, 0.32),
            (1.424, 0.295, 0.302),
            (1.532, 0.211, 0.244),
            (1.578, 0.052, 0.094),
        ],
        (-0.079, 0, 0),
        16,
        0.766,
    )
    for s in [-1, 1]:
        blade(
            dark,
            [
                (0, 0.4, 1.184),
                (s * 0.17, 0.38, 1.192),
                (s * 0.357, 0.207, 1.275),
                (s * 0.35, 0.189, 1.428),
                (0, 0.391, 1.354),
            ],
        )
        blade(
            "Iris",
            [
                (s * 0.012, 0.424, 1.208),
                (s * 0.154, 0.406, 1.211),
                (s * 0.34, 0.255, 1.292),
                (s * 0.339, 0.23, 1.417),
                (s * 0.003, 0.416, 1.344),
            ],
        )
        tube(
            ice, [(s * 0.015, 0.425, 1.349), (s * 0.136, 0.375, 1.385), (s * 0.337, 0.235, 1.43)], 0.011
        )
        blade(
            dark,
            [
                (s * 0.009, 0.404, 1.364),
                (s * 0.318, 0.204, 1.447),
                (s * 0.309, -0.153, 1.486),
                (s * 0.238, -0.471, 1.523),
                (s * 0.332, -0.223, 1.378),
                (s * 0.332, 0.241, 1.401),
            ],
        )
        tube(
            dark,
            [
                (s * 0.217, 0.231, 1.152),
                (s * 0.227, 0.333, 1.091),
                (s * 0.176, 0.407, 1.111),
                (s * 0.107, 0.417, 1.151),
            ],
            [0.047, 0.033, 0.021, 0.002],
            6,
        )
        tube(
            "Gold",
            [(s * 0.231, 0.344, 1.104), (s * 0.185, 0.406, 1.12), (s * 0.107, 0.417, 1.151)],
            [0.014, 0.01, 0.002],
            5,
        )
        tube("Chrome", [(s * 0.282, 0.11, 1.296), (s * 0.344, -0.088, 1.356)], 0.043)
        oval(dark, (s * 0.31, -0.065, 1.299), (0.049, 0.092, 0.102), n=12)
        ring(ice, (s * 0.355, -0.067, 1.3), 0.062, 0.011, (0, pi / 2, 0), 14)
    blade(
        "Ivory",
        [
            (-0.129, 0.348, 1.151),
            (-0.065, 0.359, 1.123),
            (0.088, 0.363, 1.137),
            (0.141, 0.351, 1.181),
            (0.019, 0.369, 1.152),
        ],
        (0, -0.012, 0),
    )
    seal(head)
    for s in [-1, 1]:
        a = part("FeelerL" if s < 0 else "FeelerR", (s * 0.138, 0.048, 1.507), head)
        tube(
            dark,
            [
                (s * 0.138, 0.048, 1.472),
                (s * 0.205, -0.053, 1.679),
                (s * 0.312, -0.317, 1.847),
                (s * 0.317, -0.461, 1.793),
                (s * 0.408, -0.712, 1.965),
            ],
            [0.034, 0.04, 0.036, 0.027, 0.004],
            7,
        )
        tube("Tip", [(s * 0.317, -0.46, 1.793), (s * 0.402, -0.711, 1.967)], [0.029, 0.002], 7)
        if s > 0:
            ring("Gold", (s * 0.245, -0.116, 1.715), 0.047, 0.016, (0.85, 0.12, 0), 12)
        seal(a)


def setup_ink(path):
    """UV-painted pinstripes, tread grooves, scuffs and hand-lettered race digits."""
    import numpy as np

    paint("Outline", "0a0718")
    paint("Fairing", "bfff00")
    y, x = np.mgrid[-1:1:512j, -1:1:512j]
    rng = np.random.default_rng(3)
    for name in ["Iris", "Axle", "Vents", "Badge", "Rubber", "Wing"]:
        if name not in materials:
            paint(name, "ffffff")
        art = np.zeros((512, 512, 4), dtype=np.float32)

        def fill(mask, hexcode, art=art):
            art[mask] = [int(hexcode[i : i + 2], 16) / 255 for i in [0, 2, 4]] + [1]

        fill(np.ones(x.shape, dtype=bool), "120f21")
        r = np.hypot(x, y)
        if name == "Iris":
            fill(y > -0.28, "173564")
            fill(y > 0.38, "0a132b")
            fill((y > -0.53) & (y < -0.41), "019dcd")
            fill((abs(x - 0.233 * y) < 0.476) & (abs(x - 0.233 * y) > 0.391), "087eab")
            fill(
                (abs(x) > 0.12)
                & (abs(x) < 0.84)
                & (y < 0.766 * abs(x) - 0.055)
                & (y > -0.416 + 0.539 * abs(x)),
                "bfff00",
            )
            fill((abs(x) > 0.29) & (abs(x) < 0.372) & (y > -0.45) & (y < 0.29), "0c183a")
            fill(abs(y - 0.28 * abs(x) - 0.36) < 0.016, "58eefd")
        if name == "Rubber":
            fill(r < 2, "211f32")
            fill((abs(y) > 0.78) & (abs(y) < 0.89), "3b3950")
            fill((abs(y) < 0.019) | ((abs(y) > 0.44) & (abs(y) < 0.47)), "0a0718")
            fill((abs(y) > 0.45) & (abs(y) < 0.74) & (((12 * x + abs(y) * 0.84) % 1) < 0.099), "0c091a")
            fill((abs(y) > 0.72) & (abs(y) < 0.812) & (((8 * x) % 1) < 0.243), "d4d5ed")
        if name == "Axle":
            fill(r < 0.958, "9dff00")
            fill(r < 0.887, "141328")
            fill((r < 0.847) & (r > 0.268) & (np.cos(np.arctan2(y, x) * 7 + r * 1.2) > 0.48), "8a93ad")
            fill((r < 0.818) & (r > 0.45) & (np.cos(np.arctan2(y, x) * 7 + r * 1.2) > 0.879), "141328")
            fill(r < 0.337, "474066")
            fill((r < 0.342) & (r > 0.243) & (np.cos(np.arctan2(y, x) * 6) > 0.68), "f0f1d6")
        if name in ("Wing", "Vents", "Badge"):
            fill(r < 2, "201e38")
            fill(((x - y * 0.6) * 20 % 1 < 0.18) & (y < -0.27), "534f71")
            fill(((x + y * 0.782) * 18 % 1 < 0.17) & (y < -0.622), "494673")
            if name == "Wing":
                u = abs(x) - y * 0.17
                fill((u < 0.933) & (u > 0.633) & (u * 8 % 1 < 0.672), "c3ff00")
                fill((abs(x) < 0.89) & (abs(y - 0.668) < 0.037), "14f3ff")
                fill((u < 0.574) & (u > 0.52), "eef3ff")
                fill((abs(x) < 0.16) & (y < 0.314), "000011")
            if name == "Vents":
                u = x + y * 0.201
                fill((u > 0.144) & (u < 0.683), "c4ff00")
                fill((u > 0.44) & (u < 0.75) & ((u * 7) % 1 < 0.571), "171228")
                fill((u > 0.416) & (u < 0.585) & (y < 0.358), "effeff")
                fill((abs(u + 0.1) < 0.039) & (y < 0.49), "16fffb")
                fill((u < -0.19) & ((u * 7) % 1 < 0.68), "0a0718")
                fill((abs(y + 0.421) < 0.074) & (x < 0.45), "03e7fa")
            if name == "Badge":
                u = x - y * 0.224
                fill((abs(u + 0.413) < 0.382) & (abs(y) < 0.78), "eef8ff")
                fill((abs(u + 0.413) < 0.118) & (abs(y) < 0.492), "130c22")
                fill(
                    ((y > 0.462) & (y < 0.777) & (abs(u - 0.42) < 0.361))
                    | ((abs(u - 0.382 - y * 0.484) < 0.157) & (y > -0.78) & (y < 0.681)),
                    "eef8ff",
                )
                fill((abs(y + 0.873) < 0.048), "baff00")
            fill((rng.random(x.shape) > 0.967) & ((x - y * 0.643) * 16 % 1 < 0.249), "1b123d")
            for j in range(43):
                u = x - rng.uniform(-1, 1)
                v = y - rng.uniform(-1, 1)
                fill((abs(u) < rng.uniform(0.017, 0.138)) & (abs(v - u * 0.4) < 0.005), "4d465d")
        im = bpy.data.images.new("Ink_" + name, width=512, height=512, alpha=False)
        im.pixels.foreach_set(art.ravel())
        im.filepath_raw = str(path / (name + ".png"))
        im.file_format = "PNG"
        im.save()
        im.pack()
        m = materials[name]
        nodes = m.node_tree.nodes
        p = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
        texture = nodes.new("ShaderNodeTexImage")
        texture.image = im
        m.node_tree.links.new(texture.outputs[0], p.inputs["Base Color"])
    for m in materials.values():
        m.use_backface_culling = True
        m.use_backface_culling_shadow = True


def map_ink(obj):
    mesh = obj.data
    for face in mesh.polygons:
        name = mesh.materials[face.material_index].name
        if name not in ("Iris", "Axle", "Vents", "Badge", "Wing"):
            continue
        for j in face.loop_indices:
            x, y, z = mesh.vertices[mesh.loops[j].vertex_index].co + origin
            if name == "Wing":
                u, v = x / 0.95, (z - 0.153) / 0.107
            elif name == "Iris":
                u, v = x / 0.332, (z - 1.275 - 0.11 * abs(x)) / 0.095
            elif name == "Axle":
                r = 0.332 if y > 0 else 0.385
                u, v = (
                    (abs(y) - (0.718 if y > 0 else 0.772)) / (0.61 * r),
                    (z - r - (0.022 if y > 0 else 0.031)) / (0.61 * r),
                )
            elif name == "Badge":
                u, v = (-x / 0.232, (0.99 - y) / 0.255) if y > 0 else (x / 0.224, (z - 1.1) / 0.063)
            else:
                u, v = y / 0.463, (z - 0.375) / 0.246
            mesh.uv_layers.active.data[j].uv = tuple(
                min(0.999, max(0.001, 0.5 + 0.493 * axis)) for axis in (u, v)
            )


def outline(obj):
    weights = obj.vertex_groups.new(name="LineWeight")
    for f in obj.data.polygons:
        name = obj.data.materials[f.material_index].name
        value = {
            "Iris": 0.06,
            "Lamp": 0.1,
            "Gold": 0.34,
            "Ivory": 0.29,
            "Chrome": 0.32,
            "Stripe": 0.09,
            "Rim": 0.4,
            "Axle": 0.3,
            "Tread": 0.22,
            "Badge": 0.25,
            "Stop": 0.4,
        }.get(name, 1.0)
        if obj.name == "Pilot":
            value *= 0.63
        if obj.name == "Steering":
            value *= 0.18
        if obj.name.startswith("Feeler"):
            value *= 0.55
        weights.add(list(f.vertices), value, "REPLACE")
    mod = obj.modifiers.new("Weighted ink shell", "SOLIDIFY")
    mod.offset = -1
    mod.thickness = -0.014
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.vertex_group = weights.name
    mod.material_offset = len(obj.data.materials)
    obj.data.materials.append(materials["Outline"])


def angular(mat, sections):
    """Loft a stack of trapezoid profiles (height, inset half width, outer width, front, back, rake)."""
    rows = []
    for z, x0, x1, y0, y1, slope in sections:
        rows.append(
            [
                (x0, y0, z),
                (x0 + (x1 - x0) * 0.79, y0 + 0.79 * slope, z),
                (x1, y0 + slope - 0.045, z),
                (x1, y1 + 0.055, z),
                (x0 + (x1 - x0) * 0.81, y1, z),
                (x0, y1, z),
            ]
        )
    surface(mat, rows)
    for end in [rows[0], rows[-1]]:
        c = sum(map(Vector, end), Vector()) / len(end)
        surface(mat, [end, [c + (Vector(x) - c) * 0.001 for x in end]])


def cel_preview():
    for key, m in materials.items():
        nodes = m.node_tree.nodes

        def wire(a, b, m=m):
            m.node_tree.links.new(a, b)

        out = next(n for n in nodes if n.type == "OUTPUT_MATERIAL")
        p = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
        tex = next((n for n in nodes if n.type == "TEX_IMAGE"), None)
        base = nodes.new("ShaderNodeRGB")
        base.outputs[0].default_value = p.inputs["Base Color"].default_value
        color = (tex or base).outputs[0]
        final = nodes.new("ShaderNodeEmission")
        if key not in ("Outline", "Iris", "Lamp", "Stop", "Badge"):
            diffuse = nodes.new("ShaderNodeBsdfDiffuse")
            rgb = nodes.new("ShaderNodeShaderToRGB")
            ramp = nodes.new("ShaderNodeValToRGB")
            wire(diffuse.outputs[0], rgb.inputs[0])
            wire(rgb.outputs[0], ramp.inputs[0])
            ramp.color_ramp.interpolation = "CONSTANT"
            ramp.color_ramp.elements[0].color = (0.22, 0.18, 0.46, 1)
            ramp.color_ramp.elements[1].position = 0.42
            ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
            mult = nodes.new("ShaderNodeMixRGB")
            mult.blend_type = "MULTIPLY"
            mult.inputs[0].default_value = 1
            wire(color, mult.inputs[1])
            wire(ramp.outputs[0], mult.inputs[2])
            color = mult.outputs[0]
            if key in ("Candy", "Fairing"):
                tint = nodes.new("ShaderNodeMixRGB")
                tint.inputs[1].default_value = (0.17, 0.39, 0.025, 1)
                gate = nodes.new("ShaderNodeMath")
                gate.operation = "GREATER_THAN"
                gate.inputs[1].default_value = 0.42
                wire(rgb.outputs[0], gate.inputs[0])
                wire(gate.outputs[0], tint.inputs[0])
                wire(color, tint.inputs[2])
                color = tint.outputs[0]
            view = nodes.new("ShaderNodeLayerWeight")
            edge = nodes.new("ShaderNodeMath")
            edge.operation = "GREATER_THAN"
            edge.inputs[1].default_value = 0.83
            wire(view.outputs["Facing"], edge.inputs[0])
            rim = nodes.new("ShaderNodeMixRGB")
            wire(edge.outputs[0], rim.inputs[0])
            wire(color, rim.inputs[1])
            rim.inputs[2].default_value = (0.004, 0.96, 1, 1)
            color = rim.outputs[0]
        wire(color, final.inputs[0])
        wire(final.outputs[0], out.inputs["Surface"])


def mystery_box():
    paint("Aqua", "05dafa", 0.21, 0.33, 0.34)
    paint("Spark", "fffcea", 0.24, 0.18, 1.5)
    prize = part("Mystery")
    oval("Aqua", (0, 0, 0), (0.672, 0.34, 0.672), n=16, power=0.54)
    for s in [-1, 1]:
        tube(
            "Spark",
            [
                (s * x, s * 0.349, z)
                for x, z in [
                    (0.19, 0.137),
                    (0.17, 0.242),
                    (0.065, 0.31),
                    (-0.082, 0.31),
                    (-0.18, 0.234),
                    (-0.177, 0.118),
                    (-0.11, 0.047),
                    (0, -0.017),
                    (0, -0.112),
                ]
            ],
            0.068,
        )
        oval("Spark", (0, s * 0.345, -0.256), (0.084, 0.06, 0.084), n=10)
    seal(prize)


def preview(path):
    cam = bpy.data.objects.new("Lens", bpy.data.cameras.new("Lens"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.location = (3.25, 5.7, 2.72)
    cam.rotation_euler = (Vector((0, 0, 1.12)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 58
    bpy.ops.object.light_add(type="SUN", location=(3, 5, 6))
    lamp = bpy.context.object
    lamp.data.energy = 3.6
    lamp.data.angle = 0.003
    lamp.rotation_euler = Vector((-1, -4, -6)).to_track_quat("-Z", "Y").to_euler()
    scene.world.use_nodes = True
    next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND").inputs[
        "Color"
    ].default_value = (0.26, 0.255, 0.43, 1)
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = 32
    scene.view_settings.view_transform = "Standard"
    cel_preview()
    scene.render.resolution_percentage = 100
    scene.render.resolution_x, scene.render.resolution_y = 820, 690
    scene.render.filepath = str(path / "pilot.png")
    bpy.ops.render.render(write_still=True)
    scene.render.resolution_x, scene.render.resolution_y = 1536, 972

    # Contact shadow on a graphic dry-lake test stage. This pass is preview-only.
    def stage(name, rgb):
        paint(name, rgb)
        mat = materials[name]
        nodes = mat.node_tree.nodes
        p = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
        out = next(n for n in nodes if n.type == "OUTPUT_MATERIAL")
        emission = nodes.new("ShaderNodeEmission")
        emission.inputs[0].default_value = p.inputs["Base Color"].default_value
        mat.node_tree.links.new(emission.outputs[0], out.inputs[0])

    for m, c in [
        ("Shadow", "130c29"),
        ("Asphalt", "52476c"),
        ("RoadLine", "9881c3"),
        ("Dust", "d2c4ff"),
    ]:
        stage(m, c)
    strip = part("Backdrop")
    blade(
        "Asphalt",
        [(-60, -75, -0.03), (60, -75, -0.03), (60, 75, -0.03), (-60, 75, -0.03)],
        (0, 0, -0.01),
    )
    oval("Shadow", (0, 0, -0.009), (0.998, 1.342, 0.008), n=18, power=0.61)
    for side in [1, -1]:
        for j in range(3):
            x = side * (2.14 + j * 0.14)
            blade(
                "RoadLine",
                [(x, -14, -0.02), (x + 0.075, -14, -0.02), (x + 0.075, 14, -0.02), (x, 14, -0.02)],
                (0, 0, -0.003),
            )
    for j in range(22):
        x = -2.9 + 0.257 * j
        y = 0.44 + 2.95 * sin(j * 2.87)
        blade(
            "RoadLine" if j % 2 else "Shadow",
            [(x, y - 0.44, -0.018), (x + 0.025, y, -0.018), (x, y + 0.56, -0.018)],
            (0, 0, -0.003),
        )
    seal(strip)
    strip.modifiers.clear()
    # Camber lives above the wheel spin pivot at runtime.
    for side, sign in [("L", 1), ("R", -1)]:
        for axle in ["Front", "Rear"]:
            bpy.data.objects[axle + side].rotation_euler.y = -sign * (
                0.054 if axle == "Front" else 0.111
            )
    cam.data.lens = 27
    cam.location = (1.993, 2.84, 0.679)
    cam.rotation_euler = (Vector((0, 0.1, 0.763)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(path / "street.png")
    bpy.ops.render.render(write_still=True)
    cam.location = (-2.21, -2.95, 1.795)
    for side in ["L", "R"]:
        bpy.data.objects["Front" + side].rotation_euler.z = 0.37
    bpy.data.objects["Torso"].rotation_euler.y = -0.257
    bpy.data.objects["Pilot"].rotation_euler.z = 0.075
    bpy.data.objects["Streamer"].rotation_euler.z = -0.468
    bpy.data.objects["Streamer"].rotation_euler.x = -0.314
    burnout = part("Burnout")
    for side in (-1, 1):
        for j in range(4):
            x = 0.659 * side + 0.046 * j
            blade(
                "Shadow",
                [
                    (x, -0.761, -0.014),
                    (x + 0.055, -0.747, -0.014),
                    (x + 2.05, -4.47, -0.014),
                    (x + 1.789, -4.46, -0.014),
                ],
                (0, 0, -0.002),
            )
        for k in range(3):
            x = 0.6 * side
            z = 0.038 + 0.044 * k
            blade(
                "Dust" if k == 0 else "RoadLine",
                [
                    (x, -0.89, 0.03),
                    (x - 0.132 + 0.26 * k, -1.32, z),
                    (x + 0.268 + 0.26 * k, -1.686, z + 0.043),
                    (x + 0.135 + 0.26 * k, -1.411, z + 0.022),
                    (x + 1.497 + 0.26 * k, -2.34 + 0.092 * k, z + 0.064),
                    (x + 0.203 + 0.26 * k, -1.337, z + 0.101),
                    (x + 0.275 + 0.26 * k, -1.56, z + 0.054),
                ],
                (0, -0.016, 0),
            )
        for j in range(13):
            offset = 0.427 + 0.153 * j
            p = Vector(
                (
                    side * (0.758 + 0.248 * offset) + 0.312 * offset,
                    -0.766 - offset,
                    0.065 + 0.186 * offset * (1 + 0.61 * sin(j * 2.1)),
                )
            )
            v = Vector((side * 0.125 + 0.07, -0.229, 0.052)) * (0.9 + 0.67 * cos(j * 11))
            blade(
                "Candy" if j % 2 else "Lamp", [p - v, p + Vector((0, 0, 0.021)), p + v], (0, -0.006, 0)
            )
    seal(burnout)
    burnout.modifiers.clear()
    lamp.rotation_euler = Vector((3, 2, -5)).to_track_quat("-Z", "Y").to_euler()
    cam.rotation_euler = (Vector((0, -0.08, 0.864)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(path / "rear.png")
    bpy.ops.render.render(write_still=True)


def center_and_fit():
    # Apply the nominal dimensions to both mesh data and local pivot positions.
    for obj in kit:
        obj.location.x *= 0.92
        obj.location.y *= 0.93
        for vertex in obj.data.vertices:
            vertex.co.x *= 0.92
            if not obj.name.startswith(("Front", "Rear")):
                vertex.co.y *= 0.93
            if obj.name == "Roadster":
                vertex.co.y -= 0.059
        if obj.parent and obj.parent.name == "Roadster":
            obj.location.y -= 0.059
        obj.data.update()
    bpy.context.view_layer.update()


def pack_lod():
    """A two-draw distance mesh. Bake secondary colors to preserve distinct liveries."""
    verts, faces, colors, accents = [], [], [], []
    fixed = {
        "Rubber": "Ink",
        "Axle": "Chrome",
        "Badge": "Ivory",
        "Iris": "Candy",
        "Wing": "Ink",
        "Vents": "Ink",
    }
    for obj in kit:
        if obj.type != "MESH":
            continue
        start = len(verts)
        verts.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
        for f in obj.data.polygons:
            key = obj.data.materials[f.material_index].name
            faces.append([start + i for i in f.vertices])
            paintable = key in {"Candy", "Fairing", "Rim", "Tip"}
            colors.append([1, 1, 1, 1] if paintable else materials[fixed.get(key, key)].diffuse_color[:])
            accents.append(int(paintable))
    paint("PackFill", "ffffff")
    paint("PackLivery", "ffffff")
    mesh = bpy.data.meshes.new("Rival")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(materials["PackFill"])
    mesh.materials.append(materials["PackLivery"])
    rgb = mesh.color_attributes.new(name="Tint", type="BYTE_COLOR", domain="CORNER")
    for f, pigment, accent in zip(mesh.polygons, colors, accents):
        f.material_index = accent
        f.use_smooth = True
        for index in f.loop_indices:
            rgb.data[index].color = pigment
    mesh.update()
    rival = bpy.data.objects.new("Rival", mesh)
    scene.collection.objects.link(rival)
    simplify = rival.modifiers.new("Pack distance", "DECIMATE")
    simplify.ratio = 0.155
    simplify.use_collapse_triangulate = True
    kit.append(rival)


def build(path: Path, export: bool) -> None:
    """Run with factory defaults in a dedicated process."""
    factory_names = {"Camera", "Cube", "Light"}
    if bpy.data.filepath or (
        not scene.get("antcart_kit")
        and (bpy.data.is_dirty or set(scene.objects.keys()) != factory_names)
    ):
        raise RuntimeError("Use a dedicated, unsaved Blender session with factory defaults")
    scene["antcart_kit"] = True
    kit.clear()
    materials.clear()
    scene.unit_settings.scale_length = 1
    path.mkdir(parents=True, exist_ok=True)
    for ob in list(scene.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    # The exporter can leave a temporary evaluated mesh with a stale user count.
    for mesh in list(bpy.data.meshes):
        if not bpy.data.user_map(subset=[mesh])[mesh]:
            bpy.data.meshes.remove(mesh)
    for mat in list(bpy.data.materials):
        if not mat.users:
            bpy.data.materials.remove(mat)
    driver(path)
    center_and_fit()
    if not export:
        preview(path)
        return
    pack_lod()
    mystery_box()
    bpy.ops.object.select_all(action="DESELECT")
    for ob in kit:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(path / "kit.glb"),
        use_selection=True,
        export_apply=True,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=True,
        export_format="GLB",
    )


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    build(Path(args[0]), "--export" in args)
