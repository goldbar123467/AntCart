"""Clean forms for cel shading. Units are metres, +Y forward, Z up, +X right.

A hard light threshold shows every wobble in a surface, so each form here is one
closed, welded shell with bevelled edges and area-weighted normals. Flat panels
stay perfectly flat and the bevel carries the whole turn of light.

Every form also adds its own contour: the same shell before bevelling, turned
inside out, with one averaged normal per corner. src/render/toon.ts pushes it out
along that normal, so the ink keeps a sane width at any distance. The line weight
travels in the contour's vertex colour (red, halved).

Set `detail` to 0 for the distant mesh. The same calls then use fewer sides, skip
the bevel and leave out whatever was marked near=True. Both levels share their
silhouette, their paint names and their ink.
"""

from math import copysign, cos, radians, sin, tau

import bmesh
import bpy
import kit as k
from mathutils import Euler, Vector

SIDES = (-1, 1)
CONTOUR = "Contour"
detail = 1
forms = []
origin = Vector()


def paints(colors):
    for name, rgb in colors.items():
        k.paint(name, rgb)
    for name in (*colors, CONTOUR):
        if name not in k.materials:
            k.paint(name, "110c25")
        k.materials[name].use_backface_culling = True


def begin(name, pivot=(0, 0, 0), parent=None):
    """Start a hinged part. Shapes are given in kart space, not relative to it.

    The distant model gets the same tree of names with "Lite" at the end, so the
    game can hang both on one set of joints.
    """
    global origin
    name += "" if detail else "Lite"
    forms.clear()
    origin = Vector(pivot)
    obj = bpy.data.objects.new(name, bpy.data.meshes.new(name))
    k.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = origin - (parent.matrix_world.translation if parent else Vector())
    bpy.context.view_layer.update()
    k.kit.append(obj)
    return obj


def form(mat, verts, faces, bevel=0.0, ink=1.0, crease=50.0, steps=1, near=False):
    if near and not detail:
        return
    forms.append((mat, [Vector(v) for v in verts], faces, bevel if detail else 0.0, ink, crease, steps))


def shell(verts, faces):
    bm = bmesh.new()
    points = [bm.verts.new(v) for v in verts]
    for f in faces:
        ring = [points[i] for i in dict.fromkeys(f)]
        if len(ring) > 2 and bm.faces.get(ring) is None:
            bm.faces.new(ring)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.0003)
    bmesh.ops.dissolve_degenerate(bm, dist=0.0002, edges=list(bm.edges))
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.normal_update()
    return bm


def corner_angle(face, vert):
    loop = next(j for j in face.loops if j.vert == vert)
    return loop.calc_angle()


def finish(obj):
    """Join the forms, one material slot per paint and one contour."""
    points, faces, names, normals, weights = [], [], [], [], []
    for mat, verts, polys, bevel, ink, crease, steps in forms:
        bm = shell(verts, polys)
        if ink:
            start = len(points)
            index = {}
            for v in bm.verts:
                # Average by corner angle so a triangulated side counts once.
                n = sum((f.normal * corner_angle(f, v) for f in v.link_faces), Vector())
                n = n.normalized() if n.length > 1e-6 else Vector((0, 0, 1))
                # A box corner moves its faces out by less than the line width.
                flat = min((max(0.0, n.dot(f.normal)) for f in v.link_faces), default=1)
                index[v] = (start + len(index), n, min(1.7, 1 / max(flat, 0.3)) * ink)
                points.append(v.co - origin)
            for f in bm.faces:
                ring = [index[v] for v in reversed(f.verts)]
                faces.append([r[0] for r in ring])
                names.append(CONTOUR)
                normals.extend(r[1] for r in ring)
                weights.extend(min(1.0, r[2] / 2) for r in ring)
        if bevel:
            sharp = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > radians(28)]
            bmesh.ops.bevel(
                bm,
                geom=sharp,
                offset=bevel,
                segments=steps,
                profile=0.5,
                affect="EDGES",
                clamp_overlap=True,
            )
            bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.0003)
            bm.normal_update()
        start = len(points)
        bm.verts.index_update()
        points.extend(v.co - origin for v in bm.verts)
        limit = cos(radians(crease))
        for f in bm.faces:
            faces.append([start + v.index for v in f.verts])
            names.append(mat)
            for v in f.verts:
                n = Vector()
                for other in v.link_faces:
                    if other.normal.dot(f.normal) > limit:
                        n += other.normal * other.calc_area()
                normals.append(n.normalized() if n.length > 1e-9 else f.normal.copy())
                weights.append(1.0)
        bm.free()
    mesh = obj.data
    mesh.from_pydata(points, [], faces)
    slots = list(dict.fromkeys(names))
    for n in slots:
        mesh.materials.append(k.materials[n])
    tint = mesh.color_attributes.new(name="Weight", type="BYTE_COLOR", domain="CORNER")
    for face, name in zip(mesh.polygons, names):
        face.material_index = slots.index(name)
        face.use_smooth = True
    for i, w in enumerate(weights):
        # The exporter writes linear values. color_srgb would bend the weight.
        tint.data[i].color = (w, w, w, 1)
    mesh.normals_split_custom_set([n.normalized() for n in normals])
    mesh.update()
    forms.clear()
    return obj


