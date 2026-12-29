# Dressing the roadside

At racing speed a kart covers 28 m in a second, up to 42 with a boost. Think in seconds, then turn them into metres.

## What the kit already places

| Thing | Where |
| --- | --- |
| Rail | along open road, its foot on the last lane a kart can reach |
| Small thing behind the rail | every 9.45 m, in step on both sides: one beat of the song at 28 m/s |
| Tall thin mast | every 36 m, about 5 m high, leaning away from the road |
| Guard posts | every 3.7 m |
| Row of big objects | outside corners tighter than 62 m radius, about 1.9 m apart, 2 m high |
| Kerb | bends tighter than 75 m radius, 1.3 to 1.9 m wide, wider when tighter |
| Arrow boards | outside corners tighter than 58 m, 3 to 4.6 m wide, every 7.5 to 14 m |
| 3-2-1 | 46, 31 and 16 m before corners tighter than 27 m |
| Turn arrow on the road | before corners tighter than 34 m |
| Board for a branch | 26 to 66 m before its mouth, as early as the road allows |
| Arrows to a branch | the last 36 m |
| Emblem on the road | open stretches, at least 95 m apart |
| Arrows before a kicker | the last 15 m |

If one of these rules looks wrong somewhere, improve the rule, not the one place.

## What you add, by distance from the rail

| Band | Metres | What belongs there |
| --- | --- | --- |
| Edge | 0 to 3 | The kit. Low and rhythmic |
| Front | 3 to 15 | Stalls, spectators, stools, plants. Things at eye height, with faces. They should move |
| Middle | 15 to 60 | Buildings and set pieces. Vary the height so the skyline has teeth |
| Back | 60 to the fog | One to three landmarks, big plain shapes, few colours |

- A straight without anything overhead feels slow. Hang lanterns, wires or a sign across every 40 to 60 m, at 7 m or higher.
- Leave gaps. A row of identical buildings is a wall, and the eye rests on the hole with the light in it.
- Repeat a thing in odd groups and turn each one a little.
- Put the brightest light where the driver should look next.

## Landmarks and sightlines

- At the start line you should see one big thing you will reach later. That picture is a promise.
- At the end of every straight, before the corner, something worth looking at. It also tells people where to brake.
- Two landmarks must never look alike in silhouette. Squint, or shrink the picture to a thumbnail.
- Keep the inside of a corner low, under about 1 m, so people see the exit.
- A branch should be visible before its sign is readable.

## What never goes near the road

- Nothing between the rails higher than 0.45 m, up to 3.5 m above any deck. Medians, cones and kickers are the exceptions, because they are meant to be there.
- Nothing drawn like a boost pad, an item box or an arrow unless it is one.
- No single post on the outside of a corner exit. It reads as a gap to steer for.
- No flicker. Our stripes are 1.8 m or longer, finer ones may shimmer at speed. Watch them moving, not in a still.
- No lettering that has to be read to drive.

Ask `clearance(x, z, low, high)` from `course.ts` before you place anything. It gives the metres to the nearest edge a kart can reach on any deck, so it also knows about the bridge overhead.

## Checklist for one part of a map

Work on one part, usually 60 to 200 m, and please take your time.

1. Say its idea in one sentence a player could tell a friend.
2. Take pictures before you start: `look.mjs` every 20 m on laps 1, 2 and 3, and one on a phone.
3. Place the big thing and look again. Only then the middle, then the front.
4. Is there something good every three seconds? Mark the metres and count.
5. Does the far end pull you forward? Is the way ahead clear in a thumbnail?
6. What is different on lap 2, and on lap 3?
7. Is the road a colour of its own, and not a dark field?
8. Can anything be taken away without anybody missing it? Take it away.
9. Ride it: clean, badly, slowly, with a boost, and through every branch.
10. `corridor-qa.mjs`, the course test, draws and triangles before and after.
11. Put the before and after pictures side by side and show them to somebody.
