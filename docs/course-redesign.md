# The roads come first

The owner drove, looked, and said it plainly: the maps have to be made again. The assets are good and stay. The layout, the course you actually drive, is not as good as it could be. They are right, and until this is mended it goes before every other piece of work.

## What is wrong, measured

`node .claude/skills/design-kart-track/scripts/shape.mjs` on the ten maps, 29 December 2026:

| Map | Corners | Need a drift or the brake | U-turns | Lap that bends | Longest straight | Widest against narrowest |
| --- | --- | --- | --- | --- | --- | --- |
| Midnight Tokyo | 8 | 3 | 3 | 44% | 210 m, 7.5 s | 1.6 |
| Neon Rooftop | 6 | 3 | 4 | 42% | 387 m, 13.8 s | 1.7 |
| Metro Driftway | 5 | 0 | 3 | 36% | 323 m, 11.5 s | 1.9 |
| Yuzu Breakwater | 7 | 0 | 1 | 59% | 125 m, 4.4 s | 1.0 |
| Koi Kiln Springs | 6 | 0 | 2 | 56% | 281 m, 10.0 s | 1.0 |
| Misprint Mile | 6 | 0 | 1 | 47% | 342 m, 12.2 s | 1.0 |
| Syrup Avalanche | 11 | 0 | 1 | 74% | 69 m, 2.5 s | 1.0 |
| Spindle Riot | 8 | 0 | 2 | 59% | 71 m, 2.5 s | 1.0 |
| Riptide Tilt | 6 | 0 | 0 | 49% | 407 m, 14.5 s | 1.0 |
| Maki Switch | 5 | 0 | 3 | 44% | 257 m, 9.2 s | 1.0 |

A corner here is a bend one way of 25 degrees or more. The studies in `mario-kart-classics.md` and `mario-kart-modern.md` measured the good ones: 6 to 13 corners depending on how gentle a bend one counts, one U-turn a lap in the newer games, roads that are two to three times as wide in one place as in another.

**Eight of the ten maps have not one corner that needs a drift.** You can slide wherever you like, and nowhere do you have to.

(An earlier version of this page said five for Tokyo. The model driver hugged the inside of every bend and made corners look about twice as tight as they are. The designer found it, and a right angle worked out by hand confirms the new one: 33 m by hand on an 11 m street, 30 m by the driver, 15 m by the old one. On wide roads it is still on the strict side.)

So the number of corners is the smaller half of it. The bigger half is this: **their courses are chains of places, ours are ribbons.** A hall, a plank, a slope, a fork round a pillar, a ledge, a spiral: each is a different kind of road and asks for a different kind of driving. Ours keep one width, one height and one feeling, run along right angles, and are joined by the same big U-turn.

## Midnight Tokyo: a tight street race

This is the owner's picture of it, and it decides everything on this map, also where it goes against the general rules further down:

> "When I think of the streets of Tokyo, I think of tight corners, drifting, big buildings, flashing lights, ramen, karaoke bars, cats with the little arms that go up and down. What I don't think about is driving around a map that I'm going to be able to maneuver easily, drift wherever I want. It should be tight. It should feel like a Tokyo street race. The in water part, the jumping parts can all be integrated within a nice texturalized tight city environment too."

**Why it is not tight today.** The design tool finds the best line round the lap and says which corners cannot be taken flat out with grip. On today's Tokyo that is three corners in 48 seconds, with 15 to 24 m of road and seconds of nothing in between. And the corner a city is made of, the right angle, asks for nothing at all at that width. The kart turns inside about 20 m at full speed, 17 in a drift, 13 at 20 m/s. This is the widest single arc round a building corner of 6 m radius, an estimate to design with, `design.mjs` has the last word:

| Street | 90 degrees | 120 | 150 | 180 |
| --- | --- | --- | --- | --- |
| 24 m, like our start and halls | 80 m | 50 m | 36 m | 29 m |
| 18 m, like most of today's lap | 60 m | 38 m | 28 m | 23 m |
| 13 m | 43 m | 28 m | 21 m | 18 m |
| 11 m | 36 m | 24 m | 19 m | 16 m |
| 9 m | 29 m | 20 m | 16 m | 14 m |

Everything above 20 m is flat out without a slide. **A narrow street alone does not cure it:** one right angle is easy even at 9 m. Tight means one of these:
- the corner turns 120 degrees or more,
- the next corner comes at once and the other way, so the wide line out of the first is the wrong line into the second,
- something stands where the wide line would go: a parked ramen cart, a stack of crates, a sign, a post on the outside of the entry,
- you arrive too fast, off a jump, downhill or out of a boost.

