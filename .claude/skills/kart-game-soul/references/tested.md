# Tested in a private copy

Three changes were built and measured in December 2026 before anybody recommended them. They are not in the game unless `packPace` in `src/game/arcadeKart.ts` takes a `slot`. Numbers come from `scripts/racelog.mjs` with a scripted driver who hardly drifts. He is a yardstick, not a player. Let people play before you settle on a number.

## Never alone, and kindness in battle

| Same seeds | Before (5 races) | After (6 races) |
| --- | --- | --- |
| A rival near you on lap 3 (30 m ahead, 15 m behind) | 0% on Rookie, 32 to 35% on Pro | 77 to 98%, 99 to 100% |
| Overtakes, both ways | 9 to 14 | 23 to 40 |
| Field at the line, player included | 511 to 946 m | 45 to 109 m |
| Hits taken by the player | 3 to 7 | 5 to 7 |
| Place of the scripted driver | Rookie 1, 1, 1. Pro 3, 2 | Rookie 1, 3, 6. Pro 3, 4, 4 |

What did **not** work: a stronger rubber band alone. Rivals never take pads or drift boosts, so they average 25 to 28 m/s and a boosting player 31. Lap 3 stayed empty.

`src/game/arcadeKart.ts`
```ts
export function packPace(gap: number, ease: number, slot = 0, left = Infinity): number {
  const pull = (slot - gap) / 40;
  const k = left < 220 ? 0.3 : 1; // the finish is earned
  return 1 + k * (pull < 0 ? Math.max(-ease, pull * ease) : Math.min(0.14, pull * 0.14));
}
```
`src/main.ts`, before `updateAiRacers`
```ts
/** Metres from the player: three to chase, one beside, three who chase. */
const packSlots = [26, 12, 5, -5, -11, -24, -44];
const slotShift = { rookie: -20, pro: -2, elite: 6 } as Record<string, number>;
const turbo = new Float32Array(7), rest = new Float32Array(7); // clear both in resetRivals
```
and inside its loop
```ts
const slot = packSlots[i] + slotShift[course.id];
const pace = cup || story ? 1
  : packPace(r.distance - player.distance, course.ease, slot, lapLengthMeters * totalRaceLaps - player.distance);
turbo[i] = simTime < 4 ? 0 : Math.max(0, turbo[i] - dt);
rest[i] = simTime < 4 ? 1 + i * 0.3 : rest[i] - dt;
const missing = slot - (r.distance - player.distance);
if (rest[i] <= 0 && missing > 4 && r.stun <= 0 && s.mode === "road" && !raceFinished) {
  turbo[i] = missing > 15 ? 1.16 : 0.45; // what a player gets for a slide
  rest[i] = turbo[i] + 1.1;
}
// and further down: cmd.sling > 0 || turbo[i] > 0
```
`src/game/simulation/battle.ts`: a counter `calm`, 10 at the start of a race, 9 whenever the player is hit, counting down in `tick`. While it runs, a rival waits:
```ts
const rude = (r.held === 1 && this.aim(r) === 0) || (r.held === 3 && this.near(r, this.riders[0], 19));
if (rude && this.calm > 0) r.delay = Math.max(r.delay, 0.9);
```

Please mind:
- In the test a rival boosts wherever he is on the road. Better: at the exit of a bend or on a pad, with the player's sparks and sound, so that it looks as honest as it should be.
- Cups and the story have no pull at all today (`pace` is 1). They need the same company. The cup tests expect fixed results, so change those together.
- Elite was not driven.
- `tests/arcadeKart.test.ts` checks the old `packPace` and has to follow.

## Come closer

In `updateCamera`, landscape only: distance `5.6 - speed * 1.7` (7.1 - 1.1), height `2.72 + speed * 0.24` (3.38 + 0.21), lens `55 + speed * 7` (61), aim `0.62` (0.92). The camera trails by about speed / 17 metres on top of that.

The kart with its antennae grew from 21 to 35% of the height on the start straight, rivals beside you grew too, and the road's end stayed at about 42% from the top. Seen in the glide, the bowl, the cat and Shutter Alley without trouble. Not checked yet: the underpass, the branches, the Fuse lens, and whether 6.0 m (about 32%) is kinder in crowded bends.
