"""Model the Night Run back alley from a factory Blender process. Negative Y faces the street."""

import sys
from math import cos, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector

PALETTE = {
    "Tar": "0e0e21",
    "Plum": "2d2548",
    "Steel": "495678",
    "Tin": "727ea1",
    "Cell": "293358",
    "Paint": "565079",
    "Brick": "45304b",
    "Rust": "aa6146",
    "Cream": "dfceba",
    "Rail": "897786",
    "Cherry": "b71e45",
    "Wine": "6a2446",
    "Petrol": "2b7799",
    "Ochre": "d78135",
    "LitSodium": "ffb02e",
    "LitIce": "56ecf6",
    "LitGlass": "bcefff",
    "LitWarm": "ffd796",
    "LitCherry": "ff2051",
    "LitGold": "fee34a",
    "LitDusk": "7288ff",
    "Outline": "0a0a1d",
}
mats = {}
parts = []


def prepare():
    for key, value in PALETTE.items():
        m = bpy.data.materials.new(key)
        if m.node_tree is None:
            m.use_nodes = True
        m.use_backface_culling = True
        m.use_backface_culling_shadow = True
        c = [
            ((int(value[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4
            for i in (0, 2, 4)
        ] + [1.0]
        m.diffuse_color = c
        p = next(node for node in m.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
        p.inputs["Base Color"].default_value = c
        p.inputs["Roughness"].default_value = 1.0
        mats[key] = m


class Part:
    def __init__(self, name):
        self.name = name
        self.vertices = []
        self.faces = []
        self.colors = []

    def sweep(self, m, rows):
        """Closed, convex profile. Counterclockwise as viewed from the final ring."""
        k = len(rows[0])
        i = len(self.vertices)
        for row in rows:
            self.vertices.extend(row)
        self.faces.append(tuple(range(i + k - 1, i - 1, -1)))
        for _ in range(len(rows) - 1):
            for j in range(k):
                a, b = i + j, i + (j + 1) % k
                self.faces.append((a, b, b + k, a + k))
            i += k
        self.faces.append(tuple(range(i, i + k)))
        self.colors.extend([m] * (2 + k * (len(rows) - 1)))

    def panel(self, m, x, y, z, w, d, h, bevel=0):
        a, b = w / 2, d / 2
        f = min(a * 0.88, b * 0.88, bevel)
        corners = (
            [(-a, -b), (a, -b), (a, b), (-a, b)]
            if not f
            else [
                (-a + f, -b),
                (a - f, -b),
                (a, -b + f),
                (a, b - f),
                (a - f, b),
                (-a + f, b),
                (-a, b - f),
                (-a, -b + f),
            ]
        )
        self.sweep(
            m, [[(x + i, y + j, z + k) for i, j in corners] for k in [-h / 2, h / 2]]
        )

    def line(self, m, a, b, r, n=8):
        axis = (Vector(b) - Vector(a)).normalized()
        u = axis.orthogonal().normalized() * r
        v = axis.cross(u)
        self.sweep(
            m,
            [
                [
                    Vector(p) + u * cos(i * tau / n) + v * sin(i * tau / n)
                    for i in range(n)
                ]
                for p in [a, b]
            ],
        )

    def end(self, outline=0):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        keys = list(dict.fromkeys(self.colors))
        for k in keys:
            mesh.materials.append(mats[k])
        for face, key in zip(mesh.polygons, self.colors):
            face.material_index = keys.index(key)
        mesh.update()
        if outline:
            shell = obj.modifiers.new("Inverted ink", "SOLIDIFY")
            shell.offset = -1
            shell.thickness = -outline
            shell.use_flip_normals = True
            shell.use_rim = False
            shell.material_offset = len(keys)
            mesh.materials.append(mats["Outline"])
        parts.append(obj)


def vendor():
    # 6.4 by 10 m drink machine. Cabinet face at y = -2.1.
    p = Part("Vendor")
    p.panel("Wine", 0, 0, 5.05, 6.42, 4.22, 9.85, 0.24)
    p.panel("Cherry", 0, -2.07, 5.19, 6.37, 0.53, 9.58, 0.13)
    p.panel("Tar", 0, 0, 0.27, 6.1, 4.03, 0.54, 0.13)
    p.panel("Cream", 0, -2.35, 7.04, 5.93, 0.23, 5.06, 0.1)
    p.panel("Petrol", 0, -2.47, 7.04, 5.68, 0.07, 4.81)
    p.panel("LitGlass", 0, -2.525, 7.04, 5.46, 0.05, 4.59)
    for row in range(3):
        z = 4.73 + row * 1.53
        p.panel("Tar", 0, -2.697, z + 0.165, 5.58, 0.38, 0.33)
        p.panel(
            "LitDusk" if row != 2 else "LitCherry",
            0,
            -2.903,
            z + 0.281,
            5.48,
            0.05,
            0.043,
        )
        for i in range(8):
            x = (i - 3.5) * 0.674
            h = 0.81 + 0.09 * ((i + row) % 3)
            label = ["Cherry", "Petrol", "Ochre", "Cell", "Wine", "LitIce"][
                (i + row * 4) % 6
            ]
            p.line("Tin", (x, -2.691, z + 0.36), (x, -2.691, z + 0.36 + h), 0.245)
            p.line(label, (x, -2.694, z + 0.424), (x, -2.694, z + 0.296 + h), 0.256)
            p.panel("Cream", x, -2.953, z + 0.71, 0.254, 0.019, 0.143)
            p.panel(
                "LitIce" if i != 2 else "LitCherry",
                x,
                -2.909,
                z + 0.13,
                0.23,
                0.04,
                0.094,
            )
    p.panel("LitGlass", 0, -2.42, 9.77, 5.78, 0.21, 0.14)
    p.panel("Tar", 0, -2.35, 1.66, 4.99, 0.14, 1.08, 0.06)
    p.panel("Steel", 0, -2.46, 1.72, 4.78, 0.1, 0.71)
    p.panel("Tin", 0, -2.522, 1.99, 4.76, 0.05, 0.072)
    p.panel("Tar", 2, -2.41, 3.39, 1.52, 0.218, 1.65)
    p.panel("LitIce", 1.83, -2.55, 3.79, 0.76, 0.045, 0.211)
    p.panel("Tin", 2, -2.55, 3.17, 1.13, 0.065, 0.31)
    p.line("LitSodium", (2.52, -2.51, 3.81), (2.52, -2.61, 3.81), 0.137)
    for i in range(17):
        p.panel("Tar", -2.71 + i * 0.21, -2.374, 0.72, 0.1, 0.065, 0.32)
    p.end(0.018)


def crate():
    p = Part("MilkCrate")
    for z in [0.18, 0.46, 2.72, 3.36]:
        for s in [-1, 1]:
            p.panel("Petrol", 0, s * 2.12, z, 4.37, 0.22, 0.26, 0.05)
            p.panel("Petrol", s * 2.12, 0, z, 0.22, 4.37, 0.26, 0.05)
    for s in [-1, 1]:
        for i in range(-4, 5):
            h = 3.2 if abs(i) > 1 else 2.53
            p.panel("Petrol", i * 0.505, s * 2.02, h / 2 + 0.1, 0.191, 0.22, h)
            p.panel("Petrol", s * 2.02, i * 0.505, h / 2 + 0.1, 0.22, 0.191, h)
        for j in [-1, 1]:
            p.line(
                "Steel",
                (-2, 2.13 * s, 1.59 - j * 1.1),
                (2, 2.13 * s, 1.59 + j * 1.1),
                0.084,
                4,
            )
            p.line(
                "Steel",
                (s * 2.13, -2, 1.59 - j * 1.1),
                (s * 2.13, 2, 1.59 + j * 1.1),
                0.084,
                4,
            )
            p.line("Tar", (s * 1.32, j * 1.3, 0.28), (s * 1.32, j * 1.3, 2.53), 0.51)
            p.line("Plum", (s * 1.32, j * 1.3, 2.53), (s * 1.32, j * 1.3, 3.25), 0.227)
            p.line("Ochre", (s * 1.32, j * 1.3, 3.25), (s * 1.32, j * 1.3, 3.39), 0.239)
    p.panel("Cell", 0, 0, 0.12, 4.28, 4.28, 0.24)
    p.end(0.026)


def tower():
    p = Part("Tank")
    for s in [-1, 1]:
        for t in [-1, 1]:
            x, y = s * 1.97, t * 1.97
            p.line("Rail", (x, y, 0), (x, y, 4.2), 0.16, 6)
            p.line("Rust", (x, y, 0), (-x, y, 4.2), 0.082, 5)
            p.line("Rust", (x, y, 0), (x, -y, 4.2), 0.082, 5)
        p.line("Steel", (3.72, s * 0.56, 0), (3.72, s * 0.56, 10.29), 0.068)
    for i in range(20):
        p.line(
            "Tin", (3.73, -0.56, 0.47 + i * 0.5), (3.73, 0.56, 0.47 + i * 0.5), 0.046, 6
        )
    p.line("Rail", (0, 0, 4.1), (0, 0, 10.14), 3.24, 20)
    for z in [4, 4.48, 6, 7.5, 9, 10.16]:
        p.line("Plum", (0, 0, z), (0, 0, z + 0.173), 3.34, 20)
    p.line("Steel", (0, 0, 10.33), (0, 0, 10.67), 2.93, 20)
    p.line("Rust", (0, 0, 10.52), (0, 0, 11.05), 0.74, 10)
    p.end(0.047)


def shutter():
    p = Part("Shutter")
    p.panel("Steel", 0, 0, 5.03, 12, 0.57, 10.06)
    for i in range(34):
        z = 0.34 + i * 0.272
        p.panel("Cell", 0, -0.34, z, 11.49, 0.15, 0.062)
        p.panel("Paint", 0, -0.35, z + 0.07, 11.5, 0.13, 0.042)
    for x in [-5.82, 5.82]:
        p.panel("Plum", x, -0.453, 4.9, 0.29, 0.45, 9.8)
    p.panel("Tar", 0, -0.7, 9.68, 12.8, 1.78, 0.96, 0.17)
    p.panel("LitWarm", 0, -1.26, 9.17, 8.7, 0.27, 0.18)
    p.panel("Brick", 0, -0.48, 0.21, 11.53, 0.26, 0.42)
    p.end()


def streetlight():
    p = Part("Sodium")
    p.line("Steel", (0, 0, 0), (0, 0, 11), 0.17)
    p.line("Tar", (0, 0, 0), (0, 0, 2.9), 0.265)
    for z in [0.8, 1.47, 2.14]:
        p.line("Ochre", (0, 0, z), (0, 0, z + 0.27), 0.28)
    p.line("Steel", (0, 0, 10.87), (0, -1.8, 12.36), 0.155)
    p.line("Steel", (0, -1.7, 12.33), (0, -4.68, 12.33), 0.159)
    p.panel("Plum", 0, -4.83, 12.28, 1.19, 2.8, 0.54, 0.38)
    p.panel("LitWarm", 0, -4.83, 11.98, 0.97, 2.5, 0.26, 0.32)
    for x in [-0.29, 0.29]:
        p.panel("LitSodium", x, -4.83, 11.824, 0.205, 2.13, 0.08)
    p.end(0.031)


def metro():
    p = Part("Express")
    p.panel("Tar", 0, 0, 1.05, 24, 3.95, 1.19, 0.18)
    p.panel("Rail", 0, 0, 3.44, 24, 4.3, 4.12, 0.4)
    p.panel("Steel", 0, 0, 5.61, 23.64, 4, 0.26, 0.36)
    for s in [-1, 1]:
        p.panel("Plum", 0, s * 2.151, 3.75, 23.24, 0.1, 1.99)
        for i in range(12):
            x = 1.92 * (i - 5.5)
            p.panel(
                "LitWarm" if i % 3 else "LitGlass",
                x,
                s * 2.23,
                3.78,
                1.63,
                0.118,
                1.36,
                0.026,
            )
            p.panel("Steel", x, s * 2.31, 4.05, 1.64, 0.053, 0.091)
        p.panel("Petrol", 0, s * 2.16, 2.37, 23.35, 0.096, 0.46)
        p.panel("LitIce", 0, s * 2.21, 2.28, 23.41, 0.094, 0.094)
        p.panel("Cell", s * 12.03, 0, 3.75, 0.18, 3.63, 1.97)
        p.panel("Steel", s * 6, 0, 5.95, 4.92, 2.1, 0.57, 0.22)
        for y in [-1.4, 1.4]:
            p.line("LitGlass", (s * 12.13, y, 2.375), (s * 12.27, y, 2.375), 0.27)
            for x in [7, 9.3]:
                p.line(
                    "Tar", (s * x, y - 0.34, 0.65), (s * x, y + 0.34, 0.65), 0.652, 12
                )
    p.end(0.028)


def preview(path: Path):
    s = bpy.context.scene
    s.render.engine = "BLENDER_EEVEE"
    s.eevee.taa_render_samples = 16
    s.view_settings.view_transform = "Standard"
    for node in s.world.node_tree.nodes:
        if node.type == "BACKGROUND":
            node.inputs[0].default_value = (0.045, 0.03, 0.14, 1)
    for name, m in mats.items():
        nodes = m.node_tree.nodes
        out = next(n for n in nodes if n.type == "OUTPUT_MATERIAL")
        wire = m.node_tree.links.new
        lamp = nodes.new("ShaderNodeEmission")
        wire(lamp.outputs[0], out.inputs["Surface"])
        if name.startswith("Lit") or name == "Outline":
            lamp.inputs[0].default_value = m.diffuse_color
            continue
        shade = nodes.new("ShaderNodeBsdfDiffuse")
        converter = nodes.new("ShaderNodeShaderToRGB")
        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.interpolation = "CONSTANT"
        r, g, b, _ = m.diffuse_color
        ramp.color_ramp.elements[0].color = (
            0.29 * r,
            0.24 * g,
            0.55 * b + 0.047 * r,
            1,
        )
        ramp.color_ramp.elements[1].color = m.diffuse_color
        ramp.color_ramp.elements[1].position = 0.27
        wire(shade.outputs[0], converter.inputs[0])
        wire(converter.outputs[0], ramp.inputs[0])
        wire(ramp.outputs[0], lamp.inputs[0])
    for item, loc in zip(
        parts,
        [(-11, 0, 0), (-5, -1, 0), (11, 2, 0), (2, 1, 0), (-2, -3, 0), (0, 7, 13)],
    ):
        item.location = loc
    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 4
    sun.data.use_shadow = False
    sun.rotation_euler = Vector((0.6, 0.4, -0.7)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add(location=(9, -43, 15))
    s.camera = bpy.context.object
    s.camera.rotation_euler = (
        (Vector((0, 0, 8)) - s.camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    s.camera.data.lens = 43
    s.render.resolution_x = 1130
    s.render.resolution_y = 700
    s.render.resolution_percentage = 100
    s.render.filepath = str(path / "night-kit.png")
    bpy.ops.render.render(write_still=True)


def main():
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError(
            "Use a dedicated, factory-default background Blender process"
        )
    args = sys.argv[sys.argv.index("--") + 1 :]
    path = Path(args[0]).resolve()
    path.mkdir(exist_ok=True, parents=True)
    for obj in list(bpy.context.scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    prepare()
    for model in [vendor, crate, tower, shutter, streetlight, metro]:
        model()
    if "--export" in args:
        bpy.ops.export_scene.gltf(
            filepath=str(path / "alley.glb"), export_apply=True, export_format="GLB"
        )
    else:
        preview(path)


if __name__ == "__main__":
    main()
