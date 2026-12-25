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
