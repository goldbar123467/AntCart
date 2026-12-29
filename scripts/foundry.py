"""Build AntCart's racers, mechanic and item gear in a dedicated Blender 5.3 process.

Run in order, inspecting the preview sheets before exporting:

    blender --factory-startup -b -P scripts/foundry.py -- build/karts --blend build/Foundry.blend
    blender --factory-startup -b -P scripts/foundry.py -- build/karts --export
    npx gltf-transform meshopt build/karts/foundry.glb public/assets/karts/foundry.glb --level high

racers.py draws the karts and drivers. +Y forward, Z up. Vehicle roots sit at the
contact plane. Keep the seat and steering pivots common across all chassis. Each
driver's neck, antenna and scarf hinges are independent of the car. No rig
constraints are required.
"""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import kit as k
from foundry_armory import armory
from foundry_mechanic import make_mechanic
from foundry_parts import paints
from inkform import draw_lines
from racers import roster

scene = k.scene


def modules():
    paints()
    make_mechanic()
    items = armory()
    drivers, cars, distant = roster()
    for ob in k.kit + distant:
        if ob.parent:
            ob["socket"] = [ob.location.x, ob.location.z, -ob.location.y]
    bpy.context.view_layer.update()
    return drivers, cars, items, distant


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
            "inkform.py",
            "racers.py",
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


def export(path, distant):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in k.kit + distant:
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
    drivers, cars, items, distant = modules()
    if "--export" in args:
        export(path, distant)
    else:
        for ob in distant:
            bpy.data.objects.remove(ob, do_unlink=True)
        draw_lines(k.kit)
        preview(
            path,
            drivers,
            cars,
            items,
            Path(args[args.index("--blend") + 1]).resolve() if "--blend" in args else None,
        )
