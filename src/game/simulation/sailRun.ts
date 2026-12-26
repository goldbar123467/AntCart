import type { SurfacePlan, Traversal } from "./surfaces";

export const sailReach = 3.65;
const stations = [0.208, 0.532] as const;
const routes = [
  [-2.25, 2.5],
  [1.7, -1.7],
  [-3, 4.25],
] as const;

// Pluck the two whiskers of the pirate kite. The ends trail down to wing
// height. A glider must actually pull up to take tension on the thread.
export class SailRun {
  readonly targets;
  lap = 0;
  hits = 0;
  passed = 0;
  paired = 0;
  banks = 0;
  boost = 0;
  guard = 0;
  private previous = -1;
  private active = false;

  constructor(readonly flight: SurfacePlan["flight"]) {
    this.targets = stations.map((u, i) => ({
      d: flight.start + u * (flight.end - flight.start),
      lane: routes[0][i] as number,
      lift: i === 0 ? 1.42 : 1.94,
      taken: false,
    }));
  }

  reset(lap = 0) {
    this.lap = lap;
    this.previous = -1;
    this.hits = this.passed = this.boost = this.guard = 0;
    this.active = false;
    if (lap === 0) this.banks = this.paired = 0;
    for (let i = 0; i < 2; ++i) {
      this.targets[i].lane = routes[Math.min(lap, 2)][i];
      this.targets[i].taken = false;
    }
  }

  // Each forward crossing consumes one chance. Backing over a missed
  // thread cannot re-arm it or pair it with the next lap's catch.
  update(lap: number, s: Traversal, forward: boolean) {
    if (this.lap !== lap) this.reset(lap);
    // Grid offsets wrap to the last metres of the route before the gun.
    if (!this.active && s.d >= this.flight.end) return 0;
    if (!forward || s.d <= this.previous) return 0;
    this.previous = s.d;
    if (s.mode === "air" && s.launch && s.d < this.targets[0].d) this.active = true;
    if (!this.active) return 0;
    if (s.mode !== "air") {
      this.active = false;
      if (this.hits === 2 && s.motion.landed && s.motion.landing === "clean") {
        ++this.banks;
        this.boost = lap === 2 ? 3.6 : 2.4;
        this.guard = lap === 2 ? 8 : 4;
        return 3;
      }
      return 0;
    }
    const t = this.targets[this.passed];
    if (!t || s.d < t.d) return 0;
    ++this.passed;
    if (Math.abs(s.lane - t.lane) > sailReach || s.motion.lift < t.lift || s.motion.pitch < 0.095) return 0;
    t.taken = true;
    if (++this.hits === 2) ++this.paired;
    return this.hits;
  }
}
