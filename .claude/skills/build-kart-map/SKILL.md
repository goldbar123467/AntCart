---
name: build-kart-map
description: How to build and dress an AntCarts circuit. Covers road surfaces, barriers, kerbs, signs, branches, kickers, moving road, giant story objects, scenery and pieces that change per lap, plus rebuilding the road meshes in Blender and checking the result from the driver's seat. Use it whenever you add, change or review anything a player sees on or beside the road, when a layout changed and its road mesh has to be rebuilt, or when a circuit gets a new look.
---

# Build a kart map

Welcome, and thank you for looking after this game. The racers are ants, so a bottle cap is a dinner table and a soup bowl is a stadium. This page is what we learned while building Midnight Tokyo. The skill `design-kart-track` beside it covers where the road goes. This one covers what it is made of and what stands around it.

## What the owner asked for

Please hold on to these, they decide every close call.

1. **A map tells a story, over one lap and over all three.** Write the story first, then build the map around it.
2. **Playful and giant.** No ovals, no realism, no motor-racing furniture. It is supposed to be fun.
3. **Everything is made of the place's own things.** In Tokyo the barriers are noodle cups, the posts are chopsticks and the kerbs are fishcake. If a thing could stand on any track, it is the wrong thing.
4. **Shortcuts are little adventures**, not a second strip of road.
5. **Learn from Mario Kart's technique and warmth.** Never copy its art, characters or courses.
6. **One map at a time, and one small part of it at a time.** Do not rush. `docs/tokyo-parts.md` lists the parts and says when one is done.
7. **Nothing steers for the player.** Do not solve a visual problem with an invisible hand.
8. **Always be polite**, to the owner, to each other and in what you write down.

## Where things live

| What | Where |
| --- | --- |
| Story, set pieces and their positions | `docs/track-design.md`, `docs/tokyo-parts.md` |
| Layout data | `docs/layouts/<id>.json`, becomes `src/render/courses/<id>.ts` |
| What every layout field means | `src/render/courses/types.ts` |
| The road as functions: curve, widths, heights, branches | `src/render/course.ts` |
| Ground, columns, tanks, medians, collision (Blender) | `scripts/road.py` |
| Barriers, props, signs, marks, moving road (browser) | `src/render/kit/` |
| One circuit's look | `src/render/kit/worlds/<id>.ts` and `src/render/roads/<id>.ts` |
| Puts the two halves together, start and launch banners | `src/render/underpass.ts` |
| Giant story objects | `src/render/stage.ts`, example `src/render/tokyoStory.ts` |
| The start: gate, curtain, living lanterns | `src/render/tokyoGate.ts`, moved by `src/game/startClock.ts` |
| City or landscape further out | loaded by `src/render/world.ts` |

The circuits are `tokyo roof metro yuzu onsen press ice loom tilt maki`. `roof`, `metro` and `tokyo` share `roads/night.ts`.

Units are metres, Y is up. A lane is metres right of the centre line, so left is negative. `d` is metres along the lap, `t` is the same as a fraction from 0 to 1. Laps are 1, 2 and 3.

## From a clean checkout

```bash
npm ci
.claude/skills/build-kart-map/scripts/setup-blender.sh        # once, Blender as a Python module
.claude/skills/build-kart-map/scripts/rebuild-road.sh tokyo   # about 2 seconds a map
npm run build && npx vite preview --port 4174 --host 127.0.0.1 &
```

If a layout file changed, run `node scripts/layout.mjs docs/layouts/tokyo.json` before `rebuild-road.sh`. The rebuild runs these three steps, in case you need one alone:

```bash
node scripts/map-export.mjs tokyo                       # course.ts to public/assets/maps/tokyo.json
<bpy python> scripts/road.py -- <outdir> tokyo          # to <outdir>/tokyo.glb and .blend
npx gltf-transform meshopt <outdir>/tokyo.glb public/assets/maps/tokyo.glb --level high
```

**When is a rebuild needed?** After any change to a layout or to `road.py`. Not for anything in `src/render/kit/`, which is built while the page loads.

## How the road is put together

Blender makes what is smooth and long: surfaces, rough ground, kerbs, medians, columns, water walls and the collision mesh. It also writes a list of barrier *runs* into the GLB ("a wall on the left from sample 211 to 240, laps 2 and 3"). The browser reads that list and lofts the rails and stands the props, at full precision and with nothing to download.

The kit decides by itself, from the course data, what stands where:

- **rail**, one long low object, along open road
- **guard**, posts with two cords, on high stretches and under water, so you can see out
- **wall**, a row of big objects shoulder to shoulder, round the outside of tight corners
- **kerbs** inside at the apex and outside on the exit, none on straights
- arrow boards, a 3-2-1, turn-in arrows, skid marks, spills, the worn ant trail, stencils and tape
- for every branch a board well ahead, arrows that drift to its mouth and a gate with its name

So a new layout is dressed the moment it is exported. You change *what* things are per circuit, and touch *where* they go only to improve the rule for everybody. **[references/road-kit.md](references/road-kit.md)** explains the files and how to add a circuit's look, a surface, a barrier, a prop, a sign or a per-lap piece.

