# AntCarts | Night Run

Eight street racers. Three laps. One midnight circuit. The express lane branches left just past the first elevated crossing. Its 192 m run replaces about 345 m of the main road. Enter left of the dashed line, using the cyan arrows.

## Run locally

Use Node.js 22.18+ and npm. Run `npm ci` and `npm run dev`, then open [the local game](http://127.0.0.1:5174/). For a production build run `npm run build` and `npm run preview`. Use the URL printed by Vite. The static files in `dist/` expect the root of a web server.

The separate Windows release ZIP includes the compiled game. Extract it, run `Play.cmd` and keep the console open. It needs Node.js and a WebGL 2 browser. No npm install, account, or external service is required to race.

| Input | Action |
| --- | --- |
| W / Up | Accelerate |
| A, D / Left, Right | Steer |
| S / Down | Brake and reverse |
| Shift + steering | Charge drift at speed. Release Shift when the bar turns lime. |
| Q / Space | Cycle / use an item |
| Esc / R | Pause / restart |
| Touch | Use the on-screen steering, gas, brake, drift and item buttons |

Road markings are functional. Cyan question marks give items. Yellow C marks pay credits. Lime chevrons give speed. The pink and cyan lights on the barriers trace the racing surface. Avoid striped bollards. Finish before the clock expires to collect a result bonus. A standings entry in metres shows the remaining gap when you crossed the line. Garage purchases and records are stored in this browser at this origin.

## Source guide

- `src/render/course.ts` holds the route, banking, marks and shortcut. `src/game/simulation/deck.ts` projects positions onto the selected route.
- `src/game/simulation/grandPrix.ts` owns drift, ranking, items and records. `src/main.ts` coordinates screens, input, physics, sound and rendering. `window.antcartsDebug()` reports live metrics.
- `src/render/underpass.ts` paints road surfaces, grid boxes, signs, skids and pickups. `world.ts` assembles the city. The `alley` modules supply building details, neon prints and instancing. `toon.ts` and `karts.ts` shade and animate the racers.
- Use `?course=rookie`, `?course=pro`, or `?course=elite` to select a class. Append `&start=1` to skip the menu. Legacy room and random course controls no longer load maps.
- The supplied Blender 5.3 file contains the editable racer and a static snapshot of the circuit layout. In Blender select a scene from the top bar and use F12 for its EEVEE view. The game handles animation, fog, glow cards, HUD and opponents in Three.js. The generator scripts and TypeScript sources remain authoritative for a rebuild.

## Regenerate assets

From the repo root with Blender 5.3 on PATH, run the preview steps in dedicated factory sessions. Review the front, rear and prop renders before exporting. All glTF paths below are local.

```sh
node --experimental-strip-types scripts/map-export.mjs
blender --background --factory-startup --python scripts/kit.py -- build
blender --background --factory-startup --python scripts/map-kit.py -- build
blender --background --factory-startup --python scripts/kit.py -- build --export
blender --background --factory-startup --python scripts/map-kit.py -- build --export
blender --background --factory-startup --python scripts/road.py -- build
npx gltf-transform meshopt build/kit.glb public/assets/karts/roadster.glb --level high
npx gltf-transform meshopt build/alley.glb public/assets/props/alley.glb --level high
npx gltf-transform meshopt build/tokyo.glb public/assets/maps/tokyo.glb --level high
```

## Quality checks

Run `npm run check`, install Chromium once with `npx playwright install chromium`, and start the dev server. In a second terminal run the following. Use `ANTCARTS_URL` to override the local address. The browser scripts use Chromium with D3D11 on Windows.

```powershell
npm run qa:visual
node scripts/tokyo-qa.mjs
$env:FORK='1'
node scripts/tokyo-qa.mjs
$env:MODES='timeout,driver,coast,pro,elite'
node scripts/finish-qa.mjs
node scripts/frame-qa.mjs
$env:UNCAPPED='1'
node scripts/frame-qa.mjs
```

Screenshots and raw reports are in `test-results/`. Only the frame test measures real time. The track and finish scripts accelerate the animation clock and use normal game controls. The garage inventory, procedural effects and item drops can vary across runs.

Read [Production direction](PRODUCTION_BIBLE.md) and [verification notes](QA.md) for design decisions and evidence.
