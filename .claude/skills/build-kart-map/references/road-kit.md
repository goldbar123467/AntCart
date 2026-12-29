# The road kit

Two halves meet in `installRoad()` in `src/render/underpass.ts`.

## Blender half: `scripts/road.py`

Reads `public/assets/maps/<id>.json`, writes quads into channels. A channel is a mesh named after its paint: `Asphalt`, `Deck`, `Verge`, `KerbA`, `Girders`. Flat colours have no texture coordinates and no channel has normals (the game works them out), which halves the file. Channels with a texture are listed in `PRINTED`.

- `line(name, key, i, a, b, use, uv, laps)` continues a ribbon from step `i - 1` to `i`. Seen from its lit face, `a` is left of `b` when the ribbon runs away from you. Get this wrong and a top is painted like an underside.
- `sheet(...)` is the same for a whole row of points that share a smooth surface.
- `beam(name, a, b, radius, sides)` is a straight bar, `strip(...)` a single quad.
- `main.at(i, lane, up)` is a point on the road, `reach(i, side)` the outermost lane a kart can ever be on.
- `laps` such as `"2,3"` makes a separate mesh that the game shows on those laps. Leave it out for all laps.
- `Collision` is always one mesh for all laps. The tests cast rays at it. It is never drawn.
- `kit.append((kind, side, from, to, laps, fork))` adds to the list of barrier runs, stored on the node called `Kit`.

Where it draws the line: road wider than 75 m radius has no kerb, tighter than 62 m gets a wall outside, higher than 6 m over at least 35 m gets the `Deck` floor and open guards.

## Browser half: `src/render/kit/`

| File | Job |
| --- | --- |
| `ground.ts` | Where things are: `onRoad(d)`, `spot(d, lane, up)`, `onBranch()`, `corners`, the racing `line(d)`, `bare(d)` and `mouthNear(d, pad)` for places to keep free |
| `mold.ts` | `Mold` collects flat-coloured solids: `lathe`, `box`, `stick`, `quad`, `plate`. All of it merges into one draw call |
| `props.ts` | The things: `cup`, `can`, `spool`, `lantern`, `bucket`, `duck` and about thirty more |
| `rails.ts` | Lofts barriers along the runs and marches props beside them |
| `floors.ts` | Painters: `slats`, `planks`, `checks`, `ruled` for floors, `lumps`, `strands`, `scraps` for rough ground, `belt`, `stream` for moving road |
| `signs.ts` | Branch signs, arrow boards, 3-2-1. `print()` makes a picture, `pin()` hangs it |
| `motion.ts` | Kickers and moving road |
| `wear.ts` | One see-through mesh: ant trail, rubber, spills, tape, crumbs |
| `index.ts` | `dressRoad()` calls all of it, medians and stencils too |
| `style.ts` | `KitStyle`, everything one circuit chooses. Read its comments |

## Add or change a circuit's look

1. Write down ten things that lie around in that place. A sushi bar: chopsticks, rolls, soy bottles, wasabi, nori, a bamboo mat, rice, a bowl, toothpicks, salmon.
2. Give each a job in `src/render/kit/worlds/<id>.ts`. The long one is the `rail`, the fat ones the `row`, a thin one the `post`, the funny one the `hazard`.
3. Pick two `accent` colours that stand out from the road *and* from each other.
4. `floors.forks` has one floor per branch, in lap order. Make them clearly different, that is how players remember them.
5. If the start line deserves ground of its own, name the circuit in `FORECOURT` in `road.py` and paint `floors.forecourt`. Tokyo has shop boards there, with inlays that lead the eye to the cook.
6. Keep the road between 38 and 45 in lightness at night. `.claude/skills/kart-game-soul/scripts/measure.py` tells you. `pool` lets the lamps behind the rail light the ground, `kicker` says what a ramp is made of, `line` colours the checks.
7. Colours of water, girders, neon and the title are in `src/render/roads/<id>.ts`.

## Add a prop

A prop is a function `(mold, at, i) => void`. Local +Y is up, +Z faces the road, `i` counts along the row. Stay inside about 1.8 m of width.

```ts
/** Tea cup without a handle. */
export const teacup =
  (glaze: number, tea: number): Prop =>
  (m, at) =>
    m.lathe(at, [[0.4, 0, INK], [0.45, 0.1, glaze], [0.75, 0.9, INK], [0.7, 0.92, glaze], [0.66, 0.8, tea], [0, 0.8]], 11);
```

Each row of the profile is radius, height and the paint of the band above it. A thin `INK` band at the foot and under the rim is what makes it look drawn. 5 to 12 sides are plenty at 28 m/s. Combine with `stack()` and `cluster()`.

## Add a surface

Write a `Floor`: it paints 1536 by 3072 units, one road width by about 85 m. Call `frame()` at the end, so the edge of the road reads the same everywhere. The outer tenth on each side keeps its size in metres while the middle stretches with the width, so keep important lines out of the space between. Joints across the road make it feel faster than joints along it. Rough ground is a 512 square of 8 m that has to wrap, `wrapped()` takes care of that.

For a floor on a stretch of its own, add a channel in `surface()` in `road.py`, list it in `PRINTED`, and in `surfaces` and `surface()` in `underpass.ts`. It costs one draw call.

## Add a kind of barrier

1. Decide where it goes in `road.py`, where `kinds` is filled, and rebuild.
2. Add the word to `Run` in `rails.ts` and a branch in `dressRun()`.

The inner foot of a barrier is the lane itself, because that is where the kart is stopped. Everything else goes outward. `plinth()` gives the kick plate, `loft()` joins cross-sections, `march()` stands props every so many metres and leaves out those that would block another road.

## Add a sign

Draw it with `print(w, h, (c) => ...)` and hang it with `pin(map, matrix, w, h, laps, twoFaced)`. Pictures are packed into one sheet at 768 units at most, so do not go bigger. Set text at 90 units or more on a 768 board. Give it posts with `mold.stick()`, and ask `roomy()` first whether there is space.

## Add a piece for some laps

- In the kit: `molds("2,3")` instead of `molds("")`, and the laps as text for `pin`.
- In Blender: pass `laps="2,3"`.
- As a giant object: `stage.put(piece, { laps: [2, 3] })`.
- In the layout: `laps` on a branch, verge, median, cone, kicker, current or mover. The engine and the kit both obey it.

`bakeRoad()` merges each set of laps on its own, and the function that `installRoad()` returns shows the right ones.
