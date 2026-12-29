# Midnight Tokyo, looked at honestly

The owner tested the map on 29 December 2026: "It does still need a ton of work. So just keep cooking. I'll give you a lot of time." This is the lead's own ride, metre by metre, 56 pictures from the seat, five phones, three measured races. Good things are left out here on purpose, there are many. Whoever finishes a line ticks it and says how it was checked.

## 1. The race is lonely. This comes before every decoration.

| Race | Place | Rival near on lap 2 | on lap 3 | Nobody within 60 m, lap 3 | Longest wait for something good |
| --- | --- | --- | --- | --- | --- |
| Rookie, seed 5 | 1 | 0% | 0% | 100% | 13.6 s |
| Rookie, seed 6 | 3 | 12% | 63% | 8% | 14.7 s |
| Elite, seed 5 | 5 | 43% | 35% | 10% | 14.7 s |

Goal: a rival near on lap 3 at least 70% of the time in every class, waits under 6 s.

- [x] A place in the pack for every rival, and boosts like a player's. E1 in `mario-kart-essence.md`, code and results in the soul skill's `references/tested.md`. *(engine)*
- [x] Kindness after a hit, so company does not become a beating. E2. *(engine)*
- [x] The two waits of 13 to 15 s: find them on the lap and put something there. *(designer)*

Measured again the same evening with other seeds: a rival near on lap 3 81% (Rookie 11) and 100% (Pro 12), nobody within 60 m 0% on every lap, longest wait 4.2 and 6.2 s, 82 and 77 good things a minute (29 before).

## 2. Every corner looks like the last one

The same band of noodle cups, the same row of yellow arrows (up to six in one bend), the same pink kerb, the same violet asphalt, from the first corner to the last. The houses behind change, the street does not.

- [x] **One arrow a corner,** large, straight ahead where the driver looks. Our own studies say so. *(builder)*
- [x] **Barriers by district:** noodle cups only in the ramen street, elsewhere beer crates, sake barrels, rice sacks, stacked capsules, taxis, laundry baskets, a queue of ants. Five or six kinds. *(builder)*
- [x] **Floors by district,** except the big crossing and the roof deck: boards, cobbles, tiles with a pattern, wet asphalt with the signs mirrored in flat shapes, painted zebra, steel plates. "Texturalized", the owner said. Always calm and light enough. *(builder)*
- [ ] Something in the road that asks a question now and then: a ramen cart, a delivery scooter that crosses, a puddle, steam from a grid. *(designer)*

## 3. Places that are not good yet

- [ ] 1590 to 1610 m: the drum of the car park is a huge dark cylinder with black bands, the emptiest picture of the lap. *(builder)*
- [ ] 1660 to 1850 m: inside the car park and beside it, nothing but grey ceiling and far windows. Neon tubes, floor numbers as tall as a kart, parked cars of ants, colours that change from floor to floor. *(builder)*
- [ ] 1800 m: a violet minibus stands at the inside of the bend, between camera and kart. The test driver hit the wall there at 13 mph. *(builder, designer)*
- [ ] 0 to 100 m: wide, flat, brown. The roof deck needs rooftop life: tanks, laundry, vents, a parapet with the skyline behind it, and coins that lead to the lip. *(builder, designer)*
- [x] 130 to 180 m: the way to the mouth is a flat red road. It should be a tongue, pink and soft, from the first metre. *(course researcher)*
- [x] 150 to 180 m: whoever misses the mouth and the bend stands before a yellow and black barrier in the noodles. That is the garden, and it should look like one. *(course researcher)*
- [ ] 840 to 1000 m: beautiful, but nothing lives down there. Fish between the shops, floating lanterns, an ant with a snorkel. *(builder)*

## 4. The screen

Two of my first complaints were wrong. The scripted camera runs the race faster than real time while the captions and the item panel are animated in real time, so they seemed to flicker and to be empty. Filmed at real speed the panel spins for 0.4 s and captions fade once. Judge anything made with CSS in real time only.

- [x] The first caption covered the cat's face in the jump. It comes after it now and sits at the very top. *(engine)*
- [x] SLIPSTREAM and PULL OUT stood on the wheels, now that the camera is closer. They sit in the gap below. *(lead, filmed at real speed, wide and upright)*
- [x] A rival who drove past carried the pieces of his item box right through the lens, up to a quarter of the picture. Pieces near the camera stay small. *(lead, the same)*
- [x] A hit printed red dots across the whole picture for two frames. Only round the edge now, the road stays in sight. *(lead)*

## 5. Not looked at yet

- [ ] Laps two and three from the seat: what is really different?
- [ ] Sound. None of us can hear it. Only the owner can.
- [ ] A real phone in a real hand.
- [ ] A person who plays badly.

## Where we stopped (29 December, evening, at the owner's wish)

Everything is saved. Each of these pieces was in the middle of something:

- **The cat's mouth on lap 1** *(designer)*. The way in is wider now (alley half 4 m, she sits on the middle line) and the first beats of the gate are new. Not measured yet: when a slow, a normal and a well started kart reaches her lips, and how often one gets in with and without trying. That measurement comes first, the beat follows from it.
- **The ending** *(cat)*. `src/render/tokyoSupper.ts` is written, the gestures are in `karts.ts` and the cues in `tokyoCat.ts`, but `main.ts` does not call it yet, so nobody sees it. Missing: the few lines in `main.ts` (after the finish, results card waits, any button skips), and pictures from the seat, wide and tall. The kitten Bun sank into the ground when its value went above 1, see whether that is mended.
- **The soup wave on lap 3** *(engine)*. Rules and tests are in `src/game/simulation/soup.ts`, `main.ts` knows it, and it sleeps until a course has a `chase`. Tokyo has none yet. It may add one hit a race at most.
- **Far skyline and life under water** *(streets)*. Night train, airship and koi are in. The cranes are built but cannot be seen from the road, find out where they stand.
- **Not begun:** the karaoke bar one drives through on laps 2 and 3, five dull stretches that want something to do, driving badly on purpose over three laps, phone pictures.
- **Known:** `tests/roofPost.test.ts` expects 26 m and gets 24, that is the old Rooftop map. At the start we count 595,000 to 722,000 triangles with all karts, more than the 450,000 we want: the player's kart 110,000, guests and cook 99,000, the giant cat 85,000 also from far away, coins 35,000.

`node scripts/stuck-qa.mjs tokyo 1,2` looks for places where a kart gets stuck. On this state: 108 walls in two races, always free again, at worst after 7.3 s.
