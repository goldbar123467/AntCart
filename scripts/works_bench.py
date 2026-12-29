"""Tools of the parts bench: plates with holes, rings, tyres, a razor blade.

Shapes here follow the rules of inkform.py. A plate is drawn in two dimensions,
(a, b), and laid into the world by two directions u and v. It grows from d0 to d1
along u x v.
"""

from math import cos, pi, sin, tau

import inkform as f
from inkform import form
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


def disc(radius, n=24, low=8, at=(0, 0), start=0.0, squash=1.0):
    count = n if f.detail else low
    return [
        (at[0] + radius * cos(start + i * tau / count), at[1] + radius * squash * sin(start + i * tau / count))
        for i in range(count)
    ]


def arc(center, radius, a0, a1, n=8, low=3):
    """Points on part of a circle, both ends included. Angles in radians."""
    count = n if f.detail else low
    return [
        (center[0] + radius * cos(a0 + (a1 - a0) * i / count), center[1] + radius * sin(a0 + (a1 - a0) * i / count))
        for i in range(count + 1)
    ]


def rounded(points, radius, steps=3, low=0):
    """Fillet every corner of an outline. A radius per corner is fine too."""
    steps = steps if f.detail else low
    if not steps:
        return list(points)
    n = len(points)
    sizes = radius if isinstance(radius, (list, tuple)) else [radius] * n
    out = []
    for i, p in enumerate(points):
        p = Vector(p)
        a, b = Vector(points[i - 1]) - p, Vector(points[(i + 1) % n]) - p
        r = min(sizes[i], a.length * 0.48, b.length * 0.48)
        if r < 0.001:
            out.append(tuple(p))
            continue
        a, b = p + a.normalized() * r, p + b.normalized() * r
        for j in range(steps + 1):
            t = j / steps
            out.append(tuple(a * (1 - t) ** 2 + p * 2 * t * (1 - t) + b * t * t))
    return out


def turned(points, angle, at=(0, 0)):
    c, s = cos(angle), sin(angle)
    return [(at[0] + x * c - y * s, at[1] + x * s + y * c) for x, y in points]


def cut(mat, outline, center=(0, 0, 0), u=X, v=Y, d0=0.0, d1=0.02, holes=(), folds=(), bend=None, bevel=0.0, **kw):
    """A plate with holes. `folds` are lines b = const where `bend` may crease it."""
    c, u, v = Vector(center), Vector(u).normalized(), Vector(v).normalized()
    w = u.cross(v).normalized()
    if not holes and not folds:
        flat, tops = [Vector(p) for p in outline], [tuple(range(len(outline)))]
        edges = {(i, (i + 1) % len(outline)) for i in range(len(outline))}
    else:
        points, edges = [], []
        for ring in (outline, *holes):
            start = len(points)
            points += [Vector(p) for p in ring]
            edges += [(start + i, start + (i + 1) % len(ring)) for i in range(len(ring))]
        left, right = min(p.x for p in points) - 0.01, max(p.x for p in points) + 0.01
        for b in folds:
            edges.append((len(points), len(points) + 1))
            points += [Vector((left, b)), Vector((right, b))]
        flat, _, faces, *_ = delaunay_2d_cdt(points, edges, [], 0, 1e-5)
        rings = [[Vector(p) for p in r] for r in (outline, *holes)]
        tops = []
        for t in faces:
            m = sum((flat[i] for i in t), Vector((0, 0))) / len(t)
            if inside(m, rings[0]) and not any(inside(m, r) for r in rings[1:]):
                tops.append(tuple(t))
        count = {}
        for t in tops:
            for i in range(len(t)):
                e = tuple(sorted((t[i - 1], t[i])))
                count[e] = count.get(e, 0) + 1
        edges = {e for e, n in count.items() if n == 1}
        tops = merge(tops, flat, folds)
    used = sorted({i for t in tops for i in t})
    place = {i: j for j, i in enumerate(used)}
    n = len(used)
    verts = [c + u * flat[i].x + v * flat[i].y + w * d for d in (d0, d1) for i in used]
    if bend:
        verts = [Vector(bend(p)) for p in verts]
    faces = [tuple(place[i] for i in t) for t in tops]
    faces += [tuple(n + i for i in reversed(t)) for t in faces]
    faces += [(place[a], place[b], n + place[b], n + place[a]) for a, b in edges]
    if kw.get("far"):
        kw.setdefault("line", (verts, faces))
    form(mat, verts, faces, bevel, **kw)


