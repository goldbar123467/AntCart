// Three passes of the same press. Count fresh metres of the roller, not time
// inside a trigger, so braking, reversing or pausing cannot print more ink.
export const inkStripLength = 42;
export const inkHalfWidth = 3.3;
export const inkRequired = 9;
export const stripStarts = [42, 114, 186] as const;
const lanes = [
  [-4.4, 4.4, -4.4],
  [4.4, -4.4, 4.4],
  [0, 5, -5],
] as const;

export function pressLane(lap: number, i: number) {
  return lanes[lap % lanes.length][i];
}

export class PrintRun {
  lap = 0;
  next = 0;
  mask = 0;
  prints = 0;
  coverage = [0, 0, 0];
  private far = 0;
  private previous = 0;
  private lane = 0;

  reset(lap = 0) {
    this.lap = lap;
    this.next = this.mask = this.far = this.previous = this.lane = 0;
    this.coverage.fill(0);
    if (lap === 0) this.prints = 0;
  }

  get metres() {
    return this.previous;
  }

  get target() {
    return this.next < stripStarts.length ? pressLane(this.lap, this.next) : 0;
  }

  // Clip the segment first against the longitudinal strip and then against
  // its sides. This preserves exact awards across coarse steps and fast turns.
  tick(lap: number, distance: number, lane: number, eligible: boolean) {
    if (lap !== this.lap) this.reset(lap);
    const old = this.previous,
      before = this.lane,
      fresh = this.far;
    this.lane = lane;
    this.previous = distance;
    if (distance <= fresh) return 0;
    this.far = distance;
    const i = this.next;
    if (i >= stripStarts.length || distance < stripStarts[i]) return 0;
    const end = stripStarts[i] + inkStripLength;
    let start = Math.max(fresh, stripStarts[i]),
      stop = Math.min(distance, end);
    const offset = this.target - before;
    const slope = (lane - before) / (distance - old);
    if (slope !== 0) {
      const t = old + offset / slope;
      const reach = inkHalfWidth / Math.abs(slope);
      start = Math.max(start, t - reach);
      stop = Math.min(stop, t + reach);
    }
    let gained = 0;
    if (eligible && stop > start && (slope !== 0 || Math.abs(offset) <= inkHalfWidth)) {
      this.coverage[i] += stop - start;
      if (this.coverage[i] >= inkRequired - 1e-6) {
        this.coverage[i] = inkRequired;
        gained = 1 << i;
        this.mask |= gained;
        if (this.mask === 7) this.prints++;
      }
    }
    if (gained || distance >= end) this.next++;
    return gained;
  }
}
