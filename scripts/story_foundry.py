"""Tab 13 courier broadcast kit. Blender 5.3, 1 m units, front along -Y.

In a factory-default Blender, run from the checkout root:
  blender -b --factory-startup --offline-mode -P scripts/story_foundry.py -- test-results/story
  node scripts/story-pack.mjs test-results/story/broadcast.glb

The source file keeps its weighted ink modifiers. Only the exported copies
bake them. Rear sockets face +Z in Three, where the racer drives toward -Z.
"""

import os
import sys
from math import cos, pi, sin, tau
from pathlib import Path

import bpy
from mathutils import Euler, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kit as k
from kit import blade, tube

PALETTE = {
    "Outline": "100923", "Ink": "18122f", "Carbon": "393063",
    "Rim": "7161ab", "Scarlet.FM": "fe1849", "Scarlet": "9d1344",
    "Chrome": "a1b5ee", "Gold": "ffaf1d", "Heat": "ff561a",
    "Lamp": "50f8ff", "Ivory": "fff7da", "Spark": "ffffff",
    "Lime": "c8ff2d", "Tint": "20adff",
}
SIDES = (-1, 1)
ZERO = (0, 0, 0)
Y = (pi / 2, 0, 0)
X = (0, pi / 2, 0)


def body(name: str, pivot=ZERO):
    ob = k.part(name, pivot)
    ob["socket"] = (pivot[0], pivot[2], -pivot[1])
    return ob


def finish(ob, stroke: float):
    k.seal(ob)
    ob.modifiers[-1].thickness = -stroke
    for face in ob.data.polygons:
        face.use_smooth = False


def box(mat, c, size, rot=ZERO, bevel=0):
    """Chamfer the four corners of a faceplate, extrude along local Y."""
    w, d, h = (span / 2 for span in size)
    b = min(bevel, w * 0.9, h * 0.9)
    pts = [(-w, -h), (w, -h), (w, h), (-w, h)]
    if b:
        pts = [(-w+b, -h), (w-b, -h), (w, -h+b), (w, h-b),
               (w-b, h), (-w+b, h), (-w, h-b), (-w, -h+b)]
    turn = Euler(rot).to_matrix()
    blade(mat, [Vector(c) + turn @ Vector((x, -d, z)) for x, z in pts],
          turn @ Vector((0, 2*d, 0)))


def disc(mat, c, r, d, rot=Y, n=16, bore=0):
    """Turned washers with real open bores, in local Z before rotation."""
    center = Vector(c)
    turn = Euler(rot).to_matrix()

    def circle(z, rad):
        return [center + turn @ Vector((rad*cos(tau*i/n), rad*sin(tau*i/n), z))
                for i in range(n)]

    a, b = -d / 2, d / 2
    k.surface(mat, [circle(a, bore), circle(a, r), circle(b, r),
                    circle(b, bore), circle(a, bore)] if bore else
              [circle(a, 0), circle(a, r), circle(b, r), circle(b, 0)])


def mark(mat, y, poly, depth=0.006):
    blade(mat, [(x, y, z) for x, z in poly], (0, depth, 0))


def rivet(x, y, z, r=0.038, rot=0.37):
    disc("Ink", (x, y, z), r, 0.017, n=10)
    disc("Chrome", (x, y-0.013, z), r*0.73, 0.015, n=8)
    box("Ink", (x, y-0.022, z), (r*1.24, 0.007, r*0.24), (0, rot, 0))


def thirteen(x, y, z, s, mat):
    """The racing tab number, sheared on a cut adhesive stencil."""
    for x1, z1, x2, z2 in [
        (-0.47, 0.23, -0.35, 0.46), (-0.35, -0.46, -0.15, 0.46),
        (0.01, 0.26, 0.33, 0.46), (0.33, -0.46, 0.53, 0.46),
        (0.05, -0.08, 0.33, 0.09), (0.01, -0.46, 0.33, -0.26),
    ]:
        mark(mat, y, [(x+s*(u+0.21*v), z+abs(s)*v) for u, v in
                      [(x1, z1), (x1, z2), (x2, z2), (x2, z1)]], abs(s)*0.045)


