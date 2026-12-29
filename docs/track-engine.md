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

### Streets
Where the paved road is less than 14 m wide it counts as a street, between 14 and 18 m it fades into one. There the rivals follow a real racing line (`raceLine.ts`: out, in, out, with the speed each bend allows), and where there is no room for one more, whoever is behind lifts (`queue` in `racecraft.ts`). A kart keeps 1.45 m to a rail and 2.75 m to its neighbour, so 8 m of street carry two abreast, 10 m three.

| Piece | Fields |
| --- | --- |
| Alley: a real opening in the wall of a street | `mouth` (metres from the middle to where it starts), `half` (half its width, 3 is good), `run` (metres beside the street before it may turn) on a fork |
| Short leap between houses | `deck: false` on `flight`: no raised deck, and the road's own heights again 14 m after touchdown. From 50 m |
| Short dive | `depth` on `water`, about 5 for 60 to 120 m. The way out is 1.9 times the depth |

Nobody is taken into an alley. The street and the alley share the ground at the mouth, and a kart that steers through the opening is on the alley from there on (`throughMouth` in `deck.ts`). At the far end it is let back into the street the same way. The far mouth is closed from the street.

`tests/helpers/streetLab.ts` is a whole lap of such streets to test on, drawn by `tracks/lab.mjs` of the design skill. `tests/streets.test.ts` sends eight karts round it three times without a browser.

Most pieces take `laps`, the laps they exist on. A shut branch disappears completely and the ordinary rail runs on.

## Rules worth knowing
- Nothing steers for the player, and no wall does either. A wall costs speed and throws the kart a little way back (`wallSlide` in `arcadeKart.ts`): nothing for a brush, a third of a second at 20 degrees, about two seconds for a bad hit. The nose stays where it was pointed and the kart keeps sliding along at 8 m/s or more.
- The road's height may be anything. Where it falls away faster than a kart can fall, the kart flies, in world space, at 12.65 m/s². A trick in the air pays a boost on landing.
- Turning on grip costs a little top speed, sliding does not.
- Rivals ride the same road space. They look ahead for medians, cones, movers and narrow road, and slow down for tight corners.
- Branches never overlap along the lap, so a distance is enough to know which one a kart is on. The same goes for glide and water.
- The inside edge of a corner, rough included, must stay closer than the corner's radius, or lanes fold over.
- 768 samples a lap. Change `divisions` and the road meshes have to be rebuilt.

## Changing a layout
```bash
node scripts/layout.mjs docs/layouts/tokyo.json
.claude/skills/build-kart-map/scripts/rebuild-road.sh tokyo
npx vitest run tests/courses/tokyo.test.ts
```
Run `setup-blender.sh` from the same folder once per machine. It installs Blender as a Python module.

## Checking
- `npx vitest run tests/courses/<id>.test.ts` holds a layout and its mesh to the rules in `tests/helpers/course.ts`.
- `node scripts/corridor-qa.mjs <id>` lists anything drawn where a kart has to pass, lap by lap.
- `node scripts/drive-lab.mjs` lets a scripted driver race and reports lap times, crashes and jumps.
- `node scripts/steering-qa.mjs` proves that the kart keeps the direction it was given, on the road and along a wall.
- `node scripts/photo.mjs` takes the pictures. Look at them.

The scripted driver is `scripts/autopilot.mjs`. Older browser checks that only held the throttle down relied on the steering help that is gone. Give them the autopilot before trusting them.
