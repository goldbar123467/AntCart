"""Salvage gliders, articulated wing hinges and a snap-out hydro drive.

Use a dedicated Blender 5.3 process. Run the preview first.

    blender --factory-startup -b -P scripts/wings.py -- build/flight --blend build/Flight-Foundry.blend
    blender --factory-startup -b -P scripts/wings.py -- build/flight --export
    npx gltf-transform meshopt build/flight/wings.glb public/assets/karts/wings.glb --level high

Blender +Y points forward. All pivots are in metres. The preview runs at
60 Hz, 15 frames per wing deployment and 6 per impeller deployment.
"""

import sys
from math import cos, pi, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import foundry as lineup
import kit as k
from foundry_parts import SIDES, Y, block, bolt, disk, finish, pipe
from kit import blade, part, ring, tube

scene = k.scene
# Half-width, fore-aft position, height of each existing spoiler or rear hoop.
HINGES = [
    (0.668, -1.051, 1.234),
    (0.706, -0.959, 1.132),
    (0.321, -0.766, 0.947),
    (0.408, -0.559, 1.019),
    (0.626, -0.686, 0.767),
]
ACCENTS = ["Candy", "Sakura", "Scarlet", "Wire", "Heat"]
TIP_X = (2.368, 2.347, 2.266, 2.357, 2.269)
KNUCKLE = 1.385


def point(s, x, depth, rise):
    return Vector((s * x, depth, rise))


