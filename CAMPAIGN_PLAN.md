# AntCarts • Last Seat on the Night Run

Campaign design and implementation handoff, 25 December 2026. This is a proposal. Numbers below are starting values for playtesting.

## The promise

In 2091, ants run the city’s overnight freight network. Whoever holds the champion’s frequency decides which teams get grid slots. You are a teenage courier delivering a cancellation slip to Tab 13. The eighth racer walked. Tick, the four-armed mechanic behind the upside-down can lift, punches your courier badge into a provisional racing licence. “You brought me a vacant seat. Sit in it.”

Skip the trophy staircase and generic garage chest. Make the campaign a pirate radio show recorded on a cassette inside the colony’s switchboard. Each finish physically advances the tape. A missed podium leaves the last sentence of the broadcast hanging. The announcer calls back a real event from the race. The champion forks the winning frequency into eight channels, then invites the next courier. After the credits, find your original cancellation slip with a different kid’s name.

Choose any existing driver as the rookie and any chassis. Keep that driver’s name in subtitles. Tick spot-welds with a birthday candle, always holding a tiny icing umbrella over the flame. Rival Mica’s pit radio is a stolen hearing aid. Each time you outrank Mica, the rival scratches a new line into its volume wheel. Base all rivalry lines on the actual finishing order. Let every panel skip, replay and run with audio off.

## Three acts, nine completed races, three laps each

| Broadcast | District chapters | Advancement and payoff |
| --- | --- | --- |
| 01 • Midnight Pirate | Tokyo, carry the provisional badge through a drift. Roof, catch the updraft above the antenna farm. Metro, pull a clean underwater drift past the train. | Complete the cup in any place. Tick stamps the licence. Receive the starter workbench and a spool of recorded crowd noise. |
| 02 • Paper Sun | Yuzu, land a dockside stunt. Onsen, thread the gold gates. Press, print the three inks on the old licence. | Top three overall. The press prints every rejected entrant’s name across the podium. Mica lends you the receiver. |
| 03 • Ripjaw Relay | Ice, release two charged slides. Loom, take both sail ribbons. Tilt, graze two pinballs beneath the giant scoreboard. | First overall. Break the microphone seal, hand the spare frequency to a rookie and wear a bent antenna crown. Unlock rematches with harder fields. |

Use the nine district mastery detectors already in the game. Optional radio requests grant one cosmetic stamp on first success. Missing them never blocks progression. Existing trophies, paints and trails remain valid collectibles. Cup I unlocks bench expansion, while basic fitting works immediately after Tokyo. Start on Rookie. Offer Pro or Elite as opt-in replays after championship. First failure offers a concrete gap to target and a free rematch. Keep parts, previously earned stamps and narrative flags. Let a player rewind the last race using the saved pre-final grid, standings and loadout. A retry replaces its result and cannot repeat the grant.

## Player loop

1. Main menu shows **Story** or **Continue • Race 2/9**. The first tap opens the cancellation slip. A second tap starts Tokyo with the selected garage build. Preserve Quick Race, Garage, Pit Shop and Settings. Avoid squeezing a fifth button onto a short landscape display by grouping Shop and Settings on one row.
2. Before a race, the cassette label shows the course, standings gap, optional request and equipped ability. A single primary action starts. While driving, keep the racing line and joystick clear. Announcer panels belong before countdown and after the flag.
3. After the flag, show race position and cumulative rank first. Put the earned parts, prize and rival callback on the reverse of the same finish slip. Primary action advances. Secondary actions fit or open prizes. Permit saving a sealed box for later.
4. The cassette deck doubles as a store. Switch between **Parts**, **Abilities** and **Parcels**. Rotate the installed part on the live chassis, compare exact before and after values and show the shortfall before a purchase. All five chassis accept the same owned upgrades. Switching builds costs nothing between cups.

## Earned economy

Use a single unit of workshop salvage, the **rivet**, inside the campaign save. Keep the current Crumb Coin wallet for its existing shop. Avoid a transaction that can spend one storage key and fail writing another. No real money, premium currency, energy limits, ad gates or paid rolls.

