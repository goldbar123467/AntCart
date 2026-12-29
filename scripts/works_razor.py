"""The hull of the Razor GT. Owner of this file: the body shop.

A travel shaving kit on wheels. The knurled handle of a safety razor runs from
nose to tail and carries everything. The soap dish is the tub, two toothpaste
tubes, folded at the end, are the side pods, a hotel slipper is the seat and the
toothbrush became the rear bumper.

WHERE PARTS BOLT ON (settled, metres in kart space, +X left, +Y forward, Z up).
The numbers live in src/render/kartSockets.json. "Local" is measured from the socket.

  nose     (0, 1.02, 0.26)   The front end of the handle, radius 0.075, with a round
                             flange of radius 0.105 just behind the socket. Clamp a
                             collar on it. The cowl floats above, its lip at local
                             z +0.10 and y +0.05, |x| < 0.19. The front tyres swing up
                             to y = 0.97 between |x| 0.45 and 0.95: stay ahead of that.
  engine   (0, -0.80, 0.52)  Top of the cradle. Free room: |x| < 0.245, local y from
                             -0.20 to +0.20, local z from 0 to 0.42. Above local z 0.20
                             it may be 0.02 wider. The handle shows under the cradle.
  exhaust  (0, -1.14, 0.36)  Rear face of the plate. Room: |x| < 0.23, local z from
                             -0.08 to 0.13. Lamps at |x| 0.326, z 0.535. Bumper below at z 0.21.
  tail     (0, -0.98, 0.92)  Top of two clamps at x = -0.30 and +0.30, each 0.07 wide and
                             0.13 long. Give every tail two feet there, at local z 0.
  topper   (0.42, -0.60, 0.62)  A round base on an outrigger beside the left haunch.
  wheels   Hub, radius and width as in the JSON. The inner side of a tyre has a brake
                             disc of radius 0.115 in front and a bare axle behind, 1 to 3 cm away.
"""

from math import cos, pi, sin

import inkform as f
import workforms as h
import works as w
from inkform import SIDES, begin, box, finish, ribbon, slab
from mathutils import Vector

ACCENT = "Coil.Razor"
PAINTS = {
    "Body.Razor": "b9f51a", "Trim.Razor": "fff6e2", "Rim.Razor": "b9f51a", ACCENT: "ff6a3c",
    "Cloth.Razor": "fff1dc", "Bristle.Razor": "35dff0", "Lens": "6b4dff",
}
B, T = "Body.Razor", "Trim.Razor"


# ------------------------------------------------------------- local helpers


def rounded(corners, r, k=4):
    """Round the corners of a polygon. Always k + 1 points a corner, so sections match."""
    if not f.detail:
        k = 1
    pts = [Vector(c) for c in corners]
    out = []
    for i, p in enumerate(pts):
        a, b = pts[i - 1] - p, pts[(i + 1) % len(pts)] - p
        rr = r[i] if isinstance(r, (list, tuple)) else r
        s, e = p + a.normalized() * min(rr, a.length * 0.48), p + b.normalized() * min(rr, b.length * 0.48)
        for j in range(k + 1):
            t = j / k
            out.append(s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t * t)
    return out


def loft(mat, sections, k=4, **kw):
    """Skin over cross sections: (y, [(x, z), ...], corner radius)."""
    rows = [[(p.x, y, p.y) for p in rounded(poly, r, k)] for y, poly, r in sections]
    kw.setdefault("crease", 42)
    f.form(mat, *f.grid(rows), **kw)


def trap(half, z0, z1, top=1.0):
    return [(-half, z0), (half, z0), (half * top, z1), (-half * top, z1)]


def lathe(mat, center, profile, axis="X", n=9, **kw):
    f.lathe(mat, center, profile, axis, n=n, **kw)


def tube(mat, points, radius, n=6, curve=2, ink=0.79, **kw):
    """A bent pipe. Six sides are enough here: the light on it is that of a round one."""
    f.tube(mat, points, radius, n=n, low=4, curve=curve, ink=ink, **kw)


def both(call):
    for s in SIDES:
        call(s)


def vex_mark(mat, center, right, up, size, depth=0.006, **kw):
    """The mark of Vex: a V of two blades that do not quite touch, one longer."""
    right, up = Vector(right).normalized(), Vector(up).normalized()
    c = Vector(center)
    for blade in (
        [(-0.52, 0.34), (-0.20, 0.34), (-0.035, -0.10), (-0.035, -0.50)],
        [(0.035, -0.50), (0.035, -0.10), (0.27, 0.52), (0.66, 0.60)],
    ):
        slab(mat, [c + (right * x + up * z) * size for x, z in blade], right.cross(up), depth, **kw)


