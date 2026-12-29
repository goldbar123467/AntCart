# The essence

*What makes the best-loved kart games feel the way they do, second by second, and how Midnight Tokyo can have a soul of its own.*

I looked at about 950 pictures (183 courses, every Mario Kart since 1992), measured 38 of them that show the chase view of a race, read the wikis' tables, and then filmed, measured and logged our own game in the same way. For the two biggest suggestions I built a private copy of the game and tried them. **[S]** has a source. **[M]** I measured in pictures, in our code or in scripted races. **[J]** is my judgement. Nintendo's own pages could not be opened from here, so interviews were read as search extracts: please open the links before quoting. I could look at stills, not at films, so statements about *their* timing come from numbers and clocks in the pictures.

## The essence in ten sentences

1. You are never alone: somebody is always just ahead of you or right on your tail, until the line.
2. You always hold a little hope in your hand, and the further back you are, the bigger it is.
3. Something good comes every two or three seconds, and it is always earned by a small thing you did yourself.
4. Every bend asks one friendly question, "will you hold it a little longer?", and answers with fire.
5. It is kind: a mistake costs two seconds and never the evening.
6. A five-year-old finishes, a champion still has something to learn, and both sit on the same sofa.
7. Everything has a face, and the faces look at each other.
8. You always see where to go, because the road is the calmest and best lit thing in the picture.
9. Every place is somewhere you would like to visit, and it is glad you came.
10. The last lap is a promise: the music climbs, the place changes, and everybody still has a chance.

## 1. Why is it loved?

