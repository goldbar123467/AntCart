"""Build the AntCarts kit in a dedicated Blender scene. Coordinates are metres, +Y forward."""

import sys
from math import copysign, cos, pi, sin, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Vector

scene = bpy.context.scene
materials = {}
kit = []


def paint(name, rgb, rough=0.36, metal=0.0, glow=0.0):
    m = bpy.data.materials.new(name)
    if m.node_tree is None:
        m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    color = [
        ((int(rgb[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (0, 2, 4)
    ] + [1]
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


def part(name):
    global verts, faces, colors, coords, origin
    verts, faces, colors, coords = [], [], [], []
    origin = Vector()
    obj = bpy.data.objects.new(name, bpy.data.meshes.new(name))
    scene.collection.objects.link(obj)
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
        face.use_smooth = o.name not in ("Pencil", "Sprout", "Cone", "Guard")
        for j, pair in zip(face.loop_indices, quad):
            uv.data[j].uv = pair
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.0002)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    if o.name not in ("Sprout", "Clover"):
        mod = o.modifiers.new("Ink", "SOLIDIFY")
        mod.offset = -1
        mod.use_flip_normals = True
        mod.use_rim = False
        mod.material_offset = len(mesh.materials)
        mod.thickness = -0.027 if o.name != "Pencil" else -0.047
        mesh.materials.append(materials["Outline"])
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
                + matrix
                @ Vector((rx * exp(cos(i * tau / n)), ry * exp(sin(i * tau / n)), z))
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
            (
                z * copysign(abs(sin(a)) ** power, sin(a)),
                x * cos(a) ** power,
                y * cos(a) ** power,
            )
            for a in arcs
        ],
        rot,
        n,
        power,
    )


def tube(mat, points, radius, n=8):
    path = list(map(Vector, points))
    v = None
    rows = []
    for i, p in enumerate(path):
        axis = (path[min(i + 1, len(path) - 1)] - path[max(0, i - 1)]).normalized()
        u = axis.orthogonal().normalized() if v is None else axis.cross(v).normalized()
        v = u.cross(axis).normalized()
        r = radius[i] if isinstance(radius, list) else radius
        rows.append(
            [p + r * (cos(j * tau / n) * u + sin(j * tau / n) * v) for j in range(n)]
        )
    surface(mat, rows)


def ring(mat, center, r, bore, rot=(0, 0, 0), n=24):
    loft(
        mat,
        center,
        [
            (
                bore * sin(i * pi / 4),
                r + bore * cos(i * pi / 4),
                r + bore * cos(i * pi / 4),
            )
            for i in range(9)
        ],
        rot,
        n,
    )


def garden():
    paint("Peridot", "9bdb26", 0.62)
    paint("Jade", "25904a", 0.55)
    paint("Fern", "55bb29", 0.51)
    paint("Petal", "fffdf0", 0.49)
    paint("PetalPink", "ff5287", 0.44)
    paint("Pollen", "ff9e0a", 0.65)
    paint("Scarlet", "ff4126", 0.35)
    paint("Ivory", "fff0c6")
    paint("Ink", "241d3d")
    paint("Ferrule", "9be2fc")
    paint("Honey", "ffbf0c")
    paint("Outline", "100d25")
    paint("Steel", "413364")
    paint("Brick", "bc2562")
    paint("Neon", "ffda7c")
    paint("Lantern", "ff2b55")
    paint("Chevron", "c7ff12")
    for mat in materials.values():
        mat.use_backface_culling = True
        mat.use_backface_culling_shadow = True
    for pink in [False, True]:
        flower = part("Cosmos" if pink else "Daisy")
        tube(
            "Jade",
            [(0, 0, 0), (0.16, 0, 1), (0.12, 0, 2), (-0.15, 0, 3), (-0.2, 0, 4)],
            [0.113, 0.09, 0.08, 0.072, 0.07],
        )
        for sign in [-1, 1]:
            oval(
                "Fern",
                (sign * 0.57, 0, 1.7 + sign * 0.4),
                (0.89, 0.346, 0.08),
                (0.24, -sign * 0.62, 0),
                10,
            )
        center = Vector((-0.2, 0, 4))
        tilt = Euler((1.14, 0, 0)).to_matrix()
        for i in range(10):
            az = i * tau / 10
            base = center + tilt @ Vector((0.686 * cos(az), 0.686 * sin(az), 0.03))
            rot = (tilt @ Euler((0, -0.15, az)).to_matrix()).to_euler()
            oval("PetalPink" if pink else "Petal", base, (0.58, 0.223, 0.1), rot, 10)
        oval(
            "Pollen",
            center + tilt @ Vector((0, 0, 0.138)),
            (0.474, 0.474, 0.256),
            (1.14, 0, 0),
            16,
        )
        seal(flower)
    sprout = part("Sprout")
    for i in range(7):
        angle = i * 2.4
        rot = Euler((0, 0, angle)).to_matrix()
        height = 1.08 + 0.41 * sin(i * 9.1)
        surface(
            ["Jade", "Fern", "Peridot"][i % 3],
            [
                [
                    rot @ Vector((x + 0.065 * cos(a), w * sin(a), height * h))
                    for a in (0, pi / 2, pi, pi * 1.5)
                ]
                for x, w, h in [
                    (0.06, 0.045, 0),
                    (0.25, 0.35, 0.42),
                    (0.53, 0.275, 0.74),
                    (0.91, 0.001, 0.88),
                ]
            ],
        )
    seal(sprout)
    cap = part("Toadstool")
    oval("Ivory", (0, 0, 0.57), (0.45, 0.45, 0.58), n=12)
    oval("Scarlet", (0, 0, 1.25), (1, 1, 0.683), n=18)
    for i in range(8):
        a = i * pi / 4
        oval(
            "Petal",
            (0.78 * cos(a), 0.78 * sin(a), 1.66),
            (0.172, 0.172, 0.056),
            (0, 0.85, a),
            10,
        )
    oval("Petal", (0, 0, 1.91), (0.264, 0.264, 0.044), n=12)
    seal(cap)

    pencil = part("Pencil")

    def facet(mat, z0, z1, r0, r1, n=6):
        loft(
            mat,
            (0, 0, 0),
            [(z0, 0.0001, 0.0001), (z0, r0, r0), (z1, r1, r1), (z1, 0.0001, 0.0001)],
            n=n,
        )

    facet("Honey", 0, 8.3, 1, 1)
    facet("Ivory", 8.3, 10, 1, 0.24)
    facet("Ink", 10, 10.6, 0.24, 0.015)
    facet("Ferrule", 0, 1.65, 1.016, 1.016, 12)
    for z in (0.21, 0.43, 1.2, 1.42):
        ring("Ink", (0, 0, z), 1.016, 0.047, n=12)
    seal(pencil)
    cone = part("Cone")
    facet("Ink", 0, 0.17, 0.66, 0.642, 8)
    for mat, h0, h1 in [
        ("Scarlet", 0.17, 0.52),
        ("Ivory", 0.52, 0.75),
        ("Scarlet", 0.75, 1.025),
        ("Ivory", 1.025, 1.26),
        ("Scarlet", 1.26, 1.6),
    ]:
        facet(mat, h0, h1, 0.57 - 0.292 * h0, 0.57 - 0.292 * h1, 12)
    seal(cone)
    # Prismatic clover bank. Darker lower planes act as painted occlusion.
    hedge = part("Clover")
    for i in range(7):
        a = i * tau / 7
        oval(
            ["Fern", "Jade", "Peridot"][i % 3],
            (0.87 * cos(a), 0.78 * sin(a), 0.53 + 0.11 * sin(a * 2)),
            (0.73, 0.81, 0.82),
            (0, a / 3, a),
            8,
        )
    oval("Fern", (0, 0, 0.96), (1.06, 0.87, 1.08), n=10)
    seal(hedge)
    # Night market arch. The cable and lantern chain clear the road by 5.75 m.
    arch = part("LanternGate")
    for side in [-1, 1]:
        x = 8 * side
        tube("Steel", [(x, 0, 0), (x, 0, 7.96)], 0.176)
        tube("Neon", [(x, 0, 0.32), (x, 0, 1.38)], 0.195)
        ring("Neon", (x, 0, 7.5), 0.18, 0.054, n=10)

    def hang(x):
        return 7.732 - 0.998 * (1 - (x / 8) ** 2)

    tube("Steel", [(x, 0, hang(x)) for x in range(-8, 9)], 0.056, 6)
    for x in range(-7, 8, 2):
        z = hang(x) - 0.57
        oval("Lantern", (x, 0, z), (0.367, 0.367, 0.51), n=12, power=0.72)
        for side in [-1, 1]:
            tube("Ink", [(x, 0, z + side * 0.43), (x, 0, z + side * 0.59)], 0.219)
            ring("Ink", (x, 0, z + side * 0.26), 0.324, 0.025, n=12)
        ring("Neon", (x, 0, z), 0.369, 0.033, n=12)
    seal(arch)

    stack = part("Stack")
    facet("Steel", 0, 12, 1.48, 1.05, 12)
    for i in range(6):
        facet(
            "Brick" if i % 2 else "Steel",
            12 + i * 1.36,
            12 + (i + 1) * 1.36,
            1.05,
            1.05,
            12,
        )
    for z in [5, 10, 15, 20]:
        ring("Ink", (0, 0, z), 1.42, 0.24, n=12)
        ring("Neon", (0, 0, z + 0.065), 1.65, 0.054, n=12)
    for i in range(8):
        theta = i * pi / 4
        x, y = 1.22 * cos(theta), 1.22 * sin(theta)
        tube("Steel", [(x, y, 0), (x, y, 11)], 0.19, 6)
    seal(stack)

    crane = part("Crane")
    for side in [-1, 1]:
        x = side * 2.27
        for y in (-1.6, 1.6):
            tube(
                "Brick",
                [
                    (x * 1.53, y, 0),
                    (x * 1.53, y, 4),
                    (x, y * 0.6, 8),
                    (x, y * 0.6, 12.2),
                ],
                0.41,
                6,
            )
            tube("Steel", [(x * 1.53, y, 4), (0, 0, 10.5)], 0.232, 6)
        tube("Steel", [(x * 1.53, -2, 1.31), (x * 1.53, 2, 1.31)], 0.38)
    for y in [-0.95, 0.95]:
        tube("Brick", [(-6, y, 11.3), (14, y, 11.32)], 0.45, 6)
        tube("Brick", [(-6, y, 12.75), (14, y, 12.75)], 0.26, 6)
        tube("Steel", [(i, y, 11.48 + (i % 2) * 1.27) for i in range(-6, 15)], 0.156, 5)
        tube(
            "Brick",
            [(-3, y, 12.8), (-2, y, 17.92), (0.2, y, 17.92), (1, y, 12.8)],
            0.285,
            6,
        )
        for x in (-6, 7, 13.5):
            tube("Steel", [(-0.4, y, 17.78), (x, y, 12.78)], 0.08, 5)
        for x in (-5.23, -2.24, 2.5, 7.5, 12.5):
            tube("Neon", [(x, y, 11.42), (x + 0.83, y, 11.42)], 0.49)
        tube("Steel", [(9, y, 11.3), (9, y, 6.2)], 0.058, 5)
    tube("Neon", [(9, -1, 6.2), (9, 1, 6.2)], 0.24, 6)
    seal(crane)
    guard = part("Guard")
    # Chamfered guard with luminous, raised chevrons on both faces.
    loft(
        "Steel",
        (0, 0, 0),
        [
            (0, 0.001, 0.001),
            (0, 2.07, 0.41),
            (0.26, 2.064, 0.404),
            (0.49, 1.92, 0.225),
            (1.285, 1.92, 0.225),
            (1.413, 1.79, 0.179),
            (1.414, 0.001, 0.001),
        ],
        n=16,
        power=0.21,
    )
    for side in (-1, 1):
        for center in (-1.19, 0, 1.19):
            face = [
                (center + x, z + 0.86)
                for x, z in [
                    (-0.49, -0.355),
                    (-0.07, -0.355),
                    (0.47, 0),
                    (-0.07, 0.355),
                    (-0.49, 0.355),
                    (0.034, 0),
                ]
            ]
            rows = [[(x, side * d, z) for x, z in face] for d in [0.206, 0.282]]
            start = len(verts)
            surface("Chevron", rows)
            for offset in [0, 6]:
                for ids in [(0, 1, 2, 5), (5, 2, 3, 4)]:
                    faces.append(tuple(start + offset + i for i in ids))
                    colors.append("Chevron")
                    coords.append([(0, 0), (0, 1), (1, 1), (1, 0)])
        tube(
            "Neon", [(-1.84, side * 0.412, 0.17), (1.84, side * 0.412, 0.17)], 0.045, 6
        )
    seal(guard)


def preview(path: Path) -> None:
    s = bpy.context.scene
    s.render.engine = "BLENDER_EEVEE"
    s.eevee.taa_render_samples = 12
    s.view_settings.view_transform = "Standard"
    for node in s.world.node_tree.nodes:
        if node.type == "BACKGROUND":
            node.inputs[0].default_value = (0.067, 0.055, 0.225, 1)
    bpy.ops.object.camera_add(location=(6, -21, 8))
    s.camera = bpy.context.object
    s.camera.rotation_euler = (
        (Vector((0, 0, 4.9)) - s.camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    s.camera.data.lens = 40
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 3.8
    sun.data.use_shadow = False
    sun.rotation_euler = Vector((0.48, 0.45, -0.82)).to_track_quat("-Z", "Y").to_euler()
    for m in materials.values():
        n = m.node_tree.nodes
        out = next(i for i in n if i.type == "OUTPUT_MATERIAL")
        link = m.node_tree.links.new
        shade = n.new("ShaderNodeBsdfDiffuse")
        rgb = n.new("ShaderNodeShaderToRGB")
        band = n.new("ShaderNodeValToRGB")
        ink = n.new("ShaderNodeEmission")
        link(shade.outputs[0], rgb.inputs[0])
        link(rgb.outputs[0], band.inputs[0])
        link(band.outputs[0], ink.inputs[0])
        link(ink.outputs[0], out.inputs["Surface"])
        ramp = band.color_ramp
        ramp.interpolation = "CONSTANT"
        ramp.elements[1].position = 0.35
        r, g, b, _ = m.diffuse_color
        ramp.elements[0].color = (r * 0.53, g * 0.39, b * 0.7 + r * 0.115, 1)
        ramp.elements[1].color = (r, g, b, 1)
    for obj in kit[:-4]:
        obj.hide_render = True
    for obj, x in zip(kit[-4:], [-13, -1, 5]):
        obj.location.x = x
    kit[-1].location = (-4, -8, 0.1)
    kit[-1].scale = (3, 3, 3)
    s.camera.location = (17, -58, 23)
    s.camera.rotation_euler = (
        (Vector((0, 0, 8)) - s.camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    s.render.resolution_x = 960
    s.render.resolution_y = 680
    s.render.resolution_percentage = 100
    s.render.filepath = str(path / "meadow.png")
    bpy.ops.render.render(write_still=True)


def main() -> None:
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError(
            "Use a new factory-default Blender process in background mode"
        )
    args = sys.argv[sys.argv.index("--") + 1 :]
    destination = Path(args[0]).resolve()
    destination.mkdir(parents=True, exist_ok=True)
    for obj in list(scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    garden()
    if "--export" in args:
        bpy.ops.export_scene.gltf(
            filepath=str(destination / "grove.glb"),
            export_apply=True,
            export_format="GLB",
        )
    else:
        preview(destination)


if __name__ == "__main__":
    main()