def control_surface(i, s, outer, depth, height):
    """Bent sheet-metal on one side, with a short chord behind the folding axis."""

    def p(x, y, z=0.0):
        return point(s, x, y + depth, z + height)

    def skin(mat, coords, d=0.026):
        blade(mat, [p(*c) for c in coords], (0, 0, -d))

    def bar(mat, a, b, r):
        pipe(mat, p(*a), p(*b), r, 6)

    accent = ACCENTS[i]
    x0 = HINGES[i][0]
    if not outer:
        # Compact lugs bolt to the original foil. The second hinge is outboard
        # of the tires. Preserve an open channel around the scarf and feelers.
        pipe("Ink", p(x0, -0.068, -0.114), p(x0, 0.096, -0.014), 0.092, 8)
        disk("Gold", p(x0, 0, 0.025), 0.097, 0.061, n=8)
        bolt(p(x0, 0, 0.071), 0.043)
        skin(
            "Ink",
            [
                (x0, -0.141, -0.019),
                (x0, 0.119, 0.011),
                (1.103, 0.241, 0.092),
                (1.383, 0.134, 0.133),
                (1.383, -0.348, 0.122),
                (1.121, -0.314, 0.054),
            ],
            0.069,
        )
        skin(
            accent,
            [
                (x0 + 0.086, 0.088, 0.03),
                (1.108, 0.218, 0.12),
                (1.377, 0.131, 0.15),
                (1.356, -0.136, 0.145),
                (0.972, -0.039, 0.066),
            ],
        )
        bar("Gold", (x0 + 0.03, 0.101, 0.026), (1.121, 0.235, 0.143), 0.025)
        bar("Ink", (1.164, 0.193, 0.177), (1.247, -0.307, 0.152), 0.024)
        bar("Lamp", (x0 + 0.091, -0.18, 0.009), (1.317, -0.336, 0.117), 0.016)
        if i == 0:
            for j in range(3):
                y = -0.202 + j * 0.079
                bar("Gold", (0.899, y + 0.078, 0.103), (1.198, y, 0.165), 0.016)
        elif i == 1:
            disk("Band", p(1.059, -0.071, 0.123), 0.145, 0.022, n=12)
            disk("Ink", p(1.059, -0.071, 0.138), 0.087, 0.023, n=12)
            for n in range(6):
                a = n * tau / 6
                block(
                    "Band",
                    p(1.059 + 0.062 * cos(a), -0.071 + 0.062 * sin(a), 0.156),
                    (0.028, 0.029, 0.026),
                )
        elif i == 2:
            for j in range(3):
                x = 0.712 + j * 0.122
                bar("Band", (x, -0.132, 0.087), (x + 0.097, 0.222, 0.147), 0.022)
                disk("Ember", p(x + 0.094, 0.225, 0.142), 0.045, 0.039, n=8)
        elif i == 3:
            tube(
                "Brass",
                [
                    p(0.603, -0.194, 0.037),
                    p(0.8, 0.101, 0.156),
                    p(1.044, 0.163, 0.155),
                    p(1.32, -0.27, 0.16),
                ],
                0.031,
                6,
            )
        else:
            block("Ink", p(1.032, 0.02, 0.108), (0.278, 0.263, 0.061), (0, -s * 0.184, 0.248 * s))
            for j in range(3):
                x = 0.896 + j * 0.102
                bar("Candy", (x, -0.083, 0.153), (x + 0.068, 0.124, 0.195), 0.026)
        pipe("Ink", p(KNUCKLE, -0.347, 0.131), p(KNUCKLE, 0.139, 0.131), 0.056)
        pipe("Chrome", p(KNUCKLE, -0.159, 0.131), p(KNUCKLE, 0.097, 0.131), 0.061)
        bolt(p(KNUCKLE, -0.361, 0.131), 0.053, Y)
        return
    tip = TIP_X[i]
    # Outer panels are deliberately mismatched. Each reuses the raw material
    # that drives its matching floor chassis.
    if i == 0:
        skin(
            "Night",
            [
                (1.386, 0.125, 0.134),
                (2.316, -0.039, 0.337),
                (2.227, -0.474, 0.304),
                (1.386, -0.338, 0.122),
            ],
            0.074,
        )
        for n in range(3):
            y = 0.093 - 0.161 * n
            end = tip - 0.119 * n
            skin(
                "Gold",
                [
                    (1.411, y, 0.175),
                    (end, y - 0.134, 0.368),
                    (end - 0.049, y - 0.199, 0.353),
                    (1.451, y - 0.062, 0.178),
                ],
            )
            bar("Chrome", (1.448, y - 0.057, 0.169), (end - 0.042, y - 0.195, 0.351), 0.014)
        skin(
            accent,
            [
                (1.391, -0.303, 0.153),
                (2.151, -0.433, 0.347),
                (2.039, -0.559, 0.298),
                (1.446, -0.401, 0.128),
            ],
        )
        for j in range(4):
            x = 1.573 + j * 0.113
            block(
                "Ink",
                p(x, -0.477 + j * 0.011, 0.199 + 0.025 * j),
                (0.044, 0.196, 0.031),
                (0, -0.21 * s, -0.53 * s),
            )
        if s > 0:
            skin(
                "Candy",
                [
                    (2.102, -0.398, 0.33),
                    (tip, -0.153, 0.356),
                    (tip - 0.084, -0.557, 0.672),
                    (2.044, -0.481, 0.387),
                ],
                0.043,
            )
    elif i == 1:
        skin(
            "Sakura",
            [
                (1.379, 0.121, 0.117),
                (2.075, 0.079, 0.224),
                (tip, -0.244, 0.28),
                (2.125, -0.561, 0.271),
                (1.379, -0.341, 0.119),
            ],
            0.051,
        )
        skin(
            "Band",
            [
                (1.401, 0.068, 0.151),
                (2.074, 0.046, 0.244),
                (2.185, -0.064, 0.274),
                (1.863, -0.136, 0.224),
                (1.446, -0.12, 0.155),
            ],
        )
        for j in range(4):
            x = 1.459 + j * 0.121
            bar("Ink", (x, -0.046, 0.174 + 0.017 * j), (x + 0.058, 0.037, 0.184 + 0.017 * j), 0.027)
        disk("Ink", p(1.916, -0.264, 0.246), 0.207, 0.048, n=14)
        ring("Band", p(1.916, -0.264, 0.274), 0.151, 0.028, n=14)
        disk("Chrome", p(1.916, -0.264, 0.277), 0.067, 0.022, n=8)
        tube(
            "Ink.Tar",
            [
                p(1.749, -0.271, 0.283),
                p(1.594, -0.472, 0.249),
                p(1.711, -0.593, 0.322),
                p(2.007, -0.655, 0.287),
                p(2.208, -0.509, 0.298),
                p(tip, -0.24, 0.313),
            ],
            0.029,
            5,
        )
        if s < 0:
            skin(
                "Band",
                [
                    (2.083, 0.034, 0.255),
                    (2.142, -0.081, 0.282),
                    (2.285, 0.007, 0.522),
                    (2.19, 0.043, 0.466),
                ],
            )
    elif i == 2:
        skin(
            "Scarlet",
            [(1.385, 0.126, 0.138), (tip, 0.231, 0.271), (2.102, -0.162, 0.236), (1.381, -0.365, 0.125)],
            0.051,
        )
        skin(
            "Band",
            [
                (1.38, -0.124, 0.14),
                (2.097, -0.034, 0.267),
                (2.198, -0.457, 0.289),
                (1.437, -0.416, 0.152),
            ],
            0.041,
        )
        for j in range(5):
            x = 1.47 + j * 0.142
            end = (x + 0.173, -0.522 - 0.092 * (j % 3), 0.224 + 0.029 * j)
            bar("Ink", (x, 0.064, 0.177 + 0.031 * j), end, 0.058)
            bar(
                "Wire" if (j + s) % 3 else "Chrome",
                (x + 0.018, 0.05, 0.218 + 0.031 * j),
                (end[0] + 0.004, end[1], end[2] + 0.039),
                0.031,
            )
            disk("Spark" if j % 2 else "Ember", p(*end), 0.066, 0.092, n=7)
        if s > 0:
            skin(
                "Spark",
                [
                    (2.035, -0.482, 0.261),
                    (2.208, -0.536, 0.26),
                    (2.288, -0.563, 0.559),
                    (2.109, -0.543, 0.405),
                ],
            )
    elif i == 3:
        # Inset kite membrane bound to a large, bent wire loop.
        outline = [
            (1.383, 0.129, 0.12),
            (1.73, 0.199, 0.221),
            (tip, -0.122, 0.352),
            (2.091, -0.589, 0.253),
            (1.382, -0.331, 0.121),
        ]
        skin("Carbon", outline, 0.023)
        tube("Wire", [p(*c) for c in outline + [outline[0]]], 0.048, 7)
        skin(
            "Tape",
            [(1.429, 0.072, 0.17), (1.669, 0.123, 0.254), (2.214, -0.129, 0.341), (1.862, -0.176, 0.27)],
        )
        for j in range(4):
            x = 1.512 + j * 0.164
            bar("Gold", (x, -0.205, 0.205 + 0.029 * j), (x + 0.038, -0.069, 0.213 + 0.028 * j), 0.015)
        tube(
            "Brass",
            [p(1.521, -0.398, 0.166), p(1.886, -0.537, 0.219), p(2.106, -0.486, 0.296)],
            0.056,
            8,
        )
        if s < 0:
            tube(
                "Wire",
                [
                    p(1.689, 0.184, 0.236),
                    p(1.901, 0.088, 0.491),
                    p(2.101, -0.05, 0.511),
                    p(2.287, -0.106, 0.352),
                ],
                0.034,
                6,
            )
    else:
        skin(
            "Ink",
            [
                (1.388, 0.127, 0.135),
                (1.864, 0.263, 0.182),
                (tip, 0.097, 0.296),
                (2.229, -0.507, 0.322),
                (1.443, -0.453, 0.146),
            ],
            0.099,
        )
        skin(
            "Heat",
            [
                (1.438, -0.146, 0.189),
                (2.201, -0.104, 0.341),
                (2.219, -0.408, 0.356),
                (1.403, -0.32, 0.153),
            ],
        )
        bar("Chrome", (1.445, 0.127, 0.149), (1.878, 0.253, 0.209), 0.056)
        bar("Gold", (1.448, -0.409, 0.151), (2.191, -0.471, 0.347), 0.048)
        for j in range(3):
            x = 1.53 + j * 0.164
            skin(
                "Candy",
                [
                    (x, -0.33, 0.215 + 0.034 * j),
                    (x + 0.105, -0.351, 0.234 + 0.034 * j),
                    (x + 0.198, 0.025, 0.244 + 0.034 * j),
                    (x + 0.097, 0.047, 0.225 + 0.034 * j),
                ],
            )
        height = 0.662 if s > 0 else 0.376
        tube(
            "Gold",
            [
                p(2.167, 0.11, 0.299),
                p(2.241, 0.099, height - 0.053),
                p(2.236, -0.261, height),
                p(2.203, -0.396, height - 0.036),
                p(2.147, -0.391, 0.306),
            ],
            0.028,
            7,
        )
    # A lens and a marker at the aerodynamic tip are shared by all silhouettes.
    lamp = p(tip, -0.116, 0.312)
    pipe("Ink", lamp + Vector((-s * 0.213, 0.015, -0.039)), lamp, 0.059)
    disk("Lamp", lamp, 0.055, 0.081, Y, 10)


