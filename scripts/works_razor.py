"""The hull of the Razor GT. Owner of this file: the body shop.

Only the sprung body: backbone, side pods, seat, dashboard, suspension arms. The
nose, engine, exhaust, tail, topper and wheels are parts in works_parts.py and
sit on the sockets of src/render/kartSockets.json.
"""

import inkform as f
import works as w
from inkform import SIDES, begin, box, finish, mirror, plan, side, tube
from racers import seat

PAINTS = {"Body.Razor": "b9f51a"}


def build():
    B = "Body.Razor"
    root = begin("Razor")
    plan("Frame", mirror([(0.27, 1.02), (0.33, 0.34), (0.50, 0.22), (0.50, -0.40), (0.34, -0.52), (0.30, -1.04)]), 0.12, 0.21)
    side(B, [(1.02, 0.15, 0.25), (1.02, 0.36, 0.25), (0.42, 0.60, 0.31), (0.22, 0.63, 0.33), (0.22, 0.17, 0.33)], bevel=0.035)
    for s in SIDES:
        box(B, (s * 0.44, -0.05, 0.33), (0.25, 0.66, 0.30), top=(0.72, 0.88), shift=(-s * 0.03, -0.03), bevel=0.035)
    seat()
    finish(root)
    for wheel, x, y, z in (("FrontL", 0.24, 0.609, 0.33), ("FrontR", -0.24, 0.609, 0.33), ("RearL", 0.24, -0.777, 0.36), ("RearR", -0.24, -0.777, 0.36)):
        arm = begin("Arm" + wheel, (x, y, z), root)
        w.motion(arm, "arm", wheel=wheel)
        out = 1 if x > 0 else -1
        tube("Frame", [(x, y, z), (x + out * 0.34, y, z + 0.03)], 0.045, n=8, low=4, ink=0.7)
        finish(arm)
