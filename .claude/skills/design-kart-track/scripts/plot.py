"""Draws layouts from above, with their heights and speeds below.

    python .claude/skills/design-kart-track/scripts/plot.py tokyo            one big picture each
    python .claude/skills/design-kart-track/scripts/plot.py --sheet          all of them on one sheet
    python .claude/skills/design-kart-track/scripts/plot.py tokyo --from 0 --to 210   a close look at one part
    ... --lap 2    only what exists on lap two

Run design.mjs or verify.mjs first. They leave the numbers in
test-results/track-design/, and the pictures land there too.

Needs matplotlib. It is not part of the game, so keep it in its own place:

    python3 -m venv ~/.venvs/antcart && ~/.venvs/antcart/bin/pip install matplotlib
    ~/.venvs/antcart/bin/python .claude/skills/design-kart-track/scripts/plot.py tokyo

How to read the picture is explained in ../references/plots.md.
"""

import argparse
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.collections import PolyCollection
from matplotlib.patches import Circle

ROOT = Path(__file__).resolve().parents[4]
OUT = ROOT / "test-results" / "track-design"
ORDER = ["tokyo", "roof", "metro", "yuzu", "onsen", "press", "ice", "loom", "tilt", "maki"]
HALF_DECK = 4.15
GROUND, INK, ROUGH, WATER = "#f4f1ea", "#222222", "#9aa84f", "#3aa0e8"
ALWAYS, SOMETIMES = "#e0218a", "#8a2be2"  # Branches: open on every lap, or on some.


def column(rows, key):
    return np.array([r[key] for r in rows])