def inside(p, ring):
    odd = False
    for i in range(len(ring)):
        a, b = ring[i - 1], ring[i]
        if (a.y > p.y) != (b.y > p.y) and p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x:
            odd = not odd
    return odd


def merge(tops, flat, folds):
    """Join triangles into bigger faces where no fold runs between them.

    A bevel needs the room. Two faces join when they share one single edge, which
    keeps every face free of holes.
    """

    def on_fold(a, b):
        return any(abs(flat[a].y - line) < 1e-4 and abs(flat[b].y - line) < 1e-4 for line in folds)

    faces = [list(t) for t in tops]
    done = False
    while not done:
        done = True
        owner = {(t[i - 1], t[i]): k for k, t in enumerate(faces) for i in range(len(t))}
        for (a, b), k in owner.items():
            other = owner.get((b, a))
            if other is None or other == k or on_fold(a, b) or len(set(faces[k]) & set(faces[other])) != 2:
                continue
            t, s = faces[k], faces[other]
            at, j = t.index(b), s.index(a)
            # t runs b ... a, s runs a ... b
            joined = t[at:] + t[:at] + (s[j:] + s[:j])[1:-1]
            faces = [x for i, x in enumerate(faces) if i not in (k, other)] + [joined]
            done = False
            break
    return [tuple(t) for t in faces]


def frame(axis):
    """Two directions square to an axis. For X they are the kart's Y and Z."""
    a = Vector({"X": X, "Y": Y, "Z": Z}[axis] if isinstance(axis, str) else axis).normalized()
    u = Y if abs(a.y) < 0.9 else X
    u = (u - a * u.dot(a)).normalized()
    return a, u, a.cross(u)


def ring(mat, center, profile, axis="X", n=32, low=12, start=0.0, crease=40, shut=True, **kw):
    """Turn a closed (offset, radius) outline, as for a rim or a hoop. With
    shut=False the last side is left out, where nobody can see it."""
    a, u, v = frame(axis)
    c = Vector(center)
    count, m = (n if f.detail else low), len(profile)
    verts = [
        c + a * d + (u * cos(start + i * tau / count) + v * sin(start + i * tau / count)) * r
        for i in range(count)
        for d, r in profile
    ]
    faces = [
        (i * m + j, ((i + 1) % count) * m + j, ((i + 1) % count) * m + (j + 1) % m, i * m + (j + 1) % m)
        for i in range(count)
        for j in range(m if shut else m - 1)
    ]
    form(mat, verts, faces, crease=crease, **kw)