def glider(i):
    x, y, z = HINGES[i]
    for s in SIDES:
        name = f"Foil{i}" + ("L" if s < 0 else "R")
        wing = part(name, (s * x, y, z))
        control_surface(i, s, False, y, z)
        finish(wing, 0.012)
        flap = part(name + "Tip", (s * KNUCKLE, y - 0.082, z + 0.132), wing)
        control_surface(i, s, True, y, z)
        finish(flap, 0.012)
        lamp = Vector((s * TIP_X[i], y - 0.116, z + 0.312)) - flap.matrix_world.translation
        flap["trail"] = [lamp.x, lamp.z, -lamp.y]
        for obj in (wing, flap):
            obj["socket"] = [obj.location.x, obj.location.z, -obj.location.y]


def hydro():
    # A cartridge-bearing pocket fan with a crimped bottle seal and a chipped
    # fourth blade. Spin is about -Y in Blender, +Z in the engine.
    y = -1.505
    z = 0.512
    obj = part("Hydro", (0, y, z))
    pipe("Ink", (0, -1.032, z), (0, y, z), 0.077, 10)
    pipe("Gold", (0, -1.204, z), (0, -1.436, z), 0.116, 10)
    disk("Ink", (0, y, z), 0.116, 0.179, Y, 16)
    ring("Lamp", (0, y - 0.113, z), 0.096, 0.011, Y, 16)
    disk("Brass", (0, y - 0.107, z), 0.074, 0.044, Y, 12)
    bolt((0, y - 0.138, z), 0.041, Y)
    for j in range(4):
        a = j * pi / 2

        def rotor(r, t, d, a=a):
            return (r * cos(a) - t * sin(a), y + d, z + r * sin(a) + t * cos(a))

        reach = 0.35 if j != 3 else 0.299
        blade(
            "Blue" if j % 2 else "Patina",
            [
                rotor(*c)
                for c in [
                    (0.066, 0, 0),
                    (0.167, -0.138, 0.009),
                    (reach, -0.094, 0.047),
                    (reach + 0.012, 0.067, -0.023),
                    (0.132, 0.082, -0.029),
                ]
            ],
            (0, 0.033, 0),
        )
        blade(
            "Lamp",
            [
                rotor(*c)
                for c in [
                    (reach - 0.041, -0.097, 0.022),
                    (reach, -0.085, 0.031),
                    (reach + 0.014, 0.067, -0.056),
                    (reach - 0.041, 0.066, -0.052),
                ]
            ],
            (0, 0.01, 0),
        )
        blade(
            "Ivory",
            [
                rotor(*c)
                for c in [
                    (0.129, 0.034, -0.056),
                    (0.196, -0.065, -0.039),
                    (0.28, -0.066, -0.023),
                    (0.202, -0.031, -0.043),
                ]
            ],
            (0, 0.011, 0),
        )
    finish(obj, 0.009)
    obj["socket"] = [0, z, -y]
    return obj


