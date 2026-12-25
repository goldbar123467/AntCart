"""The colony repurposes discarded household objects as public infrastructure."""

import runpy
import sys
from math import cos, sin, tau
from pathlib import Path

import bpy

kit = runpy.run_path(str(Path(__file__).with_name("map-kit.py")))
Part = kit["Part"]


def disk(p, ink, x, depth, z, r, thickness=0.22):
    p.line(ink, (x, -depth, z), (x, -depth - thickness, z), r, 32)


def ring(p, ink, radius, depth, tube, n=40):
    def node(a):
        return radius * cos(a), -depth, radius * sin(a)

    for j in range(n):
        p.line(ink, node(j * tau / n), node((j + 1) * tau / n), tube, 6)


def tape():
    p = Part("Radio")
    for s in [-1, 1]:
        for d in [-2, 2]:
            p.line("Steel", (s * 14.2, d, -8), (s * 14.2, d, 8.5), 0.48)
            p.line("Tin", (s * 14.2, d, 8.5), (s * 12.3, d, 10.2), 0.48)
            p.line("LitCherry", (s * 13.88, d, 0.74), (s * 13.88, d, 7.7), 0.106)
        p.panel("Plum", s * 14.2, 0, 1.2, 2, 6, 4, 0.3)
    p.panel("Wine", 0, 0, 16.8, 33.6, 4.54, 18.35, 0.66)
    p.panel("LitCitrus", 0, -2.24, 16.87, 33.28, 0.42, 18.06, 0.09)
    p.panel("Tar", 0, -2.48, 17.23, 30.56, 0.28, 13.72, 0.11)
    p.panel("LitWarm", 0, -2.62, 21.85, 29.66, 0.19, 3.6, 0.09)
    p.panel("LitCoral", 0, -2.64, 16.03, 29.68, 0.19, 7.67, 0.09)
    for i in range(3):
        p.panel(
            ["LitCherry", "LitGold", "LitIce"][i],
            0,
            -2.75,
            11.32 + i * 0.34,
            29.68,
            0.15,
            0.32,
        )
    for s in [-1, 1]:
        disk(p, "Tar", s * 8, 2.75, 16.21, 4.94)
        disk(p, "Brick", s * 8, 3, 16.21, 4.64)
        for z in [9.22, 24.42]:
            disk(p, "Tar", s * 15.61, 2.47, z, 0.63)
            disk(p, "Tin", s * 15.61, 2.68, z, 0.39)
            p.panel("Tar", s * 15.61, -2.92, z, 0.16, 0.07, 0.75)
        for j in range(5):
            p.panel("Cherry", s * (11.68 + j * 0.65), -2.89, 21.93, 0.3, 0.21, 2.08)
    p.panel("Tar", 0, -2.88, 16.2, 6.23, 0.3, 4.62)
    # Live radio studio, backlit windows, catwalk and guardrail.
    p.panel("Plum", 0, -3.1, 9.07, 22, 2.8, 2.86)
    for j in range(14):
        p.panel(
            "LitWarm" if j % 3 else "LitIce",
            (j - 6.5) * 1.49,
            -4.57,
            9.13,
            1.32,
            0.17,
            2.14,
        )
    p.panel("Tar", 0, -5.08, 7.89, 24, 2.32, 0.4)
    p.panel("LitCherry", 0, -6.33, 7.91, 24, 0.18, 0.18)
    for j in range(-6, 7):
        p.panel("Steel", j * 1.9, -6.13, 8.48, 0.065, 0.08, 0.94)
    p.panel("Steel", 0, -6.13, 8.96, 22.9, 0.08, 0.08)
    p.end(0.033)
    p = Part("Reel")
    for color, d, r in [
        ("Tar", 0, 4.57),
        ("Rust", 0.21, 4.39),
        ("Tar", 0.4, 4.19),
        ("LitWarm", 0.59, 3.28),
        ("Plum", 0.8, 2.62),
        ("Tar", 1, 1.69),
    ]:
        disk(p, color, 0, d, 0, r)
    for j in range(8):
        a = tau * j / 8
        x, z = 2.46 * cos(a), 2.46 * sin(a)
        p.line("LitWarm", (x, -1, z), (x * 0.71, -1, z * 0.71), 0.29)
        disk(p, "LitIce" if j % 4 == 0 else "Plum", 0.95 * x, 0.92, 0.95 * z, 0.47)
    p.end()