## Giant story objects

Bowls, cats and fallen vending machines are built with `Piece` and `Stage` from `src/render/stage.ts`: flat paint, an ink outline, one draw call each, on the laps you name. Things that hit karts are `movers` in the layout, and `follow()` makes the picture move exactly like the collision. **[references/story-objects.md](references/story-objects.md)** has the recipes, how to stage a beat (tease, approach, reveal, aftermath) and how to change a world between laps cheaply.

## Dressing, in short

Numbers, distances and the checklist are in **[references/dressing.md](references/dressing.md)**. The five rules that matter most:

1. **Look from the driver's seat.** The camera is 3.6 m up and 6 m behind. What looks grand from above is often a sliver from there.
2. **Let the road frame the next promise.** Something big and lit should sit at the end of every straight.
3. **Thin things near the road sell speed, big things far away tell you where you are.** You need both.
4. **Keep the road bright enough to be a colour.** On a phone more than half of the picture is asphalt.
5. **Every signal means one thing.** Green arrows help, red fights you, yellow shoves you sideways. Shapes that point forward mean "go", shapes that point at you mean "split" or "stop".

## Check your work

The browser checks need the preview running and a Chromium: `npx playwright install chromium`. In a container without a system Chrome, set `ANTCARTS_CHROMIUM` to the binary you have. If your preview is not on port 4174, set `ANTCARTS_URL`.

```bash
S=.claude/skills/build-kart-map/scripts
node $S/look.mjs tokyo 4 40@3 88:-6 fork0:0.3@2   # any place, any lap, prints draws and triangles
SIZE=390x844 node $S/look.mjs tokyo 4 60          # the same through a phone
node $S/ride.mjs tokyo 20 60 100                  # really driven, with rivals, HUD and captions
node $S/film.mjs tokyo -3 1.5 0.5                 # by the clock, GO is 0: the count, a curtain, a jump
node $S/glb-size.mjs public/assets/maps/tokyo.glb 10
node scripts/corridor-qa.mjs tokyo                # lists anything standing where a kart has to pass
npx vitest run tests/courses/tokyo.test.ts tests/flightHoops.test.ts tests/worldBatches.test.ts tests/roadArt.test.ts
npx tsc --noEmit
```

If several people serve builds on one machine, compare the `index-*.js` name in your `dist/index.html` with the one your port serves, or you may be judging somebody else's work. Pictures land in `test-results/`, which git ignores. **Open them and look.** The tests cannot see that a thing is ugly. Look at all three laps, at a phone size, and at one moving moment from `ride.mjs`. `AGENTS.md` lists what else is expected before work counts as finished.

## Budgets

| | Limit | Tokyo now |
| --- | --- | --- |
| Road GLB, compressed | 350 KB | 280 KB |
| Road triangles in the GLB | 110,000 | 29,000, and 13,000 for collision |
| Draw calls in one view | no agreed limit | on the start straight 76 to 82, and up to 95 with all eight karts in view |
| Triangles in one view, High | no agreed limit | up to 600,000 on the grid |

`look.mjs` measures the last two on the High preset, six seconds after GO, when the rivals have driven off. An older release peaked at 63 draws in Tokyo (`QA.md`), so the grid is the place to watch. We have not measured frame time on a real phone since. A flat-coloured thing that goes through the kit costs no extra draw. A `Piece` costs one. A new texture, a see-through thing or a thing on other laps costs one or two.

## Mistakes we made, so that you need not

- **Boost arrows pointing at an obstacle.** The first hatching before a median looked like "drive here". Look at a marking as if you had never seen it.
- **A closed branch that was only barred.** It gave the story away. A branch that is shut is not there at all, the plain rail runs on, and a small sign says which lap it opens.
- **Black corners on round signs.** Merged signs share one alpha test, so one solid board switched it off for all of them. It works now, but no test guards it, so glance at the round 3-2-1 signs.
- **A tunnel round the whole Metro.** It would have hidden the giant clock. `road.py` must not build what the story wants you to see.
- **A sign inside the landing deck.** After the glide there are two decks above each other. `upperOffset(d)` tells how high the upper one is.
- **Banked road at a branch mouth.** Where both decks still lie side by side, the flat branch ends up standing above the banked road. Keep the bank at 0 for about 45 m there.
- **Stale meshes.** `flightHoops` failed on seven maps because the JSON was older than the engine. Rebuild before you look for a bug.
- **Turning the fog off for a picture.** Some shaders read it and stop compiling. Push it far away instead, as `look.mjs` does.
- **Trusting a still for something that moves.** Step the clock and compare two moments, with `film.mjs`.
- **A name on the beam of the gate.** From the grid a wide screen cuts it off. What has to be read there hangs below 10 m. An upright phone shows the beam but not the posts.
- **Props without asking for room.** Lanterns stood in the mouths of two branches because one loop had forgotten `roomy()`. `corridor-qa.mjs` found them.

## Before you hand over

Say what you changed, what you looked at and what you did not check. Name the pictures. If something bothers you that is not yours to fix, write it down kindly for whoever owns it. Sources for all of this are in **[references/sources.md](references/sources.md)**.
