---
name: kart-course-techniques
description: Proven moves for kart courses, learned from 183 Mario Kart courses and translated into AntCarts' own track data. Use it whenever you look for an idea or a fix for one moment of a circuit, such as the start line, the first corner, a shortcut, a jump or big drop, a glide, a landmark or set piece, a crossing, a hazard, a straight that feels empty, a rest, the last corner, or what changes from lap to lap, and when a picture looks dark, flat or hard to read. Also use it to judge whether a map is dull and why, and to check what must not be copied from Nintendo.
---

# Kart course techniques

Welcome, and thank you for caring about this game. Two of us looked at the maps and pictures of 183 Mario Kart courses, one after the other, and wrote down what the good ones do. This page holds the best of it, sorted by the moment you are trying to solve.

The owner's wish is the measure for all of it: a map tells a story over one lap and over three, it is playful and giant, and it takes the *technique and warmth* of Mario Kart, never its art. Please work on one small part at a time, and do not rush.

## How to use this page

1. Say the moment in one sentence: "the straight after the bowl is empty for five seconds."
2. Find it below and pick **one** move. Read why it works first. The reason is what you carry over.
3. Ask what *our* place would use for it. The racers are ants, so a sushi belt, a bottle cap or a drain does what a factory belt or a trampoline does elsewhere.
4. Put it into the track, with the tools of the skill `design-kart-track`. All fields are explained in `src/render/courses/types.ts`. How to build and light it is in `build-kart-map`.
5. Drive it on all three laps. Look at pictures, on a wide screen and on an upright phone.

More depth, more examples and ready snippets:

- [references/classics.md](references/classics.md): 88 courses from the first game to DS. Moves with snippets, and a small script that measures a picture.
- [references/modern.md](references/modern.md): 95 courses from Wii to World, one row each, 22 techniques, picture style, interviews with links.

## Numbers to keep in your pocket

- One road width, W, is about 19 m here. A kart covers 1.5 W a second at 28 m/s, so three seconds are 85 m.
- Lap time of the makers' own ghosts on Wii and 7: 30 to 62 s, about 48 in the middle. Ours fit.
- 6 to 8 clear corners a lap, about 11 with the gentle ones. Two in three turn the other way than the one before.
- Corners beyond 135 degrees: one in the newer games, up to three in the older. They last 3 to 4 seconds. Longer ones need beats inside.
- The longest straight is 8 to 12 W, and it always has a job.
- The road breathes: down to 0.6 W at a neck, 1.5 to 2 W in a hall. Our checker allows 13 to 28 m.
- Something to do, see or grab at least every 3 seconds, and one move leads into the next.
- `kicker` with `up: 6` flies about 27 m at full speed, `up: 8.5` about 38 m.

## Moves, by moment

### The start
- **Keep the clock:** a goal at 0 s, something alive by 4, an item by 6, a choice by 8. *Works because* the promise is kept before anybody has settled in. *Here:* a standing start reaches 78 m after 4.4 s and 105 m after 5.4.
- **One bright goal at the end of the road,** in the middle of the picture, 7 to 25 % of its width, plain backdrop, nothing brighter beside it. *Works because* you know where you are and where you are going before anything moves. An upright phone shows only 19 degrees to each side, so keep it within 15.
- **The gate is made of the place and stands on the line.** About half the picture wide, one short word. It frames the goal. Only one gate, or nobody sees the goal.
- **The countdown belongs to the place.** Doors open, lamps light on each number, guests hold their breath. *Works because* waiting becomes looking forward.

### The first corner
- **Room.** Keep the width of the grid until the middle of the bend. *Works because* the whole field arrives together and wants different lines.
- **A choice.** Short inside, pads outside. *Here:* `pads` on the outer lane, `verges` inside.
- **One tall bright thing on the outside, straight ahead,** seen from 100 m.

### Corners in general
- **One thing per corner.** If a child could not name it ("the lantern bend"), it needs an object. One big thing inside the bend beats twenty small ones on the rail.
- **Open on the outside,** 5 to 8 m more from the middle of the bend until 30 m after it. *Works because* a slide that runs wide is forgiven, and a rival can go round.
- **A room instead of a chicane.** 28 m wide, three tables as `islands` that do not stand in a row, one gap marked with coins on lap 1. *Works because* for a few seconds everybody finds a line of their own.
- **Leave about 3 W** between bends that need opposite drifts.

### A shortcut
- **The boost cut.** Rough ground inside most corners with one thing to dodge. *Works because* any boost becomes a decision. *Here:* `verges`, 4 to 9 m deep. Road plus rough on the inside must stay 3 m smaller than the radius.
- **The upper floor.** Thin, a little shorter, with pads, in sight of the main road, back within 3 to 6 s. The lower floor has the boxes. *Here:* a `fork` with `rise`. Its deck is always 8.3 m wide, three forks a lap.
- **The wrong way is right.** A mouth that looks closed or forbidden, but is honest about it: a slipped sign, a chute that says OUT. *Works because* the player tells friends.
- **Hidden, but fair.** Show the exit before you show the entrance, and leave one bright thing at the mouth.
- **Seen on lap 1, open on lap 2.** *Works because* the player feels clever. *Here:* `laps: [2, 3]`, with the thing standing in view before.