# ----------------------------------------------------------------- the pieces


def handle():
    """The backbone: rings, a band of knurling and a domed end cap."""
    z = lambda y: 0.255 - max(0.0, 0.4 - y) * 0.028
    at = lambda y: (0, y, z(y))
    lathe("Steel", at(1.055), [(-0.045, 0.079), (0.0, 0.079), (0.026, 0.060), (0.036, 0.03)], "Y", ink=0.79)
    lathe("Horn", at(1.0), [(-0.022, 0.105), (0.010, 0.105)], "Y", ink=0)
    h.knurl("Steel", at(0.975), at(0.76), 0.077, n=16, ink=0.79)
    lathe("Steel", at(0.44), [(0, 0.066), (0.29, 0.066)], "Y", ink=0.5)
    lathe("Steel", at(0.735), [(0, 0.085), (0.024, 0.085)], "Y", ink=0.5)
    lathe("Steel", at(-0.56), [(0, 0.074), (0.50, 0.074), (0.54, 0.05)], Vector(at(-1.1)) - Vector(at(-0.56)), ink=0.79)


def cowl():
    """Two layers over the handle: a dark cradle, then the painted wedge with a gap."""
    loft("Frame", [(0.99, trap(0.13, 0.325, 0.385, 0.9), 0.02), (0.36, trap(0.235, 0.33, 0.56, 0.85), 0.05)], k=1, ink=0.5)

    def shell(y, half, z0, z1, belt=0.42, r=0.055):
        """Six corners: the flanks draw in below a shoulder line, the top stays flat."""
        zb = z0 + (z1 - z0) * belt
        return y, [(-half * 0.80, z0), (half * 0.80, z0), (half, zb), (half * 0.78, z1), (-half * 0.78, z1), (-half, zb)], [0.02, 0.02, r * 1.5, r, r, r * 1.5]

    # Nose tip, with a mouth under its lip.
    loft(T, [shell(1.092, 0.150, 0.366, 0.398, r=0.010), shell(1.070, 0.178, 0.346, 0.424, r=0.018), shell(0.955, 0.222, 0.340, 0.474)], k=2, bevel=0.006)
    # The wedge. Its top stays free for a race number.
    loft(B, [shell(0.938, 0.228, 0.340, 0.482), shell(0.66, 0.286, 0.352, 0.5851), shell(0.372, 0.340, 0.400, 0.692)], k=3, bevel=0.010)
    f.decal("Number", [(0.17, 0.90, 0.495), (-0.17, 0.90, 0.496), (-0.19, 0.42, 0.674), (0.19, 0.42, 0.674)], on=B)
    vex_mark(ACCENT, (0, 1.015, 0.4505), (-1, 0, 0), (0, -0.92, 0.40), 0.10, 0.004, near=True)
    both(lambda s: h.bolts("Steel", [(s * 0.236, 0.90, 0.402), (s * 0.332, 0.42, 0.500)], (s, 0, -0.1), 0.016, 0.014))
    # A coaming of black rubber hose closes the edge towards the driver.
    arch = [(-0.338, 0.352, 0.45), (-0.318, 0.350, 0.60), (-0.250, 0.348, 0.694), (0, 0.346, 0.712), (0.250, 0.348, 0.694), (0.318, 0.350, 0.60), (0.338, 0.352, 0.45)]
    tube("Tar", arch, 0.027)
    f.plan("Bore", [(-0.27, 0.362), (0.27, 0.362), (0.27, 0.345), (-0.27, 0.345)], 0.40, 0.68, bevel=0, ink=0)


