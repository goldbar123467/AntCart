"""Every swappable part. Owner of this file: the parts bench.

Each part is drawn around its own socket: (0, 0, 0) is where it bolts on, +Y is
forward, Z is up. Wheels are drawn once, as a left wheel (+X is the outside) with
radius 0.4 and width 0.36, and the game stretches and mirrors them to fit.
Names are `<Slot>_<id>`, with the ids of src/game/kartParts.ts. One file a slot,
and works_dreams.py for the second wave.
"""

import works_dreams
import works_engines
import works_exhausts
import works_noses
import works_tails
import works_toppers
import works_wheels

SLOTS = (works_noses, works_wheels, works_engines, works_exhausts, works_tails, works_toppers, works_dreams)

# One palette for all parts. A racer has room for 48 paints in all, hull, driver,
# prints and flight gear included, and any part may meet any other. So take a
# paint from here or from works.py before you add one.
PAINTS = {
    "Chrome.Blade": "e6ecff",
    "Shell.White": "fffdf6",
    "Lens.Clear": "d5f1ff",
    "Gold.Coin": "ffc22e",
    "Relief.Gold": "ffcf4a",
    "Relief.Deep": "e0861a",
    "Horn.Copper": "ff7f3f",
    "Horn.Wood": "f0b872",
    "Horn.Soy": "9a4420",
    "Cake": "f0a24a",
    "Candy.Red": "ff2a48",
    "Candy.Pink": "ff5583",
    "Candy.Orange": "ff6a1f",
    "Candy.Yellow": "ffd21f",
    "Candy.Green": "19c46b",
    "Candy.Blue": "2f7bff",
    "Lamp.Flame": "ffc02e",
}


def build():
    for slot in SLOTS:
        slot.build()
