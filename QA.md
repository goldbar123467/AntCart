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