def draw_lines(objects, width=0.022):
    """Give the contours a thickness for a Blender preview. Never export this.

    The game does the same thing per frame in its vertex shader.
    """
    for obj in objects:
        mesh = obj.data
        if obj.type != "MESH" or CONTOUR not in mesh.materials:
            continue
        slot = mesh.materials.find(CONTOUR)
        weight = mesh.color_attributes["Weight"].data
        normals = [n.vector.copy() for n in mesh.corner_normals]
        shift = {}
        for face in mesh.polygons:
            if face.material_index == slot:
                for vertex, loop in zip(face.vertices, face.loop_indices):
                    shift[vertex] = normals[loop] * weight[loop].color[0] * 2 * width
        for vertex, offset in shift.items():
            mesh.vertices[vertex].co += offset


# ---------------------------------------------------------------- hard forms


def box(mat, center, size, top=(1, 1), shift=(0, 0), rot=(0, 0, 0), bevel=0.02, **kw):
    """A box whose top can be scaled and slid, turned about its own centre."""
    m = Euler(rot).to_matrix()
    c = Vector(center)
    w, d, h = (v / 2 for v in size)
    ring = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    verts = [c + m @ Vector((x * w, y * d, -h)) for x, y in ring]
    verts += [c + m @ Vector((x * w * top[0] + shift[0], y * d * top[1] + shift[1], h)) for x, y in ring]
    sides = [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]
    form(mat, verts, [(3, 2, 1, 0), (4, 5, 6, 7), *sides], bevel, **kw)


def side(mat, profile, x=0.0, bevel=0.025, **kw):
    """A silhouette in the YZ plane, (y, z, half width) per point, about x."""
    n = len(profile)
    verts = [(x + s * w, y, z) for s in SIDES for y, z, w in profile]
    sides = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    form(mat, verts, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1)), *sides], bevel, **kw)


def plan(mat, outline, z0, z1, top=1.0, bevel=0.02, **kw):
    """A plate cut from the XY plane."""
    n = len(outline)
    verts = [(x, y, z0) for x, y in outline] + [(x * top, y, z1) for x, y in outline]
    sides = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    form(mat, verts, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1)), *sides], bevel, **kw)


def mirror(outline):
    """Close a right-hand XY outline, listed front to back, on its other side."""
    return outline + [(-x, y) for x, y in reversed(outline)]


def slab(mat, corners, normal, depth, ink=0.0, **kw):
    """A flat printed shape with a little thickness."""
    n = len(corners)
    d = Vector(normal).normalized() * depth
    verts = [Vector(c) + d for c in corners] + [Vector(c) - d for c in corners]
    sides = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    form(mat, verts, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1)), *sides], ink=ink, **kw)


# ---------------------------------------------------------------- round forms


def grid(rows, closed=True):
    """Quads over equal rings with flat caps at both ends."""
    n = len(rows[0])
    verts = [v for row in rows for v in row]
    faces = []
    for j in range(len(rows) - 1):
        for i in range(n if closed else n - 1):
            a, b = j * n + i, j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    faces += [tuple(range(n)), tuple(range(len(verts) - 1, len(verts) - n - 1, -1))]
    return verts, faces