**The streets.** (These replace rules 2, 3 and 4 below for this map.)
- Streets 10 to 12 m, back alleys 8 to 9 m. The grid needs its 20 m, but it squeezes into the first street before 110 m.
- One single open place in the whole lap, the big crossing, at most 22 m, with all lights flashing. It is there so that the alleys feel narrow again afterwards.
- 16 to 22 corners of 25 degrees or more. At least twelve of them ask for a drift or the brake according to `design.mjs` (today three), many of them short, one after the other. At most three hairpins.
- No straight over 80 m (3 s) apart from the start and the leap. Shorter is better.
- Buildings stand right at the kerb on both sides, four to ten floors, corner houses included. You do not see round a corner, you see what shines out of it. Sky is a strip.
- Every corner can be told apart by its light: the pink karaoke corner, the green pharmacy corner, the red lantern corner, the corner with the cat.
- Fair all the same: a clear arrow or a light leads into every corner, a wall costs about two seconds and never stops you dead, two karts can pass each other everywhere, eight can live on it.

**What shines.** Karaoke bars with singing ants in the windows, ramen counters open to the street, vending machines, pachinko, capsule hotels, stacks of vertical signs that blink in time with the song, and lucky cats with the little arm going up and down: small ones in shop windows, on counters and roofs all along the lap, and the giant one as the goal.

**Water and leaps belong to the city.** No open pool and no open sky. A flooded shopping arcade or underground passage with shops still lit under water, bends included. A leap from roof to roof through a gap between two towers, or off a multi-storey car park down into a street canyon between the signs, short, with the landing in a street.

**The road is chosen: Downhill, with the giant cat.** On 29 December 2026 the owner picked it out of four sketches: "make 2, I like it with the cat, but honestly save the other layouts for the future." You start on the top deck of a car park, eye to eye with her: she stands straight ahead, about 48 m tall, her paws 40 m below. The first jump goes off the end of the roof straight towards her face, the hill winds down beside her, the balcony leap flies past her belly under her raised arm, the street goes round behind her back and comes out between her paws on to the big crossing. Then the flooded arcade, the karaoke street and the climb back up inside the car park. The cook counts you in from the side of the grid now. The trick shortcut is a proud "EXPRESS LIFT" that is broken, so you wind up the stairs round the empty shaft. The other three are kept in `docs/sketches`.

**Approved.** The owner saw this road and the cat on 29 December 2026 and said: "full approval, I love it, make it." The approved drawing is `docs/sketches/tokyo/approved.json`: 1926 m, 29 corners of which 25 need a drift or the brake, a jump at her face, the balcony leap of 72 m, a hop in the car park, 174 m under water, the cat's mouth, the karaoke bar and the broken express lift. Corners may still move while it is being driven. Its places, its order and its jokes stay.

**A lap takes 65 to 75 seconds.** The owner: "Make the underwater and the jump a little bigger so it finishes in around a minute and 5 to a minute and 15 seconds." The sketch takes the model driver 49 s, who never touches a wall. So the model has to need about 62 to 66 s, and a normal player then lands in between. That makes a race of three laps about three and a half minutes long. The leap and the flooded arcade grow first, the rest comes from new streets, never from straights.

**One shortcut is a trick.** The owner: "You should also add one shortcut that's slower than the actual one, that throws off drivers that would assume every shortcut is shorter." It looks like the best of them all, and it costs two to three seconds. Whoever knows the map knows better, and now and then a rival falls for it. It is fair: once you have been in, you can tell why it was slow and laugh about it, and there is something small to find inside.

**One shortcut goes through the cat.** The owner: "One of the shortcuts [...] if you time it right, you can go in a cat's mouth that's opening and closing, and then spiral down around the cat's body, and it's a shortcut. And if you miss that, then it's a penalty where you hit a slower patch of out of bounds, grassy or dirt area, and then have to slowly make it back to the path and work your way back onto the thing. So it's got a little bit of skill."
- She snores, that is why the mouth opens and closes. The rhythm is steady, you hear it and you see it from the grid, so it can be learned and never feels like luck. It changes with the lap: a slow snore on lap 1, a yawn on lap 2, hungry and quicker on lap 3.
- In time: through her teeth, a short warm surprise inside her head, out through a cat flap in her neck, and down on her tail, which winds round her body like a slide with a raised edge. Out lower on the hill with a clear gain, about three to four seconds. You see the city going round, and those below see who made it.
- Too early or too late: her lips are shut, you bounce off (*boing*) and land in her garden, soft grass and dirt that hold you back. You steer out of it yourself, back on to the road. Together about three seconds lost. Nobody is stuck and nobody is put back by magic.
- Rivals try it too, and miss it too.

