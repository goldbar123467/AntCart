# The kart workshop

How karts are built, dressed and tuned. First the Razor GT, all the way. The other four follow once the owner likes it.

## What the owner asked for

> The karts look pretty weak right now. They don't look like they're customizable. They don't look interesting. [...] Really just make these look good. High res, very clean cel shade.

> There's a bunch of wheels in the game and you can put them on any kart you want. Separate spoilers, so one spoiler can go on a bunch of different karts. The body can be different, the front spoiler can be different. You can add different modular pieces and make everything really neat. But also it's kind of like an RPG. When you're customizing your kart you can see the different traits, speed, handling, acceleration, all that will change based on what you have.

The whole RPG plan, with traits, slots and rarities, is in `kart-parts.md`. This page is about how the things are made.

So: every part fits every kart, every part looks like something you want to own, and every part changes how the kart drives. Finish, number, decal and underglow are looks only. Nothing is ever sold for real money, and nothing ever steers for the player.

## The story of the Razor GT

Somebody left a travel shaving kit in a capsule hotel in Kabukicho. The ants had it apart before check-out time. The knurled metal handle of the safety razor became the backbone, from nose to tail. The soap dish became the tub the driver sits in. The hair clipper gave its copper motor, the foam cans gave their nozzles, and the blade, both edges taped for safety, stands on the tail as a wing. A kart for people who like it close.

## How it fits together

| What | Where |
| --- | --- |
| Clean forms: closed shells, bevels, normals, contours | `scripts/inkform.py` |
| Hull of the Razor GT | `scripts/works_razor.py` → `razor.glb` |
| Every swappable part | `scripts/works_parts.py` (and files it imports) → `parts.glb` |
| Drivers and the older karts | `scripts/racers.py` → `foundry.glb` |
| Build one of them, about three seconds | `scripts/build-karts.sh razor` / `parts` / `foundry` |
| Where parts bolt on, wheel sizes, colours | `src/render/kartSockets.json` (Blender axes: +X, +Y forward, Z up) |
| What parts exist, what a kart wears, the save | `src/game/kartParts.ts` |
| Putting a racer together, joints, animation | `src/render/karts.ts`, `src/render/kartMotion.ts` |
| One draw call out of all pieces | `src/render/racerBatch.ts` |
| Cel shader, contours, finishes, decals | `src/render/toon.ts` |
| Customizing | `src/ui/screens/garage.ts` |
| Photo studio | `scripts/kart-shots.mjs`, `kart-lab.html` |
| What the racers cost on the grid | `scripts/kart-cost.mjs` |

A part is a Blender object `<Slot>_<id>`, drawn around its own socket. Every object is built twice by the same calls, in full and with `detail = 0`, which adds `Lite` to the names. Lite models are used by rivals further away and for every shadow. Moving pieces are child objects with `works.motion(...)`. A racer has 32 joints and 56 paints at most.

Wheels are drawn once, as the wheel on +X, with radius 0.4 and width 0.36. The game stretches and mirrors them.

## Paint names

`Body`, `Rim`, `Trim` follow the player's paint and the rival's team colour. On parts write `Body.Kit`, `Rim.Kit`, `Trim.Kit`: they take after the chassis. Everything else (`Steel`, `Frame`, `Tar`, `Horn`, `Paper`, ...) stays as it is. Dark paints stay well above black, because the ink line has to be the darkest thing on a racer. Names in `unlit` and `polished` in `toon.ts` decide how a paint takes the light.

## Budget

The grid had 645,000 triangles, 219,000 of them racers. Racers may now cost 110,000 on the grid: the player's kart with driver up to 50,000, a Lite racer up to 4,200 with its parts, one draw call each and one for the sun.

| In full, with ink | Triangles |
| --- | --- |
| Hull | 14,000 |
| Driver | 9,000 |
| One wheel | 2,800 |
| Nose, tail, exhaust | 2,500 each |
| Engine | 4,000 |
| Topper | 1,500 |

Lite: hull 700, driver 1,000, wheel 200, other parts 150 to 250.

## Rules of the look

1. Seen from behind and above at seven metres first. Big shape, medium shape, small shape, in that order. Small things sit together in groups and leave calm areas between them.
2. A person must be able to say what the thing used to be.
3. Round things are round: no corners in a silhouette at 2x density, close up.
4. Worn edges and scratches are clean shapes, never noise.
5. No dark mush: next to dark paint goes a light one.
6. No z-fighting, no floating, nothing poking through a tyre when it turns.

## Light, prints and spray

- **Highlights tell materials apart.** Gloss has a window with a bar (`Body` and other enamels), metal two hard bands (`Steel`, `Chrome`, `Gold`, `Copper`, `Brass`, `Block`), rubber a broad soft sheen (`Tar`, `Lug`), the warm accent a round dot (`Horn`, `Coil`, `Candy`, `Stop.Kart`, `Tip`), glass streaks (`Lens`, `Glass`, `Visor`). `styleOf` in `toon.ts` decides.
- **Prints.** `f.decal("Number" | "Side" | "Small", corners, on="Body.Razor")` lays a patch on a panel. The sheet comes from `scripts/kart-prints.py`, the list of decals from `src/render/kartPrint.ts`.
- **Spray.** `works.py` unwraps every `Body.*` face, with a fixed region per slot, so any set of parts shares one picture. `sprayRacer(group, texture)` shows it, below the light. Paint three pixels over each edge. There is no room to spray in yet.
- `drivers` in `foundry.glb` and `karts.ts` belong together: ship both.
