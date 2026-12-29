# The essence

*What makes the best-loved kart games feel the way they do, and how Midnight Tokyo can have a soul of its own.*

**This file is being filled in. Part 1 below is finished and ready to build from. The study, the numbers and parts 2 to 8 follow.**

How sure is each statement? **[S]** has a source, **[M]** I measured it in pictures or in our code, **[J]** is my judgement. Frame costs are estimates until `scripts/draw-cost.mjs` and `scripts/perf-qa.mjs` have seen them.

## The list

### Part 1: the grid, the Night Noodle gate and the start straight (0 to 105 m)

*Story: the last order of the night. The street is dark. The kitchen bell rings three times, and the lights come running down the street towards you.*

**What happens today [M], filmed frame by frame from the grid (GO = 0):**

| Seconds | What the player gets |
| --- | --- |
| -2.45 to 0 | Road, karts and camera stand perfectly still. The count is silent, GO is silent. Revving changes neither the picture nor the engine note. The mission banner lies across the name of the track. |
| 0 to 2.1 | Straight pull to 28 m/s. No smoke, no wheelspin. A launch boost lasts 0.15 to 0.5 s. |
| 1.9 to 3 | Past the FM 88.8 balconies. The fans bounce at 106 beats a minute. The song runs at 178, half time 89, so they are off the beat, and they do not notice you. |
| 3 | Slipstream charges behind the kart ahead, "PULL OUT!" at 3.6. Lovely. Keep it exactly. |
| 4.5 | The sling and the green pad on the right, 73 to 88 mph. The best moment of the straight. |
| 5 | Item boxes, 96 m. |
| 5.3 | In my run: "CRUSH!!", red screen, down to 13 mph. The first thing a new player learns is that it hurts. |