def lathe(mat, center, profile, axis="X", n=24, low=12, crease=40, **kw):
    """Turn (offset, radius) pairs about an axis or any direction vector."""
    axis = {"X": (1, 0, 0), "Y": (0, 1, 0), "Z": (0, 0, 1)}.get(axis, axis) if isinstance(axis, str) else axis
    a = Vector(axis).normalized()
    u = a.cross(Vector((0, 0, 1)) if abs(a.z) < 0.9 else Vector((0, 1, 0))).normalized()
    v = a.cross(u)
    count = n if detail else low
    c = Vector(center)
    rows = [
        [c + a * d + (u * cos(i * tau / count) + v * sin(i * tau / count)) * r for i in range(count)]
        for d, r in profile
    ]
    form(mat, *grid(rows), crease=crease, **kw)


def torus(mat, center, radius, bore, tilt=(0, 0, 0), n=22, low=10, m=8, **kw):
    r = Euler(tilt).to_matrix()
    count, m = (n, m) if detail else (low, 4)
    verts = [
        Vector(center)
        + r
        @ Vector(
            (
                (radius + bore * cos(j * tau / m)) * cos(i * tau / count),
                (radius + bore * cos(j * tau / m)) * sin(i * tau / count),
                bore * sin(j * tau / m),
            )
        )
        for i in range(count)
        for j in range(m)
    ]
    faces = [
        (i * m + j, ((i + 1) % count) * m + j, ((i + 1) % count) * m + (j + 1) % m, i * m + (j + 1) % m)
        for i in range(count)
        for j in range(m)
    ]
    form(mat, verts, faces, crease=80, **kw)


def smooth(points, radii, per):
    """Catmull-Rom through the points, so a bend is a curve and not an elbow."""
    if per < 2 or len(points) < 3:
        return points, radii
    out, sizes = [], []
    last = len(points) - 1
    for i in range(last):
        a, b, c, d = points[max(0, i - 1)], points[i], points[i + 1], points[min(last, i + 2)]
        for j in range(per):
            t = j / per
            out.append(
                0.5
                * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)
            )
            sizes.append(radii[i] + (radii[i + 1] - radii[i]) * t)
    return out + [points[-1]], sizes + [radii[-1]]


def tube(mat, points, radius, n=9, low=5, curve=3, **kw):
    points = [Vector(p) for p in points]
    radii = list(radius) if isinstance(radius, (list, tuple)) else [radius] * len(points)
    points, radii = smooth(points, radii, curve if detail else 1)
    count = n if detail else low
    rows, v = [], None
    for i, p in enumerate(points):
        axis = (points[min(i + 1, len(points) - 1)] - points[max(0, i - 1)]).normalized()
        u = axis.orthogonal().normalized() if v is None else axis.cross(v).normalized()
        v = u.cross(axis).normalized()
        rows.append(
            [p + max(radii[i], 0.0015) * (cos(j * tau / count) * u + sin(j * tau / count) * v) for j in range(count)]
        )
    kw.setdefault("crease", 75)
    form(mat, *grid(rows), **kw)


def ribbon(mat, points, widths, thickness, up=(0, 0, 1), curve=3, **kw):
    """A strap along a path. Its width runs along `up`."""
    points = [Vector(p) for p in points]
    points, widths = smooth(points, list(widths), curve if detail else 1)
    rows = []
    for i, p in enumerate(points):
        along = (points[min(i + 1, len(points) - 1)] - points[max(0, i - 1)]).normalized()
        h = Vector(up)
        h = (h - along * h.dot(along)).normalized()
        d = along.cross(h).normalized() * thickness / 2
        h = h * widths[i] / 2
        rows.append([p + h + d, p - h + d, p - h - d, p + h - d])
    form(mat, *grid(rows), **kw)