def plan(ax, o, small=False, window=None):
    """The view from above. North is up: -Z at the top, +X to the right."""
    rows, layout, lap = o["stations"], o["def"], o["lap"]
    n = len(rows)
    centre = np.column_stack([column(rows, "x"), column(rows, "z")])
    normal = np.column_stack([column(rows, "nx"), column(rows, "nz")])
    d, y = column(rows, "d"), column(rows, "y")
    left, right = column(rows, "left"), column(rows, "right")

    def edge(lane):
        return centre + normal * np.asarray(lane)[:, None]

    def at(metres):
        return int((metres % lap) / lap * n) % n

    def spot(metres, lane):
        i = at(metres)
        return centre[i] + normal[i] * lane

    paint = edge(-left), edge(right)
    rough = edge(-left - column(rows, "vergeLeft")), edge(right + column(rows, "vergeRight"))
    flight, water = layout["flight"], layout["water"]
    air = (d > flight["start"]) & (d < flight["end"])
    for gap in layout.get("gaps", []):
        air |= (d > gap["start"]) & (d < gap["end"])
    wet = (d >= water["start"]) & (d <= water["end"])
    low, high = y.min(), max(y.max(), y.min() + 1)

    ax.set_facecolor(GROUND)
    for name, x, z, radius in o["props"]:
        ax.add_patch(Circle((x, z), radius, color="#d9b38c", alpha=0.45, zorder=0))
        ax.text(x, z, name, fontsize=7, ha="center", va="center", color="#7a4a1a", zorder=1, clip_on=True, in_layout=False)
    # Higher stretches are drawn later, so bridges lie on top.
    for i in np.argsort(y):
        j, over = (i + 1) % n, y[i] * 0.01
        for side in (0, 1):
            depth = rows[i]["vergeLeft" if side == 0 else "vergeRight"]
            if depth > 0.2:
                quad = [rough[side][i], rough[side][j], paint[side][j], paint[side][i]]
                ax.add_collection(PolyCollection([quad], facecolors=ROUGH, zorder=2 + over))
        colour = "white" if air[i] else WATER if wet[i] else plt.cm.viridis((y[i] - low) / (high - low))
        quad = [paint[0][i], paint[0][j], paint[1][j], paint[1][i]]
        ax.add_collection(PolyCollection([quad], facecolors=[colour], alpha=0.6 if air[i] else 1, zorder=2.01 + over))
    for side in paint:
        ring = np.vstack([side, side[:1]])
        ax.plot(ring[:, 0], ring[:, 1], color=INK, lw=0.6, zorder=2.6)

    for island in layout["islands"]:
        length = (island["end"] - island["start"]) % lap
        shape = []
        for sign, shares in ((-1, np.linspace(0, 1, 14)), (1, np.linspace(1, 0, 14))):
            for u in shares:
                half = island["half"] * max(0, np.sin(np.pi * u)) ** 0.6
                shape.append(spot(island["start"] + u * length, island["lane"] + sign * half))
        colour = "#ffd000" if island.get("laps") else "#ff7a00"
        ax.add_collection(PolyCollection([shape], facecolors=colour, edgecolors="k", linewidths=0.4, zorder=3))

    for branch in o["branches"]:
        p = np.array(branch["places"])[:, :2]
        along = np.gradient(p, axis=0)
        along /= np.linalg.norm(along, axis=1)[:, None]
        across = np.column_stack([-along[:, 1], along[:, 0]]) * HALF_DECK
        a, b = p - across, p + across
        laps, colour = branch.get("laps"), SOMETIMES if branch.get("laps") else ALWAYS
        quads = [[a[i], a[i + 1], b[i + 1], b[i]] for i in range(len(p) - 1)]
        ax.add_collection(PolyCollection(quads, facecolors=colour, alpha=0.75, zorder=2.8))
        name = branch["name"] + (f" (lap {', '.join(map(str, laps))})" if laps else "")
        box = dict(fc=colour, ec="none", pad=1)
        ax.text(*p[len(p) // 2], name, fontsize=6 if small else 8, color="white", ha="center", zorder=9, bbox=box, clip_on=True, in_layout=False)

    line = np.array(o["line"] + o["line"][:1])
    ax.plot(line[:, 0], line[:, 1], color="white", lw=0.5 if small else 0.9, zorder=3.5)
    for metres, lane in layout["pads"]:
        ax.plot(*spot(metres, lane), "^", color="#c8ff00", mec="k", ms=5 if small else 7, zorder=6)
    for metres, lane, *laps in layout["hazards"]:
        ax.plot(*spot(metres, lane), "x", color="#ffef99" if laps else "red", ms=4, zorder=6)
    for metres, lane, *more in layout.get("coins", []):
        up, laps = more[0] if more else 0, more[1] if len(more) > 1 else None
        shade = "#ff9d00" if laps else "#ffe14d"  # Darker gold: on some laps. A red ring: up in the air.
        ax.plot(*spot(metres, lane), "o", color=shade, mec="#e8371f" if up else "#6b4a00", mew=1.4 if up else 0.6, ms=3 if small else 7, zorder=6.5)
    for ramp in layout.get("kickers", []):
        ax.plot(*spot(ramp["at"], ramp["lane"]), "D", color="#ff8ad8", mec="k", ms=6, zorder=6)
    for mover in layout.get("movers", []):
        reach = mover.get("reach", 0)
        ends = np.array([spot(mover["at"], mover["lane"] - reach), spot(mover["at"], mover["lane"] + reach)])
        ax.plot(ends[:, 0], ends[:, 1], "o-", color="#b00020", ms=5, lw=1.4, zorder=6)
    for metres in layout["items"]:
        i = at(metres)
        ax.plot(*zip(paint[0][i], paint[1][i]), color="#ffb000", lw=1, zorder=5)
    ax.plot(*zip(paint[0][0], paint[1][0]), "r", lw=3, zorder=7)

    peaks = {c["name"]: c["mid"] for c in o["corners"]}
    for name, (where, dx, dz) in o["labels"].items():
        metres = peaks[where] if where in peaks else float(where)
        if window and not window[0] <= metres <= window[1]:
            continue
        p, near = spot(metres, 0), 0.35 if window else 1
        ax.annotate(name, p, xytext=(p[0] + dx * near, p[1] + dz * near), fontsize=6.5 if small else 9, weight="bold", ha="center", va="center", zorder=10,
                    arrowprops=dict(arrowstyle="-", lw=0.6), bbox=dict(fc="white", ec="#999", pad=1.2, alpha=0.9))
    if not small:
        every = 10 if window and window[1] - window[0] < 160 else 20 if window else 100
        for metres in range(0, int(lap), every):
            ax.text(*spot(metres, -left[at(metres)] - (4 if window else 9)), str(metres), fontsize=7, color="#555", ha="center", zorder=8, clip_on=True, in_layout=False)
    ax.set_aspect("equal")
    ax.autoscale()
    ax.margins(0.04)
    if window:
        part = [at(m) for m in np.arange(window[0], window[1] + 1, 2.0)]
        reach = np.vstack([s[part] for s in (*paint, *rough)])
        (x0, z0), (x1, z1) = reach.min(0) - 14, reach.max(0) + 14
        ax.set_xlim(x0, x1)
        ax.set_ylim(z0, z1)
    ax.invert_yaxis()
    if small:
        ax.set_xticks([])
        ax.set_yticks([])


def profile(ax, o, window=None):
    """Height in blue (left axis), speed of the model driver in orange (right)."""
    rows = o["stations"]
    d, y = column(rows, "d"), column(rows, "y")
    ax.plot(d, y, color="#1f5f8b")
    ax.fill_between(d, y, y.min() - 2, color="#1f5f8b", alpha=0.15)
    for branch in o["branches"]:
        p = np.array(branch["places"])
        ax.plot(np.linspace(branch["entry"], branch["exit"], len(p)), p[:, 2], color=ALWAYS, lw=1.2)
    fast = ax.twinx()
    fast.plot(np.arange(len(o["speed"])) * o["pace"], o["speed"], color="#d9480f", lw=0.8)
    fast.set_ylim(0, 60)
    ax.set_xlim(*(window or (0, o["lap"])))
    ax.tick_params(labelsize=7)
    fast.tick_params(labelsize=7)


def on_lap(o, lap):
    """Leaves out whatever is not there on that lap."""
    if not lap:
        return o
    here = lambda laps: not laps or lap in laps
    for key in ("islands", "kickers", "movers"):
        o["def"][key] = [x for x in o["def"].get(key, []) if here(x.get("laps"))]
    o["branches"] = [b for b in o["branches"] if here(b.get("laps"))]
    o["def"]["hazards"] = [h for h in o["def"]["hazards"] if len(h) < 3 or here(h[2])]
    o["def"]["coins"] = [c for c in o["def"].get("coins", []) if len(c) < 4 or here(c[3])]
    o["def"]["name"] += f", lap {lap}"
    return o


def title(o):
    text = f'{o["def"]["name"]}  {o["lap"]:.0f} m  {o["time"]:.0f} s  {o["driven"]} corners, {o["asking"]} ask for a drift or the brake'
    return text + (f'  [{o["problems"]} problems]' if o["problems"] else "")


def main():
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("tracks", nargs="*")
    args.add_argument("--sheet", action="store_true", help="all tracks on one sheet")
    args.add_argument("--from", dest="start", type=float, help="first lap metre of a close-up")
    args.add_argument("--to", dest="end", type=float, help="last lap metre of a close-up")
    args.add_argument("--lap", type=int, choices=(1, 2, 3), help="only what exists on that lap")
    args = args.parse_args()
    names = args.tracks or [t for t in ORDER if (OUT / f"{t}.json").exists()]
    if not names:
        raise SystemExit("Nothing to draw yet. Please run design.mjs or verify.mjs first.")
    data = [on_lap(json.loads((OUT / f"{t}.json").read_text()), args.lap) for t in names]
    if args.sheet:
        across = min(5, len(data))
        down = -(-len(data) // across)
        fig, axes = plt.subplots(2 * down, across, figsize=(9 * across, 12 * down), squeeze=False, gridspec_kw=dict(height_ratios=[4, 1] * down))
        for ax in axes.flat:
            ax.axis("off")
        for i, o in enumerate(data):
            top, below = axes[2 * (i // across)][i % across], axes[2 * (i // across) + 1][i % across]
            top.axis("on"), below.axis("on")
            plan(top, o, small=True)
            top.set_title(title(o), fontsize=11)
            profile(below, o)
        path = OUT / "sheet.png"
        plt.tight_layout()
        plt.savefig(path, dpi=75)
        print(path.relative_to(ROOT))
        return
    if (args.start is None) != (args.end is None):
        raise SystemExit("A close-up needs both --from and --to.")
    window = None if args.start is None else (args.start, args.end)
    for name, o in zip(names, data):
        tall = 13.0
        if window:  # A long thin part gets a long thin picture.
            near = [r for r in o["stations"] if window[0] <= r["d"] <= window[1]]
            wide, deep = np.ptp(column(near, "x")) + 56, np.ptp(column(near, "z")) + 56
            tall = float(np.clip(16 * deep / wide, 6, 15))
        fig, (top, below) = plt.subplots(2, 1, figsize=(17, tall + 4), gridspec_kw=dict(height_ratios=[tall, 3]))
        plan(top, o, window=window)
        top.set_title(title(o) + (f", {window[0]:.0f}-{window[1]:.0f} m" if window else ""))
        profile(below, o, window)
        part = f"-{window[0]:.0f}-{window[1]:.0f}" if window else ""
        path = OUT / f"{name}{part}{f'-lap{args.lap}' if args.lap else ''}.png"
        plt.tight_layout()
        plt.savefig(path, dpi=62)
        plt.close()
        print(path.relative_to(ROOT))


if __name__ == "__main__":
    main()
