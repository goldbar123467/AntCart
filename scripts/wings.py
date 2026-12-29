"""Gliders on two hinges and a snap-out hydro drive, in the racers' clean forms.

Use a dedicated Blender 5.3 process. Run the preview first.

    blender --factory-startup -b -P scripts/wings.py -- build/flight --blend build/Flight-Foundry.blend
    blender --factory-startup -b -P scripts/wings.py -- build/flight --export
    npx gltf-transform meshopt build/flight/wings.glb public/assets/karts/wings.glb --level high

Blender +Y points forward. All pivots are in metres. The preview runs at
60 Hz, 15 frames per wing deployment and 6 per impeller deployment.
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import foundry as lineup
import inkform as f
import kit as k
from inkform import SIDES, ball, begin, finish, lathe, slab, tube
from racers import PAINTS

scene = k.scene
# Half-width, fore-aft position, height of each existing spoiler or rear hoop.
HINGES = [
    (0.668, -1.051, 1.234),
    (0.706, -0.959, 1.132),
    (0.321, -0.766, 0.947),
    (0.408, -0.559, 1.019),
    (0.626, -0.686, 0.767),
]
TIP_X = (2.368, 2.347, 2.266, 2.357, 2.269)
KNUCKLE = 1.385
# Bodywork and trim share the kart's own paints, so a rival's wings take its team
# color and a district paint job covers them too.
BODIES = ["Razor", "Tape", "Flint", "Clip", "Jaw"]


def panel(i, s, outer):
    """One half of a wing. x runs outboard and z is the height over the hinge.

    Every plate is flat from front to back and only climbs outboard. It catches
    the sun as one tone, which is all that survives at the chase camera.
    """
    x0, depth, height = HINGES[i]
    tip = TIP_X[i]
    body, trim = "Body." + BODIES[i], "Trim." + BODIES[i]
    slope = 0.181 / (tip - KNUCKLE) if outer else 0.131 / (KNUCKLE - x0)
    up = Vector((-s * slope, 0, 1)).normalized()

    def p(x, y, z=0.0):
        return Vector((s * x, y + depth, z + height))

    def on(x, y, lift=0.0):
        """A point over the wing's mean plane."""
        rise = 0.131 + (x - KNUCKLE) * slope if outer else (x - x0) * slope
        return p(x, y, rise + lift)

    def plate(mat, outline, thick=0.032, lift=0.0, **kw):
        kw.setdefault("ink", 1.0)
        kw.setdefault("bevel", 0.012)
        slab(mat, [on(x, y, lift) for x, y in outline], up, thick, **kw)

    def decal(mat, outline, lift=0.03):
        plate(mat, outline, 0.012, lift, ink=0, bevel=0)

    if not outer:
        # The root stays clear of the scarf and feelers. The knuckle sits
        # outboard of the tires, so the folded panel misses them.
        plate(body, [(x0, 0.11), (1.10, 0.23), (1.36, 0.14), (1.36, -0.33), (1.10, -0.31), (x0, -0.14)])
        decal("Frame", [(x0 + 0.13, -0.075), (1.30, -0.195), (1.30, -0.275), (1.10, -0.255), (x0 + 0.13, -0.13)])
        lathe("Steel", p(x0, 0, 0), [(-0.10, 0.075), (0.055, 0.085), (0.075, 0.07)], "Z", n=12, low=7)
        hinge = p(KNUCKLE, 0, 0.131)
        lathe("Frame", hinge, [(-0.37, 0.062), (0.16, 0.062)], "Y", n=12, low=6)
        lathe("Steel", hinge, [(-0.395, 0.036), (-0.37, 0.036)], "Y", n=10, low=6, ink=0)
        return
    if i == 0:
        # A second razor blade with a ground edge and an upturned tip.
        plate(body, [(1.44, 0.12), (2.26, -0.02), (tip, -0.12), (2.31, -0.40), (1.44, -0.28)])
        plate("Steel", [(1.44, -0.265), (2.31, -0.385), (2.29, -0.50), (1.46, -0.37)], 0.02, ink=0.9)
        middle = [(1.60, -0.10), (1.66, -0.045), (2.06, -0.115), (2.14, -0.19), (2.06, -0.225), (1.66, -0.16)]
        decal("Bore", middle)
        fin = [on(tip - 0.05, 0.0), on(tip - 0.05, -0.46), on(tip + 0.02, -0.60, 0.26), on(tip + 0.01, -0.34, 0.24)]
        slab(body, fin, (1, 0, 0), 0.024, ink=1, bevel=0.01)
    elif i == 1:
        # One reel of the cassette, large enough to be read as a reel.
        plate(body, [(1.44, 0.13), (2.10, 0.09), (tip, -0.13), (2.20, -0.48), (1.44, -0.32)])
        plate(trim, [(1.44, -0.305), (2.20, -0.465), (2.16, -0.57), (1.46, -0.40)], 0.022, ink=0.9)
        for mat, r, z in (("Paper", 0.205, 0.045), ("Bore", 0.085, 0.052)):
            lathe(mat, on(1.86, -0.165), [(0.02, r), (z, r)], up, n=18, low=9, ink=0)
        decal("Paper", [(1.50, 0.075), (1.60, 0.07), (1.60, -0.29), (1.50, -0.27)])
    elif i == 2:
        # Three spent matches for flight feathers.
        plate(body, [(1.44, 0.13), (tip, 0.12), (2.20, -0.12), (1.44, -0.24)])
        decal(trim, [(1.54, 0.075), (2.12, 0.065), (2.04, -0.005), (1.54, -0.025)])
        for j in range(3):
            a, b = (1.53 + j * 0.235, -0.12), (1.62 + j * 0.265, -0.60 + j * 0.045)
            tube("Paper", [on(*a, -0.01), on(*b, -0.01)], 0.05, n=6, low=4, curve=1, ink=0.9)
            ball(trim, on(b[0] + 0.012, b[1] - 0.05, -0.01), (0.078, 0.125, 0.078), n=10, low=6)
    elif i == 3:
        # A kite sail held in one bent wire.
        sail = [(1.46, 0.08), (1.76, 0.15), (2.27, -0.11), (2.08, -0.49), (1.46, -0.28)]
        plate(body, sail, 0.018, ink=0, bevel=0)
        decal(trim, [(1.62, 0.055), (1.77, 0.085), (1.96, -0.40), (1.78, -0.335)])
        loop = [(1.42, 0.12), (1.76, 0.205), (tip - 0.02, -0.11), (2.11, -0.56), (1.42, -0.33)]
        loop = loop[-1:] + loop + loop[:1]
        tube("Steel", [on(*c) for c in loop[1:]], 0.042, n=8, low=4, curve=1)
    else:
        # The jaw again: a thick slab with teeth along the trailing edge.
        for j in range(4):
            x = 1.49 + j * 0.18
            y = -0.33 - j * 0.022
            plate("Steel", [(x, y), (x + 0.17, y - 0.02), (x + 0.10, y - 0.22)], 0.022, -0.006, ink=0.9, bevel=0)
        plate(body, [(1.44, 0.13), (1.90, 0.21), (tip, 0.06), (2.23, -0.42), (1.44, -0.35)], 0.044)
        decal(trim, [(1.54, 0.05), (1.89, 0.115), (2.17, 0.015), (2.16, -0.09), (1.88, 0.005), (1.54, -0.055)], 0.042)
    # A lamp marks the point where the slipstream leaves every wing.
    lamp = p(tip, -0.116, 0.312)
    ball("Lamp.Kart", lamp, (0.052, 0.09, 0.052), n=10, low=6)