### A jump or a big drop
- **A neck, pads across the whole lip, then a long fall with the next place in full view.** *Works because* half a second of silence makes the new place arrive with a bump. Change floor, light and colour at the landing.
- **A row of equal hops** is a rhythm game for four seconds. *Here:* small crests in `height`, or `kickers` 40 m apart or more.
- **Leave 45 m of straight road** after a real drop.

### A glide
- **Fly at the landmark** and let it grow until it is everything. One giant thing overhead at take-off, rings for the good line, coins for the risky one.
- **Cross your own road,** best of all the grid, so that the others see you fly. *Here:* `flight`.

### A landmark or set piece
- **Meet it three times:** from far away, from below, and on it or in it. *Works because* size is only felt when wheels touch it. A landmark you never reach is a poster.
- **Follow one thing to its end,** such as water from spring to sea, or an order from kitchen to cat. It is the simplest story a lap can tell.
- **Give a long loop a beat every 90 degrees:** pads outside, something that stomps, a small step down, something to drive through.

### A crossing
- **See the road you will drive, above or below you.** *Works because* it turns a line into a place, and you see the others. Give the two levels different floors.

### An empty straight
- **Give it one job:** a hall, two belts, traffic, a jump, a choice.
- **Two belts,** one with you and one against you, shown by moving stripes. *Here:* two `currents` with `from` and `to`, such as +6 and -4.
- **Three lanes, three prices:** coins, boxes, pads, and the richest lane leads into the worst side of the next bend.
- **Something huge passes and does nothing.** It makes the world larger than the race.

### Trouble
- **Lap 1 is for learning.** The thing stands in plain view, and moves from lap 2.
- **Keep time, and show it.** Periods of 2 to 4 s, two of them never down together, a shadow on the floor first. *Here:* `movers` with `period` and `phase`.
- **Danger carries the prize:** a pad or coins just behind it. *Works because* it becomes a choice and not bad luck.
- **Always leave a clean line** about 5 m wide.

### A rest
- **Four to six seconds after the peak:** wide, soft, fast, pretty, coins to follow, no movers. Water and a gentle `current` do this well. A warm light at the exit pulls you out.

### The last corner
- **One more gamble on every lap.** Pads high outside, a risky cut inside, a wide exit, a last `kicker` 25 to 30 m before the line. *Works because* the race stays open and close finishes happen in the air.
- **From the exit, show gate, crowd and landmark in one picture.**

### What changes from lap to lap
- **Lap 1 shows, lap 2 opens, lap 3 overturns.** One clear change of the road per lap, told where it happens. *Works because* people learn a road once and then enjoy being surprised by it.
- **Let the sky tell the lap too.** One change of light or skyline, seen from the start straight, for those who never look at the counter.
- *Here:* `laps` on `forks`, `verges`, `islands`, `kickers`, `currents`, `movers`, and a `story` line of about 40 letters at the spot.

## The picture

1. **The road is the lightest large area at night.** On the grid 0.40 to 0.45 (0 is black, 1 is white), never below 0.3 elsewhere. Sides about 0.28, hardly anything black.
2. **The road is made of the place** and changes with every room: planks, tiles, broth, tin. Four to six rooms a lap.
3. **Calm in the middle.** The band where the next bend appears must be quiet. `classics.md` has the script, aim under 5 %.
4. **A greyed road, vivid signals.** Strong colour covers about 7 % of a good night picture, in gate, lamps and signs.
5. **One colour, one meaning:** speed, flying, trick, danger. A colour that is on every rail says nothing.
6. **Low edges,** under one kart high. High walls belong in rooms. One large arrow board per corner, outside.
7. **Three depths.** Near: kerb, lamps, people, half a road width without clutter. Middle: shops, 4 to 8 karts high, open where the landmark is. Far: one landmark, one soft skyline, and a sky with something in it.
8. **Life in twos to fives** at the kerb, looking at you. Something moves in every view.
9. **The small test:** shrink the picture to 40 pixels. Can you still tell which map it is?

## What is dull, and why

- Flat loops with famous buildings beside them: the road never reacts.
- One nice material and no moment: seen after ten seconds.
- Wide and empty, or long and empty: without height or a choice, speed cannot be felt.
- Right angle after right angle: no drift ever finishes.
- Trouble without a clean line: it feels like luck.
- A cut that saves nothing: people stop looking.

## What we must not copy

It is Nintendo's own expression, and our game deserves its own. Please never use:

- Any course's layout, traced or nearly so, nor its name, logo, music, characters or signs.
- The signatures: a rainbow road, tilted girders with rolling barrels, a race round a castle in a moat, a dragon entered by the mouth and ridden to its tail, red springy mushroom caps as a road, a pinball table, a giant spotted egg, driving into a cinema screen, a dead end with a STOP sign painted on it.
- The look of their parts: the question-mark box, the yellow and orange zigzag pads, the blue glide ramps with white triangles, the referee on a cloud.
- Pictures from the wiki, in the repository or in anything we publish.

A simple test: take away our colours and names. If somebody would still say "that is *that* course", please change it. The method underneath, such as "enter the creature and leave by another door", is free for everybody. We found ours in a noodle bowl and a hungry cat.

## Not possible in our engine yet

Most wanted, by both studies: edges you can fall off with a quick return, and two landing heights after a glide. Then closing the main road on one lap, width that changes per lap, single boxes off the line, halls over 28 m, lifts in the air, cuts that drivers unlock. The smallest addition for each is in the two references. Please look into `types.ts` first, because this list gets shorter.
