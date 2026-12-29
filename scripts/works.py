"""Builds the Razor GT and the swappable parts of all karts.

    scripts/build-karts.sh razor        hull only, into public/assets/karts/razor.glb
    scripts/build-karts.sh parts        parts only, into public/assets/karts/parts.glb
    scripts/build-karts.sh foundry      drivers and the older karts

Everything is drawn twice by the same calls: once in full and once with
`inkform.detail = 0`, which adds "Lite" to each name. Shapes with near=True are
left out of the second. Rivals further away and every shadow use it.
"""

import json
import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import inkform as f
import kit as k

HERE = Path(__file__).resolve().parent
SOCKETS = json.loads((HERE.parent / "src/render/kartSockets.json").read_text())

# Paints that end in .Kit take the colour of whatever chassis wears the part.
# Body, Rim and Trim change with the player's paint and the rival's team colour.
PAINTS = {
    "Body.Kit": "b9f51a", "Rim.Kit": "b9f51a", "Trim.Kit": "fff6e2",
    "Frame": "332a5e", "Tar": "443d63", "Lug": "615988", "Block": "544d85", "Steel": "ccd6f2",
    "Horn": "ffb02e", "Paper": "fff6e2", "Stop.Kart": "ff2a55", "Lamp.Kart": "35f0ff", "Glow": "ffd23c", "Bore": "1a1338",
}


def motion(obj, kind, **settings):
    """Tell the game that this hinged piece moves. src/render/kartMotion.ts lists the kinds."""
    obj["motion"] = kind
    for name, value in settings.items():
        obj[name] = value


def main(which, out):
    # Run as __main__, but the part files import this module by name.
    module = __import__("works_" + which)
    f.paints({**PAINTS, **module.PAINTS})
    objects = []
    for detail in (1, 0):
        f.detail = detail
        k.kit[:] = []
        module.build()
        objects += k.kit
    for ob in objects:
        if ob.parent:
            ob["socket"] = [ob.location.x, ob.location.z, -ob.location.y]
    bpy.context.view_layer.update()
    # Body panels get a place on the racer's paint sheet. The distant model stays plain.
    roots = [ob for ob in objects if not ob.parent and not ob.name.endswith("Lite")]
    for root in roots:
        slot = root.name.split("_")[0]
        density = f.unwrap([root, *root.children_recursive], slot if slot in f.REGIONS else "Hull")
        if density:
            print(f"{root.name:28s} {density * 2048:6.0f} pixels of spray a metre")
    bpy.ops.object.select_all(action="DESELECT")
    total = {}
    for ob in objects:
        ob.select_set(True)
        top = ob
        while top.parent:
            top = top.parent
        ob.data.calc_loop_triangles()
        total[top.name] = total.get(top.name, 0) + len(ob.data.loop_triangles)
    for name, n in total.items():
        print(f"{name:28s} {n:6d} triangles with ink")
    bpy.ops.export_scene.gltf(
        filepath=str(out), use_selection=True, export_apply=True, export_extras=True,
        export_vertex_color="ACTIVE", export_all_vertex_colors=True, export_format="GLB",
    )


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    main(args[0], Path(args[1]).resolve())