def ant_stamp(x, y, z, r, mat):
    """Sharp mask and broken antennae. Also punched into the rivet prize."""
    mask = [(0, -0.71), (0.65, -0.28), (0.79, 0.33), (0, 0.5), (-0.79, 0.33), (-0.65, -0.28)]
    mark(mat, y, [(x+r*u, z+r*v) for u, v in mask], r*0.065)
    for side in SIDES:
        def stamp(tint, offset, points):
            mark(tint, y+r*offset, [(x+side*r*u, z+r*v) for u, v in points], r*0.065)
        stamp(mat, 0.012, [(0.37, 0.4), (0.48, 0.93), (0.77, 1), (0.52, 0.32)])
        stamp("Ink", -0.06, [(0, -0.19), (0.79, 0.19), (0.55, -0.25), (0.1, -0.38)])
        stamp("Spark", -0.10, [(0.14, -0.22), (0.55, 0.008), (0.42, -0.18)])


def cassette():
    deck = body("Deck")
    box("Ink", ZERO, (2.23, 0.325, 1.38), bevel=0.087)
    box("Scarlet.FM", (0, -0.114, 0), (2.18, 0.155, 1.33), bevel=0.071)
    box("Scarlet", (0, 0.114, 0), (2.18, 0.155, 1.33), bevel=0.071)
    box("Ink", (0, -0.192, 0.077), (1.934, 0.028, 0.997), bevel=0.057)
    box("Ivory", (0, -0.219, 0.082), (1.859, 0.035, 0.939), bevel=0.053)
    box("Ink", (0, -0.241, 0.015), (1.572, 0.028, 0.564), bevel=0.115)
    box("Rim", (0, -0.262, 0.04), (0.457, 0.016, 0.277), bevel=0.038)
    box("Ink", (0, -0.278, 0.04), (0.416, 0.017, 0.223), bevel=0.027)
    for i in range(9):
        x = (i-4)*0.041
        box("Lamp" if i % 3 == 1 else "Scarlet.FM", (x, -0.29, 0.034),
            (0.021, 0.019, 0.044+0.097*abs(sin(2.03*i+0.66))))
    # Scratched ink, speed ticks and an off-register broadcast stripe.
    mark("Scarlet.FM", -0.247, [(-0.903, 0.5), (0.568, 0.5), (0.461, 0.339), (-0.903, 0.339)])
    mark("Ink", -0.256, [(-0.903, 0.42), (0.302, 0.45), (0.216, 0.356), (-0.903, 0.356)])
    for i in range(4):
        x = 0.111 - 0.093*i
        mark("Ivory", -0.267, [(x, 0.461), (x+0.046, 0.461), (x-0.042, 0.355), (x-0.088, 0.355)])
    thirteen(0.717, -0.25, 0.426, 0.221, "Ink")
    for side in SIDES:
        x = side*0.482
        disc("Chrome", (x, -0.255, 0.017), 0.237, 0.04, n=32)
        disc("Ink", (x, -0.278, 0.017), 0.216, 0.019, n=32)
        for j in range(6):
            box("Scarlet", (side*1.019, -0.201, 0.231-j*0.087), (0.086, 0.029, 0.032))
        for dz in [-0.572, 0.572]:
            rivet(1.011*side, -0.208, dz, 0.046, 0.65*side+dz)
        # The pen nib antennae are bent like a courier's spent staples.
        path = [(side*0.619, 0, 0.573), (side*0.803, 0, 0.799),
                (side*1.2, 0, 0.914)]
        tube("Ink", path, [0.054, 0.041, 0.024], 7)
        tube("Lamp", [Vector(path[1]).lerp(Vector(path[2]), 0.55), path[2]], [0.057, 0.052], 7)
        disc("Lamp", path[2], 0.054, 0.075, n=8)
        for j in range(3):
            box("Gold" if j == 0 else "Ivory", (side*(0.873+0.061*j), -0.2, -0.57),
                (0.028, 0.018, 0.095), (0, -side*0.26, 0))
    # Nine punch stations. The registration key is divided into three cups.
    mark("Ink", -0.239, [(-0.812, -0.661), (-0.733, -0.418),
                          (0.733, -0.418), (0.812, -0.661)], 0.084)
    for i in range(9):
        x = (i-4)*0.14+(i//3-1)*0.072
        disc("Rim", (x, -0.248, -0.54), 0.055, 0.023, n=8, bore=0.034)
    # Rear-side mirrored label and write-protect gaps.
    box("Carbon", (0, 0.206, 0.041), (1.875, 0.037, 1.004), bevel=0.085)
    for side in SIDES:
        x = side*0.482
        disc("Ink", (x, 0.232, 0.017), 0.251, 0.044, n=24)
        disc("Gold", (x, 0.25, 0.017), 0.177, 0.024, n=16, bore=0.135)
        for j in range(6):
            y = j*pi/3
            box("Chrome", (x+0.128*cos(y), 0.268, 0.017+0.128*sin(y)),
                (0.078, 0.031, 0.036), (0, -y, 0))
        box("Ink", (side*0.828, 0, 0.672), (0.243, 0.168, 0.065))
        box("Gold", (side*0.828, 0, 0.711), (0.178, 0.117, 0.015))
    mark("Scarlet.FM", 0.238, [(-0.799, 0.457), (0.81, 0.457), (0.72, 0.338), (-0.705, 0.338)])
    thirteen(0, 0.256, 0.018, -0.284, "Ivory")
    for i in range(12):
        box("Lamp" if i % 4 == 0 else "Rim", ((i-6)*0.115, 0.238, -0.325),
            (0.038, 0.026, 0.081), (0, 0.36, 0))
    finish(deck, 0.024)

    spool = body("Spool")
    disc("Scarlet.FM", ZERO, 0.193, 0.044, n=28, bore=0.125)
    disc("Ivory", (0, -0.036, 0), 0.172, 0.054, n=24, bore=0.131)
    for i in range(6):
        a = tau*i/6
        box("Lamp" if i == 0 else "Ivory", (0.115*cos(a), -0.03, 0.115*sin(a)),
            (0.075, 0.047, 0.046), (0, -a, 0))
    finish(spool, 0.008)

    punch = body("Punch")
    disc("Lime", ZERO, 0.048, 0.024, n=8)
    box("Ivory", (-0.013, -0.015, 0.014), (0.023, 0.006, 0.011), (0, -0.36, 0))
    finish(punch, 0.005)


def parcel():
    tray = body("Tray")
    box("Scarlet", (0, 0, -0.187), (1.64, 0.923, 0.122), bevel=0.042)
    box("Carbon", (0, 0, -0.105), (1.5, 0.83, 0.067), bevel=0.025)
    for side in SIDES:
        box("Ivory", (0, side*0.44, 0), (1.61, 0.082, 0.362), bevel=0.018)
        box("Scarlet.FM", (side*0.79, 0, -0.008), (0.073, 0.899, 0.395))
        box("Ink", (side*0.832, 0, -0.016), (0.021, 0.785, 0.21))
        for j in range(10):
            box("Rim", (side*0.847, -0.334+j*0.074, -0.017), (0.014, 0.023, 0.154),
                (0.397, 0, 0))
        disc("Gold", (side*0.463, 0.42, 0.187), 0.067, 0.407, X, 10)
        for j in range(5):
            x = side*(0.31+0.091*j)
            box("Ink" if j % 2 else "Heat", (x, -0.487, -0.01),
                (0.042, 0.02, 0.229), (0, 0.32, 0))
    box("Ink", ZERO, (1.284, 0.658, 0.066), bevel=0.032)
    box("Gold", (0, -0.49, -0.001), (0.366, 0.07, 0.313), bevel=0.025)
    thirteen(0, -0.534, 0, 0.228, "Ink")
    # A torn-off corner still has three matches held by the packing clips.
    for side in SIDES:
        for j in range(3):
            x = side*(0.534+j*0.082)
            box("Ivory", (x, -0.031, 0.079), (0.053, 0.521, 0.049))
            disc("Scarlet.FM", (x, 0.238, 0.079), 0.038, 0.111, n=8)
        box("Gold", (side*0.616, -0.118, 0.107), (0.278, 0.081, 0.031))
    finish(tray, 0.016)

    lid = body("Lid", (0, 0.42, 0.187))
    box("Ink", (0, 0, 0.227), (1.694, 0.974, 0.106), bevel=0.032)
    box("Scarlet.FM", (0, 0, 0.299), (1.645, 0.962, 0.079), bevel=0.018)
    box("Ivory", (0, 0, 0.346), (1.474, 0.025, 0.802), Y, 0.076)
    box("Ink", (0, 0, 0.369), (1.37, 0.023, 0.698), Y, 0.064)
    box("Gold", (0, 0, 0.381), (0.393, 0.022, 0.955), Y)
    for s in SIDES:
        for j in range(3):
            box("Lamp" if j == 0 else "Ivory", (s*(0.423+0.095*j), 0, 0.391),
                (0.052, 0.461, 0.016), (0, 0, -0.37))
        disc("Chrome", (s*0.176, 0.42, 0.187), 0.047, 0.304, X, 10)
        # The inside has a split broadcast crest, visible once opened.
        box("Scarlet", (s*0.424, 0.012, 0.161), (0.704, 0.752, 0.029))
        for j in range(4):
            box("Gold" if j % 2 else "Ivory", (s*(0.371+j*0.089), 0.034, 0.136),
                (0.058, 0.43-j*0.055, 0.019), (0, 0, -s*0.4))
    disc("Scarlet", (0, 0, 0.411), 0.316, 0.055, ZERO, 13)
    disc("Scarlet.FM", (0, 0, 0.462), 0.291, 0.064, ZERO, 13)
    disc("Gold", (0, 0, 0.494), 0.233, 0.018, ZERO, 18, 0.216)
    for i in range(10):
        a = tau*i/10
        disc("Scarlet.FM", (0.274*cos(a), 0.274*sin(a), 0.452),
             0.046+0.018*sin(4*a), 0.064, ZERO, 7)
    # The postal wax bears Tick's mask.
    start = len(k.verts)
    ant_stamp(0, -0.51, 0, 0.191, "Ivory")
    for i in range(start, len(k.verts)):
        k.verts[i] = Euler((-pi/2, 0, 0)).to_matrix() @ (k.verts[i]+k.origin) - k.origin
    finish(lid, 0.012)


def badge():
    token = body("Badge13")
    disc("Gold", ZERO, 0.425, 0.128, n=12)
    disc("Ink", (0, -0.063, 0), 0.371, 0.049, n=12)
    disc("Tint", (0, -0.091, 0), 0.336, 0.021, n=12)
    disc("Tint", (0, 0.072, 0), 0.354, 0.033, n=12)
    ant_stamp(0, -0.118, 0, 0.301, "Ivory")
    thirteen(0, 0.105, 0, -0.435, "Ink")
    for side in SIDES:
        mark("Tint", -0.045, [(side*0.244, 0.264), (side*0.728, 0.381),
                              (side*0.567, 0.107), (side*0.281, -0.084)], 0.112)
        mark("Tint", -0.031, [(side*0.299, -0.094), (side*0.621, 0.083),
                              (side*0.483, -0.206), (side*0.253, -0.302)], 0.096)
        mark("Spark", -0.061, [(side*0.422, 0.264), (side*0.644, 0.314),
                               (side*0.548, 0.193)])
    finish(token, 0.023)

    crest = body("BentCrown")
    for side in SIDES:
        tube("Gold", [(0, 0, 0.329), (side*0.248, 0, 0.526),
                      (side*0.421, 0, 0.511), (side*0.467, 0, 0.721)], 0.041, 6)
        disc("Lamp", (side*0.468, 0, 0.729), 0.075, 0.081, n=6)
        mark("Gold", -0.058, [(side*0.277, 0.286), (side*0.319, 0.591),
                              (0, 0.419), (0, 0.371)], 0.091)
    mark("Gold", -0.062, [(-0.099, 0.443), (0, 0.689), (0.099, 0.443), (0, 0.357)], 0.132)
    finish(crest, 0.019)


def upgrades():
    mount = body("Bracket")
    box("Ink", (0, 0, 0), (0.261, 0.273, 0.271), bevel=0.031)
    box("Carbon", (0, 0, 0), (0.234, 0.311, 0.208), bevel=0.047)
    box("Rim", (0, 0, 0.022), (0.208, 0.324, 0.077), bevel=0.026)
    for x in SIDES:
        rivet(x*0.077, -0.17, 0.022, 0.023)
        for i in range(3):
            box("Chrome" if i < 2 else "Gold", (x*0.132, (i-1)*0.068, -0.006),
                (0.009, 0.026, 0.117), (0.33, 0, 0))
    finish(mount, 0.006)

    motor = body("Motor")
    disc("Scarlet.FM", ZERO, 0.089, 0.289, n=10)
    disc("Chrome", (0, -0.134, 0), 0.098, 0.079, n=12)
    disc("Ink", (0, -0.184, 0), 0.083, 0.03, n=12)
    disc("Lamp", (0, -0.207, 0), 0.076, 0.019, n=12, bore=0.047)
    # Ballpoint clicker and exposed copper winding.
    disc("Gold", (0, -0.218, 0), 0.043, 0.052, n=10)
    disc("Scarlet", (0, -0.243, 0), 0.035, 0.014, n=10)
    disc("Ink", (0, 0.142, 0), 0.09, 0.042, n=12)
    disc("Gold", (0, 0.192, 0), 0.038, 0.073, n=8)
    for j in range(4):
        disc("Gold" if j != 3 else "Chrome", (0, 0.014+j*0.027, 0), 0.096, 0.013, n=10)
    for x in SIDES:
        box("Chrome", (x*0.091, -0.052, 0), (0.014, 0.071, 0.028))
    box("Gold", (0, -0.105, 0.092), (0.047, 0.046, 0.059))
    box("Ivory", (0, -0.006, 0.119), (0.043, 0.233, 0.018), (0.066, 0, 0))
    box("Lamp", (0, 0.111, 0.118), (0.041, 0.047, 0.024), (-0.43, 0, 0))
    finish(motor, 0.006)

    patch = body("Patch")
    box("Gold", ZERO, (0.463, 0.188, 0.062), bevel=0.031)
    box("Scarlet.FM", (0, 0, -0.024), (0.469, 0.202, 0.053), bevel=0.022)
    for side in SIDES:
        for i in range(6):
            box("Ink" if i < 4 else "Lamp", ((i-2.5)*0.066, side*0.101, -0.003),
                (0.026, 0.011, 0.052), (0, -0.46, 0))
    box("Ivory", ZERO, (0.424, 0.175, 0.078), bevel=0.037)
    box("Carbon", ZERO, (0.411, 0.141, 0.087), bevel=0.042)
    for i in range(7):
        box("Rim", (0.046*(i-3), 0, -0.053), (0.018, 0.106, 0.019), (0, 0, 0.467))
    finish(patch, 0.005)

    spring = body("Spring")
    disc("Ink", ZERO, 0.13, 0.046, n=16)
    disc("Gold", (0, -0.023, 0), 0.139, 0.031, n=16, bore=0.113)
    disc("Scarlet", (0, -0.025, 0), 0.106, 0.013, n=16)
    points = []
    for i in range(44):
        a = i*tau/15
        r = 0.101-0.00195*i
        points.append((r*cos(a), -0.042, r*sin(a)))
    tube("Lamp", points, 0.009, 5)
    disc("Gold", (0, -0.048, 0), 0.025, 0.046, n=6)
    for side in SIDES:
        box("Chrome", (side*0.146, 0, 0), (0.048, 0.053, 0.083), bevel=0.013)
        rivet(side*0.147, -0.033, 0, 0.024)
    finish(spring, 0.006)


def fresh_collection():
    scene = bpy.context.scene
    if bpy.data.filepath or not (bpy.app.background or scene.get("antcampaign_studio") == os.getpid()):
        raise RuntimeError("Use a separate factory-default Blender process")
    previous = bpy.data.collections.get("Story | Tab 13")
    if previous and previous.get("foundry") == os.getpid():
        assets = list(previous.objects)
        data = {obj.data for obj in assets}
        bpy.data.batch_remove(ids=[*assets, previous, *data, *k.materials.values()])
        k.kit.clear()
        k.materials.clear()
    if set(scene.objects.keys()) != {"Camera", "Cube", "Light"}:
        raise RuntimeError("Expected only the three factory objects")
    for ob in scene.objects:
        ob.hide_render = ob.hide_viewport = True
    stage = bpy.data.collections.new("Story | Tab 13")
    stage["foundry"] = os.getpid()
    scene.collection.children.link(stage)
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1
    return stage


def link_meshes(collection):
    scene = bpy.context.scene
    for ob in k.kit:
        if ob.name not in collection.objects:
            collection.objects.link(ob)
            scene.collection.objects.unlink(ob)


def build(folder: Path):
    collection = fresh_collection()
    folder.mkdir(parents=True, exist_ok=True)
    for name, rgb in PALETTE.items():
        k.paint(name, rgb)
        k.materials[name].use_backface_culling = True
        k.materials[name].use_backface_culling_shadow = True
    cassette()
    parcel()
    badge()
    upgrades()
    link_meshes(collection)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in k.kit:
        if not ob.data.polygons or ob.data.validate():
            raise ValueError(f"Invalid mesh {ob.name}")
        ob.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(folder / "broadcast.glb"), use_selection=True, export_apply=True,
        export_extras=True, export_format="GLB", export_yup=True,
        export_animations=False, export_texcoords=False,
    )
    return collection


