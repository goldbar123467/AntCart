"""Clean forms for cel shading. Units are metres, +Y forward, Z up, +X right.

A hard light threshold shows every wobble in a surface, so nothing here takes its
light from flat facets. Round forms carry the normals of the true surface, worked
out from the formula that drew them. Flat panels stay perfectly flat and a small
bevel carries the whole turn of light.

Round things are round. `n` is the number of sides in full. Up to 8 it is taken
as drawn, for hex nuts and thin wires. From 9 on it is the least there will be:
bigger circles get more by themselves, so that no corner shows in a close-up.

Every form also adds its own contour: the same shell before bevelling, turned
inside out, with one averaged normal per corner. src/render/toon.ts pushes it out
along that normal, so the ink keeps a sane width at any distance. The line weight
travels in the contour's vertex colour (red, halved). Large forms add it a second
time as "Contour.Outer". The game draws that one thicker and pushes it back behind
the racer, so it only shows around the outside.

Set `detail` to 0 for the distant mesh. The same calls then use fewer sides, skip
the bevel and leave out whatever was marked near=True. Both levels share their
silhouette, their paint names and their ink.

`decal` lays a printed patch on whatever was drawn before it. Read its docstring.
"""

from math import ceil, copysign, cos, pi, radians, sin, sqrt, tau
from os import environ

import bmesh
import bpy
import kit as k
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree

SIDES = (-1, 1)
CONTOUR = "Contour"
OUTER = "Contour.Outer"
INK = (CONTOUR, OUTER)
detail = 1
forms = []
prints = []
origin = Vector()


def paints(colors):
    for name, rgb in colors.items():
        k.paint(name, rgb)
    for name in (*colors, *INK):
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
    prints.clear()
    origin = Vector(pivot)
    obj = bpy.data.objects.new(name, bpy.data.meshes.new(name))
    k.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = origin - (parent.matrix_world.translation if parent else Vector())
    bpy.context.view_layer.update()
    k.kit.append(obj)
    return obj


def form(mat, verts, faces, bevel=0.0, ink=1.0, crease=50.0, steps=1, near=False, normals=None, line=None, far=None):
    """Any closed shell. Winding and doubled corners are sorted out for you.

    `normals` holds the true surface normal for every corner of every face, as a
    list of lists in the order of `faces`. Without it, faces that meet at less
    than `crease` degrees are smoothed together. `line` gives the contour a shell
    of its own, (verts, faces), and `far` a coarser one for the line around the
    outside. far=False leaves that one out, for a form that is always seen in front
    of the kart itself. Run with INKFORM_STATS=1 to see what every form costs.
    """
    if near and not detail:
        return
    forms.append((mat, [Vector(v) for v in verts], faces, bevel if detail else 0.0, ink, crease, steps, normals, line, far))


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


def chamfer(bm, size, steps):
    """Bevel the sharp edges and return the faces that this made."""
    sharp = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > radians(28)]
    made = bmesh.ops.bevel(
        bm, geom=sharp, offset=size, segments=steps, profile=0.5, affect="EDGES", clamp_overlap=True
    )["faces"]
    made = set(made)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.0003)
    bm.normal_update()
    return {f for f in bm.faces if f in made}


def contour(bm):
    """Corners, faces and per-corner (index, normal, line weight), inside out."""
    index, points, rings = {}, [], []
    for v in bm.verts:
        # Average by corner angle so a triangulated side counts once.
        n = sum((f.normal * corner_angle(f, v) for f in v.link_faces), Vector())
        n = n.normalized() if n.length > 1e-6 else Vector((0, 0, 1))
        # A box corner moves its faces out by less than the line width.
        flat = min((max(0.0, n.dot(f.normal)) for f in v.link_faces), default=1)
        index[v] = (len(points), n, min(1.75, 1 / max(flat, 0.3)))
        points.append(v.co.copy())
    for f in bm.faces:
        rings.append([index[v] for v in reversed(f.verts)])
    return points, rings


def exact(verts, faces, normals):
    """Faces with given normals: drop what has no area and wind the rest outward."""
    for ring, ns in zip(faces, normals):
        keep = []
        for i, n in zip(ring, ns):
            if all((verts[i] - verts[j]).length > 0.0002 for j, _ in keep):
                keep.append((i, n))
        if len(keep) < 3:
            continue
        face = Vector()
        for (a, _), (b, _) in zip(keep, keep[1:] + keep[:1]):
            face += verts[a].cross(verts[b])
        if face.dot(sum((n for _, n in keep), Vector())) < 0:
            keep.reverse()
        yield [i for i, _ in keep], [n for _, n in keep]


def report(mat, faces, since, own):
    if "INKFORM_STATS" in environ and detail:
        count = lambda rings: sum(len(f) - 2 for f in rings)
        print(f"    {mat:14s} {count(own):6d} and {count(faces[since:]):6d} of ink")


