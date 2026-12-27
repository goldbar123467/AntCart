"""Small machined parts for the salvage shop. Locations use Blender +Y forward."""

from math import pi

import kit as k
from kit import blade, loft, seal, tube
from mathutils import Euler, Vector

X = (0, pi / 2, 0)
Y = (pi / 2, 0, 0)
SIDES = (-1, 1)


def block(mat, center, size, rot=(0, 0, 0)):
    rotation = Euler(rot).to_matrix()
    width, depth, height = size
    blade(
        mat,
        [
            Vector(center) + rotation @ Vector((i * width * 0.5, j * depth * 0.5, height * 0.5))
            for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        ],
        rotation @ Vector((0, 0, -height)),
    )


def plate(mat, y, points, depth=0.01):
    blade(mat, [(x, y, z) for x, z in points], (0, -depth, 0))


def finish(obj, thickness):
    seal(obj)
    obj.modifiers[-1].thickness = -thickness
    return obj


def disk(mat, c, r, d, rotation=(0, 0, 0), n=16):
    loft(
        mat,
        c,
        [(-d / 2, 0.001, 0.001), (-d / 2, r, r), (d / 2, r, r), (d / 2, 0.001, 0.001)],
        rotation,
        n,
    )


def bolt(center, r, rotation=(0, 0, 0)):
    disk("Gold", center, r, 0.017, rotation, 6)
    disk("Ink", center, r * 0.49, 0.022, rotation, 6)


def pipe(mat, a, b, r, n=8):
    tube(mat, [a, b], r, n)


def zigzag(mat, center, width, height, angle=0):
    rot = Euler((0, angle, 0)).to_matrix()
    for x in SIDES:
        blade(
            mat,
            [
                Vector(center) + rot @ Vector((u * x * width, 0, v * height))
                for u, v in [(0, 0.03), (0.5, 0.45), (0.43, -0.14), (0, -0.44)]
            ],
            (0, -0.008, 0),
        )


def paints():
    k.stock()
    for key, rgb in {
        "Outline": "0a0718",
        "Spark": "ffbb22",
        "Iris.Fire": "fbf9ff",
        "Iris.Soldier": "ffbb12",
        "Wire": "ff7332",
        "Patina": "0dc8b2",
        "Denim": "274485",
        "Lace": "ff1643",
        "Brass": "e7a436",
        "Film": "56219f",
        "Lamp.Spark": "cbffff",
        "Ink.Tar": "11082a",
        "Band": "ffe08b",
        "Tape": "fad252",
        "Blue": "2779ff",
        "Ghost": "b6cafe",
        "Night": "243053",
        "Solar": "ffb01f",
        "Ember": "ee3926",
        "Flame": "f95129",
        "Scarlet": "ff1343",
        "Sakura": "ff3179",
        "Glass": "33deff",
    }.items():
        k.paint(key, rgb)
    for m in k.materials.values():
        m.use_backface_culling = True
        m.use_backface_culling_shadow = True
