"""Build road, service, drainage and collision geometry in a new scene, in metre units."""

import itertools
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def build(root: Path, out: Path, key: str):
    data = json.loads((root / f"public/assets/maps/{key}.json").read_text())
    old = bpy.context.window.scene
    scene = bpy.data.scenes.new(data["name"])
    bpy.context.window.scene = scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1
    roof, metro = key == "roof", key == "metro"
    harbor = key == "yuzu"
    bath = key == "onsen"
    press = key == "press"
    ice = key == "ice"
    loom = key == "loom"
    tilt = key == "tilt"
    maki = key == "maki"
    open_tank = roof or harbor or bath or press or ice or loom or tilt or maki
    launch = data["sections"]["flight"]
    pool = data["sections"]["water"]
    waterline = data["surfaces"]["water"]["surface"]
    landing = data["sections"]["highLanding"]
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

            camber = points[index].get("camber", 0)

            def at(x, y, center=center, side=side, camber=camber):
                return center + side * x + Vector((0, y + camber * x * x, 0))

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
            airborne = not service and launch["start"] < i <= launch["end"]
            ramp = not service and launch["ramp"] < i <= launch["start"]
            submerged = not service and pool["start"] < i <= pool["end"]
            eject = not service and pool["exitRamp"] < i <= pool["end"]
            climbing = not service and key == "tokyo" and 82 < i <= launch["ramp"]
            gap = not service and any(
                j["takeoff"] < i <= j["landing"] for j in data.get("jumps", [])
            )
            glass = not service and any(
                j["ramp"] < i <= j["takeoff"] for j in data.get("jumps", [])
            )
            short_gap = gap
            gap = gap or airborne
            surface = (
                "Service"
                if service
                else "Glass"
                if glass
                else "Launch"
                if ramp
                else "Eject"
                if eject
                else "Tiles"
                if submerged
                else "Escape"
                if climbing
                else "Asphalt"
            )
            if ice and not service and 45 <= (i - 0.5) / n * data["length"] <= 365:
                surface = "Glaze"
            # Break the twist across the width of banked turns into four
            # smaller triangles per side to follow the physical lane plane.
            sections = (
                1 if service else 12 if metro else 4 if open_tank and not roof else 1
            )
            for k in range(sections):
                x0 = half * (2 * k / sections - 1)
                x1 = half * (2 * (k + 1) / sections - 1)
                line(
                    surface,
                    ("top", k),
                    at(x0, top),
                    at(x1, top),
                    not gap,
                    3 if service else 16,
                )
                if sections > 1 and i and not gap:
                    uv = buffers[surface][2]
                    uv[-4:] = [((k + x) / sections, y) for x, y in uv[-4:]]
                line("Girders", ("bottom", k), at(x1, -1.03), at(x0, -1.03), not gap)
                line("Collision", ("drive", k), at(x0, 0), at(x1, 0), not gap)
            if glass and i % 3 == 0:
                beam("Cyan", at(-half, 0), at(half, 0), 0.08)
            if not service:
                # Hollow steel landing above the base road. Both decks have drivable collision proxies.
                upper = points[index].get("upper", 0)
                raised = launch["end"] < i <= landing["end"]
                line(
                    "Upper",
                    "sky",
                    at(2.5, upper + 0.082),
                    at(10.5, upper + 0.082),
                    raised,
                    18,
                )
                line("Collision", "skyDrive", at(2.5, upper), at(10.5, upper), raised)
                if i == launch["end"]:
                    strip(
                        "Gold",
                        at(2.5, upper - 0.17),
                        at(10.5, upper - 0.17),
                        at(10.5, upper + 0.09),
                        at(2.5, upper + 0.09),
                    )
                for x in (2.5, 10.5):
                    line(
                        "Gold",
                        ("bevel", x),
                        at(x, upper - 0.09),
                        at(x, upper + 0.156),
                        raised and upper > 0.1,
                    )
                    if raised and i % 3 == 0 and upper > 1:
                        beam("Gold", at(x, upper), at(x, upper + 0.66), 0.065)

                # A constant-height waterline intersects the actual mesh at each bank.
                def flat(x, h):
                    q = at(x, 0)
                    q.y = h
                    return q

                line(
                    "Waterline",
                    "water",
                    flat(-half - 4.7, waterline),
                    flat(half + 4.7, waterline),
                    submerged,
                    9,
                )
                for s in [-1, 1]:
                    x = (half + 4.78) * s
                    wall = "Tank" if open_tank else "Tunnel" if metro else "Culvert"
                    line(
                        wall,
                        ("wet", s),
                        flat(x, waterline - 18),
                        flat(x, waterline + 7),
                        submerged,
                        24,
                    )
                    line(
                        "Fluoro",
                        ("watermark", s),
                        flat(0.99 * x, waterline + 0.3),
                        flat(0.99 * x, waterline + 0.54),
                        submerged,
                    )
                    line(
                        "Cyan",
                        ("watermark2", s),
                        flat(0.99 * x, waterline - 5.75),
                        flat(0.99 * x, waterline - 5.48),
                        submerged,
                    )
                    if submerged and i % 5 == 0:
                        beam(
                            "Girders",
                            flat(x, waterline - 17),
                            flat(x, waterline + 7),
                            0.3,
                        )
                        if not open_tank:
                            beam(
                                "Fluoro",
                                flat(0.95 * x, waterline - 8.6),
                                flat(0.95 * x, waterline - 4.4),
                                0.119,
                            )
                        elif s > 0:
                            beam(
                                "Girders",
                                flat(-x, waterline + 6.25),
                                flat(x, waterline + 6.25),
                                0.22,
                            )
                if not open_tank:
                    line(
                        "Tunnel",
                        "wetRoof",
                        flat(-half - 5, waterline + 6.85),
                        flat(half + 5, waterline + 6.85),
                        submerged,
                    )
                if climbing:
                    if i % 4 == 0:
                        for s in [-1, 1]:
                            x = (half - 0.9) * s
                            a = at(x, -0.84)
                            c = at(x, -1.1)
                            c.y = -7
                            beam("Rust", a, c, 0.35)
                            beam("Rust", at(x, -3.6), at(x - 3 * s, -0.7), 0.24)
                    if i % 2 == 0:
                        beam("Edge", at(-half, 0.008), at(half, 0.008), 0.073)
                if (
                    open_tank
                    and not gap
                    and launch["end"] < i <= landing["end"]
                    and i % 4 == 0
                ):
                    beam("Girders", at(-half, -1.12), at(half, -1.12), 0.54)
                    beam("Cyan", at(-half, -1.63), at(half, -1.63), 0.082)
            if short_gap and i % 2 == 0:
                for s in [-1, 1]:
                    beam("Rose", at(s * half, -3.7), at(s * half, -2.7), 0.19, 6)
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
                if key != "tokyo":
                    if service:
                        clear = (
                            (0.05 < t < 0.95)
                            if s < 0
                            else ((0.19 < t < 0.89) if roof else (0.08 < t < 0.91))
                        )
                    else:
                        clear = s > 0 or not (
                            data["cutIn"] - 0.003
                            < t
                            < data["cutIn"] + (0.051 if roof else 0.022)
                            or data["cutOut"] - 0.027 < t < data["cutOut"] + 0.003
                        )
                if harbor and service and s > 0:
                    # Keep the inside guardrail beyond both junction mouths.
                    clear = 0.10 < t < 0.83
                if bath and service:
                    clear = 0.08 < t < 0.92 if s < 0 else 0.20 < t < 0.80
                if press and service:
                    clear = 0.06 < t < 0.92 if s < 0 else 0.17 < t < 0.80
                if (loom or tilt or maki) and service:
                    clear = 0.08 < t < 0.92 if s < 0 else 0.23 < t < 0.76
                if ice:
                    # Leave a clean merge before fitting the chiselled rails.
                    if service:
                        clear = 0.08 < t < 0.92 if s < 0 else 0.28 < t < 0.76
                    elif s < 0:
                        clear = not (
                            data["cutIn"] - 0.004 < t < data["cutIn"] + 0.031
                            or data["cutOut"] - 0.030 < t < data["cutOut"] + 0.004
                        )
                clear = clear and not gap
                edge = half * s
                line("Concrete", ("slab", s), at(edge, -1.04), at(edge, 0.05), not gap)
                if not service and key == "tokyo":
                    line(
                        "Apron",
                        ("apron", s),
                        at(edge, -0.09),
                        at(edge + 3.1 * s, -0.09),
                        center.y < 5 and not gap and not submerged,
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
                if maki and service:
                    # Two tapered lacquer chopsticks fence the Wasabi Cut.
                    # Ribbed grip bands change to bone-white tips at the merge.
                    grip = 1 - t
                    radius = 0.19 + 0.27 * grip
                    dx = 0.6
                    tint = "MakiRed" if s < 0 else "MakiBlue"
                    if t > 0.69:
                        tint = "MakiRice"
                    elif i in (25, 27, 29, 60, 62):
                        tint = "MakiLime"
                    line("Girders", (s, "stick-base"), at(edge, -0.5),
                         at(edge + 0.41 * s, 1.16), clear)
                    for j in range(8):
                        a, b = j * math.pi / 4, (j + 1) * math.pi / 4
                        dye = "Girders" if j >= 5 else "MakiRice" if j == 2 else tint
                        line(dye, (s, j, "stick"),
                             at(edge + s * (dx + radius * math.cos(a)), 1.13 + radius * math.sin(a)),
                             at(edge + s * (dx + radius * math.cos(b)), 1.13 + radius * math.sin(b)), clear)
                    line("Collision", ("wall", s), at(edge, 0), at(edge, 1.2), clear)
                    continue
                if maki and ramp:
                    # Layered wasabi teeth lift clear of the outside of the launch.
                    tip = ((i - launch["ramp"]) % 3) * 0.64 + 0.45
                    p = at(edge + 1.4 * s, 0.25)
                    a = at(edge + s * (1.6 + tip), 0.45 + tip)
                    b = p - tangent * 2.4
                    strip("MakiLime", p, a, b, p + side * 0.15 * s)
                    beam("Girders", a, b, 0.10, 5)
                    beam("MakiRice", p, a, 0.10, 5)
                if tilt and service:
                    # Two chrome return wires held by brass crimp collars.
                    # Straight strips keep the wire smooth over the bend.
                    line("Girders", (s, "rail"), at(edge, 0.04),
                         at(edge + s * 0.3, 1.25), clear)
                    for j, y in enumerate((0.38, 1.09)):
                        x = edge + s * 0.05 * j
                        line("TiltChrome", (s, j, "wire"), at(x, y - 0.10),
                             at(x, y + 0.08), clear)
                        line("TiltIvory", (s, j, "shine"), at(x, y + 0.08),
                             at(x + s * 0.17, y + 0.14), clear)
                    if clear and i % 6 == 0:
                        x = edge + s * 0.2
                        beam("Gold", at(x, -0.13), at(x, 1.41), 0.29, 5)
                        beam("TiltOrange", at(x, 0.47), at(x, 0.92), 0.34, 5)
                    line("Collision", ("wall", s), at(edge, 0), at(edge, 1.2), clear)
                    continue
                if tilt and ramp:
                    # The plunger's return spring tracks the incline.
                    # Seven links per turn, kept beyond the crash rail.
                    x = edge + s * 2.1
                    shaft = at(x, 0.85)
                    if i > launch["ramp"] + 1:
                        p = previous[(s, "shaft")]
                        beam("TiltBlue", p, shaft, 0.68, 8)
                        coil = []
                        for j in range(8):
                            angle = j * math.tau / 7
                            point = p.lerp(shaft, j / 7) + Vector((0, math.cos(angle), 0))
                            coil.append(point + side * (s * math.sin(angle)))
                        for a, b in itertools.pairwise(coil):
                            beam("TiltChrome", a, b, 0.18, 5)
                    previous[(s, "shaft")] = shaft
                if loom and service:
                    # Warp and weft swap places around the bobbin posts.
                    # The clear corridor is 8.3 m wide through the braid.
                    cross = math.cos(i * math.pi / 4)
                    line("Girders", (s, "silk"), at(edge, 0.04),
                         at(edge + s * 0.6, 1.16), clear)
                    line("Gold", (s, "seam"), at(edge, 0.07),
                         at(edge + s * 0.05, 0.2), clear)
                    line("LoomSilk", (s, "selvedge"), at(edge + s * 0.48, 0.99),
                         at(edge + s * 0.67, 1.23), clear)
                    for side_id, dye in [(-1, "LoomRed"), (1, "LoomBlue")]:
                        y = 0.61 + 0.19 * cross * side_id
                        x = edge + s * (0.14 + side_id * 0.06 * math.sin(i * math.pi / 4))
                        line(dye, (s, "weave", side_id), at(x, y - 0.13),
                             at(x + s * 0.02, y + 0.13), clear)
                    if clear and i % 6 == 0:
                        x = edge + s * 0.49
                        beam("Girders", at(x, -0.35), at(x, 1.93), 0.37, 6)
                        beam("LoomRed", at(x, 0.31), at(x, 1.48), 0.43, 6)
                        for y in [0.12, 1.48]:
                            beam("Gold", at(x, y), at(x, y + 0.18), 0.51, 6)
                    line("Collision", ("wall", s), at(edge, 0), at(edge, 1.2), clear)
                    continue
                if ice and service:
                    # Broken blue facets with a ribbon of frozen red syrup.
                    # All peaks face out of the drive corridor.
                    shard = 0.4 + 1.3 * ((i + 2 * s) % 5) / 4
                    crust = [
                        (0.0, 0.05, "Girders"),
                        (0.16, 0.24, "IceBlue"),
                        (0.27, 0.63, "IceJam"),
                        (0.36, 0.88, "IceMilk"),
                        (0.52, 1.12, "IceBlue"),
                        (0.68 + shard * 0.45, 1.12 + shard, "Girders"),
                        (1.14 + shard * 0.4, 1.02 + shard, "IceMilk"),
                        (1.30, -0.65, "Girders"),
                        (0.0, -0.90, ""),
                    ]
                    for j, (a, b) in enumerate(itertools.pairwise(crust)):
                        shade = "LitWhite" if j == 4 and i % 5 == 0 else a[2]
                        line(shade, (s, j), at(edge + s * a[0], a[1]),
                             at(edge + s * b[0], b[1]), clear)
                    line("Collision", ("wall", s), at(edge, 0), at(edge, 1.2), clear)
                    continue
                if press and service:
                    # Accordion pleats alternate between a mountain fold and
                    # a valley fold. Keep the crease outside the ride surface.
                    fold = abs(i % 8 - 4) / 4
                    dye = "PressBlue" if s < 0 else "PressPink"
                    leaf = [
                        (0, 0.07, "Girders"),
                        (0.12, 0.21, dye),
                        (0.47, 0.74, "Girders"),
                        (0.55, 0.84, "Stock"),
                        (1.43 + fold, 0.93 + fold * 1.55, "Girders"),
                        (1.57 + fold, 1.06 + fold * 1.55, dye),
                        (1.64 + fold, 1.0 + fold * 1.55, "Stock"),
                        (1.12, 0.18, "Girders"),
                        (0.95, -0.79, "Stock"),
                        (0, -0.77, ""),
                    ]
                    for j, (a, b) in enumerate(itertools.pairwise(leaf)):
                        channel = "Gold" if j == 3 and i % 8 < 4 else a[2]
                        line(channel, (s, j), at(edge + s * a[0], a[1]),
                             at(edge + s * b[0], b[1]), clear)
                    line("Collision", ("wall", s), at(edge, 0), at(edge, 1.2), clear)
                    continue
                if press and not service:
                    # Pin-feed edges break off in torn strips at the launch.
                    tab = 1.2 + (i * 7 % 5) * 0.35
                    line("Stock", ("tear", s), at(edge, -0.32),
                         at(edge + s * tab, -0.52), ramp)
                    line("Girders", ("torn", s), at(edge + s * tab, -0.52),
                         at(edge + s * tab, -0.65), ramp)
                if bath and service:
                    # Curled edges of a split stalk. A dark cut line, soft
                    # yellow inner rind and green lacquer trace each rail.
                    stalk = [
                        (0, 0.075, "BambooGold"),
                        (0.21, 0.19, "BambooGold"),
                        (0.47, 0.46, "BambooGold"),
                        (0.69, 0.96, "Girders"),
                        (0.74, 1.33, "BambooGold"),
                        (1.05, 1.33, "Bamboo"),
                        (1.01, 0.69, "Bamboo"),
                        (0.60, -0.17, "Bamboo"),
                        (0, -0.74, ""),
                    ]
                    for j, (a, b) in enumerate(itertools.pairwise(stalk)):
                        paint = a[2] if i % 7 else "Girders"
                        line(paint, (s, j), at(edge + s * a[0], a[1]),
                             at(edge + s * b[0], b[1]), clear)
                    if i % 7 == 0 and clear:
                        beam("Bamboo", at(edge + s * 0.09, 0.25),
                             at(edge + s * 0.74, 1.37), 0.119, 6)
                    line("Collision", ("wall", s), at(edge, 0), at(edge, 1.2), clear)
                    continue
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
                if metro and not service:
                    exposed = (
                        (0.108 < t < 0.365 or 0.677 < t < 0.865)
                        and not airborne
                        and not submerged
                    )
                    profile = [
                        (0, 0),
                        (2, 0.85),
                        (3.5, 2.2),
                        (4.4, 4.2),
                        (4.85, 7),
                        (5, 14),
                    ]
                    for k, (a, b) in enumerate(itertools.pairwise(profile)):
                        line(
                            "Concrete" if k % 2 else "Edge",
                            ("flume", s, k),
                            at(edge + s * a[0], a[1]),
                            at(edge + s * b[0], b[1]),
                            exposed,
                        )
                    for j, h in enumerate([6.4, 11.8]):
                        line(
                            "Sodium" if j else "Cyan",
                            ("channel", s, j),
                            at(edge + s * 4.4, h),
                            at(edge + s * 4.4, h + 0.18),
                            exposed,
                        )
                if service and (roof or harbor or bath) and 0.15 < t < 0.89 and i % 4 == 0:
                    beam("Girders", at(edge, -0.4), at(edge, -2.1), 0.24)
                    beam("Girders", at(edge, -2.1), at(0, -1.1), 0.21)
            if metro:
                tube = (
                    service
                    or t <= 0.108
                    or 0.365 <= t <= 0.677
                    or (t >= 0.865 and i > landing["end"])
                )
                wall_half = half + 2.5 if service else half + 4.55
                ceiling = 9 if service else 12.45
                profile = [
                    (wall_half, -1.5),
                    (wall_half, ceiling - 3),
                    (wall_half - 3, ceiling),
                    (0, ceiling),
                ]
                entry = (service and (t < 0.13 or t > 0.85)) or (
                    not service
                    and (
                        abs(t - data["cutIn"]) < 0.032
                        or abs(t - data["cutOut"]) < 0.028
                    )
                )
                for s in [-1, 1]:
                    for k, (a, b) in enumerate(itertools.pairwise(profile)):
                        line(
                            "Tunnel" if k != 1 else "Girders",
                            ("tube", s, k),
                            at(a[0] * s, a[1]),
                            at(b[0] * s, b[1]),
                            tube and not entry,
                        )
                    for j, x in enumerate([0.4, 0.72]):
                        x *= wall_half * s
                        line(
                            "Sodium" if j else "Fluoro",
                            ("strip", s, j),
                            at(x, ceiling - 0.29),
                            at(x + s * 0.38, ceiling - 0.29),
                            tube and not entry and i % 7 != 0,
                        )
                    line(
                        "Platform",
                        ("tiles", s),
                        at(half * s, 0.52),
                        at(wall_half * s, 0.52),
                        tube and not entry,
                        50,
                    )
                    if tube and not entry and i % 5 == 0:
                        for a, b in itertools.pairwise(profile):
                            beam(
                                "Girders",
                                at(a[0] * s, a[1]),
                                at(b[0] * s, b[1]),
                                0.26,
                                5,
                            )
            if airborne:
                continue
            if key != "tokyo" and not service and i % 11 == 0 and not gap:
                for s in [-1, 1]:
                    a = at(s * 8, -0.88)
                    beam("Concrete", a, Vector((a.x, -70 if roof else -28, a.z)), 1.62)
            if key != "tokyo":
                continue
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
            if not service and (0.173 < t < 0.259) and i % 7 == 0:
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

    path(data["main"], data["width"] / 2)
    path(data["service"], 4.15, True)
    triggers = json.loads(
        (root / f"public/assets/maps/{key}/track_data.json").read_text()
    )
    for marker in triggers["UPDRAFT_RING"]:
        center = Vector(marker["transform"]["position"])
        yaw = marker["transform"]["rotation"][1]
        right = Vector((math.cos(yaw), 0, -math.sin(yaw)))

        def hoop(angle, r, center=center, right=right):
            return center + r * (
                right * math.cos(angle) + Vector((0, math.sin(angle), 0))
            )

        if maki:
            # A flying cut of futomaki. The six fillings face the driver.
            # Carry the rice all the way round the bore and tuck the
            # leading nori flap over the joint. Stay inside the hoop culler.
            front = right.cross(Vector((0, 1, 0)))
            dyes = ("MakiRed", "MakiLime", "Gold", "MakiRed", "MakiBlue", "Gold")
            roll = 0.0 if marker["id"].endswith("_0") else math.pi / 5

            def wedge(dye, start, end, r0, r1, z0, z1, f=front, h=hoop):
                strip(dye, h(start, r0) + f * z0, h(start, r1) + f * z1,
                      h(end, r1) + f * z1, h(end, r0) + f * z0)

            for j in range(72):
                a, b = roll + j * math.tau / 72, roll + (j + 1) * math.tau / 72
                wrap = 7.09 + (0.22 if 29 <= j <= 33 else 0)
                wedge("Girders", a, b, 4.64, 4.64, -0.82, 0.84)
                wedge("MakiLime", a, b, 4.64, 4.85, 0.84, 0.96)
                wedge("Girders", a, b, 4.85, 5.0, 0.96, 1.0)
                wedge("MakiRice", a, b, 5.0, 6.63, 1.0, 1.0)
                wedge("Girders", a, b, 6.63, wrap, 1.0, 0.89)
                wedge("MakiBlue" if j % 18 < 2 else "Girders", a, b, wrap, wrap, 0.89, -0.82)
                wedge("MakiRice", a, b, 4.64, wrap, -0.82, -0.82)
                if 1 <= j % 12 <= 9:
                    rim = 5.89 - 0.025 * (j % 12 - 5) ** 2
                    wedge("Girders", a, b, 5.0, rim + 0.12, 1.04, 1.05)
                    wedge(dyes[j // 12], a, b, 5.03, rim, 1.1, 1.1)
                if j % 3 == 0:
                    r = 6.24 + (0.12 if j % 2 else 0)
                    beam("MakiRice", hoop(a, r) + front * 1.05,
                         hoop(a + 0.042, r - 0.06) + front * 1.05, 0.106, 6)
                    wedge("MakiBlue", a, a + 0.036, 6.37, 6.51, 1.05, 1.06)
            continue
        if tilt:
            # Twin mechanical score reels count each spring-launched gate.
            # Restrict all four drums to the nine-metre culling radius.
            front = right.cross(Vector((0, 1, 0)))
            first = marker["id"].endswith("_0")
            dye = "TiltOrange" if first else "TiltBlue"

            def bezel(a, r, depth, hoop=hoop, front=front):
                return hoop(a, r) + depth * front

            profile = [
                (4.72, -0.61, "Girders"),
                (4.72, 0.40, "TiltIvory"),
                (4.94, 0.61, "Girders"),
                (5.03, 0.61, dye),
                (5.82, 0.46, "Gold"),
                (6.04, 0.36, "TiltChrome"),
                (6.28, 0.07, "Girders"),
                (6.28, -0.57, dye),
                (6.00, -0.61, "Girders"),
                (4.72, -0.61, ""),
            ]
            for j in range(48):
                a, b = j * math.tau / 48, (j + 1) * math.tau / 48
                for (r0, z0, name), (r1, z1, _) in itertools.pairwise(profile):
                    strip(name, bezel(a, r0, z0), bezel(a, r1, z1),
                          bezel(b, r1, z1), bezel(b, r0, z0))
                if j % 2:
                    strip("TiltIvory", bezel(a, 5.43, 0.59), bezel(a, 5.81, 0.53),
                          bezel(b, 5.81, 0.53), bezel(b, 5.43, 0.59))

            def rect(name, x, y, rx, ry, z, c=center, u=right, w=front):
                p = c + x * u + Vector((0, y, 0)) + z * w
                a, b = rx * u, Vector((0, ry, 0))
                strip(name, p - a - b, p + a - b, p + a + b, p - a + b)

            for s in (-1, 1):
                x = 6.83 * s
                # Mechanical frame, chrome lip, white number drum and die-cut digits.
                rect("Girders", x, 0, 1.55, 2.32, 0.64)
                rect("TiltChrome", x, 0, 1.43, 2.14, 0.71)
                rect("Girders", x, 0, 1.24, 2.05, 0.74)
                rect("TiltIvory", x, 0, 1.09, 1.76, 0.78)
                if first:
                    rect("TiltBlue", x + 0.08, 0, 0.25, 1.26, 0.83)
                    rect("TiltBlue", x - 0.34, 1.0, 0.18, 0.25, 0.83)
                    rect("TiltBlue", x + 0.08, -1.22, 0.66, 0.20, 0.86)
                else:
                    for y in (-1.17, 0, 1.17):
                        rect("TiltOrange", x, y, 0.73, 0.23, 0.83)
                    for j in (-1, 1):
                        rect("TiltOrange", x + j * 0.49, j * 0.585, 0.24, 0.37, 0.83)
                for j in (-1, 1):
                    a = center + right * (x + 1.32 * j) - front * 0.28
                    beam("Gold", a + Vector((0, -2.10, 0)), a + Vector((0, 2.10, 0)), 0.27, 6)
            continue
        if loom:
            # Cut a round aperture out of a taut diamond. Four silk faces
            # wrap around the bamboo spars and turn down into flying tails.
            front = right.cross(Vector((0, 1, 0)))
            vertical = Vector((0, 1, 0))
            first = marker["id"].endswith("_0")
            dye, shadow = ("LoomRed", "LoomBlue") if first else ("LoomBlue", "LoomRed")

            def silk(a, r, z, hoop=hoop, front=front):
                return hoop(a, r) + z * front

            def face(x, y, z, c=center, u=right, v=vertical, w=front):
                return c + x * u + y * v + z * w

            def diamond(theta, paint):
                # Taper the outer piping before it crosses the inner trim.
                edge = 1 / (abs(math.cos(theta)) / 8.8 + abs(math.sin(theta)) / 8.4)
                piping = min(0.46, 0.78 * (edge - 5.81))
                return [
                    (4.70, -0.67, "Girders"),
                    (4.70, 0.32, "LoomSilk"),
                    (4.94, 0.5, "Girders"),
                    (5.11, 0.5, paint),
                    (5.62, 0.41, "Gold"),
                    (5.81, 0.3, paint),
                    (edge - piping, 0.04, "LoomSilk"),
                    (edge - piping * 0.52, 0.0, "Girders"),
                    (edge, -0.04, "Girders"),
                    (edge, -0.33, "LoomSilk"),
                    (4.70, -0.67, ""),
                ]

            for j in range(48):
                a, b = j * math.tau / 48, (j + 1) * math.tau / 48
                paint = dye if j // 12 in (0, 2) else shadow
                left, end = diamond(a, paint), diamond(b, paint)
                for k, ((r0, z0, name), (r1, z1, _)) in enumerate(itertools.pairwise(left)):
                    if k == 5 and j % 12 in (0, 11):
                        name = "Gold"
                    r2, z2, _ = end[k + 1]
                    r3, z3, _ = end[k]
                    strip(name, silk(a, r0, z0), silk(a, r1, z1),
                          silk(b, r2, z2), silk(b, r3, z3))
            for s in [-1, 1]:
                # Angled, swallow-tailed streamers. Every vertex belongs
                # inside a nine-metre radius for clean camera culling.
                for shade, width, depth in [("Girders", 0.5, 0.0), (dye, 0.31, 0.12)]:
                    for j, (x, y, u, v) in enumerate([
                        (7.1, -1.2, 7.78, -2.75),
                        (7.78, -2.75, 6.32, -3.77),
                        (6.32, -3.77, 6.63, -5.13),
                    ]):
                        z = depth + 0.5 * j
                        strip(shade, face(s * (x - width), y, z),
                              face(s * (x + width), y, z),
                              face(s * (u + width), v, z + 0.5),
                              face(s * (u - width), v, z + 0.5))
                strip("Gold", face(s * 6.86, -2.35, 0.68), face(s * 8.18, -2.50, 0.68),
                      face(s * 8.08, -3.10, 0.78), face(s * 6.78, -2.89, 0.78))
            continue
        if ice:
            # Opposing shaving wheels. Radial teeth point away from the
            # 4.6 m trigger, with thick ink around their trailing edges.
            front = right.cross(Vector((0, 1, 0)))
            first = marker["id"].endswith("_0")
            spin = 1 if first else -1
            dye = "IceJam" if first else "IceBlue"

            def blade(a, r, z, hoop=hoop, front=front, spin=spin):
                return hoop(a * spin, r) + z * front

            rim = [
                (4.69, -0.50, "IceMilk"),
                (4.69, 0.32, "Girders"),
                (4.85, 0.46, dye),
                (5.64, 0.46, "Girders"),
                (5.81, 0.46, "IceMilk"),
                (6.00, 0.28, "Girders"),
                (6.00, -0.40, dye),
                (4.69, -0.50, ""),
            ]
            for j in range(48):
                a, b = j * math.tau / 48, (j + 1) * math.tau / 48
                for k, ((r0, z0, name), (r1, z1, _)) in enumerate(itertools.pairwise(rim)):
                    if k == 2 and j % 8 == 0:
                        name = "Gold"
                    strip(name, blade(a, r0, z0), blade(a, r1, z1),
                          blade(b, r1, z1), blade(b, r0, z0))
            for j in range(12):
                a = j * math.tau / 12
                tip = 7.97 if j % 3 == 0 else 7.25
                strip("Girders", blade(a, 5.85, 0), blade(a + 0.29, tip, -0.18),
                      blade(a + 0.43, tip, -0.18), blade(a + 0.39, 5.85, 0))
                strip("IceMilk", blade(a + 0.04, 5.94, 0.16),
                      blade(a + 0.30, tip - 0.16, 0),
                      blade(a + 0.40, tip - 0.16, 0), blade(a + 0.36, 5.94, 0.16))
                strip(dye, blade(a + 0.14, 5.95, 0.22), blade(a + 0.36, tip - 0.26, 0.13),
                      blade(a + 0.39, tip - 0.26, 0.13), blade(a + 0.36, 5.95, 0.22))
            continue
        if press:
            # Hollow CMYK web spools. The two flanges and a set of offset
            # registration crosses clear the 4.6 m physical scoring volume.
            toward = right.cross(Vector((0, 1, 0)))
            dye = "PressPink" if marker["id"].endswith("_0") else "PressBlue"

            def reel(angle, r, z, hoop=hoop, toward=toward):
                return hoop(angle, r) + z * toward

            flange = [
                (4.66, -1.49, "Girders"),
                (4.66, 0.38, "LitWhite"),
                (4.84, 0.58, "Girders"),
                (4.99, 0.58, dye),
                (5.81, 0.58, "Girders"),
                (5.94, 0.58, "Stock"),
                (6.59, 0.58, "Girders"),
                (6.75, 0.43, "Girders"),
                (6.75, 0.16, "Stock"),
                (5.96, 0.16, dye),
                (5.96, -1.14, "Girders"),
                (6.73, -1.14, dye),
                (6.73, -1.49, "Girders"),
                (4.66, -1.49, ""),
            ]
            for j in range(48):
                a, b = j * math.tau / 48, (j + 1) * math.tau / 48
                for k, ((r0, z0, name), (r1, z1, _)) in enumerate(itertools.pairwise(flange)):
                    if k == 5 and j % 4 == 1:
                        name = "Girders"
                    if k == 3 and j % 12 < 2:
                        name = "Gold"
                    strip(name, reel(a, r0, z0), reel(a, r1, z1),
                          reel(b, r1, z1), reel(b, r0, z0))
            # Radial registration targets double as four oversize reel teeth.
            for i in range(4):
                a = (i + 0.16) * math.pi / 2
                radial = hoop(a, 1) - center
                tangent = hoop(a + math.pi / 2, 1) - center
                target = reel(a, 6.8, 0.64)

                def notch(x, y, z, t=target, u=tangent, v=radial, w=toward):
                    return t + u * x + v * y + w * z

                for name, w, h, z in [
                    ("Girders", 0.99, 1.02, 0),
                    (dye, 0.85, 0.88, 0.03),
                    ("LitWhite", 0.73, 0.73, 0.06),
                    ("Girders", 0.16, 0.62, 0.09),
                    ("Girders", 0.62, 0.16, 0.12),
                ]:
                    strip(name, notch(-w, -h, z), notch(w, -h, z),
                          notch(w, h, z), notch(-w, h, z))
            continue
        if bath:
            # Two carp kites in complementary dyes. Their hollow mouths
            # preserve the trigger radius. The folded gills stay outside it.
            toward = right.cross(Vector((0, 1, 0)))
            up = Vector((0, 1, 0))
            ink = "Girders"
            dye = "KoiRed" if marker["id"].endswith("_0") else "KoiBlue"

            def face(x, y, depth, center=center, right=right, up=up, toward=toward):
                return center + x * right + y * up + depth * toward

            def scale(a, radius, depth, hoop=hoop, toward=toward):
                return hoop(a, radius) + toward * depth

            profile = [
                (4.66, -1.20, ink),
                (4.66, 0.24, "Pith"),
                (4.86, 0.45, ink),
                (4.96, 0.42, dye),
                (5.74, 0.24, ink),
                (5.87, 0.10, dye),
                (5.95, -0.65, "Pith"),
                (5.74, -1.10, dye),
                (5.41, -1.56, ink),
                (4.66, -1.20, ""),
            ]
            for j in range(48):
                a, b = j * math.tau / 48, (j + 1) * math.tau / 48
                for (r0, z0, name), (r1, z1, _) in itertools.pairwise(profile):
                    if name == dye and z0 > 0 and j % 8 in (0, 1):
                        name = "Gold"
                    strip(name, scale(a, r0, z0), scale(a, r1, z1),
                          scale(b, r1, z1), scale(b, r0, z0))
            for side in [-1, 1]:
                # The pupil is offset toward the aperture, with a tiny glint.
                for name, x, y, z, radius in [
                    (ink, 4.67, 3.25, 0.52, 1.17),
                    ("Pith", 4.67, 3.25, 0.55, 1.02),
                    ("Gold", 4.55, 3.19, 0.58, 0.78),
                    (ink, 4.49, 3.16, 0.61, 0.61),
                    ("LitWhite", 4.31, 3.41, 0.64, 0.22),
                ]:
                    # Diametric pairs tessellate the disc with real quads.
                    def eye(j, x=x, y=y, z=z, radius=radius, side=side, face=face):
                        a = math.tau * j / 20
                        return face(side * (x + radius * math.cos(a)), y + radius * math.sin(a), z)

                    for j in range(9):
                        strip(name, eye(j), eye(j + 1), eye(18 - j), eye(19 - j))

                def fin(x, y, z, side=side, face=face):
                    return face(x * side, y, z)

                strip(ink, fin(5.37, 1.57, -0.18), fin(8.69, 1.16, -1.03),
                      fin(7.25, -1.34, -1.73), fin(5.43, -0.63, -0.45))
                strip(dye, fin(5.51, 1.35, 0.03), fin(8.38, 0.98, -0.72),
                      fin(7.18, -1.12, -1.42), fin(5.57, -0.47, -0.19))
                strip("Pith", fin(5.57, 0.58, 0.13), fin(7.93, 0.38, -0.74),
                      fin(7.81, 0.14, -0.80), fin(5.57, 0.38, 0.12))
                beam("Gold", fin(5.39, -1.59, 0.24), fin(7.19, -2.26, 0.15), 0.09, 5)
                beam("Gold", fin(7.19, -2.26, 0.15), fin(7.78, -1.82, -0.83), 0.09, 5)
            continue

        if harbor:
            # A pressed, hollow citrus wheel. The 4.6 m trigger remains
            # entirely open. Positive depth faces the incoming racer.
            toward = right.cross(Vector((0, 1, 0)))

            def wedge(a, r, depth, toward=toward, hoop=hoop):
                return hoop(a, r) + toward * depth

            # Stepped silhouette, orange peel, pale pith and juicy interior.
            profile = [
                (4.65, -0.28, "Girders"),
                (4.65, 0.27, "Pith"),
                (4.83, 0.36, "Juice"),
                (6.05, 0.36, "Pith"),
                (6.30, 0.32, "Rind"),
                (6.57, 0.20, "Rind"),
                (6.57, -0.24, "Girders"),
                (6.48, -0.32, "Rind"),
                (4.65, -0.28, ""),
            ]
            # Twelve slightly chamfered flesh segments with pith between
            # them and a reflected sliver at the outer edge of each cheek.
            for j in range(48):
                a = math.tau * j / 48
                b = math.tau * (j + 1) / 48
                for (r0, z0, name), (r1, z1, _) in itertools.pairwise(profile):
                    strip(name, wedge(a, r0, z0), wedge(a, r1, z1),
                          wedge(b, r1, z1), wedge(b, r0, z0))
                if j % 4 == 0:
                    strip("Pith", wedge(a - 0.020, 4.80, 0.37),
                          wedge(a - 0.009, 6.06, 0.37), wedge(a + 0.013, 6.06, 0.37),
                          wedge(a + 0.020, 4.80, 0.37))
                elif j % 4 == 1:
                    strip("LitWhite", wedge(a - 0.060, 5.71, 0.37),
                          wedge(a + 0.013, 5.93, 0.37), wedge(b + 0.022, 5.90, 0.37),
                          wedge(b - 0.015, 5.80, 0.37))
            continue

        for j in range(40):
            a, b = j * math.tau / 40, (j + 1) * math.tau / 40
            beam("Girders", hoop(a, 5.05), hoop(b, 5.05), 0.31, 6)
            beam(
                "Gold" if j % 5 else "LitWhite", hoop(a, 4.75), hoop(b, 4.75), 0.155, 6
            )
            if j % 5 in (1, 2, 3):
                beam("Cyan", hoop(a, 5.45), hoop(b, 5.45), 0.1, 5)
            if j % 10 == 0:
                beam("Gold", hoop(a, 5.23), hoop(a, 6.37), 0.19, 6)
    colors = {
        "MakiLime": "c2f439",
        "MakiBlue": "1742ad",
        "MakiRed": "ff5035",
        "MakiRice": "fff5cd",
        "TiltOrange": "ff6223",
        "TiltBlue": "1937a7",
        "TiltIvory": "fff4cb",
        "TiltChrome": "bce8f2",
        "LoomRed": "ff3c24",
        "LoomBlue": "343ab1",
        "LoomSilk": "fff4c2",
        "Glaze": "5bbbdd",
        "IceMilk": "fff5c9",
        "IceJam": "f2256b",
        "IceBlue": "28d6ff",
        "PressPink": "ff0980",
        "PressBlue": "009ee8",
        "Stock": "fff1b9",
        "KoiRed": "ff4b32",
        "KoiBlue": "067792",
        "Bamboo": "98b93e",
        "BambooGold": "eeb64b",
        "Rind": "ff7511",
        "Pith": "fffacf",
        "Juice": "ffc11a",
        "Gold": "ffd631",
        "LitWhite": "f6fdff",
        "Rust": "a73843",
        "Launch": "25fbd3",
        "Eject": "e2ff33",
        "Upper": "255698",
        "Escape": "9b514a",
        "Culvert": "195067",
        "Waterline": "1ba8bc",
        "Tank": "26cade",
        "Tiles": "225a76",
        "Glass": "3ccfe7",
        "Tunnel": "35344e",
        "Fluoro": "bdffff",
        "Platform": "665b65",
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
            if name == "Collision":
                ob.display_type = "WIRE"
        for row in data.get("ITEM_ROW", []):
            for j, p in enumerate(row["pickups"]):
                marker = bpy.data.objects.new(row["id"] + "_" + str(j), None)
                scene.collection.objects.link(marker)
                marker.location = (p["x"], -p["z"], p["y"] + 0.8)
                marker["type"] = "ITEM_ROW"
                marker["progress"] = row["t"]
        for kind in ("GLIDER_RAMP", "UPDRAFT_RING", "WATER_VOLUME"):
            for info in triggers[kind]:
                obj = bpy.data.objects.new(info["id"], None)
                scene.collection.objects.link(obj)
                tr = info["transform"]
                x, y, z = tr["position"]
                obj.location = (x, -z, y)
                obj.rotation_euler[2] = tr["rotation"][1]
                obj["type"] = kind
                obj["bounds"] = tr["size"]
        bpy.context.view_layer.update()
        if key in ["tokyo", "metro", "roof", "yuzu", "onsen", "press", "ice", "loom", "tilt", "maki"]:
            bpy.ops.wm.save_as_mainfile(
                filepath=str(out / f"{key}.blend"), copy=True, compress=True
            )
        bpy.ops.export_scene.gltf(
            filepath=str(out / f"{key}.glb"),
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
    args = sys.argv[sys.argv.index("--") + 1 :]
    for key in args[1:] or ["tokyo"]:
        build(Path(__file__).resolve().parents[1], Path(args[0]), key)