def finish(obj):
    """Join the forms, one material slot per paint and one contour."""
    points, faces, names, normals, weights = [], [], [], [], []
    for mat, verts, polys, bevel, ink, crease, steps, given, line, far in forms:
        bm = shell(*(line or (verts, polys)))
        tally = len(faces)
        if ink:
            # A wide bevel rounds the silhouette, and the line has to follow it.
            if bevel >= 0.03:
                chamfer(bm, bevel, 1)
            corners, rings = contour(bm)
            size = [max(v[i] for v in corners) - min(v[i] for v in corners) for i in range(3)]
            shells = [(CONTOUR, corners, rings)]
            if detail and far is not False and ink >= 0.8 and Vector(size).length > 0.3:
                if far and not line:
                    bm.free()
                    bm = shell(*far)
                    corners, rings = contour(bm)
                shells.append((OUTER, corners, rings))
            for name, corners, rings in shells:
                start = len(points)
                points.extend(v - origin for v in corners)
                for ring in rings:
                    faces.append([start + r[0] for r in ring])
                    names.append(name)
                    normals.extend(r[1] for r in ring)
                    weights.extend(min(1.0, r[2] * ink / 2) for r in ring)
        start = len(points)
        if given:
            bm.free()
            report(mat, faces, tally, polys)
            points.extend(v - origin for v in verts)
            for ring, ns in exact(verts, polys, given):
                faces.append([start + i for i in ring])
                names.append(mat)
                normals.extend(ns)
                weights.extend(1.0 for _ in ring)
            continue
        if line or (ink and bevel >= 0.03):
            bm.free()
            bm = shell(verts, polys)
        made = chamfer(bm, bevel, steps) if bevel else set()
        report(mat, faces, tally, [f.verts for f in bm.faces])
        bm.verts.index_update()
        points.extend(v.co - origin for v in bm.verts)
        limit = cos(radians(crease))
        for f in bm.faces:
            faces.append([start + v.index for v in f.verts])
            names.append(mat)
            for v in f.verts:
                near = [o for o in v.link_faces if o.normal.dot(f.normal) > limit]
                # Panels keep their own normal to the very edge. Only the bevel
                # between them turns, so a flat side takes one flat tone.
                n = sum((o.normal * o.calc_area() for o in [o for o in near if o not in made] or near), Vector())
                normals.append(n.normalized() if n.length > 1e-9 else f.normal.copy())
                weights.append(1.0)
        bm.free()
    coords = {}
    for args in prints:
        patch(args, points, faces, names, normals, weights, coords)
    mesh = obj.data
    mesh.from_pydata(points, [], faces)
    slots = list(dict.fromkeys(names))
    for n in slots:
        mesh.materials.append(k.materials[n])
    tint = mesh.color_attributes.new(name="Weight", type="FLOAT_COLOR", domain="CORNER")
    for face, name in zip(mesh.polygons, names):
        face.material_index = slots.index(name)
        face.use_smooth = True
    for i, w in enumerate(weights):
        # The exporter writes linear values. color_srgb would bend the weight.
        tint.data[i].color = (w, w, w, 1)
    # A print is white anyway. Its colour tells the place on the picture, which
    # leaves the texture coordinates to the paint that is sprayed on the panel.
    for i, corners in coords.items():
        for loop, (u, v) in zip(mesh.polygons[i].loop_indices, corners):
            tint.data[loop].color = (u, v, 1, 1)
    mesh.normals_split_custom_set([n.normalized() for n in normals])
    mesh.update()
    forms.clear()
    prints.clear()
    return obj


# -------------------------------------------------------- sheets for spraying

# Where each piece lies on the one square that a racer's paint is sprayed on, as
# (left, bottom, size). They never overlap, so any parts go together. All four
# wheels share theirs.
REGIONS = {
    "Hull": (0.0, 0.0, 0.625),
    "Tail": (0.625, 0.0, 0.375),
    "Nose": (0.625, 0.375, 0.375),
    "Engine": (0.0, 0.625, 0.3125),
    "Exhaust": (0.3125, 0.625, 0.3125),
    "Wheels": (0.625, 0.75, 0.25),
    "Topper": (0.875, 0.75, 0.125),
}
# Bare sheet between two pieces and around a region, in parts of the whole
# square: 5 pixels of 2048. Whoever sprays has to paint 3 pixels over each edge.
GAP = 5 / 2048
# No piece gets more room than this per metre, so that small parts are not finer
# than the hull.
DENSITY = 0.24


