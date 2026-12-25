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
