# Moves from the older kart courses, and how to build them here

Contents: how to use this page, words and numbers, [the start](#the-start), [corners and width](#corners-and-width), [shortcuts](#shortcuts), [choices](#choices), [air](#air), [trouble and moving floors](#trouble-and-moving-floors), [landmarks and laps](#landmarks-and-laps), [the picture](#the-picture), [what is dull](#what-is-dull), [what must not be copied](#what-must-not-be-copied), [what the engine lacks](#what-the-engine-lacks), [measure it yourself](#measure-it-yourself).

Welcome. This page comes from looking at all 88 race courses of Super Mario Kart, Mario Kart 64, Super Circuit, Double Dash and Mario Kart DS, map and pictures, one after the other. They were built with very little: flat ground, few objects, small screens. So every idea in them is bare and easy to learn from. The newer half is in `modern.md` beside this file. One row per course, with links to every source page, is in `docs/mario-kart-classics.md`, which also says what the findings mean for Midnight Tokyo.

## How to use it

1. Name the moment you want to improve, in one sentence.
2. Pick one move. Read *why it works* before *how*, because the reason is what you carry over.
3. Ask what in our own place could do that job. Our racers are ants, so a tray, a drain or a sushi belt is big enough.
4. Put it into the layout (`docs/layouts/<id>.json`, or the track file that writes it) and check it with the tools of the skill `design-kart-track`. All fields are explained in `src/render/courses/types.ts`.
5. Drive it on all three laps.

We take methods, never things: no traced layout, no names, characters, signs, music or pictures.

## Words and numbers

**W** is one road width. It lets you compare a small track with a big one. Our roads are about 19 m wide, and at the usual top speed of 28 m/s a kart covers 1.5 W a second. A *boost cut* is rough ground that only pays with a boost (`verges`). A *pad* is a boost panel. *Boxes* are item boxes.

Measured on 22 courses whose maps are true plans, with everything tighter than 8 W and over 20 degrees counted as a corner:

| | Middle half of the courses | Good target here |
| --- | --- | --- |
| Lap length | 59-99 W, median 74 | 60-80 W, 1150-1500 m |
| Corner share of the lap | 48-65 %, median 60 | 50 % or more |
| Corners | 9-13, median 11 | 9 or more, most of them small |
| U-turns over 140 degrees | 1-4, median 3 | 1-3. The newest games use one |
| Tightest radius of a normal corner | 1.1-1.5 W | 20-30 m |
| Neighbouring corners that turn opposite ways | 64 % | about two in three |
| Longest run without a corner | 5-11 W, median 8 | under 10 W, or give it a job |
| Widest road against narrowest | 1.8-3.1, up to 5 | 2 or more, 13 to 28 m |

A U-turn of theirs lasts 4 to 6 W, about three to four seconds. Longer ones need beats inside. The newest games count differently: 6 to 8 corners over 30 degrees and a single U-turn, see `modern.md`. Both ages agree on the rest: many small bends between a few big ones, and a road that breathes.

## The start

### One landmark at the end of the first straight
- **Seen in:** Peach Circuit, Boo Lake, Broken Pier, Yoshi Desert, Daisy Cruiser, Bowser's Castle (Double Dash).
- **Why it works:** before anything moves, the player already knows where this is and where they are going.
- **Numbers:** the road ends in the middle of the picture. One shape stands on or beside that point, 12 to 47 % of the picture wide, in front of a plain backdrop. Little else competes.
- **Here:** put a stage piece on the axis of the start straight, inside or behind the first bend. The grid camera is at about x -117 and the line at x -93. At 185 m something 60 m tall and 40 m wide fills 27 % of the height and 10 % of the width. Keep the distance fog off it. In Tokyo the fog is solid at 214 m.
- **Trap:** two arches behind each other, or bright signs on both sides, and nobody sees the goal.

### The first ten seconds have a clock
- **Seen in:** a penguin slides across at 2.9 s (Sherbet Land, 64), a steamer fills a third of the view at 3.6 s (D.K.'s Jungle Parkway), an item is in hand at 5.6 s (Baby Park), the pack tips over the first crest at 6.5 s (Wario Colosseum), a maze opens at 6.8 s (Yoshi Valley).
- **Rule of thumb:** a goal at 0 s, something alive by 4 s, an item by 6 s, a choice by 8 s. The first bend comes 2 to 6 W after the line.
- **Here:** a standing start covers 78 m in about 4.4 s after GO and 105 m in 5.4. So: coins or a tray from 15 to 50 m, something alive at 50 to 65, `items` at about 95.

### Room at the first bend
- **Seen in:** Peach Circuit, where the first bend is the widest place of the lap. Shroom Ridge widens in its first U-turn.
- **Why it works:** the whole field arrives together and wants different lines.
- **Here:** keep the width of the grid, 24 m, until the middle of the first bend. Narrow after it.

## Corners and width

### Squeeze, then open
- **Seen in:** Donut Plains 3, Sherbet Land, Choco Island 2, the rope bridge of D.K.'s Jungle Parkway.
- **Why it works:** a narrow place makes the wide one feel big, and the other way round. It also bunches and spreads the field without any rubber band.
- **Numbers:** down to about 0.6 W, up to 1.5 to 2 W, in halls 2 to 5 W.
- **Here:** `"road": [[290, 9, 9], [308, 6.5, 6.5], [330, 13, 13]]`. The checker allows 13 to 28 m. Put the neck where the view opens, such as a lip or a gate.

### The bend opens on its outside
- **Seen in:** Donut Plains 1 (1.8 W), Peach Circuit (1.7 W), Mario Circuit 4.
- **Why it works:** a slide that runs wide is forgiven, and a rival can go round you.
- **Here:** raise only the outer value of `road` by 5 to 8 m from the middle of the bend until 30 m after it. In a left-hander the outside is the right value.

### Long, then short, then the other way
- **Seen in:** Mario Circuit 3 puts a needle hairpin after a long sweep. Riverside Park ends in a 270 degree loop after quick bends.
- **Here:** write down radius and direction of the corners as a list. If three in a row look alike, change the middle one.

### One thing per corner
- **Seen in:** Mario Raceway: the toadstool hairpin, the pipe tunnel, the castle wall. Mario Circuit (Double Dash): the beast's bend, the bridge.
- **Why it works:** people learn a track by naming its corners.
- **Here:** if you cannot give a corner a name a child would use, it needs an object. One big thing at the inside of the bend beats twenty small ones on the rail.

## Shortcuts

### Rough inside with one hole in the wall
- **Seen in:** Mario Circuit 3 and 4, Donut Plains 1, Luigi Circuit (GBA), Vanilla Lake 2, and as open grass in nearly every circuit.
- **Why it works:** a boost becomes a decision: use it on the straight, or save it for the hole?
- **Here:** `"verges": [{"side": 1, "start": 206, "end": 234, "width": 5}]`. 4 to 14 m deep, 20 to 90 m long. Road plus rough on the inside must stay 3 m smaller than the radius, or the lanes fold over.
- **Trap:** a cut that saves nothing. Sherbet Land (Double Dash) has one, and it teaches people to stop looking.

### The very narrow way
- **Seen in:** Ghost Valley 1 (a plank a quarter of the road wide), Boo Lake and Broken Pier (thin bridges), Mushroom City (a dirt ledge beside a hole).
- **Why it works:** nothing attacks you. You only have to hold your nerve.
- **Here:** a `fork`. Its deck is always 8.3 m wide, so make it *feel* thin: high up, nothing beside it, a `gap` in the middle.

### The wrong way is right
- **Seen in:** Bowser Castle 2, where a dead end is the best shortcut of the game. Bowser's Castle (Double Dash), where it leads straight at the machine that shoots at you. Cheep-Cheep Island, where you simply do not turn.
- **Why it works:** the player tells friends about it.
- **Here:** a `fork` whose mouth looks closed, forbidden or dangerous, and is honest about it: a half-open shutter, a "closed" sign that has slipped, a chute that says OUT.

### Hidden, but fair
- **Seen in:** Delfino Square (two crates in front of an alley, and they hold an item), Koopa Troopa Beach (a small ramp that points at a hole in the rock), Boo Lake (one of two bridges is missing from the map).
- **Why it works:** there is always one honest hint.
- **Here:** show the exit from the main road before you show the entrance. Leave one bright thing at the mouth.

### Behind the guard
- **Seen in:** Luigi Circuit and Mario Circuit (Double Dash): a chained beast stands in front of the cut and lunges in a rhythm.
- **Here:** a `mover` beside the mouth: `{"kind": "swing", "at": 210, "lane": 8, "reach": 3, "period": 3, "radius": 2}`. The open moment should last at least a second.

## Choices

### A hole in the middle
- **Seen in:** Ghost Valley 3, Boo Lake, Bowser Castle 2, Dry Dry Desert.
- **Here:** `"islands": [{"start": 60, "end": 76, "lane": 0, "half": 2}]`. 14 to 45 m long, half 1.2 to 3.5, at least 6 m free on both sides.

### Three lanes, three prices
- **Seen in:** Bowser Castle 3: one lane has coins, one has items, one has pads, and the richest leads into the worst corner.
- **Here:** two `islands` side by side on 26 to 28 m of road, a different thing in every lane, and a bend right after that favours one of them. Swap the prices per lap with `laps`.

### Safe and long, short and wet
- **Seen in:** Yoshi Falls: the inside of the ring is shorter, but rivers push you towards the edge. The outside is dry, with pads and boxes. Bowser Castle (DS): over a rolling barrel, or down through a garden.
- **Why it works:** both ways are right, for different people and different moments.
- **Here:** a `current` that covers only the inner lanes: `{"start": 400, "end": 460, "along": 0, "across": 3, "from": 1, "to": 10}`, and `pads` on the outer ones.

### A hall instead of a road
- **Seen in:** the dining room of Daisy Cruiser with sliding tables, Frappe Snowland's field of snowmen, the hedge maze of Peach Gardens, the dunes of Dry Dry Desert.
- **Why it works:** for a few seconds there is no line to follow. Everybody finds their own.
- **Numbers:** 2 to 5 W wide, 3 to 6 W long, several loose things, no given way.
- **Here:** 28 m of `road`, `verges` on both sides, three `islands` that do not stand in a row, one or two `movers`. Mark the best gap with coins on lap 1 only.

## Air

### Leap over your own road
- **Seen in:** Mario Circuit 2, Cheese Land, Ribbon Road, Riverside Park, Lakeside Park, both Wario Stadiums. At least ten courses.
- **Why it works:** the track folds into one place, and you see the others below you.
- **Numbers:** the small ones are 0.9 to 1.4 W of air, right after the tightest bend of the lap. Royal Raceway's big one is about 8 W, with pads in the middle of the approach and again at the lip.
- **Here:** `flight` for the big one (80 to 150 m), `gaps` for the small ones (14 to 32 m, straight, no bank).

### The deck breaks off
- **Seen in:** Banshee Boardwalk (down on to a lower deck), Cheep Cheep Beach (planks end, sand begins).
- **Why it works:** half a second of silence, then a new floor. The new place arrives with a bump.
- **Here:** `"height": [[308, 9.6], [322, 3.4], [338, 3]]` throws a kart at speed. Change floor, light and colour at the landing. Leave 45 m of straight road after it.

### Launch, land, spiral
- **Seen in:** Airship Fortress (shot into a tower, down inside it, finish), DK Mountain (a cannon into a volcano), Daisy Cruiser (up through the funnel), Rainbow Road (Double Dash).
- **Why it works:** the launch changes the *place*. You fly towards something that grows until it is everything.
- **Here:** aim `flight` at the landmark. Give the spiral a beat every 90 degrees, because one constant bend of more than 6 W gets long: pads outside, something that stomps, a small step down, something to drive through.

### A row of equal hops
- **Seen in:** Bowser Castle 1 (GBA) with five leaps in a row, Wario Stadium's waves, Bowser Castle 3 (GBA) with five shrinking islands.
- **Why it works:** it is a rhythm game for four seconds.
- **Here:** small crests in `height`, about 15 m apart to begin with, or `kickers` at least 40 m apart. `design.mjs` lists every jump with its air time, so let it tell you whether each crest really lifts the kart.

## Trouble and moving floors

### Lap 1 is for learning
- **Seen in:** in the first game the stompers stay in the air for the whole first lap. In Lakeside Park the volcanoes sleep until lap 2.
- **Here:** let the thing stand in plain view on lap 1 and move from lap 2: `"laps": [2, 3]`.

### One hazard, several habits
- **Seen in:** Bowser's Castle (64): the same stone monster patrols, chases, slides from side to side, or drops in turn with its brothers.
- **Why it works:** you know what it is, but not what it will do.
- **Here:** use one character for all four `movers` kinds: cross, swing, stomp, roll. Set `phase` so that two are never down together. Periods of 2 to 4 s can be read.
- **Always** leave a clean line about 5 m wide. A kart in the air passes over a mover, so a `kicker` before it is a second answer.

### Danger carries the prize
- **Seen in:** Shroom Ridge (boxes ride in the oncoming lane), Peach Gardens (boxes trail behind the beasts), Waluigi Stadium (an item in a ring of fire).
- **Here:** a pad or coins just behind a `mover`, or in the lane where things roll towards you.

### The floor has an opinion
- **Seen in:** Tick-Tock Clock's cogs (with you or against you, and they swap), Bowser Castle's turning floor, Dry Dry Desert's sinkhole.
- **Here:** two `currents` side by side with opposite signs, for example `along` 6 on lanes -10 to 0 and -4 on lanes 0 to 10. Show the direction in the floor itself, with moving stripes, because the player has a second to choose.

### Something huge passes and does nothing
- **Seen in:** D.K.'s steamer, a giant fish that leaps beside the pier at 12 s, a ship that sails round Shy Guy Beach.
- **Why it works:** it makes the world larger than the race. It costs one object and no rules.

## Landmarks and laps

### Meet the big thing three times
- **Seen in:** the lap of Mario Circuit (Double Dash) runs round its castle. DK Mountain's volcano is target, landing and descent. In Dino Dino Jungle you drive between the legs of the landmark, and later pass its head on a bridge.
- **Here:** once from far away, once from below, once from on it or in it.
- **Trap:** most GBA courses only paint their landmark on the horizon. A landmark you never reach is a poster.

### Three rooms in one lap
- **Seen in:** Peach Gardens (roundabout, maze, terraces), Luigi's Mansion (wood, house, swamp), Bowser's Castle (64).
- **Here:** change floor, edge and light together, at a door or a landing. Four to six rooms fill a lap of ours.

### The sky tells the lap
- **Seen in:** Sunset Wilds goes from sunset to night, Lakeside Park grows dark and starts to rain rocks, a blimp takes off on lap 3 of Luigi Circuit (GBA), a balloon hangs a new item over Luigi Raceway on laps 2 and 3.
- **Why it works:** everybody feels the race moving on, also those who never look at the counter.
- **Here:** one change of light or skyline per lap, seen from the start straight, and one change of the road.

### A last chance in the last bend
- **Seen in:** Riverside Park (loop, leap, line), Waluigi Stadium (the last gap), Mario Circuit (GBA, a narrow lane with a pad or a wide one without), Bowser Castle (DS, a leap that only pays on the final lap).
- **Here:** rough ground inside, pads high outside, a wide exit, and a `kicker` 25 to 30 m before the line, so that close finishes happen in the air.

## The picture

Measured on 43 driving pictures, scaled to 320 pixels across. Lightness runs from 0 to 1.

| | Theirs | How to use it |
| --- | --- | --- |
| Lightness of the road | median 0.48. At night 0.3 to 0.6 | Never below 0.3, on the grid 0.4 to 0.45 |
| Busy middle band | median 3.5 %, nine in ten under 5.4 | Under 5. This is where the next bend must be found |

- One light road, one rough, one edge, one sky. If two of them share a lightness, change one.
- Edges are painted stripes: road, one or two bands that get darker away from it, then the rough. They need no glow.
- Barriers stay under kart height, so that the road behind the bend shows above them. High walls belong in rooms.
- One large arrow board per corner, outside, straight ahead of the driver. Up to a fifth of the picture wide.
- Few props, in groups. Figure-8 Circuit has one tree every 2 W. All the drawing is in one skyline with one shape that has a face.
- One idea of colour per place: red carpet on pale blue, violet ice on white, orange earth under a magenta sky. Test it: shrink the picture to 40 pixels. Can you still tell which track it is?

## What is dull

- Right angle after right angle. A slide never finishes, and the picture never changes.
- Long and empty. The old Rainbow Road (64) has one of the best openings ever, and then runs of 30 W with nothing to do.
- Ovals, eights and rings round nothing. Traffic saves Toad's Turnpike. Without it, nothing is left.
- Hairpin after hairpin without a landmark.
- Trouble without a clean line.

## What must not be copied

These are so tied to one course that anybody would recognise them: a STOP sign painted on a dead end, an island in the outline of a character, a track of rainbow tiles, a race round a castle in a moat, a giant spotted egg, a pinball table, a leader board of question marks, being shot out of a ship's funnel. Their names, characters, signs, music, box and pad designs are not ours either. The method underneath is free for everybody. Take away our colours and names. If somebody would still say "that is *that* course", please change it.

## What the engine lacks

Look into `src/render/courses/types.ts` first. This list gets shorter. In order of fun gained:

1. **Edges you can fall off**, with a quick return a little further back. `open: { side, start, end, catch }`. Choco Mountain and Wario Stadium simply drop you on to an earlier piece of road, which costs ground and not the race.
2. **Two landings.** Where you come down decides which road you are on, as in Cheese Land. At touchdown, compare the lane with a limit and put the kart on a second deck.
3. **Single boxes** off the line, on a mover or inside a crate. `boxes: { at, lane, mover?, crate?, laps }`. A reason to leave the line.
4. **Real halls**, 36 to 40 m wide. Today the checker stops at 28.
5. **A pull towards a point**, for bowls and drains. `pull: { to: lane }` on a `current`.
6. **Slippery or sticky patches.** `slick: { start, end, from, to, grip, drag }`.
7. **Cuts that open and shut by the clock**, like Peach Beach's tide. `period` on `verges` and `forks`.

## Measure it yourself

Two numbers tell you quickly whether a picture reads well. Take one with `node scripts/photo.mjs drive tokyo 60`, then run this with Python and `pip install pillow numpy`:

```python
import sys, numpy as np
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB")
a = np.asarray(im.resize((320, round(320 * im.height / im.width)), Image.LANCZOS), float) / 255
light = a @ [.2126, .7152, .0722]
h, w = light.shape
road = light[int(h * .65):int(h * .88), int(w * .26):int(w * .40)]   # left of the kart
band = light[int(h * .20):int(h * .50), int(w * .25):int(w * .75)]   # where the next bend is
print("road lightness %.2f, busy %.1f %%" % (road.mean(), 100 * abs(np.diff(band, axis=1)).mean()))
```

On the night this was written Midnight Tokyo's start straight gave 0.18 and 8.4 %, the average of nine places 0.29 and 6.3 %. Please write down what you get before and after a change, and look at the picture as well. Numbers find a dark road. They cannot find a dull one.

For plans: trace the centre line, divide by the road width, and compare it with the table at the top. `design-kart-track` has the tools for our own maps.