def charts(points, polys):
    """Unfold faces into flat pieces, as one would cut the panel out of card.

    Each piece starts with the largest face left and folds its neighbours down
    along the shared edge. A face stays out if it would stretch by more than a
    tenth, lie over another one or turn too far away. Returns {corner: (u, v)}
    in metres for each piece, with its list of faces.
    """
    spans = []
    for ring in polys:
        p = [points[i] for i in ring]
        spans.append(sum(((a - p[0]).cross(b - p[0]) for a, b in zip(p[1:], p[2:])), Vector()))
    beside = {}
    for f, ring in enumerate(polys):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            beside.setdefault(frozenset((a, b)), []).append(f)

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    def overlap(p, q):
        """Two outlines that share more than an edge. Good for hollow ones too."""
        if min(v[0] for v in p) >= max(v[0] for v in q) or min(v[0] for v in q) >= max(v[0] for v in p):
            return False
        if min(v[1] for v in p) >= max(v[1] for v in q) or min(v[1] for v in q) >= max(v[1] for v in p):
            return False
        for a, b in zip(p, p[1:] + p[:1]):
            for c, d in zip(q, q[1:] + q[:1]):
                if cross(a, b, c) * cross(a, b, d) < -1e-14 and cross(c, d, a) * cross(c, d, b) < -1e-14:
                    return True

        def within(v, ring):
            odd = False
            for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
                if (ay > v[1]) != (by > v[1]) and v[0] < (bx - ax) * (v[1] - ay) / (by - ay) + ax:
                    odd = not odd
            return odd

        def middle(ring):
            """A point just inside the longest edge."""
            a, b = max(zip(ring, ring[1:] + ring[:1]), key=lambda e: (e[0][0] - e[1][0]) ** 2 + (e[0][1] - e[1][1]) ** 2)
            return a[0] * 0.5 + b[0] * 0.5 - (b[1] - a[1]) * 1e-3, a[1] * 0.5 + b[1] * 0.5 + (b[0] - a[0]) * 1e-3

        return within(middle(p), q) or within(middle(q), p)

    left = set(range(len(polys)))
    out = []
    for seed in sorted(left, key=lambda f: -spans[f].length):
        if seed not in left or spans[seed].length < 1e-10:
            continue
        up = spans[seed].normalized()
        ring = polys[seed]
        x = max(((points[b] - points[a]) for a, b in zip(ring, ring[1:] + ring[:1])), key=lambda e: e.length)
        x = (x - up * x.dot(up)).normalized()
        y = up.cross(x)
        flat = {i: ((points[i] - points[ring[0]]).dot(x), (points[i] - points[ring[0]]).dot(y)) for i in ring}
        faces, shapes = [seed], [[flat[i] for i in ring]]
        left.discard(seed)
        queue = [seed]
        while queue:
            f = queue.pop(0)
            ring = polys[f]
            edges = sorted(zip(ring, ring[1:] + ring[:1]), key=lambda e: -(points[e[0]] - points[e[1]]).length)
            for a, b in edges:
                for g in beside[frozenset((a, b))]:
                    n = spans[g]
                    if g not in left or n.length < 1e-10:
                        continue
                    n = n.normalized()
                    if n.dot(up) < -0.1 or n.dot(spans[f].normalized()) < 0.45:
                        continue
                    # Fold g down along the edge from b to a.
                    along = (points[a] - points[b]).normalized()
                    side = n.cross(along)
                    (bu, bv), (au, av) = flat[b], flat[a]
                    size = max(((au - bu) ** 2 + (av - bv) ** 2) ** 0.5, 1e-9)
                    du, dv = (au - bu) / size, (av - bv) / size
                    spot = {}
                    for i in polys[g]:
                        d = points[i] - points[b]
                        p, q = d.dot(along), d.dot(side)
                        spot[i] = flat.get(i, (bu + du * p - dv * q, bv + dv * p + du * q))
                    shape = [spot[i] for i in polys[g]]
                    if any(
                        abs(((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5 / max((points[i] - points[j]).length, 1e-9) - 1) > 0.1
                        for i, j, p, q in zip(polys[g], polys[g][1:] + polys[g][:1], shape, shape[1:] + shape[:1])
                    ) or any(overlap(shape, other) for other in shapes):
                        continue
                    flat.update(spot)
                    faces.append(g)
                    shapes.append(shape)
                    left.discard(g)
                    queue.append(g)
        out.append((flat, faces))
    return out


def settle(boxes, scale, gap):
    """Place boxes in a unit square along a skyline, tall ones first. None if they
    do not fit."""
    line = [(0.0, 0.0, 1.0)]  # left, height, width
    spots = [None] * len(boxes)
    for i in sorted(range(len(boxes)), key=lambda i: -max(boxes[i])):
        best = None
        for turned in (False, True):
            w, h = (v * scale + gap for v in (boxes[i][::-1] if turned else boxes[i]))
            for j, (x, _, _) in enumerate(line):
                if x + w > 1 + 1e-9:
                    break
                top, waste, m = 0.0, 0.0, j
                reach = x
                while reach < x + w - 1e-9:
                    top = max(top, line[m][1])
                    reach = line[m][0] + line[m][2]
                    m += 1
                for a, b, c in line[j:m]:
                    waste += (top - b) * (min(a + c, x + w) - a)
                if top + h <= 1 + 1e-9:
                    score = (top + h + waste / w, x)
                    if best is None or score < best[0]:
                        best = score, x, top, w, h, turned
        if best is None:
            return None
        _, x, top, w, h, turned = best
        spots[i] = x, top, turned
        fresh = [(x, top + h, w)]
        for a, b, c in line:
            if a < x:
                fresh.append((a, b, min(c, x - a)))
            if a + c > x + w + 1e-9:
                fresh.append((max(a, x + w), b, a + c - max(a, x + w)))
        line = sorted(v for v in fresh if v[2] > 1e-9)
    return spots


def under_prints(obj):
    mesh = obj.data
    names = [m.name for m in mesh.materials]
    panels = [f for f in mesh.polygons if names[f.material_index].startswith("Body")]
    printed = [f for f in mesh.polygons if names[f.material_index].startswith("Print.") and "|Body" in names[f.material_index]]
    if not printed:
        return
    tree = BVHTree.FromPolygons([v.co for v in mesh.vertices], [list(f.vertices) for f in panels])
    uv = mesh.uv_layers.active.data
    for f in printed:
        _, _, hit, _ = tree.find_nearest(f.center)
        panel = panels[hit]
        # The flat map of the panel, carried on beyond its edges.
        at = [mesh.vertices[i].co for i in panel.vertices]
        to = [uv[i].uv.copy() for i in panel.loop_indices]
        far = max(range(2, len(at)), key=lambda i: (at[1] - at[0]).cross(at[i] - at[0]).length)
        a, b, d = at[1] - at[0], at[far] - at[0], None
        n = a.cross(b)
        for loop, i in zip(f.loop_indices, f.vertices):
            d = mesh.vertices[i].co - at[0]
            s, t = d.cross(b).dot(n) / n.dot(n), a.cross(d).dot(n) / n.dot(n)
            uv[loop].uv = to[0] + (to[1] - to[0]) * s + (to[far] - to[0]) * t


def unwrap(objects, region):
    """Lay every Body face of a model flat, for spraying. Few seams, even density.

    The game mixes a sprayed sheet into these faces, see sprayRacer in
    src/render/racerBatch.ts. Prints get the place of the panel below them. Returns
    how many parts of the whole square a metre gets, or 0 without any Body paint.
    """
    left, bottom, room = REGIONS[region]
    pieces = []
    for obj in objects:
        mesh = obj.data
        mine = {i for i, m in enumerate(mesh.materials) if m.name.split(".")[0] == "Body"}
        faces = [f for f in mesh.polygons if f.material_index in mine]
        if not faces:
            continue
        places = [v.co for v in mesh.vertices]
        for flat, members in charts(places, [list(f.vertices) for f in faces]):
            # Turn each piece the way that needs the smallest box.
            spots = list(flat.values())
            best = None
            for step in range(18):
                c, q = cos(step * pi / 36), sin(step * pi / 36)
                us, vs = [u * c - v * q for u, v in spots], [u * q + v * c for u, v in spots]
                size = max(us) - min(us), max(vs) - min(vs)
                if best is None or size[0] * size[1] < best[0]:
                    best = size[0] * size[1], size, {i: (u - min(us), v - min(vs)) for i, u, v in zip(flat, us, vs)}
            pieces.append((obj, [faces[m] for m in members], best[1], best[2]))
        obj["sheet"] = 1
    if not pieces:
        return 0
    boxes = [size for _, _, size, _ in pieces]
    gap = GAP / room
    low, high = 0.0, min(DENSITY / room, 1 / max(max(b) for b in boxes))
    spots = settle(boxes, high, gap)
    if spots:
        low = high
    else:
        for _ in range(12):
            middle = (low + high) / 2
            tried = settle(boxes, middle, gap)
            low, high, spots = (middle, high, tried) if tried else (low, middle, spots)
    if not spots:
        raise ValueError(f"{objects[0].name}: {len(boxes)} pieces do not fit on the {region} sheet")
    for (obj, faces, size, flat), (x, y, turned) in zip(pieces, spots):
        sheet = obj.data.uv_layers.active or obj.data.uv_layers.new(name="Print")
        for f in faces:
            for loop, i in zip(f.loop_indices, f.vertices):
                u, v = flat[i]
                u, v = (size[1] - v, u) if turned else (u, v)
                # The exporter turns v over. Turned over here too, letters on the
                # sheet read the right way round on the kart.
                sheet.data[loop].uv = (left + room * (x + gap / 2 + u * low), 1 - bottom - room * (y + gap / 2 + (size[0] if turned else size[1]) * low - v * low))
    for obj in objects:
        if obj.get("sheet"):
            under_prints(obj)
    if "INKFORM_STATS" in environ:
        print(f"    {len(pieces)} pieces to spray, {sum(a * b for a, b in boxes) * low * low:.0%} of the {region} sheet in boxes")
    return low * room


# ----------------------------------------------------------------- decals

# Width over height of each kind of print.
SHAPES = {"Number": 1.3, "Side": 3.2, "Small": 1.0}


def decal(kind, corners, on, lift=0.0015, steps=(8, 4), fit=True):
    """Print on a panel. The player picks what: src/render/kartPrint.ts.

        decal("Number", [(-.2, 1.0, .4), (.2, 1.0, .4), (.2, .6, .52), (-.2, .6, .52)], on="Body.Razor")

    kind     "Number" for the start number, 1.3 times as wide as high.
             "Side" for the long decal along a flank, 3.2 times as wide.
             "Small" for the round emblem that goes with it, a square.
    corners  Four points as somebody reading it sees them: bottom left, bottom
             right, top right, top left. They only have to be near the panel, up to
             8 cm off. The patch is dropped onto the surface along their common
             normal and takes over its curve and its light, so it never floats
             and never shows an edge. Leave a centimetre to the end of the panel.
    on       The paint of the panel, which must be in this same object (between
             begin and finish) in any order. Clean areas of the patch show it.
    fit      Shrink the rectangle to the shape of the print, so nothing stretches.

    Draw both flanks with a call each. The right order of corners keeps numbers
    readable, and flames always point backwards by themselves. Costs 2 triangles on
    a flat panel, up to 64 on a round one. The distant model has no prints.
    """
    if detail:
        prints.append((kind, [Vector(c) for c in corners], on, lift, steps, fit))


def patch(args, points, faces, names, normals, weights, coords):
    kind, (a, b, c, d), on, lift, (nu, nv), fit = args
    if fit:
        mid = (a + b + c + d) / 4
        wide, high = ((b - a).length + (c - d).length) / 2, ((d - a).length + (c - b).length) / 2
        ratio = SHAPES[kind] / (wide / high)
        right, up = (b - a + c - d) / 4, (d - a + c - b) / 4
        right, up = (right, up / ratio) if ratio > 1 else (right * ratio, up)
        a, b, c, d = mid - right - up, mid + right - up, mid + right + up, mid - right + up
    out = (c - a).cross(d - b).normalized()
    target = [i for i, name in enumerate(names) if name == on]
    if not target:
        raise ValueError(f"decal {kind}: nothing here is painted {on}")
    # Triangles with their normals, so the print takes exactly the light below it.
    loops, starts = 0, []
    for f in faces:
        starts.append(loops)
        loops += len(f)
    tris, ns = [], []
    for i in target:
        for j in range(1, len(faces[i]) - 1):
            tris.append([points[faces[i][q]] + origin for q in (0, j, j + 1)])
            ns.append([normals[starts[i] + q] for q in (0, j, j + 1)])
    tree = BVHTree.FromPolygons([p for t in tris for p in t], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(tris))])

    def land(u, v):
        p = a.lerp(b, u).lerp(d.lerp(c, u), v)
        hit, _, tri, _ = tree.ray_cast(p + out * 0.08, -out, 0.18)
        if hit is None:
            hit, _, tri, far = tree.find_nearest(p)
            if far > 0.04:
                print(f"WARN decal {kind} on {on}: a corner hangs {far * 100:.0f} cm beside the panel")
        q0, q1, q2 = tris[tri]
        area = (q1 - q0).cross(q2 - q0)
        w = [max(0.0, (y - hit).cross(z - hit).dot(area)) for y, z in ((q1, q2), (q2, q0), (q0, q1))]
        n = sum((m * s for m, s in zip(ns[tri], w)), Vector()).normalized()
        return hit + n * lift, n

    spots = [[land(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)]
    ends = (0, 0), (0, nu), (nv, nu), (nv, 0)
    (p0, m), (p1, _), (p2, _), (p3, _) = (spots[j][i] for j, i in ends)
    if all(
        (spots[j][i][0] - p0.lerp(p1, i / nu).lerp(p3.lerp(p2, i / nu), j / nv)).length < 0.0008
        and spots[j][i][1].dot(m) > 0.9998
        for j in range(nv + 1)
        for i in range(nu + 1)
    ):
        spots, nu, nv = [[spots[0][0], spots[0][nu]], [spots[nv][0], spots[nv][nu]]], 1, 1
    # The nose lies to the right on one flank and to the left on the other.
    tag = "Print." + kind + (".Left" if kind == "Side" and (b - a).y < -0.5 * (b - a).length else "")
    name = tag + "|" + on
    if name not in k.materials:
        k.materials[name] = k.materials[on].copy()
        k.materials[name].name = name
    start = len(points)
    for row in spots:
        points.extend(p - origin for p, _ in row)
    for j in range(nv):
        for i in range(nu):
            ring = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]
            coords[len(faces)] = [(x / nu, y / nv) for y, x in ring]
            faces.append([start + y * (nu + 1) + x for y, x in ring])
            names.append(name)
            normals.extend(spots[y][x][1] for y, x in ring)
            weights.extend(1.0 for _ in ring)


