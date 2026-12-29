"""Every swappable part. Owner of this file: the parts bench.

Each part is drawn around its own socket: (0, 0, 0) is where it bolts on, +Y is
forward, Z is up. Wheels are drawn once, as a left wheel (+X is the outside) with
radius 0.4 and width 0.36, and the game stretches and mirrors them to fit.
Names are `<Slot>_<id>`, with the ids of src/game/kartParts.ts.
"""

import inkform as f
import works as w
from inkform import SIDES, begin, box, finish, lathe, mirror, plan, tube

PAINTS = {}


def placeholder(slot, name, draw):
    root = begin(f"{slot}_{name}")
    draw()
    finish(root)


def build():
    placeholder("Nose", "guard", lambda: plan("Body.Kit", mirror([(0.14, 0.34), (0.90, 0.2), (0.9, 0.0), (0.20, 0.1)]), -0.18, -0.12))
    placeholder("Wheels", "blade", lambda: lathe("Tar", (0, 0, 0), [(-0.18, 0.3), (-0.12, 0.4), (0.12, 0.4), (0.18, 0.3)], n=32, low=14))
    placeholder("Engine", "motor", lambda: box("Block", (0, 0, 0.1), (0.5, 0.4, 0.4)))
    placeholder("Exhaust", "foam", lambda: [lathe("Steel", (s * 0.14, 0, 0), [(0, 0.08), (0.2, 0.1)], (0, -1, 0)) for s in SIDES])
    placeholder("Tail", "blade", lambda: box("Body.Kit", (0, -0.1, 0.15), (1.5, 0.3, 0.05)))

    # An example of a moving piece: a mast that sways.
    root = begin("Topper_flag")
    lathe("Steel", (0, 0, 0), [(0, 0.05), (0.05, 0.04)], "Z")
    finish(root)
    mast = begin("Topper_flagMast", (0, 0, 0.05), root)
    w.motion(mast, "sway", gain=0.35)
    tube("Steel", [(0, 0, 0.05), (0, -0.05, 0.9)], 0.014, ink=0.6)
    box("Stop.Kart", (0, -0.17, 0.8), (0.02, 0.26, 0.17), bevel=0)
    finish(mast)
