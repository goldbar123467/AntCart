import { Vector3 } from "three";

/** Length of the count in seconds, one bell on each, and the held breath before
 * the first bell. */
export const countSeconds = 3;
export const breath = 1;
/** The cook throws the bowl and it lands on the kart, with these counts left. */
export const bowlThrown = 2.5;
export const bowlLands = 1.5;
/** How far the light has come before the first bell and after each of the four,
 * as world X. It runs from high numbers towards the grid, which ends at -110. A
 * course may bring its own, see `start.light`. */
export type Light = readonly [before: number, three: number, two: number, one: number, go: number];
const dusk: Light = [300, -6, -54, -98, -420];
const sweep = 0.42;

/** What everybody at the start needs to know: the cook, the guests, the gate,
 * the lights and the karts all act on the same moment. `main.ts` writes it
 * once per picture, everybody else only reads it. */
export const startClock = {
  /** Seconds to GO. Counts down to 0 and on into negative numbers. */
  count: 3,
  /** Bells so far: 0 before the first, 1 on "3", 2 on "2", 3 on "1", 4 from GO on. */
  strikes: 0,
  /** Seconds since the last bell. */
  since: 99,
  /** The street is lit from its far end back to this world X. It runs towards the
   * grid, and is -Infinity once everything is awake. */
  wake: -Infinity,
  /** The player's lap, 1 to 3, and seconds since it began. */
  lap: 1,
  lapSince: 99,
  /** What chases the player down the road, for whoever draws, lights and plays
   * it. `on` while it runs, `front` its front in lap metres, `gap` metres from
   * there to the player, `dread` 0 to 1 how close it feels, `held` seconds the
   * player is still carried along by it. */
  soup: { on: false, front: 0, speed: 0, gap: Infinity, dread: 0, held: 0 },
  /** Seconds since the player crossed the finish line, -1 while they race. */
  over: -1,
  /** The player's kart. */
  kart: new Vector3(-110, 0, 0),
  speed: 0,
  /** All karts of the race, the player first. The same objects every time. */
  karts: [] as { x: number; z: number; speed: number }[],
};
export type StartClock = typeof startClock;

/** Bells that have rung with this many seconds left. */
export const strikesAt = (count: number) =>
  count <= 0 ? 4 : count > countSeconds ? 0 : 1 + Math.floor(countSeconds - count + 1e-9);

/** Sets the moment. `dark` streets sleep until they are rung awake, all others
 * are lit from the beginning. */
export function setCount(count: number, dark: boolean, clock = startClock, reach = dusk) {
  clock.count = count;
  const n = (clock.strikes = strikesAt(count));
  clock.since = n ? countSeconds + 1 - n - Math.max(0, count) + Math.max(0, -count) : 99;
  if (!dark || (n === 4 && clock.since > 0.9)) clock.wake = -Infinity;
  else {
    const t = Math.min(1, clock.since / (n === 4 ? 0.9 : sweep));
    const from = reach[Math.max(0, n - 1)];
    // The light sets off at once and slows down as it arrives.
    clock.wake = n ? from + (reach[n] - from) * (1 - (1 - t) ** 3) : reach[0];
  }
  return n;
}