def draw_lines(objects, width=0.022):
    """Give the contours a thickness for a Blender preview. Never export this.

    The game does the same thing per frame in its vertex shader.
    """
    for obj in objects:
        mesh = obj.data
        if obj.type != "MESH" or "Weight" not in mesh.color_attributes:
            continue
        weight = mesh.color_attributes["Weight"].data
        normals = [n.vector.copy() for n in mesh.corner_normals]
        shift = {}
        for face in mesh.polygons:
            if mesh.materials[face.material_index].name in INK:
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


def sides(n, low, radius, slack=0.0007):
    """How many sides a circle needs to stay within `slack` metres of round."""
    if not detail:
        return low
    return n if n <= 8 else 2 * ceil(max(n, min(72, pi / sqrt(2 * slack / max(radius, 1e-4)))) / 2)


def thinned(rows):
    """Every other ring, and every other point of a fine one. The line around the
    outside is wide enough to hide the difference."""
    n = len(rows[0])
    if n >= 40 and n % 2 == 0:
        rows = [row[::2] for row in rows]
    return grid(rows[:-1:2] + rows[-1:]) if len(rows) > 6 else grid(rows)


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


def lit_grid(rows, normals):
    """grid() with a normal for each point. `normals` may give each strip of quads
    its own pair of rows, [(near row, far row), ...], where an edge is hard."""
    verts, faces = grid(rows)
    n = len(rows[0])
    pairs = normals if isinstance(normals[0], tuple) else list(zip(normals, normals[1:]))
    out = [
        [near[i], near[(i + 1) % n], far[(i + 1) % n], far[i]] for near, far in pairs for i in range(n)
    ]
    def newell(ids):
        ring = [verts[i] for i in ids]
        return sum(((a - ring[0]).cross(b - ring[0]) for a, b in zip(ring, ring[1:])), Vector())

    # Both caps wind against the walls, so the walls tell which way they face.
    for cap, first in ((faces[-2], 0), (faces[-1], len(faces) - 2 - n)):
        walls = sum(newell(faces[i]).dot(out[i][0]) for i in range(first, first + n))
        flat = newell(cap) * (-1 if walls > 0 else 1)
        out.append([flat.normalized() if flat.length > 1e-9 else out[first][0]] * n)
    return verts, faces, out


