import { gateLets, type Gate } from "./gate.ts";

/** Lateral dimensions in metres, on the branch's own side of the main road. They
 * hold for a branch that is a lane of a wide road. An alley brings its own. */
export const mouthLane = 7.6;
export const entryLane = 4.65;
export const serviceEdge = 3.09;
/** Half of the deck, and what a kart needs between its centre and the rail. */
export const branchHalf = 4.15;
export const branchBerth = branchHalf - serviceEdge;

/** One branch as the race rules see it. Distances along the lap, and its own
 * physical length. `laps` (1 to 3) is when it is open, always if left out. */
export interface Split {
  start: number;
  end: number;
  length: number;
  side: -1 | 1;
  laps?: readonly number[];
  /** Metres from the centre line to where it leaves and comes back. */
  mouth?: number;
  /** Lanes a kart can hold on it, to either side of its middle. */
  edge?: number;
  /** Metres beside the main road at both ends. Set for alleys only. */
  run?: number;
  /** What its bends allow, in m/s, evenly spaced from mouth to mouth. */
  pace?: ArrayLike<number>;
  /** `at` is how far in it stands, in metres along the branch. `distance` and
   * `lane` are the ground under that spot, as seen from the main road, and
   * `drop` how far below it lies. */
  gate?: Gate & { at: number; distance: number; lane: number; drop: number };
  /** Slower than the main road. */
  trick?: boolean;
}
/** Whether whatever stands in a branch lets somebody through at this moment. */
export const lets = (s: Split, time: number) => !s.gate || gateLets(s.gate, time);
export const open = (s: { laps?: readonly number[] }, lap: number) => !s.laps || s.laps.includes(lap + 1);
/** Lane of the main road that a branch starts and ends on. */
export const mouthOf = (s: Split) => s.side * (s.mouth ?? mouthLane);
export const edgeOf = (s: Split) => s.edge ?? serviceEdge;
/** Lane from which on a shot or a kart is on the branch side of the mouth. */
export const entryOf = (s: Split) => (s.mouth === undefined ? entryLane : s.mouth - edgeOf(s) + 0.14);

/** The branch a racer at `d` is on, or the closest one to it. Intervals never
 * overlap, so a distance is enough. */
export function splitAt(splits: readonly Split[], d: number): Split | undefined {
  let best = splits[0],
    least = Infinity;
  for (const s of splits) {
    const away = Math.max(s.start - d, d - s.end, 0);
    if (away < least) {
      least = away;
      best = s;
    }
  }
  return best;
}
