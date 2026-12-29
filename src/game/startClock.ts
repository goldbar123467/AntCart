import { Vector3 } from "three";

/** Length of the count in seconds, one bell on each, and the held breath before
 * the first bell. */
export const countSeconds = 3;
export const breath = 1;
/** The cook throws the bowl and it lands on the kart, with these counts left. */
export const bowlThrown = 2.5;
export const bowlLands = 1.5;
/** Where the light reaches after each bell, as a world X in Midnight Tokyo. The
 * cook stands at about x 70, the grid ends at -110. */
const reach = [300, -6, -54, -98, -420];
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
  /** The street is lit from the cook back to this world X. It runs from him
   * towards the grid, and is -Infinity once everything is awake. */
  wake: -Infinity,
  /** The player's lap, 1 to 3, and seconds since it began. */
  lap: 1,
  lapSince: 99,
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
export function setCount(count: number, dark: boolean, clock = startClock) {
  clock.count = count;
  const n = (clock.strikes = strikesAt(count));
  clock.since = n ? countSeconds + 1 - n - Math.max(0, count) + Math.max(0, -count) : 99;
  if (!dark || (n === 4 && clock.since > 0.9)) clock.wake = -Infinity;
  else {
    const t = Math.min(1, clock.since / (n === 4 ? 0.9 : sweep));
    const from = reach[Math.max(0, n - 1)];
    // The light leaves the cook at once and slows down as it arrives.
    clock.wake = n ? from + (reach[n] - from) * (1 - (1 - t) ** 3) : reach[0];
  }
  return n;
}
