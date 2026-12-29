# The roads come first

The owner drove, looked, and said it plainly: the maps have to be made again. The assets are good and stay. The layout, the course you actually drive, is not as good as it could be. They are right, and until this is mended it goes before every other piece of work.

## What is wrong, measured

`node .claude/skills/design-kart-track/scripts/shape.mjs` on the ten maps, 29 December 2026:

| Map | Corners | U-turns | Lap that bends | Longest straight | Widest against narrowest |
| --- | --- | --- | --- | --- | --- |
| Midnight Tokyo | 8 | 3 | 44% | 210 m, 7.5 s | 1.6 |
| Neon Rooftop | 6 | 4 | 42% | 387 m, 13.8 s | 1.7 |
| Metro Driftway | 5 | 3 | 36% | 323 m, 11.5 s | 1.9 |
| Yuzu Breakwater | 7 | 1 | 59% | 125 m, 4.4 s | 1.0 |
| Koi Kiln Springs | 6 | 2 | 56% | 281 m, 10.0 s | 1.0 |
| Misprint Mile | 6 | 1 | 47% | 342 m, 12.2 s | 1.0 |
| Syrup Avalanche | 11 | 1 | 74% | 69 m, 2.5 s | 1.0 |
| Spindle Riot | 8 | 2 | 59% | 71 m, 2.5 s | 1.0 |
| Riptide Tilt | 6 | 0 | 49% | 407 m, 14.5 s | 1.0 |
| Maki Switch | 5 | 3 | 44% | 257 m, 9.2 s | 1.0 |

A corner here is a bend one way of 25 degrees or more. The studies in `mario-kart-classics.md` and `mario-kart-modern.md` measured the good ones: 6 to 13 corners depending on how gentle a bend one counts, one U-turn a lap in the newer games, roads that are two to three times as wide in one place as in another.

So the number of corners is the smaller half of it. The bigger half is this: **their courses are chains of places, ours are ribbons.** A hall, a plank, a slope, a fork round a pillar, a ledge, a spiral: each is a different kind of road and asks for a different kind of driving. Ours keep one width, one height and one feeling, run along right angles, and are joined by the same big U-turn.

## What a road has to be now

1. **Six to eight places, each a different kind of road.** Name each in two or three words, and say in one sentence what your hands do there. If two sentences are the same, one place goes.
2. **The road breathes.** At least one hall of 28 to 40 m with something standing in it and no given line. At least one squeeze of 11 to 14 m. Widest against narrowest at least 2.5.
3. **It flows.** Ten to thirteen bends of 25 degrees or more, at most two U-turns, two of three bends turn the other way than the one before. The exit of one is the entry of the next.
4. **No straight over 110 m** (4 s) apart from the glide. The straight over the start line, which the grid needs, may have 140.
5. **It goes up and down for a reason.** 25 m or more between the lowest and the highest road, one long fall you feel in your stomach, two or three jumps, two or more places where the road crosses itself.
6. **Diagonal is good.** Nothing runs along the axes just because the first straight does. The bare outline must be recognisable at the size of a stamp.
7. **Two or three real second ways,** and in the big places several lines that are all good. One of them changes with the lap.
8. **Something to do, see or grab every two seconds**, and never the same thing twice in a row.
9. **It tells its story**, and it uses the big things we have.

## What we have and keep

For Midnight Tokyo: the Night Noodle gate with its curtain, the giant cook, the guests, the ramen bowl with its spoon and chopsticks, the lucky cat, the vending machine that falls over, the noodle market and radio shops, the shutters, the flooded underpass, the lantern rails, cup-noodle barriers, noodle rough. They may all stand somewhere else, turn round, or be driven through differently.

Fixed by the engine: the lap starts at (-93, 0) towards +X, level and at least 20 m wide from 40 m before the line to 60 m after it. 1150 to 1550 m. Within 420 m of the origin.

## How we go about it

1. **Sketches.** Two designers draw two clearly different roads each for Midnight Tokyo. Only the road: outline, places, widths, heights, second ways, three laps in three sentences. No scenery, no polish.
2. **Grey boxes.** Every sketch gets driven, with plain blocks for the big things, before anybody dresses it. A road that is no fun in grey will be no fun in neon.
3. **Choose.** The four roads are shown to the owner side by side. The best one is drawn out, and good ideas of the others move in.
4. **Drive, change, drive.** At least ten rounds. Only then do the assets move to their new places.
5. **Then the next map.** All ten get this, one after the other, in this order: Tokyo, Rooftop, Metro, and after that the seven old rings.

## Pieces the engine gets for it

- **Halls** up to 40 m wide.
- **Open edges** without a rail: past the edge the kart drops, lands on a lower piece of road or is set down a little further back.
- **Shorter glides** from 70 m, so that a glide need not cost 250 m of straight road.
