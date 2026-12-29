# Giant story objects and staging

`src/render/tokyoStory.ts` is the example to read. `lastRamen(scene)` puts up the bowl, the chopsticks, the spoon, the counter, the lucky cat and the vending machine, and returns a tick. `tokyoWorld.ts` calls that tick every frame.

## Building one

```ts
const stage = new Stage(scene);
const pot = new Piece("Ramen bowl", spot(52, 0, 124));     // everything added is relative to this
pot.spin(spot(0, 0, 0), [[34, -16], [46, -8], [55, 13]], 0xc92a44, { outline: 0.4 }, -100, 84);
pot.box(spot(0, 11, 52), 6, 0.8, 0.2, 0xffc53a, { lit: true });
stage.put(pot);
return (time, lap) => stage.tick(time, lap);
```

- `spot(x, y, z, yaw, pitch, roll)` is a place. `box`, `ball`, `drum`, `spin`, `tube` and `slab` are shapes, `under(from, to, foot, paint)` is a solid body beneath a stretch of road.
- `outline` is the ink line in metres: 0.2 to 0.5 for things 10 to 40 m tall. Without it a big shape looks like a grey block.
- `lit` keeps its paint in the shade. Use it for lamps, eyes, broth and lettering.
- `spin` takes a start and an end angle, so that you can leave a gap for the road.
- One `Piece` is one draw call. Split it only where parts move or belong to different laps.
- `move: (mesh, time, lap) => ...` animates it. `time` is race time, so everybody sees the same moment.
- `steam(scene, sources)` gives soft puffs in one draw call.
- Look at positions first: `look.mjs tokyo top:52:124:140` shows road and object from above.

### Driving through or round one

The road should *use* the object, not pass it: the bowl's wall is the banking, the spoon is the ramp, the cat is the spiral. For something you drive through:

- Keep 10 m of clear height and 1 m outside the rails. The camera sits 3.6 m up.
- Put a thick bright rim round the entrance. From 60 m the rim is all anyone sees.
- Make the inside a different colour from the outside, and light it.
- Put a rib, lamp or stripe every 4 to 8 m inside. That rhythm is the fun of a tunnel.
- Mark things the check should leave alone with `passable: true`, and only those.

### Things that hit karts

Write a `mover` in the layout: `cross`, `swing`, `stomp` or `roll`. Then draw it with `stage.put(piece, follow(mover))`. Model it standing on the origin and facing local -Z. `follow` reads the same clock as the collision, so what you see is what hits you. Give it a warning the driver can read a second before: a shadow, a wobble, a painted path.

## Staging a beat

Every important thing gets four moments.

| Moment | How early | What it does | Tokyo's lucky cat, as planned |
| --- | --- | --- | --- |
| **Tease** | a lap or half a lap ahead | A silhouette over the roofs. You wonder. | Her ears behind the shops from the grid |
| **Approach** | 5 to 8 s | The road turns and frames it. It grows. | The landing strip points at her |
| **Reveal** | the moment itself | You touch it, ride it or fall off it. One clear action. | Round her, or in through the cat flap |
| **Aftermath** | the next 5 s, and next lap | The world shows that it happened. Room to breathe. | The quiet flooded underpass, and on lap 2 one eye is open |

- One idea per beat. If it needs a sentence to explain, it is two beats.
- Something good to do, see or grab at least every three seconds. After something hard, something easy.
- The caption (`story` in the layout) only underlines what you can already see, in about 40 characters.
- Environmental storytelling is cause and effect. Show the jar of chopsticks before they fall, and leave the empty jar standing afterwards.

## Changing the world between laps

Three laps are beginning, trouble and payoff. The cheap ways, best value first:

1. **Move what is there.** An eye opens, a machine starts to rock. No new geometry, only `move`.
2. **Swap a pair.** Standing machine on laps 1 and 2, fallen machine on lap 3. Two pieces, one visible at a time.
3. **Open or close road.** `laps` on a branch or a rough edge changes how people drive, which they notice more than any scenery.
4. **Add trouble.** Fish cakes on the start straight on lap 3.
5. **Change a colour or a light.** Broth from amber to red.

The switch happens as the kart crosses the line. Whatever changes should be out of sight from there, or happen on purpose where everybody is looking.