**What theirs do in the same seconds:** a few camera moves introduce the place and its name [M, seen in every generation since the GameCube]. Then a referee with a light, three long beeps and a higher one [S: [referee](https://www.mariowiki.com/Lakitu_(Mario_Kart_referee))]. The numbers fill 18% of the picture's height and GO! is 26% of its width, ours 8% and 7.5% [M]. Exhaust smokes while waiting, spectators wave from both sides, confetti falls [M]. Press the throttle on "2" and you leave with fire on both sides, 0.5 to 3 seconds of it [S: [Rocket Start](https://www.mariowiki.com/Rocket_Start)]. The position is not shown until the race runs [M]. In screenshots with a running clock the first boxes break between 5.5 and 13 seconds [M], so ours at 5 is on the early side but not wrong. The newest game wraps a perfect launch in a fireball three karts wide [M].

**1.1 Three bells and a street that wakes up.** *(engine, scenery, sound. Best thing in this part. Build it first.)*
- *See:* the street starts dark: lit paint at 25%, only the ants, the grid lines and the far steam are bright. Count of 3 x 1.0 s instead of 3 x 0.82. **3**: the gate and everything from 70 m on switches on. **2**: 35 to 70 m. **1**: 0 to 35 m and the balconies. **GO**: both rails flash white and the light shoots forward at 120 m/s through the first bend.
- *Hear:* a kitchen order bell, struck three times on the same note (two sines, 1175 and 2960 Hz, gone after 0.5 s). GO is the same bell an octave up plus a low drum (55 Hz, 0.35 s). The music is silent during the count and **starts from bar one exactly on GO**. Today it is wherever the loop happens to be.
- *Feel:* the world holds its breath, then lets go. That is the release every race starts with.
- *Where:* `main.ts` `countOff` (count, one call per whole second), `resetRaceForNextRace` (3.0), `controls.ts` `frame` (divide by 1.0), `arcadeKart.ts` `launchWindow` 1.0. One shared uniform `uWake` (metres along x that are lit) in `alleyGeometry.ts` `ink()` and `stage.ts` `shared()` (and the sign material in `alleySigns.ts`): multiply paint with a zero normal by `mix(.25, 1., smoothstep(wake - 6., wake, x))`. `sound.ts`: `strike(freq, long)` with oscillators and `restartMusic()` that makes a new buffer source at `ctx.currentTime`.
- *Test:* frames at -2.9, -1.9, -0.9 and +0.2 s must differ in brightness by at least 8 points each. Restart five times: the music always starts on the same bar.
- *Cost:* one mix per scenery pixel, under 0.1 ms. No new draws.

**1.2 Let the engines and the ants be alive while they wait.** *(engine, sound)*
- *See:* idle karts tremble (0.8 cm at 14 Hz) and puff grey smoke every 0.35 s. Hold the throttle and the tail squats 3 degrees, the shake grows to 2 cm, rear wheels spin and smoke, antennae lie back. Pressed inside the last second the flames grow in the drift colours: orange, lime, magenta. On GO they burst to 2.5 karts wide for 0.3 s. Each rival looks round at the player once, at -2.4 s plus 0.2 s per kart, then forward again on **1**.
- *Hear:* revs follow the throttle: pitch 0.81 to 1.6 in 0.25 s, back in 0.4. Three neighbours answer, panned to their side.
- *Feel:* you are in a pack of impatient little creatures and you are one of them.
- *Where:* `karts.ts` `animateRacer` gets `rev` and `look`; `poseDriver` applies them to `rig.torso`, `rig.head`, `rig.feelers`. `main.ts` render loop: pass `raceUI`'s throttle while `countdown > 0`. `sound.ts` `update` gets `rev`. Smoke through `fx.burst` in a new grey.
- *Test:* with the throttle held at -0.5 s at least 1.5% of the pixels around the kart change between two frames 50 ms apart. Today it is none.
- *Cost:* below 0.1 ms, inside the 260 sparks we already have.

**1.3 Numbers you can feel.** *(interface)*
- *See:* digits 20% of the height, one ink colour each (cyan, yellow, magenta), falling in from 1.9x to 1x in 0.12 s with one overshoot to 0.92, gone after 0.7 s. GO! at 28% of the width, a comic star behind it, burst into six splinters after 0.45 s. The digit's landing shakes the camera 3 cm.
- *Where:* `overdrive.css` `.count-in` (now `10vh`) and a class set in `controls.ts` `frame`. CSS transforms only. Off with reduced motion.
- *Test:* screenshot at -2.8 s: digit between 17 and 22% of the height, clear of every kart. *Cost:* none.

**1.4 A launch worth learning.** *(engine)*
- *See and feel:* the later you press inside the last second, the longer the boost, as now, but **0.4 to 1.3 s** instead of 0.15 to 0.5. Front wheels lift 7 degrees for 0.35 s. Camera squeezes from 61 to 56 degrees on **1** and opens to 70 within 0.25 s of GO. Pressing too early costs nothing: a black puff, a cough and an embarrassed look. Two of the seven rivals launch too, so you see what is possible.
- *Where:* `arcadeKart.ts` `launchBoost`, `main.ts` `countOff` and `updateCamera` (`camera.fov`).
- *Test:* perfect launch gains two places before 60 m against holding from the start, and never more than four. *Cost:* none.

**1.5 Nobody gets hit before the first corner is behind them.** *(engine. Smallest change, largest kindness.)*
- Rivals may not fire a Volt or a Bass in the first **10 s** of a race: in `handleMysteryBoxes` set `r.delay = Math.max(0.76 + rollItem() * 1.9, 10 - simTime)`. The player's own first box always holds something happy: Fuse, Flux or Aegis.
- *Why:* theirs keep the double boxes out of the first set on every track [S: [Item Box](https://www.mariowiki.com/Item_Box)], and whoever is near the front gets mostly coins, bananas and simple shells [S: [odds](https://www.mariowiki.com/Mario_Kart_8_item_probability_distributions)]. The big trouble comes later, when there is something to lose.
- *Test:* 50 scripted starts, no `hit` event with `who === 0` before 10 s. *Cost:* none.

**1.6 A straight that gives you something every second.** *(track designer, engine)*
- *Now:* one coin at 47 m, painted flat on the asphalt, and nothing else before 78.
- *Then:* coins that **stand up and spin** (0.9 m across, one turn in 1.1 s, bobbing 8 cm), laid as lines that show a good way through. Left line: five coins from 14 to 38 m, lanes -7 to -3. Right line: five from 44 to 72 m, lanes 3 to 6.5, **ending on the green pad at 78**. The line teaches the pad without a word. Keep the outer lane at 60 to 75 m free for the slipstream.
- *Hear:* each coin in a row one semitone higher than the last, back to the start after 1.2 s without one (`sfxAudio.play` already takes a rate).
- *Where:* `courses/types.ts` gets `coins: [distance, lane][]`, `courses/tokyo.ts` fills it, `main.ts` `makeTrackPickups` reads it before falling back to `coinPickups.ts`. `underpass.ts` `paintPickup` gives way to one `InstancedMesh`. Coins return on every lap. What they do for speed is in the list for every second.
- *Test:* a driver who only follows the coins reaches the pad. No gap between two rewards longer than 1.3 s from GO to 105 m. *Cost:* one draw, about 6000 triangles.

**1.7 The street notices you.** *(scenery, sound. This is "blow".)*
- *See:* `tokyoWorld.ts` receives the player's position on every frame and does not use it (`_player`). Use it. Fans on the balconies jump up to 2.2x higher within 14 m of a passing kart, in a wave: `lift * (1 + 1.2 * exp(-((x - kart.x) / 14) ** 2))`, on the beat at 9.33 rad/s. The curtain of the gate and the stall curtains fly up 70 degrees as the first kart passes and settle in 1.4 s with two swings. Twelve order slips are sucked along behind each kart for 0.8 s. Lanterns on the rail lean away and swing back.
- *Hear:* a cheer that is only loud beside the balconies (gain 0 to 0.22 within 25 m, panned), a short whoosh under the gate (0.18 s, low noise sweeping 900 to 250 Hz), and a clear "Ooh!" when you overtake somebody on the straight.
- *Where:* `tokyoRadio.ts` (returned update function gets `player`), `alleyNoodles.ts` (curtains out of the static batch into one `movingFleet`), `sound.ts`.
- *Test:* film two passes, one with karts and one with an empty road: the balconies must look different. *Cost:* 1 to 2 draws, about 0.05 ms.

**1.8 Show me where tonight is going.** *(track designer, scenery, engine)*
- *See:* before the count, once per track and skippable with any key, three shots of 1.6 s: the sleeping cat's huge face, breath moving a curtain. Low over the steaming broth and off the spoon, **flying the glide line backwards over the start gate**, so everybody sees that the road folds over itself. Then down along the eight ants' faces and round behind yours. Title as a comic panel: MIDNIGHT TOKYO, "Last Order". On the grid the promise stays in view: the ears of the cat should stand above the roofs about 10% from the left edge (she is 40 degrees left and 46 m tall, so it takes a gap of two houses), the steam of the bowl on the right.
- *Where:* new `src/render/opening.ts` with three camera curves per track, called from `updateCamera` while `opening > 0`. Restart (R) skips it.
- *Test:* somebody who has never played can say after one viewing: "I bring soup to a cat." *Cost:* none in the race. All of it must be drawn once in `warmup.ts` anyway.

**1.9 A quiet picture before GO.** *(interface)*
- During the opening and the count show only the map and the coins. The mission banner (it covers the track name now), rank, time, points and speed slide in within 0.3 s of GO. Theirs show coins, lap and map and nothing else [M].
- *Where:* `body[data-count]` set in `main.ts`, the rest in `overdrive.css` and `surfaceHud.css`. *Test:* screenshot at -1 s: the name of the track is readable from end to end. *Cost:* none.

**1.10 The same straight on laps two and three.** *(engine, sound, scenery)*
- *Lap 2:* one bell, "LAP 2", the fans on the left throw napkins. The chopsticks are already falling behind the gate.
- *Lap 3, the ceremony:* on the line the music **stops**. 0.25 s of nothing but wind and engine. Then our own sting: four rising taiko hits with a shamisen run, 2.2 s, and the song comes back from bar one, 6% faster and a semitone up (today it bends up by 6.5% while playing). In the same 2.2 s all lanterns turn from red to gold from the line outwards, steam shoots up at both sides of the gate, the DJ stands up, and the fish cakes bounce in. "FINAL LAP" is as large as GO.
- *Where:* `updateCheckpoints` calls a new `lapCeremony(lap)`. `sound.ts` `restartMusic(1.06)`. Colour through the same wake uniform as 1.1.
- *Test:* turn the picture off: can you hear which lap it is? Turn the sound off: can you see it? Both must be yes. *Cost:* under 0.1 ms for two seconds.

**Order of work for part 1:** 1.5, 1.1, 1.2, 1.3 and 1.4 together (they are one moment), then 1.6, 1.7, 1.9, 1.10, and 1.8 last. **How to judge it:** play the start ten times in a row. If the tenth time you still press the throttle a little too early out of excitement, it is done.
