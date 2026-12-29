# The numbers, and why

`scripts/rules.mjs` checks all of these. Kart figures are for the typical kart at 28 m/s unless noted, fitted to `src/game/arcadeKart.ts`. If handling changes there, please revisit this page, `rules.mjs` and `driver.mjs`.

## What a kart can do

| | |
| --- | --- |
| Top speed, boosting | 28 m/s, 42 m/s. The heaviest reaches 31. |
| Tightest turn at top speed | 20 m radius with grip, about 17 in a drift, 13 at 20 m/s. The heaviest needs 26. |
| Full lock without drifting | costs about 12% of the speed |
| A drift boost | needs 0.6 to 1.1 s of sliding, so 17 to 31 m of corner |
| Braking, accelerating | 22 and 13.5 m/s². Speed comes back fast, so a corner punishes through a bad line or a wall more than through lost speed. |
| Size | about 2 m wide, eight of them. The outer 2.6 m of the paint slow you down a little. |

## The lap

| Rule | Why |
| --- | --- |
| 1150-1550 m, longer only when the owner asks for it | Three laps have to fit into the time on the clock, also for a beginner. Rookie has no limit. On Pro and Elite it is 215 s up to 1550 m and grows with the lap beyond, see `raceLimitFor`. Midnight Tokyo is the long one, 65 to 75 s a lap. |
| First point (-93, 0), heading +X. Straight from 40 m before to 60 m after the line, 10 m half-width, height 0 | The grid stands there. |
| Within 420 m of the origin | So that the world around it fits. |
| Paved width 13-28 m, half-width 5-16 on each side, most of the lap 14-20 | 13 m still lets two karts pass, 28 m needs something in the middle of it. |
| Radius larger than road plus rough on the inside, by 3 m | Otherwise the lanes fold over each other. |
| Two parts of the road: 8 m of ground between them, or 9 m of height | Room for barriers, a deck and a kart in the air. |
| Climbs up to 22%. Steeper only downhill and for at most 34 m | Longer steep falls feel like losing control, not like a jump. |

## Pieces

| Piece | Rule | Why |
| --- | --- | --- |
| Branch mouths | On that side at least 12 m half-width for 25 m either way. Level for 15 m either way. No verge or island within 30 m. | The branch leaves on lane 7.6 with a deck 8.3 m wide. |
| | Bank 0 until the decks have parted | The branch deck is flat. |
| Branch | radius at least 14, saves 0-90 m, climbs up to 22%, 3 m clear of the road once it has left | |
| | No overlap with the glide, the water, a gap or another branch, and none across the start line | The game knows a branch by lap distance alone. |
| Glide | ramp 24-30 m, air 80-150 m, deck 50-75 m, nearly straight, 10 m half-width, bank 0 from 40 m before | |
| | right half at least 12 m along the deck | A raised landing deck covers lanes 2.5 to 10.5. |
| Water | 110-200 m, dips 10 m, road at `level` at both ends, bank 0 for 30 m either side, 9 m half-width, 40 m away from the glide | Bends are welcome under water. |
| Gap | 14-32 m, straight, unbanked. On a branch 10-34 m | |
| Island | 14-45 m long, half 1.2-3.5, 6 m free on both sides | Two karts must fit past. |
| Verge | 4-14 m deep, 20-90 m long | |
| Train tunnel | 115-195 m, 10 m half-width | You have to be able to dodge. |
| Captions | 3-5 a lap, about 40 letters, 90 m apart | Read at speed with a rival alongside. |

The brief for the first maps gave these limits. Banking at mouths came later, from a mistake.

## Heights between the keys

`height` runs smoothly through its keys and never overshoots. Two equal keys make level road. Glide and water bring their own heights:

- glide: a line from `from` to `to`, plus 0.3 x length x u(1-u), so about 8 m of arch over 104 m
- after the glide the road returns to your keys between 14 m past the landing and `merge`
- water: down 10 m, then a steep ramp over the last 19 m that pops you out

`road` and `bank` ease from key to key. Repeat a value to hold it.