def slope(at, u, v, out, e=1e-3):
    """The normal of a surface at(u, v), turned to the side of `out`."""
    n = (at(u + e, v) - at(u - e, v)).cross(at(u, v + e) - at(u, v - e))
    if n.length < 1e-12:
        return out.normalized()
    n.normalize()
    return -n if n.dot(out) < 0 else n


def rounded(profile, size, steps, crease):
    """Round the corners of an open (offset, radius) line. Arc ends keep the
    normal of the straight they touch, so discs and drums stay flat."""
    pts = [Vector(p) for p in profile]
    segs = [b - a for a, b in zip(pts, pts[1:])]
    out, hard = [pts[0]], set()
    for i in range(1, len(pts) - 1):
        a, b = segs[i - 1], segs[i]
        turn = a.angle(b, 0)
        cut = min(size, a.length * 0.45, b.length * 0.45)
        if turn < radians(max(crease, 20)) or cut < 0.0008:
            out.append(pts[i])
            continue
        p, q = pts[i] - a.normalized() * cut, pts[i] + b.normalized() * cut
        first = len(out)
        for j in range(steps + 1):
            t = j / steps
            # A quadratic curve hugs the corner and leaves along both straights.
            out.append(p * (1 - t) ** 2 + pts[i] * 2 * t * (1 - t) + q * t**2)
        hard.update(range(first, first + steps))
    return out, hard


