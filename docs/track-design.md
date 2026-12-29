# Track design

Each circuit is a small story that takes three laps to tell. The road is drawn so that its shape, heights and set pieces are the story beats. Layout data lives in `docs/layouts/<id>.json`. This file says what each stretch is for and what the scenery has to show.

Distances are lap metres from the start line. Positions are world X, Z in metres, `y` is height. Left and right are the driver's.

## Principles

1. **Story first.** Three laps have a beginning, an escalation and a payoff. A stretch that does nothing for the story or the driving gets cut.
2. **A place, not a road with props.** The road goes through, over, round and under a few giant things. Critics praise the later Mario Kart courses for feeling like a place [1], and Mount Wario for a shape you grasp at once, a ski run down a mountain [2].
3. **Something to do on every straight.** Nintendo's designers said long straights are no fun without a mechanic for them, and added rails and wall riding [3]. Ours get gates, gaps, crests, pads or a train.
4. **Hard, then easy.** A track that tests you everywhere leaves no time to breathe [4], and one made only of tricky parts is tiring and shuts out new players [5]. A knot of corners is followed by a glide, a dive or a straight.
5. **Width sets the difficulty.** A wider corner is easier because it opens the angle and forgives errors [6]. We pinch corners that should bite and open the ones where people should pass.
6. **Corners talk to each other.** In esses the exit of one bend is the entry of the next, so an early mistake follows you through [7]. The first corner before a long straight is the one worth sacrificing [8].
7. **Overtaking means a long run into a slow corner.** [9] Every map has at least one.
8. **Clear road, hidden extras.** Players must always see where the road goes, side routes may be concealed, and the hardest driving belongs on them [5]. Every shortcut is teased before it can be taken.
9. **Drops need a run-out.** Laguna Seca's Corkscrew falls 18 m in 137 m behind a blind crest [10]. We go steeper but always land karts on straight road.

**Numbers that hold for every map.** Lap 1150-1550 m. Paved width 13-28 m, mostly 14-20. Tightest centre-line radius about 13.5 m. Inside of any corner clear by 3 m. Crossings 9 m apart in height. Climbs at most 22%. Branch radius at least 14 m, savings 0-90 m. Two or three branches a map, at least one changing between laps. Target: two to four natural jumps a lap at 28 m/s (Tokyo has one so far).

