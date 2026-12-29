"""Every swappable part. Owner of this file: the parts bench.

Each part is drawn around its own socket: (0, 0, 0) is where it bolts on, +Y is
forward, Z is up. Wheels are drawn once, as a left wheel (+X is the outside) with
radius 0.4 and width 0.36, and the game stretches and mirrors them to fit.
Names are `<Slot>_<id>`, with the ids of src/game/kartParts.ts. One file a slot.
"""

import works_engines
import works_exhausts
import works_noses
import works_tails
import works_toppers
import works_wheels

SLOTS = (works_noses, works_wheels, works_engines, works_exhausts, works_tails, works_toppers)
PAINTS = {name: rgb for slot in SLOTS for name, rgb in slot.PAINTS.items()}


def build():
    for slot in SLOTS:
        slot.build()