def lathe(mat, center, profile, axis="X", n=24, low=12, crease=40, bevel=0.0, steps=2, **kw):
    """Turn (offset, radius) pairs about an axis or any direction vector.

    Corners of the line that turn by more than `crease` stay hard edges. Give a
    `bevel` to round them over that many metres, which catches a clean strip of
    light. Fewer than nine sides make a nut, not a circle.
    """
    axis = {"X": (1, 0, 0), "Y": (0, 1, 0), "Z": (0, 0, 1)}.get(axis, axis) if isinstance(axis, str) else axis
    a = Vector(axis).normalized()
    u = a.cross(Vector((0, 0, 1)) if abs(a.z) < 0.9 else Vector((0, 1, 0))).normalized()
    v = a.cross(u)
    c = Vector(center)
    count = sides(n, low, max(r for _, r in profile))
    line, arcs = rounded(profile, bevel, steps, crease) if bevel and detail else ([Vector(p) for p in profile], set())
    segs = [q - p for p, q in zip(line, line[1:])]
    area = sum(d.x * (p.y + q.y) for d, p, q in zip(segs, line, line[1:]))
    # Outward in the plane of the profile, as (along the axis, away from it).
    flat = [Vector((-d.y, d.x)).normalized() * copysign(1, area or 1) for d in segs]

    def edge(i, j):
        """Normal at point i as strip j sees it."""
        near = [m for m in (i - 1, i) if 0 <= m < len(segs) and flat[m].length and flat[m].angle(flat[j], 0) < radians(crease) + 1e-4]
        if arcs and len(near) == 2:
            straight = [m for m in near if m not in arcs]
            near = straight if len(straight) == 1 else near
        # Long straights keep their own direction next to a short, rounded shoulder.
        n = sum((flat[m] * segs[m].length ** (1 if m in arcs else 2) for m in near), Vector((0, 0)))
        return n.normalized() if n.length else flat[j]

    around = lambda n: [u * cos(i * tau / n) + v * sin(i * tau / n) for i in range(n)]
    ring = lambda points, spokes: [[c + a * d + s * r for s in spokes] for d, r in points]
    spokes = around(count)
    rows = ring(line, spokes)
    turn = lambda n: [s * n.y + a * n.x for s in spokes]
    verts, faces, normals = lit_grid(rows, [(turn(edge(j, j)), turn(edge(j + 1, j))) for j in range(len(segs))])
    if 360 / n > crease and n < 9:
        for j in range(len(segs)):
            m = edge(j, j)
            for i in range(count):
                half = (spokes[i] + spokes[(i + 1) % count]).normalized()
                normals[j * count + i] = [half * m.y + a * m.x] * 4
    # The line gets by with half the sides, laid half inside and half outside the
    # true circle.
    half = count // 2 if count >= 24 else count
    grow = (1 + 1 / cos(pi / half)) / 2 if half < count else 1
    line = grid(ring([(d, r * grow) for d, r in profile], around(half))) if arcs or half < count else None
    form(mat, verts, faces, normals=normals, line=line, **kw)


