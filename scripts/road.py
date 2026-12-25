"""Build the Midnight Underpass viaduct in a new scene, in metre units."""

import itertools
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def build(root: Path, out: Path):
    data = json.loads((root / "public/assets/maps/tokyo.json").read_text())
    old = bpy.context.window.scene
    scene = bpy.data.scenes.new("MidnightUnderpass")
    bpy.context.window.scene = scene
    previous = {}
    buffers = {}

    def strip(name, a, b, c, d, uv=None):
        verts, faces, tex = buffers.setdefault(name, ([], [], []))
        base = len(verts)
        verts.extend([(x, -z, y) for x, y, z in (a, b, c, d)])
        faces.append((base, base + 1, base + 2, base + 3))
        tex.extend(uv or [(0, 0), (1, 0), (1, 1), (0, 1)])

    def beam(name, a, b, radius, n=8):
        axis = (b - a).normalized()
        u = axis.orthogonal().normalized() * radius
        v = u.cross(axis)
        for i in range(n):
            t = i * math.tau / n
            j = t + math.tau / n
            p = u * math.cos(t) + v * math.sin(t)
            q = u * math.cos(j) + v * math.sin(j)
            strip(name, a + p, a + q, b + q, b + p)

    def path(points, half, service=False):
        n = len(points)
        count = n - 1 if service else n
        centers = [Vector((p["x"], p["y"], p["z"])) for p in points]
        for i in range(n + int(not service)):
            index = i % n
            tangent = (
                centers[min(index + 1, n - 1) if service else (index + 1) % n]
                - centers[max(index - 1, 0) if service else (index - 1) % n]
            )
            tangent.y = 0
            tangent.normalize()
            side = Vector((-tangent.z, math.tan(points[index]["bank"]), tangent.x))
            center = centers[index]
            t = i / count

            def at(x, y, center=center, side=side):
                return center + side * x + Vector((0, y, 0))

            def line(name, key, a, b, use=True, repeat=0, i=i):
                if i and use:
                    p, q = previous[key]
                    uv = (
                        [
                            (0, (i - 1) / count * repeat),
                            (1, (i - 1) / count * repeat),
                            (1, i / count * repeat),
                            (0, i / count * repeat),
                        ]
                        if repeat
                        else None
                    )
                    strip(name, p, q, b, a, uv)
                previous[key] = (a, b)

            top = 0.087 if service else 0.055
            line(
                "Service" if service else "Asphalt",
                "top",
                at(-half, top),
                at(half, top),
                True,
                3 if service else 16,
            )
            line("Girders", "bottom", at(half, -1.03), at(-half, -1.03))
            line("Collision", "drive", at(-half, 0), at(half, 0))
            # Expansion gaps at both ends leave room to merge and exit.
            for s in [-1, 1]:
                clear = (
                    service and ((0.03 < t < 0.99) if s < 0 else (0.115 < t < 0.805))
                ) or (
                    not service
                    and (
                        s > 0
                        or not (
                            data["cutIn"] - 0.002 < t < data["cutIn"] + 0.014
                            or data["cutOut"] - 0.026 < t < data["cutOut"] + 0.004
                        )
                    )
                )
                edge = half * s
                line("Concrete", ("slab", s), at(edge, -1.04), at(edge, 0.05))
                if not service:
                    line(
                        "Apron",
                        ("apron", s),
                        at(edge, -0.09),
                        at(edge + 3.1 * s, -0.09),
                        center.y < 5,
                    )
                profile = [
                    (0, 0.04),
                    (0.1, 0.27),
                    (0.38, 0.62),
                    (0.4, 1.07),
                    (0.53, 1.15),
                    (0.86, 1.15),
                    (0.98, 1.04),
                    (0.98, -0.73),
                    (0, -0.73),
                ]
                for j, (a, b) in enumerate(itertools.pairwise(profile)):
                    name = [
                        "Girders",
                        "Concrete",
                        "Stripe",
                        "Girders",
                        "Edge",
                        "Concrete",
                        "Girders",
                        "Concrete",
                    ][j]
                    if name == "Stripe":
                        name = "Cyan" if s < 0 else "Rose"
                        if i % 5 == 0:
                            name = "Girders"
                    line(
                        name,
                        (s, j),
                        at(edge + a[0] * s, a[1]),
                        at(edge + b[0] * s, b[1]),
                        clear,
                    )
                line("Collision", ("wall", s), at(edge, 0), at(edge, 1.2), clear)
            if not service and i % 9 == 0 and center.y > 4 and abs(center.z) > 18:
                for s in [-1, 1]:
                    a = at(s * 8, -0.78)
                    beam("Concrete", a, Vector((a.x, -8, a.z)), 1.42)
                    beam("Girders", a, at(s * 11, -0.89), 0.71)
                    beam("Girders", at(s * 8, -4), at(s * 11, -0.89), 0.4)
            if not service and center.y > 6 and i % 3 == 0:
                beam("Girders", at(-12, -1.1), at(12, -1.1), 0.48, 6)
                beam("Sodium", at(-10, -1.57), at(10, -1.57), 0.08, 5)
            # Steel frames carry illuminated conduits around the bank.
            if not service and (0.173 < t < 0.309 or 0.809 < t < 0.88) and i % 7 == 0:
                for s in [-1, 1]:
                    beam("Girders", at(s * 13, -0.2), at(s * 13, 7), 0.36, 6)
                    beam("Girders", at(s * 13, 7), at(s * 9, 10.6), 0.35, 6)
                    beam(
                        "Cyan" if s < 0 else "Rose",
                        at(s * 12.68, 6.86),
                        at(s * 8.85, 10.33),
                        0.124,
                    )
                beam("Girders", at(-9.12, 10.6), at(9.12, 10.6), 0.4, 6)
                beam("Sodium", at(-7, 10.17), at(7, 10.17), 0.074, 5)

    path(data["main"], 12)
    path(data["service"], 4.15, True)
    colors = {
        "Asphalt": "383452",
        "Service": "444159",
        "Girders": "15132e",
        "Concrete": "474264",
        "Edge": "908592",
        "Cyan": "24edfb",
        "Rose": "ff2871",
        "Sodium": "ffb04c",
        "Apron": "393359",
    }
    try:
        for name, (verts, faces, uv) in buffers.items():
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata(verts, [], faces)
            layer = mesh.uv_layers.new()
            for i, p in enumerate(uv):
                layer.data[i].uv = p
            material = bpy.data.materials.new(name)
            hexcode = colors.get(name, "ffffff")
            material.diffuse_color = [
                (int(hexcode[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)
            ] + [1]
            material.use_backface_culling = False
            mesh.materials.append(material)
            mesh.update()
            ob = bpy.data.objects.new(name, mesh)
            scene.collection.objects.link(ob)
            ob["channel"] = name
        bpy.context.view_layer.update()
        bpy.ops.export_scene.gltf(
            filepath=str(out / "tokyo.glb"),
            use_active_scene=True,
            export_format="GLB",
            export_extras=True,
        )
    finally:
        bpy.context.window.scene = old
        for ob in list(scene.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.scenes.remove(scene)


if __name__ == "__main__":
    build(Path(__file__).resolve().parents[1], Path(sys.argv[sys.argv.index("--") + 1]))
