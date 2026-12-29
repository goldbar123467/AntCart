"""Small hardware for the karts, on top of inkform.py.

coil, cable, bolts and knurl belong to the body shop. Whatever stands below the
last line belongs to the parts bench. All of them follow `inkform.detail`: in
the simple model a coil is a plain cylinder and bolts are left out.
"""

from math import cos, sin, tau

import inkform as f
from inkform import form, grid, lathe, tube
from mathutils import Vector


def frame(axis):
    """The axis and two unit vectors that stand square on it."""
    a = Vector(axis).normalized()
    u = a.cross(Vector((0, 0, 1)) if abs(a.z) < 0.9 else Vector((0, 1, 0))).normalized()
    return a, u, a.cross(u)


def coil(mat, a, b, radius, wire=0.012, turns=4, per=9, m=5, core="Frame", ink=1.5):
    """A wound spring from a to b. Its dark damper inside also draws the ink line.

    About 90 triangles a turn. `core=None` leaves the damper out.
    """
    a, b = Vector(a), Vector(b)
    axis, u, v = frame(b - a)
    length = (b - a).length
    if core:
        lathe(core, a, [(0, radius * 0.6), (length, radius * 0.6)], axis, n=8, low=6, ink=ink)
    if not f.detail:
        lathe(mat, a, [(length * 0.06, radius), (length * 0.94, radius)], axis, low=6, ink=0)
        return
    steps = int(turns * per)
    rise = (length - 2 * wire) / steps
    rows = []
    for i in range(steps + 1):
        t = i * tau / per
        out = u * cos(t) + v * sin(t)
        mid = a + axis * (wire + rise * i) + out * (radius - wire)
        rows.append([mid + (out * cos(j * tau / m) + axis * sin(j * tau / m)) * wire for j in range(m)])
    form(mat, *grid(rows), crease=80, ink=0)


def cable(mat, points, radius=0.011, n=6, curve=4, ink=0.5, near=True, **kw):
    """A wire or hose that hangs in one bend through all points."""
    tube(mat, points, radius, n=n, low=4, curve=curve, ink=ink, near=near, **kw)


def bolts(mat, points, normal, r=0.02, h=0.014, n=6, ink=0, near=True):
    """Hexagon heads at each point, looking along `normal`. 28 triangles each.

    n=10 makes a rivet out of it.
    """
    for p in points:
        lathe(mat, p, [(-0.004, r), (h * 0.6, r), (h, r * 0.72)], normal, n=n, low=6, crease=30 if n < 8 else 60, ink=ink, near=near)


def knurl(mat, a, b, radius, n=20, depth=0.09, ink=1.0):
    """The cross-cut grip of a tool handle: rows of little pyramids round a rod.

    Costs 2 * n * n * length / (radius * 6.3) triangles, so keep the band short.
    """
    a, b = Vector(a), Vector(b)
    axis, u, v = frame(b - a)
    length = (b - a).length
    inner = radius * (1 - depth * 1.3)
    lathe(mat, a, [(0, inner), (length, inner)], axis, n=n if f.detail else 10, low=10, ink=ink)
    if not f.detail:
        return
    n += n % 2
    rows = max(2, round(length / (radius * tau / n)))
    verts, faces = [], []
    for j in range(rows + 1):
        for i in range(n):
            t = i * tau / n
            r = radius * (1 if (i + j) % 2 and 0 < j < rows else 1 - depth)
            verts.append(a + axis * (length * j / rows) + (u * cos(t) + v * sin(t)) * r)
    for j in range(rows):
        for i in range(n):
            q = [j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i]
            # Fold each square along its valley, so that every raised corner is a pyramid.
            if (i + j) % 2:
                faces += [(q[0], q[1], q[3]), (q[1], q[2], q[3])]
            else:
                faces += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
    form(mat, verts, faces, crease=12, ink=0)


def thrifty(slack=0.0022):
    """Let circles have fewer sides until `sides_back()`.

    The light on a round form comes from its formula, so only the outline can show a
    corner, and two millimetres are less than the ink line around it.
    """
    f.sides = lambda n, low, radius, own=0.0005: SIDES_OF(n, low, radius, max(own, slack))


def sides_back():
    f.sides = SIDES_OF


SIDES_OF = f.sides


def lined(draw, *args, low=16, **kw):
    """Draw a big round form with a contour of about `low` sides, which nobody can tell.

    Works for ball, torso, torus and Skull.dome. A contour costs as much as the form
    itself, and twice that on large ones.
    """
    if f.detail:
        f.detail = 0
        draw(*args, low=low, **kw)
        f.detail = 1
        kw["line"] = f.forms.pop()[1:3]
    draw(*args, **kw)


# ------------------------------------------------------------ the parts bench