def wavy(mat, center, profile, radius, axis="X", n=32, low=12, crease=40, ends=True, **kw):
    """A lathe whose radius changes with the angle: radius(r, angle, offset). A band
    painted round something else needs no ends."""
    a, u, v = frame(axis)
    c = Vector(center)
    count = n if f.detail else low

    def rows(count):
        ways = [i * tau / count for i in range(count)]
        return [[c + a * d + (u * cos(t) + v * sin(t)) * radius(r, t, d) for t in ways] for d, r in profile]

    verts, faces = f.grid(rows(count))
    if not ends:
        faces = faces[:-2]
    if count >= 16 and "far" not in kw:
        # Without `line`, inkform would draw the shell from `far` as well.
        kw.update(far=f.grid(rows(count // 2)), line=(verts, faces))
    form(mat, verts, faces, crease=crease, **kw)


def turn(mat, center, profile, axis="X", n=24, low=8, crease=40, **kw):
    """A lathe with exactly n sides, where the budget is tighter than the light."""
    wavy(mat, center, profile, lambda r, a, d: r, axis, n, low, crease, **kw)


def tyre(mat, profile, hull, n=42, low=12, crease=40, ink=1.0):
    """A carcass. Both lines run round a simpler `hull` with as many sides, so the
    silhouette stays round and nothing is spent on walls that the rim hides."""
    count = n if f.detail else low

    def rows(line):
        ways = [i * tau / count for i in range(count)]
        verts, faces = f.grid([[Vector((x, r * cos(t), r * sin(t))) for t in ways] for x, r in line])
        return verts, faces[:-2]

    line = rows(hull if f.detail else profile)
    form(mat, *rows(profile), crease=crease, ink=ink, line=line, far=line)


def puffy(mat, center, r, n=16, low=6, ink=1.0, squash=1.0, axis="Z", **kw):
    """A ball with exactly n sides."""
    steps = max(4, n // 3) if f.detail else 3
    line = [(-r * squash * cos(pi * (i + 0.25) / (steps + 0.5)), r * sin(pi * (i + 0.25) / (steps + 0.5))) for i in range(steps + 1)]
    turn(mat, center, line, axis, n, low, crease=80, ink=ink, far=kw.pop("far", False), **kw)


def lug(mat, x0, x1, angle, width, r0, r1, skew=0.0, taper=0.8, drop=0.0, bent=True, center=(0, 0, 0), **kw):
    """One block of tread around the X axis, from x0 to x1. `skew` turns the far
    end and `drop` lowers it, so the block rolls over a shoulder. Its top is bent
    with the tyre. No bottom."""
    parts = (-1, 0, 1) if bent and f.detail else (-1, 1)
    k = len(parts)
    verts = []
    for r, t, top in ((r0, 1.0, 0), (r1, taper, 1)):
        for x, way, far in ((x0, 0, 0), (x1, skew, 1)):
            for s in parts:
                a = angle + way + s * width / 2 * t
                h = r - drop * far * top
                verts.append(Vector(center) + Vector((x, h * cos(a), h * sin(a))))
    faces = [(2 * k + i, 2 * k + i + 1, 3 * k + i + 1, 3 * k + i) for i in range(k - 1)]
    near, away = list(range(k)), list(range(k, 2 * k))
    faces += [(*near, *(2 * k + i for i in reversed(near))), (*away, *(2 * k + i for i in reversed(away)))]
    faces += [(0, k, 3 * k, 2 * k), (k - 1, 2 * k - 1, 4 * k - 1, 3 * k - 1)]
    form(mat, verts, faces, **kw)


def around(n, start=0.0):
    return [start + i * tau / n for i in range(n)]


def blade(long, notch=0.82, tab=0.62):
    """The outline of a double-edged razor blade, `long` from the middle to an end."""
    h = long * 0.51
    t, n, r = h * tab, long * notch, long * 0.06
    return rounded(
        [(n, -h), (n, -t), (long, -t), (long, t), (n, t), (n, h), (-n, h), (-n, t), (-long, t), (-long, -t), (-n, -t), (-n, -h)],
        [r * 0.7, r * 0.4, r, r, r * 0.4, r * 0.7] * 2, 2)


def slot(long, fat=1.0):
    """The famous hole: a slit that opens at both ends and in the middle."""
    w, m = long * 0.052 * fat, long * 0.15 * fat
    lower = [(m * 0.9, -w), (long * 0.50, -w), (long * 0.56, -w * 2.5), (long * 0.67, -w * 2.5), (long * 0.73, 0)]
    right = lower + [(x, -y) for x, y in reversed(lower[:-1])]
    dome = [(m * cos(a), m * sin(a)) for a in (pi * 0.3, pi / 2, pi * 0.7)]
    return right + dome + [(-x, -y) for x, y in right] + [(-x, -y) for x, y in dome]
