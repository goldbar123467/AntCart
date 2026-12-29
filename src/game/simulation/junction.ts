/** Lateral dimensions in metres, on the branch's own side of the main road. */
export const mouthLane = 7.6;
export const entryLane = 4.65;
export const serviceEdge = 3.09;

/** One branch as the race rules see it. Distances along the lap, and its own
 * physical length. `laps` (1 to 3) is when it is open, always if left out. */
export interface Split {
  start: number;
  end: number;
  length: number;
  side: -1 | 1;
  laps?: readonly number[];
}
export const open = (s: Split, lap: number) => !s.laps || s.laps.includes(lap + 1);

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