def torus(mat, center, radius, bore, tilt=(0, 0, 0), n=22, low=10, m=8, **kw):
    r = Euler(tilt).to_matrix()
    count, m = (sides(n, low, radius + bore), max(m, min(16, sides(9, 4, bore)))) if detail else (low, 4)
    verts, out = [], []
    for i in range(count):
        spoke = Vector((cos(i * tau / count), sin(i * tau / count), 0))
        for j in range(m):
            d = spoke * cos(j * tau / m) + Vector((0, 0, sin(j * tau / m)))
            verts.append(Vector(center) + r @ (spoke * radius + d * bore))
            out.append(r @ d)
    faces = [
        (i * m + j, ((i + 1) % count) * m + j, ((i + 1) % count) * m + (j + 1) % m, i * m + (j + 1) % m)
        for i in range(count)
        for j in range(m)
    ]
    kw.setdefault("crease", 80)
    form(mat, verts, faces, normals=[[out[i] for i in f] for f in faces], **kw)


def smooth(points, radii, per):
    """Catmull-Rom through the points, so a bend is a curve and not an elbow."""
    if per < 2 or len(points) < 3:
        return points, radii
    out, sizes = [], []
    last = len(points) - 1

    def bend(a, b, c, d, t):
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)

    for i in range(last):
        ids = max(0, i - 1), i, i + 1, min(last, i + 2)
        for j in range(per):
            t = j / per
            out.append(bend(*(points[q] for q in ids), t))
            # Swell like a drop, but never beyond the sizes that were asked for.
            low, high = sorted((radii[i], radii[i + 1]))
            sizes.append(max(low, min(high * 1.12, bend(*(radii[q] for q in ids), t))))
    return out + [points[-1]], sizes + [radii[-1]]


def tube(mat, points, radius, n=9, low=5, curve=5, **kw):
    points = [Vector(p) for p in points]
    radii = list(radius) if isinstance(radius, (list, tuple)) else [radius] * len(points)
    points, radii = smooth(points, radii, curve if detail else 1)
    kw.setdefault("crease", 75)
    count = sides(n, low, max(radii))
    last = len(points) - 1
    rows, out, v = [], [], None
    for i, p in enumerate(points):
        axis = points[min(i + 1, last)] - points[max(0, i - 1)]
        taper = (radii[min(i + 1, last)] - radii[max(0, i - 1)]) / max(axis.length, 1e-6)
        axis = axis.normalized()
        u = axis.orthogonal().normalized() if v is None else axis.cross(v).normalized()
        v = u.cross(axis).normalized()
        spokes = [cos(j * tau / count) * u + sin(j * tau / count) * v for j in range(count)]
        rows.append([p + max(radii[i], 0.0015) * s for s in spokes])
        out.append([(s - axis * taper).normalized() for s in spokes])
    verts, faces, normals = lit_grid(rows, out)
    kw.setdefault("far", thinned(rows))
    form(mat, verts, faces, normals=None if 360 / n > kw["crease"] else normals, **kw)


def ribbon(mat, points, widths, thickness, up=(0, 0, 1), curve=5, **kw):
    """A strap along a path. Its width runs along `up`."""
    points = [Vector(p) for p in points]
    points, widths = smooth(points, list(widths), curve if detail else 1)
    rows, flat, thin = [], [], []
    for i, p in enumerate(points):
        along = (points[min(i + 1, len(points) - 1)] - points[max(0, i - 1)]).normalized()
        h = Vector(up)
        h = (h - along * h.dot(along)).normalized()
        d = along.cross(h).normalized()
        flat.append(d)
        thin.append(h)
        d, h = d * thickness / 2, h * widths[i] / 2
        rows.append([p + h + d, p - h + d, p - h - d, p + h - d])
    verts, faces, normals = lit_grid(rows, rows)
    for j in range(len(rows) - 1):
        for i, (way, sign) in enumerate(((flat, 1), (thin, -1), (flat, -1), (thin, 1))):
            normals[j * 4 + i] = [way[j] * sign, way[j] * sign, way[j + 1] * sign, way[j + 1] * sign]
    form(mat, verts, faces, normals=normals, **kw)


