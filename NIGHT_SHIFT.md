# AntCarts Night Shift

For controls and routes, see PLAY.txt in the playable ZIP or README.md in the source. Each pass describes the build tested at that point. Screenshots and timing logs live beside the standalone verification report in the NightShift folder.

### Championship build

| Series | Race order | Crest |
| --- | --- | --- |
| Midnight Pirate | Midnight Tokyo → Neon Rooftop → Metro Driftway | Reel Reaper |
| Paper Sun | Yuzu Breakwater → Koi Kiln Springs → Misprint Mile | Dawn Ray |
| [Ripjaw Relay](#ripjaw) | [Syrup Avalanche](#syrup) → [Spindle Riot](#spindle) → [Riptide Tilt](#riptide) | Tidebreaker |

Use **Tab 13 → Cups**. Top three overall earns a crest. First place adds the gold edition. Use the floating joystick for steering and glider pitch.

## First pass, December 25 at 6 p.m. EST

On the title screen, pick **Tab 13**. Compare a driver or chassis against your installed kit, choose the circuit and switch **Time Trial** on. Leave it off for the eight-kart race. The desktop and touch previews share the same selection data.

* **Tape duel** records the best lap per circuit and class, including the actual path on alternate decks. The first run starts recording at the stripe. On the next lap, two short tape leaders and a scanline copy of the recorded driver show the line to beat. Negative splits mean you are ahead. You can change karts and challenge that recording. A failed storage write leaves the tape available for the session.
* **Slipstream** charges behind a moving rival on the same deck. Let the meter fill for about 0.64 seconds and peel away deliberately. The resulting burst lasts about half a second. A sustained change of steering direction resets the slide. Rivals choose passing lines based on traffic, upcoming bends and the driver's tendencies.
* **Routes** have distinct entrance and merge treatments. The Tokyo belt carries tamago under takeaway tongs, Rooftop crosses a stereo cable bridge between jack towers, and Metro runs through a punched ticket. Cyan ribs indicate the service road, gold marks the high landing and depth scales announce water.

### Evidence and scope

The Windows production build passed 235 tests in 47 files and TypeScript. A previous concurrent run exceeded a 15 s geometry-test timeout. It passed on rerun without relaxing the threshold. Browser tests use Playwright. The accelerated race scripts test gameplay and drawing counts. Their animation clocks cannot measure frame rate.

On a matched Tokyo Rookie grid, one scripted steering, drift and item run finished in 132.27 s, previously 141.78 s. An accelerator-only run finished in 157.10 s, previously 162.75 s. Rivals were within 2.5 m longitudinally and 1.92 m laterally for 0.33 s in the new accelerator-only sample, down from 3.92 s, sampled every five ticks. These are individual scenarios. They do not establish average difficulty. A parked player stayed at the grid through timeout.

The world test sampled 384 main-line and 96 shortcut positions per circuit. World and road draw peaks stayed at 43, 30 and 28. A separate overhead clearance sweep sampled 20,672 positions per route. It found and prompted the removal of a rooftop post. No new opaque hits remained. There were pre-existing intersections with the gold glider rings. The sweep excludes animated hazards and instanced or transparent objects.

Live checks covered keyboard and touch slingshots, two-contact drift, three simultaneous touch inputs, solo record and reload, all 20 garage combinations and 18 touch sizes. All eight Chromium and Windows WebKit title and garage rotation shots displayed game imagery. WebKit keeps a fixed landscape presentation buffer, which softens its portrait preview. No physical iPhone, Android, Safari or thermal result is claimed.

### Reproduction

Run `npm run check`, `npm run dev` and `npm run qa:visual`. Run `node scripts/trial-qa.mjs`, `node scripts/racecraft-qa.mjs`, `node scripts/rotation-qa.mjs` and `node scripts/surface-qa.mjs` against the dev server. Set `ANTCARTS_URL` to use a production preview instead. Browser evidence goes into `test-results/`.

### Technical references

The [SuperTuxKart recorder](https://github.com/supertuxkart/stk-code/blob/master/src/replay/replay_recorder.cpp) was inspected as a public example of time-sampled replay. No code or assets were imported. AntCarts records 15 poses per second of 60 Hz simulation and an exact last tick. This keeps an old lap independent of later physics or AI changes. [Three.js quaternions](https://threejs.org/docs/pages/Quaternion.html) interpolate orientation between samples. The tape reader validates the encoded data and handles [browser storage failures](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). Course work uses [curve evaluation](https://threejs.org/docs/pages/Curve.html) and [geometry batching](https://threejs.org/manual/en/optimize-lots-of-objects.html). The preview uses [camera view offsets](https://threejs.org/docs/pages/PerspectiveCamera.html), [pointer capture](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture) and [button state semantics](https://www.w3.org/WAI/ARIA/apg/patterns/button/). Rival line scoring was informed by [Reynolds on steering](https://www.red3d.com/cwr/papers/1999/gdc99steer.html) and a review of [SuperTuxKart's skidding AI](https://github.com/supertuxkart/stk-code/blob/edc2278e2a02d5de7706a350239f95182783fce0/src/karts/controller/skidding_ai.cpp). No code was copied.

## Pass 2, December 25 at 6:30 p.m. EST

**Choose a line before the fork.** Follow the dashed cyan lane under the sushi, stereo or transfer sign. Turn to the left of the paint before the crossbar. The centre stays on the main road. Tokyo saves about 153 m and Rooftop 110 m. Metro gives up very little road length, so use it to bypass traffic. At most two rivals can commit to a shortcut each lap. They must approach from the correct side, give way at an occupied entrance and anticipate traffic at the merge. The ordinary AI speed cap on that lane is 24 m/s. Skilled players can carry more speed.

**Items stay on their deck.** A homing orb can take the opening after a rival if it reaches the correct lane in time. A missed entrance leaves it on the main route. Oil goes two physical metres behind the kart. EMPs, shields, projectiles and collisions cannot cross between the separated roads. The race order uses equivalent main-route progress so a rival taking a shorter path gains time in proportion to the distance saved.

**Read the finish slip.** The ant stopwatch marks three lap splits, the quickest lap and the change since the previous record. The standings show time to the adjacent finisher or metres left for racers still on the course. The solo tape has its own lap record. The layout checks measured 22 race and trial layouts plus four timeout layouts. In the 22-layout set, buttons were at least 48 px high, with at least 29 px of clearance at the display edge.

### Junction and driving evidence

A solo run holding the accelerator and steering left from 45 m before each fork exposed a 5.03 m chase camera jump on Rooftop and four backward progress samples near the Metro junctions. The camera now progressively applies the new rail constraint over ten metres. Projecting between adjacent road normals avoids the change in the nearest anchor that caused the backward readings.

| Circuit | Earliest guide | Gantry clearance before → after | Largest camera move near either seam before → after | AI crossings in three laps |
| --- | ---: | ---: | ---: | ---: |
| Tokyo | 82 m | 5.92 → 5.92 m | 0.47 → 0.47 m | 6 |
| Rooftop | 76 m | 0.72 → 6.16 m | 5.03 → 0.90 m | 5 |
| Metro | 54 m | 4.56 → 5.84 m | 2.20 → 0.56 m | 4 |

Camera travel is per 1/60 s simulation step within 11 m of a junction. The final run entered and left all three shortcuts, with no backward progress steps larger than 5 cm. The seeded three-lap AI runs recorded less than 10 cm of extra horizontal movement above speed × timestep at the seams. A separate Tokyo run using steering, drift and items placed third at 136.93 s. Accelerator alone placed eighth at 162.97 s. The parked timeout at 215 s earned zero. These are individual scripted examples.

The build passed 261 tests in 50 files, TypeScript and a production build. Desktop and touch turn screenshots were reviewed. The extracted ZIP finished a lap per circuit, with peak draw counts of 61, 48 and 48. Touch emulation reached 55, 48 and 43. All six runs completed the water and glider transitions with clean landings, as did the three additional high-landing routes. Three-finger touch, cancellation, trick, underwater drift, timing tape retry and reload passed. The accelerated runs measure state and rendering work. They cannot measure real-time FPS.

Run `node scripts/junction-qa.mjs` for the player, `node scripts/racecraft-fork-qa.mjs integrated 1313` for AI, and `node scripts/dispatch-qa.mjs` for the post-race screens. The default dev URL is http://127.0.0.1:5174/. Set `ANTCARTS_URL` to test the built game.

The route work used [Three.js curve parameterization](https://github.com/mrdoob/three.js/blob/r176/src/extras/core/Curve.js) and [Cannon collision filtering](https://github.com/pmndrs/cannon-es/blob/v0.20.0/src/collision/Broadphase.ts). [Raycaster](https://threejs.org/docs/pages/Raycaster.html) informed gantry clearance testing. The slip uses [tabular numbers](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric) and follows the game's stricter 48 px target size. A pickup notification can still briefly overlap the distant shortcut sign on mobile. The pavement and arrow provide redundant cues.

## Pass 3, December 25 at 6:46 p.m. EST

**Circuit Inks** are permanent livery rewards for completing a three-lap race. Any placement and any class count. Previous local race records count too. A timeout or a solo trial leaves the paint locked. The finish slip names a new reward. Open **Pit Shop**, tap the illustrated ticket to equip its colors, then go back to see them on your racer. Tap an equipped ticket to restore the stock finish. Unlocking never spends coins or replaces an equipped item.

| Finish | Earn | Colors |
| --- | --- | --- |
| Midnight Tokyo | Wasabi Rush | Wasabi green, salmon and pearl |
| Neon Rooftop | Mixtape 99 | Violet, taxi yellow and hot pink |
| Metro Driftway | Last Transfer | Turquoise, signal orange and ice blue |

Metro's opening straight now runs under three illustrated carp lanterns with gold and cyan lighting. The HUD shows the selected item's symbol on the fire button. Pickup labels sit below the speedometer, leaving the centre of the road clear. Live mobile emulation verified a 50 px minimum action target and at least 22 px edge clearance on the tested driving views.

### Verification

A single browser profile finished all three races, earned three paints, equipped each in the shop, returned to the title screen and reloaded. Tests cover earlier saves, double awards, failed persistence and purchase bypass attempts. The isolated kart fixture exercised all 20 driver and vehicle pairings. The complete suite passed 278 tests in 54 files and the production build passed TypeScript.

With low-tier rendering and 240 fixed viewpoints per track, culling reduced average static world and road triangles from 145,848 to 119,718 in Tokyo, 116,837 to 67,948 on Rooftop and 91,049 to 43,978 in Metro. Mean and peak draw calls held steady or fell. The lantern art contributed 537 mean triangles against the optimized Metro without it. Metro's mean dynamic buffer uploads rose 3.2% from the previous release. A separate passing test at Low retained the detailed player and reduced eight racers from 84,363 triangles to 62,052.

The Tokyo opening linked 42 shader programs in the original desktop test, including one during play. A first attempt reduced this to 29 but still linked one at the first spark. Matching the actual offscreen target, preparing the color attribute and pinning particle precision brought the total to 28 with zero new links in the measured race. The HUD now uses real frame time independently of the capped physics step. Long gaps remain. The final desktop sample averaged 35.8 FPS with a 1.17 s worst interval. This is below target. Separate runs varied substantially and did not identify the cause of the longest stalls. Emulated viewports cannot establish phone performance.

Reproduce with `node scripts/paint-qa.mjs`, `node scripts/meter-qa.mjs` and `node scripts/pacing-qa.mjs current desktop`. Pacing uses an unmodified animation clock on the production preview at port 4175. The scripted unlock runs accelerate race time. The changes follow [Three.js program selection](https://github.com/mrdoob/three.js/blob/r176/src/renderers/webgl/WebGLPrograms.js), [instance colors](https://github.com/mrdoob/three.js/blob/r176/src/objects/InstancedMesh.js), [distance-based detail](https://threejs.org/docs/pages/LOD.html), [attribute upload ranges](https://threejs.org/docs/pages/BufferAttribute.html) and [DOM mutation observation](https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver).

## Pass 4, December 25 at 7:02 p.m. EST

**Yuzu Breakwater** is circuit 04 in Tab 13. Pick a body and chassis, select the orange ticket and race. A finish in any class unlocks **Six Ton Fizz** in Pit Shop under Circuit Inks. The clock and class records are separate from Time Trial. All four paints were earned by finishing races, equipped, then checked after reload.

The 1,447.88 m soda port has a 26 m road, 21° peak banking, cargo cranes swinging bottle crowns, citrus glider rings, a tug, and a bottle lighthouse. The high deck rejoins before the fork. The pull-tab conveyor on the left removes 37.98 m. The submerged 181 m return passes spinning impellers. The center chevrons 38 to 50 m after the stripe release a 2.8 second burst on lap three. The solo test verified it was off before the chevrons and on after crossing them. A seeded eight-kart run finished three laps with six AI shortcut traversals.

**Use the floating joystick on mobile.** Touch the left side and drag to steer or pitch the glider. The center follows long sweeps so a single radius brings the steering back to neutral. Left and right arrows remain optional in Settings. On touchscreen laptops the first touch activates the stick and automatic throttle. Keyboard and mouse switch back to manual. The pause instructions on a hybrid can lag behind a mid-race input change until reload.

The production build passed 286 tests in 55 files. An extracted game ZIP completed one desktop lap per course. A separate production run replaced the old forced split buttons with actual joystick contacts during flight and underwater drifting. There were no page, console or request errors in either four-track run.

| Course | Peak draws, desktop | Peak draws, emulated touch |
| --- | ---: | ---: |
| Midnight Tokyo | 60 | 52 |
| Neon Rooftop | 48 | 45 |
| Metro Driftway | 48 | 41 |
| Yuzu Breakwater | 49 | 42 |

The tests accelerated the game clock on desktop Chromium. No physical phone performance or sustained FPS conclusion follows from these draw counts. Three hybrid runs reached neutral after an 80 px reversal and then 0.798 steering in the opposite direction. A three-contact check steered, drifted and fired together. A development reload interrupted the first visual test. The rerun isolated Vite hot reload, asserted forward travel and both joystick directions, and passed. Desktop and mobile turn images and reports are under test-results/visual-qa-2026-12-26T00-01-05-944Z*. The released evidence folder is NightShift/Pass04. Run node scripts/hybrid-qa.mjs and set MOBILE=1 for node scripts/surface-qa.mjs to repeat the touch checks.

Blender MCP was disconnected. Background Blender 5.3.1 exported the road and collision data and Meshopt reduced its GLB from 2,792,612 to 567,744 bytes. Hand-built Three.js geometry and canvas prints supply the port. All 4,749 drivable samples hit pavement. One extreme outer-lane sample differed from the analytic height by 12.4 cm. No visible hole appeared. A separate scenery sweep cleared 20,672 sample points.

Sources included the [Three.js spline](https://threejs.org/docs/pages/CatmullRomCurve3.html), [ring geometry](https://threejs.org/docs/pages/RingGeometry.html), [canvas textures](https://threejs.org/docs/pages/CanvasTexture.html), [geometry optimization](https://threejs.org/manual/en/optimize-lots-of-objects.html), [Meshopt](https://gltf-transform.dev/modules/functions/functions/meshopt), [pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events), [touch capability](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/maxTouchPoints) and [Playwright CDP sessions](https://playwright.dev/docs/api/class-cdpsession).

## Pass 5, December 25 at 7:18 p.m. EST

**Koi Kiln Springs** is the fifth circuit, a 1,412.68 m loop on a 25 m road. In Tab 13 swipe to the last ticket or select it with the arrows. Finish a Grand Prix to unlock Koi Flash in the Pit Shop. The garage now shows the selected circuit's reward. The hybrid device pause screen follows the current controls.

The opening plunge puts you among swimming carp under a cable ferry. Aim for the gold arches. Any two give Koi Rush and the third adds 0.75 seconds. The line mirrors on lap two and zigzags on lap three, when the base rush increases from 1.9 to 2.8 seconds. Take the split bamboo chute at 523 m to save 65 m. At 1,054 m, aim through the windsock mouths toward the right-hand high deck.

The first hoop briefly covered the entire driver on a high flight. Each passed hoop now disappears separately until the chase camera is clear. Compare near-high-ring1091.4.jpg and final-high-ring1091.4.jpg in NightShift/Pass05 at the same 1,091.829 m. Both rings still registered. Five regression tests decode the compressed roads, verify geometry counts and check that the correct hoop disappears and returns. I also corrected the offline launcher's SVG content type for the two newest tickets.

### Gameplay evidence

* All 300 tests in 58 files, TypeScript, production build and desktop and mobile visual QA passed. The visual report is under test-results/visual-qa-2026-12-26T00-14-48-180Z*. The five-paint run earned each finish reward, equipped it and confirmed persistence after reload.
* A three-lap solo run used the actual floating joystick through Chromium touch events. It hit nine gold gates, earned all three bursts and cleared its streak on retry. The script steps the game clock between gestures. This verifies steering response. Human difficulty still needs playtesting. Two throttle-only race runs both finished eighth. A seeded race saw five AI shortcuts.
* We replaced repetitive far peaks with asymmetrical ridges and trees after inspecting the climb. The detailed ridge panorama adds one draw and 22,788 triangles. A single-pose environment sweep found no hits at 20,672 samples. That sweep excluded close inn detail and shader motion. The disconnected Blender MCP required a separate Blender 5.3.1 process for the road. The editable onsen.blend is included with the evidence. All 4,751 collision rays hit within 6.74 cm of the simulation.
* The desktop ZIP test, touch test and separate high-landing test ran all five tracks with accelerated simulation clocks. All five upper routes ended in clean landings. The largest draw count was 68. These runs measure traversal and rendering work.

### Real time on the new circuit

Run scripts/device-qa.mjs with TRACK=onsen and RUN_SECONDS=12. The test recorded the launch and opening dive using the desktop RTX 5070. JavaScript heap is measured after collection and excludes GPU memory. The mobile rows emulate viewports and throttle Chromium CPU on Windows. No physical phone or Safari measurement was made.

| Profile | Mean FPS | p95 ms | Worst ms | Peak GL draws | JS heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1600 × 900 | 60.00 | 16.7 | 16.8 | 56 | 21.94 |
| iPhone viewport, 2× CPU slowdown | 59.83 | 16.7 | 50.0 | 39 | 21.51 |
| Android viewport, 4× CPU slowdown | 59.75 | 16.8 | 66.8 | 39 | 21.49 |
| Playwright WebKit on Windows | 23.44 | 51.0 | 64.0 | 39 | unavailable |

WebKit reached the resolution floor. Chromium averaged near 60 on this short run, with isolated missed frames on both emulations. Sustained 60 FPS remains unproven.

Sources included [Three.js instance transforms](https://threejs.org/docs/pages/InstancedMesh.html), [buffer geometry](https://threejs.org/docs/pages/BufferGeometry.html), [canvas textures](https://threejs.org/docs/pages/CanvasTexture.html), [Meshopt compression](https://gltf-transform.dev/modules/functions/functions/meshopt), [WAI carousel control guidance](https://www.w3.org/WAI/tutorials/carousels/functionality/) and [SVG media type guidance](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/MIME_types/Common_types).

## Pass 6, December 25 at 7:34 p.m. EST

**Five new animated trails** work on any kart with any paint. Each trail changes shape in water. A cue at the start gives the goal. When the cue says **Banked**, finish all three laps in that Grand Prix or Time Trial. Open **Pit Shop → Trails**, select a design to fit it and select it again to take it off. Use the same browser, profile and port to keep your saves.

| Circuit | Challenge | Reward |
| --- | --- | --- |
| Midnight Tokyo | Release two charged drifts | Bone Rush fish skeletons |
| Neon Rooftop | Land clean on the high deck | Beat Skip vinyl and equalizer bars |
| Metro Driftway | Release a charged drift underwater | Rail Punch ticket stubs |
| Yuzu Breakwater | Tap Trick early in the glide and land clean | Peel Out citrus spirals |
| Koi Kiln Springs | Catch all three gold gates in one dive | Koi Thread carp windsocks |

The new Night Noodle stalls bring Tokyo's first dark underpass to life. On the rooftop, watch for moth taxis carrying commuters past the turbines. Their wings came as close as 11.21 m to the center of the glider path during development. Moving the couriers farther out gave a sampled minimum of 16.62 m over 120 poses. The new graphics increased mean mobile triangles by about 6% in Tokyo and 5% on Rooftop. The world report in NightShift/Pass06/world includes the before and after screenshots and clearance probes.

**The joystick now marks Lift and Dive.** After the first ring, the HUD points to the upper deck. Sweep up and right, then release to level out. The indicator and route selection use the same height and lane thresholds. A 568 px test caught a badge touching the speedometer. Moving it left and rechecking all five starting grids left a gap on both sides. The active thumb also covered the Lift label, so both pitch labels now sit outside the active stick.

### Verification

* All 337 tests in 60 files passed, including the trail renders for 25 chassis and trail combinations in air and water. TypeScript, Vite and desktop and mobile visual QA passed. The turn evidence is in test-results/visual-qa-2026-12-26T00-30-54-002Z*. The extracted ZIP completed a lap on all five circuits and passed ten ticket layouts. Peak draws in circuit order were 63, 54, 48, 50 and 49.
* In a fresh Chromium profile, scripts/trail-qa.mjs earned all five through the floating joystick and touch buttons. Tokyo awarded paint and trail together. Each subsequent time trial wore the previous prize. All five equipped, came off, fitted again and survived reloads. The paint stayed fitted. These tests step the game clock between touch events. The test profile peaked at 60 draws with no console or network failures. Independent Pit Shop checks covered keyboard activation, reduced motion, blocked writes and missed goals.
* The original memory assertion failed because Chromium counted three documents on the circuit picker. Replacing zero, one and then both SVG ticket responses with PNGs in isolated browser contexts produced 3, 2 and 1 documents with a single frame each time. The revised check requires one frame, one document plus each distinct SVG, stable listeners, stable geometry and texture counts, and less than 1 MiB heap growth. With Koi Thread equipped, three tours of all five grids plus three same-course restarts passed. Each tour returned to 13 geometries, three textures, 106 listeners and one frame. The final post-collection heap was 10,940 bytes above the first return. A finite sample cannot rule out longer-term leaks.
* Evidence in NightShift/Pass06 includes the final trail runs under trails, the original document assertions and control experiment under performance, release tests under release, and separate art studies under world, rig and pit.

### Rooftop, before and after

Ten seconds of real-time gameplay from the start of each race on Windows Chromium 148, RTX 5070. The previous build used factory trails. The new build included the animated taxis and an equipped Bone Rush. Mobile profiles use viewport, DPR and CPU emulation. These short launch samples end at different positions, from 186 to 224 m, so the timing deltas do not establish a speedup. Draw peaks count actual WebGL submissions. The JS heap excludes GPU memory.

| Profile | Mean FPS | Peak draws | JS heap MiB after collection | Worst frame ms |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 59.80 → 60.00 | 53 → 55 | 25.77 → 25.86 | 49.9 → 16.8 |
| iPhone viewport, 2× CPU slowdown | 59.70 → 59.80 | 43 → 44 | 25.39 → 25.73 | 66.7 → 50.1 |
| Android viewport, 4× CPU slowdown | 59.20 → 59.50 | 43 → 44 | 25.40 → 25.73 | 83.3 → 66.7 |

Both mobile profiles still missed individual frames. No physical phone, thermal or iOS Safari result is claimed.

References include [MDN browser storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage), [storage write failures](https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem), [Three.js BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html), [TubeGeometry](https://threejs.org/docs/pages/TubeGeometry.html), [ShapeGeometry](https://threejs.org/docs/pages/ShapeGeometry.html) and [WAI toggle buttons](https://www.w3.org/WAI/ARIA/apg/patterns/button/).

## Pass 7, December 25 at 7:51 p.m. EST

### Misprint Mile

The sixth circuit is an ant-run bootleg comic press. Pick it from the last ticket. In the first 260 m, hold the floating joystick to put at least 9 m of each 42 m color strip under your wheels. Aim left, right, left on lap one. Reverse the sequence on lap two. Lap three starts in the middle and goes right then left. The print on the gantry changes to show exactly which colors landed. Spin, reverse and repeated passes over the same patch earn no extra coverage. All three plates award 1,000 points in total and a 2.45 s boost, extended to 3.5 s on lap three.

* Finish a Grand Prix here to earn Proof Zero paint. Get all three colors in one lap and finish the race or time trial to claim Panel Riot. Fit it in the Pit Shop for animated panels trailing the wing and the hydro prop. The new shop controls keep the sixth row within reach on a small phone. Both rewards were earned in one touch-emulated GP, fitted and checked after reload.
* The 1,502 m course is 24 m wide. Steer left around 260 m to take the 14 m tall paper fold and save 64 m. Fly through the registration spools from 792 m and drop into the roller wash at 1,079 m. Five original covers mark the turns. Ant crews operate the print heads and sort the sheets. They moved closer to the road after the first driving review. The first fold ascent also pushed the kart too far down the screen, so its climb now starts more gradually.
* Blender MCP was disconnected. The road export used isolated background Blender 5.3.1. The editable press.blend is included under NightShift/Pass07/road. Meshopt cut the GLB from 2,790,776 to 556,532 bytes. All 4,754 collision probes hit within 7.85 cm of the simulated deck. No opaque scenery hit the 20,672 clearance rays in the sampled animation pose. See road/REPORT.md and world/results.md for assumptions, screenshots and methods.

### Checks

* The full check passed 355 tests in 62 files, TypeScript and Vite. Desktop and mobile visual QA passed. The extracted ZIP completed a lap on each course with peak draws of 64, 53, 48, 49, 51 and 45 in ticket order, and passed ten ticket layouts. The mobile joystick route through the new circuit peaked at 37 draws. In 716 samples the lowest camera clearance was 2.29 m. Flight, clean landing, dive and exit all registered. No browser errors surfaced.
* A blank profile earned, fitted and reloaded all six mastery trails via touch events. The last trial printed all nine color strips across three laps. The final reload showed Panel Riot in both air and water. The scripted runs step the simulation and cannot establish frame time. See NightShift/Pass07/trails, surface, release and pit.

### Frame pacing

Real-time 12 s race samples on Windows, RTX 5070, with Panel Riot fitted. Both runs used Playwright Chromium 148. Mobile profiles emulate CPU slowdown and viewport. The JS heap is measured after collection and excludes GPU memory.

| Profile | Mean FPS first / repeat | Worst ms first / repeat | Peak draws | JS heap MiB first / repeat |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 36.16 / 53.97 | 1200 / 700 | 41 | 27.27 / 27.23 |
| iPhone viewport, 2× CPU slowdown | 40.83 / 45.75 | 883 / 850 | 32 | 27.13 / 27.15 |
| Android viewport, 4× CPU slowdown | 46.24 / 44.85 | 633 / 1417 | 32 | 27.11 / 27.15 |

The 95th percentile was 16.8 ms across all six samples, hiding some severe stalls. A separate 17 s desktop diagnostic ran the game alongside a second browser showing a static page. Both static controls sustained 60 FPS. Misprint Mile averaged 43.70 FPS with a 1,117 ms gap and no browser long tasks above 100 ms. Tokyo also stalled, averaging 53.60 FPS with a 683 ms gap. Neither experiment isolated a cause. These builds miss the sustained 60 FPS goal. No physical phone or Safari measurement was made.

A further run with Chrome 159 averaged 52.95, 56.34 and 53.79 FPS in the same profile order. Its worst intervals were 423, 69 and 526 ms. NightShift/Pass07/performance includes raw runs, control scripts and captures. Files named press07 precede the final sky fix. The table uses press-final07, press-repeat07 and press-mobile-repeat07.

Implementation references include [Three.js CanvasTexture](https://threejs.org/docs/pages/CanvasTexture.html), [BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html), [BufferAttribute](https://threejs.org/docs/pages/BufferAttribute.html), [MDN dashed strokes](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/setLineDash) and [Meshopt](https://gltf-transform.dev/modules/functions/functions/meshopt).

## Pass 8, December 25 at 8:07 p.m. EST

### Championship and wearable trophies

Tab 13 now has two three-race cups. Midnight Pirate runs Tokyo, Rooftop and Metro. Paper Sun runs Yuzu, Koi Kiln and Misprint Mile. Complete three laps in each race. Your seven opponents keep their names, drivers and chassis between races. Each class and cup uses the build you started with. The current race position appears in large type. The smaller CUP position next to the clock projects your place in the full series as the running order changes. Lime means a podium finish. Ties go to the higher place in the latest race.

* The first two tours exposed a fixed grid advantage. Mica won all six races. The cup now calculates each rival's cruising pace from the district and vehicle stats. Acceleration and turn rate matter in the alleys, mass helps in the canal, and a light, fast kart favors the rooftops. Mystery box choices and rival firing delays now draw from a separate random stream from visual effects, reset on restart.
* Placing third or better overall earns Reel Reaper or Dawn Ray. The first has a spinning cassette eye. The second is a folded paper manta. Equip either on a helmet alongside any paint and trail. They use original indexed Three.js geometry with hand-colored facets and add one draw per equipped player. Their shapes are generated at runtime. No new Blender model was exported for this pass.
* A race finish records one finish order and the seed that reconstructs the seven rivals. Each cup has a separate resume slot. Timeouts leave the round open. Unsaved races carry the standings through Next race with no permanent award. Tests covered stale tabs, bad saves, blocked storage and 512 live rank comparisons.
* At Metro the stationmaster's watch hand follows the ten-second train cycle. Look between the trains for the moving brass gears. The final placement cleared all 103,360 sampled rays across five animation poses. A mobile route sample went from 44 to 49 peak draws. The recorded 240-view road and scenery sweep peaked at 35 calls. See NightShift/Pass08/world/results.md for the three-dimensional checks and sight lines.

### Verification

* The full check passed 379 tests across 66 files plus TypeScript and Vite. Gear tests covered 40 driver, chassis and trophy combinations and 128 poses for antenna clearance. The selection and score panels had 11 viewport checks including 568 × 320 and 320 × 568. The fixture-based panel checks are separate from live races.
* On the production build, scripts/cup-qa.mjs earned 33 points and first place in each cup on a single fresh profile. The script resumed both championships from the garage, ran the floating joystick and drift together, used items, flipped the six scorecards, equipped and removed both prizes, and checked them after reloads. Reel Reaper stayed visible during Paper Sun. The earlier test used fewer items and a different field, so placement changes cannot be attributed to pace changes alone. On that first run fourth in Paper Sun correctly left Dawn Ray locked.
* The separate six-trail regression passed, including all nine CMY strips. The extracted ZIP passed all six laps and ten ticket layouts. Peak calls in order were 60, 53, 50, 46, 55 and 47. Desktop and touch visual checks passed. See the turn captures under NightShift/Pass08 beginning visual-qa-2026-12-26T01-06-18-870Z. The cup, course and reward scripts use accelerated clocks and recorded no browser errors.

### Frame pacing

Measured at the start of Misprint Mile on Windows with Chromium 148 and an RTX 5070. Both 9 s samples use Panel Riot, and the new build also wears Reel Reaper. Final samples ran separately from other game tests. The earlier development session had concurrent work. A dash indicates a profile that was only run after integration. Draw peaks use instrumented WebGL submissions. Heap is post-collection JS memory, excluding GPU buffers.

| Profile | Mean FPS before → after | Peak draws | JS heap MiB | Worst interval ms |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 49.59 → 60.00 | 41 → 42 | 27.25 → 27.44 | 583 → 16.8 |
| Android viewport, 4× CPU slowdown | 36.94 → 59.66 | 32 → 33 | 27.12 → 27.31 | 1,367 → 66.6 |
| iPhone viewport, 2× CPU slowdown | – → 59.44 | – → 33 | – → 27.28 | – → 50.1 |

The apparent FPS change cannot be attributed to this update. In a separate sequential 10 s WebGL control experiment, the archived pass 6 Tokyo build stalled for 450 ms, pass 7 for 67 ms and the initial pass 8 build for 33 ms. The initial pass 8 Misprint Mile run had three gaps over 65 ms, the largest 167 ms. Disabling WebGL draw calls in a temporary diagnostic browser context eliminated those gaps in one repeat. An animated clear alone also dropped a frame. The problem occurs on builds that predate Misprint Mile. Further tests are needed to separate browser and system load from scene cost. These samples do not establish sustained 60 FPS. No physical phone or Safari test was performed.

See NightShift/Pass08/performance for the measurements, versioned bundle URLs and diagnostic script. The progress folder covers final cup play. The first folder records the earlier fourth-place miss and the fixed-grid issue. References include [MDN storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage), [URL query parameters](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams), [animation timestamps](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame), [long tasks](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongTaskTiming), [modal dialogs](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal) and the [WAI modal keyboard pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

<a id="syrup"></a>

## Pass 9 | Syrup Avalanche

The seventh ticket leads to a colony that mines shaved ice. Ants on the crank wheels run the mills, spoon lifts carry crews over the Chisel Cut, a raspberry river runs below the flight and divers work behind the submerged citrus windows. Use **All 7** to see every circuit and its rewards. The shop brings new gear forward and remembers the position on each shelf.

**Playtest changes.** An EMP from the original pickup row at 21 m killed the opening drift. Moving it to 272 m raised the speed at the first apex from 10.7 to 27.8 m/s for Vex and 6.0 to 26.3 m/s for Bruiser in paired replays. The pre-release Heavy test also caught a rival moving 3.35 m sideways in 83 ms where the upper deck rejoins. I limited lateral recovery to 10 m/s there. The heaviest lateral move in 602 sampled merge intervals on the final Heavy run matched the cap. The largest world-space jump logged elsewhere covered 28.19 m across a 0.667 s gap between probes at 42.3 m/s. See road/heavy.json and road/retest/heavy.json.

**Road and world.** The 1,484 m course is 26 m wide, banks to 23° and drops 49 m from takeoff to the slush basin. The Chisel Cut saves 73 m horizontally. Blender MCP did not connect. A separate Blender 5.3.1 process exported the road and collision geometry, then Meshopt reduced the GLB from 2,644,032 to 551,260 bytes. The ant crews, scenery and painted signs use original procedural mesh and atlas work in the renderer. All 4,754 sampled collision rays hit the expected decks within 9.83 cm. No scenery obstruction appeared in 82,688 clearance samples. The first version left the flight valley and basin largely blank. The revised river, divers and windows were checked on the low preset. See road/REPORT.md and world/results.md.

**Gameplay.** Two charged releases on fresh glaze fire a wave. On a fresh profile the floating joystick run launched all three, hit three rivals in total and finished in 191.40 s. The finish screen granted Spoon Strike paint and the Razor Flake trail. We checked fitting, removing and reloading the rewards. The trail also appeared during flight and underwater. A separate run earned all seven trails in sequence. The mobile surface lap registered a clean landing, an underwater drift and an exit hop, with at least 2.20 m of sampled camera clearance and 38 peak draws.

**Release.** All 407 tests across 68 files passed, followed by TypeScript and the production build. Desktop and touch visual QA passed. The extracted playable ZIP passed seven surface laps and the circuit selector at ten sizes. Peak draws in ticket order were 64, 53, 51, 47, 49, 44 and 42. These are accelerated runs and do not measure FPS.

**Timed opening run.** Chromium 148 on a GeForce RTX 5070, 10 seconds per profile with Dawn Ray and Razor Flake equipped. No browser errors were logged. The mobile rows use Chromium emulation with CPU slowdown.

| Profile | Tier | FPS | p95 ms | Worst ms | Peak draws | JS heap MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1600 × 900 | High | 60.00 | 16.7 | 16.8 | 41 | 29.45 |
| Android 800 × 360 at 4× | Medium | 58.38 | 16.7 | 66.7 | 32 | 29.33 |
| iPhone 844 × 390 at 2× | Medium | 59.70 | 16.8 | 50.0 | 32 | 29.33 |

On an intermediate build, three Tokyo → Misprint → Syrup → selector cycles returned to 14 geometries, 3 textures, 9 programs and 133 listeners. Used JS heap ranged from 29,915,164 to 29,919,000 bytes on those returns. This short test cannot rule out long-session leaks or measure GPU memory. Physical phones, Safari and sustained frame rates remain unverified.

NightShift/Pass09 holds the measurements, scripts, Blender source and captures. See race/ice-0-wave.jpg, race/ice-result.jpg, pit/index-844.jpg, world/final-desktop-ice-858.jpg and surface/ice-MobileDrift.jpg. Implementation references include [Three.js BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html), [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html), [CanvasTexture](https://threejs.org/docs/pages/CanvasTexture.html) and the [WAI carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/).

<a id="spindle"></a>

## Pass 10 | Spindle Riot

**Play.** In the garage use **I** for a full index or press **8**. The pirate colony weaves silk on cliffside looms. Two jointed dragon kites fly above the vats where the crew dyes the next set. The eighth course has a 26 m main line, 1,406 m lap, 23° bank, 156.5 m glide and a left fork saving 51.93 m. You can win Mutiny Silk paint and a Kite Bite trail with dragon masks and forked tails.

**The joystick.** Our Rooftop replay showed the knob overlapping the lift cue at full extension. The active pitch label now moves to the opposite side of the stick, shows the direction with an arrow and highlights the rim in the direction of motion. The idle stick keeps both instructions. The new challenge uses both axes. Pull up while steering toward each pirate ribbon. The top dial turns gold once the wing is high enough, pitched up and within reach. Each captured strip streams from the corresponding foil, leaving the outer tips free for your equipped trail. A clean landing with both earns a 2.4 second turbo and a four-second shield in races. Lap two mirrors the lines and the last lap widens them. The last pair earns a 3.6 second turbo and eight-second shield.

**What failed during development.** A grid position wrapped just behind the start line and blocked both ribbons for the first lap. We now ignore the previous lap's finish until launch. The second ribbon missed slower test flights at 24 m/s. Lowering its trailing edge lets a pitching glider reach it while a level pass earns nothing. The first high landing bank had 13.6 cm of collision error. Easing that turn reduced the worst sample to 8.77 cm across 4,631 collision probes. We shortened a kite tassel outside the hoop visibility envelope and corrected the direction of four sets of chevrons. All 51 now point into the turn. We moved the dragon captain clear of the speedometer and restored printed banners missing from the first scenery pass.

Blender MCP did not connect. An isolated Blender 5.3.1 process exported the road, supports, collision surfaces and kite hoops. The Meshopt GLB is 548,120 bytes. Runtime meshes and hand-drawn textures supply the canyon, inked dragon flights, weavers and patterned silks. The final high desktop scenery run peaked at 45 draws and 494,781 triangles. Low mobile peaked at 40 and 254,954. There were no scenery strikes among 82,688 sampled rays.

**Race checks.** The three-lap upper route trial took 162.72 simulated seconds with all six catches, six hoops, three high landings and three uses of the Bobbin Cut. Both hands-off benchmark karts finished eighth. All seven rivals finished in both runs. The garage passed ten sizes, directional keyboard movement, numeric selection, touch swipes and both rewards fitted together after reload. An intermediate dev reload temporarily had a missing import while the fabric animation was being added. The final joystick race logged no browser errors. It finished in 176.62 simulated seconds with six catches, three clean banks and both prizes. A separate profile earned all eight trails in sequence.

**Build and touch.** All 429 tests across 70 files passed. TypeScript, production build and desktop and phone visual QA passed. The extracted ZIP completed eight surface laps at 61, 53, 50, 43, 49, 44, 41 and 46 peak calls in index order. Its ten selector layouts also passed. The mobile Spindle lap saw all seven rivals glide and submerge, 39 peak draws and at least 2.07 m of sampled camera clearance. Chromium touch input tests covered three simultaneous contacts, item use, paused and rotated states, separate stick origins for lift and dive, release, trick landing and submerged drift. Both pitch directions were inspected from screenshots.

**Real-time opening and glide.** Chromium 148 on a GeForce RTX 5070, 14 seconds per profile through 327 m with Kite Bite and Reel Reaper equipped. There were no browser errors.

| Profile | Tier | FPS | p95 ms | Worst ms | Peak draws | JS heap MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1600 × 900 | High | 59.93 | 16.8 | 33.3 | 47 | 30.45 |
| Android 800 × 360 at 4× | Medium | 59.50 | 16.7 | 66.7 | 39 | 30.28 |
| iPhone 844 × 390 at 2× | Medium | 58.43 | 16.7 | 133.4 | 39 | 30.28 |

The iPhone-size run still had a 133 ms pause. CPU-throttled Chromium does not establish performance in Safari or on a phone. On the build before the final pitch label change, three Tokyo → Syrup → Spindle → selector returns stabilized at 14 geometries, 3 textures, 9 programs and 135 event listeners. Used JS heap ranged from 31,289,968 to 31,334,916 bytes. This does not measure GPU memory or rule out long-session leaks.

See NightShift/Pass10 for road/REPORT.md, world/results.md, pit/index-844.jpg, input/trick.jpg, input/low-dive.jpg, race/loom-0-silk-3.jpg, race/loom-result.jpg and performance/loom10.json. References include [Three.js BufferAttribute](https://threejs.org/docs/pages/BufferAttribute.html), [CanvasTexture](https://threejs.org/docs/pages/CanvasTexture.html), [MDN multi-touch](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Multi-touch_interaction) and [WAI keyboard interaction](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/).

<a id="riptide"></a>

## Pass 11 | Riptide Tilt

**Pick the ninth ticket.** A sunlit swimming stadium runs on a repurposed pinball cabinet. Six mechanical five-digit counters track your score. A lifeguard with a brass whistle watches over springboard divers, flippers and a swimming race below your glider. The new **Trail goals** tab under **All 9** shows every challenge without changing race modes. Keyboard players can press **G** to see goals and **9** to choose this district.

**Scoring.** Keep to the mint chevrons on the inside of a moving steel shark. Red marks the danger zone. The first three graze boosts last 0.54, 1.18 and 2.6 seconds. The route mirrors on lap two and opens a pair of lanes at each of the three stations on lap three. A sweep pays 30, 30 and 60 credits respectively in races. Trials pay no credits. Earn the Pool Shark paint by finishing a race and the Extra Ball trail by grazing twice in one lap and completing the run.

**Practice and fixes.** A first joystick pass scored once. The next two approaches missed by roughly half a metre as the kart moved back toward center. I extended the outer edge of the scoring band from 5.95 to 6.45 m, kept the 3.12 m strike radius and adjusted the test driver's thumb input. These changes were tested together. The center lane stays clear. A deliberate collision spun out the kart, which regained 28 m/s near 161 m. One shield absorbs one ball. Rolling backward can't repeat the award. The same scoring windows grant boosts or strikes to rivals.

The first digital capture had blank scoreboards. Moving the drums in front of their surrounds fixed the digits. They settle within 362 ms. A culling fix also closed a gap at the edge of the sky here and at Spindle Riot. I folded a dark reversed shell into the chrome mesh to separate the sky reflection from the water without adding an outline draw.

**Export.** Blender MCP was unavailable. Isolated Blender 5.3.1 and Meshopt produced a 545,200-byte GLB. The hand-drawn graphics and moving stadium use runtime meshes. All 4,706 sampled collision rays hit within 7.76 cm of the expected deck. All 53 direction signs agreed with local bend direction, and the separate scenery test found no obstruction in 82,688 sampled rays. The 28 m wide circuit banks to 23°. The Drain Cut saves 53.47 m.

**Race checks.** On a fresh profile, scripted Chromium touch events drove a three-lap race from an 844 × 390 floating stick. The kart took the Drain Cut three times, caught six rings, landed cleanly on the upper deck three times and scored nine grazes without a hit. The production run finished first in 2:22.02 simulated time with 38,940 points and 120 sweep credits. An earlier development run finished fourth. Both prizes unlocked. The trail survived fitting, removal, refitting and a reload. A separate sequence earned all nine trails. No browser errors were recorded in these runs.

On a second touch run, all 643 surface samples cleared the deck. Minimum sampled camera clearance was 2.21 m. The mobile run peaked at 35 calls. Seven AI racers entered the water and five flew. Each circuit in the extracted playable ZIP completed a surface lap with a clean landing. In selection order the peaks were 65, 58, 50, 47, 49, 44, 40, 47 and 42 calls. All 11 ticket layouts passed, along with the standard desktop and touch visual suite. The full check passed 453 tests in 72 files, type checking and production packaging.

**Performance.** Fourteen seconds from the Riptide Tilt grid with Dawn Ray and Extra Ball covered about 345 m. These are real-time samples in Chromium 148 on an RTX 5070 with ANGLE D3D11. The mobile profiles emulate screens and CPU throttling on that same GPU.

| Profile | Tier | FPS | p95 ms | Worst ms | Peak draws | JS heap MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1600 × 900 | High | 60.00 | 16.7 | 16.8 | 43 | 23.36 |
| Android 800 × 360 at 4× | Medium | 58.63 | 16.8 | 83.3 | 35 | 23.19 |
| iPhone 844 × 390 at 2× | Medium | 59.14 | 16.8 | 83.3 | 35 | 23.11 |

Three trips from the garage through Tokyo, Spindle Riot and Riptide Tilt returned to 14 geometries, 3 textures, 9 programs and 138 listeners each time. Collected JS heap went from 24,037,324 to 24,040,820 bytes. That small sample does not measure GPU memory or exclude slow leaks. The long mobile frames rule out a locked 60 claim. Physical phones, Safari and sustained thermals remain untested.

**Evidence.** See [the final pass](NightShift/Pass11/race/tilt-2-95.jpg), [results](NightShift/Pass11/race/tilt-result.jpg), [trail goals](NightShift/Pass11/pit/earned-goals-844.jpg), [road tests](NightShift/Pass11/road/REPORT.md), [scene tests](NightShift/Pass11/world/results.md), [timings](NightShift/Pass11/performance/tilt11.json) and [return samples](NightShift/Pass11/performance/tilt-return11.json) beside the verification report.

Implementation references include Three.js [instancing](https://threejs.org/docs/pages/InstancedMesh.html), [geometry](https://threejs.org/docs/pages/BufferGeometry.html) and [canvas textures](https://threejs.org/docs/pages/CanvasTexture.html), plus [keyboard navigation for grids](https://www.w3.org/WAI/ARIA/apg/patterns/grid/).

<a id="ripjaw"></a>

## Pass 12 | Ripjaw Relay and the Last Bell

**What to play.** Open **Tab 13 → Cups → Ripjaw Relay**. Chase the same seven rivals from Syrup Avalanche through Spindle Riot to Riptide Tilt. The opening slide rewards handling, the long gap rewards a light, fast build, and acceleration matters most in the ball lanes. The cup uses the existing point table. The starting ticket shows your banked points alongside the strongest rival's tally. Earlier previews had predicted a finish from grid slots before the race began. Predictions now start at green.

**Three crests, six finishes.** A top-three finish in the relay earns Tidebreaker. Its shaved-ice dorsal, cloth tails and pinball flippers recall all three stops. The jaws bite and the fins swing up when you trick or boost. Win any cup outright to unlock its gold foil. Equip the prize and use the Gold or Ink switch on the championship poster. The finish choice follows you across eligible crests. Unupgraded crests keep their original inks. Older saves have no recorded distinction between 1st and 3rd, so they keep all earned gear and can earn foil on a new win. Progress stays in the same browser at the [same origin](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage), including the port.

See [all three posters](NightShift/Pass12/pit/new-844.jpg), [Tidebreaker’s moving parts](NightShift/Pass12/gear/tidebreaker.png) and [fit checks](NightShift/Pass12/gear/REPORT.md). The wearable adds 218 triangles and one draw in the sampled garage view. The initial spring was 8 cm taller and clipped the smallest preview. It now contracts with the jaw. Sixty combinations of drivers, chassis and crests passed pose checks, with 192 sampled clearance checks against the antennae.

**Metro.** The [incoming train](NightShift/Pass12/world/before-mobile-metro-565.jpg) had a blank cab. On the [Last Bell](NightShift/Pass12/world/after-mobile-metro-565.jpg), an ant in a dispatcher's cap works a brake yoke inside a brass pocket watch. The bodywork carries lightning bolts, lit windows and passengers. The pilot stays visible as carriages disappear into the exit. See the [gameplay clip](NightShift/Pass12/world/last-bell.webm) and [art and collision checks](NightShift/Pass12/world/results.md). The new parts fit the original envelope in 4,800 sampled train positions. Scripted main-route visits peaked at 54 desktop and 51 touch draws both before and after. Both the train and crest are custom Three.js geometry. The train uses the earlier Blender mesh for dimensions. No fresh Blender export was used for this pass.

**Playtest.** The first scripted joystick attempt finished fourth on the ice and missed the Drain Cut in the faster Flint Trike. A fixed sweep timed for a different kart was unreliable. The revised test driver steers toward the service lane and accounts for sideways speed until the kart crosses the fork. The fork threshold and kart controls stayed unchanged. [First attempt on ice](NightShift/Pass12/practice/first-ice.jpg) and [missed entry](NightShift/Pass12/practice/tilt-0-drain.jpg).

**Full championship run.** Chromium touch input through the floating joystick on an 844 × 390 layout completed nine races on a single fresh profile. Phantom and the Flint Trike took first overall in each Rookie series, with 28, 33 and 36 points. The driver resumed after the opening round of each cup, earned each crest and its gold edition, equipped it, removed it, tried both finishes and reloaded. The browser logged no errors. On Ripjaw Relay, the driver took all nine shortcuts, launched three ice waves, caught six ribbons, banked all three landings and scored eight grazes with zero strikes. The three races took 157.13, 140.33 and 123.77 simulated seconds. The script uses a seeded field and a stepped clock. See the [run data](NightShift/Pass12/race/run.json), [glider controls](NightShift/Pass12/race/loom-0-silk-3.jpg), [winning score](NightShift/Pass12/race/rip-3-finish.jpg) and [all three prizes](NightShift/Pass12/race/rip-fitted.jpg).

**Metro performance.** Two separate local production builds on the same RTX 5070 ran the same 27-second approach with Rail Punch and Dawn Ray. The Android profile used Chromium 148, an 800 × 360 viewport, medium quality and 4× CPU slowdown. Both runs reached 587.1 m. A single sample per build cannot establish a speedup. These passes measure the approach and initial tunnel, not a full race. The separate moving-train comparison above samples the hazard itself.

| Build | FPS | p95 ms | Worst ms | Peak draws | Collected JS MiB | Textures | Programs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Pass 11](NightShift/Pass12/timings/metro-before12.json) | 59.45 | 16.8 | 83.4 | 45 | 26.25 | 15 | 29 |
| [Pass 12](NightShift/Pass12/timings/metro-after12.json) | 59.63 | 16.8 | 66.7 | 45 | 26.44 | 14 | 26 |

A separate [26-second run with gold Tidebreaker and Rail Punch](NightShift/Pass12/timings/metro-gold12.json) used preloaded gear to isolate rendering. The longest frames rule out a locked 60 FPS claim. All three profiles shared the desktop GPU. [CPU throttling](https://developer.chrome.com/docs/devtools/performance/reference) does not reproduce mobile GPU performance or sustained thermals. Safari and physical phone performance remain unverified.

| Profile | Tier | FPS | p95 ms | Worst ms | Peak draws | Collected JS MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1600 × 900 | High | 59.73 | 16.8 | 99.9 | 51 | 26.52 |
| iPhone 844 × 390 at 2× | Medium | 59.46 | 16.7 | 83.4 | 45 | 26.30 |
| Android 800 × 360 at 4× | Medium | 57.94 | 16.8 | 133.5 | 45 | 26.30 |

**Checks.** Three [return cycles](NightShift/Pass12/timings/metro-return12.json) through Metro, Syrup Avalanche, Spindle Riot and Riptide Tilt with gold Tidebreaker and Rail Punch came back to 14 geometries, 3 textures, 9 programs, 143 listeners and a single frame each time. Collected JS heap was 24,149,276, 24,135,256 and 24,149,932 bytes. The counters do not measure GPU memory or exclude slow leaks.

The full check passed 470 tests in 73 files and the production build. All nine surface laps from the freshly extracted playable ZIP landed cleanly, with peaks of 65, 58, 50, 47, 49, 44, 40, 47 and 42 draws in selection order. The desktop and mobile steering suite passed, including reversals of the floating joystick. Screenshots cover the [smallest landscape grid](NightShift/Pass12/grid/568.jpg), [Cups at 568 px](NightShift/Pass12/pit/champ-568.jpg) and the [mobile steering run](NightShift/Pass12/visual/visual-qa-2026-12-26T02-08-05-373Z-mobile-left-turn.jpg). The poster and standings review covered 36 seeded cases at nine sizes. The grid test checked for overlap with gameplay controls and instruments at six sizes. Old saves resumed on both desktop and touch.

UI references include the W3C guidance on [dialog focus](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and [tables with two headers](https://www.w3.org/WAI/tutorials/tables/two-headers/).

## Pass 13 | FM 88.8 and the fast workshop

Tokyo's launch straight now has a pirate radio crew. A DJ leans over a deck while 18 fans on nine balconies wave to the cars. A second broadcaster calls the turn into the giant cassette. Compare the [blank wall](NightShift/Pass13/world/control-mobile-tokyo-12.jpg) with [the new crew](NightShift/Pass13/world/after-mobile-tokyo-12.jpg), [watch the drive](NightShift/Pass13/world/pirate-radio.webm) or see the [live joystick turn](NightShift/Pass13/visual/visual-qa-2026-12-26T02-26-10-740Z-mobile-left-turn.jpg). The [geometry sweep](NightShift/Pass13/world/results.md) measured at least 2.57 m from the asphalt edge for static objects and 4.14 m for the moving crew. The video uses a synthetic clock. No timing measurements rely on playback.

### What loads

Each race imports its own scenery and one road family. [Road parity](NightShift/Pass13/road/REPORT.md) covered the visible geometry of 90 meshes and all 38 mapped textures across nine races. A direct [workshop visit](NightShift/Pass13/workshop/launch-shop.jpg) now skips district scenery, map GLB, opponents and track shader preparation. Entering a race from that route loads the chosen district. The local launcher answers unchanged file requests with an ETag. [Eight navigation checks](NightShift/Pass13/workshop/report.json) covered the same district, a switch to Tilt, Escape and touch Back. The launcher recorded 146 responses with status 304. All seven opponents joined on race entry. The [launch panel](NightShift/Pass13/pit/mobile-district.jpg) reports actual startup stages. A [retry test](NightShift/Pass13/pit/README.md) recovered after three deliberately broken resource loads.

### Measurements

[Alternating paired launches](NightShift/Pass13/paired/samples.json) compared the previous and current local packages with HTTP cache disabled, Chromium at 800 × 360, 4× CPU throttling, three launches per build and route. Times are medians in milliseconds from navigation to removal of the loading panel after first render. KiB counts cover encoded JavaScript subresources requested before that marker. The [ten-entry sweep](NightShift/Pass13/all/samples.json) checked district selection separately.

| Entry | Ready before → after | Longest task before → after | JS KiB before → after |
| --- | ---: | ---: | ---: |
| Direct workshop | 4,036 → 1,373 | 865 → 435 | 1,355 → 1,119 |
| Tokyo | 3,951 → 3,954 | 822 → 723 | 1,355 → 1,182 |
| Metro | 3,799 → 3,721 | 849 → 706 | 1,355 → 1,192 |
| Tilt | 2,557 → 2,599 | 827 → 741 | 1,355 → 1,164 |

The workshop opened 66% sooner. Race entries load less JavaScript but show no consistent improvement in total ready time. Static scene construction and shader preparation still need profiling. One separate Tokyo device run took 4.89 s to start.

[Previous](NightShift/Pass13/timings/tokyo-before13.json) and [new](NightShift/Pass13/timings/tokyo-after13.json) 16 s Tokyo runs on the extracted releases used the same Android emulation, Tidebreaker foil and Tokyo trail. Peak draws went from 52 to 55 and collected JS heap from 26.26 to 29.66 MiB. FPS measured 59.50 and 59.69 with 16.8 ms p95 for both. Runs covered 301 and 307 m. The extra art costs memory and the small FPS difference is inconclusive. [Three workshop returns](NightShift/Pass13/timings/radio-return13.json) through Tokyo, Metro and Tilt held at 14 geometries, 3 textures, 9 programs and 143 listeners. JS heap after collection was 22.95, 22.94 and 22.94 MiB. This short test cannot exclude slower leaks.

[Desktop, Android and iPhone layouts](NightShift/Pass13/timings/radio13.json) measured 60.00, 59.69 and 59.88 FPS on the same RTX 5070 Windows host. Android peaked at 66.6 ms per frame. These are Chromium emulations. Physical phone GPU, heat, battery and iOS Safari remain unmeasured. The full check passed 485 tests in 76 files and built production. Desktop and touch steering passed. [Nine extracted ZIP races](NightShift/Pass13/release/race.json) landed cleanly with peak draw counts of 63, 55, 50, 49, 49, 42, 42, 51 and 42 in district order.

The loading work follows [Vite's dynamic chunk preloading](https://vite.dev/guide/features.html#async-chunk-loading-optimization), [Rollup's shared chunk controls](https://rollupjs.org/configuration-options/#output-manualchunks), [cache revalidation](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching), [cooperative yielding](https://developer.mozilla.org/en-US/docs/Web/API/Scheduler/yield) and [Resource Timing](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming). The [story plan](AntCart/CAMPAIGN_PLAN.md) is a design handoff. This release contains the three existing cups and the radio world art. Campaign implementation is in a separate checkout pending integration.

## Pass 14 | The rainwater post office

Ant couriers in lanternfish submersibles now work the rooftop mail exchange. Follow the striped lane edge to the [working model above the dive](NightShift/Pass14/world/gate-mobile-roof-779.jpg). The [empty tank wall](NightShift/Pass14/world/before-mobile-roof-890.jpg) now has [sorting wheels, tube capsules and tugs](NightShift/Pass14/world/gate-mobile-roof-890.jpg). At four matched points the new scenery added five submissions. The [clearance sweep](NightShift/Pass14/world/results.md) sampled 30 poses, with at least 3.21 m of lateral clearance and 9.30 m overhead. Refraction still ripples the small tugs near the window seams. The lock above water gives a clearer view. The post office uses procedural Three.js geometry.

The floating stick's suggested rest now permits a full dive on a 568 × 320 phone while keeping the thumb 22 px inside the glass. Compare the [original flight cue](NightShift/Pass14/stick/before-568-neutral.jpg) with [neutral](NightShift/Pass14/stick/after-568-neutral.jpg) and [full dive](NightShift/Pass14/stick/after-568-dive.jpg). Pitch reached 1.00, up from 0.715. The same lateral sweep yielded 0.948 on both builds. The ring moves inward only when it would clip. Actual steering stays relative to the contact, so a finger placed right at an edge can still run out of travel. The [touch tests](NightShift/Pass14/stick/README.md) covered simultaneous steer, drift and fire, gliding, cancellation and rotation.

### Launch work

- Quantizing each primitive's colors once and packing signed normals during assembly cut the median for 18 scenery models from 170.1 to 40.8 ms in [nine alternating pairs](NightShift/Pass14/batch/packed.json). A [separate comparison](NightShift/Pass14/batch/compare.json) passed identical source meshes to both packers across all nine races. All 43,170,615 bytes of positions, normals, colors and indices matched across 102 geometry batches.
- [Eight-racer assembly](NightShift/Pass14/racer/README.md) fell from 607.5 to 270.9 ms after decoding the compressed vertex layouts directly. All 435 buffers and 200 pose samples matched. This test starts after GLB decoding.
- [Tokyo](NightShift/Pass14/batch/tokyo-new.jpg), [Roof](NightShift/Pass14/batch/roof-new.jpg) and [Metro](NightShift/Pass14/batch/metro-new.jpg) have separate gutter marks and sharp bands of reflected light. The asphalt grain repeats on a small screen while hand-drawn details span the full print. Median [canvas work for both roads](NightShift/Pass14/batch/ink.json) fell from 292 to 82, 281 to 66 and 281 to 55 ms, respectively, over five alternating pairs. These microbenchmarks used Chromium at 4× CPU throttling. They measure overlapping stages and should not be added to estimate total time.

### Local package measurements

[Three alternating pairs per entry](NightShift/Pass14/paired/samples.json) at 800 × 360, 4× CPU throttling, cache disabled. Times in milliseconds. The development machine also ran other work during this test. The ranges matter.

| Entry | Previous median (range) | Updated median (range) | Median longest task before → after |
| --- | ---: | ---: | ---: |
| Workshop | 1,709 (1,297–2,090) | 1,791 (1,170–1,855) | 547 → 513 |
| Tokyo | 5,670 (3,895–6,144) | 3,970 (3,006–4,454) | 1,024 → 578 |
| Roof | 3,190 (3,069–4,068) | 2,891 (2,313–3,042) | 757 → 555 |
| Metro | 3,689 (3,639–4,494) | 2,868 (2,866–3,774) | 711 → 478 |
| Tilt | 2,537 (2,478–3,645) | 2,114 (2,045–2,946) | 785 → 499 |

Matched Tokyo runs [before](NightShift/Pass14/timings/tokyo-before14.json) and [after](NightShift/Pass14/timings/tokyo-after14.json) covered 307.06 m with the same foil and trail. Peak draws stayed at 55. Collected JS heap fell from 29.70 to 26.31 MiB, with backing storage near 23.52 MiB in both. The 16 s samples measured 59.44 and 59.50 FPS. Worst frame time remained about 67 ms. [Three returns](NightShift/Pass14/timings/radio-return14.json) through Tokyo, Roof, Metro and Tilt each ended with 14 geometries, 3 textures, 9 programs and 143 listeners. Collected heap varied by less than 3 KiB. These are Windows RTX 5070 measurements with mobile emulation. No conclusion on physical phone thermals or sustained 60 FPS follows.

The final check passed 498 tests across 79 files plus TypeScript and production compilation. [Nine extracted ZIP smoke runs](NightShift/Pass14/release/race.json) landed cleanly. Draw peaks were 63, 56, 50, 49, 49, 42, 42, 51 and 42. Inspected [desktop](NightShift/Pass14/visual/visual-qa-2026-12-26T02-42-37-058Z-desktop-left-turn.jpg) and [mobile steering](NightShift/Pass14/visual/visual-qa-2026-12-26T02-42-37-058Z-mobile-left-turn.jpg).

References include [Three.js buffer layout](https://threejs.org/docs/pages/BufferAttribute.html), [r176 index selection](https://github.com/mrdoob/three.js/blob/r176/src/core/BufferGeometry.js), [canvas patterns](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/createPattern), [canvas performance](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas) and [browser storage scope](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).

### Windows WebKit limitation

The [nine-second rooftop drive](NightShift/Pass14/timings/gate14.json) measured 60.00 FPS on desktop Chromium, 59.78 in the Chromium iPhone viewport and **23.26 in Playwright WebKit 26.4 on Windows**. All three displayed the race without console or page errors. The WebKit result is below target. Its physical draw count peaked at 44 and its internal 3D scale reached 0.75. In a [diagnostic run](NightShift/Pass14/timings/webkit-isolation14.json) a blank page averaged 33.6 animation callbacks per second. Suppressing all scene and fullscreen draws for two short windows gave 23.6 and 21.7 FPS while the game and HUD continued running. The complete game measured 21.1–23.2 during the same run. This isolates the draw submissions only. Browser compositing, scheduling and host load remain possible factors. These figures do not measure actual iPhone Safari.

## Campaign release | Last Seat on the Night Run

Choose **Story** at the [title screen](NightShift/Campaign/story-workshop/menu.jpg). The courier at the start of [Midnight Tokyo](NightShift/Campaign/story-workshop/opening.jpg) gets one vacant grid slot. Run three cups through nine districts, earn rivets and decide what to fit at [Tick's workbench](NightShift/Campaign/story-workshop/motor.jpg). The three parts and three abilities each have two ranks. The three equipped parts can work together, while one ability is active at a time. They affect Story races only.

First Rookie finishes pay at least 30 rivets and one sealed matchbox. The [odds screen](NightShift/Campaign/story-workshop/odds.jpg) explains the four rarities before opening. Repeats pay five rivets. All 16 paints can also be bought directly with earned currency. No money or account is needed. Your [race slip and equipment](NightShift/Campaign/story-workshop/resume.jpg) are local to the browser profile and server address. Mid-race returns restart the current leg on its saved grid.

### Integration and tests

- **527 tests in 81 files** passed with TypeScript and the production build. The [nine-race campaign](NightShift/Campaign/story-stock/run.json) used real game simulation, seeded opposition, automated joystick contacts and an accelerated presentation clock. Phantom and Flint Trike won all three cups on stock parts with all nine boxes sealed. [Elite rematches](NightShift/Campaign/story-stock/elite.jpg) opened after the ending. This verifies one path through the game. It does not establish the difficulty for a new player.
- The [extracted ZIP run](NightShift/Campaign/story-workshop/run.json) finished eighth in Tokyo as Vex, paid 30 rivets for the motor, opened a matchbox, reloaded the receipt and fitted the paint. [Roof](NightShift/Campaign/story-workshop/roof-stick.jpg) loaded with acceleration increased from 13.5 to 13.905 m/s² and ended in third. Both runs checked that ordinary saves stayed separate. [All nine surface runs](NightShift/Campaign/checks/race.json) from the ZIP landed cleanly. Peak calls were 63 or below. The [11 garage layouts](NightShift/Campaign/story-tickets/ticket.json) passed with the new Story → Quick Race → Garage keyboard order.
- [Storage tests](NightShift/Campaign/story-storage/report.json) opened one box from two tabs and checked for a single award. [Launch checks](NightShift/Campaign/story-guard/both.json) covered invalid course links, concurrent starts, unreadable saves and a failed write with [visible retry feedback](NightShift/Campaign/story-guard/quota.jpg). The preview stayed within 1.5× its CSS dimensions at 3× device density. [Windows WebKit](NightShift/Campaign/story-guard/webkit-moving.jpg) reached a moving grid with touch controls. Web Locks serialize writes where available. Without that API, the version check cannot guarantee simultaneous writes from independent browser processes.
- [Real-time Chromium measurements](NightShift/Campaign/story-profile/measurements.json) on Windows with an RTX 5070 recorded 300 intervals per layout. Desktop 1365 × 768 and emulated touch 844 × 390 at DPR 1 both averaged 60.0 FPS. The 95th percentile was 16.7 ms on desktop and 16.8 ms on touch. Maximum calls were 59 and 50 respectively. Across five workshop returns on each layout, visible canvas counts stayed at 2, listeners at 150, and node counts at 2,363 and 2,342. From the first workshop return to the fifth, collected heap increased 0.15 MiB and 0.30 MiB respectively. From before loading Story to the fifth return it grew by 1.04 MiB and 1.05 MiB. Longer sessions, actual devices and GPU memory remain unverified. The earlier Windows WebKit 3× result is still below target.

### Blender work

The [editable Blender file](NightShift/Campaign/story/Tab13.blend) contains the punched cassette, hinged parcel, upgrade parts and crown. View the [front](NightShift/Campaign/story/foundry-front.png) and [rear](NightShift/Campaign/story/foundry-rear.png). The team used Blender MCP in an isolated Blender 5.3.1 session. The installed add-on reported protocol 22 while the connector expected 23. Inspection, authoring and export succeeded without updating the add-on. The game loads a 295,132-byte Meshopt GLB on demand. Eleven attachment origins and ink hulls survived compression. [Five chassis checks](NightShift/Campaign/story-art/report.json) sampled 181 wing positions each. The smallest sampled separation was about 25 mm. The [foundry report](NightShift/Campaign/story/QA.md) records the limits of this test and how to reproduce the asset.

Implementation references include [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API), [HTML storage](https://html.spec.whatwg.org/multipage/webstorage.html), [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) and [glTF Transform Meshopt](https://gltf-transform.dev/modules/functions/functions/meshopt).

### Faster clearance checks

A parallel test run in the second checkout timed out on the 40-seed curb clearance check. The validator now skips a distance calculation if either coordinate alone rules out a closer pair. Two runs in each order on this PC produced identical serialized layouts and validation data for seeds 1 through 40. The [timings](NightShift/Campaign/checks/template-14.json) cover those 40 builds and validations in a separate Node harness. They fell from 9.05 and 9.29 seconds to 2.14 and 2.27 seconds. The three focused tests passed with their existing limits. This speeds up course testing and does not measure race FPS.

### Mica and finish recovery

Follow the [gold diamond](NightShift/Campaign/story-latest/grid.jpg) on the map and look for Mica’s violet, cyan and gold paint. Beating Mica adds a notch to the portrait radio, up to nine visible notches. The tape log keeps the full count.

- [Race again](NightShift/Campaign/story-retry/timeout.jpg) preserves the grid on timeout. Refit lets you change equipment. A seeded failed cup followed by an actual replay produced [one settlement](NightShift/Campaign/story-retry/run.json), including after reload.
- [Retry save](NightShift/Campaign/story-retry/quota.jpg) holds a finished race in memory when a write fails. Stay on the page until it succeeds. A two-tab run at 568 × 320 triggered [Load latest](NightShift/Campaign/story-latest/changed.jpg). The older result could not overwrite the [newer prize](NightShift/Campaign/story-latest/latest.jpg).
- [Ability checks](NightShift/Campaign/story-abilities/results.json) drove the same trick with three setups. The stock landing boost had 1.25 s left at the sample. Two spring ranks brought it to 1.35 s, with Catchlight II taking it to 1.45 s. Bellows II raised the water exit sample from 1.15 to 1.31 s. Test fixtures supply the equipment and advance the clock. Run the three scripts named `campaign-retry-qa.mjs`, `campaign-stale-finish-qa.mjs` and `campaign-abilities-qa.mjs` under `scripts/` with Node against the development server on port 5174.

## Pass 15 | Maki Switch, 10:23 p.m. EST

**Choose Garage → Maki Switch**, or press **0** in the garage or circuit index. This is a bonus circuit in Quick Race and Time Trial. The three championship cups still have nine races and the existing Story save format is unchanged.

[See the Prawn Express](NightShift/Pass15/world/final-desktop-maki-29.jpg) and [the market from the air](NightShift/Pass15/checks/maki-MobileFlight.jpg). The 1,455 m route runs along a 26 m conveyor, then cuts across market stalls and into a [shrimp wash](NightShift/Pass15/checks/maki-MobileDrift.jpg). The raised [Wasabi Cut](NightShift/Pass15/course/touch-bridge-apex.jpg) saves 51.34 m. Two sushi rings can lift a glider to the upper landing. The [editable Blender file](NightShift/Pass15/maki.blend) contains the road, collision deck, chopstick rail, triggers and updraft hoops. The animated trains, knife-cut maki tunnel, stalls and other market scenery are generated in Three.js. An isolated Blender 5.3.1 factory session ran the road build through Blender MCP, with protocol 23 on both sides. Meshopt reduced the GLB from 2.81 MB to 562 kB. The temporary session was closed.

### Collect both rewards

- Finish a full Quick Race to unlock [Bento Burn](NightShift/Pass15/verified/maki-paint.jpg).
- Follow the lime arrows and hit the express lanes on **both sides** of the straight in one lap. The plates change sides on lap two. [Both lanes open on lap three](NightShift/Pass15/verified/maki-2-66.jpg) and a pair pays a 2.45-second boost. Finish the race to claim [Salmon Tail](NightShift/Pass15/verified/maki-shop.jpg). Equip either reward in the Pit Shop.
- A [three-lap test](NightShift/Pass15/verified/trails.json) from the extracted ZIP used the floating stick against seven AI opponents with accelerated timing. It hit all nine targets. Rivals hit 20. The game [awarded both items](NightShift/Pass15/verified/maki-result.jpg) and the test equipped them, removed and restored the trail, reloaded, then checked it [underwater](NightShift/Pass15/verified/salmon-tail-hydro.jpg) and [in flight](NightShift/Pass15/verified/salmon-tail-wings.jpg). No console errors appeared in that run.

### Checks and limits

[550 tests across 85 files](NightShift/Pass15/checks/p15-check.log) passed, followed by TypeScript and the Vite build. [All ten courses](NightShift/Pass15/checks/race.json) completed one automated surface lap with clean landings in the extracted release. Maximum draw count was 63. Maki peaked at 49 on that run and 45 in a separate [touch run](NightShift/Pass15/checks/mobile.json). The [course probes](NightShift/Pass15/course/README.md) found no misses in 4,700 collision rays and a 13.32 cm worst sampled height difference. See the [art review](NightShift/Pass15/world/results.md), [menu checks](NightShift/Pass15/tickets/ticket.json) and [visual report](NightShift/Pass15/checks/visual-qa-2026-12-26T03-19-43-460Z.json).

A stationary tap after repeated joystick gestures delivered pointer down and up but sometimes no click in Chromium emulation. The results buttons now recover a missing click after 100 ms. [Synthetic checks](NightShift/Pass15/checks/taps.json) in Chromium and Windows WebKit covered single activation, native click, cancellation, drag, secondary finger and leaving the screen. The extracted gameplay test reached the store on the first tap.

**Performance remains uneven.** On Windows and an RTX 5070, two samples of 360 real frame intervals per layout gave the following results. [Run one](NightShift/Pass15/speed/maki.json) sampled the launch straight. [Run two](NightShift/Pass15/trace/maki.json) also recorded slow frames and browser long tasks.

| Chromium setup | Mean FPS by run | p95 frame time | Slowest frame | Peak draws | Collected JS heap |
| --- | --- | --- | --- | --- | --- |
| 1365 × 768 desktop, High | 57.4 / 35.9 | 16.8 / 33.3 ms | 683 ms | 44 | 13.0 MiB in run one |
| 844 × 390 touch, 3× screen, 4× CPU slowdown, Medium | 51.3 / 58.2 | 16.8 / 16.7 ms | 850 ms | 35 | 12.8 MiB in run one |

The repeat showed slow frames without corresponding main-thread long tasks. Their cause remains open. The touch renderer used a 1.25 pixel ratio with adaptive scaling. These short desktop measurements do not establish performance on physical phones or a sustained 60 FPS.

Implementation references include [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html), [CanvasTexture](https://threejs.org/docs/pages/CanvasTexture.html), [MDN Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) and [Touch Events](https://developer.mozilla.org/en-US/docs/Web/API/Touch_events).