def dash():
    """Two dials for the driver and a note that somebody taped up."""
    look = Vector((0, -0.80, 0.60)).normalized()
    up = Vector((0, 0.60, 0.80))
    for s, turn in ((1, 0.7), (-1, 2.3)):
        c = Vector((s * 0.080, 0.335, 0.738))
        lathe("Tar", c, [(-0.055, 0.040), (0.012, 0.058)], look, ink=0.79)
        lathe("Horn", c, [(0.010, 0.060), (0.022, 0.060), (0.022, 0.050)], look, ink=0)
        lathe("Paper", c, [(0.0, 0.052), (0.014, 0.052)], look, ink=0, near=True)
        d = Vector((cos(turn), 0, 0)) + up * sin(turn)
        across = d.cross(look)
        slab("Stop.Kart", [c + look * 0.019 + p for p in (d * 0.040, across * 0.008 - d * 0.014, -across * 0.008 - d * 0.014)], look, 0.003, near=True)
    slab("Paper", [Vector((x, 0.318, 0.60)) + up * z for x, z in ((0.09, -0.05), (0.215, -0.04), (0.205, 0.075), (0.08, 0.065))], look, 0.004, ink=0.4, near=True)
    slab("Horn", [Vector((x, 0.313, 0.60)) + up * z for x, z in ((0.115, 0.050), (0.175, 0.056), (0.173, 0.085), (0.113, 0.079))], look, 0.004, near=True)


def tub():
    """The soap dish: rounded, with a rolled lip."""
    f.plan("Frame", f.mirror([(0.16, 0.44), (0.30, 0.36), (0.46, 0.14), (0.44, -0.34), (0.30, -0.50), (0.24, -0.56)]), 0.115, 0.165, bevel=0.016, ink=0.79)

    def ring(half, y0, y1, r, z):
        return [(p.x, p.y, z) for p in rounded([(-half, y0), (half, y0), (half, y1), (-half, y1)], r, 3)]

    rows = [ring(0.25, -0.43, 0.31, 0.11, 0.160), ring(0.325, -0.515, 0.345, 0.15, 0.40), ring(0.333, -0.525, 0.345, 0.15, 0.458),
            ring(0.360, -0.552, 0.350, 0.17, 0.472), ring(0.360, -0.552, 0.350, 0.17, 0.496), ring(0.346, -0.538, 0.350, 0.165, 0.506),
            ring(0.316, -0.51, 0.335, 0.14, 0.500), ring(0.300, -0.49, 0.33, 0.13, 0.36)]
    f.form(B, *f.grid(rows), crease=60, ink=0.79)


def seat():
    """A disposable hotel slipper, toe up. Its toe pocket faces the camera behind."""
    foot, tip = Vector((0, -0.415, 0.40)), Vector((0, -0.575, 1.0))
    up = (tip - foot).normalized()
    back = up.cross(Vector((1, 0, 0)))
    back = back if back.y < 0 else -back
    size = (tip - foot).length
    sole = [Vector((t, x, 0)) for t, x in ((0.0, 0.10), (0.03, 0.155), (0.12, 0.190), (0.55, 0.210), (0.72, 0.230), (0.86, 0.208), (0.95, 0.145), (1.0, 0.04))]
    half = f.smooth(sole, [1] * len(sole), 3)[0][3:] if f.detail else sole[1:]
    half = [p for i, p in enumerate(half) if not (0.16 < p.x < 0.5 and i % 2)]
    outline = [(p.y, p.x * size) for p in half] + [(-p.y, p.x * size) for p in reversed(half)]
    at = lambda x, t, d: foot + Vector((x, 0, 0)) + up * t + back * d
    slab("Cloth.Razor", [at(x, t, -0.010) for x, t in outline], back, 0.026, ink=0.79, bevel=0.010)
    slab("Tar", [at(x * 1.04, size * 0.5 + (t - size * 0.5) * 1.02, 0.022) for x, t in outline], back, 0.009, ink=0.79)
    # The toe pocket, open at the top like the real thing.
    steps = 10 if f.detail else 4
    rows = []
    for t, high, wide in ((0.19, 0.035, 0.96), (0.27, 0.080, 1.0), (0.48, 0.090, 1.0)):
        x = 0.200 * wide + (t - 0.19) * 0.05
        rows.append([at(-x * cos(i * pi / steps), t, 0.02 + high * sin(i * pi / steps) ** 0.6) for i in range(steps + 1)])
    f.form("Cloth.Razor", *f.grid(rows), crease=70, ink=0.79)
    tube(ACCENT, rows[-1], 0.014, n=6, curve=1, ink=0.6)
    vex_mark(ACCENT, at(0, 0.37, 0.112), (1, 0, 0), up, 0.13, 0.004, near=True)
    # A strip of tape over the tear at the toe.
    slab("Horn", [at(x, t, 0.034) for x, t in ((0.06, 0.515), (0.185, 0.555), (0.17, 0.60), (0.045, 0.56))], back, 0.004, near=True)
    # Shoulder belts out of an old zip.
    for s in SIDES:
        path = [at(s * 0.105, 0.44, 0.045), at(s * 0.105, 0.59, 0.05), at(s * 0.105, 0.638, -0.005), (s * 0.115, -0.44, 0.995), (s * 0.13, -0.30, 1.0)]
        ribbon(ACCENT, path, [0.062] * 5, 0.012, up=(1, 0, 0), curve=2, ink=0.6, near=True)
        ribbon("Steel", [Vector(p) + Vector((0, -0.004, 0.006)) for p in path], [0.014] * 5, 0.010, up=(1, 0, 0), curve=2, ink=0, near=True)
    box("Tar", (0, -0.17, 0.375), (0.50, 0.50, 0.13), bevel=0, ink=0, near=True)