def ball(mat, center, radii, rot=(0, 0, 0), n=16, low=8, power=1.0, **kw):
    m = Euler(rot).to_matrix()
    count = sides(n, low, max(radii), 0.0012)
    steps = max(4, count // 2)

    def e(v, power=power):
        return copysign(abs(v) ** power, v)

    rows, out = [], []
    for j in range(steps + 1):
        t = (j / steps - 0.5) * 3.1385
        row, ns = [], []
        for i in range(count):
            a = i * tau / count
            row.append(Vector(center) + m @ Vector((radii[0] * e(cos(t)) * e(cos(a)), radii[1] * e(cos(t)) * e(sin(a)), radii[2] * e(sin(t)))))
            # The gradient of a superellipsoid has the same shape with 2 - power.
            q = max(0.02, 2 - power)
            ns.append((m @ Vector((e(cos(t), q) * e(cos(a), q) / radii[0], e(cos(t), q) * e(sin(a), q) / radii[1], e(sin(t), q) / radii[2]))).normalized())
        rows.append(row)
        out.append(ns)
    kw.setdefault("crease", 80)
    verts, faces, normals = lit_grid(rows, out)
    kw.setdefault("far", thinned(rows))
    form(mat, verts, faces, normals=normals, **kw)


def torso(mat, sections, n=16, low=8, power=0.8, **kw):
    """Stacked ovals: (centre y, z, x radius, y radius)."""
    count = sides(n, low, max(max(s[2:]) for s in sections), 0.0012)
    spine = [Vector((0, y, z)) for y, z, _, _ in sections]
    per = 3 if detail else 1
    line, rx = smooth(spine, [s[2] for s in sections], per)
    ry = smooth(spine, [s[3] for s in sections], per)[1]

    def e(v):
        return copysign(abs(v) ** power, v)

    rows = [
        [Vector((a * e(cos(i * tau / count)), p.y + b * e(sin(i * tau / count)), p.z)) for i in range(count)]
        for p, a, b in zip(line, rx, ry)
    ]
    out = []
    for j, row in enumerate(rows):
        up, down = rows[min(j + 1, len(rows) - 1)], rows[max(0, j - 1)]
        ns = []
        for i in range(count):
            n = (row[(i + 1) % count] - row[i - 1]).cross(up[i] - down[i]).normalized()
            ns.append(-n if n.dot(row[i] - line[j]) < 0 else n)
        out.append(ns)
    kw.setdefault("crease", 70)
    verts, faces, normals = lit_grid(rows, out)
    kw.setdefault("far", thinned(rows))
    form(mat, verts, faces, normals=normals, **kw)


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
        # The cheeks draw in below the widest line. A soft start, or the light
        # would show a seam right round the head.
        rx *= 1 - self.jaw * (sqrt(z * z + 0.02) - z - 0.066) / 2
        if y < 0:
            ry *= self.tail
        return self.c + Vector((x * rx, y * ry, z * rz))

    def normal(self, a, t):
        a = max(-89.0, min(89.0, a))
        return slope(self.at, a, t, self.at(a, t) - self.c, e=0.05)

    def dome(self, mat, n=20, low=10, **kw):
        count = sides(n, low, max(self.r), 0.0012)
        steps = max(5, count // 2)
        turns = [-89.6 + 179.2 * j / steps for j in range(steps + 1)]
        rows = [[self.at(a, i * 360 / count) for i in range(count)] for a in turns]
        out = [[self.normal(a, i * 360 / count) for i in range(count)] for a in turns]
        kw.setdefault("crease", 80)
        verts, faces, normals = lit_grid(rows, out)
        kw.setdefault("far", thinned(rows))
        form(mat, verts, faces, normals=normals, **kw)

    def patch(self, mat, a, t0, t1, lift=0.012, depth=0.02, steps=8, rows=3, ink=0.0, **kw):
        """Cover a0..a1. t0 and t1 are angles, or functions of a for a slant."""
        low = t0 if callable(t0) else lambda _: t0
        high = t1 if callable(t1) else lambda _: t1
        if detail:
            # Fine enough to follow the head under it, nine degrees a step.
            steps = max(steps, ceil((a[1] - a[0]) / 9))
            rows = max(rows, ceil(max(abs(high(u) - low(u)) for u in (a[0], sum(a) / 2, a[1])) / 9))
        else:
            steps, rows = max(2, steps // 2), max(1, rows // 2)
        verts, faces, normals = [], [], []
        n = rows + 1
        ups = []
        for lifted in (lift, lift - depth):
            for i in range(steps + 1):
                u = a[0] + (a[1] - a[0]) * i / steps
                for j in range(n):
                    t = low(u) + (high(u) - low(u)) * j / rows
                    verts.append(self.at(u, t, lifted))
                    ups.append(self.normal(u, t))
        back = (steps + 1) * n

        def rim(i, j, other):
            """Walls stand square on the head and look away from the patch."""
            up, along = ups[i], verts[j] - verts[i]
            n = along.cross(up).normalized()
            return -n if n.dot(verts[i] - verts[other]) < 0 else n

        for i in range(steps):
            for j in range(rows):
                q = (i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j)
                faces.append(q)
                normals.append([ups[v] for v in q])
                if ink:
                    # Nobody ever sees the underside, only the contour needs it.
                    faces.append(tuple(back + v for v in reversed(q)))
                    normals.append([-ups[v] for v in reversed(q)])
        for i in range(steps):
            for j, inner in ((0, 1), (rows, rows - 1)):
                p, q = i * n + j, (i + 1) * n + j
                faces.append((p, q, back + q, back + p))
                normals.append([rim(p, q, i * n + inner)] * 4)
        for j in range(rows):
            for i, inner in ((0, 1), (steps, steps - 1)):
                p, q = i * n + j, i * n + j + 1
                faces.append((p, q, back + q, back + p))
                normals.append([rim(p, q, inner * n + j)] * 4)
        kw.setdefault("crease", 40)
        form(mat, verts, faces, ink=ink, normals=normals, **kw)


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