def ball(mat, center, radii, rot=(0, 0, 0), n=16, low=8, power=1.0, **kw):
    m = Euler(rot).to_matrix()
    count = n if detail else low
    steps = max(4, count // 2)

    def e(v):
        return copysign(abs(v) ** power, v)

    rows = []
    for j in range(steps + 1):
        t = (j / steps - 0.5) * 3.1385
        rows.append(
            [
                Vector(center)
                + m
                @ Vector(
                    (
                        radii[0] * e(cos(t)) * e(cos(i * tau / count)),
                        radii[1] * e(cos(t)) * e(sin(i * tau / count)),
                        radii[2] * e(sin(t)),
                    )
                )
                for i in range(count)
            ]
        )
    kw.setdefault("crease", 80)
    form(mat, *grid(rows), **kw)


def torso(mat, sections, n=16, low=8, power=0.8, **kw):
    """Stacked ovals: (centre y, z, x radius, y radius)."""
    count = n if detail else low

    def e(v):
        return copysign(abs(v) ** power, v)

    rows = [
        [(rx * e(cos(i * tau / count)), y + ry * e(sin(i * tau / count)), z) for i in range(count)]
        for y, z, rx, ry in sections
    ]
    form(mat, *grid(rows), crease=70, **kw)


class Skull:
    """A head you can print on.

    Angles are in degrees. `t` runs over the head in the plane of symmetry, from
    0 at the face past 90 on top to 180 at the nape. `a` runs sideways to an ear
    at 90. Visors, stripes and straps are patches of the same surface, so they
    hug the head instead of cutting through it.
    """

    def __init__(self, center, radii, power=1.0, jaw=0.2, tail=1.0):
        self.c, self.r, self.p, self.jaw, self.tail = Vector(center), radii, power, jaw, tail

    def at(self, a, t, lift=0.0):
        a, t = radians(a), radians(t)
        d = [sin(a), cos(a) * cos(t), cos(a) * sin(t)]
        q = 2 / self.p
        size = sum(abs(v) ** q for v in d) ** (1 / q)
        x, y, z = (v / size for v in d)
        rx, ry, rz = (r + lift for r in self.r)
        rx *= 1 - self.jaw * max(0.0, -z)
        if y < 0:
            ry *= self.tail
        return self.c + Vector((x * rx, y * ry, z * rz))

    def dome(self, mat, n=20, low=10, **kw):
        count = n if detail else low
        steps = max(5, count // 2)
        rows = [
            [self.at(-89.6 + 179.2 * j / steps, i * 360 / count) for i in range(count)] for j in range(steps + 1)
        ]
        kw.setdefault("crease", 80)
        form(mat, *grid(rows), **kw)

    def patch(self, mat, a, t0, t1, lift=0.012, depth=0.02, steps=8, rows=3, ink=0.0, **kw):
        """Cover a0..a1. t0 and t1 are angles, or functions of a for a slant."""
        if not detail:
            steps, rows = max(2, steps // 2), max(1, rows // 2)
        low = t0 if callable(t0) else lambda _: t0
        high = t1 if callable(t1) else lambda _: t1
        verts, faces = [], []
        n = rows + 1
        for lifted in (lift, lift - depth):
            for i in range(steps + 1):
                u = a[0] + (a[1] - a[0]) * i / steps
                verts += [self.at(u, low(u) + (high(u) - low(u)) * j / rows, lifted) for j in range(n)]
        back = (steps + 1) * n
        for i in range(steps):
            for j in range(rows):
                q = (i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j)
                faces += [q, tuple(back + v for v in reversed(q))]
        for i in range(steps):
            for j in (0, rows):
                faces.append((i * n + j, (i + 1) * n + j, back + (i + 1) * n + j, back + i * n + j))
        for j in range(rows):
            for i in (0, steps):
                faces.append((i * n + j, i * n + j + 1, back + i * n + j + 1, back + i * n + j))
        kw.setdefault("crease", 40)
        form(mat, verts, faces, ink=ink, **kw)


def digits(mat, text, center, right, up, height, depth=0.008, **kw):
    """Hard-cut race numbers. Geometry stays crisp where a small texture smears."""
    right, up = Vector(right).normalized(), Vector(up).normalized()
    normal = right.cross(up)
    glyphs = {
        "0": [[(0, 0), (0.62, 0), (0.62, 0.22), (0, 0.22)], [(0, 0.78), (0.62, 0.78), (0.62, 1), (0, 1)],
              [(0, 0.2), (0.21, 0.2), (0.21, 0.8), (0, 0.8)], [(0.41, 0.2), (0.62, 0.2), (0.62, 0.8), (0.41, 0.8)]],
        "7": [[(0, 0.77), (0.64, 0.77), (0.64, 1), (0, 1)], [(0.14, 0), (0.38, 0), (0.64, 0.8), (0.4, 0.8)]],
    }
    width = 0.76
    for i, char in enumerate(text):
        for poly in glyphs[char]:
            slab(
                mat,
                [
                    Vector(center)
                    + right * height * ((i - len(text) / 2) * width + 0.06 + x + 0.18 * (y - 0.5))
                    + up * height * (y - 0.5)
                    for x, y in poly
                ],
                normal,
                depth,
                **kw,
            )
