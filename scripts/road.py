"""Build one circuit's road, forks, verges, medians, barriers and collision.

    python scripts/road.py -- <outdir> tokyo [maki ...]

Everything is lofted from public/assets/maps/<id>.json, in metres. This file
makes the ground, what carries it and what a kart may hit. The rails, cans,
spools, posts and signs along it come from src/render/kit in the browser, which
reads the list of barrier runs stored on the "Kit" node. See docs/map-building.md.
"""

import itertools
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

LAPS = (1, 2, 3)
EVERY = ""  # Present on all three laps.
UP = Vector((0, 1, 0))
# Barriers reach this far out from the lane they guard.
THICK = 1.0
# The ground in front of the start gate, where a circuit has laid one: metres
# before the line and after it.
FORECOURT = {"tokyo": (46, 105)}
# Paint along the edge of the road keeps its size in metres while the lanes
# between stretch with the width. A tenth of the print is edge.
EDGE_BAND, EDGE_PRINT = 2.5, 0.1


def smooth(u):
    u = min(1, max(0, u))
    return u * u * (3 - 2 * u)


def runs(flags, least=1, bridge=0):
    """Spans [a, b) of true flags on a loop. Fills short gaps, drops short runs."""
    n = len(flags)
    if all(flags):
        return [(0, n)]
    if not any(flags):
        return []
    first = flags.index(False)
    spans, a = [], None
    for at in range(n + 1):
        on = at < n and flags[(first + at) % n]
        if on and a is None:
            a = at
        if not on and a is not None:
            if spans and a - spans[-1][1] <= bridge:
                spans[-1] = (spans[-1][0], at)
            else:
                spans.append((a, at))
            a = None
    return [(a + first, b + first) for a, b in spans if b - a >= least]


class Buffers:
    """Quads by dye and by the laps on which they exist. Neighbours along a
    strip share vertices, neighbours across it keep a crisp edge. Collision is
    always one mesh that holds the walls and rough of every lap."""

    def __init__(self):
        self.data = {}
        self.previous = {}

    def of(self, name, laps):
        return self.data.setdefault((name, laps), ([], [], []))

    def strip(self, name, a, b, c, d, uv=None, laps=EVERY):
        verts, faces, tex = self.of(name, laps)
        base = len(verts)
        verts.extend((p.x, -p.z, p.y) for p in (a, b, c, d))
        faces.append((base, base + 1, base + 2, base + 3))
        if uv:
            tex.extend(uv)

    def sheet(self, name, key, i, points, use=True, uv=None, laps=EVERY):
        """Like `line`, for a whole row of points that share a smooth surface."""
        key = (key, laps)
        last, ids = self.previous.get(key), {}
        if use and last and last[0] == i - 1:
            verts, faces, tex = self.of(name, laps)

            def row(points, known, uvs):
                if name not in known:
                    known[name] = len(verts)
                    verts.extend((p.x, -p.z, p.y) for p in points)
                    if uvs:
                        tex.extend(uvs)
                return known[name]

            a, b = row(last[1], last[2], last[3]), row(points, ids, uv)
            faces.extend((a + k, a + k + 1, b + k + 1, b + k) for k in range(len(points) - 1))
        self.previous[key] = (i, points, ids, uv)

    def beam(self, name, a, b, radius, n=8, laps=EVERY):
        axis = (b - a).normalized()
        u = axis.orthogonal().normalized() * radius
        v = u.cross(axis)
        for i in range(n):
            t = i * math.tau / n
            j = t + math.tau / n
            p = u * math.cos(t) + v * math.sin(t)
            q = u * math.cos(j) + v * math.sin(j)
            self.strip(name, a + p, a + q, b + q, b + p, laps=laps)

    def line(self, name, key, i, a, b, use=True, uv=None, laps=EVERY):
        """Continue the ribbon `key` from step i - 1 to i. `uv` holds the
        texture coordinates of a and b. Seen from its lit face, a is left of b
        when the ribbon runs away from you."""
        key = (key, laps)
        last = self.previous.get(key)
        ids = {}
        if use and last and last[0] == i - 1:
            verts, faces, tex = self.of(name, laps)

            def pair(points, known, uvs):
                if name not in known:
                    known[name] = (len(verts), len(verts) + 1)
                    verts.extend((p.x, -p.z, p.y) for p in points)
                    if uvs:
                        tex.extend(uvs)
                return known[name]

            p, q = pair(last[1], last[2], last[3])
            r, s = pair((a, b), ids, uv)
            faces.append((p, q, s, r))
        self.previous[key] = (i, (a, b), ids, uv)


class Path3:
    """Stations along a road, with a frame that follows bank and camber."""

    def __init__(self, points, closed, half=None):
        self.points, self.closed, count = points, closed, len(points)
        self.n = count if closed else count - 1
        self.center = [Vector((p["x"], p["y"], p["z"])) for p in points]
        self.side, self.along = [], []
        for i in range(count):
            a = self.center[(i - 1) % count if closed else max(i - 1, 0)]
            b = self.center[(i + 1) % count if closed else min(i + 1, count - 1)]
            f = Vector((b.x - a.x, 0, b.z - a.z)).normalized()
            self.along.append(f)
            self.side.append(Vector((-f.z, math.tan(points[i]["bank"]), f.x)))
        self.camber = [p.get("camber", 0) for p in points]
        self.left = [p.get("l", half) for p in points]
        self.right = [p.get("r", half) for p in points]

    def index(self, i):
        return i % self.n if self.closed else min(max(i, 0), self.n)

    def at(self, i, x, y=0.0):
        """World position at station i, which may lie between two samples."""
        a = math.floor(i)
        if i != a:
            return self.at(a, x, y).lerp(self.at(a + 1, x, y), i - a)
        a = self.index(a)
        return self.center[a] + self.side[a] * x + UP * (y + self.camber[a] * x * x)

    def paved(self, i, s):
        return (self.left if s < 0 else self.right)[self.index(i)]

    def nearest(self, p, start, end):
        """Lane, height above the deck, station and metres past it of a point."""
        best, found = math.inf, start
        for i in range(start, end + 1):
            c = self.center[self.index(i)]
            d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2
            if d < best:
                best, found = d, i
        k = self.index(found)
        delta, f = p - self.center[k], self.along[k]
        lane = -delta.x * f.z + delta.z * f.x
        return lane, delta.y - self.side[k].y * lane, found, delta.x * f.x + delta.z * f.z


