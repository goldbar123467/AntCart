/** Something that opens and shuts in an alley, such as a sleeping cat's mouth.
 * It only depends on the race clock, so the picture, the wall, the rivals and
 * the sound share one moment, and it is the same again after a restart. The laps
 * do not come into it: eight karts are on different laps at the same time. */
export interface Gate {
  /** Metres along the alley where it stands. Left out: where the alley passes
   * the outer rail of the road. */
  at?: number;
  /** [race second from which it holds, seconds of a round, seconds open in it].
   * A new beat takes over at the end of a round, so nothing ever jumps. */
  beats: [from: number, period: number, open: number][];
}
const ease = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** Seconds one movement takes. */
export const gateTravel = 0.5;
/** Open this far, a kart fits through. */
export const gatePass = 0.75;
/** Whoever was in time this many seconds ago still gets through. */
export const gateGrace = 0.3;

/** Where in its round it is. The round begins as it begins to open. */
function round(g: Gate, time: number) {
  let start = 0;
  for (let i = 0; ; i++) {
    const [, period, open] = g.beats[i],
      next = g.beats[i + 1];
    const end = next ? start + Math.max(0, Math.ceil((next[0] - start) / period - 1e-9)) * period : Infinity;
    if (time < end || !next) return { t: (((time - start) % period) + period) % period, period, open };
    start = end;
  }
}
/** `open` from 0 to 1, and `breath`, which grows while it is shut and reaches 1
 * at the moment it begins to open. */
export function gateBeat(g: Gate, time: number, out = { open: 0, breath: 0 }) {
  const { t, period, open } = round(g, time);
  out.open = Math.min(ease(t / gateTravel), ease((open - t) / gateTravel));
  out.breath = t < open ? Math.max(0, 1 - t / 0.15) : ease((t - open) / (period - open));
  return out;
}
const now = { open: 0, breath: 0 };
/** Whether a kart gets through at this moment. */
export const gateLets = (g: Gate, time: number) =>
  gateBeat(g, time, now).open >= gatePass || gateBeat(g, time - gateGrace, now).open >= gatePass;