def pods():
    """Toothpaste tubes. The open neck breathes in, the end is folded and rolled."""
    zc = 0.345
    y = Vector((0, 1, 0))
    for s in SIDES:
        def egg(y, x, a, b, p=0.9):
            n = 24
            e = lambda v: (abs(v) ** p) * (1 if v >= 0 else -1)
            return [(s * x + a * e(cos(i * 2 * pi / n)), y, zc + b * e(sin(i * 2 * pi / n))) for i in range(n)]
        # Shoulder and body are two closed shells with a fine gap.
        cap = [egg(0.166, 0.478, 0.105, 0.105), egg(0.138, 0.478, 0.140, 0.137), egg(0.078, 0.475, 0.163, 0.158)]
        f.form(T, *f.grid(cap), crease=60, ink=0.79, line=f.grid([row[::2] for row in cap]))
        body = [egg(0.066, 0.474, 0.164, 0.159), egg(-0.08, 0.461, 0.153, 0.169), egg(-0.24, 0.426, 0.098, 0.184, 0.82), egg(-0.37, 0.390, 0.030, 0.197, 0.7), egg(-0.455, 0.380, 0.014, 0.198, 0.6)]
        f.form(B, *f.grid(body), crease=55, bevel=0.005, line=f.grid([row[::2] for row in body]))
        f.decal("Side", [(s * (0.60 + 0.35 * yy), yy, zz) for yy, zz in ((-s * 0.145 - 0.115, 0.275), (s * 0.145 - 0.115, 0.275), (s * 0.145 - 0.115, 0.415), (-s * 0.145 - 0.115, 0.415))], on=B)
        # The rolled end, pinched by two steel clips.
        lathe(B, (s * 0.366, -0.475, zc - 0.198), [(0, 0.030), (0.396, 0.030)], "Z", n=8, ink=0.79)
        for dz in (-0.12, 0.12):
            box("Steel", (s * 0.372, -0.468, zc + dz), (0.078, 0.082, 0.05), bevel=0.010, ink=0, near=True)
        # Screw neck with a deep mouth.
        c = Vector((s * 0.478, 0.160, zc))
        lathe("Steel", c, [(0.004, 0.090), (0.026, 0.090), (0.028, 0.080), (0.056, 0.080), (0.056, 0.064), (0.0, 0.060)], y, crease=30, ink=0)
        lathe("Bore", c, [(0.0, 0.066), (0.012, 0.066)], y, low=8, ink=0)


