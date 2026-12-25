# AntCarts | Tab 13

After the last train, Tick flips over a soda can and opens his four-arm welding shop. Pick a driver and a salvaged kart at **Tab 13**, choose a circuit and class, then take on seven rivals. Quick Race uses the current setup. A race lasts three laps, with 215 seconds on the clock.

## Run locally

Use Node.js 22.18+ and npm. Run `npm ci` and `npm run dev`, then open [the local game](http://127.0.0.1:5174/). For a production build run `npm run build` and `npm run preview`. Use the URL printed by Vite. The static files in `dist/` expect the root of a web server.

The separate Windows release ZIP includes the compiled game. Extract it, run `Play.cmd` and keep the console open. It needs Node.js and a WebGL 2 browser. No npm install, account, or external service is required to race.

| Input | Action |
| --- | --- |
| W / Up | Accelerate |
| A, D / Left, Right | Steer |
| S / Down | Brake and reverse |
| Shift + steering | Charge drift at speed. Release Shift when the bar turns lime. |
| Drag the lift | Rotate the live preview |
| Q / Space | Cycle / use an item |
| Esc / R | Pause / restart |
| Touch | Use the on-screen steering, gas, brake, drift and item buttons |

Road markings are functional. Cyan question marks give items. Yellow C marks pay credits. Lime chevrons give speed. The pink and cyan lights on the barriers trace the racing surface. Avoid striped bollards. Finish before the clock expires to collect a result bonus. A standings entry in metres shows the remaining gap when you crossed the line. Shop purchases and class-specific circuit records are stored in this browser at this origin.

## The night shift

- **Midnight Tokyo** runs 1,279 m on a 24 m road. Enter the elevated express shortcut on the left near 660 m. On the last lap FM 88.8 flips the tape. Run over the pink strip left of center for an extra kick.
- **Neon Rooftop Overpass** runs 1,234 m on a 26 m road. Launch over two roof gaps and take the left beam for the high line. On lap three the umbrella tips. Aim for the middle under the spill to boost toward the glass ramp.
- **Metro Driftway** runs 1,374 m on a 28 m road. The canal walls bank up around the outside. Avoid the express in the center tunnel or take the left branch. On the last lap the train takes the right lane.

Vex is balanced, Bruiser trades speed for weight, Phantom leads on top speed and Rebel turns hardest. Drag the lift to inspect the rig. Bigger weight bars mean stronger contact, with no direct speed bonus. Choose Razor GT for balance, Tape Deck 90 for drift, Flint Trike for speed, Clip Rail for acceleration or Staple Jaw for contact.

Prisms shatter when struck and return after four race seconds. Collected stock stays in this browser. Q cycles what you own, Space fires it. Each rival has a single slot.

| Contraband | Function |
| --- | --- |
| Fuse No. 13 | A split birthday candle drives the kart past its limiter for 2.5 s. |
| Watchdog Volt | A charged watch battery homes in on the nearest rival ahead. |
| Ink Blot | Drop a leaking cartridge behind you. It lasts 16 s or one hit. |
| Bass Rupture | A broken speaker sends an 18 m EMP through nearby rivals and incoming orbs. |
| Snap Aegis | The repaired capsule absorbs one hit or rams a rival. It times out after 9 s. |
| Flux Staple | Pull in coins and trigger boost pads from 9 m away. Hold speed through shortcuts for 8 s. |

## Source guide

- `src/render/course.ts` holds the route, banking, marks and shortcut. `src/game/simulation/deck.ts` projects positions onto the selected route.
- `src/game/simulation/grandPrix.ts` owns drift, ranking and records. The active item simulation is in `src/game/simulation/battle.ts` and the grid and tuning live in `roster.ts`. `src/main.ts` coordinates screens, input, physics, sound and rendering. `window.antcartsDebug()` reports live metrics.
- `src/render/underpass.ts` paints road surfaces, grid boxes, signs, skids and pickups. `world.ts` assembles the city. The `alley` modules supply building details, neon prints and instancing. `toon.ts` and `karts.ts` shade and animate the racers.
- Use `?course=rookie`, `?course=pro`, or `?course=elite` to select a class. Append `&start=1` to skip the menu. Use `?garage=1` for the lift or `?track=roof&driver=2&kart=2&course=pro&start=1` for a direct start. Valid tracks are `tokyo`, `roof` and `metro`. Driver and kart indices start at zero.
- The editable Foundry and Maps files accompany the release. Blender holds the meshes, printed textures and variable ink hulls. Three.js assembles the rigs, item effects, fog and chase camera at runtime.

## Regenerate assets

From the repo root with Blender 5.3 on PATH, run the preview steps in dedicated factory sessions. Review the front, rear and prop renders before exporting. All glTF paths below are local.

```sh
node --experimental-strip-types scripts/map-export.mjs tokyo
node --experimental-strip-types scripts/map-export.mjs roof
node --experimental-strip-types scripts/map-export.mjs metro
blender --background --factory-startup --python scripts/foundry.py -- build --blend build/Foundry.blend
blender --background --factory-startup --python scripts/map-kit.py -- build
blender --background --factory-startup --python scripts/foundry.py -- build --export
blender --background --factory-startup --python scripts/map-kit.py -- build --export
blender --background --factory-startup --python scripts/road.py -- build tokyo roof metro
blender --background --factory-startup --python scripts/map-landmarks.py -- build
npx gltf-transform meshopt build/salvage.glb public/assets/props/salvage.glb --level high
npx gltf-transform meshopt build/roof.glb public/assets/maps/roof.glb --level high
npx gltf-transform meshopt build/metro.glb public/assets/maps/metro.glb --level high
npx gltf-transform meshopt build/foundry.glb public/assets/karts/foundry.glb --level high
npx gltf-transform meshopt build/alley.glb public/assets/props/alley.glb --level high
npx gltf-transform meshopt build/tokyo.glb public/assets/maps/tokyo.glb --level high
```

## Quality checks

Run `npm run check`, install Chromium once with `npx playwright install chromium`, and start the dev server. In a second terminal run the following. Use `ANTCARTS_URL` to override the local address. The browser scripts use Chromium with D3D11 on Windows.

```powershell
npm run qa:visual
node scripts/overdrive-qa.mjs
$env:ONLY='fork'
node scripts/overdrive-qa.mjs
Remove-Item Env:ONLY
node scripts/tokyo-qa.mjs
$env:FORK='1'
node scripts/tokyo-qa.mjs
$env:MODES='timeout,driver,coast,pro,elite'
node scripts/finish-qa.mjs
node scripts/frame-qa.mjs
$env:UNCAPPED='1'
node scripts/frame-qa.mjs
```

Screenshots and raw reports are in `test-results/`. Only the frame test measures real time. The Overdrive, track and finish scripts accelerate the animation clock and use normal game controls. The garage inventory, procedural effects and item drops can vary across runs.

Read [Production direction](PRODUCTION_BIBLE.md) and [verification notes](QA.md) for design decisions and evidence.