def rig_pose(wing, s, fraction):
    # Root folds aft, outer panel counter-folds over the root.
    inner = 1 - min(1, fraction / 0.69)
    outer = 1 - max(0, min(1, (fraction - 0.21) / 0.79))
    inner = inner * inner * (3 - 2 * inner)
    outer = outer * outer * (3 - 2 * outer)
    wing.rotation_mode = "ZYX"
    wing.rotation_euler = (0, -s * 0.369 * inner, -s * 1.347 * inner)
    flap = wing.children[0]
    flap.rotation_mode = "ZYX"
    flap.rotation_euler = (0, s * 0.294 * outer, s * 2.934 * outer)
    for segment in (wing, flap):
        segment.keyframe_insert("rotation_euler")


def setup_preview(path, blend, drivers, cars, fan):
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.fps = 60
    scene.frame_start = 1
    scene.frame_end = 90
    scene.render.image_settings.file_format = "PNG"
    scene.render.resolution_percentage = 100
    scene.eevee.taa_render_samples = 8
    scene.view_settings.view_transform = "Standard"
    scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.182, 0.221, 0.409, 1)
    bpy.ops.object.light_add(type="SUN", location=(2, 3, 5))
    sun = bpy.context.object
    sun.rotation_euler = Vector((-2, -2, -4)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 3.6
    sun.data.use_shadow = False
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    scene.camera = cam
    cam.data.type = "ORTHO"
    k.cel_preview()

    def clone(node, parent):
        copy = node.copy()
        copy.animation_data_clear()
        scene.collection.objects.link(copy)
        copy.parent = parent
        for child in node.children:
            clone(child, copy)
        return copy

    for i, car in enumerate(cars):
        clone(drivers[[0, 3, 2, 1, 1][i]], car)
        if i:
            clone(bpy.data.objects["Steering"], car)
        car.location.x = (i - 2) * 5.03
        rotor = fan if i == 0 else clone(fan, car)
        rotor.parent = car
        for s in SIDES:
            foil = bpy.data.objects[f"Foil{i}" + ("L" if s < 0 else "R")]
            foil.parent = car
            for n in range(16):
                for t in (n + 1, 51 - n):
                    scene.frame_set(t)
                    rig_pose(foil, s, n / 15)
            for piece in (foil, *foil.children):
                for frame, hidden in [(1, True), (2, False), (50, False), (51, True), (90, True)]:
                    piece.hide_render = piece.hide_viewport = hidden
                    piece.keyframe_insert("hide_render", frame=frame)
                    piece.keyframe_insert("hide_viewport", frame=frame)
        for t in [1, *range(55, 90), 90]:
            v = min(1, max(0, (t - 55) / 6), max(0, (90 - t) / 9))
            rotor.location.y = -1.505 + 0.413 * (1 - v * v * (3 - 2 * v))
            rotor.rotation_euler.y = -max(0, t - 55) * 0.527
            rotor.hide_render = rotor.hide_viewport = v == 0
            for prop in ("location", "rotation_euler", "hide_render", "hide_viewport"):
                rotor.keyframe_insert(prop, frame=t)
    keep = set(cars)
    for car in cars:
        for child in car.children_recursive:
            keep.add(child)
        group = bpy.data.collections.new(car.name + " flight rig")
        scene.collection.children.link(group)
        for child in [car, *car.children_recursive]:
            scene.collection.objects.unlink(child)
            group.objects.link(child)
    for ob in list(scene.objects):
        if ob.type == "MESH" and ob not in keep:
            bpy.data.objects.remove(ob, do_unlink=True)

    def render(tag, xyz, target, size, w, h, frame):
        scene.frame_set(frame)
        cam.location = xyz
        cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = size
        scene.render.resolution_x = w
        scene.render.resolution_y = h
        scene.render.filepath = str(path / (tag + ".png"))
        bpy.ops.render.render(write_still=True)

    render("fanning", (0, -12, 8), (0, -0.066, 0.891), 25.68, 2460, 369, 9)
    render("water", (0, -12, 4.2), (0, -0.05, 0.87), 24.18, 2460, 315, 73)
    render("gliders", (0, 13, 9.8), (0, -0.15, 0.8), 25.64, 2560, 376, 25)
    render("trailing", (0, -13, 7.6), (0, -0.22, 0.829), 25.64, 2560, 386, 25)
    if blend:
        for area in [a for screen in bpy.data.screens for a in screen.areas if a.type == "VIEW_3D"]:
            area.spaces.active.region_3d.view_distance = 17.2
            area.spaces.active.region_3d.view_rotation = cam.rotation_euler.to_quaternion()
            area.spaces.active.region_3d.view_location = (0, -0.15, 0.75)
            area.spaces.active.shading.color_type = "MATERIAL"
        for label, frame in [
            ("Air start", 1),
            ("Lock", 16),
            ("Stow", 36),
            ("Touchdown", 51),
            ("Prop", 55),
            ("Dive", 61),
            ("Dry", 90),
        ]:
            scene.timeline_markers.new(label, frame=frame)
        for filename in [
            "wings.py",
            "foundry.py",
            "foundry_parts.py",
            "kit.py",
            "inkform.py",
            "racers.py",
            "foundry_mechanic.py",
            "foundry_armory.py",
        ]:
            bpy.data.texts.load(str(Path(__file__).parent / filename), internal=True)
        bpy.ops.object.select_all(action="DESELECT")
        bpy.ops.file.pack_all()
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True)