def tailend():
    """Everything that frames the engine for the camera behind."""
    for s in SIDES:
        def cut(y, x0, x1, z0, z1):
            quad = [(x0, z0), (x1, z0), (x1 - 0.008, z1), (x0 + 0.004, z1)]
            return y, [(s * a, b) for a, b in (quad if s > 0 else quad[::-1])], 0.024
        # Haunches: one sweep from the tub up to the tail.
        loft(B, [cut(-0.510, 0.300, 0.346, 0.40, 0.52), cut(-0.62, 0.272, 0.354, 0.38, 0.640), cut(-0.78, 0.264, 0.350, 0.46, 0.735), cut(-0.94, 0.262, 0.345, 0.585, 0.830), cut(-1.09, 0.262, 0.342, 0.70, 0.900)], k=2, bevel=0.010, ink=0.79)
        # Clamp for the tail.
        box("Steel", (s * 0.302, -0.98, 0.877), (0.096, 0.130, 0.086), top=(0.86, 0.94), bevel=0.010, ink=0.79)
        h.bolts("Lug", [(s * 0.346, -0.945, 0.880), (s * 0.346, -1.015, 0.880)], (s, 0, 0), 0.014, 0.012)
        # Bent tubes: lower rail, then up round the lamp and into the haunch.
        tube("Steel", [(s * 0.27, -0.50, 0.215), (s * 0.275, -0.90, 0.205), (s * 0.31, -1.14, 0.215), (s * 0.400, -1.205, 0.31), (s * 0.428, -1.200, 0.47), (s * 0.385, -1.165, 0.62), (s * 0.302, -1.060, 0.74)], 0.024, curve=3)
        lamp(s)
        # Rear spring between haunch and arm.
        box("Steel", (s * 0.350, -1.03, 0.745), (0.070, 0.070, 0.024), bevel=0.006, ink=0.6, near=True)
        h.coil(ACCENT, (s * 0.355, -1.03, 0.735), (s * 0.366, -0.96, 0.40), 0.038, 0.0125, turns=3.5, per=7, m=4)
    # Roll hoop, behind the slipper.
    hoop = [(0.31, -0.560, 0.44), (0.318, -0.600, 0.66), (0.285, -0.625, 0.80), (0.19, -0.640, 0.865)]
    tube("Steel", [*hoop, (0, -0.645, 0.875), *((-x, y, z) for x, y, z in reversed(hoop))], 0.024)
    # Cradle and the straps that hold the motor.
    box("Frame", (0, -0.80, 0.488), (0.50, 0.42, 0.056), top=(0.96, 0.96), bevel=0.014, ink=0.79)
    for y in (-0.665, -0.935):
        for s in SIDES:
            ribbon(ACCENT, [(s * 0.258, y, 0.61), (s * 0.258, y, 0.50), (s * 0.20, y, 0.445)], [0.045] * 3, 0.010, up=(0, 1, 0), curve=1, ink=0.5, near=True)
    # Exhaust plate.
    plate = [(-0.25, 0.30), (-0.20, 0.235), (0.20, 0.235), (0.25, 0.30), (0.25, 0.47), (0.21, 0.525), (-0.21, 0.525), (-0.25, 0.47)]
    slab("Lug", [(x, -1.125, z) for x, z in plate], (0, -1, 0), 0.015, ink=0.79, bevel=0.008)
    h.bolts("Steel", [(x, -1.14, z) for x, z in ((-0.215, 0.305), (0.215, 0.305), (-0.205, 0.485), (0.205, 0.485))], (0, -1, 0), 0.018, 0.014)
    # Cables that go somewhere: from the lamps to the cradle, throttle from motor to cockpit.
    both(lambda s: h.cable("Tar", [(s * 0.335, -1.10, 0.48), (s * 0.30, -1.02, 0.40), (s * 0.235, -0.96, 0.43)], 0.012, n=5, curve=3, ink=0))
    h.cable(ACCENT, [(-0.23, -0.66, 0.53), (-0.27, -0.585, 0.62), (-0.33, -0.52, 0.535), (-0.372, -0.36, 0.516), (-0.372, 0.10, 0.516), (-0.335, 0.31, 0.56)], 0.011, n=5, curve=2, ink=0.5)


def lamp(s):
    """A toothpaste cap with a lens in it."""
    c, back = Vector((s * 0.326, -1.155, 0.535)), Vector((0, -1, 0.06))
    lathe("Tar", c, [(-0.07, 0.052), (0.028, 0.082)], back, ink=0.79)
    lathe("Horn", c, [(0.022, 0.080), (0.038, 0.080), (0.038, 0.064)], back, ink=0)
    lathe("Stop.Kart", c, [(0.02, 0.066), (0.036, 0.063), (0.050, 0.030)], back, ink=0)
    u, v = Vector((1, 0, 0)), Vector((0, 0.06, 1))
    slab("Paper", [c + back * 0.050 + u * x + v * z for x, z in ((-0.036, 0.018), (-0.016, 0.040), (-0.004, 0.034), (-0.026, 0.010))], back, 0.004, near=True)


