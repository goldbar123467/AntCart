---
name: kart-game-soul
description: What makes a kart game feel alive, second by second, and how to judge and improve that in AntCarts. Covers driving, drifting, boosts, camera, sparks, hits, items and odds, coins, rivals, the countdown, the first ten seconds, sound and music, crowds, faces, the HUD and the last lap, with Mario Kart's numbers beside ours and scripts that measure a race. Use it whenever you make any of these feel better, when something feels flat, unfair, lonely, dark or silent, or when you have to decide whether a part of the game is special yet.
---

# The soul of a kart game

Hello, and thank you for caring about this. In AntCarts, ants race through things that are huge to them, at night, in the Tokyo of 2091, with comic ink and a pirate radio station. The owner wants it to carry the warmth of Mario Kart while staying entirely our own, and asks us to work slowly, on one small part of one map at a time, and to be polite. This page is about how it should *feel*. Its neighbours: `design-kart-track` (where the road goes), `kart-course-techniques` (ideas for one moment of a map), `build-kart-map` (what is seen beside it).

The whole study, with sources, tables and a ranked list of changes, is in `docs/mario-kart-essence.md`. What was built and measured, with code, is in [references/tested.md](references/tested.md).

## The essence in ten sentences

1. You are never alone: somebody is always just ahead of you or right on your tail, until the line.
2. You always hold a little hope in your hand, and the further back you are, the bigger it is.
3. Something good comes every two or three seconds, earned by a small thing you did yourself.
4. Every bend asks "will you hold it a little longer?", and answers with fire.
5. It is kind: a mistake costs two seconds and never the evening.
6. A five-year-old finishes, a champion still has something to learn.
7. Everything has a face, and the faces look at each other.
8. You always see where to go, because the road is the calmest and best lit thing in the picture.
9. Every place is glad you came.
10. The last lap is a promise: the music climbs, the place changes, and everybody still has a chance.

If you only remember three words: **company, hope, hands**.

## The rhythm of a good lap

Think in breaths of three seconds: *see, choose, do, get*. The thing you get points at the next thing to do.

| When | The player has |
| --- | --- |
| 3 s before GO | A held breath: three bells, lights, a rev you can see and hear, a neighbour's look |
| GO to 1 s | A burst, fire, the song's first bar |
| 1 to 4 s | A draft, a line of coins, the first overtake |
| 4 to 7 s | A choice (pad or box), then the first bend. No hit before 10 s |
| Each bend | Commit, one or two colour steps with a note each, a payoff you hear and feel |
| Every 6 to 10 s | A row of boxes, so there is always a next chance |
| Twice a lap | A "whoa": a drop, a giant, your own road from above. Then 4 to 6 s of rest |
| Lap 2 | "Oh, that has changed!" |
| Lap 3 | Fanfare, faster song, higher stakes, somebody at your shoulder |
| After the line | Your own face for three seconds, whatever the place. "Again" is one press away |

## The numbers

Theirs are sourced or measured in pictures, ours were read from the code in December 2026. Check the code before you rely on ours.

**Hands**

| | Theirs | Ours | Aim |
| --- | --- | --- | --- |
| Slide turns tighter than steering by | 1.6 to 1.8 times | 1.18 | About 1.45, after trying it with the owner |
| Slide charge | 0.9 and 1.9 s | 0.49 and 1.06 s | Keep. A third step at 2.2 s for the longest bends |
| Slide boost | 0.5 and 1.5 s, newer 0.6, 1.7, 2.6 s | 0.45 and 1.16 s | Third step 1.9 s |
| Start boost | 0.5 to 3 s | 0.15 to 0.5 s | 0.4 to 1.3 s |
| Ten coins | +7% speed, a hit costs three | Only money | +6%, lines of three to five, back after 4 s |
| Box odds | By distance to the first | One in six for all | By distance |
| Hits in one race | No figure | 3 to 7 | At most one in 9 s, none in the first 10 s |

**Eye** (L is lightness from 0 to 100, measured on 38 of their pictures)

| | Theirs | Ours | Aim |
| --- | --- | --- | --- |
| Kart and driver, share of the height | 29 to 37% | 20% | 30 to 34% |
| Road at night | L 41 | L 17 to 27 | L 38 to 45 |
| Top third at night | L 29 | L 35 | Under 30 |
| Nearly black at night | 36% | 47%, on the grid 60% | Under 35% |
| Flames at a full boost | 0.8 to 1.9% of the picture | 0.08% | About 1% |
| Things in the corners | 4 or 5 | Up to 14 | 5 |
| Big numbers and GO | 18% high, GO 26% wide | 8% and 7.5% | 20% and 28% |

Our night is as bright as theirs. The light is only in the wrong place: theirs lies on the road, ours hangs in the houses.

**Ear**

| | Theirs | Ours | Aim |
| --- | --- | --- | --- |
| Count | Three beeps and a higher one | Silence | The cook's bell, then the song from bar one |
| In the lead at top speed | A drum loop joins | Nothing | Taiko |
| Last lap | Fanfare, faster, a semitone up | 6.5% faster, unannounced | Stop, our own sting, then 6% and a semitone up |
| Joys with a sound of their own | Nearly each | Nine share one | Each |
| Wind | | Same at every speed | Grows with the square of the speed |