**The reach [S].** Mario Kart 8 Deluxe has sold 72.00 million copies by 30 September 2026 ([Nintendo](https://www.nintendo.co.jp/ir/en/finance/software/switch.html)). Mario Kart Wii 37.38, DS 23.60, World 16.48 million, the whole series over 200 million ([table with references](https://www.mariowiki.com/Mario_Kart_(series))). Bundled copies count.

**What the makers say [S, extracts].** The seed was laughter. In the first prototype eight men in overalls threw oil cans at each other, and playing that way "was fun. When it worked we'd shout things like, 'Yahoo! It worked!'" ([Hideki Konno, 2017](https://www.mariowiki.com/Nintendo_Classic_Mini:_SNES_developer_interview)). The blue shell exists because they wanted a race where "everyone was in it until the end" ([Konno, 2011](https://kotaku.com/the-maker-of-mario-kart-justifies-the-blue-shell-5780082)), and it keeps up tension until the very end of a race ([Konno and Yabuki, 2014](https://nintendoeverything.com/mario-kart-8s-items-are-the-most-balanced-in-the-history-of-the-series-devs-say/)). Miyamoto calls it "fundamentally" a game for enjoying communication with others ([Iwata Asks, last part](https://iwataasks.nintendo.com/interviews/wii/mariokart/0/4)). The team marks colleagues who are *not* good at it as "favourites", because they find what experts cannot see ([Ask the Developer 18](https://www.nintendo.com/en-gb/News/2025/May/Ask-the-Developer-Vol-18-Mario-Kart-World-Chapter-4-2832777.html)).

**What others found [S, extracts].** A study with 3018 players of one game in four versions found that both no juice and extreme juice made it worse, medium and high were best ([Kao, 2020](https://doi.org/10.1016/j.entcom.2020.100359)). The makers of *Pure* wrote that their first rubber band still left a "lonely racing sensation during most of the race", and solved it with rivals in groups that travel with you ([Jimenez, 2009](https://www.gamedeveloper.com/design/the-pure-advantage-advanced-racing-game-ai)). The honest other side: reviewers of the newest game complain of a midfield where items fall so thickly that nobody can dodge ([Tom's Guide](https://www.tomsguide.com/gaming/nintendo/mario-kart-world-review)), and Ian Bogost points out that the blue shell annoys the leader more than it helps the last ([Vice](https://broadly.vice.com/en/article/epngxp/the-blue-shell-and-its-discontents-2)).

**My reading [J].** Three things carry the love. *Company*: it is a conversation in the shape of a race. *Hope*: odds, coins and drafts mean that the next ten seconds can always be better. *Hands*: hop, slide, sparks, release is a lovely thing to do even on an empty road. Everything else, music, faces, places, makes those three visible. Races are short enough that losing one is a reason to say "again".

## 2. The rhythm

**A good lap [J, built on the numbers below].** Think in breaths of about three seconds: *see* it, *choose*, *do*, *get*. A coin line shows the way in, the bend charges the slide, the exit pays, the boost carries you to the boxes, the box gives you a plan, the plan needs a rival. Twice a lap comes a big "whoa" (a jump, a drop, a giant), and after it four to six seconds of rest with something pretty.

| Moment | What the player should have |
| --- | --- |
| -3 to 0 s | A held breath, a rev, a neighbour's look |
| 0 to 10 s | A burst, a draft, coins, the first choice, no punishment |
| Each bend | Commit, one or two colour steps, a payoff you hear |
| Every 6 to 10 s | A row of boxes, so there is always a next chance (ours: about 6) |
| Twice a lap | One thing you will tell somebody about |
| Lap 2 | "Oh, that has changed!" |
| Lap 3 | Same road, higher stakes: faster song, somebody at your shoulder |
| After the line | Your own face, happy or funny, for three seconds |

**Ours, logged over six scripted races on Tokyo [M].** The driver is crude and hardly drifts, so read it as a slow player. Something good (boost, box, coin, pass, spark step, flight) comes 25 to 34 times a minute, half of the gaps are under 1.3 s, every tenth is over 4 to 5 s, and the longest lasts 7 to 13. Half of the race is spent at 28 m/s, neither faster nor slower. And then the finding that surprised me most:

| Four Rookie races | Lap 1 | Lap 2 | Lap 3 |
| --- | --- | --- | --- |
| A rival within 30 m ahead or 15 m behind | 69 to 93% | 0 to 30% | **0%** |
| Nobody within 60 m on either side | 0 to 4% | 19 to 88% | **97 to 100%** |

When the player crosses the line the field is 880 to 950 m long, two thirds of a lap, and the runner-up is 136 to 302 m behind. On Pro a rival is near for a third of lap 3. Our last lap, the one that should make the heart beat, is driven through an empty city.

## 3. The hands

| | Theirs | Ours [M, code] | Reading [J] |
| --- | --- | --- | --- |
| Slide against steering | Turn rate 0.018 to 0.022 against 0.010 to 0.014 per frame: 1.6 to 1.8 times as tight [S1] | 1.18 times (`driftTurnBonus`) | Our slide looks good but is not *needed* |
| Charge | 0.9 s and 1.9 s at full lock, first sparks at half way (8) [S1, S2] | 0.49 and 1.06 s in a bend, a fifth of that on a straight | Good, our bends are shorter |
| Payoff | 0.43 to 0.58 and 1.3 to 1.8 s by build (8) [S1]. 0.62, 1.67 and 2.63 s (8 Deluxe) [S2] | 0.45 and 1.16 s | Room for a third step in long bends |
| Colours | Blue, orange, purple; rainbow at the end in World [S2] | Orange, lime, magenta | Ours are our own. Keep them |
| Start | 0.5 to 3 s [S3] | 0.15 to 0.5 s | See part 1 |
| Ten coins | Top speed 7.6 to 8.1, about +7%. Hit or fall costs three, they come back within seconds [S1, S4] | Money and points. 15 single coins a race, never again | The biggest unused joy on our road |
| Rough ground | Speed x 0.7, 0.5 or 0.3 by kind (my reading of [S1]), a boost carries you over | Down to 13 of 28 m/s, a boost carries you over | Right |
| Draft | No figure found | 14 m, full after 0.64 s, 0.54 s boost when you pull out | Quick and clever. Keep |
| Tricks | From nearly any bump, each driver has several, boost on landing [S5] | From crests and ramps, 0.95 to 1.25 s | The boost is right, the joy is missing |
| Items | Odds by *distance to the first*. In front: coin 35%, banana 32, green shell 25. Far behind: bullet 42%, golden mushroom 30, star 15 [S6] | One in six for everybody, everywhere | No comeback and no mercy |
| Help | Smart Steering with a visible antenna, auto-throttle, no third spark step while it helps [S7] | None, as the owner asked | Offer it once, off by default, never hidden |
| A hit | No figure found | 0.86 s spin, 79% of the speed gone, fast recovery at 27 m/s², 2.2 s safe | Fair. How often matters more than how long |

S1 [stats of 8](https://www.mariowiki.com/Mario_Kart_8_in-game_statistics), S2 [Mini-Turbo](https://www.mariowiki.com/Mini-Turbo), S3 [Rocket Start](https://www.mariowiki.com/Rocket_Start), S4 [Coin](https://www.mariowiki.com/Coin), S5 [Trick](https://www.mariowiki.com/Trick), S6 [odds in 8](https://www.mariowiki.com/Mario_Kart_8_item_probability_distributions), S7 [Smart Steering](https://www.mariowiki.com/Smart_Steering). That the two turn rates compare like this is my reading of the table.

## 4. The eye

Means over chase-view pictures with the road ahead. Lightness is CIELAB L, 0 black to 100 white. [M]

| | N64 | GameCube | Wii | 3DS | 8 | World | Their night and indoor | Tokyo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pictures | 6 | 5 | 7 | 4 | 8 | 4 | 11 | 12 |
| Where the road ends, % from the top | 41 | 36 | 34 | 30 | 37 | 32 | 37 | 42 |
| Kart and driver, % of the height | 22 | 35 | 30 | 37 | 33 | 29 | 31 | **20** |
| Lightness of the picture | 45 | 50 | 48 | 59 | 43 | 61 | 36 | 35 |
| Lightness of the road | 50 | 61 | 46 | 71 | 43 | 47 | **41** | **27** |
| Lightness of the top third | 39 | 44 | 49 | 52 | 41 | 73 | 29 | 35 |
| Nearly black (L under 25), % | 27 | 18 | 11 | 10 | 27 | 2 | 36 | 47 |
| Detail above and below the horizon | 5, 3 | 8, 4 | 8, 4 | 6, 3 | 5, 6 | 4, 6 | 7, 5 | 8, 7 |

- **Our night is as bright as theirs, but the light is in the wrong place.** Theirs lies on the road, ours hangs in the houses. Our plain asphalt is `#282747`, L 17, and on the grid 60% of the picture is nearly black.
- **Our kart is two thirds of theirs.** You see a vehicle, not a little person having a wonderful time. What we do better: lime against navy stands out half as much again as their karts do.
- **Fire.** Flames at a perfect start cover 0.8 to 1.9% of their picture. Our boost flames cover 0.08%. We say "boost" with lines over the whole screen, they say it with something burning at your back.
- **The way in two seconds.** A pale road with a darker or striped edge, one landmark at its end, arrows only outside of bends, a line of coins. Boxes float at head height across the lane, so they are read as a gate.
- **Crowded and still clear.** One bright body per kart, dark tyres, a crisp shadow, smoke that is white and short. Screens hold four or five things in the corners: item, coins, lap, place, map. We show up to fourteen: rank, lap, clock, points, coins, dial, pause, map, item, speed, speed bar, drift bar, draft label, radio line.
- **Round and sharp.** Friends are round (drivers, trees, clouds, boxes with soft corners), danger is angular or has teeth. A surprising number of landmarks have a face or are a statue.

## 5. The ear

Theirs: three equal beeps and a higher one [S8]. A drum loop joins the song **while you drive at top speed in first place** [S9]. On the last lap comes a short rising fanfare, then the same song faster and usually a semitone up [S9, S10]. One long downhill course changes its song with each part of the run ([Kotaku on Mount Wario](https://kotaku.com/how-music-makes-mario-kart-8s-best-level-even-better-1626638333)). Drivers shout when a long slide pays [S2].

Ours [M]: one song of exactly 60 s at 178 beats a minute, its loudness flat within 0.7 dB. On lap three it plays 6.5% faster, without an announcement. Nine different joys (launch, slingshot, drift, pad, trick, landing, story boosts) share the same `turbo` sound, six more share `updraft`. The wind is as loud at 5 m/s as at 40. Under water the engine is muffled and the song is not. Nobody has a voice.

S8 [the referee](https://www.mariowiki.com/Lakitu_(Mario_Kart_referee)), S9 [DK Jungle](https://www.mariowiki.com/DK_Jungle_(theme)), S10 [final lap fanfare](https://www.mariowiki.com/Final_Lap).

## 6. The heart

- **Drivers live.** They lean, look at whoever drives beside them, cheer a good release, hang by one hand from the saddle in a trick. In World they pull a horrified face just before the blue shell lands [S: [Mario Kart World](https://www.mariowiki.com/Mario_Kart_World)]. It is forgiving, because the joke is on everybody.
- **The place lives.** Mechanics in a cargo plane stand on the racks beside the grid, a fish jumps over the pier, a referee is squashed by a falling stone in one game. In one 1996 course the ranking shows only question marks, because nobody knows who is ahead in the maze [M, pictures].
- **Even losing is nice.** Outside the top three the referee claps and the screen says "Nice try!" [S8].
- **Ours has the cast already:** ants with helmets and scarves, a DJ, a huge cat, and a cook who so far lives only in the captions. What is missing is that they *notice you*. `tokyoWorld.ts` gets the player's position on every frame and ignores it. Our drivers bob, but never look at anyone, and in a trick the ant is hidden behind the car [M].

## 7. Our game next to it

| Measure | Theirs | Ours today | What to do |
| --- | --- | --- | --- |
| A rival near you on the last lap | "Everyone in it until the end" | 0% of the time (Rookie), about a third (Pro) | E1 |
| First ten seconds | Beeps, fire, crowd, boxes. Trouble from about second 8 | Silent, still, hit at 5.3 s in my run | Part 1 |
| Hope from behind | Items by distance | Dice | E3 |
| Kart on screen | 29 to 37% | 20% | E4 |
| Light | On the road | In the houses | E5 |
| Fire at your back | 1 to 2% of the picture | 0.08% | E6 |
| Sounds for joy | Most have their own [J] | One for nine | E7 |
| Coins | Speed, lines, back in seconds | Money, single, once | E8 |
| Screen | 4 or 5 things | Up to 14 | E9 |
| Eye contact | Everywhere | None | E10 |
| **Already ours, and good** | | | The draft with "PULL OUT!", boxes that look forward to you, the landing that sticks, comic words, the noodle verge, lime on navy, warnings before a Volt, no steering for you |

## 8. Drip, blow, fold, flow

**Drip: joy runs off everything you touch.** Sparks with a glowing core that light the asphalt under the wheel. Ink drops flung from the tyres after a boost, leaving dots on the road for four seconds. Neon runs down the rail as you pass. The ramen slops over in a hard bend. The word on a comic panel melts instead of vanishing. *Rule:* a reward has a flash (0.05 s), a body (0.3 s) and a drip (1.5 s).
**Blow: speed is wind, and the world feels it.** Curtains, lanterns, order slips, steam and scarves bend away as you pass and swing back. A whoosh under every gate. Wind that grows with speed, and a lull before a jump. *Rule:* within 8 m of a fast kart nothing loose stays still.
**Fold: the road comes back to itself.** The glide crosses the start line, so on lap 2 let karts from the glide throw shadows on the grid. The drain shows the bowl from below. Paper things unfold: a chopstick sleeve opens into a bridge, an order slip becomes the ramp. *Rule:* at three places a lap you see a road you have driven or will drive.
**Flow: every move ends where the next begins.** Drift boost carries into the coins, coins lead to the kicker, the trick lands on the pad, the pad throws you into the draft. A bar of the song lasts 1.35 s: place pads, gates and lanterns so that a clean lap passes them on the beat (37.8 m at 28 m/s). *Rule:* nothing longer than three seconds without a thing to do, and every reward points at the next one.

## The list

### For every second (hands, eye, ear). In this order.

**E1. Never alone.** *(engine. Tested.)* A softer or stronger rubber band was not enough: my first try left lap 3 on Rookie at 0 to 12%, because rivals never use pads or drift boosts. What worked: every rival gets a *place in the pack* and boosts like a player when he has dropped out of it (in my test anywhere on the road, better at the exit of a bend or on a pad). Places in metres from the player: +26, +12, +5, -5, -11, -24, -44, moved by -20 on Rookie, -2 on Pro, +6 on Elite. Pull at most 14% forward and the class's `ease` back, over 40 m. Boost 0.45 s (4 to 15 m short) or 1.16 s, 1.1 s rest. In the last 220 m only 30% of the pull, so the finish is earned. *Result over six races (three Rookie, three Pro, same seeds), E2 included:* a rival near you on lap 3 went from 0 to 35% up to **77 to 100%**, overtakes from 9 to 14 up to **23 to 40**, the field at the line from 511 to 946 m long down to **45 to 109**, my crude driver from always first on Rookie to 1st, 3rd and 6th. *See and hear:* give those boosts the player's sparks and sound, and name the two nearest above their heads. Cups and the story have no pull at all today and need the same company. *Where:* `arcadeKart.ts` `packPace`, `main.ts` `updateAiRacers`. Code, results and what did not work: `.claude/skills/kart-game-soul/references/tested.md`. *Test:* `racelog.mjs` there, at least 70% on lap 3. Then let real people play: my driver hardly drifts. *Cost:* none.

**E2. Kindness in battle.** *(engine. Tested with E1.)* Closer rivals doubled the hits, so: after a hit nobody aims at the player for 9 s, and nobody in the first 10 s of a race. A rival with a Volt or Bass simply waits. Back to 5 to 7 hits a race. *Where:* `battle.ts` `tick` and `hit`, one counter `calm`. *Cost:* none.

**E3. Boxes that know how you are doing.** *(engine)* Roll by distance to the leader, for rivals too:

| Metres behind the first | Fuse | Volt | Ink | Bass | Aegis | Flux |
| --- | --- | --- | --- | --- | --- | --- |
| 0 to 15 | 0 | 0 | 35 | 10 | 30 | 25 |
| 15 to 60 | 20 | 25 | 15 | 15 | 12 | 13 |
| 60 to 150 | 40 | 25 | 5 | 15 | 5 | 10 |
| over 150 | 70 | 10 | 0 | 10 | 0 | 10 |

*Where:* `main.ts` `handleMysteryBoxes`, a pure `pickItem(roll, gap)` in `battle.ts` with a unit test for the sums. *Test:* start 200 m behind, ten races: you should be back in the pack by lap 2. *Cost:* none.

**E4. Come closer.** *(engine. Tested as pictures.)* In `updateCamera`: distance `5.6 - speed * 1.7` (was `7.1 - speed * 1.1`), height `2.72 + speed * 0.24` (was `3.38 + speed * 0.21`), lens 55 (was 61) `+ speed * 7`, aim 0.62 (was 0.92). Kart and ant grow from 21 to 35% of the height, rivals grow as well, the end of the road stays where it was. That is the top of their range, 6.0 m should give about 32%. Upright phones keep their own numbers. *Look out for:* the box beside the kart and the drift bar must move down, and the glide needs its own check. *Cost:* none.

**E5. Bring the light down to the road.** *(road and scenery builders)* Plain asphalt from `#282747` to about `#5e5a7e` (L 40, same hue), wood and tin likewise, a soft pool of lantern light every 12 to 15 m. Windows above 8 m at 60%, one sky with a glow in it. Keep black for ink and tyres. *Where:* `roads/night.ts`, `alleyGeometry.ts`. *Test:* `measure.py` in the skill: road 38 to 45, top third under 30, black under 35%. The lime kart must still stand out by 45 or more. *Cost:* none.

**E6. Fire, sparks and drops.** *(engine. This is "drip".)* Wheel sparks: a glowing disc 0.9 m across at each rear wheel (additive, half strength at step one, full strength, 1.1 m and pulsing at 7 Hz at step two), pieces 2.2 times today's size. A step: 0.08 s flash, kart hops 4 cm, one note. Boost: two flames, 0.9 m long at the start, 2.5 karts wide for 0.3 s on a full boost, in the colour of the step that paid. Then ink drops for 1.5 s. Take the lines at the picture's edge down to 60% and keep the middle 40% of the screen free. *Where:* `fx.ts` `frame`, one instanced quad batch. *Test:* at a full boost 0.8 to 1.5% of the picture is flame, today 0.08. *Cost:* 1 to 2 draws, about 0.1 ms. *Reduced motion:* discs without pulsing.

**E7. A sound for every joy, and a song that knows.** *(sound)* Drift step one, two and three are three notes of the song's key. Each boost gets its own colour from one engine: launch low and long, drift bright, pad like a spring, trick with a "yeah!" chirp, draft like a sucked-in breath. Coins climb a semitone each. Wind follows speed: `0.03 + 0.3 * (v / 42) ** 2`, falls to 0.05 for 0.2 s before a jump. The song: starts on GO, a taiko loop joins while you lead at 27 m/s or more, under water a 700 Hz low-pass closes in 0.25 s, last lap as in 1.10. Short voices for eight ants (happy, hit, passing), three each. *Where:* `sound.ts` `update`, `SFX_SOURCES`. *Test:* close your eyes and say what happened: 8 of 10 right. *Cost:* none on the frame.

**E8. Coins that make you faster.** *(engine, track designer)* Each of up to ten adds 0.6% top speed (28 to 29.7 m/s) and a nudge of 0.6 m/s for 0.3 s. A hit throws three of them out, and others can take them. They return after 4 s, and lie in lines of three to five that show a good way through. The wallet still gets its money. *Where:* `handleCoins`, `boostedConfig` in `updateKart`, coins in the course data as in 1.6. *Test:* a lap along the coins is 1 to 2 s faster than one without. *Cost:* see 1.6.

**E9. A quiet screen.** *(interface)* Always: place, lap, coins, map, item. Only when it matters: speed (while boosting), drift state (on the wheels themselves), radio, dial. Points and clock move to the results and the time trial. The place grows to 14% of the height, turns gold in first, and jumps 1.3x when you gain one. *Where:* `raceMeters.ts`, `battleHud.ts`, `overdrive.css`. *Test:* cover the middle: no more than five things around it. *Cost:* less than today.

**E10. Eyes.** *(engine, models)* A driver turns the head to whoever is within 4 m beside (up to 55 degrees, 0.2 s in, 0.8 s hold), ducks when a Volt is 0.8 s away, throws an arm up when passing, slumps for 0.6 s when passed. In a trick the ant leaves the seat: three poses, chosen by the arrow you hold, one of them facing us, a ring of coloured ink around it for 0.35 s. *Where:* `karts.ts` `poseDriver`, two numbers and a pose name from `main.ts`. *Test:* ten seconds in the pack, at least three looks. *Cost:* under 0.05 ms.

**E11. A slide you need.** *(engine. Try it, then decide together, because steering is close to the owner's heart.)* `driftTurnBonus` 0.18 to 0.45, `highSpeedSteerFactor` 0.82 to 0.76, so grip takes a 21 m bend and a slide a 15 m one. A hop of 0.15 m for 0.15 s when Shift goes down, on the keyboard as well. A third step after 2.2 s, white-gold, 1.9 s of boost: in the bowl and round the cat it should be just possible. It never steers by itself. *Where:* `arcadeKart.ts`, `grandPrix.ts` `Drift`, `roster.ts`. *Test:* a clean drifted lap beats a clean steered one by 2 to 3 s. *Cost:* none.

**E12. The gust.** *(scenery. This is "blow".)* One shared list of the three fastest karts near the camera (position, speed). Curtains, lanterns, slips, grass and steam bend by `smoothstep(9, 2, distance) * speed / 28`, 0.25 s behind the kart, two swings back. *Where:* a uniform in the shared scenery shader, called from `tickWorld`. *Test:* a pack passes a curtain: it moves before the last kart is through. *Cost:* about 0.1 ms.

**E13. Look at you.** *(engine, interface)* Over the line the camera swings to your ant's face in 1.2 s and stays 3 s: cheering (1 to 3), a happy shrug, or a comic faint. Napkins rain, the cat gets her soup, then the card. "Again" is already selected. *Where:* `rollOut` (1.1 to 4.2 s, skippable), `updateCamera`, `animateRacer`. *Test:* people smile when they lose. *Cost:* none.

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

**What theirs do in the same seconds:** a few camera moves introduce the place and its name [M, seen in every generation since the GameCube]. Then a referee with a light, three long beeps and a higher one [S: [referee](https://www.mariowiki.com/Lakitu_(Mario_Kart_referee))]. The numbers fill 18% of the picture's height and GO! is 26% of its width, ours 8% and 7.5% [M]. Exhaust smokes while waiting, spectators stand close on both sides, confetti falls [M]. Press the throttle on "2" and you leave with fire on both sides, 0.5 to 3 seconds of it [S: [Rocket Start](https://www.mariowiki.com/Rocket_Start)]. In 8 and World the position is not shown until the race runs [M]. In screenshots with a running clock the first boxes break between 5.5 and 13 seconds [M], so ours at 5 is on the early side but not wrong. The newest game wraps a perfect launch in a fireball three karts wide [M].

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
- *Where:* `arcadeKart.ts` `launchBoost`, `main.ts` `countOff` and `updateCamera` (`camera.fov`). With E4 in place take six degrees off each of the three lenses.
- *Test:* perfect launch gains two places before 60 m against holding from the start, and never more than four. *Cost:* none.

**1.5 Nobody gets hit before the first corner is behind them.** *(engine. Smallest change, largest kindness.)*
- Rivals may not aim a Volt or a Bass at the player in the first **10 s** of a race. This is E2, and it was tested. The player's own first box always holds something happy: Fuse, Flux or Aegis.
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

### Parts 2 to 10

They wait until we get there. What I would bring along for each: its place in the rhythm (promise, trouble, joy, rest), the three-second rule, one fold, and the question "who is beside you here?"

## Not ours to take

The method is free for everybody. The expression is Nintendo's, and we do not need it.

| Theirs, please never | Ours instead |
| --- | --- |
| Their characters, voices, names, course names, layouts, logo and lettering | Ants, the DJ of 88.8, the cook, the cat |
| The referee on a cloud with a lamp on a fishing rod | The cook and his order bell |
| Mushrooms, shells, bananas, the star, the blue shell and its warning | Fuse, Volt, Ink, Bass, Aegis, Flux |
| The rainbow box with their question mark, yellow and orange zigzag pads, blue glide ramps with triangles | Our jumping die-cut boxes, lime tapes, the spoon |
| Their spark order of blue, orange, purple | Orange, lime, magenta, white-gold |
| The rising last-lap fanfare, any melody, the coin's two notes | Taiko and shamisen, our own notes in the song's key |
| A rainbow road, the giant's castle, the plumber's bright sky | A soup you drive through on the last night shift of 2091 |

A simple test: turn the sound off, turn the names off, and ask a child. If the answer is the name of the other game, change it until the answer is "the one with the ants".