def bumper():
    """The travel toothbrush, bristles towards whoever is too close."""
    y, z = -1.268, 0.205
    f.tube(T, [(-0.550, y + 0.030, z), (-0.525, y + 0.018, z), (-0.45, y + 0.004, z), (-0.30, y, z), (-0.10, y, z), (0.21, y, z)], [0.020, 0.034, 0.040, 0.040, 0.031, 0.020], n=12, curve=1, ink=0.79)
    n = 12
    f.form(T, *f.grid([[(x, y + 0.012 + d * cos(i * 2 * pi / n), z + 0.043 * wide * sin(i * 2 * pi / n)) for i in range(n)] for x, d, wide in ((0.19, 0.018, 0.5), (0.24, 0.025, 0.95), (0.51, 0.026, 1.0), (0.545, 0.022, 0.75), (0.560, 0.012, 0.4))]), crease=60, ink=0.79)
    for i in range(5):
        for zz in (-0.019, 0.019):
            tip = "Cloth.Razor" if i % 2 else "Bristle.Razor"
            lathe(tip, (0.268 + i * 0.057, y - 0.010, z + zz), [(0, 0.017), (0.075, 0.025), (0.084, 0.018)], (0.04 * (i - 2), -1, zz * 4), n=6, ink=0.5, crease=70)
    for i in range(3):
        lathe("Tar", (-0.43 + i * 0.055, y, z), [(-0.012, 0.0405), (0, 0.046), (0.012, 0.0405)], "X", n=8, crease=80, ink=0, near=True)
    for s in SIDES:
        box("Tar", (s * 0.165, y + 0.035, z), (0.05, 0.155, 0.074), bevel=0.014, ink=0.6)


def topper_base():
    tube("Steel", [(0.33, -0.60, 0.50), (0.40, -0.60, 0.52), (0.42, -0.60, 0.575)], 0.020)
    lathe("Tar", (0.42, -0.60, 0.57), [(0, 0.044), (0.040, 0.048), (0.050, 0.040)], "Z", ink=0.79)


def front_springs():
    # A clamp round the handle carries both front arms.
    loft("Frame", [(0.735, trap(0.205, 0.19, 0.335, 0.95), 0.05), (0.485, trap(0.205, 0.19, 0.335, 0.95), 0.05)], k=2, bevel=0.010, ink=0.79)
    for s in SIDES:
        lathe("Steel", (s * 0.300, 0.609, 0.556), [(-0.014, 0.050), (0.014, 0.050), (0.022, 0.040)], (-s * 0.120, 0, 0.195), ink=0.5)
        h.coil(ACCENT, (s * 0.310, 0.609, 0.540), (s * 0.430, 0.609, 0.345), 0.045, 0.0145, turns=4, per=8, m=4)


def key():
    """The room key they forgot to hand back. It dangles beside the right-hand lamp."""
    x, y, z = pivot = (-0.420, -1.240, 0.400)
    part = begin("RazorTag", pivot, k_root[0])
    w.motion(part, "sway", gain=-0.4)
    tube("Horn", [(x, y + 0.012 + 0.032 * cos(a * pi / 4), z + 0.032 * sin(a * pi / 4)) for a in range(9)], 0.006, n=4, curve=1, ink=0)
    plate = rounded([(-0.045, -0.170), (0.045, -0.170), (0.045, -0.045), (0.020, -0.012), (-0.020, -0.012), (-0.045, -0.045)], 0.016, 2)
    slab(ACCENT, [(x + p.x, y, z + p.y) for p in plate], (0, -1, 0), 0.009, ink=0.79)
    for poly in ([(-0.030, -0.145), (-0.017, -0.145), (-0.017, -0.065), (-0.030, -0.065)], [(-0.006, -0.065), (0.030, -0.065), (0.030, -0.080), (-0.006, -0.080)],
                 [(-0.002, -0.098), (0.030, -0.098), (0.030, -0.112), (-0.002, -0.112)], [(-0.006, -0.130), (0.030, -0.130), (0.030, -0.145), (-0.006, -0.145)], [(0.018, -0.070), (0.031, -0.070), (0.031, -0.140), (0.018, -0.140)]):
        slab("Paper", [(x + a, y - 0.010, z + b) for a, b in poly], (0, -1, 0), 0.003, near=True)
    finish(part)