def pack(path, models):
    # Evaluate the Solidify ink first. Fold fixed colors into a single vertex
    # stream per hinge, including the backface-culled inverted hull. Runtime
    # renders one draw per articulated piece, independent of its paint count.
    k.paint("Aqua.Foil", "ffffff")
    palette = k.materials["Aqua.Foil"]
    palette.use_backface_culling = True
    bpy.ops.object.select_all(action="DESELECT")
    for ob in models:
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier=ob.modifiers[0].name)
        mesh = ob.data
        paint = mesh.color_attributes.new(name="Enamel", type="BYTE_COLOR", domain="CORNER")
        for face in mesh.polygons:
            color = mesh.materials[face.material_index].diffuse_color[:]
            for loop in face.loop_indices:
                paint.data[loop].color = color
            face.material_index = 0
        mesh.materials.clear()
        mesh.materials.append(palette)
        mesh.update()
        ob.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(path / "wings.glb"),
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
    path.mkdir(parents=True, exist_ok=True)
    if (
        not bpy.app.background
        or bpy.data.filepath
        or set(scene.objects.keys()) != {"Camera", "Cube", "Light"}
    ):
        raise RuntimeError("Requires a fresh factory-default background session")
    for ob in list(scene.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    drivers, cars, _, distant = lineup.modules()
    for ob in distant:
        bpy.data.objects.remove(ob, do_unlink=True)
    first = len(k.kit)
    for i in range(5):
        glider(i)
    fan = hydro()
    if "--export" in args:
        pack(path, k.kit[first:])
    else:
        setup_preview(
            path,
            Path(args[args.index("--blend") + 1]).resolve() if "--blend" in args else None,
            drivers,
            cars,
            fan,
        )
