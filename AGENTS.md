# AntCarts Agent Rules

These rules apply inside `/home/clark/code/AntCarts`. They extend the workspace-level `../AGENTS.md`.

## How We Work

These are the owner's wishes. They come before everything below.

- Be polite. Very, very polite, to the owner, to each other and to the websites we read.
- **The roads come first.** The layouts of all ten maps get redrawn, the assets are reused. `docs/course-redesign.md` says why and how. Dressing up a road that is no fun to drive is wasted work.
- One map at a time, starting with Midnight Tokyo: a tight street race with tight corners, drifting, big buildings right at the kerb, flashing lights, ramen, karaoke bars and lucky cats with their little arms going up and down. It must not be easy to manoeuvre. Every agent works on the same map. `docs/tokyo-parts.md` keeps the plan for the details, which wait until the road is right.
- Don't rush. The goal is to put the soul of the best kart games into our ant game and make it something special.
- Story first. A map tells a small story over the three laps, and the road, the shortcuts and the giant things along it are built around that story.
- It is supposed to be fun. No ovals, no realistic race tracks, no dull shortcuts.
- The kart goes where the player steers it. Never bring back anything that turns it towards the middle of the road. `node scripts/steering-qa.mjs` proves it.
- Learn technique and style from Mario Kart. Never copy its courses, characters, names, music or art.
- Karts are built from parts that fit every kart, and the parts change speed, handling and acceleration, like in an RPG. Parts and race cards come out of the same earned boxes and have rarities. The owner's words and our plan are in `docs/kart-parts.md` and `docs/race-cards.md`.
- Show the owner pictures of a part before calling it done. Commit and push finished steps so nothing gets lost.

### Skills

What we learned is written down in `.claude/skills`. Read the one that fits before you start.

| Skill | Use it for |
| --- | --- |
| `design-kart-track` | Lap stories, layouts, corners, shortcuts, jumps, the layout checker |
| `build-kart-map` | Road kit, set pieces, scenery, rebuilding road meshes with Blender |
| `kart-course-techniques` | Proven moves from 183 Mario Kart courses, sorted by the moment they solve |
| `kart-game-soul` | Making a moment feel good, and judging honestly whether it does |

`docs/track-engine.md` explains how the road, the laps and the physics fit together. `node scripts/photo.mjs` takes pictures from the driver's seat, of the start, or from a free camera.

## Research-Backed Game Development

- Use current online research before nontrivial gameplay, rendering, physics, browser, asset, or deployment changes.
- Prefer primary sources: Three.js docs and examples, Cannon-es docs/examples, Vite and Vercel docs, glTF and Blender docs, glTF Transform docs, and relevant public GitHub repositories.
- Read the relevant GitHub repository README and source before using a pattern. Do not copy code or assets blindly.
- Check asset licenses before importing models, textures, audio, or code. Prefer original, generated, CC0, MIT-compatible, or clearly licensed assets, and record attribution when needed.
- Include source links in final notes or QA reports when external information materially changes the implementation.
- Do not invent APIs, tuning claims, or engine behavior from model prediction. Verify with docs, source, measurements, tests, and browser screenshots.

Useful starting references for this project:

- Three.js `TubeGeometry` for continuous curve-following geometry.
- Three.js `GLTFLoader` for Blender to GLB/glTF assets.
- Cannon-es for physics primitives and static/dynamic bodies.
- Vite static deployment docs and Vercel Vite docs for production build assumptions.
- `jakesgordon/javascript-racer`, `pakastin/car`, and `SergeyMakeev/ArcadeCarPhysics` for racing-map, drift, and arcade vehicle-control ideas. Treat these as design references, not drop-in code.

## Game Implementation Rules

- Keep `1 Three.js unit = 1 meter`.
- Keep gameplay state outside Three.js meshes. Simulation modules should own race rules, timers, input state, lap/checkpoint state, and speed values.
- Use proven Three.js APIs for rendering structure: `InstancedMesh` for repeated track edge pieces, curve-based geometry for roads/rails/curbs, `GLTFLoader` for shipped models, and post-processing only when it survives visual QA.
- For complex art, use Blender to GLB/glTF. Optimize production assets with glTF Transform before shipping.
- Keep the app Vercel-friendly: static Vite app, no backend, no database, no auth, no WebSockets unless the user explicitly changes scope.
- Preserve the local studio controls and browser-debug hooks when making gameplay changes.

## Visual QA

Every visible, gameplay, camera, HUD, track, shader, material, or asset change must include screenshot-based QA.

Required local pass before saying the work is done:

```bash
npm run check
npm run dev
npm run qa:visual
```

Use `ANTCARTS_URL=http://127.0.0.1:5174/ npm run qa:visual` if the dev server is on a different URL.

The visual QA pass must:

- Capture desktop and mobile screenshots.
- Capture at least one moving/turning state, not only the starting grid.
- Inspect the generated screenshots manually when fixing visual bugs.
- Record screenshot paths and the JSON/Markdown report under `test-results/`.
- Check that HUD elements, the MPH gauge, track edges, minimap checkpoint dots, curbs, props, and car scale are readable and not visually broken.
- Reproduce the user's screenshot angle as closely as practical when fixing a reported visual bug.

Do not claim a visual/gameplay fix is complete without fresh screenshot evidence from the current build.
