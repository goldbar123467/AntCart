# AntCarts Night Shift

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