- Every first leg finish pays 30 rivets. Add 5 for top three and 5 more for winning. Pay 20 once on qualifying from each cup. The minimum over a winning run exceeds 330 rivets including first-place bonuses. Cleared-event practice can pay 5 once per newly completed rematch. No rewards for DNF, duplicate settlement or reload. Keep a receipt per event.
- Three part slots. A click-pen motor adds 3% acceleration per rank. An emery-board contact patch adds 2% turning response per rank. A watch spring adds 0.05 s to a clean landing boost per rank. Each part has two ranks costing 30 then 60. Keep maximum speed and collision shape unchanged. The first guaranteed purchase is possible after Tokyo. All six part ranks cost 270.
- One active ability. **Splice** holds drift charge 0.06 s longer through steering correction. **Bellows** adds 0.08 s of thrust on resurfacing. **Catchlight** gives 0.08 s of recovery boost after a clean trick. First unlock is free after Metro. Other abilities cost 30. Rank two costs 45 and doubles only that ability’s effect. Cap total extra boost on any one event at 0.20 s. Tune under fixed-step simulation. These bonuses apply exclusively to verified campaign races.
- Each first leg also drops one wax-sealed matchbox. Publish the entire cosmetic catalogue and exact odds before opening. Standard draw is Common 60%, Rare 28%, Epic 10%, Legendary 2%. Use four distinct items per tier at launch, equal chances within each tier. Show the per-item rates of 15%, 7%, 2.5% and 0.5%. After four consecutive Common or Rare results the next box guarantees Epic 98% or Legendary 2%. Display the changed rates including per-item rates before confirming. Reset the counter on Epic or Legendary. Duplicates give 5 rivets instead. Sell individual cosmetics directly for 20, 35, 55 or 80 rivets. Rarity affects only appearance. A player can become champion without opening a box.
- Sample once using an independent RNG with integer bands 0–59, 60–87, 88–97, 98–99. Commit the parcel ID, result, duplicate compensation and counter before playing the skippable reveal. Reload replays the receipt. Never reroll on refresh. The race item stream stays untouched.

## Four independent work areas

1. **Campaign simulation** owns src/game/campaign/state.ts, scoring helpers in cups.ts and save tests. Extract a pure standings function shared with settleCup. Keep 12/9/7/5/4/3/2/1 and latest-race tie break. Persist antcarts:story1 containing version, revision, selected build, active CupRun, event ID, loadout snapshot, receipts, rivets, owned parts, abilities, parcels and story flags. Keep antcarts:cups1 independent. Recompute ranks from eight-character permutations. Validate each URL against active event, seed, build, round and track. Reject stale tab, malformed or trial launches. Use a single write after re-reading under a Web Lock where supported. Preserve old saves, show unsaved failures, leave retry possible.
2. **Parts and loot** owns src/game/campaign/workshop.ts and dedicated tests. Pure purchase, fit, open and applyTune functions return new values. Unit test price boundaries, duplicate conversion, every draw boundary, pity, cap and receipt replay.
3. **Story UI** owns src/ui/campaign, start screen and result adapters. Expose onStory, onRace and onReturn. Include keyboard focus, 48px touch controls, 20px safe margins and reduced motion.
4. **Foundry** owns scripts/story*, public/assets/story and src/render/story*. Use Blender MCP to inspect the active file, work in a new collection, save a separate source copy and render low front and rear views. Build the punched cassette, hinged box and real part mounts. Use 1m units, -Y forward, weighted inverted hull, crimson-violet cel bands and cyan rims. Verify pivots and wing clearance on all chassis before Meshopt GLB export. If MCP fails, run the same author script in isolated Blender background mode and disclose it. Keep originals intact.

## Integration gates

Coordinator alone wires main.ts. First ship the cancellation slip through Tokyo, one saved receipt, one fitted motor and reload into Roof. Intercept a validated story session before currentCup, apply its snapshot after tune(build), route finishRace before shared records and wallet writes and replace history only after persistence. Keep ordinary cups, PB ghosts and open races unmodified.

Then complete three acts and the store. Finish a full stock run, failed qualification, rewind and champion replay. Test corruption, blocked storage, two tabs and interrupted reveals. Lazy-load story art, dispose on exit and use shared materials. Run npm run check, dev and qa:visual. Capture 568×320, 844×390, portrait and desktop, moving joystick turn and award reveal. Compare isolated startup, p95 frame time, calls and memory across five shop cycles. Target under 100 calls, 60 FPS high and 30–60 mid-tier. Record real measurements and limits.

## Evidence

Inspected local cups.ts, grandPrix.ts, roster.ts, main.ts and currency.ts. Reuse the existing simulation. The [SuperTuxKart save issue](https://github.com/supertuxkart/stk-code/issues/4086) is a regression prompt only. No external code adopted. Consult [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API), [Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API) and [Three GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html). Confirm exporter settings against installed Blender. All acceptance gates remain proposed.