**More than one cat.** "Can we have more than one cat?" Yes, a family. The giant mother in the middle. Five to eight kittens the size of houses, each with a colour, a character and something to do on the road: one sleeps across a street so you drive under her belly, one bats at karts from a corner, one sits on a water tank and turns her head after you. And small waving ones by the dozen, in windows, on counters and roofs.

**At least two big jumps.** The balcony leap, longer than in the sketch, and at least one more somewhere else in the lap, with a feeling of its own ("we also need at least one more jump").

**The story, lap by lap.**
1. The lift is broken, so the soup goes down by kart, while the hill still sleeps.
2. Shutters go up, music comes out, and you can race straight through the karaoke bar.
3. The pot on the roof has boiled over, and the soup chases you all the way down. The cat gets her dinner.

## What a road has to be on the other maps

Each map gets a character of its own first, as Tokyo has now. Where that says nothing else, these hold.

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

1. **Sketches.** Two designers draw two clearly different street races each for Midnight Tokyo. Only the road: outline, corners, widths, heights, second ways, three laps in three sentences. No scenery, no polish.
2. **Grey streets.** Every sketch gets driven between plain grey houses that stand right at the kerb, before anybody dresses it. A street that is no fun in grey will be no fun in neon.
3. **Choose.** The four roads are shown to the owner side by side. The best one is drawn out, and good ideas of the others move in.
4. **Drive, change, drive.** At least ten rounds. Only then do the assets move to their new places.
5. **Then the next map.** All ten get this, one after the other, in this order: Tokyo, Rooftop, Metro, and after that the seven old rings.

## Pieces the engine gets for it

- **Narrow streets.** 8 to 12 m wide all the way, with rivals who can race there and a wall you glance off.
- **Alley mouths.** Today a second way needs 12 m of road on its side for 50 m, which kills every narrow street. It has to open out of a street of 12 to 14 m, like a real side alley.
- **Short leaps and short water**, both between walls, both with bends.
- **Street walls.** Houses, signs and corner buildings that line up along any road by themselves, right at the kerb, so that a new layout is a city within a minute.
- Later, for other maps: halls up to 40 m, edges without a rail.

## Before the owner tests it

The owner waits politely until Tokyo is all done, and then plays it on Vercel. So nobody says "done" before every line here is true, from the driver's seat, in the version that Vercel built.

- [x] Tokyo opens in its new dress by itself, without anything in the address. No piece of the old map stands in the wrong place.
- [ ] The giant cat sits at the end of the grid, snores, wakes on lap 2, is hungry on lap 3 and eats after the finish.
- [ ] Her mouth opens and closes. In time you go in and slide down her tail, out of time you land in the garden and get out by yourself. A newcomer understands the fork on the first try.
- [x] The cook counts you in from the side and throws the bowl.
- [ ] Kittens the size of houses, and waving cats that nobody can miss.
- [ ] The jump off the roof, the leap under her arm and the hop in the car park work with eight karts, slow and fast.
- [ ] The express lift is a trick you can laugh about.
- [ ] The soup chases you on lap 3.
- [ ] The roof deck, the leap, the big crossing, the flooded arcade and the car park look as good as karaoke street.
- [x] A lap takes 65 to 75 seconds (67.5 to 70.8 s in three full races). Three laps fit into the time, for a beginner too.
- [ ] Nobody gets stuck: twenty full races with eight karts, in all classes, on all branches.
- [ ] Nothing steers for the player, `steering-qa.mjs`.
- [ ] Tests describe the new road and pass, apart from the old ones about the maps whose turn has not come.
- [ ] The grid stays near 100 draw calls and 450k triangles. Pictures on a wide screen and on a phone, upright and sideways, have been looked at.
- [ ] The other nine maps still open and drive.
- [ ] The kart work of the other chat is in, and both fit together.

`main` is what ant-cart.vercel.app shows. Merging into it is the owner's decision, never ours.
