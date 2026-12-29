# AntCarts | Night Shift

After the last train, Tick flips over a soda can and opens his four-arm welding shop. Pick a driver and a salvaged kart at **Tab 13**, choose a circuit and class, then take on seven rivals. Quick Race uses the current setup. A race lasts three laps, without a time limit on Rookie. Pro and Elite have 215 seconds on the clock, and more on a longer circuit.

## Run locally

Use Node.js 22.18+ and npm. Run `npm ci` and `npm run dev`, then open [the local game](http://127.0.0.1:5174/). For a production build run `npm run build` and `npm run preview`. Use the URL printed by Vite. The static files in `dist/` expect the root of a web server.

The separate Windows release ZIP includes the compiled game. Extract it, run `Play.cmd` and keep the console open. It needs Node.js and a WebGL 2 browser. No npm install, account, or external service is required to race.

For a quicker start on the lift, append `?garage=1` to the local game address. This opens Tab 13 without downloading a circuit mesh. Choosing a race or returning to the title from that link loads the selected scene. The local launcher rechecks cached assets against the current release. The opening panel shows the loading stage and offers **Retry** if an asset fails.

| Input | Action |
| --- | --- |
| W / Up | Accelerate. Use W for level flight. Press it while the start count shows 1 for a launch boost. |
| A, D / Left, Right | Steer or bank the glider |
| S / Down | Brake, reverse or dive in flight |
| Up / Shift in flight | Trade airspeed for lift. Level out before contact. |
| E | Hop on road or underwater. Perform a trick at launch. When **Hop!** lights up under the kart, it clears the Volt behind you. |
| Shift + steering | Charge a drift through a bend. Release Shift at lime for a mini boost or at magenta for a full one. |
| Drag the lift | Rotate the live preview |
| Q / Space | Cycle / use an item |
| Esc / R | Pause / restart |
| Touch | Turn the device sideways. Drag on the left to steer with the floating joystick. It follows long sweeps so you can countersteer immediately. Gas is automatic. |
| Right thumb | Tap Drift to hop or hold to drift. Release at lime or magenta. Hold Brake to reverse. Item fires and Swap cycles your stock. |
| Touch flight | Start at **Drag** for full travel on small screens. Push up for lift and down to dive. Tap Trick on the ramp or in the first half of a glide. |
| F3 | Toggle frame statistics on desktop. |
| Gamepad | Left stick or D-pad steers and pitches the glider. RT or A accelerates, LT or B brakes. RB hops, does tricks and holds a drift. LB or X fires, Y swaps, Start pauses. |
| Gamepad in menus | Stick or D-pad moves, A selects, B goes back. |

Saves stay in this browser profile at the address printed by the launcher. To keep the same local save when you update, stop the previous game server with Ctrl+C before running the new copy. If the launcher uses a different port, the browser opens a separate save.

## Story | Last Seat on the Night Run

Tokyo, 2091. You’re the courier who delivers a cancellation slip. Tick punches your badge into a provisional racing licence. The champion decides who gets a place on the overnight grid.

Choose **Story** on the title screen. Use **Change ride** before a cup to pick any of the four drivers and five karts. **Tape log** replays the broadcasts. The optional stamp on each circuit is a driving challenge. You can qualify without collecting stamps.

| Cup | How to advance |
| --- | --- |
| Midnight Pirate | Finish Tokyo, Roof and Metro in any position. Claim a free ability after Metro. |
| Paper Sun | Finish the cup in the top three. |
| Ripjaw Relay | Take first overall to become champion and unlock rematches. |

If you miss a cut, **Rewind final** repeats that last race with the same gear. **Rerun cup** starts the three races over. Keep your parts and stamps. Each Rookie circuit pays its main prize once. A first finish is worth at least 30 rivets, enough for one upgrade, even in eighth place. The story workshop uses rivets. The ordinary Pit Shop and its Crumb Coins stay separate.

At the workshop, fit the click-pen motor for acceleration, the emery patch for sharper turns or the watch spring for longer clean landing boosts. Parts cost 30 then 60 rivets. Equip one ability at a time. **Splice** keeps drift charge during corrections, **Bellows** boosts on resurfacing and **Catchlight** rewards clean tricks. The first ability is free after Metro, further abilities cost 30 and second ranks cost 45. Story tuning applies only in Story.

Every first Rookie finish gives a sealed matchbox. Open it in **Parcels** or save it. All 16 paints can also be bought directly with earned rivets. The initial odds are 60% Common, 28% Rare, 10% Epic and 2% Legendary. After four consecutive Common or Rare draws, the next box is 98% Epic and 2% Legendary. A duplicate pays five rivets. Paint is cosmetic and boxes are optional.

The browser remembers your next event. If you leave a live race, resume from that race’s starting grid. Other modes keep their own records.

## Championship

Pick your driver, chassis and class at **Tab 13 → Cups**. The same seven rivals follow you through three races. Watch the small **CUP** rank next to the timer. It predicts your overall finish if the current order holds. Lime means you’re on the podium. Pink means you need another pass.

| Cup | Three-race schedule | Top-three trophy |
| --- | --- | --- |
| Midnight Pirate | Midnight Tokyo → Neon Rooftop → Metro Driftway | Reel Reaper, a skull with a spinning cassette eye |
| Paper Sun | Yuzu Breakwater → Koi Kiln Springs → Misprint Mile | Dawn Ray, a folded manta kite |
| Ripjaw Relay | Syrup Avalanche → Spindle Riot → Riptide Tilt | Tidebreaker, a spring-loaded shark with split fins |

Finish **first overall** to unlock the gold foil edition of that cup’s trophy. Equip it in **Cups**, then tap **Gold** or **Ink** to switch finishes. Your choice applies to every trophy you have upgraded. Earlier podium saves keep their gear. Win the cup again to add the gold finish.

The starting ticket shows your points and the highest-scoring rival from the previous races. Live projections begin at green. On Ripjaw Relay, release two drift boosts on the syrup, pull the joystick up to catch the kite ribbons and graze the shark from the mint lane. Look for the left fork at the end of the ice bends, after the dye vat and just beyond the pool.

Each race pays 12, 9, 7, 5, 4, 3, 2 or 1 championship points in finishing order. A tie goes to whoever placed higher in the latest race. Rivals have different strengths. A nimble build can take the hot springs while a heavy rail brawler has an advantage in the flooded canal. Look for the clockwork pilot of the Last Bell express in the Metro. Watch the lane warning and slip to the other side before the train reaches you.

Finish a race to save that cup’s next start in your browser. **Resume** brings back the original class, driver and chassis. A timeout leaves the round open for another try. Tap **Race details** for the splits, paint and trail rewards. Tap **Cups → Equip** to fit a trophy alongside your paint and trail. If storage fails, you can still follow **Next race** through the remaining stages, but this run won't save gear.

## Tape duel

Select **Tab 13 → Time Trial** to run three solo laps. The stopwatch begins at the stripe. Your fastest completed lap returns as a scanline racer on the next lap, complete with its original body, chassis, stunts, wings and prop. A negative split means you reached this point sooner. Take the same cut or try a faster line. **Race tape** restarts the trial. The main menu's **Quick race** always starts a Grand Prix.

Each circuit and class has its own local tape. Change chassis and driver to challenge it. No rivals, random boxes, stock use, coin awards or Grand Prix records apply in a trial. Track hazards, ramps, boost pads and last-lap changes stay live. If the browser blocks storage you can still chase a tape during the session.

## Passing and drifting

Follow a fast rival about 4 to 14 metres behind until the slipstream bar reads **Pull out!**. Steer out of line to earn a brief slingshot. You must move sideways under your own steering. Contact, airborne racers, different decks and a running boost block the reward. Rivals can use the same move.

Hold drift with about one third of a stick sweep. Feather the slide with less pressure or countersteer briefly to catch it. A committed change of direction starts the next slide. Sparks and meter share three colors. Orange is building. Lime, past the white tick, is worth a 0.45 second mini boost. Magenta is full and worth 1.16 seconds. The charge builds in bends, on the shortcut and through banked water. On a straight it builds at a fifth of that rate, so weaving gains little over a good line.

Press the throttle while the start count shows **1**, or Drift on a touch screen, for a launch boost. The later you press, the longer it lasts. Holding it from earlier in the count gives an ordinary start.

Walls take speed by how hard you meet them. A brush costs about 7%, driving straight in about 40%, and more on a narrow shortcut. Only a real hit loses a drift charge. The brake also works in the middle of a boost.

The whole road is clean up to the painted edge strip. Only the strip slows you, and it rattles and throws grit when it does. Running into the back of a rival shoves that kart forward instead of stopping yours. In single races the leaders ease off a little when they get far ahead, by up to 15% in Rookie, 9% in Pro and 4% in Elite, and rivals far behind gain up to 5%. Cups, Story and Time Trial never adjust to you.

## Controls and graphics

The race runs at 60 steps a second and is drawn between steps, so motion stays even on 120, 144 and 240 Hz displays. **Auto** aims for the display's own refresh rate up to 144 Hz. It opens a 4K screen at 81% resolution, sharpens it once there is room, and gives up an effect tier if lowering the resolution does not help. High, Medium and Low keep the tier you pick. If the title screen says your graphics card is not being used, turn on hardware acceleration in the browser's system settings and restart it. No graphics setting makes up for that.

Pause or open Settings for Graphics, Live stats, Auto-accelerate, Split arrows and Haptics. The stick has a 13.5% deadzone and 65 to 80 CSS pixels of travel. With arrows, drag vertically on a direction to adjust glider pitch. Turning a touch display upright during a race suspends the race clock. Rotate back to continue. Unsupported vibration or audio is skipped.

A gamepad needs the browser's standard layout, which common Xbox and PlayStation pads have. Press any button to wake it. Haptics also switches its rumble. Unplugging it during a race pauses the game. Browsers only allow sound after a click or a key, so press one if the game is silent.

Auto chooses from High, Medium and Low. High draws real-time shadows. Medium and Low stamp contact shadows under the grid. Low limits density to 1, Medium to 1.25 on touch or 1.5 on desktop, and High to 1.5 on touch or 2 on desktop. A two-second window under 45 FPS lowers resolution one step down to 75%. Eight seconds above 57 FPS raises it a step. The HTML instruments remain at display resolution.

Road markings are functional. Cyan question marks give items. Yellow C marks pay credits. Lime chevrons give speed. The pink and cyan lights on the barriers trace the racing surface. Avoid striped bollards. Finish before the clock expires to collect a result bonus. A standings entry in metres shows the remaining gap when you crossed the line. Shop purchases and class-specific circuit records are stored in this browser at this origin.

## Above and below

The wings unfold automatically in a quarter second. Fly through the first steam ring just left of center. Sweep the joystick up and right. The flight display points toward the high deck. Ease off when you see **Level out**. On keyboard use D and the up arrow, then release both while holding W. The right-hand landing sits 5.2 m higher. A level touchdown gives 0.62 s of turbo on the regular deck or 1.65 s on the upper deck. A hard landing costs 14% of your speed.

In water the propeller takes over. Start a drift earlier, use a longer hop to clear trouble, then aim for the exit ramp. It kicks you through the waterline automatically. The depth dial measures the distance from the kart to the surface.

## The circuits

- **Midnight Tokyo** runs 1,279 m on a 24 m road. Climb the fire escape to a market awning, glide over the night stalls and dive through the flooded vending-machine culvert near the finish. Enter the elevated express shortcut on the left near 660 m. On the last lap FM 88.8 flips the tape. Run over the pink strip left of center for an extra kick.
- **Neon Rooftop Overpass** runs 1,234 m on a 26 m road. Cross the tower gap through steam rings. Take the right-hand steel landing or try the separate left beam later. Follow the striped air-mail curbs to the submerged post office. Drift past the sorting wheels and boost up the glass tank ramp. On lap three the umbrella tips. Aim for the middle under the spill to boost toward the glass ramp.
- **Metro Driftway** runs 1,374 m on a 28 m road. The canal walls bank up around the outside. Dive past the watch-case inspection pods. Avoid the express in the center tunnel or take the left branch. Look for the pocket-watch stationmaster at the merge, then launch through the broken vent over the train and spinning brass gears. On the last lap the train takes the right lane.
- **Yuzu Breakwater** runs 1,448 m on a 26 m road through the soda docks in daylight. Fly through the citrus rings, take the high landing on the right or cut left through the can tabs after landing. Drift past the impellers in the carbonation tank. On lap three, line up with the orange chevrons just past the start line for a 2.8 second burst.
- **Koi Kiln Springs** runs 1,413 m on a 25 m road through sunset bathhouses. Dive at 135 m. Steer through any two gold fins for **Koi Rush**, then catch the third to extend it. The line mirrors on lap two and zigzags on lap three. After resurfacing, take the bamboo flume on the left at 523 m to save 65 m. Glide through the carp windsocks on the climb back.
- **Misprint Mile** runs 1,502 m on a 24 m road through an underground manga printworks. Drive along 9 m of each cyan, magenta and yellow strip to print the cover on the overhead sign. The first lap goes left, right, left. Lap two mirrors it. The last lap goes center, right, left and extends the **Full Bleed** boost from 2.45 to 3.5 seconds. Steer left at the Fold sign for a shortcut over the presses. Glide through the spools at 792 m and dive into the roller wash at 1,079 m. Complete the Grand Prix for **Proof Zero** paint.
- **Syrup Avalanche** runs 1,484 m on a 26 m road through an ant-operated shaved ice mill. The opening bends have less grip from 45 to 365 m. Steer left near 356 m for the Chisel Cut, a raised shortcut that saves 73 m. Launch between the shaving wheels at 817 m, then dive into the slush basin at 1,090 m. Complete a Grand Prix here for **Spoon Strike** paint.
- **Spindle Riot** follows 1,406 m of dyed sailcloth through a canyon of pirate kite makers. Fly the 157 m gap at 189 m, dive into the indigo vat at 500 m and keep left for the Bobbin Cut near 754 m. The 26 m track banks up to 23°. Finish a Grand Prix to earn **Mutiny Silk** paint.
- **Riptide Tilt** is a 1,376 m circuit built inside a pinball machine that powers an ant swimming stadium. The road is 28 m wide with a 23° bank. Dive through the flooded coin return at 486 m, start steering left at 643 m for the Drain Cut and save 53 m. The plunger launches you through two score reels at 951 m. Finish a Grand Prix to unlock **Pool Shark** paint.

On the glazed bends of Syrup Avalanche, steer with the floating stick and hold Drift until **Release** lights up. Let go, then charge and release again before the ice ends. The second cut fires a wave of shavings down your lane. It spins out unprotected rivals, breaks incoming shock orbs and gives you 2.05 seconds of boost. A shield absorbs a whole wave. On the last lap the wave widens from 8.8 to 15 m and the boost lasts 3.1 seconds. You get one wave per lap.

On Spindle Riot, pull the joystick up or hold ↑ to snag the pirate dragon’s silk ribbons just before the two kite hoops. Steer left then right, reverse that line on lap two and swing wider right on lap three. A gold cue means the wing is high enough and in reach. The caught fabric streams from each wing. Level out after the second snag for 2.4 seconds of turbo and, against rivals, a four-second shield. On the last lap you get 3.6 seconds and eight seconds respectively.

In Riptide Tilt, follow the **mint arrows** beside each steel shark to graze it. Red lamps mark a collision. Aim right, left, right on lap one. Flip those directions on lap two. On lap three each row has a pair and either side scores. The middle stays safe. Grazes give short boosts. A clean sweep of all three in a lap pays 30 credits, doubled on lap three. Time Trials offer the same boost without credits.

Swipe the circuit tickets or open **All 9** to see every course and its rewards. Open **Trail goals** to see the challenges without switching modes. On a keyboard use **I** for the circuit index, **G** for goals, arrow keys to move and **Enter** to choose. Number keys **1** to **9** select the corresponding ticket directly. Finish a three-lap race on each circuit to unlock its paint in **Pit Shop → Circuit Inks**. Yuzu awards **Six Ton Fizz** and Koi Kiln awards **Koi Flash**. The paints follow your kart choice and persist in this browser. Time trials record tapes separately.

## Wingtip and hydro trails

Meet a goal in Grand Prix or Time Trial and finish the three laps in the same run. **Banked** means the move counted. Open **Pit Shop → Trails** after the finish to fit the reward. Tap the fitted design again to remove it. Any trail works with any paint and kart.

| Circuit | Move | Trail |
| --- | --- | --- |
| Midnight Tokyo | Release two charged drifts. | **Bone Rush** streams neon fish skeletons. |
| Neon Rooftop | Make one clean landing on the upper deck. | **Beat Skip** trails vinyl records and equalizer bars. |
| Metro Driftway | Release a charged drift underwater. | **Rail Punch** spits out punched tickets. |
| Yuzu Breakwater | Tap Trick early in a glide and land level. | **Peel Out** curls citrus peel around spinning wedges. |
| Koi Kiln Springs | Catch all three gold fins in a single dive. | **Koi Thread** unfurls a pair of carp windsocks. |
| Misprint Mile | Ink all three strips in one lap. | **Panel Riot** trails comic panels with flashing stars. |
| Syrup Avalanche | Release two charged drifts in the glazed bends on one lap. | **Razor Flake** sprays shards of shaved ice. |
| Spindle Riot | Snag both sail ribbons in a single glide. | **Kite Bite** flies twin dragon masks with split tails. |
| Riptide Tilt | Graze two pinballs on the same lap. | **Extra Ball** fires pairs of chrome pinballs with orange wakes. |

Keep using the same browser profile and local address for saved gear. When you run the ZIP again, close any earlier launcher first so the port stays the same.

## Racers and items

Vex is balanced, Bruiser trades speed for weight, Phantom leads on top speed and Rebel turns hardest. Drag the lift to inspect the rig. Bigger weight bars mean stronger contact, with no direct speed bonus. Choose Razor GT for balance, Tape Deck 90 for drift, Flint Trike for speed, Clip Rail for acceleration or Staple Jaw for contact.

Prisms shatter when struck and return after four race seconds. Collected stock stays in this browser. Q cycles what you own, Space fires it. Each rival has a single slot.

| Contraband | Function |
| --- | --- |
| Fuse No. 13 | A split birthday candle drives the kart past its limiter for 2.5 s. |
| Watchdog Volt | A charged watch battery homes in on the nearest rival ahead. When one is aimed at you, **Volt behind** appears, then **Hop!** Hop on that cue, or roll in the air, and it flies on. |
| Ink Blot | Drop a leaking cartridge behind you once grounded. It lasts 16 s or one hit. A well-timed hop clears it. |
| Bass Rupture | A broken speaker sends an 18 m EMP through nearby rivals and incoming orbs. |
| Snap Aegis | The repaired capsule absorbs one hit or rams a rival. It times out after 9 s. |
| Flux Staple | Pull in coins and trigger boost pads from 9 m away. Hold speed through shortcuts for 8 s. |

## Source guide

- `src/render/course.ts` holds the route, banking, marks and shortcut. `src/game/simulation/deck.ts` projects positions onto the selected route.
- `src/game/simulation/grandPrix.ts` owns drift, ranking and records. The active item simulation is in `src/game/simulation/battle.ts` and the grid and tuning live in `roster.ts`. `src/main.ts` coordinates screens, input, physics, sound and rendering. `window.antcartsDebug()` reports live metrics.
- `src/render/underpass.ts` paints road surfaces, grid boxes, signs, skids and pickups. Add a district’s scenery to `world.ts` and its pavement to `roadArt.ts` with literal dynamic imports. Keep course-specific art out of the shared imports. `tokyoRadio.ts` drives the FM 88.8 stage, fans and reporter. The `alley` modules supply building details, neon prints and instancing. `toon.ts` and `karts.ts` shade and animate the racers.
- Use `?course=rookie`, `?course=pro`, or `?course=elite` to select a class. Append `&start=1` to skip the menu. Use `?garage=1` for the lift or `?track=onsen&driver=2&kart=2&course=pro&start=1` for a direct start. Valid tracks are `tokyo`, `roof`, `metro`, `yuzu`, `onsen`, `press`, `ice`, `loom` and `tilt`. Driver and kart indices start at zero.
- The editable Foundry and Maps files accompany the release. Blender holds the meshes, flat paints and contour lines. Three.js assembles the rigs, item effects, fog and chase camera at runtime.

- `src/game/simulation/surfaces.ts` reads each circuit's `public/assets/maps/<track>/track_data.json`. The route picks the deck, `flight.ts` integrates pitch, bank, suspension and lift, `flightRig.ts` drives the shared hinges, and `immersion.ts` projects the caustics. The Blender flight file contains five snap-out propellers and 20 wing panels.

## Regenerate assets

From the repo root with Blender 5.3 on PATH, run the preview steps in dedicated factory sessions. Review the front, rear and prop renders before exporting. All glTF paths below are local.

```sh
node --experimental-strip-types scripts/map-export.mjs tokyo
node --experimental-strip-types scripts/map-export.mjs roof
node --experimental-strip-types scripts/map-export.mjs metro
node --experimental-strip-types scripts/map-export.mjs yuzu
node --experimental-strip-types scripts/map-export.mjs onsen
blender --background --factory-startup --python scripts/foundry.py -- build --blend build/Foundry.blend
blender --background --factory-startup --python scripts/map-kit.py -- build
blender --factory-startup -b -P scripts/wings.py -- build/flight --blend build/Flight-Foundry.blend
blender --factory-startup -b -P scripts/wings.py -- build/flight --export
npx gltf-transform meshopt build/flight/wings.glb public/assets/karts/wings.glb --level high
blender --background --factory-startup --python scripts/foundry.py -- build --export
blender --background --factory-startup --python scripts/map-kit.py -- build --export
blender --background --factory-startup --python scripts/road.py -- build tokyo roof metro yuzu onsen
blender --background --factory-startup --python scripts/map-landmarks.py -- build
npx gltf-transform meshopt build/salvage.glb public/assets/props/salvage.glb --level high
npx gltf-transform meshopt build/roof.glb public/assets/maps/roof.glb --level high
npx gltf-transform meshopt build/metro.glb public/assets/maps/metro.glb --level high
npx gltf-transform meshopt build/yuzu.glb public/assets/maps/yuzu.glb --level high
npx gltf-transform meshopt build/onsen.glb public/assets/maps/onsen.glb --level high
npx gltf-transform meshopt build/foundry.glb public/assets/karts/foundry.glb --level high
npx gltf-transform meshopt build/alley.glb public/assets/props/alley.glb --level high
npx gltf-transform meshopt build/tokyo.glb public/assets/maps/tokyo.glb --level high
```

`scripts/racers.py` draws the karts and drivers with the forms in `scripts/inkform.py`. Every form is one closed shell with bevelled edges, area-weighted normals and its own contour, and the distant models are built from the same calls with fewer sides instead of being decimated. The contour is stored at zero thickness. `src/render/toon.ts` pushes it out in the vertex shader, so an ink line stays about three pixels wide on your own kart and just over one on a rival 40 m ahead. Racers use plain paint names such as `Body.Razor` or `Skin.Vex` and no textures. `src/render/karts.ts` recolors them by family. Dynamic signs and event surfaces are painted in the browser. The server should serve `.wasm` as `application/wasm`.

## Quality checks

These scripts replay races on an exact clock against `npm run preview`. They work without a graphics card because they count work instead of timing it. Set `ANTCARTS_CHROMIUM` to use an installed browser.

```sh
TRACK=tokyo HZ=144 node scripts/perf-qa.mjs      # repeated frames, judder and GPU uploads
node scripts/cull-qa.mjs                         # pixels changed by culling or draw order, all circuits
node scripts/spike-qa.mjs tokyo ice              # single slow frames over a whole race
TRACK=tokyo node scripts/draw-cost.mjs           # what fills the screen, ranked
node scripts/pad-qa.mjs                          # drive and use the menus with a simulated gamepad
TRACK=tokyo STYLE=steady,drifter LAPS=3 node scripts/drive-lab.mjs   # lap times by driving style
```

Run `npm run check`, install the browsers once with `npx playwright install chromium webkit`, and start the dev server. In a second terminal run the following. Use `ANTCARTS_URL` to override the local address. The browser scripts use Chromium with D3D11 on Windows.

```powershell
npm run qa:visual
node scripts/surface-qa.mjs
$env:HIGH='1'
node scripts/surface-qa.mjs
Remove-Item Env:HIGH
$env:MOBILE='1'
node scripts/surface-qa.mjs
Remove-Item Env:MOBILE
# Run on an idle machine. Use the production preview URL for timings.
$env:ANTCARTS_URL='http://127.0.0.1:4175/'
node scripts/surface-frames.mjs
node scripts/device-qa.mjs after
node scripts/startup-qa.mjs
node scripts/cup-qa.mjs
node scripts/cup-grid-qa.mjs
node scripts/trial-qa.mjs
node scripts/trail-qa.mjs
node scripts/touch-qa.mjs
node scripts/route-memory.mjs
Remove-Item Env:ANTCARTS_URL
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

Screenshots and raw reports are in `test-results/`. The frame and device tests measure real time. Set CHANNEL to chrome to repeat the Chromium tests with an installed Chrome. The device harness measures browser animation callbacks, JS heap, backing storage and independent WebGL draws with desktop hardware. The Overdrive, surface screenshot, track and finish scripts accelerate the animation clock and use normal game controls. The garage inventory, procedural effects and item drops can vary across runs.

For packaged builds, pass the extracted release directory to `node scripts/workshop-qa.mjs` to check cache revalidation, the garage, touch steering and both title exits. Pass one or two release directories to `node scripts/startup-qa.mjs` for cache-disabled startup comparisons. Set REPEAT to the number of paired runs and SPLIT to 1 to check that the newer build only requests the selected district’s modules.

Read [Production direction](PRODUCTION_BIBLE.md) and [verification notes](QA.md) for design decisions and evidence.