def showcase(folder: Path, collection):
    scene = bpy.context.scene
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_percentage = 100
    scene.render.resolution_x, scene.render.resolution_y = 1440, 900
    scene.eevee.taa_render_samples = 32
    scene.render.use_file_extension = True
    models = {ob.name: ob for ob in k.kit}
    deck = models["Deck"]
    deck.location = (-1.05, 0, 1.64)
    deck.rotation_euler = (-0.173, -0.117, 0.21)
    for i, name in enumerate(["Spool"]*2 + ["Punch"]*7):
        ob = models[name]
        if i != 0 and i != 2:
            ob = ob.copy()
            collection.objects.link(ob)
        ob.parent = deck
        if i < 2:
            ob.location = ((i*2-1)*0.482, -0.313, 0.017)
            ob.rotation_euler.y = 0.63*i
        else:
            j = i-2
            ob.location = ((j-4)*0.14+(j//3-1)*0.072, -0.264, -0.54)
    tray = models["Tray"]
    tray.location = (1.245, 0.12, 1.001)
    tray.rotation_euler = (0.244, 0.117, -0.15)
    lid = models["Lid"]
    lid.parent = tray
    lid.rotation_euler.x = -1.85
    token = models["Badge13"]
    token.parent = tray
    token.location = (0, -0.133, 0.643)
    token.rotation_euler = (-0.46, 0, 0.237)
    crown = models["BentCrown"]
    crown.parent = token
    for name, x, angle, scale in [
        ("Motor", -1.38, -1.04, 2.45), ("Patch", -0.069, 0.214, 2.44),
        ("Spring", 1.035, -0.35, 2.28),
    ]:
        ob = models[name]
        ob.location = (x, -0.291, 0.321)
        ob.scale = (scale,)*3
        ob.rotation_euler = (-0.383, -0.127, angle)
    models["Bracket"].hide_render = True
    models["Bracket"].hide_viewport = True
    light = bpy.data.objects.new("Ink key", bpy.data.lights.new("Ink key", "SUN"))
    collection.objects.link(light)
    light.data.energy = 5
    light.data.use_shadow = False
    light.rotation_euler = Vector((-3, 4, -5)).to_track_quat("-Z", "Y").to_euler()
    scene.world.use_nodes = True
    world = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    world.inputs[0].default_value = (0.041, 0.026, 0.112, 1)
    k.cel_preview()
    cam = bpy.data.objects.new("Press lens", bpy.data.cameras.new("Press lens"))
    collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 5.31
    for name, pos in [("rear", (-1.8, 7, 3.43)), ("front", (1.22, -7, 2.24))]:
        cam.location = pos
        cam.rotation_euler = (Vector((0, 0, 1.267))-cam.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(folder / f"foundry-{name}.png")
        bpy.ops.render.render(write_still=True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_perspective = "CAMERA"
                area.spaces.active.shading.color_type = "MATERIAL"
                area.spaces.active.shading.show_backface_culling = True
    bpy.ops.wm.save_as_mainfile(
        filepath=str(folder / "Tab13.blend"), copy=True, compress=True, check_existing=False,
    )


if __name__ == "__main__":
    output = Path(sys.argv[sys.argv.index("--")+1]).resolve()
    showcase(output, build(output))