def glider(i):
    x, y, z = HINGES[i]
    for s in SIDES:
        name = f"Foil{i}" + ("L" if s < 0 else "R")
        wing = begin(name, (s * x, y, z))
        panel(i, s, False)
        finish(wing)
        flap = begin(name + "Tip", (s * KNUCKLE, y - 0.082, z + 0.132), wing)
        panel(i, s, True)
        finish(flap)
        lamp = Vector((s * TIP_X[i], y - 0.116, z + 0.312)) - flap.matrix_world.translation
        flap["trail"] = [lamp.x, lamp.z, -lamp.y]
        for obj in (wing, flap):
            obj["socket"] = [obj.location.x, obj.location.z, -obj.location.y]


def hydro():
    # Four broad blades on a plain hub. Spin is about -Y in Blender, +Z in the
    # engine.
    y = -1.505
    z = 0.512
    obj = begin("Hydro", (0, y, z))
    hub = (0, y, z)
    lathe("Frame", hub, [(0.10, 0.05), (0.45, 0.05)], "Y", n=10, low=6)
    lathe("Steel", hub, [(-0.13, 0.05), (-0.08, 0.10), (0.10, 0.115)], "Y", n=14, low=8)
    for j in range(4):
        a = j * pi / 2

        def rotor(r, t, d, a=a):
            return (r * cos(a) - t * sin(a), y + d, z + r * sin(a) + t * cos(a))

        outline = [(0.07, -0.045, 0.02), (0.20, -0.14, 0.045), (0.35, -0.10, 0.03), (0.37, 0.06, -0.02), (0.24, 0.10, -0.035), (0.07, 0.045, -0.02)]
        # The pitch turns with the blade, so each one flashes once per turn.
        slab("Aqua.Fin" if j % 2 else "Paper", [rotor(*c) for c in outline], (0.3 * sin(a), 1, -0.3 * cos(a)), 0.016, ink=1)
    finish(obj)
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


def export(path, models):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in models:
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
    if "--export" in args:
        f.paints(PAINTS)
    else:
        drivers, _, distant = lineup.modules()
        # The karts live elsewhere, so a stand holds each driver and glider.
        cars = [f.finish(f.begin(f"Stand{i}")) for i in range(5)]
        for ob in distant:
            bpy.data.objects.remove(ob, do_unlink=True)
    f.paints({"Aqua.Fin": "2fe0ea"})
    first = len(k.kit)
    for i in range(5):
        glider(i)
    fan = hydro()
    if "--export" in args:
        export(path, k.kit[first:])
    else:
        f.draw_lines(k.kit)
        setup_preview(
            path,
            Path(args[args.index("--blend") + 1]).resolve() if "--blend" in args else None,
            drivers,
            cars,
            fan,
        )
