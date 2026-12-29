# How the track engine fits together

A circuit is one data file, `src/render/courses/<id>.ts`, described in `types.ts` beside it. `src/render/course.ts` turns the selected one into curves, heights and widths. The race rules, the Blender road builder and the scenery all read from there, so what you see and what you hit cannot disagree.

## Road space
Everything on the road lives in two numbers: metres along the lap, and the lane, metres to the right of the centre line (left is negative). `deck.ts` turns a world position into that pair (`locate`) and back (`servicePose`, `lanePose` in main.ts). Progress counts along the centre line, so cutting the inside of a corner gains ground.

| Piece | Where it acts |
| --- | --- |
| Width per side, rails | `edges`, `roadLimits` |
| Rough that can be cut with a boost | `verges`, `rough`, `dragOffRoad` in main.ts |
| Medians | `islands`, `medianAt` |
| Branches, left or right, up to three | `forks`, `splits`, `chooseDeck`, `express.ts` for the rivals |
| Glide, water, gaps, jumps over crests, trick ramps | `surfaces.ts`, `flight.ts` |
| Belts and rivers | `currents`, `currentAt` in main.ts |
| Moving trouble | `movers.ts`, drawn with `follow` in `stage.ts` |
| Captions | `storyline.ts`, `narrator.ts` |

Most pieces take `laps`, the laps they exist on. A shut branch disappears completely and the ordinary rail runs on.

## Rules worth knowing
- Nothing steers for the player. A wall turns the kart only until it runs along it (`glance`).
- The road's height may be anything. Where it falls away faster than a kart can fall, the kart flies, in world space, at 12.65 m/s². A trick in the air pays a boost on landing.
- Turning on grip costs a little top speed, sliding does not.
- Rivals ride the same road space. They look ahead for medians, cones, movers and narrow road, and slow down for tight corners.
- Branches never overlap along the lap, so a distance is enough to know which one a kart is on. The same goes for glide and water.
- The inside edge of a corner, rough included, must stay closer than the corner's radius, or lanes fold over.
- 768 samples a lap. Change `divisions` and the road meshes have to be rebuilt.

## Changing a layout
```bash
node scripts/layout.mjs docs/layouts/tokyo.json
node scripts/map-export.mjs tokyo
python scripts/road.py -- build tokyo
npx gltf-transform meshopt build/tokyo.glb public/assets/maps/tokyo.glb --level high
npx vitest run tests/courses/tokyo.test.ts
```
`python` needs the `bpy` package (`pip install bpy`), which is Blender as a module.

## Checking
- `npx vitest run tests/courses/<id>.test.ts` holds a layout and its mesh to the rules in `tests/helpers/course.ts`.
- `node scripts/corridor-qa.mjs <id>` lists anything drawn where a kart has to pass, lap by lap.
- `node scripts/drive-lab.mjs` lets a scripted driver race and reports lap times, crashes and jumps.
- `node scripts/steering-qa.mjs` proves that the kart keeps the direction it was given.
- `node scripts/photo.mjs` takes the pictures. Look at them.

The scripted driver is `scripts/autopilot.mjs`. Older browser checks that only held the throttle down relied on the steering help that is gone. Give them the autopilot before trusting them.