def arm(root, wheel, x, y, z, hub, reach):
    """Wishbones, upright and brake. They follow the wheel."""
    s = 1 if x > 0 else -1
    part = begin("Arm" + wheel, (x, y, z), root)
    w.motion(part, "arm", wheel=wheel)
    end = s * reach
    front = y > 0
    spread = 0.115 if front else 0.10
    mid = x + (end - x) * 0.55
    # Of the rear pair only the upper one ever shows.
    for zz, tip, wide in ((z + 0.06, hub + 0.075, spread * 0.8), (z - 0.045, hub - 0.075, spread))[: 2 if front else 1]:
        # One bent rod makes the whole wishbone.
        tube("Steel", [(x - s * 0.02, y + wide, zz), (mid, y + wide * 0.62, (zz + tip) / 2), (end, y, tip), (mid, y - wide * 0.62, (zz + tip) / 2), (x - s * 0.02, y - wide, zz)], 0.018, near=not front)
    if front:
        lathe("Lug", (end, y, hub), [(-0.012, 0.115), (0.008, 0.115)], (s, 0, 0), ink=0.79)
        box("Horn", (end - s * 0.004, y - 0.070, hub + 0.071), (0.05, 0.075, 0.075), rot=(-0.7, 0, 0), bevel=0.010, ink=0.6, near=True)
    way = Vector((end - x, 0, hub - z - 0.02))
    lathe("Tar", (x, y, z + 0.02), [(0, 0.030), (way.length + 0.06, 0.030)], way, n=8, low=4, ink=0.6)
    finish(part)


def simple():
    """The distant model: the same outline out of a dozen plain blocks."""
    f.side(T, [(1.09, 0.36, 0.15), (1.07, 0.42, 0.15), (0.94, 0.48, 0.20), (0.94, 0.34, 0.20)])
    f.side(B, [(0.94, 0.34, 0.22), (0.94, 0.482, 0.18), (0.372, 0.692, 0.27), (0.372, 0.40, 0.33)])
    lathe("Steel", (0, 0.45, 0.255), [(0, 0.075), (0.64, 0.075)], "Y", low=5, ink=0)
    f.plan(B, f.mirror([(0.33, 0.35), (0.36, -0.38), (0.22, -0.55)]), 0.13, 0.50)
    slab("Cloth.Razor", [(-0.15, -0.44, 0.42), (0.15, -0.44, 0.42), (0.23, -0.54, 0.84), (0.12, -0.59, 1.0), (-0.12, -0.59, 1.0), (-0.23, -0.54, 0.84)], (0, -1, 0.2), 0.03, ink=1)
    for s in SIDES:
        box(B, (s * 0.46, -0.15, 0.345), (0.31, 0.44, 0.33), top=(0.75, 1), shift=(-s * 0.02, 0))
        f.side(B, [(-0.50, 0.40, 0.04), (-0.50, 0.52, 0.04), (-1.09, 0.90, 0.04), (-1.09, 0.70, 0.04)], x=s * 0.302)
        slab("Stop.Kart", [(s * 0.335 + 0.085 * cos(a * pi / 3), -1.19, 0.50 + 0.085 * sin(a * pi / 3)) for a in range(6)], (0, -1, 0), 0.03, ink=0.7)
        slab("Steel", [(s * 0.30, -1.06, 0.76), (s * 0.27, -1.06, 0.76), (s * 0.40, -1.20, 0.47), (s * 0.30, -1.20, 0.21), (s * 0.34, -1.20, 0.21), (s * 0.44, -1.20, 0.47)], (0, -1, 0.3), 0.012)
        slab("Steel", [(s * 0.22, 0.52, 0.30), (s * 0.22, 0.70, 0.30), (s * 0.60, 0.609, 0.36)], (0, 0, 1), 0.03)
        slab("Steel", [(s * 0.22, -0.88, 0.36), (s * 0.22, -0.68, 0.36), (s * 0.60, -0.777, 0.42)], (0, 0, 1), 0.03)
    box("Frame", (0, -0.80, 0.42), (0.50, 0.64, 0.30), bevel=0, ink=0)
    box(T, (-0.16, -1.262, 0.205), (0.74, 0.06, 0.075), bevel=0)
    box("Bristle.Razor", (0.38, -1.31, 0.205), (0.34, 0.11, 0.085), bevel=0)


k_root = []


def build():
    h.thrifty()
    root = begin("Razor")
    if not f.detail:
        simple()
        finish(root)
        return
    for piece in (handle, cowl, dash, tub, seat, pods, tailend, bumper, topper_base, front_springs):
        piece()
    finish(root)
    k_root[:] = [root]
    key()
    for s, t in ((1, "L"), (-1, "R")):
        arm(root, "Front" + t, s * 0.205, 0.609, 0.265, 0.354, 0.488)
        arm(root, "Rear" + t, s * 0.255, -0.777, 0.345, 0.432, 0.430)
    h.sides_back()
