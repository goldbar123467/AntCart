---
name: design-kart-track
description: How to design an AntCarts circuit, from a three-lap story to a checked, playable layout. Covers story beats, corners, shortcuts and branches, jumps, widths, heights, what changes from lap to lap, the layout JSON in docs/layouts and the tools that draw, check and plot it. Use it whenever you design a new circuit, change part of one, add or move a shortcut, corner, jump, ramp, verge, median or caption, or want to know why a layout number is what it is.
---

# Design a kart track

Hello, and thank you for taking this on. In this game ants race karts through things that are huge to them: a soup bowl is a stadium, a cat is a mountain. This page is what we learned while drawing Midnight Tokyo, Neon Rooftop and Metro Driftway. You need nothing else to begin.

This skill decides **where the road goes and why**. It has two neighbours. `kart-course-techniques` is full of proven moves for a single moment, such as a start, a landmark or a tired straight. `build-kart-map` covers what the road is made of and what stands beside it.

## What the owner asked for

These wishes come first. When two ideas compete, they decide.

1. **Story first.** Write a small story told over one lap and over all three laps. Then build the map around it.
2. **Shortcuts with a personality.** Our first ones were far too plain. Each needs a reason in the story and a small adventure of its own.
3. **Playful and giant.** It is supposed to be fun. No ovals, no realistic circuits, no loop with a few wiggles.
4. **Learn how Mario Kart does it, and put that warmth into our own game.** Technique and feeling, never its courses, characters or names.
5. **One map at a time, and one small part of it at a time.** `docs/tokyo-parts.md` shows how we split one up.
6. **Do not rush.** Quality is the point.
7. **Nothing steers for the player.** The road may invite, it may not pull.
8. **Always be polite**, to the owner and to each other.

## From a story to a road

Do these in order. Going straight to the drawing is how you get a loop with wiggles.

**1. Write the story in three sentences, one per lap.** Somebody wants something, it gets out of hand, it pays off. Keep it specific and a bit silly. Tokyo: you carry the last ramen to a giant lucky cat. The cook drops his chopsticks. The pot boils over, and the cat gets her dinner. If a friend would not laugh or ask "and then?", try again.

**2. Turn it into beats along the lap.** A beat is something you see, something you do, and what is different on laps 2 and 3. A kart covers 28 metres a second, so three seconds are about 85 m. Aim for a beat at least that often, and give the player a breather after a hard one.

**3. Pick four or five giant things.** More cannot be built well. For each one decide whether the road goes through, over, round or under it. Those verbs are your track. Tokyo jumps *into* a bowl, launches *off* a spoon, spirals *round* a cat and dives *under* its own landing strip.

**4. Lay the things out and join them.** Let the road cross itself, climb and drop. Look at the bare outline: could it belong to any other map? Compare it with the finished ones, both the shape and the order of glide, water and shortcuts. No two should match.

**5. Give each corner a job.** Choose from [references/vocabulary.md](references/vocabulary.md). Mix long drifts with tight ones, and put easy road after hard road.

**6. Add two or three branches and one or two boost cuts.** For every one, answer: what is it in the story, where do you first glimpse it, what does it cost you, and on which laps is it open? At least one has to change between laps.

**7. Shape heights and jumps.** Two to four jumps a lap from crests and drops, always with straight road to land on.

**8. Write three to five captions a lap.** About 40 letters, in the voice of the pirate-radio announcer, placed where the player sees the thing they talk about.

**9. Draw it, check it, look at it, and go round again.** Expect many rounds. Tokyo took more than a dozen before it was any good.

**10. Write it up** in `docs/track-design.md`: story, road, shortcuts one by one, then set pieces with size, position, height and what they do on each lap. The builders work from that.

## Draw it

A track file lists corners, each with a place and a radius. A `build` function then hangs widths, heights and everything else on those corners, so they move along when you move a corner. Start by copying `scripts/tracks/tokyo.mjs`.

```js
import { level, loop, mouth } from "../author.mjs";
export default {
  name: "Midnight Tokyo",
  // [name, x, z, radius]. The lap starts at (-93, 0) and heads towards +X.
  path: [["lantern", 130, -34, 17], ...loop("bowl", 52, 124, 38, 38, 0, 180) /* and so on */],
  build(p) {
    const jump = p.lantern.out + 40; // metres into the lap, always relative to a corner
    return { height: [[0, 0], [jump, 9.6], [jump + 14, 3.4]] /* and all other CourseDef fields */ };
  },
};
```

North is -Z, right-hand turns go clockwise seen from above, left lanes are negative. A loop also answers to its name: `p.bowl.at(0.5)` is halfway round. Branch corners go in `poly` and may be given from the mouths, as in `["in", 28, 16]`. All fields are explained in `src/render/courses/types.ts`.

From the root of the repository, with Node 22.18 or newer and after `npm ci`:

```bash
S=.claude/skills/design-kart-track/scripts
node $S/design.mjs tokyo                    # build, check, tell me about it
node $S/design.mjs tokyo --write            # the same, then write docs/layouts/tokyo.json if it is sound
node $S/where.mjs tokyo 308 "Cat Flap@0.5"  # where is that in the world?

python3 -m venv ~/.venvs/antcart && ~/.venvs/antcart/bin/pip install matplotlib   # once
~/.venvs/antcart/bin/python $S/plot.py tokyo                      # the whole map
~/.venvs/antcart/bin/python $S/plot.py tokyo --from 0 --to 210    # one part of it
~/.venvs/antcart/bin/python $S/plot.py --sheet                    # all maps side by side
```

Pictures land in `test-results/track-design/`, which git ignores. **Open them every time.** [references/plots.md](references/plots.md) explains the colours and what to look for. The numbers behind the checks, and why they are what they are, are in [references/numbers.md](references/numbers.md).

`tokyo`, `roof` and `metro` have track files, and those rebuild their layouts exactly. Please change the track file, not the JSON, or the two drift apart. `design.mjs <id> --same` tells you whether they still match. The other seven circuits still run on their old layouts and have only a planned story in `docs/track-design.md`.

## From layout to a playable map

```bash
node scripts/layout.mjs docs/layouts/tokyo.json      # becomes src/render/courses/tokyo.ts
node scripts/map-export.mjs tokyo                    # becomes public/assets/maps/tokyo.json and its triggers
node $S/verify.mjs tokyo                             # does the game see the same road as our checks?
.claude/skills/build-kart-map/scripts/rebuild-road.sh tokyo   # the mesh, made by scripts/road.py in Blender
npx vitest run tests/courses/tokyo.test.ts           # the rules every map keeps, tests/helpers/course.ts
```

Until the mesh is rebuilt, the test about the collision surface fails and the others should pass. `build-kart-map` explains how to set up Blender.

Then let a scripted driver loose on it. These two need Chromium and a running preview (`npm run build && npm run preview`):

```bash
TRACK=tokyo STYLE=main,cuts node scripts/drive-lab.mjs   # lap times, crashes, share of the lap boosting or airborne
node scripts/corridor-qa.mjs tokyo                       # anything standing where a kart has to pass
```

**And then drive it yourself**, or watch it being driven. The checks know whether a track works. They cannot know whether it is fun.

## Mistakes we made, so that you need not

- **We began with real circuit theory.** It gave us correct, forgettable loops. Theory is a spice. The story is the meal.
- **We trusted a formula for the glide** and drew it four times too high. `verify.mjs` now compares our maths with the game's. Run it whenever `src/render/course.ts` changes, and mend `scripts/mirror.mjs` if they disagree.
- **We banked the road beside branch mouths.** The branch deck is flat, so it ends up floating above the tilted road. Keep the bank at 0 until the two decks have parted, which can take 45 m. The check names the exact metres.
- **We folded the inside of a corner over.** If road plus rough is wider inside than the radius, the lanes cross each other and karts jump about. Keep the radius 3 m larger than everything inside it.
- **We changed the road's height while a branch still lay on it.** `author.mjs` now makes a branch follow the road until they part. Tokyo and Rooftop predate that and say `asWritten`.
- **We aimed a branch at its exit from the wrong side.** An exit is joined in the direction of travel. A branch that turns back needs room to swing in from behind.
- **A chord across a full loop saves far too much.** Cut off part of it, or let the branch wander.
- **We landed jumps in corners.** A boosted kart flies half as far again. Leave about 45 m of straight road after a drop.
- **We trusted our model driver** without checking it. It hugged the inside of every bend, so corners looked twice as tight as they are, and we believed tracks to be hard that never asked for a drift. Work one simple corner out by hand whenever a tool tells you what you hoped to hear.
- **We spaced spline points too far apart** and got kinks in tight bends. The drawing tool handles it. Mind it if you ever edit `points` by hand.
- **Our shortcuts began to repeat.** Coin Return, Fire Escape Leap, Down Escalator and Hour Hand are all a tight U inside a wide one. Look at the last two maps before you invent the next branch.

## Still open, and worth knowing

- Rooftop and Metro were drawn before the banking rule existed, so the check lists seven spots at their branch mouths. Mend them when their turn comes.
- All three laps take about 47 seconds in the model, with boosts. Mario Kart 8 record laps we found take 31 to 33 (see `docs/mario-kart-study.md`). Ours may be long. Nobody has settled it.
- The model driver has no rivals, no items and perfect manners. Treat its lap times as a comparison between layouts, not a promise.

## Before you hand over

Say what changed and in which metres, which laps you looked at, and what you did not check. Name the pictures. If something bothers you outside your part, write it down kindly for whoever comes next.