Our song runs at 178 beats a minute. A bar is 1.35 s, or 37.8 m at 28 m/s. Everything that bounces should do so at half time: 9.33 rad/s.

## Judging a moment honestly

Please do not trust the first impression, the best screenshot or your own patience. Five steps, in this order.

1. **Watch it from the seat, in time.** `scripts/moments.mjs` takes pictures of the count, GO, each slide step, a boost, a trick, a landing and a hit. Look at each at full size.
2. **Ask the pictures.** What is the brightest thing, and is it the thing that matters? Where am I meant to go, within two seconds? What moves? Who looks at me? Is my kart a vehicle or a little person? What could I cover with my thumb without losing anything?
3. **Measure.** `scripts/racelog.mjs` drives whole races: rival near you on each lap (goal 70% or more on lap 3), good things a minute (30 or more), longest wait (under 6 s), hits, overtakes. `scripts/measure.py` reads the light. Run them before *and* after, with the same seeds.
4. **Take a sense away.** Sound off: do you still know which lap it is and that you boosted? Picture off: can you name eight of ten things that happened? In grey: do kart and road still separate?
5. **Let somebody play who is bad at it.** The makers of the big one call such colleagues their favourites. Watch their face, not the screen. Do they lean? Do they laugh when they are hit? Do they press "again" before you ask?

Say what is measured and what is your opinion, and say it when a good idea did not work. Our first cure for the lonely last lap failed. We only know because we counted.

## Four words to work with

- **Drip.** Joy runs off everything you touch. A reward has a flash (0.05 s), a body (0.3 s) and a drip (1.5 s). *Examples:* sparks that light the asphalt, ink drops from the tyres after a boost, ramen slopping over in a hard bend, a comic word that melts.
- **Blow.** Speed is wind, and the world feels it. Within 8 m of a fast kart nothing loose stays still. *Examples:* the curtain in the shop gate flies up, lanterns lean and swing back twice, order slips are sucked along, a whoosh under each bridge.
- **Fold.** Space comes back to itself. At three places a lap you see a road you have driven or will drive. *Examples:* the glide over your own start line, shadows of the flying ones on the grid, a chopstick that becomes a bridge.
- **Flow.** Each move ends where the next begins. *Examples:* the slide's boost carries into the coins, the coins lead to the pad, the pad throws you into the draft. A clean lap passes gates and lanterns on the beat.

Too much is as bad as too little: in a study with 3018 players, medium and high juice were best, extreme juice was as poor as none. One thing shouts, the rest glows. Respect reduced motion, and never flash the whole screen more than once a second.

## Is this part special yet?

Ten times yes, or not yet:

- [ ] A player could tell a friend about it in one sentence.
- [ ] Nothing longer than three seconds without something to do, see or grab.
- [ ] The first try goes well enough, and the tenth is still better.
- [ ] Every good thing has its own picture, sound and touch, within a tenth of a second.
- [ ] A rival is part of it, not only scenery.
- [ ] Someone or something in the place notices you.
- [ ] A mistake here is funny and costs about two seconds.
- [ ] It is different on lap two and lap three.
- [ ] The way is clear in two seconds, on a phone and on a big screen, on all three laps.
- [ ] It could only be *our* world.

And the last question, which no script answers: after ten times in a row, do you want an eleventh?

## Good to know in the code

- Feel lives in `src/main.ts` (`updateKart`, `updateCamera`, `combatEvent`, `countOff`, `updateAiRacers`), `src/game/arcadeKart.ts`, `src/game/simulation/` (`grandPrix.ts` drift, `racecraft.ts` draft and rivals, `battle.ts` items, `surfaces.ts` jumps), `src/render/fx.ts` and `karts.ts`, `src/game/sound.ts`.
- `tokyoWorld.ts` receives the player's position on every frame. Use it, so the street can answer.
- Nothing steers for the player. That was the owner's first and clearest wish. A helper may be offered, off by default and plainly visible.
- There is room: an earlier build drew a frame in 2 to 3 ms on a desktop card (`QA.md`). Still measure with `scripts/draw-cost.mjs` and `scripts/perf-qa.mjs`.

## Not ours to take

Method is free for all: odds by distance, a slide with steps, a sting before the last lap, a crowd that waves. Expression belongs to Nintendo, and we do not need it. Never use their characters, voices, names, course names or layouts, logo or lettering; the referee on a cloud with his lamp; mushrooms, shells, bananas, stars or the blue shell; their box, pads and ramps as they draw them; the spark order blue, orange, purple; any melody or jingle, the coin's two notes included; a rainbow road. No pictures from the wikis in the repository.

Ours: ants, the cook with his order bell, the DJ of 88.8, the cat. Fuse, Volt, Ink, Bass, Aegis, Flux. Sparks in orange, lime, magenta and white-gold. Taiko and shamisen.

The test: turn off sound and names and ask a child which game it is. The right answer is "the one with the ants".