The web pages below were read as search extracts, because the session's network rules block opening the sites. Open the originals before quoting them.
[1] [AV Club, Rebuilding Old Worlds](https://www.avclub.com/rebuilding-old-worlds-in-mario-kart-8) · [2] [Kotaku on Mount Wario](https://kotaku.com/how-music-makes-mario-kart-8s-best-level-even-better-1626638333) · [3] [Gaming Reinvented on the Mario Kart World developer interview](https://gamingreinvented.com/news/mario-kart-world-interview-reveals-dev-insights) · [4] [WhichCar, racetrack design](https://www.whichcar.com.au/features/the-art-and-science-of-racetrack-design) · [5] [SuperTuxKart, Gameplay Fundamentals](https://supertuxkart.net/Making_Tracks:_Gameplay_Fundamentals) · [6] [Game Developer, A Rational Approach to Racing Game Track Design](https://gamedeveloper.com/design/a-rational-approach-to-racing-game-track-design) · [7] [Toyota, Suzuka guide](https://toyotagazooracing.com/archive/ms/public/en/features/0609_suzuka/suzuka_point.html) · [8] [HP Academy, prioritising corners](https://hpacademy.com/courses/race-driving-fundamentals/prioritising-circuit-corners-prioritising-circuit-corners) · [9] [Autosport, interview with Hermann Tilke](https://www.autosport.com/f1/feature/3027/driven-by-design-interview-with-hermann-tilke) · [10] [Laguna Seca track information](https://weathertechraceway.com/pages/track-information)

## Midnight Tokyo: "Last Order"

*"You jump into a bowl of ramen and launch yourself off the spoon, right over your own start line."* 1421 m, about 47 s.

**Story.** The giant lucky cat at the end of the alley has not eaten since 2090. Night Noodle finally got her order. You carry it.
- Lap 1: a quiet night. Hop the counter, ride round the bowl, fly off the spoon. The cat is asleep, so slip through her cat flap.
- Lap 2: the cook drops his chopsticks. They land across the bowl and make a bridge. The cat smells dinner and starts pawing the air.
- Lap 3: the pot boils over. Fish cakes float on the start straight and in the bowl, and the broth covers the easy cut. The cat sits down on her flap. The vending machine falls over and you can drive through it. She gets her dinner at the line.

**The road.**
| Metres | What happens |
| --- | --- |
| 0-105 | Start straight, 24 m wide, under the shop gate. On lap 3 a fish cake at 44-64 splits it. |
| 105-180 | Queue Chicane, left then right, narrowing to 17 m and climbing on to the counter. The stools on the left can be cut with a boost. |
| 203-238 | Lantern Corner, 95 degrees right, 17 m radius. First real corner, best late-braking pass. |
| 265-333 | The counter, 9 m up. At 308 it ends: a 6 m drop into the bowl, about one second of air. |
| 374-480 | Ramen Bowl, 180 degrees right, banked 16. Hold one long drift. Broth on the inside is a boost cut on laps 1 and 2. |
| 534-718 | Spoon launch at 562, 104 m of glide across the start straight, landing on the tin roofs at 10 m. |
| 756-915 | Lucky Cat, 270 degrees right, tightening from 40 to 28 m while dropping 10 m. Too fast in means wide out. |
| 946-1058 | Flooded Underpass, straight under your own landing strip. |
| 1102-1177 | Shutter Alley, left then right, 17 m radius, 15 m wide. |
| 1226-1304 | Last Order, a wide left U-turn on to the straight. |

**Shortcuts.**
- *Chopsticks* (right, 266-517, laps 2 and 3, saves 74 m). Two sticks laid end to end over the bowl, 8 m wide, with a 15 m leap where they do not quite meet, then a tight right hook. Seen from Lantern Corner on lap 1 as two sticks standing in the cook's jar.
- *Cat Flap* (right, 732-932, laps 1 and 2, saves 77 m). In through her side, over a blind ledge at 42 m, a 5 m fall in the dark, a spiral out under her belly. On lap 3 she sits on it.
- *Coin Return* (left, 1196-1332, lap 3 only, saves 47 m). Up through the slot of the toppled vending machine, one second of air, down the chute with a pad at the end.
- *Verge cuts*: the stools at 104-141 (left), the broth at 396-467 (right, laps 1 and 2).

**Set pieces.**
1. **Ramen bowl.** Porcelain bowl centred (52, 124), inside radius 51 at road level, rim radius 57 at y 11, foot at y -4. Broth surface y 0.8 inside radius 27, with egg halves and noodles 6-9 m across. The road enters over the rim from the north-east at (93, 55) and runs round the inside wall. Lap 1 steams gently, lap 2 broth bubbles, lap 3 the surface rises to y 1.2, foam spills over the inner edge of the road and fish cakes 5 m wide stand where the islands are.
2. **Spoon and chopsticks.** The glider ramp is the bowl of a ceramic spoon, 22 m wide, handle resting on the rim, lip at (14, 54) y 9.6. The chopsticks are 3.5 m square lacquer beams under the Chopsticks deck, from (89, 32) to (57, 122) at y 9-10. Lap 1 they stand upright in a jar at (112, 60), 60 m tall, visible over the lanterns. During lap 2 they lie in place.
3. **Lucky cat.** Sitting cat centred (49, -138), body 42 m across, 46 m to the ear tips, facing the start line. The road goes once round her, y 10 down to 0, and the flap branch goes through her: door 10 x 7 m in her west side at (28, -151) y 10, exit at the south at (42, -120) y 0. Lap 1 eyes shut and breathing. Lap 2 one eye open and the raised paw swings over the road at (54, -178), always at least 8 m above it. Lap 3 awake, both eyes lit, door covered by her flank, bowl in her paws after the finish.
4. **Vending machine.** 26 x 14 x 10 m, stands upright at (-196, -28) on laps 1 and 2 with lit cans facing the alley. On lap 3 it lies on its back and the Coin Return road (x -216, z -47 to -8, up to y 5) runs through it from the coin slot to the flap.
5. **Night Noodle gate.** Existing gate over the start straight at about (-40, 0), plus the counter: a 9 m high wooden bar carrying the road from (112, -20) to (95, 48), with stools and seated customers on the outside.

## Neon Rooftop: "The Crow Job"

*"You chase a crow up a water tower, jump out of her nest, then do a U-turn in somebody's pool."* 1420 m, about 48 s.

**Story.** A crow has stolen the pirate station's aerial, so the announcer keeps cutting out.
- Lap 1: static. You leap between buildings, climb the crow's water tower and jump off the top while she watches.
- Lap 2: she fights back by throwing the neighbours' laundry off the roof. The washing line comes down and makes a new road across the satellite dish. The tower starts to lean.
- Lap 3: the nest tips over, twigs fall on to the ramp and open a rough inside cut. You grab the aerial in mid-air and the radio comes back perfectly clear.

**The road.**
| Metres | What happens |
| --- | --- |
| 0-112 | Start roof, then the Billboard Leap: 18 m of missing road at 94, through the hole in a torn poster. |
| 183-390 | Dish Bowl, a wide left sweeper round the inside of a satellite dish, banked 18. Inner rim is a boost cut. |
| 436-454 | Second leap, over the alley to the water tower. |
| 464-665 | Crow's Nest, one full turn left round the tower, 36 m radius tightening to 29, climbing 12 m over its own entrance. |
| 671-847 | Launch from the nest at y 20, 96 m glide, landing on a tall roof at y 14. |
| 880-1000 | Fire Escape: left hairpin, short run with a 4 m drop, right hairpin, another 4 m drop. 15-17 m wide, the slowest and most fought over part of the lap. |
| 1110-1238 | Rooftop pool with a full left U-turn under water. |
| 1298 | Air duct in the home straight, a 3 m hop. |

**Shortcuts.**
- *Washing Line* (left, 222-390, laps 2 and 3, saves 45 m). A sagging line of planks and sheets across the dish with a kick in the middle. On lap 1 it hangs high between two poles over the dish.
- *Fire Escape Leap* (right, 851-1097, every lap, saves 87 m). Instead of taking the stairs, go right round the outside and jump 24 m down to the lower roof. 8 m wide, blind lip, tight landing corner.
- *Verge cuts*: dish rim at 253-342 (left), fallen twigs at 512-597 (left, lap 3).

**Set pieces.**
1. **Water tower and crow's nest.** Tank 34 m across centred (6, -92), from y -6 to y 22, on legs. The ramp goes once round it, 3 to 15 m up. The nest is a 48 m ring of twigs, forks and hangers on top at y 24, open towards the west so karts can fly out of it at (-27, -123) y 20.5. Lap 1 upright with the aerial sticking out. Lap 2 leaning 4 degrees, wobbling. Lap 3 leaning 9 degrees to the south, twigs along the inside of the ramp.
2. **The crow.** 20 m tall, sits on the nest at (6, -92) y 26 on lap 1, circles over the dish carrying a shirt on lap 2, flaps beside the glide at (-75, -145) y 28 on lap 3 with the aerial in her beak until you pass.
3. **Satellite dish.** Tilted bowl of 60 m, centre (104, -82) y -4, rim just inside the road from (128, -40) round to (90, -120). The road uses its lip. The washing line runs over it, (124, -48) to (104, -118), y 1 to 5, poles 14 m high at both ends.
4. **Billboard.** 30 x 16 m poster on the edge of the start roof at (10, 0), torn hole 24 m wide exactly over the gap. Face of the crow on a "missing" poster.
5. **Roof pool.** Glass-sided pool, x -350 to -275, z -70 to 12, water at y 0, 10 m deep. City lights visible through the sides. Lilo and rubber duck drift, on lap 3 the crow's laundry floats in it.

## Metro Driftway: "Lunch for the Last Bell"

*"Three lines that cross over and under each other, and a train coming the wrong way through one of them."* 1413 m, about 48 s.

**Story.** The night driver has left without his lunchbox. You try to hand it over while his train keeps coming.
- Lap 1: quarter to midnight. Through the ticket gates, up the escalators, round the station clock. In the tunnel you meet the train head-on and miss him.
- Lap 2: ten to twelve. One gate is blocked by a wet floor sign. Lost Property has its shutters up, so you can cut through the shelves.
- Lap 3: midnight. The hour hand falls off the clock and makes a bridge. The last train is early and has changed to the right-hand track, so you must go left. Lunch is served at 120 miles an hour.

**The road.** The plan is an interchange knot: three straights, three loops, three crossings.
| Metres | What happens |
| --- | --- |
| 0-104 | Ticket hall, 28 m wide. Two gate blocks at 44-62 split the road into three lanes. |
| 142-327 | The Escalators, a right-hand loop with three corners (19 to 22 m radius) climbing to 9 m. |
| 390-420 | Interchange bridge at y 11, straight over the start line. |
| 427-591 | Launch, 86 m glide, landing at y 13 on the deck above the train tunnel. |
| 594-792 | Midnight Clock, 240 degrees right round the clock hall, 36 m radius, dropping 9 m. |
| 831-852 | Platform edge: a 3 m drop straight on to the tracks. |
| 836-954 | Last Bell Tunnel. S-bend with half-pipe walls to climb when the train comes. |
| 969-1109 | Flooded Line, under the start straight at y -10. |
| 1116-1261 | Lost Property, right-hand loop with a tight middle corner. |
| 1293 | Shelf jump on to the home straight, 3.6 m drop. |

**Shortcuts.**
- *Down Escalator* (right, 142-361, every lap, saves 79 m). The wrong escalator: 8 m wide, two blind right-handers, coming out nose-first beside faster traffic on the bridge approach.
- *Hour Hand* (right, 594-814, lap 3, saves 80 m). Through the clockwork and along the fallen hand. On laps 1 and 2 the hand points straight up and ticks once per second.
- *Verge cuts*: the clock's lower gallery at 668-740 (right), Lost Property shelves at 1126-1204 (right, laps 2 and 3).

**Set pieces.**
1. **Midnight clock.** Four-faced station clock on a column at (-63, -222), column 9 m across from y 0 to 38, faces 26 m across centred at y 30. The road goes round it, y 13 down to 4. Gears 10-16 m across turn in the hollow inside the loop. Lap 1 shows 23:45, lap 2 23:50, lap 3 midnight, bell swinging, hour hand (4 m wide, gold) lying under the Hour Hand deck from (-88, -205) to (-41, -205).
2. **Ticket gates.** Two gate blocks 18 x 2.4 x 3 m at (-40, -4.8) and (-40, 4.8), overhead beam at y 9 across 34 m. Flaps snap open as karts pass. Lap 2 the middle lane flaps jam half open, lap 3 all lights red and flashing.
3. **Escalators.** Two moving stairways filling the inside of the first loop, (62, 8) up to (100, 76), y 0 to 9, 14 m wide in all. The branch runs on the lower one. Steps move against the kart.
4. **Last Bell tunnel and train.** Arch 24 m wide, 10 m high, from (-55, -160) to (-131, -70). The train's light shows at the far end from the platform edge. The landing deck crosses over its first 40 m.
5. **Lost Property.** Shelves 12 m high with umbrellas, one shoe and a trombone, inside the last loop round (-240, 35). Roller shutters along the inside of the road at (-240, 62) are down on lap 1, up on laps 2 and 3.

## Planned, not drawn yet

These seven wait for `docs/mario-kart-study.md`. Only the stories and the shapes are decided.

| Map | Story | Shape of the road |
| --- | --- | --- |
| Yuzu Breakwater | "Do Not Shake". Someone shakes the giant soda can being loaded. Lap 2 the crane drops a container that becomes a ramp, lap 3 the can bursts. | Dive off the quay, long breakwater, hairpin round a giant bottle, leap over the lift bridge, drive through the can. |
| Koi Kiln Springs | "Don't Wake the Carp". A kettle in the valley warms up, simmers, then boils over, and the carp wakes. | A spiral that winds in and up round the kettle, then a glide out over your own coils. |
| Misprint Mile | "Stop the Press". Tomorrow's paper already says you finished eighth. Three laps to change the headline. | Ink strips, up and down over press rollers, across typewriter keys, a carriage-return hairpin, sharp paper folds. |
| Syrup Avalanche | "The Cherry on Top". The cherry on a shaved-ice mountain wobbles, rolls, then brings it all down. | Sawtooth climb, corkscrew drop, wide chute with jumps, splash into the syrup lake. |
| Spindle Riot | "The Dragon's Loose". Threads holding a dragon kite snap one by one. | Thread wound round three giant spindles, left and right, crossing over itself. |
| Riptide Tilt | "Multiball". You are the ball. Lap 2 adds more balls, lap 3 the table tilts. | Plunger lane, high orbit, bumper field, drain. |
| Maki Switch | "You're on the Menu". The chef mistakes you for a topping, chops the belt, then rolls you up. | Three belts stacked above each other, then a tightening roll through a seaweed tunnel. |