def umbrella():
    p = Part("Ribs")
    for i in range(12):
        a = i * tau / 12
        for d in [0, 1]:
            r, s = [(0.2, 10), (10, 23)][d]
            p.line(
                "Steel",
                (r * cos(a), r * sin(a), 0 if not d else 3),
                (s * cos(a), s * sin(a), 3 if not d else 11),
                0.186,
            )
        p.line("LitWarm", (10 * cos(a), 10 * sin(a), 3), (0, 0, 9), 0.118)
        p.line(
            "LitIce",
            (23 * cos(a), 23 * sin(a), 11),
            (23 * cos(a + tau / 12), 23 * sin(a + tau / 12), 11),
            0.18,
        )
        p.line(
            "LitCitrus",
            (23 * cos(a), 23 * sin(a), 10.66),
            (23 * cos(a), 23 * sin(a), 11.53),
            0.35,
        )
    p.line("Tar", (0, 0, -0.36), (0, 0, 17), 0.39)
    p.line("LitWarm", (0, 0, 17), (0, 0, 20), 0.57)
    for j in range(16):

        def xy(k):
            return -2.92 + 2.92 * cos(k * tau / 32), 0, 20 + 2.92 * sin(k * tau / 32)

        p.line("LitWarm", xy(j), xy(j + 1), 0.57)
    p.line("LitWarm", (-5.84, 0, 20), (-5.84, 0, 18.03), 0.58)
    p.line("LitIce", (0, 0, -1), (0, 0, 0.12), 1.24)
    p.end(0.037)
    p = Part("BottleCap")
    p.line("Wine", (0, 0, 0), (0, 0, 1.3), 3.29, 24)
    p.line("LitCitrus", (0, 0, 0.18), (0, 0, 1.05), 3.41, 24)
    for j in range(24):
        a = tau * j / 24
        x, y = 3.38 * cos(a), 3.38 * sin(a)
        p.line("Cherry", (x, y, 0), (x, y, 1.21), 0.16)
    p.panel("Tar", 0, 0, 2.52, 4.82, 3.91, 2.64, 0.15)
    for s in [-1, 1]:
        for j in [-1, 0, 1]:
            p.panel(
                "LitWarm" if j else "LitIce", j * 1.41, s * 1.99, 2.55, 1.25, 0.19, 1.96
            )
        p.panel("LitGlass", s * 2.41, 0, 2.62, 0.18, 2.8, 1.61)
    p.panel("Plum", 0, 0, 3.89, 5.15, 4.3, 0.46, 0.24)
    p.line("LitCherry", (0, 0, 4.12), (0, 0, 4.45), 0.53)
    p.end(0.038)


def washer():
    p = Part("Machine")
    for s in [-1, 1]:
        p.panel("Steel", s * 21, 0, 9.8, 9.21, 5.63, 39, 0.62)
        p.panel("Tin", s * 21, -2.86, 9.8, 8.92, 0.18, 37, 0.04)
        p.panel("Tar", s * 21, -2.98, 8.8, 6.86, 0.26, 19)
        for j in range(14):
            p.panel(
                "LitIce" if j % 5 == 0 else "Steel",
                s * 21,
                -3.21,
                1.12 + j * 1.21,
                6.14,
                0.3,
                0.48,
            )
    p.panel("Tin", 0, 0, 25.42, 49.83, 5.81, 8.92, 0.42)
    p.panel("Plum", 0, -2.9, 25.84, 47.84, 0.83, 6.29)
    p.panel("LitCitrus", 0, -3.41, 28.61, 47.46, 0.24, 0.37)
    for s in [-1, 1]:
        for r, z, ink in [
            (2.72, 3.25, "Steel"),
            (2.26, 3.46, "Cream"),
            (1.56, 3.71, "Tar"),
        ]:
            disk(p, ink, s * 19, z, 25.62, r)
        p.panel("LitCherry", s * 19, -4, 26.57, 0.42, 0.25, 1.68)
    for i in range(7):
        p.panel(
            "LitGold" if i % 2 else "LitIce",
            5 + i * 1.5,
            -3.47,
            25.73,
            0.93,
            0.23,
            1.78,
        )
    p.end(0.048)
    p = Part("Drum")
    for r, d, g, color in [
        (19.1, 0, 1.87, "Steel"),
        (19.47, 1.55, 0.57, "Cream"),
        (18.46, 1.49, 0.8, "Tar"),
        (17.19, 1, 0.39, "LitIce"),
        (16.87, 0.61, 0.26, "LitWarm"),
    ]:
        ring(p, color, r, d, g, 48)
    for i in range(36):
        a = i * tau / 36
        disk(
            p,
            "LitCitrus" if i % 4 else "LitGlass",
            18.34 * cos(a),
            2.09,
            18.34 * sin(a),
            0.43,
        )
    p.end()


def worker():
    p = Part("Worker")
    for z, w, h in [(1.3, 0.44, 0.44), (0.72, 0.24, 0.44), (0.41, 0.37, 0.4)]:
        p.line("Tar", (0, 0, z - h / 2), (0, 0, z + h / 2), w, 8)
    for s in [-1, 1]:
        p.line("Tar", (0.22 * s, 0, 1.24), (0.43 * s, 0, 1.9), 0.053)
        p.line("Tar", (0.43 * s, 0, 1.9), (0.61 * s, 0, 2.09), 0.086)
        p.line("Tar", (0, 0, 0.8), (0.58 * s, 0, 1.27), 0.075)
        p.line("Tar", (0, 0, 0.31), (0.32 * s, 0, 0.02), 0.096)
        p.panel("LitGold", 0.2 * s, -0.405, 1.27, 0.14, 0.055, 0.15)
    p.end()


def main():
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError("Use a dedicated factory Blender process")
    out = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    for obj in list(bpy.context.scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    kit["PALETTE"].update({"LitCoral": "f05e39", "LitCitrus": "ff9823"})
    kit["prepare"]()
    for build in [tape, umbrella, washer, worker]:
        build()
    bpy.ops.export_scene.gltf(
        filepath=str(out / "salvage.glb"), export_apply=True, export_format="GLB"
    )
    for obj, loc in zip(
        kit["parts"],
        [
            (-62, 0, 0),
            (-62, -6, 15),
            (0, 0, 0),
            (0, -18, 0),
            (62, 0, 0),
            (62, -5, 5),
            (-62, -7, 6),
        ],
    ):
        obj.location = loc
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "Salvage.blend"), compress=True)


if __name__ == "__main__":
    main()
