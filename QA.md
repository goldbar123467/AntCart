# Skid marks no longer cost anything when nobody slides

27 December 2026. Baseline `5a77b01`.

The skid marks from the previous pass were drawn twice on every frame, with or without marks on the road. Three.js draws a see-through, double-sided mesh as back faces and then front faces, and looks the shader up again for each. They are now one pass and hidden until a kart slides.

| `perf-qa.mjs`, Tokyo, 144 Hz | Before | After |
| --- | ---: | ---: |
| Shader look-ups per frame | 2 | 0 |
| Garbage per frame | 54 KB | 47 KB |
| Mean draws | 68 | 65 |

The race is not seeded, so draws and garbage vary by a few percent. `perf-qa.mjs` now prints the look-ups and names the materials behind them. `npm run check` passes 603 tests. `npm run qa:visual`, `racecraft-qa.mjs` and `finish-qa.mjs` pass. A screenshot confirmed that the marks still show.

Reference: [`renderObject` in three.js](https://github.com/mrdoob/three.js/blob/r176/src/renderers/WebGLRenderer.js) and [`forceSinglePass`](https://github.com/mrdoob/three.js/blob/r176/src/materials/Material.js).

# New racers, mystery boxes, smoother driving and drifting

27 December 2026. Baseline `030d46d`, the build described in the next section. The report asked for a review of smoothness and drifting, clearer mystery boxes with better animation, and cleaner models with less muddy cel shading.

## Models and shading

- Five karts, four drivers, the wings and the propeller are redrawn: a few large shapes, one main color each, ink lines that keep their width with distance. The old ones were near black with thin cyan lines that broke into dots at race distance. The sources are `scripts/racers.py` and `scripts/inkform.py`. The livery textures, their packer and the old accessory script are gone, because nothing uses them.
- Shade is a cooler, richer mix of the same paint instead of near black. Buildings, barriers and tunnels have three flat tones, so corners stay visible.
- The composite pass smooths stair-stepped edges on Medium and High. The garage is drawn with four samples a pixel. The driver icons match the new drivers.
- Blender 5.3.1 ran without a window as the `bpy` module. Its MCP server ran too, with a small host because the add-on refuses to start in background mode. It listed its tools, ran code, built every kart and driver and returned renders. The shipped files were exported by the scripts. The setup was temporary and is not part of this repository.

## Mystery boxes

A box is eight solid corner pieces around a white core, with a shaft of light, a pad on the road and a question mark that always faces the camera. A row runs through six colors. The boxes hop in a wave, burst into chunks when hit and reassemble. The item slot spins like a reel. All boxes of a circuit are two draws.

## Driving

| Seeded races on Tokyo, Metro and Yuzu | Before | After |
| --- | ---: | ---: |
| Peak turn rate, hard drifter | 722°/s | 229°/s |
| Peak turn rate, ordinary driver | 130°/s | 129°/s |
| Largest one-step change of turn rate, hard drifter | 673°/s | 107°/s |
| Largest one-step change of camera turn rate, hard drifter | 450°/s | 73°/s |
| Reversals of speed, ordinary driver | 1.8/s | 0.2/s |

- The edge assist grows over the last 4 m before a rail and has a speed limit. Tapping the keys through a bend no longer brakes. A held throttle survives a pause and a restart. The kart pops over the lip out of the water, where it used to stop dead. It rolls on for 1.1 s after the finish, before the results.
- Item hits cost every victim the same. A Volt warns with **Hop!** or **Roll!**, and a hop or roll at that moment dodges it. Simulated pad and touch players dodged 16 of 20 by tapping.
- Weaving down a straight used to beat clean cornering by far. A drift now charges at a fifth of the rate on a straight. Lap 2 on all ten circuits, against the same driver without drifting: cornering 13.7% → 13.3% faster, weaving 21.5% → 14.3%. Weaving is still slightly ahead, with 19 wall hits against 5. Records and ghosts set by weaving may be out of reach.
- The charge has three stages in sparks and meter, visible during a hop, underwater and during a boost. Holding Shift before a landing no longer spoils it. The slide starts in 200 ms instead of 283 ms.

Six variants of a driver that slides nearly all the time, two trial laps each. Gaps under about 3 s are noise.

| Edge assist | Before | After |
| --- | ---: | ---: |
| Midnight Tokyo | 89.9 s, 37.2 hits | 80.4 s, 2.2 hits |
| Metro Driftway | 94.1 s, 4.5 hits | 93.6 s, 3.8 hits |
| Neon Rooftop | 80.2 s, 3.0 hits | 81.1 s, 1.0 hits |

These compare whole builds, before the new charge rule. That rule makes this driver slower on purpose, because it slides on straights. Drivers who drift in bends still gain 9% to 15% over three laps.

## Drawing

| Shaded per pixel, seven places per circuit | Before | After |
| --- | ---: | ---: |
| Midnight Tokyo | 2.81 | 2.00 |
| Neon Rooftop | 2.18 | 1.46 |
| Maki Switch | 2.15 | 1.75 |
| Mean of all ten | 1.81 | 1.56 |

1.00 means that nothing was painted and then covered. `scripts/overdraw-qa.mjs` counts it exactly, so it does not depend on the machine.

| `perf-qa.mjs`, 144 Hz | Mean draws | Mean triangles |
| --- | ---: | ---: |
| Midnight Tokyo | 66 → 68 | 434k → 367k |
| Metro Driftway | 61 → 62 | 262k → 166k |

These two races are not seeded, so repeats differ by a few percent.

- Ten circuits, 60 s each: no texture, shader or buffer was created during a race.
- Main thread over full races on Tokyo, Metro and Syrup Avalanche: median 0.6 ms, 99th percentile 1.6 ms, worst 8.9 ms on this container.
- Edge smoothing made the composite pass about 1.7 times as expensive in software rendering. It is off on Low. If Medium is slower on a real graphics card, look there first.

## Checks and limits

- `npm run check` passes 602 tests, TypeScript and the build. `npm run qa:visual` passes on desktop and mobile, and its screenshots were inspected.
- These scripts passed: pad, finish, cup (Midnight Pirate), trial (Tokyo and Syrup Avalanche, desktop and mobile), touch, trail, racecraft, racecraft-fork, campaign-retry and campaign-stale-finish. GPU drawing was skipped, except in the pad script, and two notices of the software driver were filtered.
- `scripts/cull-qa.mjs`: at most 101 of 129,600 pixels differed, as faint shifts along distant edges in Tokyo. Elsewhere at most 12.
- Real FPS, real phones and pads, sound and human feel remain untested here. Use **F3** on the target PC.

## Implementation references

- Models and shading: [Guilty Gear Xrd art style](https://gdcvault.com/play/1022031/GuiltyGearXrd-s-Art-Style-The) and [slides](https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf), [outline width](https://github.com/Delt06/urp-toon-shader/wiki/Outline), [FXAA](https://gist.github.com/kosua20/0c506b81b3812ac900048059d2383126), [Blender Mesh API](https://docs.blender.org/api/5.3/bpy.types.Mesh.html). Multisampled targets were read in the installed r176 source, `WebGLTextures.js`.
- Boxes: [MDN on animation cost](https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/performance/guides/animation_performance_and_frame_rate/index.md), [easing functions](https://raw.githubusercontent.com/ai/easings.net/master/src/easings/easingsFunctions.ts).
- Drifting: SuperTuxKart [skidding.cpp](https://raw.githubusercontent.com/supertuxkart/stk-code/master/src/karts/skidding.cpp) and [kart_characteristics.xml](https://raw.githubusercontent.com/supertuxkart/stk-code/master/data/kart_characteristics.xml), for stage times and feedback. No code was copied.
- Smoothness: [50 camera mistakes](https://gdcvault.com/play/1020460/50-Camera), [ArcadeCarPhysics](https://github.com/SergeyMakeev/ArcadeCarPhysics).
- Items: [Sega on items in CrossWorlds](https://www.nintendolife.com/news/2025/06/sega-knows-you-hate-mario-karts-blue-shells), [items that were cut](https://www.gamesradar.com/games/sonic-the-hedgehog/veteran-sonic-producer-says-sonic-racing-crossworlds-team-completely-removed-items-from-the-game-if-they-were-too-stressful-or-let-players-win-all-the-time).
- Overdraw: [trimmed particles](https://realtimecollisiondetection.net/blog/?p=91), [Imagination](https://docs.imgtec.com/performance-guides/graphics-recommendations/html/topics/optimal-particle-rendering-on-powervr.html).

# Less hidden drawing, gamepads and fairer walls

27 December 2026. Baseline `15530c6`, the build described in the next section.

## Drawing

Three sorts opaque meshes by material number before distance, so in practice the sky and the water were painted across the whole screen first and then covered. Drawing the finished picture a second time over itself showed that 21% to 43% of the world's shading was hidden. `src/render/drawOrder.ts` now draws from the kart outwards and the sky last. Street ranges are also drawn nearest first.

`scripts/draw-cost.mjs`, High preset at 1920x1080, three places per circuit, two runs per build taken in turn. The times come from software rendering, where they follow the number of shaded pixels. Only the change means anything, and a real GPU will differ.

| Circuit | Whole frame | World pass |
| --- | ---: | ---: |
| Syrup Avalanche (ice) | -28% | -35% |
| Misprint Mile (press) | -27% | -34% |
| Riptide Tilt (tilt) | -26% | -33% |
| Spindle Riot (loom) | -25% | -31% |
| Yuzu Breakwater (yuzu) | -18% | -24% |
| Maki Switch (maki) | -16% | -20% |
| Koi Kiln Springs (onsen) | -15% | -20% |
| Neon Rooftop (roof) | -6% | -8% |
| Metro Driftway (metro) | -6% | -9% |
| Midnight Tokyo (tokyo) | no gain (+3%, within noise) | +4%, within noise |
| All ten | -17% | -21% |

- The water tank copies the whole picture before it is drawn. That also happened when its glass had faded to nothing 132 m away. On the eight circuits measured, frames with a copy fell from 47-63% to 21-43% of the first lap.
- Every comic call-out repainted one canvas and uploaded it with its mip levels in the middle of a corner. Each one is now printed once behind the loading screen. `tests/comicPanels.test.ts` fails if a new call-out is left out.
- Ten circuits at 144 Hz: no texture, shader or buffer was created during the race.

## Driving

- A wall costs speed by how hard it is met: about 7% for a brush, 40% head on. It was a flat 32%. On the narrow shortcut it is 20% to 56%, instead of a flat 56%. Light touches no longer freeze the picture or throw away a drift charge. In two Tokyo races with a driver that steers into the barriers, the mean loss per hit fell from 10.0 to 8.2 m/s.
- The brake works during a boost. It used to do nothing until the boost ran out.
- With no wall touched and no braking in a boost, seeded races gave identical times on both builds, so nothing else about the handling moved.
- Gamepads with the standard layout work in the race and in the menus, with rumble. Settings toggles now show keyboard focus. They had no focus mark at all.

## Checks and limits

- `npm run check` passes 581 tests, TypeScript and the build. `npm run qa:visual` passes on desktop and mobile, and its screenshots were inspected.
- `scripts/cull-qa.mjs` compared 60 frozen frames with the old order, all streets and all glass drawn. At most 91 of 129,600 pixels differed, as specks on distant faces that lie in the same plane.
- `scripts/pad-qa.mjs` drives with a simulated pad. No real controller was tested, and neither were Safari and Firefox.
- A gamepad button does not unlock sound in the browser. Until the first click or key the game may stay silent.
- Main thread over a full race on Tokyo and Syrup Avalanche: median 0.8 ms, 99th percentile 2.3 ms, worst 9.6 ms on this container. Real FPS on a graphics card remains unmeasured here. Use **F3** on the target PC.

## Implementation references

- Draw order: [Cesium on depth and draw order](https://cesium.com/blog/2015/05/14/graphics-tech-in-cesium/), [WebGL2 Fundamentals on skyboxes](https://webgl2fundamentals.org/webgl/lessons/webgl-skybox.html), [Khronos wiki on skyboxes](https://wikis.khronos.org/opengl/Skybox), [three.js forum on depth tests](https://discourse.threejs.org/t/is-three-js-cheating-with-depth-test/55026). The sorting rule was read in the installed r176 source, `WebGLRenderLists.js`.
- Gamepads: [web.dev](https://web.dev/articles/gamepad), [MDN controls guide](https://developer.mozilla.org/en-US/docs/Games/Techniques/Controls_Gamepad_API), [MDN Gamepad](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad).

# Smooth running verification

26 December 2026. Baseline `c72f68f`. The report was heavy lag on a fast PC. An earlier RTX 5070 repeat below averaged 60 FPS at 60 Hz, so raw GPU speed was not the likely cause. Two faults were: motion that ignored any refresh rate above 60 Hz, and GPU uploads in the middle of a race.

## Before and after

Counted with `scripts/perf-qa.mjs` in Chromium on an exact clock, High preset, throttle held. The same script ran against both builds.

| Measure | Tokyo 144 Hz | Riptide Tilt 240 Hz | Metro 60 Hz |
| --- | ---: | ---: | ---: |
| Frames that repeat the last position | 58.6% → 0.5% | 75.0% → 0% | 0.3% → 0.3% |
| Camera to kart jitter per frame | 175 → 1.8 mm | 144 → 0.4 mm | 6.5 → 5.1 mm |
| Largest index upload in one frame | 439 → 0 KB | 590 → 0 KB | 88 → 0 KB |
| Buffers first created during the race | 82 → 0 | 35 → 0 | 106 → 0 |
| Shaders compiled during the race | 0 → 0 | 0 → 0 | 1 → 0 |
| Mean triangles | 474k → 423k | 323k → 294k | 289k → 262k |
| Mean draws | 55 → 68 | 40 → 50 | 44 → 59 |

The few remaining repeated frames match the 44 ms hit stops, which are part of the game. Draws rise because one street batch is now drawn as up to five ranges.

## What changed

- The race still steps at 60 Hz. `src/render/smoothing.ts` draws karts and camera between the last two steps and puts the simulated poses back afterwards. Shots, waves, scenery and the ghost follow the same clock. The picture trails the simulation by up to one step, 16.7 ms.
- `src/render/sectors.ts` sorts each street batch once at load and picks ranges per frame. It used to rewrite and upload the visible indices when the view changed.
- `src/render/warmup.ts` draws the whole scene once into a single pixel behind the loading screen. `compileAsync` builds programs but uploads nothing.
- Three r176 keeps the last material's precision for every program built after it. One `mediump` lens shader made part of the scene compile twice. The lens shaders now state precision in their own source.
- Every circuit shared a material between instanced and plain meshes, so Three rebuilt its shader key on every switch. Instanced meshes now have a twin.
- Changing the internal resolution moves a viewport instead of reallocating the buffers.

## Driving

Scripted drivers from `scripts/drive-lab.mjs`. They are crude and items are random, so read them only as a comparison between builds.

| Tokyo, one lap | Lap | Time below 21 m/s |
| --- | ---: | ---: |
| Never steers | 54.8 → 52.0 s | 34% → 7% |
| Keeps the middle | 53.1 → 51.7 s | 14% → 5% |
| Outer third of the road | 71.4 → 53.7 s | 58% → 8% |
| Drifts through bends | 49.1 → 51.1 s | 3% → 12% |

| Three laps, drifting through bends | Race | Place |
| --- | ---: | ---: |
| Tokyo, two runs | 151.1, 152.7 → 136.9, 137.5 s | 6, 7 → 3, 4 |
| Neon Rooftop, one run before and two after | 140.2 → 127.2, 129.3 s | 3 → 1, 3 |
| Yuzu Breakwater | 154.9 → 149.6 s | 3 → 1 |
| Koi Kiln Springs | 163.3 → 139.5 s | 4 → 1 |
| Riptide Tilt | 163.0 → 145.6 s | 6 → 2 |

The single drifting lap was slower on the new build. The three lap races were faster on all five circuits tried, so that lap is probably noise, but it was not repeated.

A driver who keeps the middle and never drifts gains less. In Tokyo that driver went from 151.7 s and seventh to 141.6 s and fifth. After two laps on Riptide Tilt the mean fell from 110.7 to 104.6 s over three runs each. Metro was level at 112.9 and 112.6 s over two runs each. Single runs differ by up to 9 s, and one earlier Tilt race on the final build was 7 s slower than its baseline.

Drag used to begin 5.5 m from the centre with nothing painted there. Boosts ended by dropping from 42 to 28 m/s in one step.

## Checks and limits

- `npm run check` passes 570 tests, TypeScript and the build. `npm run qa:visual` passes on desktop and mobile, and its screenshots were inspected.
- `scripts/cull-qa.mjs` drew 70 frozen frames across all ten circuits with street culling on and off. No pixel differed visibly (limit 24 of 765 summed over RGB), and no page error appeared.
- All of this ran in a container with software rendering. Real FPS, real GPU frame times, G-Sync and FreeSync, Safari and Firefox are untested. Use **F3** on the target PC, where MAX shows the worst frame.

## Implementation references

- [Fix Your Timestep](https://gafferongames.com/post/fix_your_timestep/) and [fixed timestep notes](https://jakubtomsu.github.io/posts/fixed_timestep_without_interpolation) for drawing between steps.
- [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) and [Firefox bug 984783](https://bugzilla.mozilla.org/show_bug.cgi?id=984783) on the cost of changing index buffers.
- Three.js forum on [first render lag](https://discourse.threejs.org/t/reduce-first-render-lag-renderer-compileasync-is-not-doing-anything/86191) and [stalls when an object comes into view](https://discourse.threejs.org/t/framedrop-when-object-appears-in-view/6177). The precision and shared material behaviour was read in the installed r176 source, `WebGLPrograms.js` and `WebGLRenderer.js`.
- web.dev on [style recalculation](https://web.dev/articles/reduce-the-scope-and-complexity-of-style-calculations).

# AntCarts | Pocket edition verification

25 December 2026. Baseline `dc537a0`. The release adds simultaneous steering, drifting and item use, glider pitch and launch tricks, automatic gas on touch, split arrows, vibration where supported, tiered rendering and a live performance meter. Use **Pause → Graphics** for quality. **Live stats** or **F3** shows FPS, frame time, draw calls, triangles, current tier and internal scale.

## Timed comparison

These runs used Windows with an NVIDIA RTX 5070. Chromium 148 used D3D11 and DevTools CPU throttling. The mobile profiles change viewport, touch capability and screen density. Throttling the host CPU does not emulate a phone GPU, a Chromebook integrated GPU, mobile thermals or a specific SoC. The WebKit row uses Playwright WebKit 26.4 on Windows. Actual Safari and physical devices remain untested. The timing runs preceded the final CSS adjustments to achievement and map placement.

| Profile | CPU slowdown | Tier | Mean draws before → after | Peak draws before → after | FPS before → after | New P95 frame time |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| Android 800 × 360, DPR 2.5 | 4× | Medium | 584.3 → 45.9 | 870 → 50 | 59.5 → 60.0 | 16.8 ms |
| iPhone 844 × 390, DPR 3 | 2× | Medium | 585.4 → 45.9 | 870 → 50 | 60.0 → 60.0 | 16.8 ms |
| Tablet 1024 × 768, DPR 2 | 2× | Medium | 571.8 → 45.6 | 836 → 50 | 60.0 → 60.0 | 16.8 ms |
| Chromebook 1366 × 768 | 4× | High | 573.5 → 56.7 | 866 → 61 | 54.9 → 59.6 | 16.7 ms |
| Desktop 1600 × 900 | 1× | High | 581.6 → 56.7 | 867 → 61 | 60.0 → 55.6 | 16.8 ms |
| WebKit 844 × 390, DPR 3 | 1× | Low | 598.4 → 45.9 | 870 → 50 | 22.0 → 26.0 | 44.0 ms |

A 283 ms interval pulled down the desktop mean. An isolated repeat averaged 60.0 FPS and peaked at 61 draws, with a worst frame of 16.8 ms. The cause of the first stall is unknown. Installed Chrome 159 averaged 57.1 FPS on both phone profiles, with 50 peak calls and 17.6 ms P95. The new browser runs logged zero page or console errors. The old WebKit build reported two errors involving unavailable audio. WebKit remains below 30 FPS even with internal scale at 81.25% by the last measured frame. A shorter fog distance saved about 1 FPS in a separate trial and compromised sightlines, so it was left out.

The Android profile reached the ready state in 3.75 seconds versus 3.16 seconds in the baseline. The desktop measurement was 1.47 seconds versus 1.56 seconds. These are single localhost observations including decode, assembly and compilation. Network download performance and sustained thermal behavior are unknown.

## Memory and lifetime

After explicit collection through CDP, Android JavaScript heap in use fell from **26.1 to 22.5 MiB**. Backing storage rose from **16.4 to 21.0 MiB**. The sum rose from 42.55 to 43.50 MiB. Desktop heap plus backing storage went from 42.52 to 44.80 MiB. Merging geometry trades additional typed buffers for fewer submissions. Neither metric measures GPU VRAM or total process memory.

The route test runs three cycles from the garage to Tokyo, back to the garage, on to Rooftop, back, then into Rooftop again without a navigation and back again. Track changes use a fresh document. The extra visit tests same-document resource disposal. All six returns showed 13 geometries, 3 textures, 9 programs, one document and 89 listeners. After track changes the collected JS heap was 24.15, 24.01 and 24.04 MiB. After in-document reentry it was 24.38, 24.28 and 24.25 MiB. Backing storage stayed around 19.75 MiB. No sustained growth appeared in this sample. This test cannot prove freedom from all leaks or garbage collection pauses.

## Driving and visual checks

- The project check passed 213 tests across 43 files, TypeScript and the Vite production build. The dev server visual test passed on desktop and mobile, including turns and pause screens.
- Chromium received three simultaneous contacts via the DevTools touch API. The Low preset reported 0.915 steering input, active drift, one fired item and 49 calls at capture. Releasing and cancelling cleared steering, pitch, brake and drift. Scroll stayed at zero and viewport scale remained 1.
- Checked 48 px minimum action targets and 20 px edge clearance at 800 × 360. Verified split buttons, manual quality, live meters, orientation suspension and resumption, pitch, a trick landing and a submerged drift. A new check keeps the achievement title below the speedometer during a boost. Actual vibration and system-level swipe arbitration need physical devices.
- Accelerated lap tests crossed the ramp, landing, submerged stretch and exit on each circuit with clean landings and no page or console errors. The extracted release recorded **63 / 57 / 48** peak calls on Tokyo / Rooftop / Metro at High. The touch run recorded **60 / 45 / 45** at Medium. The draw budget held in all samples. The scripts cover specific routes and loadouts.
- Low and Medium screenshots retain the ink outlines, sharp cyan rim, clear track edges and colored shadow blocks. Darkness at distance and the softer Low image are visible costs. The half-resolution glow target feeds a single final pass for water, caustics, speedlines and bloom. Low and Medium use an instanced contact shadow pass, which still costs a draw.
- All eight GLBs use Meshopt. Racers are painted by shape and vertex color, with no livery texture. The historic Roadster uses embedded KTX2 images. Generated road and sign textures remain canvas atlases capped to 1024 or 2048. The UI logo is WebP. The Basis worker is disposed after loading. The racing meshes retain the reversed hull faces inside the rigid batch.

## How to repeat the measurements

Use the production preview. Run `node scripts/device-qa.mjs pocket` with `ANTCARTS_URL` set to the preview root including the final slash. To repeat with installed Chrome, set `CHANNEL=chrome` and `DEVICES=android,iphone`, then use `node scripts/device-qa.mjs chrome`. Use the same script against the pre-change build with label `before`. Run each browser alone. The other regression tests can accelerate the animation clock and are unsuitable for frame-rate comparisons.

The harness seeds the race, holds W and samples consecutive browser animation callbacks during the first 7.5 simulated seconds of Tokyo after countdown. It counts WebGL draw commands independently. The old renderer reset its counters between passes. The new on-screen meter resets once per frame so its count includes shadows and both post passes. The benchmark takes a separate screenshot and tests central image variation. This caught a blank composited WebKit canvas that a WebGL pixel read missed.

Use `node scripts/touch-qa.mjs` for the instrumented touch sequence, `node scripts/route-memory.mjs` for route changes and `node scripts/surface-qa.mjs` for a race on each course. Repeat the last test with `MOBILE=1`. Screenshots and JSON appear in `test-results`.

## Implementation references

MDN documents [multitouch state](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Multi-touch_interaction), [pointer capture](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture) and [vibration availability](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate). The renderer uses the Three.js [frame counters](https://threejs.org/docs/pages/WebGLRenderer.html), [resource cleanup guidance](https://threejs.org/manual/en/how-to-dispose-of-objects.html) and [KTX2 transcoder](https://threejs.org/docs/pages/KTX2Loader.html). The [loader source](https://github.com/mrdoob/three.js/blob/r176/examples/jsm/loaders/KTX2Loader.js) informed worker lifetime. See [Playwright emulation](https://playwright.dev/docs/emulation) for the scope of browser profiles.

---

# AntCarts / Flight and water verification

25 December 2026. Windows, Chromium 148.0.7778.96, ANGLE D3D11, RTX 5070. This update combines the five-kart rig in `c18ef37` and three circuits in `d9f3a2c` with the live simulation, visuals and audio.

## What to try

Hold **W** into the ramp. Take the first steam ring just left of center. Steer **D** and briefly add **Shift** or **↑**. Release both before touchdown, keeping W held. The right deck pays 1.65 s of turbo on a clean landing. Neutral pitch on the main line earns 0.62 s. Use **S** or **↓** to dive. Underwater, hold **Shift** through a turn, then release and tap **E** for a higher hop. Touch controls adapt at each transition.

| Circuit | Road width | Takeoff to landing | Water entry to exit | Key sightline |
| --- | ---: | ---: | ---: | --- |
| Tokyo | 24 m | 380 to 500 m | 1,027 to 1,195 m | Market stalls below the awning |
| Rooftop | 26 m | 133 to 248 m | 856 to 1,039 m | Offset rings and refracted skyline |
| Metro | 28 m | 1,111 to 1,237 m | 266 to 467 m | Crossing trains below the vent |

Distances are rounded horizontal spline metres. Each `public/assets/maps/<track>/track_data.json` supplies one `GLIDER_RAMP`, two `UPDRAFT_RING` entries and one `WATER_VOLUME`, including transforms and world bounds. Along-route and lateral tests isolate crossings at different elevations. The game runs a 60 Hz fixed simulation. The authored crossing arc keeps slow racers in the course, with speed, attitude and updrafts controlling lift above it. A raised landing adds 5.2 m. Tokyo preserves the existing centerline, so the 21 m climb follows a banked half-turn into the awning ramp. Metro's cross-track trains are scenery. Its tunnel train remains a collision hazard.

## Checks and limits

- `npm run check` passed all 199 tests in 40 files, TypeScript and a production Vite build. The new tests cover propeller and wing deployment, jump height, trim at three update rates, hard landings, trigger alignment, branch isolation, upper-deck clearance and weapon separation.
- The rig was reopened in Blender 5.3. It has 20 articulated panels, five propellers and six packed images. The Meshopt GLB loaded in Chromium. The rig pass covered every driver and chassis combination, including partial deployment. The wings unfold and retract in 15 ticks. The prop extends in six. The three new Sound effects are wing lock, thermal and water entry.
- `npm run dev` and `npm run qa:visual` passed. Inspected the desktop and mobile turning views in `test-results/visual-qa-2026-12-25T10-26-55-850Z-*.jpg`. On mobile the touch layout leaves the kart and flight corridor clear. The six-button water row fits at 390 px. Tests used touch emulation on a desktop GPU.
- Unpacked the release and ran its Node launcher. `scripts/surface-qa.mjs` drove each course from the grid through lap one. The production preview also passed all three with the high-deck steering sequence and all three via touch input. All nine runs had one launch, one clean touchdown, one submersion and one exit. No console warnings, errors, failed HTTP requests or page exceptions were reported. In those nine runs the camera stayed at least 1.80 m above the reference deck. In the separate real-time benchmark the minimum was 1.68 m. Kart clearance never went below zero. No fall-through or camera occlusion was visible in the reviewed shots. These checks cannot rule out every possible approach to a wall or prop.
- `scripts/overdrive-qa.mjs` completed the garage, item and final-lap regression. All three races finished. Opponents fired 69 items in Tokyo, 86 on Rooftop and 99 in Metro. This harness seeds stock and randomness. Both scripted race checks accelerate the animation clock. Frame timing was tested separately.

## Real-time frame timing

`scripts/surface-frames.mjs` held W through a full lap on each production circuit with seven rivals, using natural animation timestamps at 1600 × 900. No time acceleration or screenshot capture was active. Frame rate limiting and vertical sync were disabled in headless Chromium. FPS measures animation callbacks. A display may present fewer frames. The minimum is the lowest count in a sliding one-second window. The last column counts individual intervals over 16.67 ms.

| Circuit | Road FPS | Air FPS | Water FPS | Lap average | Min 1 s | p99 ms | Worst ms | Over budget |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Tokyo | 601.6 | 606.1 | 608.8 | 602.9 | 334 | 3.1 | 18.9 | 1 / 34477 |
| Rooftop | 605.2 | 656.6 | 738.7 | 629.2 | 370 | 3.1 | 17.7 | 1 / 33081 |
| Metro | 709.5 | 763.5 | 664.4 | 708.5 | 457 | 2.5 | 13.7 | 0 / 46337 |

The first pass measured 36.2 ms and 36.4 ms road frames in Tokyo and Rooftop. With shader compilation moved into loading, those peaks measured 18.9 ms and 17.7 ms. These are separate runs with live opponent behavior, so the measurements cannot isolate a single cause. Every one-second window cleared 60 callbacks. Across all three laps, 2 of 113,895 intervals exceeded the individual frame budget. Both overruns occurred on road. The longest flight interval was 11.1 ms and the longest underwater interval was 12.8 ms. The strict uninterrupted 60 FPS target was missed.

## Engineering references

The implementation uses [Three.js shader hooks and uniforms](https://threejs.org/docs/pages/ShaderMaterial.html), [mesh instancing](https://threejs.org/docs/pages/InstancedMesh.html) and [renderer compilation](https://threejs.org/docs/pages/WebGLRenderer.html), checked against the [r176 renderer source](https://github.com/mrdoob/three.js/blob/r176/src/renderers/WebGLRenderer.js). The motor bus ramps its low-pass filter to 485 Hz and raises the low shelf 8 dB during immersion using [BiquadFilterNode](https://developer.mozilla.org/en-US/docs/Web/API/BiquadFilterNode) and [AudioParam.setTargetAtTime](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/setTargetAtTime). The glider uses the speed-squared dependence in the [NASA lift equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation/) as an arcade control term. Coefficients were tuned for the route.

---

# Tab 13 verification

25 December 2026. Windows, Node 22.23.2, Chromium 148.0.7778.96 and ANGLE D3D11 on an NVIDIA RTX 5070. This release adds the courses from `ded7a80` and modular foundry from `8ad174a` to the existing Tokyo game.

## Release checks

- `npm run check` passed 172 tests in 38 files, TypeScript and the production Vite build. New tests cover all 20 tune profiles, complete grids, paid inventory conversion, combat, recovery, branch isolation and off-center fork entry.
- `npm run dev` and `npm run qa:visual` passed with the 1365 × 768 desktop and 390 × 844 touch-emulated layouts. Inspected the moving HUD and menu captures in `test-results/visual-qa-2026-12-25T10-05-52-172Z-*.jpg`. A physical phone was not tested.
- Unpacked the playable ZIP, started its included Node launcher and ran `scripts/overdrive-qa.mjs` against that copy. All 20 preview combinations drew, both hidden shop responses fired, and choosing Rebel with Tape Deck 90 launched Rooftop from Tab 13. All six items activated in gameplay. The test seeds shop stock and randomness for repeatability. On-track pickups and AI use run through the live game.
- Three complete three-lap runs finished with zero page errors, console errors, warnings or failed HTTP requests in the capture harness. The test uses normal keyboard events with five fixed steps per render. It is a functionality check. It does not measure rendering speed or player skill.
- `ONLY=fork` confirmed entry and rejoin on all three routes using left steering. During testing, a driver at the inside edge could briefly project behind the start of the angled branch. The corrected transition preserves forward progress through the overlapping road mouths and still allows reversing out. Tokyo also passed both `tokyo-qa.mjs` routes. A steered Tokyo finish and a stationary timeout passed the standings, restart and grid checks.
- Blender assets include the four drivers, five chassis, Tick, the question prism, six power-ups and three colony landmarks. The final roster GLB is 2,088,588 bytes. Its validation reported no warnings or errors. The reopened Foundry contains 66 variable-weight inverted hull modifiers. The can shell, lift, animated ink panels, weather, HUD and gameplay effects are composed at runtime.

| Circuit | Width | Peak centerline bank | Test finish | Player pickups | Rival item uses |
| --- | ---: | ---: | ---: | ---: | ---: |
| Midnight Tokyo | 24 m | 22° | 174.48 s | 6 | 70 |
| Neon Rooftop | 26 m | 23° | 155.63 s | 11 | 97 |
| Metro Driftway | 28 m | 19° | 181.08 s | 9 | 96 |

The rooftop glass ramp capture reached 3.90 m of scripted jump height. Vertical motion follows the course profile, including the two jumps. Vehicles use a fixed 60 Hz steering simulation and road projection with Cannon chassis contacts. Rivals follow lane targets. The train follows the same timed position and branch as its hit test. The Metro run logged 22 train hits across the field. Balance against human players remains untested.

## Rendering

Three separate 30 s runs of `scripts/frame-qa.mjs` in the production preview used real animation timestamps at 1600 × 900 with GPU acceleration, VSync off and frame limiting disabled. The measurements cover the opening 598–648 m, taken before the final fork overlap correction and pause label update. The simulation still advances in 1/60 s steps. FPS here describes browser callbacks with rendering enabled, independent of monitor refresh.

| Track | Mean FPS | p95 frame | p99 frame | Worst | Frames above 16.81 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tokyo | 557.0 | 2.5 ms | 3.0 ms | 18.8 ms | 2 / 16,709 |
| Rooftop | 517.6 | 2.7 ms | 3.3 ms | 19.9 ms | 1 / 15,529 |
| Metro | 601.8 | 2.4 ms | 2.9 ms | 18.8 ms | 1 / 18,054 |

All three reports had empty error lists. Four intervals exceeded 16.81 ms. A sustained 60 FPS floor across every frame, device and course section is unverified. See `test-results/frames-*-uncapped.json`, `test-results/overdrive/{run,fork}.json` and the corresponding screenshots.

## Review notes

The first built route chunk depended on the still-loading entry module. Production testing caught the resulting startup wait and the world now imports its route builder statically. The garage was reframed to keep Tick clear of the kart and the stat bars clear of the lift. The item slot moved clear of the rear tires, and the award banner leaves space for Pause.

Rendering references included the [Three.js renderer](https://threejs.org/docs/pages/WebGLRenderer.html), [object transforms](https://threejs.org/docs/pages/Object3D.html) and [level of detail](https://threejs.org/docs/pages/LOD.html). The [Cannon-es repository](https://github.com/pmndrs/cannon-es) and [body implementation](https://github.com/pmndrs/cannon-es/blob/master/src/objects/Body.ts) informed the mass update and kinematic contact review. [MDN stereo panning](https://developer.mozilla.org/en-US/docs/Web/API/StereoPannerNode/pan) informed positional cue handling. Original item and train cues were generated with Sound and compressed locally. Earlier production notes follow.

# Night Run verification

24 December 2026, local time. Windows, Node 22.23.2, Blender 5.3.1, Chromium 148.0.7778.96, NVIDIA RTX 5070 with ANGLE D3D11. Final game revision `9265ae3` on `overdrive`. The original [AntCart repository](https://github.com/goldbar123467/AntCart) was cloned at `8704fd0`. The [Astra workflow repository](https://github.com/51bodila/101-percent-of-astra-6.3) at `9a169a7` informed the specification, motion review and verification workflow.

## What ran

- `npm run check` passed all 159 tests across 37 files, TypeScript and the Vite production build. Tests for the retired room and curb implementation were replaced with coverage of the exported GLB channels, ink hulls, start lanes, bank alignment, crossing, shortcut and merge.
- `npm run dev` and `npm run qa:visual` passed in Chromium at 1365 × 768 and a touch-emulated 390 × 844 viewport. Reviewed the title, settings, left turn and pause screens. No page or console errors in the final report. A physical phone was not tested.
- `gltf-transform validate` reported zero errors and zero warnings for the street racer, Tokyo road and alley prop GLBs. The Blender file was reopened in a separate factory session. Both scenes rendered with packed textures. The same-angle comparison shows the first glossy Blender design beside the new racer. The low front and rear drift images are dedicated studio views.
- The extracted release ran from the bundled Node launcher on loopback. Toggled shadows twice, selected Elite, accelerated past the line, paused, quit and opened the garage. No recorded browser warning, error or failed HTTP request.

## Camera and geometry checks

Screens under `test-results/tokyo/` come from the actual renderer. The camera follows keyboard driving. For reproducible views, the capture script advances the animation clock at five simulation steps per render and holds it for screenshots. It never sets the car transform or checkpoint state.

| View | Observation |
| --- | --- |
| Grid | Four front-row centres at −7.5, −2.5, 2.5, 7.5 m across a 24 m road. The 1.864 m kart leaves 3.136 m between adjacent front-row bodies. The next row is staggered to protect sightlines. |
| Underpass and bridge | Lower route at ground level, upper at 15 m. A local segment search keeps the decks separate at matching XZ coordinates. |
| Bank and boost | At 285 m, 22° banking and 0.83 drift charge. At 297 m, 39.3 m/s under boost. The inside curb remains readable under the overhead beams. |
| Upper and descent | The 8.3 m express climbs to 20 m, passes a trussed radio mast and rejoins at grade. The original ramp penetrated the bank. It was reshaped and both paths were driven to lap two. |
| Limits | The road length of 1,279.47 m is measured in plan view. The collision model uses analytic road bounds with Cannon kart contacts. The exported simplified collider is available separately inside the road GLB. Rivals follow the main path. Street reflections and light halos are stylized surface art. |

## Complete race checks

The finish script drives with keyboard events, a faster test clock and no frame-rate cap. These are single runs. Random item drops and steering timing affect results. All five scenarios reached results and standings, returned through race class selection and restarted. The final run recorded zero browser warnings, page errors or failed HTTP requests.

| Scenario | Finish | Result |
| --- | ---: | --- |
| Rookie, throttle only | 167.58 s | 7th |
| Rookie, steering and drift | 151.73 s | 1st |
| Pro, steering and drift | 131.02 s | 1st |
| Elite, steering and drift | 147.68 s | 4th |
| No input | 215.00 s | Timeout, zero points and credits, remained at −17 m |

The first timeout run exposed a kinematic rival pushing a stationary kart across scoring gates. Rivals now pass around a stopped driver. The test asserts the grid position to 10 cm. Stereo panning was normalized to the wider road and clamped. Short landscape result cards now keep all actions visible. The tests check both cards for overflow.

## Frame pacing

Real-time production runs, 1600 × 900, default dynamic shadows, first 698 m of racing including a drift and the overpass. The frame test measures requestAnimationFrame timestamps. No synthetic clock or screenshots were used during measurement.

| Run | Frames | Mean FPS | Median | p95 | p99 | Worst |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Default, 30.016 s | 1,801 | 60.00 | 16.7 ms | 16.7 ms | 16.8 ms | 16.8 ms |
| Uncapped, 30.003 s | 11,783 | 392.72 | 2.0 ms | 6.0 ms | 9.8 ms | 21.5 ms |

The default final pass held the 60 Hz cadence. An earlier pre-final default run averaged 44.14 FPS with a 2.52 s worst interval. Its cause was not isolated. The uncapped result measures browser callback throughput. Five intervals exceeded 16.81 ms. These measurements cannot guarantee uninterrupted pacing through a whole race or on different hardware.

## Implementation references

- [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) and [glTF Transform CLI](https://gltf-transform.dev/cli) for the Meshopt asset pipeline.
- [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) for repeated street furniture, and [the pinned r176 Lambert shader](https://github.com/mrdoob/three.js/blob/r176/src/renderers/shaders/ShaderLib/meshlambert.glsl.js) for the cel-lighting hook.
- [Cannon-es vehicle example](https://github.com/pmndrs/cannon-es/blob/master/examples/rigid_vehicle.html) and [Fix Your Timestep](https://gafferongames.com/post/fix_your_timestep/) informed the physics and simulation review.
- Barlow fonts retain their OFL files in `public/assets/`. The three existing pickup cues have [CC0 provenance](public/audio/README.md). The new music and sound loops were generated with Sound. The title mark was generated with ImageGen. Local Blender scripts generate the driver, kart, street kit and roadway.