def build(root: Path, out: Path, key: str):
    data = json.loads((root / f"public/assets/maps/{key}.json").read_text())
    old = bpy.context.window.scene
    scene = bpy.data.scenes.new(data["name"])
    bpy.context.window.scene = scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1
    roof, metro, tokyo = key == "roof", key == "metro", key == "tokyo"
    press, ice, tilt, maki = key == "press", key == "ice", key == "tilt", key == "maki"
    open_tank = not tokyo and not metro
    launch, pool = data["sections"]["flight"], data["sections"]["water"]
    waterline = data["surfaces"]["water"]["surface"]
    landing = data["sections"]["highLanding"]
    deck_above = data["surfaces"]["highLanding"].get("raised", True)
    dive = (waterline - min(p["y"] for p in data["main"][pool["start"]:pool["end"] + 1])) / 10
    length, jumps = data["length"], data.get("jumps", [])
    buffers = Buffers()
    strip, beam, line, sheet = buffers.strip, buffers.beam, buffers.line, buffers.sheet

    main = Path3(data["main"], True)
    n = main.n
    step = length / n
    bend = [p["k"] for p in data["main"]]
    height = [p["y"] for p in data["main"]]
    forks = []
    for j, f in enumerate(data["forks"]):
        half = f.get("half", 4.15)
        forks.append(dict(f, id=j, half=half, path=Path3(f["points"], False, half), mouths=(f["cutIn"] * n, f["cutOut"] * n)))
    # Which barrier stands where. The browser dresses these runs.
    kit = []

    def lapset(laps):
        laps = [lap for lap in LAPS if not laps or lap in laps]
        return EVERY if len(laps) == 3 else ",".join(map(str, laps))

    # --- What each strip of the main road is made of. Strip i ends at station i. ---
    def within(i, a, b):
        return a < i <= b

    def gap(i):
        return any(within(i, j["takeoff"], j["landing"]) for j in jumps)

    airborne = [within(i, launch["start"], launch["end"]) for i in range(n)]
    submerged = [within(i, pool["start"], pool["end"]) for i in range(n)]
    ramp = [within(i, launch["ramp"], launch["start"]) for i in range(n)]
    missing = [airborne[i] or gap(i) for i in range(n)]
    special = [ramp[i] or submerged[i] or missing[i] for i in range(n)]
    # The climb to the launch, from where the road leaves the ground.
    climb = launch["ramp"]
    while climb > launch["ramp"] - 90 / step and height[climb - 1] < height[climb] - 0.004:
        climb -= 1

    def depth(lap, s, i):
        """Metres of rough past the paint on one lap."""
        best = 0
        for v in data["verges"]:
            if v["side"] != s or lap not in (v.get("laps") or LAPS):
                continue
            span, at = (v["end"] - v["start"]) % length, (i * step - v["start"]) % length
            if at < span:
                best = max(best, v["width"] * smooth(at / 10) * smooth((span - at) / 10))
        return best

    rough = {(lap, s): [depth(lap, s, i) for i in range(n)] for lap in LAPS for s in (-1, 1)}
    widest = {s: [max(rough[lap, s][i] for lap in LAPS) for i in range(n)] for s in (-1, 1)}

    def reach(i, s):
        return main.paved(i, s) + widest[s][i % n]

    # A long high stretch gets a floor of its own, laid like a bridge or a
    # table top, so that crossing it feels like entering another place.
    decked = [False] * n
    high = [height[i] > max(min(height), 0) + 6 and not special[i] for i in range(n)]
    for a, b in runs(high, int(35 / step), 6):
        for i in range(a, b):
            decked[i % n] = not special[i % n]

    def surface(i):
        if any(within(i, j["ramp"], j["takeoff"]) for j in jumps):
            return "Glass"
        if ramp[i]:
            return "Launch"
        if submerged[i]:
            return "Eject" if i > pool["exitRamp"] else "Tiles"
        if tokyo and climb < i <= launch["ramp"]:
            return "Escape"
        if ice and 45 <= (i - 0.5) * step <= 365:
            return "Glaze"
        before, after = FORECOURT.get(key, (0, 0))
        if i * step > length - before or i * step <= after:
            return "Forecourt"
        return "Deck" if decked[i] else "Asphalt"

    # --- Mouths. A rail opens wherever it would stand on another road. -------------
    def opening(i, s):
        """The fork whose mouth interrupts the main rail here, if any."""
        for f in forks:
            if f["side"] != s:
                continue
            road, m = f["path"], f["path"].n
            for mouth, first, last in ((f["mouths"][0], 0, m // 3), (f["mouths"][1], m * 2 // 3, m)):
                if abs((i - mouth + n / 2) % n - n / 2) > 75 / step:
                    continue
                # The rail of a street with rough ground stands behind that ground.
                alley = f.get("alley")
                p = main.at(i, s * ((reach(i, s) if alley else main.paved(i, s)) + THICK * 0.5))
                lane, dy, at, ahead = road.nearest(p, first, last)
                if (at == 0 and ahead < -1.5) or (at == m and ahead > 1.5):
                    continue
                if abs(lane) < f["half"] + THICK * 0.5 + 0.1 and abs(dy) < (0.7 if alley else 3):
                    return f
        return None

    mouths = {s: [opening(i, s) for i in range(n)] for s in (-1, 1)}

    def on_main(p, f):
        """True where a point beside a fork lies on the main road."""
        for mouth in f["mouths"]:
            c, near = round(mouth), int(75 / step)
            lane, dy, at, _ = main.nearest(p, c - near, c + near)
            # The edge of an alley is open only while both grounds are level.
            if abs(lane) < reach(at, -1 if lane < 0 else 1) + THICK * 0.5 + 0.1 and abs(dy) < (0.7 if f.get("alley") else 3) and not missing[at % n]:
                return True
        return False

    # --- Barriers -------------------------------------------------------------------
    # Tall round the outside of a tight corner, open where there is a drop to
    # look at, and one long low object everywhere else.
    kinds = {}
    for s in (-1, 1):
        tight = [bend[i] * s > 1 / 62 and not special[i] for i in range(n)]
        tight = [any(tight[(i + j) % n] for j in range(-4, 5)) and not special[i] for i in range(n)]
        row = ["guard" if decked[i] or submerged[i] else "rail" for i in range(n)]
        for a, b in runs(tight, int(14 / step), int(16 / step)):
            for i in range(a, b):
                row[i % n] = "wall"
        kinds[s] = row
    # --- Kerbs: inside at the apex, outside on the way out ----------------------------
    kerb = {-1: [0.0] * n, 1: [0.0] * n}
    for turn in (-1, 1):
        for a, b in runs([bend[i] * turn > 1 / 75 and not special[i] for i in range(n)], int(10 / step), 3):
            sharp = max(abs(bend[i % n]) for i in range(a, b))
            size = min(1.9, 1.05 + 20 * sharp)
            trim = (b - a) // 8
            for side, p, q in ((-turn, a + trim, b - trim), (turn, b - 3, b + int(17 / step))):
                for i in range(p, q):
                    if not special[i % n] and not mouths[side][i % n]:
                        ease = smooth((i + 1 - p) / 3) * smooth((q - i) / 3)
                        kerb[side][i % n] = max(kerb[side][i % n], size * ease)

    # --- Main road ----------------------------------------------------------------------
    prints = max(1, round(length / 85))

    def finer(i):
        """Strips per half. A half-pipe needs more of them to look round."""
        return 4 if max(main.camber[i % n], main.camber[i - 1]) > 1e-4 else 2

    def lanes(i, m):
        """Break points across the road as (lane, texture u)."""
        l, r = main.paved(i, -1), main.paved(i, 1)
        a, b = min(EDGE_BAND, l * 0.35), min(EDGE_BAND, r * 0.35)
        left = [((a - l) * (1 - j / m), EDGE_PRINT + (0.5 - EDGE_PRINT) * j / m) for j in range(m)]
        right = [((r - b) * j / m, 0.5 + (0.5 - EDGE_PRINT) * j / m) for j in range(1, m + 1)]
        return [(-l, 0), *left, (0, 0.5), *right, (r, 1)]

    def noise(i, k):
        return math.modf(abs(math.sin((i % n) * 12.9898 + k * 78.233)) * 43758.5453)[0]

    for i in range(1, n + 2):
        w, before = i % n, (i - 1) % n  # Strip i joins station i - 1 to station i.

        def at(x, y=0.0):
            return main.at(w, x, y)

        # The first pass only primes the ribbons.
        gone, name, v = missing[w], surface(w), i / n * prints
        m = finer(w)
        for j in (i - 1, i) if m != finer(before) else (i,):
            cuts = lanes(j, m)
            sheet(name, ("top", m), j, [main.at(j, x, 0.055) for x, _ in cuts], not gone and j == i, [(u, j / n * prints) for _, u in cuts])
            sheet("Collision", ("drive", m), j, [main.at(j, x) for x, _ in cuts], not gone and j == i)
        if name == "Glass" and i % 3 == 0:
            beam("Cyan", at(-main.left[w]), at(main.right[w]), 0.08)

        # Outside the paint. Laps that agree about a stretch share its mesh.
        for s in (-1, 1):
            paved, mouth, groups = main.paved(w, s), mouths[s][w], {}
            for lap in LAPS:
                # A closed branch is not there at all, so the plain rail runs on.
                state = "open" if mouth and lap in (mouth.get("laps") or LAPS) else kinds[s][w]
                groups.setdefault((round(rough[lap, s][before], 3), round(rough[lap, s][w], 3), state), []).append(lap)
            for (deep0, deep, state), laps in groups.items():
                tag = lapset(laps)
                edge, use = s * (paved + deep), not gone and state != "open"
                # A ribbon that starts here needs its near end first.
                for j, x in ((i - 1, before), (i, w)):
                    p = lambda lane, y=0.0, x=x: main.at(x, lane, y)
                    if j < i and buffers.previous.get((("skirt", s), tag), (0,))[0] == j:
                        continue
                    lane = s * (main.paved(x, s) + (deep0 if j < i else deep))
                    on, solid = j == i and use, j == i and not gone
                    under = (p(lane, -1.03), p(0, -1.03))
                    line("Concrete", ("skirt", s), j, *((p(lane, 0.05), p(lane, -1.04)) if s > 0 else (p(lane, -1.04), p(lane, 0.05))), solid, laps=tag)
                    line("Girders", ("under", s), j, *(under if s > 0 else under[::-1]), solid, laps=tag)
                    line("Collision", ("wall", s, tag), j, p(lane), p(lane, 1.2), on)
                    if tag != EVERY or deep0 + deep > 0:
                        rough_ground(sheet, line, main, s, x, j, deep0 if j < i else deep, step, noise, solid and deep0 + deep > 0.05, tag)
                if use and i <= n:
                    kit.append((state, s, i - 1, i, tag, 0))
            size = kerb[s][w]
            foot, back = (s * (paved - size), 0.075), (s * paved, 0.12)
            show = not gone and max(size, kerb[s][before]) > 0.05
            for k, (a, b, dye) in enumerate((((foot[0] - s * 0.14, 0.07), foot, "Girders"), (foot, back, "KerbA" if i % 2 else "KerbB"))):
                pair = (at(*a), at(*b))
                line(dye, ("kerb", s, k), i, *(pair if s > 0 else pair[::-1]), show)

        # The landing deck above the road, for whoever glides in high.
        upper = data["main"][w].get("upper", 0)
        raised = deck_above and within(i, launch["end"], landing["end"])
        high = v * 18 / prints
        line("Upper", "sky", i, at(2.5, upper + 0.082), at(10.5, upper + 0.082), raised, ((0, high), (1, high)))
        line("Collision", "sky drive", i, at(2.5, upper), at(10.5, upper), raised)
        if deck_above and i == launch["end"]:
            strip("Gold", at(2.5, upper - 0.17), at(10.5, upper - 0.17), at(10.5, upper + 0.09), at(2.5, upper + 0.09))
        for x in (2.5, 10.5):
            line("Gold", ("bevel", x), i, at(x, upper - 0.09), at(x, upper + 0.156), raised and upper > 0.1)
            if raised and i % 3 == 0 and upper > 1:
                beam("Gold", at(x, upper), at(x, upper + 0.66), 0.065, 5)
        if open_tank and raised and i % 4 == 0:
            beam("Girders", at(-main.left[w], -1.12), at(main.right[w], -1.12), 0.54, 6)

        # Water. A level surface meets the walls at whatever bank the road has.
        wet = submerged[w]

        def flat(x, h):
            q = at(x)
            q.y = h
            return q

        tank = {s: s * (reach(w, s) + 4.78) for s in (-1, 1)}
        ripple, tall = v * 9 / prints, v * 24 / prints
        line("Waterline", "water", i, flat(tank[-1], waterline), flat(tank[1], waterline), wet, ((0, ripple), (1, ripple)))
        for s, x in tank.items():
            line("Tank" if open_tank else "Tunnel" if metro else "Culvert", ("wet", s), i,
                 flat(x, waterline - 18), flat(x, waterline + 7), wet, ((0, tall), (1, tall)))
            line("Fluoro", ("mark", s), i, flat(0.99 * x, waterline + 0.3), flat(0.99 * x, waterline + 0.54), wet)
            line("Cyan", ("low mark", s), i, flat(0.99 * x, waterline - 5.75 * dive), flat(0.99 * x, waterline - 5.48 * dive), wet)
            if wet and i % 7 == 0:
                beam("Girders", flat(x, waterline - 17), flat(x, waterline + 7), 0.3, 6)
                if not open_tank:
                    beam("Fluoro", flat(0.95 * x, waterline - 8.6 * dive), flat(0.95 * x, waterline - 4.4 * dive), 0.119, 5)
                elif s > 0:
                    beam("Girders", flat(tank[-1], waterline + 6.25), flat(x, waterline + 6.25), 0.22, 6)
        if not open_tank:
            line("Tunnel", "wet roof", i, flat(tank[-1], waterline + 6.85), flat(tank[1], waterline + 6.85), wet)

        # Theme pieces along the launch, all outside the rail.
        for s in (-1, 1):
            edge = s * reach(w, s)
            if maki and ramp[w]:
                tip = ((i - launch["ramp"]) % 3) * 0.64 + 0.45
                p, a = at(edge + 1.4 * s, 0.25), at(edge + s * (1.6 + tip), 0.45 + tip)
                b = p - main.along[w] * 2.4
                strip("MakiLime", p, a, b, p + main.side[w] * 0.15 * s)
                beam("Girders", a, b, 0.10, 5)
                beam("MakiRice", p, a, 0.10, 5)
            if tilt and ramp[w]:
                # The plunger spring, coiled along the incline.
                shaft = at(edge + s * 2.1, 0.85)
                if i > launch["ramp"] + 1:
                    p = main.at(before, s * (reach(before, s) + 2.1), 0.85)
                    beam("TiltBlue", p, shaft, 0.68, 8)
                    coil = []
                    for j in range(8):
                        angle = j * math.tau / 7
                        coil.append(p.lerp(shaft, j / 7) + UP * math.cos(angle) + main.side[w] * (s * math.sin(angle)))
                    for a, b in itertools.pairwise(coil):
                        beam("TiltChrome", a, b, 0.18, 5)
            if press:
                # Pin-feed edges tear off along the launch.
                tab = 1.2 + (i * 7 % 5) * 0.35
                line("Stock", ("tear", s), i, at(edge, -0.32), at(edge + s * tab, -0.52), ramp[w])
                line("Girders", ("torn", s), i, at(edge + s * tab, -0.52), at(edge + s * tab, -0.65), ramp[w])
            if tokyo:
                apron = (at(edge, -0.09), at(edge + 3.1 * s, -0.09))
                line("Apron", ("apron", s), i, *(apron if s > 0 else apron[::-1]), height[w] < 5 and not gone and not wet)
            if gap(w) and i % 2 == 0:
                beam("Rose", at(edge, -3.7), at(edge, -2.7), 0.19, 6)
            if tokyo and climb < i <= launch["ramp"] and i % 4 == 0:
                x = s * (main.paved(w, s) - 0.9)
                a, c = at(x, -0.84), at(x, -1.1)
                c.y = min(c.y - 0.1, -7)
                beam("Rust", a, c, 0.35)
                beam("Rust", at(x, -3.6), at(x - 3 * s, -0.7), 0.24)
        if tokyo and climb < i <= launch["ramp"] and i % 2 == 0:
            beam("Edge", at(-main.left[w], 0.008), at(main.right[w], 0.008), 0.073, 5)

    # --- Lips. Warn of a crest that throws the kart. ---------------------------------------
    for drop in [*data.get("drops", []), *(j["takeoff"] for j in jumps)]:
        l, r = main.paved(drop, -1), main.paved(drop, 1)
        m = max(6, round((l + r) / 1.7))
        for j, k in itertools.product(range(3), range(m)):
            x0, x1 = -l + (l + r) * k / m, -l + (l + r) * (k + 1) / m
            a, b = drop - (j + 1) * 0.55, drop - j * 0.55
            strip("Gold" if (j + k) % 2 else "Girders", main.at(a, x0, 0.088), main.at(a, x1, 0.088),
                  main.at(b, x1, 0.088), main.at(b, x0, 0.088))

    # --- Medians ------------------------------------------------------------------------------
    for number, island in enumerate(data["islands"]):
        laps, x = lapset(island.get("laps")), island["lane"]
        a, b = island["start"], island["end"]
        if b < a:
            b += n
        m = max(10, math.ceil((b - a) * step / 1.25))
        for j in range(m + 1):
            u = (1 - math.cos(math.pi * j / m)) / 2  # Short steps round both noses.
            half = island["half"] * math.sin(math.pi * u) ** 0.6 if 0 < j < m else 0.02
            i = a + (b - a) * u
            inset = min(0.34, half * 0.6)
            shape = [(half, 0.05, "Girders"), (half, 0.24, "KerbA" if j % 2 else "KerbB"), (half - inset, 0.5, "Girders"),
                     (half - inset * 1.3, 0.51, "Island"), (0, 0.5 + 0.16 * min(1, half), "")]
            for s in (-1, 1):
                for k, (p, q) in enumerate(itertools.pairwise(shape)):
                    pair = (main.at(i, x + s * p[0], p[1]), main.at(i, x + s * q[0], q[1]))
                    line(p[2], ("island", number, s, k), j, *(pair[::-1] if s > 0 else pair), laps=laps)
                line("Collision", ("island", number, s), j, main.at(i, x + s * half), main.at(i, x + s * half, 1.2))
            line("Collision", ("island top", number), j, main.at(i, x - half, 0.5), main.at(i, x + half, 0.5))

    # --- Forks -----------------------------------------------------------------------------------
    for f in forks:
        # Every part of a branch comes and goes with it.
        road, half, number, laps = f["path"], f["half"], f["id"], lapset(f.get("laps"))
        m, hole, bare = road.n, f.get("gap"), f.get("bare")
        f["span"] = sum((road.center[j + 1] - road.center[j]).length for j in range(m))
        stations = sorted({*range(m + 1), *((hole["start"], hole["end"]) if hole else ())})
        name, repeat = "Service" + ("", "B", "C")[min(number, 2)], max(1, round(f["span"] / 70))
        rail = fork_rail(key, number, buffers, laps)
        for i, j in enumerate(stations):
            def at(x, y=0.0):
                return road.at(j, x, y)

            gone = bool(hole) and hole["start"] < j <= hole["end"]
            drawn = not gone and not (bare and bare[0] < j <= bare[1])
            v = j / m * repeat
            line(name, (number, "top"), i, at(-half, 0.087), at(half, 0.087), drawn, ((0, v), (1, v)), laps)
            line("Collision", (number, "drive"), i, at(-half), at(half), not gone)
            line("Girders", (number, "under"), i, at(half, -1.03), at(-half, -1.03), drawn, laps=laps)
            if hole and j in (hole["start"], hole["end"]) and not (bare and bare[0] <= j < bare[1]):
                for k in range(6):
                    x0, x1 = half * (k / 3 - 1), half * ((k + 1) / 3 - 1)
                    strip("Gold" if k % 2 else "Girders", at(x0, 0.1), at(x1, 0.1), at(x1, -0.9), at(x0, -0.9), laps=laps)
            for s in (-1, 1):
                edge = s * half
                line("Concrete", (number, "slab", s), i, *((at(edge, 0.05), at(edge, -1.04))[::s]), drawn, laps=laps)
                beside = [on_main(road.at(q, s * (half + THICK * 0.5)), f) for q in {stations[max(0, i - 1)], j}]
                clear = not gone and not any(beside)
                if rail:
                    rail(at, edge, s, i, j / m, clear and drawn)
                line("Collision", (number, "wall", s), i, at(edge), at(edge, 1.2), clear)
                if clear and drawn and i:
                    kit.append(("fence" if rail else "fork", s, stations[i - 1], j, laps, number + 1))
            if i % 4 == 2 and 0.12 < j / m < 0.88 and drawn:
                beam("Girders", at(-half, -1.1), at(half, -1.1), 0.24, 6, laps)

        # Fill the wedge where the two roads part with a striped apron, so that
        # nobody looks down a hole between them.
        s = f["side"]
        for end, mouth in enumerate(f["mouths"]):
            c, near = round(mouth), int(60 / step)
            if bare and (bare[1] >= m - 1 if end else bare[0] <= 1):
                continue
            for i in range(c - near, c + near):
                edge = main.at(i, s * reach(i, s), 0.03)
                lane, dy, j, _ = road.nearest(edge, 0, m)
                hole_wide = -s * lane - half
                pair = (edge, road.at(j, -s * half, 0.03))
                line("KerbA" if i % 2 else "KerbB", (number, "gore", mouth), i, *(pair[::s]), 0 < j < m and abs(dy) < 2 and 0 < hole_wide < 5, laps=laps)

    # --- What holds it up -------------------------------------------------------------------------
    decks = [(main, None)] + [(f["path"], f) for f in forks]

    def blocked(p):
        """True when a column down from here would come through a road."""
        for road, f in decks:
            for j, c in enumerate(road.center):
                wide = f["half"] if f else max(reach(j, -1), reach(j, 1))
                if c.y < p.y - 2 and (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < (wide + 3) ** 2:
                    return True
        return False

    base = -70 if roof else -8 if tokyo else -28
    for road, f in decks:
        laps = lapset(f.get("laps")) if f else EVERY
        every = max(5, round(22 / (f["span"] / road.n))) if f else 11
        for i in range(every // 2, road.n, every):
            if f:
                if f.get("bare") and f["bare"][0] < i <= f["bare"][1]:
                    continue
                if not 0.12 < i / road.n < 0.88 or (f.get("gap") and f["gap"]["start"] < i < f["gap"]["end"]):
                    continue
            elif missing[i] or (tokyo and (submerged[i] or climb < i <= launch["ramp"])):
                continue
            if tokyo and road.center[i].y < 4:
                continue
            for s in (-1, 1):
                a = road.at(i, s * (road.paved(i, s) - (1.2 if f else 3.2)), -0.88)
                if a.y - base < 3 or blocked(a):
                    continue
                thick, collar = 0.7 if f else 1.5, a - UP * 1.1
                beam("Concrete", collar, Vector((a.x, base, a.z)), thick, 7, laps)
                beam("RodA", a, collar, thick * 1.35, 7, laps)
                beam("Girders", collar, collar - UP * 0.35, thick * 1.12, 7, laps)

    if metro:
        metro_shell(main, buffers, special, reach, mouths, data.get("train", {}).get("tunnel", (0, 0)))
    if tokyo:
        # Steel frames carry lit conduits round the longest banked corner.
        lean = [abs(p["bank"]) > math.radians(12) for p in data["main"]]
        a, b = max(runs(lean, bridge=8) or [(0, 0)], key=lambda r: r[1] - r[0])
        for i in range(a, b, 7):
            wide = {s: s * (reach(i, s) + 1.2) for s in (-1, 1)}
            for s, x in wide.items():
                beam("Girders", main.at(i, x, -0.2), main.at(i, x, 7), 0.36, 6)
                beam("Girders", main.at(i, x, 7), main.at(i, x - 4 * s, 10.6), 0.35, 6)
                beam("Cyan" if s < 0 else "Rose", main.at(i, x - 0.32 * s, 6.86), main.at(i, x - 4.15 * s, 10.33), 0.124, 5)
            beam("Girders", main.at(i, wide[-1] + 3.9, 10.6), main.at(i, wide[1] - 3.9, 10.6), 0.4, 6)
            beam("Sodium", main.at(i, -7, 10.17), main.at(i, 7, 10.17), 0.074, 5)

    triggers = json.loads((root / f"public/assets/maps/{key}/track_data.json").read_text())
    flight_rings(triggers, key, strip, beam)
    export(out, key, scene, old, data, triggers, buffers, pack(kit))


def rough_ground(sheet, line, main, s, x, j, deep, step, noise, show, tag):
    """A verge: a torn edge lapped over the paint and outlined in ink, then
    lumps that stay under the wheels."""
    paved = main.paved(x, s)
    torn = min(1, deep) * (0.15 + 0.75 * noise(x, 1))
    row = [(-torn, 0.095), (0.36 * deep, 0.07 + 0.05 * noise(x, 2)), (0.7 * deep, 0.06 + 0.07 * noise(x, 3)), (deep, 0.06)]
    if s < 0:
        row.reverse()
    sheet("Verge", ("rough", s), j, [main.at(x, s * (paved + o), y) for o, y in row], show,
          [(s * (paved + o) / 8, j * step / 8) for o, _ in row], tag)
    rim = (main.at(x, s * (paved - torn - 0.2 * min(1, deep)), 0.08), main.at(x, s * (paved - torn + 0.05), 0.1))
    line("Girders", ("rim", s), j, *(rim if s > 0 else rim[::-1]), show, laps=tag)
    line("Collision", ("verge", s, tag), j, main.at(x, s * paved), main.at(x, s * (paved + deep)), show)


def fork_rail(key, number, buffers, laps):
    """The fence of a circuit's first branch, woven from its own things. The
    other branches are fenced in the browser, with the same rail as the road."""
    line, beam = buffers.line, buffers.beam

    def tier(shape, at, edge, s, i, clear, tag):
        """Loft (out, up, dye) corners. Side -1 is a mirror image."""
        for j, (a, b) in enumerate(itertools.pairwise(shape)):
            pair = (at(edge + s * a[0], a[1]), at(edge + s * b[0], b[1]))
            line(a[2], (number, tag, s, j), i, *(pair if s > 0 else pair[::-1]), clear, laps=laps)

    def chopsticks(at, edge, s, i, t, clear):
        # Two tapered sticks. The grip bands turn to bone-white tips at the merge.
        radius = 0.19 + 0.27 * (1 - t)
        tint = "MakiRice" if t > 0.69 else "MakiLime" if i in (25, 27, 29, 60, 62) else "MakiRed" if s < 0 else "MakiBlue"
        tier([(0, -0.5, "Girders"), (0.41, 1.16, "")], at, edge, s, i, clear, "base")
        turn = [math.pi / 4 * j for j in range(-1, 6)]
        for j, (a, b) in enumerate(itertools.pairwise(turn)):
            tier([(0.6 + radius * math.cos(b), 1.13 + radius * math.sin(b), "MakiRice" if j == 3 else tint),
                  (0.6 + radius * math.cos(a), 1.13 + radius * math.sin(a), "")], at, edge, s, i, clear, ("stick", j))

    def wires(at, edge, s, i, t, clear):
        # Chrome return wires held by brass crimp collars.
        tier([(0, 0.04, "Girders"), (0.3, 1.25, "")], at, edge, s, i, clear, "base")
        for j, y in enumerate((0.38, 1.09)):
            x = 0.05 * j
            tier([(x, y - 0.10, "TiltChrome"), (x, y + 0.08, "TiltIvory"), (x + 0.17, y + 0.14, "")], at, edge, s, i, clear, ("wire", j))
        if clear and i % 6 == 0:
            x = edge + s * 0.34
            beam("Gold", at(x, -0.13), at(x, 1.41), 0.29, 5, laps)
            beam("TiltOrange", at(x, 0.47), at(x, 0.92), 0.34, 5, laps)

    def braid(at, edge, s, i, t, clear):
        # Warp and weft swap places around the bobbin posts.
        turn = i * math.pi / 4
        tier([(0, 0.04, "Girders"), (0.6, 1.16, "")], at, edge, s, i, clear, "silk")
        tier([(0, 0.07, "Gold"), (0.05, 0.2, "")], at, edge, s, i, clear, "seam")
        tier([(0.48, 0.99, "LoomSilk"), (0.67, 1.23, "")], at, edge, s, i, clear, "selvedge")
        for ply, dye in ((-1, "LoomRed"), (1, "LoomBlue")):
            x, y = 0.14 + ply * 0.06 * math.sin(turn), 0.61 + 0.19 * math.cos(turn) * ply
            tier([(x, y - 0.13, dye), (x + 0.02, y + 0.13, "")], at, edge, s, i, clear, ("ply", ply))
        if clear and i % 6 == 0:
            x = edge + s * 0.55
            beam("Girders", at(x, -0.35), at(x, 1.93), 0.37, 6, laps)
            beam("LoomRed", at(x, 0.31), at(x, 1.48), 0.43, 6, laps)
            for y in (0.12, 1.48):
                beam("Gold", at(x, y), at(x, y + 0.18), 0.51, 6, laps)

    def frost(at, edge, s, i, t, clear):
        # Broken blue facets with a ribbon of frozen syrup, leaning outward.
        shard = 0.4 + 1.3 * ((i + 2 * s) % 5) / 4
        tier([(0, 0.05, "Girders"), (0.16, 0.24, "IceBlue"), (0.27, 0.63, "IceJam"), (0.36, 0.88, "IceMilk"),
              (0.52, 1.12, "LitWhite" if i % 5 == 0 else "IceBlue"), (0.68 + shard * 0.45, 1.12 + shard, "Girders"),
              (1.14 + shard * 0.4, 1.02 + shard, "IceMilk"), (1.30, -0.65, "")], at, edge, s, i, clear, "frost")

    def pleats(at, edge, s, i, t, clear):
        # Accordion paper, mountain fold then valley fold.
        fold, dye = abs(i % 8 - 4) / 4, "PressBlue" if s < 0 else "PressPink"
        tier([(0, 0.07, "Girders"), (0.12, 0.21, dye), (0.47, 0.74, "Girders"), (0.55, 0.84, "Gold" if i % 8 < 4 else "Stock"),
              (1.43 + fold, 0.93 + fold * 1.55, "Girders"), (1.57 + fold, 1.06 + fold * 1.55, dye), (1.64 + fold, 1.0 + fold * 1.55, "Stock"),
              (1.12, 0.18, "Girders"), (0.95, -0.79, "")], at, edge, s, i, clear, "leaf")

    def stalk(at, edge, s, i, t, clear):
        # A split bamboo stalk, yellow inside and green outside.
        knot = i % 7 == 0
        shape = [(0, 0.075, "BambooGold"), (0.21, 0.19, "BambooGold"), (0.47, 0.46, "BambooGold"), (0.69, 0.96, "Girders"),
                 (0.74, 1.33, "BambooGold"), (1.05, 1.33, "Bamboo"), (1.01, 0.69, "Bamboo"), (0.60, -0.17, "Bamboo"), (0, -0.74, "")]
        tier([(x, y, "Girders" if knot and dye else dye) for x, y, dye in shape], at, edge, s, i, clear, "stalk")
        if knot and clear:
            beam("Bamboo", at(edge + s * 0.2, 0.25), at(edge + s * 0.78, 1.37), 0.119, 6, laps)

    own = dict(maki=chopsticks, tilt=wires, loom=braid, ice=frost, press=pleats, onsen=stalk)
    return own.get(key) if number == 0 else None


def metro_shell(main, buffers, special, reach, mouths, tunnel):
    """The train's tunnel, and an open storm drain wherever else the road curls
    up into a half-pipe. Everything outside is left to the scenery."""
    line, beam = buffers.line, buffers.beam
    n, ceiling = main.n, 12.45

    for i in range(1, n + 2):
        w = i % n
        inside = tunnel[0] <= w / n <= tunnel[1] and not special[w]
        drain = main.camber[w] > 1e-4 and not special[w] and not inside
        for s in (-1, 1):
            edge = reach(w, s)

            def at(x, y):
                return main.at(w, x * s, y)

            wall = edge + 4.55
            shape = [(wall, -1.5), (wall, ceiling - 3), (wall - 3, ceiling), (0, ceiling)]
            for k, (a, b) in enumerate(itertools.pairwise(shape)):
                line("Tunnel" if k != 1 else "Girders", ("tube", s, k), i, at(*a), at(*b), inside)
                if inside and i % 8 == 0:
                    beam("Girders", at(*a), at(*b), 0.28, 4)
            for j, x in enumerate((0.4, 0.72)):
                line("Sodium" if j else "Fluoro", ("strip", s, j), i, at(x * wall, ceiling - 0.29), at(x * wall + 0.38, ceiling - 0.29), inside and i % 7 != 0)
            v = i / n * 50
            line("Platform", ("tiles", s), i, *((at(edge + THICK, 0.32), at(wall, 0.32))[::s]), inside, ((0, v), (1, v)))
            shape = [(THICK, 0), (2, 0.85), (3.5, 2.2), (4.4, 4.2), (4.85, 7), (5, 14)]
            for k, (a, b) in enumerate(itertools.pairwise(shape)):
                line("Concrete" if k % 2 else "Edge", ("flume", s, k), i, *((at(edge + a[0], a[1]), at(edge + b[0], b[1]))[::s]), drain and not mouths[s][w])
            for j, h in enumerate((6.4, 11.8)):
                line("Sodium" if j else "Cyan", ("channel", s, j), i, at(edge + 4.4, h), at(edge + 4.4, h + 0.18), drain)


def pack(steps):
    """Join steps into runs [kind, side, from, to, laps, fork]. Stations count
    along the main road, or along the branch when fork is not 0."""
    ends, done = {}, []
    for kind, s, a, b, laps, fork in steps:
        key = (kind, s, laps, fork)
        run = ends.get(key)
        if run and run[3] == a:
            run[3] = b
        else:
            ends[key] = run = [kind, s, a, b, laps, fork]
            done.append(run)
    return done


def flight_rings(triggers, key, strip, beam):
    """Two hoops in the air, dressed as something from the circuit."""
    for marker in triggers["UPDRAFT_RING"]:
        center = Vector(marker["transform"]["position"])
        yaw = marker["transform"]["rotation"][1]
        right = Vector((math.cos(yaw), 0, -math.sin(yaw)))

        def hoop(angle, r, center=center, right=right):
            return center + r * (
                right * math.cos(angle) + Vector((0, math.sin(angle), 0))
            )

        if key == "maki":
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
        if key == "tilt":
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
        if key == "loom":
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
        if key == "ice":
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
        if key == "press":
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
        if key == "onsen":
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

        if key == "yuzu":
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


# Only a preview for the .blend. The game paints channels from src/render/roads.
PREVIEW = {
    "MakiLime": "c2f439", "MakiBlue": "1742ad", "MakiRed": "ff5035", "MakiRice": "fff5cd",
    "TiltOrange": "ff6223", "TiltBlue": "1937a7", "TiltIvory": "fff4cb", "TiltChrome": "bce8f2",
    "LoomRed": "ff3c24", "LoomBlue": "343ab1", "LoomSilk": "fff4c2",
    "IceMilk": "fff5c9", "IceJam": "f2256b", "IceBlue": "28d6ff", "Glaze": "5bbbdd",
    "PressPink": "ff0980", "PressBlue": "009ee8", "Stock": "fff1b9",
    "KoiRed": "ff4b32", "KoiBlue": "067792", "Bamboo": "98b93e", "BambooGold": "eeb64b",
    "Rind": "ff7511", "Pith": "fffacf", "Juice": "ffc11a",
    "Gold": "ffd631", "LitWhite": "f6fdff", "Rust": "a73843", "Launch": "25fbd3", "Eject": "e2ff33",
    "Upper": "255698", "Escape": "9b514a", "Culvert": "195067", "Waterline": "1ba8bc", "Tank": "26cade",
    "Tiles": "225a76", "Glass": "3ccfe7", "Tunnel": "35344e", "Fluoro": "bdffff", "Platform": "665b65",
    "Asphalt": "5f5b80", "Forecourt": "7a6480", "Deck": "6b5a5f", "Service": "444159", "ServiceB": "6d4457", "ServiceC": "3f6260",
    "Girders": "15132e", "Concrete": "474264", "Edge": "908592", "Cyan": "24edfb", "Rose": "ff2871",
    "Sodium": "ffb04c", "Apron": "393359", "Verge": "7fa95a", "Island": "d9a65b", "KerbA": "ff5a3c", "KerbB": "fff3d6",
    "RodA": "ff6a3d",
}


# Channels that wear a texture. The rest are flat paint.
PRINTED = {"Asphalt", "Forecourt", "Deck", "Service", "ServiceB", "ServiceC", "Glaze", "Launch", "Eject", "Escape", "Upper", "Tiles",
           "Glass", "Platform", "Verge", "Tank", "Waterline"}


def export(out, key, scene, old, data, triggers, buffers, kit):
    """Write <out>/<key>.blend and .glb. Pieces that only exist on some laps are
    separate meshes with a `laps` property."""
    try:
        for (name, laps), (verts, faces, uv) in buffers.data.items():
            if not faces:
                continue
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata(verts, [], faces)
            # Flat colours carry no texture coordinates. Leaving them out, and
            # the normals that the game works out itself, halves the download.
            if name in PRINTED:
                layer = mesh.uv_layers.new()
                loops = [0] * len(mesh.loops)
                mesh.loops.foreach_get("vertex_index", loops)
                layer.data.foreach_set("uv", [c for v in loops for c in uv[v]])
            material = bpy.data.materials.new(name)
            dye = PREVIEW.get(name, "ffffff")
            material.diffuse_color = [(int(dye[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)] + [1]
            material.use_backface_culling = False
            mesh.materials.append(material)
            mesh.update()
            ob = bpy.data.objects.new(name + (" lap " + laps if laps else ""), mesh)
            scene.collection.objects.link(ob)
            ob["channel"] = name
            if laps:
                ob["laps"] = laps
            if name == "Collision":
                ob.display_type = "WIRE"
        node = bpy.data.objects.new("Kit", None)
        scene.collection.objects.link(node)
        node["runs"] = json.dumps([[k, s, round(a, 2), round(b, 2), laps, f] for k, s, a, b, laps, f in kit], separators=(",", ":"))
        # Markers for whoever opens the .blend. The game reads track_data.json.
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
        bpy.ops.wm.save_as_mainfile(filepath=str(out / f"{key}.blend"), copy=True, compress=True)
        for ob in list(scene.objects):
            if ob.type == "EMPTY" and ob is not node:
                bpy.data.objects.remove(ob, do_unlink=True)
        bpy.ops.export_scene.gltf(
            filepath=str(out / f"{key}.glb"),
            use_active_scene=True,
            export_format="GLB",
            export_extras=True,
            export_normals=False,
        )
        total = sum(len(f) * 2 for (name, _), (_, f, _) in buffers.data.items() if name != "Collision")
        solid = sum(len(f) * 2 for (name, _), (_, f, _) in buffers.data.items() if name == "Collision")
        print(f"{key}: {total} triangles, {solid} for collision, {len(buffers.data)} meshes, {len(kit)} barrier runs")
    finally:
        bpy.context.window.scene = old
        for ob in list(scene.objects):
            mesh = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if mesh:
                bpy.data.meshes.remove(mesh)
        bpy.data.scenes.remove(scene)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    for key in args[1:] or ["tokyo"]:
        build(Path(__file__).resolve().parents[1], Path(args[0]), key)
