import { Vector3 } from "three";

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
  /** The player's kart. */
  kart: new Vector3(-110, 0, 0),
  speed: 0,
};
export type StartClock = typeof startClock;
