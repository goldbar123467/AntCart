# Midnight Tokyo, one part at a time

We work on this one circuit until it is special, and on one small part of it at a time. Everybody works on the same part. No other map gets touched until Tokyo is done.

A part is done when:
1. It has one clear idea that a player could tell a friend.
2. Something good to do, see or grab comes at least every three seconds, and one move leads into the next.
3. It looks right from the driver's seat on all three laps, on desktop and phone.
4. It changes with the story from lap to lap.
5. It has been driven many times, slow and fast, clean and badly, and nothing is in the way.
6. The owner has seen it.

| Part | Metres | Idea | State |
| --- | --- | --- | --- |
| 1 | 0-105 | The grid under the Night Noodle gate: order up, ten seconds of promise | planned, building starts when the skills are pushed |
| 2 | 105-203 | The queue: weave past the hungry customers | rough version |
| 3 | 203-265 | Lantern Corner, the first real drift | rough version |
| 4 | 265-374 | Along the noodle counter and off the end of it | rough version |
| 5 | 374-520 | Round the inside of the ramen bowl | rough version |
| 6 | 520-718 | Off the soup spoon and over the start line | rough version |
| 7 | 718-932 | Down around the lucky cat, or through her | rough version |
| 8 | 932-1072 | The flooded underpass | old scenery |
| 9 | 1072-1196 | Shutter Alley | old scenery |
| 10 | 1196-1421 | Last Order: round the vending machine and home | rough version |

## Part 1: the start (grid to 105 m)

**The idea.** "Order up!" The Night Noodle cook slams a bowl of ramen on to your kart, and the whole shop counts you out of the door.

### What the good ones do
Looked at the starting line of about twenty Mario Kart 7 and 8 courses next to ours.
- The arch over the line is made of the place itself: vines, a palace gate, an aeroplane's cargo door. It is never a general racing banner.
- The arch frames one big thing you will reach later. The first picture is a promise.
- People stand right beside the grid, at kart height, and they move.
- Somebody friendly runs the countdown, with lights you can read from the corner of your eye. The numbers are huge and warm.
- The road is bright enough to be a colour of its own, even at night, and it is made of the place.
- Before the countdown a camera shows the sights, so you know where you are and what is waiting.

### What ours does today
- A lime and black checkered banner that could stand on any track, with the hint panel printed across its name.
- Three seconds of countdown in which nothing on the screen moves. The numbers are small.
- Closed shutters left and right of the grid. The crowd only starts forty metres further on.
- Nearly two thirds of the picture is dark, empty asphalt. The first thing to grab comes after four seconds.
- The story line about the big cat arrives without a cat, a cook or a bowl.

### What we will try, in this order
1. **The gate.** Replace the banner with the shop's own front: timber posts, a tiled roof, paper lanterns, the name in neon. A split curtain hangs across it and blows open as the pack drives through.
2. **The cook counts.** He leans out over the counter beside the grid and strikes his pot: three lanterns light one after the other, then all of them turn green. Big warm numbers, one per strike.
3. **The bowl.** He puts the ramen on the back of your kart. It steams, it sways in corners and slops when you are hit. You carry it for all three laps.
4. **The shop.** Customers on stools along the grid, at eye level, drumming with their chopsticks to the count and cheering on GO.
5. **A look around first.** Three short shots before the count: the cook at his pot, the cat asleep over the roofs, then down on to the grid. One press skips it.
6. **The first ten seconds.** Coins in a line you can follow, the curtain, the pad, the boxes: something at least every three seconds.
7. **The floor.** Lift the asphalt out of the dark and let the lanterns shine in it.
8. **Laps two and three.** The chopsticks fall past the gate on lap two. On lap three the pot has boiled over and the start is awash with soup and fish cakes.

### Joined with the study
`docs/mario-kart-essence.md`, part 1, looked at the same ten seconds frame by frame and has the numbers. The two fit together: the cook strikes the order bell (1.1), the shop and the street wake up with it, and the bowl goes on your kart while everybody waits (1.2). Build in this order:

1. Nobody hits a new player before ten seconds are over (1.5).
2. The count as one moment: three bells, the street lights up, engines and ants alive, big numbers, a launch worth learning (1.1 to 1.4), with the cook at his bell and the bowl landing on the kart.
3. The gate with its curtain, and the floor out of the dark.
4. Coins that stand up and lead to the green pad (1.6).
5. The street notices you (1.7), customers at the grid.
6. A quiet picture before GO (1.9).
7. Laps two and three (1.10).
8. The look around at the beginning (1.8), last, when there is something worth showing.

### Who does what
Everybody has files of their own, so nobody gets in anybody's way. `src/main.ts` belongs to the lead, who connects the pieces. Hand over a function to call instead of editing it.

| Who | Piece | Files |
| --- | --- | --- |
| Lead | Count, launch, first-box kindness, lights waking up, numbers, coins in the engine, lap ceremony, sound | `main.ts`, `arcadeKart.ts`, `sound.ts`, `ui/controls.ts`, `overdrive.css`, the shared paints in `alleyGeometry.ts` and `stage.ts` |
| Map builder | Gate, curtain, rail lanterns, floor | new `tokyoGate.ts`, `underpass.ts`, `roads/night.ts`, `kit/` |
| Track designer | Coin lines, camera flight for the opening, the gap in the roofs that shows the cat, what laps two and three move | `docs/layouts/tokyo.json`, the shop placement in `tokyoWorld.ts` |
| Course researcher | The cook and his bell, the customers at the grid, balconies that notice you | new `tokyoKitchen.ts`, `tokyoRadio.ts`, `alleyNoodles.ts` |
| Deep-study agent | The bowl on the kart, waiting karts and drivers, and the honest judge at the end | new `tokyoBowl.ts`, `karts.ts` |

The part is ready to show when somebody can play the start ten times in a row and still press the throttle a little too early out of excitement.
